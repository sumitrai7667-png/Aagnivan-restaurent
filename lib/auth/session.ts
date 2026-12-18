import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { all, get, newId, nowIso, run } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const SESSION_COOKIE = "ag_session";
const SESSION_DAYS = 14;

export type Role = "owner" | "manager" | "front_desk" | "kitchen" | "delivery" | "customer";

export type SessionUser = {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string;
  roles: Role[];
};

const ROLE_RANK: Record<Role, number> = {
  owner: 60,
  manager: 50,
  front_desk: 40,
  kitchen: 30,
  delivery: 20,
  customer: 10,
};

export const STAFF_ROLES: Role[] = ["owner", "manager", "front_desk", "kitchen", "delivery"];

/**
 * Session tokens are stored as an HMAC-SHA256 digest keyed by AUTH_SECRET, so a
 * database leak cannot be turned into working session cookies. If the secret is
 * missing (misconfigured deploy) we fall back to a plain digest and warn loudly
 * rather than refusing to serve traffic.
 */
function digestToken(value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    console.warn("[auth] AUTH_SECRET is not set — session tokens use an unkeyed digest. Set it in production.");
    return crypto.createHash("sha256").update(value).digest("hex");
  }
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export function createSession(userId: string, meta: { ip?: string; userAgent?: string } = {}): string {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  run(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?)`,
    [newId(), userId, digestToken(token), expires.toISOString(), meta.ip ?? "", (meta.userAgent ?? "").slice(0, 300)]
  );
  run(`UPDATE profiles SET last_login_at = ? WHERE id = ?`, [nowIso(), userId]);
  return token;
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export async function destroySession(token: string | undefined) {
  if (!token) return;
  run(`DELETE FROM sessions WHERE token_hash = ?`, [digestToken(token)]);
}

/** Reads the session cookie and resolves the user + roles. Null when signed out. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = get<{ id: string; user_id: string; expires_at: string }>(
    `SELECT id, user_id, expires_at FROM sessions WHERE token_hash = ?`,
    [digestToken(token)]
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    run(`DELETE FROM sessions WHERE id = ?`, [row.id]);
    return null;
  }
  const user = get<SessionUser & { is_active: number }>(
    `SELECT id, email, phone, full_name, is_active FROM profiles WHERE id = ?`,
    [row.user_id]
  );
  if (!user || !user.is_active) return null;
  const roles = all<{ role: Role }>(`SELECT role FROM user_roles WHERE user_id = ?`, [user.id]).map((r) => r.role);
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    full_name: user.full_name,
    roles: roles.length ? roles : ["customer"],
  };
}

export function hasRole(user: SessionUser | null, ...roles: Role[]): boolean {
  if (!user) return false;
  return user.roles.some((r) => roles.includes(r));
}

export function isStaff(user: SessionUser | null): boolean {
  return hasRole(user, ...STAFF_ROLES);
}

export function highestRole(user: SessionUser | null): Role | null {
  if (!user || !user.roles.length) return null;
  return [...user.roles].sort((a, b) => ROLE_RANK[b] - ROLE_RANK[a])[0];
}

/* ------------------------------------------------------------- permissions */

export type Permission =
  | "orders.view"
  | "orders.update_status"
  | "orders.refund"
  | "reservations.view"
  | "reservations.manage"
  | "menu.manage"
  | "tables.manage"
  | "customers.view"
  | "coupons.manage"
  | "delivery.manage"
  | "staff.manage"
  | "analytics.view"
  | "settings.manage"
  | "kitchen.board"
  | "delivery.board";

const PERMISSIONS: Record<Role, Permission[]> = {
  owner: [
    "orders.view", "orders.update_status", "orders.refund",
    "reservations.view", "reservations.manage",
    "menu.manage", "tables.manage", "customers.view", "coupons.manage",
    "delivery.manage", "staff.manage", "analytics.view", "settings.manage",
    "kitchen.board", "delivery.board",
  ],
  manager: [
    "orders.view", "orders.update_status", "orders.refund",
    "reservations.view", "reservations.manage",
    "menu.manage", "tables.manage", "customers.view", "coupons.manage",
    "delivery.manage", "analytics.view", "kitchen.board", "delivery.board",
  ],
  front_desk: ["orders.view", "orders.update_status", "reservations.view", "reservations.manage", "customers.view", "delivery.board"],
  kitchen: ["orders.view", "orders.update_status", "kitchen.board", "menu.manage"],
  delivery: ["orders.view", "orders.update_status", "delivery.board"],
  customer: [],
};

export function can(user: SessionUser | null, permission: Permission): boolean {
  if (!user) return false;
  return user.roles.some((r) => (PERMISSIONS[r] ?? []).includes(permission));
}

/** Used by server components in /admin — redirects instead of throwing. */
export async function requireStaffSession() {
  const user = await getSessionUser();
  if (!user || !isStaff(user)) return null;
  return user;
}

export async function clientMeta() {
  const h = await headers();
  return {
    ip: (h.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || h.get("x-real-ip") || "",
    userAgent: h.get("user-agent") ?? "",
  };
}

export function brandName() {
  return getSettings().brand_name || "Agnivaan Grill House";
}
