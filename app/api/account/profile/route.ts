import { z } from "zod";
import { get, nowIso, run } from "@/lib/db";
import { ApiError, assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/auth/session";
import { hashPassword, passwordProblems, verifyPassword } from "@/lib/auth/password";
import { emailSchema, phoneSchema } from "@/lib/validation/schemas";
import { normalisePhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
  email: z.union([emailSchema, z.literal("")]).optional(),
  phone: z.union([phoneSchema, z.literal("")]).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword: z.string().min(10, "Use at least 10 characters").max(200),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await getSessionUser();
    if (!user) throw new ApiError(401, "Please sign in.", "unauthenticated");
    const action = new URL(req.url).searchParams.get("action");

    if (action === "profile") {
      const input = profileSchema.parse(await req.json().catch(() => ({})));
      const email = input.email ? input.email.toLowerCase() : null;
      const phone = input.phone ? normalisePhone(input.phone) : null;
      if (email && get<{ id: string }>(`SELECT id FROM profiles WHERE lower(email) = ? AND id <> ?`, [email, user.id])) {
        throw new ApiError(409, "That e-mail is already used by another account.", "duplicate", { email: "Already in use" });
      }
      if (phone && get<{ id: string }>(`SELECT id FROM profiles WHERE phone = ? AND id <> ?`, [phone, user.id])) {
        throw new ApiError(409, "That mobile number is already used by another account.", "duplicate", { phone: "Already in use" });
      }
      run(`UPDATE profiles SET full_name = ?, email = ?, phone = ?, updated_at = ? WHERE id = ?`, [
        input.fullName,
        email,
        phone,
        nowIso(),
        user.id,
      ]);
      return jsonOk({ updated: true });
    }

    if (action === "password") {
      enforceRateLimit(`password:${user.id}:${clientIp(req)}`, 5, 900);
      const input = passwordSchema.parse(await req.json().catch(() => ({})));
      const row = get<{ password_hash: string | null }>(`SELECT password_hash FROM profiles WHERE id = ?`, [user.id]);
      if (!row?.password_hash || !verifyPassword(input.currentPassword, row.password_hash)) {
        throw new ApiError(401, "Your current password is not correct.", "invalid_password", { currentPassword: "Incorrect password" });
      }
      const problems = passwordProblems(input.newPassword);
      if (problems.length) throw new ApiError(422, problems[0], "weak_password", { newPassword: problems[0] });
      run(`UPDATE profiles SET password_hash = ?, updated_at = ? WHERE id = ?`, [hashPassword(input.newPassword), nowIso(), user.id]);
      // Invalidate every other session after a password change.
      run(`DELETE FROM sessions WHERE user_id = ? AND token_hash NOT IN (SELECT token_hash FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1)`, [
        user.id,
        user.id,
      ]);
      return jsonOk({ updated: true });
    }

    throw new ApiError(400, "Unknown action.", "bad_request");
  } catch (error) {
    return handleError(error);
  }
}
