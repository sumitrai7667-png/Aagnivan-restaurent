import Link from "next/link";
import { CheckCircle2, Circle, AlertTriangle, Settings2 } from "lucide-react";
import { requireAdminPage } from "@/lib/auth/admin";
import { setupProgress, onlinePaymentsAvailable, fullAddress } from "@/lib/settings";
import { isEmailConfigured, isWhatsAppConfigured } from "@/lib/notifications";
import { paymentGatewayConfig } from "@/lib/payments/razorpay";
import { get } from "@/lib/db";
import { SetupActions } from "@/components/admin/setup-actions";

export const dynamic = "force-dynamic";

const CATEGORY_LABEL: Record<string, string> = {
  identity: "Identity & contact",
  operations: "Operations",
  menu: "Menu & photography",
  commerce: "Taxes & delivery",
  integrations: "Integrations",
  launch: "Launch",
  general: "General",
};

export default async function AdminSetupPage() {
  await requireAdminPage("settings.manage");
  const { items, total, done, percent, settings } = setupProgress();
  const demoItems = get<{ c: number }>(`SELECT COUNT(*) AS c FROM menu_items WHERE is_demo = 1`)?.c ?? 0;
  const pay = paymentGatewayConfig();

  const groups = Array.from(new Set(items.map((i) => i.category)));

  const integrations = [
    {
      label: "Razorpay (payments)",
      configured: pay.configured,
      detail: pay.configured ? `${pay.env} mode · key ${pay.keyId.slice(0, 8)}…` : "No keys. Online payment stays off; other methods keep working.",
      env: "RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET",
    },
    {
      label: "WhatsApp Business (Cloud API)",
      configured: isWhatsAppConfigured(),
      detail: isWhatsAppConfigured() ? "Access token detected." : "Not configured — messages are logged as skipped, never claimed as sent.",
      env: "WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN",
    },
    {
      label: "E-mail notifications",
      configured: isEmailConfigured(),
      detail: isEmailConfigured() ? "Provider detected." : "Not configured — e-mail notifications are skipped and logged.",
      env: "EMAIL_API_URL, EMAIL_API_KEY, EMAIL_FROM",
    },
    {
      label: "Google Maps embed",
      configured: Boolean(settings.maps_embed_url),
      detail: settings.maps_embed_url ? "Embed URL saved." : "Add the embed URL on the Contact & location tab.",
      env: "Admin → Settings → Contact & location",
    },
    {
      label: "Google Analytics",
      configured: Boolean(settings.ga_measurement_id || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
      detail: settings.ga_measurement_id ? "Loaded only when a measurement ID is present." : "Not configured — no tracking script is injected.",
      env: "NEXT_PUBLIC_GA_MEASUREMENT_ID",
    },
    {
      label: "Supabase (production database)",
      configured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
      detail: process.env.NEXT_PUBLIC_SUPABASE_URL
        ? "Supabase credentials detected."
        : "Running on the bundled SQLite runtime. Migrations for Supabase Postgres ship in supabase/migrations.",
      env: "NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Onboarding</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Setup &amp; launch</h1>
          <p className="mt-1 text-[11.5px] text-ash">
            {done} of {total} required items complete · {percent}%
          </p>
        </div>
        <Link href="/admin/settings" className="btn btn-sm border-2 border-ink bg-ink text-ivory">
          <Settings2 className="h-3.5 w-3.5" aria-hidden /> Open settings
        </Link>
      </div>

      <div className="h-2 w-full bg-ink/10">
        <div className="h-full bg-ember transition-all" style={{ width: `${percent}%` }} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group} className="border-2 border-ink bg-white">
              <h2 className="border-b border-ink/10 px-4 py-2 font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">
                {CATEGORY_LABEL[group] ?? group}
              </h2>
              <ul className="divide-y divide-ink/8">
                {items
                  .filter((i) => i.category === group)
                  .map((task) => (
                    <li key={task.key} className="flex items-start gap-2.5 px-4 py-2.5">
                      {task.complete ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ash" aria-hidden />
                      )}
                      <div>
                        <p className={`text-[12.5px] ${task.complete ? "text-charcoal/60 line-through" : "font-medium text-ink"}`}>{task.label_en}</p>
                        <p className="text-[10.5px] text-ash">{task.label_hi}</p>
                      </div>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="space-y-4">
          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Launch controls</h2>
            <div className="mt-3">
              <SetupActions demoMode={settings.demo_mode === 1} demoItems={demoItems} />
            </div>
          </section>

          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Current public details</h2>
            <dl className="mt-2 space-y-1.5 text-[11.5px]">
              <Row label="Brand" value={settings.brand_name || "—"} />
              <Row label="Phone" value={settings.phone_primary || "not set"} warn={!settings.phone_primary} />
              <Row label="WhatsApp" value={settings.whatsapp_number || "not set"} warn={!settings.whatsapp_number} />
              <Row label="E-mail" value={settings.email || "not set"} warn={!settings.email} />
              <Row label="Address" value={fullAddress(settings) || "not set"} />
              <Row label="Tax" value={settings.tax_percent > 0 ? `${settings.tax_label} ${settings.tax_percent}%` : "Not configured"} warn={settings.tax_percent <= 0} />
              <Row label="Delivery" value={settings.delivery_enabled ? "Enabled" : "Off"} />
              <Row label="Reservations" value={settings.reservation_enabled ? "Enabled" : "Off"} />
              <Row label="Online payments" value={onlinePaymentsAvailable(settings) ? "Enabled" : "Disabled"} />
            </dl>
          </section>

          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Integrations</h2>
            <ul className="mt-2 space-y-2.5">
              {integrations.map((integration) => (
                <li key={integration.label}>
                  <p className="flex items-center justify-between gap-2 text-[11.5px] font-semibold">
                    <span>{integration.label}</span>
                    <span className={`border px-1.5 text-[9px] font-bold uppercase tracking-[0.08em] ${integration.configured ? "border-emerald-700 text-emerald-800" : "border-amber-600 text-amber-800"}`}>
                      {integration.configured ? "ready" : "pending"}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-ash">{integration.detail}</p>
                  <p className="text-[9.5px] font-mono text-ash/80">{integration.env}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="border-2 border-amber-600 bg-amber-50 p-4">
            <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>
                Nothing on the public site is guessed: the menu, prices, hours, phone number and reviews all come from what you enter.
                Until you add them, visitors see honest “not configured yet” states.
              </span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-ink/8 pb-1 last:border-0">
      <dt className="text-ash">{label}</dt>
      <dd className={`max-w-[60%] text-right ${warn ? "text-amber-700" : "text-charcoal"}`}>{value}</dd>
    </div>
  );
}
