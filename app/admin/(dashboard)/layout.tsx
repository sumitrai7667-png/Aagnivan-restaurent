import { get } from "@/lib/db";
import { can, getSessionUser, isStaff, highestRole, type Permission } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/admin-shell";
import { redirect } from "next/navigation";
import { todayInTz } from "@/lib/utils";

export const dynamic = "force-dynamic";

const ALL: Permission[] = [
  "orders.view",
  "orders.update_status",
  "orders.refund",
  "reservations.view",
  "reservations.manage",
  "menu.manage",
  "tables.manage",
  "customers.view",
  "coupons.manage",
  "delivery.manage",
  "staff.manage",
  "analytics.view",
  "settings.manage",
  "kitchen.board",
  "delivery.board",
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user || !isStaff(user)) redirect("/admin/login");

  const settings = getSettings();
  const today = todayInTz(settings.timezone);
  const pendingOrders =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE status IN ('pending','confirmed')`)?.c ?? 0;
  const pendingReservations =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM reservations WHERE status = 'pending'`)?.c ?? 0;
  void today;

  return (
    <AdminShell
      user={{ name: user.full_name, role: highestRole(user) ?? "staff" }}
      permissions={ALL.filter((p) => can(user, p))}
      brand={settings.brand_name}
      pendingOrders={pendingOrders}
      pendingReservations={pendingReservations}
    >
      {children}
    </AdminShell>
  );
}
