import { requireAdminPage } from "@/lib/auth/admin";
import { all } from "@/lib/db";
import { MenuManager } from "@/components/admin/menu-manager";

export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  await requireAdminPage("menu.manage");
  const categories = all<{ id: string; name_en: string; name_hi: string; sort_order: number; is_active: number; is_demo: number }>(
    `SELECT id, name_en, name_hi, sort_order, is_active, is_demo FROM menu_categories ORDER BY sort_order, name_en`
  );
  const items = all<{
    id: string;
    category_id: string;
    category_name: string;
    name_en: string;
    name_hi: string;
    description_en: string;
    price_paise: number;
    image_url: string;
    food_type: "veg" | "non_veg" | "egg";
    prep_time_minutes: number;
    spice_level: number;
    is_available: number;
    is_featured: number;
    is_combo: number;
    is_archived: number;
    is_demo: number;
  }>(
    `SELECT i.*, c.name_en AS category_name FROM menu_items i JOIN menu_categories c ON c.id = i.category_id
     ORDER BY c.sort_order, i.sort_order, i.name_en`
  );
  return <MenuManager categories={categories} items={items} />;
}
