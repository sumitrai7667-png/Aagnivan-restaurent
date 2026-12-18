import { cookies } from "next/headers";
import { getSessionUser, isStaff } from "@/lib/auth/session";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getBusinessHours, getSettings, openState } from "@/lib/settings";
import { isLocale, type Locale } from "@/lib/i18n";
import { DemoBanner } from "@/components/layout/demo-banner";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = getSettings();
  const hours = getBusinessHours();
  const state = openState(s, hours);
  const user = await getSessionUser();
  const jar = await cookies();
  const cookieLocale = jar.get("ag_locale")?.value;
  const locale: Locale = isLocale(cookieLocale) ? cookieLocale : "en";

  // Language preference and hours label must not be cached across requests.
  void locale;

  return (
    <div className="flex min-h-screen flex-col">
      {s.demo_mode === 1 ? <DemoBanner /> : null}
      <SiteHeader
        brand={s.brand_name}
        logoUrl={s.logo_url}
        phone={s.phone_primary}
        openLabel={state.label}
        openKnown={state.known}
        isOpen={state.open}
        user={user ? { name: user.full_name, isStaff: isStaff(user) } : null}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
