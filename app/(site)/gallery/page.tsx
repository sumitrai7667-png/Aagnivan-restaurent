import type { Metadata } from "next";
import Image from "next/image";
import { Camera } from "lucide-react";
import { getGallery } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { EmptyState } from "@/components/ui/section";
import { DemoTag } from "@/components/ui/badge";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Gallery — the grill, the food, the room",
  description: "Photographs of Agnivaan Grill House in Giridih: the live grill, plated dishes and the dining room.",
  alternates: { canonical: "/gallery" },
};

const CATEGORY_LABEL: Record<string, string> = {
  food: "Food",
  interior: "Interior",
  grill: "Grill",
  dining: "Dining",
  other: "Other",
};

export default async function GalleryPage() {
  const images = getGallery(48);
  const s = getSettings();
  const groups = Array.from(new Set(images.map((i) => i.category)));

  return (
    <section className="bg-ivory">
      <div className="shell py-10 sm:py-14">
        <p className="eyebrow">Gallery</p>
        <h1 className="mt-3 display text-display-md">The room, the fire, the plates</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-charcoal/75">
          Photographs of {s.brand_name} itself, plus openly licensed pictures of the same dishes. Every picture is
          credited on the <a href="/credits" className="underline decoration-gold underline-offset-2">photography credits</a>
          page, including its author and licence.
        </p>

        {images.length ? (
          <div className="mt-10 space-y-10">
            {groups.map((group) => (
              <div key={group}>
                <div className="flex items-center gap-3">
                  <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.16em]">
                    {CATEGORY_LABEL[group] ?? group}
                  </h2>
                  <span className="h-px flex-1 bg-ink/15" aria-hidden />
                  <span className="text-[11px] text-ash">{images.filter((i) => i.category === group).length}</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {images
                    .filter((i) => i.category === group)
                    .map((img, index) => (
                      <figure
                        key={img.id}
                        className={`group relative overflow-hidden border border-ink/20 ${
                          index === 0 ? "col-span-2 aspect-[4/3] sm:row-span-2 sm:aspect-square" : "aspect-square"
                        }`}
                      >
                        <Image
                          src={img.url}
                          alt={img.caption_en || `${s.brand_name} photograph`}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                          priority={img === images[0]}
                        />
                        {img.is_demo === 1 ? <DemoTag className="absolute left-2 top-2" /> : null}
                        {img.caption_en ? (
                          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent px-2 pb-1.5 pt-6 text-[10px] font-medium uppercase tracking-[0.1em] text-ivory/90">
                            {img.caption_en}
                          </figcaption>
                        ) : null}
                      </figure>
                    ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <EmptyState
              icon={<Camera className="h-7 w-7" />}
              title="No photographs published yet"
              description="The restaurant has not added any images. Owner photographs are uploaded in Admin → Settings → Gallery."
            />
          </div>
        )}
      </div>
    </section>
  );
}
