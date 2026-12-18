import { requireAdminPage } from "@/lib/auth/admin";
import { getBusinessHours, getSettings } from "@/lib/settings";
import { all } from "@/lib/db";
import { isEmailConfigured, isWhatsAppConfigured } from "@/lib/notifications";
import { paymentGatewayConfig } from "@/lib/payments/razorpay";
import { SettingsPanel } from "@/components/admin/settings-panel";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage("settings.manage");
  const settings = getSettings();
  const hours = getBusinessHours();
  const gallery = all<{ id: string; url: string; caption_en: string; category: string; is_demo: number }>(
    `SELECT id, url, caption_en, category, is_demo FROM gallery_images ORDER BY sort_order`
  );

  return (
    <SettingsPanel
      settings={settings as unknown as Record<string, string | number | null>}
      hours={hours}
      gallery={gallery}
      paymentConfigured={paymentGatewayConfig().configured}
      whatsappConfigured={isWhatsAppConfigured()}
      emailConfigured={isEmailConfigured()}
    />
  );
}
