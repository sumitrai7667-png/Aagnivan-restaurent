import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getPolicy, renderPolicyBody } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { isLocale } from "@/lib/i18n";
import { formatDateLong } from "@/lib/utils";

type Slug = "privacy" | "terms" | "refund";

const META: Record<Slug, { path: string; title: string; description: string }> = {
  privacy: {
    path: "/privacy",
    title: "Privacy Policy",
    description:
      "How Agnivaan Grill House collects, uses and protects your personal data when you order, reserve a table or contact us.",
  },
  terms: {
    path: "/terms",
    title: "Terms and Conditions",
    description: "The terms that apply when you order food or book a table at Agnivaan Grill House.",
  },
  refund: {
    path: "/refund-policy",
    title: "Cancellation and Refund Policy",
    description: "How cancellations, refunds and order problems are handled at Agnivaan Grill House.",
  },
};

export async function policyMetadata(slug: Slug): Promise<Metadata> {
  return {
    title: META[slug].title,
    description: META[slug].description,
    alternates: { canonical: META[slug].path },
  };
}

export async function PolicyPage({ slug }: { slug: Slug }) {
  const policy = getPolicy(slug);
  if (!policy) notFound();
  const s = getSettings();
  const jar = await cookies();
  const cookieLocale = jar.get("ag_locale")?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : "en";
  const body = locale === "hi" && policy.body_hi ? policy.body_hi : policy.body_en;

  const others = (Object.keys(META) as Slug[]).filter((k) => k !== slug);

  return (
    <section className="bg-ivory">
      <div className="shell max-w-3xl py-10 sm:py-14">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-3 display text-display-sm">{locale === "hi" && policy.title_hi ? policy.title_hi : policy.title_en}</h1>
        <p className="mt-2 text-[11.5px] uppercase tracking-[0.12em] text-ash">
          {s.brand_name} · Last updated {formatDateLong(policy.updated_at.slice(0, 10))}
        </p>
        {locale === "hi" && policy.body_hi ? (
          <p className="mt-3 text-[11px] text-ash">Showing Hindi. The English version is the reference text.</p>
        ) : null}

        <div className="prose-policy mt-8" dangerouslySetInnerHTML={{ __html: renderPolicyBody(body) }} />

        <div className="mt-10 border-t-2 border-ink/10 pt-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ash">Other policies</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {others.map((key) => (
              <Link key={key} href={META[key].path} className="border-2 border-ink/20 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] hover:border-ink">
                {META[key].title}
              </Link>
            ))}
            <Link href="/faq" className="border-2 border-ink/20 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] hover:border-ink">
              FAQ
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
