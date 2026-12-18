import { requireAdminPage } from "@/lib/auth/admin";
import { all } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { TablesManager, type AdminTable } from "@/components/admin/tables-manager";

export const dynamic = "force-dynamic";

export default async function AdminTablesPage() {
  await requireAdminPage("tables.manage");
  const settings = getSettings();
  const tables = all<AdminTable>(
    `SELECT t.*, (SELECT COUNT(*) FROM reservations r WHERE r.table_id = t.id AND r.status IN ('pending','confirmed','seated')) AS active_bookings
     FROM dining_tables t ORDER BY t.label`
  );
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  return <TablesManager initial={tables} siteUrl={siteUrl} dineinEnabled={settings.dinein_enabled === 1} />;
}
