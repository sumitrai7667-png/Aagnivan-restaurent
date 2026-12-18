"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, Trash2, Plus, ImagePlus } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Switch, Textarea } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { cn, DAY_NAMES, toRupees } from "@/lib/utils";

type Settings = Record<string, string | number | null>;
type Hour = { id: string; day_of_week: number; open_time: string | null; close_time: string | null; is_closed: number };
type Gallery = { id: string; url: string; caption_en: string; category: string; is_demo: number };


const TABS = [
  { key: "identity", label: "Identity & brand" },
  { key: "contact", label: "Contact & location" },
  { key: "service", label: "Service & charges" },
  { key: "reservations", label: "Reservations" },
  { key: "hours", label: "Opening hours" },
  { key: "gallery", label: "Gallery" },
  { key: "seo", label: "SEO & analytics" },
] as const;

export function SettingsPanel({
  settings,
  hours,
  gallery,
  paymentConfigured,
  whatsappConfigured,
  emailConfigured,
}: {
  settings: Settings;
  hours: Hour[];
  gallery: Gallery[];
  paymentConfigured: boolean;
  whatsappConfigured: boolean;
  emailConfigured: boolean;
}) {
  const [tab, setTab] = React.useState<(typeof TABS)[number]["key"]>("identity");
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [hoursState, setHoursState] = React.useState(hours);
  const [galleryState, setGalleryState] = React.useState(gallery);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      if (value instanceof File) continue;
      payload[key] = value;
    }
    // Unchecked checkboxes are absent from FormData — write explicit booleans so
    // switches can be turned OFF as well as on. Only the ACTIVE tab is rendered,
    // so iterate the checkboxes actually in the DOM: writing false for toggles
    // that belong to other tabs would silently turn those features off.
    const formEl = event.currentTarget;
    for (const checkbox of Array.from(formEl.querySelectorAll("input[type=checkbox][name]"))) {
      if (checkbox instanceof HTMLInputElement) {
        payload[checkbox.name] = checkbox.checked;
      }
    }
    setPending(true);
    try {
      await api("/api/admin/settings", { method: "PATCH", body: payload });
      success("Settings saved");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not save the settings.");
    } finally {
      setPending(false);
    }
  };

  const saveHours = async () => {
    setPending(true);
    try {
      await api("/api/admin/hours", {
        method: "PUT",
        body: {
          hours: hoursState.map((h) => ({
            day_of_week: h.day_of_week,
            is_closed: h.is_closed === 1,
            open_time: h.is_closed === 1 ? null : h.open_time,
            close_time: h.is_closed === 1 ? null : h.close_time,
          })),
        },
      });
      success("Opening hours saved");
      router.refresh();
    } catch (err) {
      toastError("Could not save hours", err instanceof ApiClientError ? err.message : "");
    } finally {
      setPending(false);
    }
  };

  const addImage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api("/api/admin/gallery", {
        method: "POST",
        body: {
          url: String(form.get("url") ?? ""),
          captionEn: String(form.get("captionEn") ?? ""),
          category: String(form.get("category") ?? "food"),
        },
      });
      const data = await api<{ images: Gallery[] }>("/api/admin/gallery");
      setGalleryState(data.images);
      router.refresh();
      success("Image added");
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      toastError("Could not add the image", err instanceof ApiClientError ? err.message : "");
    } finally {
      setPending(false);
    }
  };

  const removeImage = async (id: string) => {
    try {
      await api(`/api/admin/gallery?id=${id}`, { method: "DELETE" });
      setGalleryState((prev) => prev.filter((g) => g.id !== id));
      router.refresh();
    } catch (err) {
      toastError("Could not remove", err instanceof ApiClientError ? err.message : "");
    }
  };

  const flag = (key: string) => settings[key] === 1;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Configuration</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Settings</h1>
        </div>
        {settings.demo_mode === 1 ? <Badge tone="ember">Demo mode on â€” sample data is public</Badge> : <Badge tone="green">Live mode</Badge>}
      </div>

      <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            aria-pressed={tab === t.key}
            className={cn(
              "shrink-0 border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em]",
              tab === t.key ? "border-ink bg-ink text-ivory" : "border-ink/20 bg-white text-charcoal hover:border-ink"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab !== "hours" && tab !== "gallery" ? (
        <form onSubmit={save} className="mt-4 space-y-4" noValidate>
          {tab === "identity" ? (
            <section className="grid gap-3 border-2 border-ink bg-white p-4 sm:grid-cols-2">
              <F label="Legal / trading name" name="legal_name" value={settings.legal_name} hint="Used on invoices and legal pages." />
              <F label="Brand name shown on the site" name="brand_name" value={settings.brand_name} />
              <F label="Cuisine label" name="cuisine_label" value={settings.cuisine_label} />
              <div />
              <F label="Hero headline (English)" name="hero_headline_en" value={settings.hero_headline_en} />
              <F label="Hero headline (à¤¹à¤¿à¤‚à¤¦à¥€)" name="hero_headline_hi" value={settings.hero_headline_hi} hindi />
              <TA label="Hero supporting text (English)" name="hero_sub_en" value={settings.hero_sub_en} />
              <TA label="Hero supporting text (à¤¹à¤¿à¤‚à¤¦à¥€)" name="hero_sub_hi" value={settings.hero_sub_hi} hindi />
              <TA label="About text (English)" name="about_en" value={settings.about_en} rows={4} wide />
              <TA label="About text (à¤¹à¤¿à¤‚à¤¦à¥€)" name="about_hi" value={settings.about_hi} rows={4} hindi wide />
              <F label="Logo URL" name="logo_url" value={settings.logo_url} hint="Leave empty to use the built-in temporary mark." />
              <F label="Hero image URL" name="hero_image_url" value={settings.hero_image_url} />
              <F label="About/interior image URL" name="about_image_url" value={settings.about_image_url} wide />
              <F label="Instagram URL" name="instagram_url" value={settings.instagram_url} />
              <F label="Facebook URL" name="facebook_url" value={settings.facebook_url} />
            </section>
          ) : null}

          {tab === "contact" ? (
            <section className="grid gap-3 border-2 border-ink bg-white p-4 sm:grid-cols-2">
              <F label="Primary phone" name="phone_primary" value={settings.phone_primary} hint="Shown publicly; leave blank until verified by the owner." />
              <F label="Secondary phone" name="phone_secondary" value={settings.phone_secondary} />
              <F label="WhatsApp number" name="whatsapp_number" value={settings.whatsapp_number} />
              <F label="E-mail" name="email" value={settings.email} type="email" />
              <F label="Address line 1" name="address_line1" value={settings.address_line1} wide />
              <F label="Address line 2" name="address_line2" value={settings.address_line2} />
              <F label="City" name="city" value={settings.city} />
              <F label="State" name="state" value={settings.state} />
              <F label="PIN code" name="pincode" value={settings.pincode} />
              <F label="Google Maps link" name="maps_url" value={settings.maps_url} hint="The â€œshare â†’ copy linkâ€ URL for directions." />
              <TA label="Google Maps embed URL" name="maps_embed_url" value={settings.maps_embed_url} rows={3} wide hint="Maps â†’ Share â†’ Embed a map â†’ copy the src URL only. Required for the homepage map." />
              <F label="Google review link" name="google_review_url" value={settings.google_review_url} />
            </section>
          ) : null}

          {tab === "service" ? (
            <section className="space-y-4">
              <div className="grid gap-3 border-2 border-ink bg-white p-4 sm:grid-cols-3">
                <F label={`Tax % (${settings.tax_label})`} name="tax_percent" value={settings.tax_percent} type="number" hint="0 disables tax lines. Confirm the GST rate with the owner." />
                <F label="Tax label" name="tax_label" value={settings.tax_label} />
                <F label="Service charge %" name="service_charge_percent" value={settings.service_charge_percent} type="number" />
                <F label="Packaging charge â‚¹" name="packaging_charge_rupees" value={toRupees(Number(settings.packaging_charge_paise))} type="number" />
                <F label="Minimum order â‚¹" name="min_order_rupees" value={toRupees(Number(settings.min_order_paise))} type="number" />
                <F label="Default delivery fee â‚¹" name="default_delivery_fee_rupees" value={toRupees(Number(settings.default_delivery_fee_paise))} type="number" hint="Used as a fallback; per-zone charges live under Delivery." />
              </div>
              <div className="grid gap-2 border-2 border-ink bg-white p-4 sm:grid-cols-2">
                <Toggle name="is_accepting_orders" label="Accepting online orders" checked={flag("is_accepting_orders")} hint="Turn off to pause ordering (e.g. kitchen closed)." />
                <Toggle name="delivery_enabled" label="Home delivery" checked={flag("delivery_enabled")} hint="Requires at least one active delivery zone." />
                <Toggle name="pickup_enabled" label="Restaurant pickup" checked={flag("pickup_enabled")} />
                <Toggle name="dinein_enabled" label="QR table ordering" checked={flag("dinein_enabled")} hint="Requires active tables with QR codes." />
                <Toggle name="cod_enabled" label="Cash on delivery" checked={flag("cod_enabled")} />
                <Toggle name="online_payment_enabled" label="Online payment (Razorpay)" checked={flag("online_payment_enabled")} hint={paymentConfigured ? "Gateway keys detected." : "No Razorpay keys found in the environment â€” online payment stays disabled."} />
                <Toggle name="alert_on_new_order" label="New-order sound on the kitchen board" checked={flag("alert_on_new_order")} />
              </div>
            </section>
          ) : null}

          {tab === "reservations" ? (
            <section className="space-y-4">
              <div className="border-2 border-ink bg-white p-4">
                <Toggle name="reservation_enabled" label="Accept online reservations" checked={flag("reservation_enabled")} hint="Slots are generated from your opening hours and total active seats." />
              </div>
              <div className="grid gap-3 border-2 border-ink bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
                <F label="Slot interval (minutes)" name="reservation_slot_minutes" value={settings.reservation_slot_minutes} type="number" />
                <F label="Table hold duration (minutes)" name="reservation_duration_minutes" value={settings.reservation_duration_minutes} type="number" />
                <F label="Maximum guests per booking" name="reservation_max_guests" value={settings.reservation_max_guests} type="number" />
                <F label="Bookings open (days ahead)" name="reservation_advance_days" value={settings.reservation_advance_days} type="number" />
                <F label="Minimum lead time (minutes)" name="reservation_min_lead_minutes" value={settings.reservation_min_lead_minutes} type="number" />
              </div>
            </section>
          ) : null}

          {tab === "seo" ? (
            <section className="space-y-4">
              <div className="grid gap-3 border-2 border-ink bg-white p-4 sm:grid-cols-2">
                <F label="Meta title (English)" name="seo_title_en" value={settings.seo_title_en} wide />
                <TA label="Meta description (English)" name="seo_description_en" value={settings.seo_description_en} rows={3} wide />
                <F label="Meta title (à¤¹à¤¿à¤‚à¤¦à¥€)" name="seo_title_hi" value={settings.seo_title_hi} hindi />
                <F label="Google Analytics measurement ID" name="ga_measurement_id" value={settings.ga_measurement_id} hint="Only loaded when set â€” no tracking otherwise." />
              </div>
              <div className="border-2 border-ink bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em]">Integration status</p>
                <ul className="mt-2 space-y-1.5 text-[12px]">
                  <li className="flex justify-between"><span>Razorpay keys</span><Badge tone={paymentConfigured ? "green" : "amber"}>{paymentConfigured ? "configured" : "missing"}</Badge></li>
                  <li className="flex justify-between"><span>WhatsApp Cloud API</span><Badge tone={whatsappConfigured ? "green" : "amber"}>{whatsappConfigured ? "configured" : "missing"}</Badge></li>
                  <li className="flex justify-between"><span>E-mail provider</span><Badge tone={emailConfigured ? "green" : "amber"}>{emailConfigured ? "configured" : "missing"}</Badge></li>
                </ul>
                <p className="mt-2 text-[11px] leading-relaxed text-ash">
                  Credentials live in environment variables, never in the database. See .env.example and DEPLOYMENT.md. In demo mode all
                  outbound messages are suppressed and recorded as such.
                </p>
              </div>
              <div className="grid gap-3 border-2 border-ink bg-white p-4 sm:grid-cols-2">
                <F label="Staff alert e-mail" name="notify_email" value={settings.notify_email} />
                <F label="Staff alert WhatsApp" name="notify_whatsapp" value={settings.notify_whatsapp} />
                <div className="sm:col-span-2 border-t border-ink/10 pt-3">
                  <Toggle name="demo_mode" label="Demo mode" checked={flag("demo_mode")} hint="Keep this ON until the owner has approved the site. Demo mode blocks outbound notifications and shows the demo banner." />
                </div>
              </div>
            </section>
          ) : null}

          {error ? <p className="text-[12px] font-medium text-red-700">{error}</p> : null}
          {Object.keys(fields).length ? (
            <ul className="text-[11.5px] text-red-700">
              {Object.entries(fields).map(([k, v]) => (
                <li key={k}>
                  {k}: {v}
                </li>
              ))}
            </ul>
          ) : null}

          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />} Save {TABS.find((t) => t.key === tab)?.label}
          </Button>
        </form>
      ) : null}

      {tab === "hours" ? (
        <section className="mt-4 border-2 border-ink bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.1em]">Opening hours</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-ash">
            These hours drive the â€œOpen nowâ€ badge, the reservation slots and the schema.org opening hours. Leave a day closed until
            the owner confirms it.
          </p>
          <div className="mt-3 space-y-2">
            {hoursState.map((h) => (
              <div key={h.day_of_week} className="flex flex-wrap items-center gap-2 border border-ink/15 px-2.5 py-2">
                <span className="w-24 text-[12px] font-semibold">{DAY_NAMES[h.day_of_week]}</span>
                <label className="flex items-center gap-1.5 text-[11px]">
                  <input
                    type="checkbox"
                    checked={h.is_closed === 1}
                    onChange={(e) =>
                      setHoursState((prev) => prev.map((x) => (x.day_of_week === h.day_of_week ? { ...x, is_closed: e.target.checked ? 1 : 0 } : x)))
                    }
                    className="h-3.5 w-3.5 appearance-none border-2 border-ink checked:bg-ember"
                  />
                  Closed
                </label>
                <input
                  type="time"
                  value={h.open_time ?? ""}
                  disabled={h.is_closed === 1}
                  onChange={(e) => setHoursState((prev) => prev.map((x) => (x.day_of_week === h.day_of_week ? { ...x, open_time: e.target.value } : x)))}
                  className="h-8 border border-ink/25 px-1.5 text-[11.5px] disabled:opacity-40"
                  aria-label={`${DAY_NAMES[h.day_of_week]} opening time`}
                />
                <span className="text-ash">â†’</span>
                <input
                  type="time"
                  value={h.close_time ?? ""}
                  disabled={h.is_closed === 1}
                  onChange={(e) => setHoursState((prev) => prev.map((x) => (x.day_of_week === h.day_of_week ? { ...x, close_time: e.target.value } : x)))}
                  className="h-8 border border-ink/25 px-1.5 text-[11.5px] disabled:opacity-40"
                  aria-label={`${DAY_NAMES[h.day_of_week]} closing time`}
                />
              </div>
            ))}
          </div>
          <Button type="button" variant="primary" size="sm" className="mt-3" onClick={saveHours} disabled={pending}>
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />} Save hours
          </Button>
        </section>
      ) : null}

      {tab === "gallery" ? (
        <section className="mt-4 space-y-4">
          <div className="border-2 border-ink bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em]">Add a photograph</p>
            <form onSubmit={addImage} className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_150px_auto]">
              <input name="url" required placeholder="https://â€¦ image URL" className="h-9 border-2 border-ink/25 px-2 text-[12px]" />
              <input name="captionEn" placeholder="Caption (optional)" className="h-9 border-2 border-ink/25 px-2 text-[12px]" />
              <select name="category" className="h-9 border-2 border-ink/25 px-2 text-[12px]" aria-label="Image category">
                <option value="food">Food</option>
                <option value="interior">Interior</option>
                <option value="grill">Grill</option>
                <option value="dining">Dining</option>
                <option value="other">Other</option>
              </select>
              <Button type="submit" variant="primary" size="sm" disabled={pending}>
                <Plus className="h-3.5 w-3.5" aria-hidden /> Add
              </Button>
            </form>
            <p className="mt-1.5 text-[11px] text-ash">
              Use the restaurant&apos;s own photographs here. Pictures supplied by the build are openly licensed
              (credited on /credits); replacing them with your own is always better for guests.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {galleryState.map((img) => (
              <figure key={img.id} className="relative border-2 border-ink bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.caption_en || "Gallery image"} className="aspect-square w-full object-cover" />
                <figcaption className="flex items-center justify-between gap-1 px-2 py-1.5">
                  <span className="truncate text-[10px] text-charcoal/70">{img.caption_en || img.category}</span>
                  <button onClick={() => removeImage(img.id)} aria-label="Remove image" className="shrink-0 text-ash hover:text-red-700">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </figcaption>
                {img.is_demo === 1 ? <span className="absolute left-1 top-1 bg-ember px-1 text-[8px] font-bold uppercase text-ivory">demo</span> : null}
              </figure>
            ))}
            {!galleryState.length ? (
              <div className="col-span-full border-2 border-dashed border-ink/25 p-8 text-center text-[12px] text-ash">
                <ImagePlus className="mx-auto h-6 w-6" aria-hidden />
                No photographs yet.
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function F({
  label,
  name,
  value,
  type = "text",
  hint,
  wide,
  hindi,
}: {
  label: string;
  name: string;
  value: string | number | null | undefined;
  type?: string;
  hint?: string;
  wide?: boolean;
  hindi?: boolean;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        defaultValue={value === null || value === undefined ? "" : String(value)}
        className={hindi ? "font-hindi" : undefined}
        step={type === "number" ? "any" : undefined}
      />
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

function TA({
  label,
  name,
  value,
  rows = 2,
  hint,
  wide,
  hindi,
}: {
  label: string;
  name: string;
  value: string | number | null | undefined;
  rows?: number;
  hint?: string;
  wide?: boolean;
  hindi?: boolean;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <Label htmlFor={name}>{label}</Label>
      <Textarea id={name} name={name} rows={rows} defaultValue={value === null || value === undefined ? "" : String(value)} className={cn("min-h-0", hindi && "font-hindi")} />
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

function Toggle({ name, label, checked, hint }: { name: string; label: string; checked: boolean; hint?: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <input type="checkbox" name={name} defaultChecked={checked} value="1" className="mt-0.5 h-4 w-4 shrink-0 appearance-none border-2 border-ink checked:bg-ember" />
      <div>
        <p className="text-[12px] font-semibold text-ink">{label}</p>
        {hint ? <p className="text-[10.5px] leading-relaxed text-ash">{hint}</p> : null}
      </div>
    </div>
  );
}
