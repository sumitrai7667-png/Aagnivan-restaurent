import type { Metadata, Viewport } from "next";
import { Archivo, Inter, Noto_Sans_Devanagari } from "next/font/google";
import { cookies } from "next/headers";
import Script from "next/script";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { CartProvider, SiteProvider } from "@/components/providers/site-provider";
import { getSessionUser } from "@/lib/auth/session";
import { fullAddress, getSettings, publicConfig, onlinePaymentsAvailable } from "@/lib/settings";
import { isLocale, type Locale } from "@/lib/i18n";

const display = Archivo({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-display",
  display: "swap",
});

const body = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const hindi = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hindi",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0B0B0B",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const s = getSettings();
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const title = s.seo_title_en || `${s.brand_name} | Family Restaurant & BBQ Grill House in ${s.city}`;
  const description =
    s.seo_description_en ||
    `${s.brand_name} — Indian BBQ, live grill, vegetarian and non-vegetarian dishes and family dining in ${s.city}, ${s.state}.`;
  return {
    metadataBase: new URL(base),
    title: { default: title, template: `%s | ${s.brand_name}` },
    description,
    applicationName: s.brand_name,
    keywords: [
      `family restaurant in ${s.city}`,
      `BBQ grill house in ${s.city}`,
      `grill restaurant in Barganda`,
      `restaurant near SSVM ${s.city}`,
      `family dining in ${s.city}`,
      "Indian BBQ",
      "live grill",
    ],
    authors: [{ name: s.brand_name }],
    openGraph: {
      type: "website",
      title,
      description,
      siteName: s.brand_name,
      locale: "en_IN",
      url: base,
      images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: s.brand_name }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og-image.svg"] },
    alternates: { canonical: "/" },
    robots: { index: s.setup_complete === 1 || s.demo_mode === 0, follow: true },
    icons: { icon: "/favicon.svg", apple: "/favicon.svg" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = getSettings();
  const jar = await cookies();
  const cookieLocale = jar.get("ag_locale")?.value;
  const locale: Locale = isLocale(cookieLocale) ? cookieLocale : "en";
  const user = await getSessionUser();

  const config = {
    ...publicConfig(s),
    onlinePaymentEnabled: onlinePaymentsAvailable(s),
    address: fullAddress(s),
  };
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || s.ga_measurement_id;

  return (
    <html lang={locale === "hi" ? "hi-IN" : "en-IN"} className={`${display.variable} ${body.variable} ${hindi.variable}`}>
      <body>
        <ToastProvider>
          <CartProvider>
            <SiteProvider
              config={config}
              initialLocale={locale}
              user={user ? { id: user.id, full_name: user.full_name, roles: user.roles } : null}
            >
              {children}
            </SiteProvider>
          </CartProvider>
        </ToastProvider>
        {gaId ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{anonymize_ip:true});`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
