import { requireAdminPage } from "@/lib/auth/admin";
import { all } from "@/lib/db";
import { StaffManager } from "@/components/admin/staff-manager";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  const user = await requireAdminPage("staff.manage");
  const staff = all<{ id: string; full_name: string; email: string; role: string; is_active: number; last_login_at: string | null }>(
    `SELECT p.id, p.full_name, p.email, p.is_active, p.last_login_at,
            (SELECT role FROM user_roles r WHERE r.user_id = p.id AND r.role <> 'customer' LIMIT 1) AS role
     FROM profiles p
     WHERE EXISTS (SELECT 1 FROM user_roles r2 WHERE r2.user_id = p.id AND r2.role <> 'customer')
     ORDER BY CASE (SELECT role FROM user_roles r3 WHERE r3.user_id = p.id AND r3.role <> 'customer' LIMIT 1)
       WHEN 'owner' THEN 1 WHEN 'manager' THEN 2 WHEN 'front_desk' THEN 3 WHEN 'kitchen' THEN 4 ELSE 5 END, p.full_name`
  );
  return <StaffManager initial={staff} currentUserId={user.id} />;
}
