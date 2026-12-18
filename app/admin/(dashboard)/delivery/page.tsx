import { requireAdminPage } from "@/lib/auth/admin";
import { all } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { DeliveryManager } from "@/components/admin/delivery-manager";

export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage() {
  await requireAdminPage("delivery.manage");
  const settings = getSettings();
  const zones = all<{
    id: string;
    name: string;
    pincode_prefix: string;
    charge_paise: number;
    min_order_paise: number;
    eta_minutes: number;
    is_active: number;
    is_demo: number;
  }>(`SELECT * FROM delivery_zones ORDER BY name`);

  return <DeliveryManager initial={zones} enabled={settings.delivery_enabled === 1} minOrderPaise={settings.min_order_paise} />;
}
