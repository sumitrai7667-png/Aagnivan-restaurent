import Link from "next/link";
import { MapPin, Phone, Mail, Instagram, Facebook, MessageCircle, Clock } from "lucide-react";
import { FlameMark } from "@/components/brand/logo";
import { fullAddress, getBusinessHours, getSettings, openState } from "@/lib/settings";
import { DAY_NAMES, formatTime12h } from "@/lib/utils";

export function SiteFooter() {
  const settings = getSettings();
  const hours = getBusinessHours();
  const state = openState(settings, hours);
  const address = fullAddress(settings);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t-2 border-ink bg-ink text-ivory">
      <div className="shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            {settings.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.logo_url} alt={settings.brand_name} className="h-9 w-9 object-contain" />
            ) : (
              <FlameMark className="text-ivory" />
            )}
            <div>
              <p className="font-display text-[17px] font-extrabold uppercase leading-none tracking-tight">{settings.brand_name}</p>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.34em] text-gold">
                {settings.cuisine_label || "Grill House"}
              </p>
            </div>
          </div>
          <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-ivory/65">
            {settings.about_en
              ? settings.about_en.slice(0, 190) + (settings.about_en.length > 190 ? "…" : "")
              : "Indian BBQ and live grill in Giridih. Family dining with grilled vegetarian and non-vegetarian starters, kebabs, soups and desserts."}
          </p>
          <div className="mt-5 flex items-center gap-2">
            {settings.instagram_url ? (
              <a href={settings.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram" className="inline-flex h-9 w-9 items-center justify-center border border-ivory/25 hover:border-gold hover:text-gold">
                <Instagram className="h-4 w-4" aria-hidden />
              </a>
            ) : null}
            {settings.facebook_url ? (
              <a href={settings.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook" className="inline-flex h-9 w-9 items-center justify-center border border-ivory/25 hover:border-gold hover:text-gold">
                <Facebook className="h-4 w-4" aria-hidden />
              </a>
            ) : null}
            {settings.whatsapp_number ? (
              <a
                href={`https://wa.me/91${settings.whatsapp_number.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="inline-flex h-9 w-9 items-center justify-center border border-ivory/25 hover:border-gold hover:text-gold"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
              </a>
            ) : null}
          </div>
        </div>

        <div>
          <p className="eyebrow-light">Explore</p>
          <ul className="mt-4 space-y-2.5 text-[13px] text-ivory/75">
            {[
              ["/menu", "Menu"],
              ["/order", "Order online"],
              ["/reservations", "Book a table"],
              ["/gallery", "Gallery"],
              ["/about", "About us"],
              ["/track", "Track an order"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="transition hover:text-gold">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow-light">Visit us</p>
          <ul className="mt-4 space-y-3 text-[13px] text-ivory/75">
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              <span>{address || "Address to be confirmed"}</span>
            </li>
            {settings.phone_primary ? (
              <li className="flex gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
                <a href={`tel:${settings.phone_primary.replace(/\s/g, "")}`} className="hover:text-gold">
                  {settings.phone_primary}
                </a>
              </li>
            ) : (
              <li className="flex gap-2.5 text-ivory/45">
                <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>Phone number to be confirmed</span>
              </li>
            )}
            {settings.email ? (
              <li className="flex gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
                <a href={`mailto:${settings.email}`} className="break-all hover:text-gold">
                  {settings.email}
                </a>
              </li>
            ) : null}
            {settings.maps_url ? (
              <li>
                <a href={settings.maps_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border-b border-gold/50 pb-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
                  Get directions
                </a>
              </li>
            ) : null}
          </ul>
        </div>

        <div>
          <p className="eyebrow-light">Opening hours</p>
          {state.known ? (
            <ul className="mt-4 space-y-1.5 text-[13px] text-ivory/75">
              {hours.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 border-b border-white/8 pb-1.5">
                  <span>{DAY_NAMES[h.day_of_week].slice(0, 3)}</span>
                  <span className="tabular-nums text-ivory/60">
                    {h.is_closed || !h.open_time || !h.close_time
                      ? "Closed"
                      : `${formatTime12h(h.open_time)} – ${formatTime12h(h.close_time)}`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 flex items-start gap-2 border border-ivory/20 px-3 py-3 text-[12px] leading-relaxed text-ivory/60">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Opening hours to be confirmed by the restaurant. Please call before visiting.
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="shell flex flex-col gap-4 py-5 text-[11px] text-ivory/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.brand_name}. All rights reserved.
          </p>
          <nav aria-label="Policies" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/privacy" className="hover:text-gold">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-gold">
              Terms &amp; Conditions
            </Link>
            <Link href="/refund-policy" className="hover:text-gold">
              Cancellation &amp; Refund
            </Link>
            <Link href="/credits" className="hover:text-gold">
              Photography credits
            </Link>
            <Link href="/faq" className="hover:text-gold">
              FAQ
            </Link>
            <Link href="/admin" className="text-ivory/30 hover:text-gold">
              Staff
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
