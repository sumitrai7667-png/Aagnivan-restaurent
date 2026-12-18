import { redirect } from "next/navigation";
import { ApiError, audit, clientIp } from "@/lib/http";
import { can, getSessionUser, isStaff, type Permission, type SessionUser } from "@/lib/auth/session";

/** Server-component guard for /admin pages. Redirects instead of throwing. */
export async function requireAdminPage(permission?: Permission): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!isStaff(user)) redirect("/admin/login?denied=1");
  if (permission && !can(user, permission)) redirect("/admin?denied=1");
  return user;
}

/**
 * Route-handler guard. Every admin mutation runs through this: the role is read
 * from the database session on the server, never from anything the client sends.
 */
export async function requireAdminApi(req: Request, permission: Permission): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, "Please sign in.", "unauthenticated");
  if (!isStaff(user)) throw new ApiError(403, "Staff access only.", "forbidden");
  if (!can(user, permission)) {
    throw new ApiError(403, `Your role does not include the “${permission}” permission.`, "forbidden_permission");
  }
  audit({
    actorId: user.id,
    actorLabel: user.full_name,
    action: `${req.method} ${new URL(req.url).pathname}`,
    entity: "admin_api",
    ip: clientIp(req),
  });
  return user;
}
