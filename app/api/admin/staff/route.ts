import { z } from "zod";
import { ApiError, assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { all, get, newId, nowIso, run, tx } from "@/lib/db";
import { hashPassword, passwordProblems } from "@/lib/auth/password";
import { staffCreateSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

const STAFF_ROLES = ["owner", "manager", "front_desk", "kitchen", "delivery"] as const;

function staffRows() {
  return all<{ id: string; full_name: string; email: string; phone: string | null; is_active: number; role: string; last_login_at: string | null; created_at: string }>(
    `SELECT p.id, p.full_name, p.email, p.phone, p.is_active, p.last_login_at, p.created_at,
            (SELECT role FROM user_roles r WHERE r.user_id = p.id AND r.role <> 'customer' LIMIT 1) AS role
     FROM profiles p
     WHERE EXISTS (SELECT 1 FROM user_roles r2 WHERE r2.user_id = p.id AND r2.role <> 'customer')
     ORDER BY CASE (SELECT role FROM user_roles r3 WHERE r3.user_id = p.id AND r3.role <> 'customer' LIMIT 1)
       WHEN 'owner' THEN 1 WHEN 'manager' THEN 2 WHEN 'front_desk' THEN 3 WHEN 'kitchen' THEN 4 ELSE 5 END, p.full_name`
  );
}

export async function GET(req: Request) {
  try {
    await requireAdminApi(req, "staff.manage");
    return jsonOk({ staff: staffRows() });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const actor = await requireAdminApi(req, "staff.manage");
    const input = staffCreateSchema.parse(await req.json().catch(() => ({})));
    const problems = passwordProblems(input.password);
    if (problems.length) throw new ApiError(422, problems[0], "weak_password", { password: problems[0] });

    const email = input.email.toLowerCase();
    if (get<{ id: string }>(`SELECT id FROM profiles WHERE lower(email) = ?`, [email])) {
      throw new ApiError(409, "An account with that e-mail already exists.", "duplicate_email", { email: "Already registered" });
    }

    const id = newId();
    tx(() => {
      run(
        `INSERT INTO profiles (id, email, full_name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [id, email, input.fullName, hashPassword(input.password), nowIso(), nowIso()]
      );
      run(`INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?)`, [newId(), id, input.role]);
    });
    audit({ actorId: actor.id, actorLabel: actor.full_name, action: "staff.create", entity: "profiles", entityId: id, meta: { role: input.role } });
    return jsonOk({ id, staff: staffRows() });
  } catch (error) {
    return handleError(error);
  }
}

const patchSchema = z.object({
  id: z.string().min(10),
  role: z.enum(STAFF_ROLES).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(10).max(200).optional(),
});

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const actor = await requireAdminApi(req, "staff.manage");
    const input = patchSchema.parse(await req.json().catch(() => ({})));
    const target = get<{ id: string; is_active: number }>(`SELECT id, is_active FROM profiles WHERE id = ?`, [input.id]);
    if (!target) throw new ApiError(404, "Staff member not found.", "not_found");
    if (input.id === actor.id && input.isActive === false) {
      throw new ApiError(409, "You cannot deactivate your own account.", "self_deactivate");
    }

    tx(() => {
      if (input.role) {
        // Never leave the restaurant without an owner account.
        if (input.role !== "owner") {
          const owners = get<{ c: number }>(
            `SELECT COUNT(*) AS c FROM user_roles r JOIN profiles p ON p.id = r.user_id WHERE r.role = 'owner' AND p.is_active = 1`
          )?.c ?? 0;
          const isOwner = get<{ c: number }>(`SELECT COUNT(*) AS c FROM user_roles WHERE user_id = ? AND role = 'owner'`, [input.id])?.c ?? 0;
          if (isOwner && owners <= 1) throw new ApiError(409, "At least one active owner must remain.", "last_owner");
        }
        run(`DELETE FROM user_roles WHERE user_id = ? AND role <> 'customer'`, [input.id]);
        run(`INSERT OR REPLACE INTO user_roles (id, user_id, role) VALUES (COALESCE((SELECT id FROM user_roles WHERE user_id = ? AND role = ?), ?), ?, ?)`, [
          input.id,
          input.role,
          newId(),
          input.id,
          input.role,
        ]);
      }
      if (input.isActive !== undefined) {
        run(`UPDATE profiles SET is_active = ?, updated_at = ? WHERE id = ?`, [input.isActive ? 1 : 0, nowIso(), input.id]);
        if (!input.isActive) run(`DELETE FROM sessions WHERE user_id = ?`, [input.id]);
      }
      if (input.password) {
        run(`UPDATE profiles SET password_hash = ?, updated_at = ? WHERE id = ?`, [hashPassword(input.password), nowIso(), input.id]);
        run(`DELETE FROM sessions WHERE user_id = ?`, [input.id]);
      }
    });

    audit({ actorId: actor.id, actorLabel: actor.full_name, action: "staff.update", entity: "profiles", entityId: input.id, meta: { role: input.role, isActive: input.isActive } });
    return jsonOk({ updated: true, staff: staffRows() });
  } catch (error) {
    return handleError(error);
  }
}

