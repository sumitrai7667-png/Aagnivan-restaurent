import type { Metadata } from "next";
import { MapPin, Phone, Mail, MessageCircle, Clock, ArrowUpRight } from "lucide-react";
import { getSettings, getBusinessHours, openState, fullAddress } from "@/lib/settings";
import { ContactForm } from "@/components/contact/contact-form";
import { DAY_NAMES, formatTime12h } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact & directions",
  description:
    "Contact Agnivaan Grill House, Barganda Chowk, Power House Road, Near SSVM, Giridih, Jharkhand 815301. Phone, WhatsApp, e-mail and directions.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const s = getSettings();
  const hours = getBusinessHours();
  const state = openState(s, hours);
  const address = fullAddress(s);

  return (
    <section className="bg-ivory">
      <div className="shell py-10 sm:py-14">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-3 display text-display-md">Come find us</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-charcoal/75">
          The restaurant is at Barganda Chowk on Power House Road, near SSVM. For a table today, a large group or an order in
          progress, calling is always fastest.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-4">
            <div className="border-2 border-ink bg-white/60 p-5">
              <p className="flex items-start gap-3 text-[13.5px] leading-relaxed text-charcoal/80">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember" aria-hidden />
                <span>{address || "Full address to be confirmed by the restaurant"}</span>
              </p>
              <div className="mt-4 space-y-2.5 border-t border-ink/10 pt-4 text-[13px]">
                {s.phone_primary ? (
                  <a href={`tel:${s.phone_primary.replace(/\s/g, "")}`} className="flex items-center gap-3 text-charcoal hover:text-ember">
                    <Phone className="h-4 w-4 text-ember" aria-hidden /> {s.phone_primary}
                    {s.phone_secondary ? <span className="text-ash">· {s.phone_secondary}</span> : null}
                  </a>
                ) : (
                  <p className="flex items-center gap-3 text-ash">
                    <Phone className="h-4 w-4" aria-hidden /> Phone number pending owner confirmation
                  </p>
                )}
                {s.whatsapp_number ? (
                  <a
                    href={`https://wa.me/91${s.whatsapp_number.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 text-charcoal hover:text-ember"
                  >
                    <MessageCircle className="h-4 w-4 text-ember" aria-hidden /> WhatsApp {s.whatsapp_number}
                  </a>
                ) : (
                  <p className="flex items-center gap-3 text-ash">
                    <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp number pending confirmation
                  </p>
                )}
                {s.email ? (
                  <a href={`mailto:${s.email}`} className="flex items-center gap-3 break-all text-charcoal hover:text-ember">
                    <Mail className="h-4 w-4 shrink-0 text-ember" aria-hidden /> {s.email}
                  </a>
                ) : (
                  <p className="flex items-center gap-3 text-ash">
                    <Mail className="h-4 w-4" aria-hidden /> E-mail pending confirmation
                  </p>
                )}
              </div>
              {s.maps_url ? (
                <a
                  href={s.maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 border-2 border-ink bg-ink px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ivory"
                >
                  Get directions <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
              ) : null}
            </div>

            <div className="border-2 border-ink bg-white/60 p-5">
              <p className="flex items-center gap-2 font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">
                <Clock className="h-4 w-4 text-ember" aria-hidden /> {state.label}
              </p>
              {state.known ? (
                <ul className="mt-3 space-y-1 text-[12.5px]">
                  {hours.map((h) => (
                    <li key={h.id} className="flex justify-between gap-4 border-b border-ink/8 py-1 last:border-0">
                      <span className="text-charcoal/75">{DAY_NAMES[h.day_of_week]}</span>
                      <span className="tabular-nums text-ash">
                        {h.is_closed || !h.open_time || !h.close_time
                          ? "Closed"
                          : `${formatTime12h(h.open_time)} – ${formatTime12h(h.close_time)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[12px] leading-relaxed text-ash">
                  Opening hours have not been confirmed by the restaurant yet. Please call before travelling.
                </p>
              )}
            </div>

            <div className="relative min-h-[240px] border-2 border-ink bg-charcoal">
              {s.maps_embed_url ? (
                <iframe
                  src={s.maps_embed_url}
                  title={`Map to ${s.brand_name}`}
                  className="h-full min-h-[240px] w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <MapPin className="h-6 w-6 text-gold" aria-hidden />
                  <p className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-ivory/80">Map not configured</p>
                  <p className="max-w-xs text-[11.5px] leading-relaxed text-ivory/50">
                    The owner can paste a Google Maps embed URL in Admin → Settings → Location.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div>
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
