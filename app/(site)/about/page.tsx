import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Flame, Users, Leaf, HeartHandshake, MapPin } from "lucide-react";
import { getSettings, getBusinessHours, openState, fullAddress } from "@/lib/settings";
import { getGallery } from "@/lib/content";
import { SectionHeading, EmptyState } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { DAY_NAMES, formatTime12h } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "About us — Live grill & family dining in Giridih",
  description:
    "Agnivaan Grill House is a family grill house at Barganda Chowk, Giridih — live grill, charcoal-grilled starters and kebabs, soups, desserts and a 31-dish vegetarian and non-vegetarian menu.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const s = getSettings();
  const hours = getBusinessHours();
  const state = openState(s, hours);
  const gallery = getGallery(3);

  return (
    <>
      <section className="border-b-2 border-ink bg-ink text-ivory">
        <div className="shell grid gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_0.85fr] lg:items-end">
          <div>
            <p className="eyebrow-light">Our story</p>
            <h1 className="mt-3 display text-display-md">
              Fire, family
              <br />
              and flavour.
            </h1>
            <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-ivory/70">
              {s.about_en ||
                `Agnivaan Grill House is a grill house in ${s.city}, ${s.state}. We cook charcoal-grilled starters, kebabs, soups and desserts over live fire for families, friends and anyone who wants a proper sit-down meal.`}
            </p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden border-2 border-ivory/20">
            {s.about_image_url ? (
              <Image src={s.about_image_url} alt={`Inside ${s.brand_name}`} fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" priority />
            ) : (
              <div className="flex h-full items-center justify-center bg-charcoal text-[10px] uppercase tracking-[0.16em] text-ivory/40">
                Interior photo to be uploaded
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="bg-ivory">
        <div className="shell grid gap-12 py-14 lg:grid-cols-[0.95fr_1.05fr] lg:py-20">
          <div>
            <SectionHeading eyebrow="What we do" title="A grill house, not a menu of shortcuts" />
            <div className="mt-6 space-y-4 text-[14px] leading-relaxed text-charcoal/80">
              <p>
                Our kitchen is built around fire: a live grill and charcoal. Dishes are grilled to order, so the table gets food that
                is still hot and still sizzling. Our 31-dish menu keeps both vegetarian and non-vegetarian guests properly fed, with
                grilled starters and kebabs, hot soups and house desserts.
              </p>
              <p>
                We are at Barganda Chowk on Power House Road, near SSVM — easy to reach whether you are coming from the main market or
                from the bypass. Families, groups and celebrations are what the room is designed for.
              </p>
              <p className="border-l-2 border-ember pl-4 text-[13px] text-ash">
                This page is written by the restaurant. Claims about awards, ratings or specialties are only published once the owner
                confirms them — you will not find invented statistics here.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-px border border-ink/15 bg-ink/15">
              <Cell icon={<Flame className="h-4 w-4" />} label="Kitchen" value="Live grill & charcoal" />
              <Cell icon={<Leaf className="h-4 w-4" />} label="Menu" value="Veg & non-veg" />
              <Cell icon={<Users className="h-4 w-4" />} label="Made for" value="Families & groups" />
              <Cell icon={<HeartHandshake className="h-4 w-4" />} label="Orders" value="Dine-in, pickup, delivery" />
            </div>
          </div>

          <div className="space-y-5">
            <div className="border-2 border-ink bg-white/60 p-5">
              <p className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Visit</p>
              <p className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-charcoal/80">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember" aria-hidden />
                {fullAddress(s) || "Address to be confirmed"}
              </p>
              {s.maps_url ? (
                <a href={s.maps_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex border-b border-ember/50 pb-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ember">
                  Open in Google Maps
                </a>
              ) : null}
              <div className="mt-4 border-t border-ink/10 pt-3">
                <p className="font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">{state.label}</p>
                {state.known ? (
                  <ul className="mt-2 space-y-1 text-[12px]">
                    {hours.map((h) => (
                      <li key={h.id} className="flex justify-between gap-4 border-b border-ink/5 py-0.5">
                        <span className="text-charcoal/70">{DAY_NAMES[h.day_of_week]}</span>
                        <span className="tabular-nums text-ash">
                          {h.is_closed || !h.open_time || !h.close_time
                            ? "Closed"
                            : `${formatTime12h(h.open_time)} – ${formatTime12h(h.close_time)}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[12px] leading-relaxed text-ash">
                    Hours have not been confirmed yet. Please call the restaurant before travelling.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {gallery.length ? (
                gallery.map((img) => (
                  <div key={img.id} className="relative aspect-square overflow-hidden border border-ink/20">
                    <Image src={img.url} alt={img.caption_en || s.brand_name} fill sizes="200px" className="object-cover" />
                  </div>
                ))
              ) : (
                <div className="col-span-3">
                  <EmptyState title="Photos coming soon" description="The restaurant has not published photographs yet." />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t-2 border-ink bg-ivory">
        <div className="shell flex flex-col items-start justify-between gap-4 py-10 sm:flex-row sm:items-center">
          <p className="max-w-lg font-display text-[clamp(1.3rem,2.6vw,1.9rem)] font-extrabold uppercase leading-tight tracking-tight">
            Come hungry. Bring the family.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/menu" variant="primary">
              See the menu
            </ButtonLink>
            <ButtonLink href="/reservations" variant="outline">
              Book a table
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}

function Cell({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-ivory px-3 py-3">
      <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-ash">
        <span className="text-ember">{icon}</span>
        {label}
      </p>
      <p className="mt-1 text-[12.5px] font-semibold text-charcoal">{value}</p>
    </div>
  );
}
