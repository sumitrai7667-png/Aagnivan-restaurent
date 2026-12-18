import { z } from "zod";
import { all, get, newId, nowIso, run, tx } from "@/lib/db";
import { ApiError, assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { hashPassword, passwordProblems, verifyPassword } from "@/lib/auth/password";
import { clientMeta, createSession, setSessionCookie } from "@/lib/auth/session";
import { loginSchema, registerSchema } from "@/lib/validation/schemas";
import { notifyWelcome } from "@/lib/notifications";
import { normalisePhone } from "@/lib/utils";

/** POST /api/auth?action=login|register|logout */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const action = new URL(req.url).searchParams.get("action");
    const ip = clientIp(req);

    if (action === "login") {
      enforceRateLimit(`login:${ip}`, 10, 300);
      const input = loginSchema.parse(await req.json().catch(() => ({})));
      const identifier = input.email.trim();
      const user = get<{ id: string; password_hash: string | null; is_active: number; full_name: string }>(
        `SELECT id, password_hash, is_active, full_name FROM profiles
         WHERE lower(email) = lower(?) OR phone = ? LIMIT 1`,
        [identifier, normalisePhone(identifier)]
      );
      // Constant-ish response: never reveal whether the account exists.
      if (!user || !verifyPassword(input.password, user.password_hash) || !user.is_active) {
        throw new ApiError(401, "Those details do not match an account.", "invalid_credentials");
      }
      const meta = await clientMeta();
      const token = createSession(user.id, meta);
      await setSessionCookie(token);
      const roles = all<{ role: string }>(`SELECT role FROM user_roles WHERE user_id = ? ORDER BY CASE role
        WHEN 'owner' THEN 1 WHEN 'manager' THEN 2 WHEN 'front_desk' THEN 3 WHEN 'kitchen' THEN 4 WHEN 'delivery' THEN 5 ELSE 6 END`, [user.id]);
      return jsonOk({ redirectTo: roles.some((r) => ["owner", "manager", "front_desk", "kitchen", "delivery"].includes(r.role)) ? "/admin" : "/account" });
    }

    if (action === "register") {
      enforceRateLimit(`register:${ip}`, 5, 900);
      const input = registerSchema.parse(await req.json().catch(() => ({})));
      const problems = passwordProblems(input.password);
      if (problems.length) {
        throw new ApiError(422, problems[0], "weak_password", { password: problems[0] });
      }
      const phone = normalisePhone(input.phone);
      const existing = get<{ id: string }>(`SELECT id FROM profiles WHERE lower(email) = lower(?) OR phone = ?`, [
        input.email,
        phone,
      ]);
      if (existing) throw new ApiError(409, "An account with this e-mail or mobile number already exists.", "duplicate_account", { email: "Already registered â€” sign in instead" });

      const userId = newId();
      tx(() => {
        run(
          `INSERT INTO profiles (id, email, phone, full_name, password_hash, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [userId, input.email.toLowerCase(), phone, input.fullName.trim(), hashPassword(input.password), nowIso(), nowIso()]
        );
        run(`INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, 'customer')`, [newId(), userId]);
      });

      const meta = await clientMeta();
      const token = createSession(userId, meta);
      await setSessionCookie(token);
      await notifyWelcome({ full_name: input.fullName, email: input.email, phone }).catch(() => undefined);
      return jsonOk({ redirectTo: "/account" });
    }

    if (action === "logout") {
      const { clearSessionCookie, destroySession, SESSION_COOKIE } = await import("@/lib/auth/session");
      const cookieHeader = req.headers.get("cookie") ?? "";
      const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
      await destroySession(match?.[1]);
      await clearSessionCookie();
      return jsonOk({ loggedOut: true });
    }

    throw new ApiError(400, "Unknown action.", "bad_request");
  } catch (error) {
    return handleError(error);
  }
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
