import crypto from "node:crypto";
import { get, newId, run } from "@/lib/db";

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;
  constructor(status: number, message: string, code = "error", fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return Response.json({ ok: true, data }, { status: 200, ...init });
}

export function jsonError(status: number, message: string, code = "error", fields?: Record<string, string>) {
  return Response.json({ ok: false, error: { message, code, fields } }, { status });
}

export function handleError(error: unknown) {
  if (error instanceof ApiError) {
    return jsonError(error.status, error.message, error.code, error.fields);
  }
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as any).issues as Array<{ path: (string | number)[]; message: string }>;
    const fields: Record<string, string> = {};
    for (const issue of issues) fields[String(issue.path[0] ?? "form")] = issue.message;
    return jsonError(422, "Please check the highlighted fields.", "validation", fields);
  }
  console.error("[api]", error);
  return jsonError(500, "Something went wrong on our side. Please try again.", "server_error");
}

/* ------------------------------------------------------------------- CSRF -- */

/**
 * State-changing requests must come from the same origin. Two independent
 * checks: the Origin/Sec-Fetch-Site header, and a double-submit CSRF token that
 * middleware hands to the browser and the fetch client echoes back.
 */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new ApiError(403, "Cross-site request blocked.", "csrf");
  }
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) throw new ApiError(403, "Cross-origin request blocked.", "csrf");
    } catch {
      throw new ApiError(403, "Invalid origin.", "csrf");
    }
  }
  const token = req.headers.get("x-csrf-token");
  const cookieHeader = req.headers.get("cookie") ?? "";
  const match = cookieHeader.match(/(?:^|;\s*)ag_csrf=([^;]+)/);
  if (!match || !token || token !== decodeURIComponent(match[1])) {
    throw new ApiError(403, "Security check failed. Please refresh the page.", "csrf_token");
  }
}

/* ------------------------------------------------------------- rate limits -- */

/**
 * Database-backed fixed-window limiter. Survives process restarts and works
 * across multiple instances sharing the database. For very high traffic swap in
 * Redis/Upstash â€” the interface stays the same.
 */
export function enforceRateLimit(bucket: string, limit: number, windowSeconds: number) {
  const windowStart = new Date(Date.now() - windowSeconds * 1000).toISOString().slice(0, 19).replace("T", " ");
  run(`DELETE FROM rate_limit_hits WHERE created_at < ?`, [
    new Date(Date.now() - 86400_000).toISOString().slice(0, 19).replace("T", " "),
  ]);
  const row = get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM rate_limit_hits WHERE bucket = ? AND created_at >= ?`,
    [bucket, windowStart]
  );
  if ((row?.c ?? 0) >= limit) {
    throw new ApiError(429, "Too many attempts. Please wait a moment and try again.", "rate_limited");
  }
  run(`INSERT INTO rate_limit_hits (id, bucket) VALUES (?, ?)`, [newId(), bucket]);
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "local";
}

/* ------------------------------------------------------------------ audit -- */

export function audit(input: {
  actorId?: string | null;
  actorLabel?: string;
  action: string;
  entity: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  ip?: string;
}) {
  run(
    `INSERT INTO audit_logs (id, actor_id, actor_label, action, entity, entity_id, meta_json, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId(),
      input.actorId ?? null,
      input.actorLabel ?? "",
      input.action,
      input.entity,
      input.entityId ?? "",
      JSON.stringify(input.meta ?? {}),
      input.ip ?? "",
    ]
  );
}

/* ------------------------------------------------------------- misc utils -- */

export function parsePagination(url: URL, defaults = { limit: 20, max: 100 }) {
  const limit = Math.min(Number(url.searchParams.get("limit") ?? defaults.limit) || defaults.limit, defaults.max);
  const page = Math.max(Number(url.searchParams.get("page") ?? 1) || 1, 1);
  return { limit, page, offset: (page - 1) * limit };
}

export function csrfCookieName() {
  return "ag_csrf";
}

export function issueCsrfToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

