import { requireAdminPage } from "@/lib/auth/admin";
import { all } from "@/lib/db";
import { CouponsManager } from "@/components/admin/coupons-manager";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  await requireAdminPage("coupons.manage");
  const coupons = all<{
    id: string;
    code: string;
    description_en: string;
    discount_type: "percent" | "fixed";
    discount_value: number;
    min_order_paise: number;
    max_discount_paise: number | null;
    starts_at: string | null;
    expires_at: string | null;
    usage_limit: number | null;
    usage_limit_per_phone: number | null;
    used_count: number;
    applies_to: string;
    is_active: number;
    is_demo: number;
  }>(`SELECT * FROM coupons ORDER BY created_at DESC`);
  return <CouponsManager initial={coupons} />;
}
