"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, ShoppingBag, User, Phone, Clock, ChevronRight } from "lucide-react";
import { LogoLink } from "@/components/brand/logo";
import { useCart, useSite } from "@/components/providers/site-provider";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export type NavUser = { name: string; isStaff: boolean } | null;

export function SiteHeader({
  brand,
  logoUrl,
  phone,
  openLabel,
  openKnown,
  isOpen,
  user,
}: {
  brand: string;
  logoUrl: string;
  phone: string;
  openLabel: string;
  openKnown: boolean;
  isOpen: boolean;
  user: NavUser;
}) {
  const pathname = usePathname();
  const { count } = useCart();
  const { locale, setLocale } = useSite();
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  const transparent = pathname === "/";

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => setMenuOpen(false), [pathname]);

  React.useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const links = [
    { href: "/", label: t(locale, "nav.home") },
    { href: "/menu", label: t(locale, "nav.menu") },
    { href: "/about", label: t(locale, "nav.about") },
    { href: "/gallery", label: t(locale, "nav.gallery") },
    { href: "/reservations", label: t(locale, "nav.reservations") },
    { href: "/contact", label: t(locale, "nav.contact") },
  ];

  const solid = scrolled || !transparent || menuOpen;
  const tone: "light" | "dark" = solid ? "light" : "dark";

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:border-2 focus:border-ink focus:bg-ivory focus:px-4 focus:py-2 focus:text-sm focus:font-bold"
      >
        Skip to content
      </a>

      {/* utility strip */}
      <div className={cn("hidden border-b border-white/10 bg-ink text-ivory lg:block", solid && "border-ink/10")}>
        <div className="shell flex h-9 items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em]">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  "inline-block h-1.5 w-1.5 rounded-full",
                  !openKnown ? "bg-ash" : isOpen ? "bg-emerald-400" : "bg-ember"
                )}
                aria-hidden
              />
              {openLabel}
            </span>
            <span className="text-ivory/30">|</span>
            <span className="text-ivory/70">{brand} · Giridih, Jharkhand</span>
          </div>
          <div className="flex items-center gap-5">
            {phone ? (
              <a href={`tel:${phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-gold">
                <Phone className="h-3 w-3" aria-hidden /> {phone}
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-ivory/50">
                <Phone className="h-3 w-3" aria-hidden /> Phone to be added by the restaurant
              </span>
            )}
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "hi" : "en")}
              className="border border-ivory/30 px-2 py-0.5 text-[10px] tracking-[0.2em] text-ivory/80 transition hover:border-gold hover:text-gold"
              aria-label={locale === "en" ? "हिंदी में देखें" : "View in English"}
            >
              {locale === "en" ? "हिंदी" : "EN"}
            </button>
          </div>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 transition-all duration-300",
          solid ? "border-b-2 border-ink/10 bg-ivory/95 backdrop-blur-md" : "bg-transparent"
        )}
      >
        <div className="shell flex h-[68px] items-center justify-between gap-4 lg:h-[76px]">
          <LogoLink brand={brand} logoUrl={logoUrl} tone={tone} />

          <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
            {links.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative py-2 text-[12px] font-bold uppercase tracking-[0.16em] transition-colors",
                    tone === "light" ? "text-ink/75 hover:text-ink" : "text-ivory/80 hover:text-ivory",
                    active && (tone === "light" ? "text-ink" : "text-ivory")
                  )}
                >
                  {link.label}
                  {active ? (
                    <span
                      aria-hidden
                      className={cn("absolute -bottom-0.5 left-0 h-0.5 w-full", tone === "light" ? "bg-ember" : "bg-gold")}
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/order"
              className={cn(
                "hidden border-2 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] transition sm:inline-flex",
                tone === "light"
                  ? "border-ink bg-ink text-ivory hover:bg-ember"
                  : "border-ivory/40 text-ivory hover:border-ivory hover:bg-ivory hover:text-ink"
              )}
            >
              {t(locale, "nav.order")}
            </Link>

            <Link
              href={user ? "/account" : "/login"}
              aria-label={user ? t(locale, "nav.account") : t(locale, "nav.login")}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center transition",
                tone === "light" ? "text-ink hover:bg-ink/5" : "text-ivory hover:bg-ivory/10"
              )}
            >
              <User className="h-[18px] w-[18px]" aria-hidden />
            </Link>

            <Link
              href="/cart"
              aria-label={`${t(locale, "nav.cart")}${count ? ` (${count})` : ""}`}
              className={cn(
                "relative inline-flex h-10 w-10 items-center justify-center transition",
                tone === "light" ? "text-ink hover:bg-ink/5" : "text-ivory hover:bg-ivory/10"
              )}
            >
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden />
              {count > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center bg-ember px-1 text-[10px] font-black text-ivory">
                  {count}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center border-2 lg:hidden",
                tone === "light" ? "border-ink text-ink" : "border-ivory/40 text-ivory"
              )}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex flex-col bg-ink pt-[68px] text-ivory lg:hidden"
          >
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 pb-8 pt-4">
              {links.map((link, i) => (
                <motion.div
                  key={link.href}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.03 * i, duration: 0.3 }}
                >
                  <Link
                    href={link.href}
                    className="flex items-center justify-between border-b border-white/10 py-4 font-display text-2xl font-extrabold uppercase tracking-tight"
                  >
                    {link.label}
                    <ChevronRight className="h-4 w-4 text-gold" aria-hidden />
                  </Link>
                </motion.div>
              ))}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Link href="/order" className="border-2 border-ivory bg-ivory px-4 py-3 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
                  {t(locale, "nav.order")}
                </Link>
                <Link href={user ? "/account" : "/login"} className="border-2 border-ivory/40 px-4 py-3 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-ivory">
                  {user ? t(locale, "nav.account") : t(locale, "nav.login")}
                </Link>
              </div>
              <div className="mt-6 space-y-2 text-[12px] uppercase tracking-[0.14em] text-ivory/60">
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" aria-hidden /> {openLabel}
                </p>
                {phone ? (
                  <a href={`tel:${phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-gold">
                    <Phone className="h-3.5 w-3.5" aria-hidden /> {phone}
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => setLocale(locale === "en" ? "hi" : "en")}
                  className="mt-3 border border-ivory/30 px-3 py-1.5 text-[11px]"
                >
                  {locale === "en" ? "हिंदी में देखें" : "View in English"}
                </button>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
