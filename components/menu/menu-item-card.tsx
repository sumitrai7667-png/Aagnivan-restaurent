"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, Flame } from "lucide-react";
import { FoodMarker, DemoTag } from "@/components/ui/badge";
import { FlameMark } from "@/components/brand/logo";
import { useCart } from "@/components/providers/site-provider";
import { cn, inr } from "@/lib/utils";

export type MenuCardItem = {
  id: string;
  slug: string;
  name_en: string;
  name_hi: string;
  description_en: string;
  price_paise: number;
  compare_at_price_paise: number | null;
  image_url: string;
  food_type: "veg" | "non_veg" | "egg";
  is_available: number;
  is_demo: number;
  is_combo: number;
  spice_level: number;
  category_slug?: string;
  category_name?: string;
  has_required_modifiers?: boolean;
};

export function ImageFallback({ label = "Photo to be added", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex h-full w-full flex-col items-center justify-center gap-2 bg-charcoal text-ivory/40", className)}>
      <FlameMark className="h-8 w-8 text-ivory/25" />
      <span className="px-3 text-center text-[9px] font-semibold uppercase tracking-[0.16em]">{label}</span>
    </div>
  );
}

export function MenuItemCard({
  item,
  locale = "en",
  priority = false,
  variant = "grid",
}: {
  item: MenuCardItem;
  locale?: "en" | "hi";
  priority?: boolean;
  variant?: "grid" | "list";
}) {
  const { add } = useCart();
  const name = locale === "hi" && item.name_hi ? item.name_hi : item.name_en;
  const description = item.description_en;
  const unavailable = item.is_available !== 1;

  const onAdd = () => {
    if (item.has_required_modifiers) return;
    add({
      menuItemId: item.id,
      slug: item.slug,
      name: item.name_en,
      foodType: item.food_type,
      imageUrl: item.image_url,
      basePricePaise: item.price_paise,
      modifierOptionIds: [],
      modifiers: [],
      unitPricePaise: item.price_paise,
      notes: "",
    });
  };

  const addControl = item.has_required_modifiers ? (
    <Link
      href={`/menu/${item.slug}`}
      className="btn btn-sm border-ink bg-ivory text-ink hover:bg-ink hover:text-ivory"
      aria-label={`Choose options for ${item.name_en}`}
    >
      Choose options
    </Link>
  ) : (
    <button
      type="button"
      onClick={onAdd}
      disabled={unavailable}
      className="btn btn-sm border-ink bg-ink text-ivory hover:bg-ember disabled:cursor-not-allowed"
      aria-label={`Add ${item.name_en} to cart`}
    >
      <Plus className="h-3.5 w-3.5" aria-hidden />
      Add
    </button>
  );

  if (variant === "list") {
    return (
      <article className="group flex gap-4 border-b border-ink/12 py-5 last:border-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <FoodMarker type={item.food_type} />
            {item.is_demo === 1 ? <DemoTag /> : null}
            {item.is_combo === 1 ? <span className="chip">Combo</span> : null}
            {unavailable ? <span className="chip border-red-700/40 text-red-800">Unavailable</span> : null}
          </div>
          <h3 className="mt-2 font-display text-[17px] font-bold leading-tight tracking-tight text-ink">
            <Link href={`/menu/${item.slug}`} className="hover:text-ember">
              {name}
            </Link>
          </h3>
          {description ? <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-charcoal/70">{description}</p> : null}
          <div className="mt-3 flex items-center gap-3">
            <span className="font-display text-[15px] font-extrabold tabular-nums text-ink">{inr(item.price_paise)}</span>
            {item.compare_at_price_paise ? (
              <span className="text-[12px] text-ash line-through">{inr(item.compare_at_price_paise)}</span>
            ) : null}
            {addControl}
          </div>
        </div>
        <Link href={`/menu/${item.slug}`} className="relative h-[92px] w-[92px] shrink-0 overflow-hidden border border-ink/15 sm:h-[110px] sm:w-[110px]">
          {item.image_url ? (
            <Image src={item.image_url} alt={item.name_en} fill sizes="112px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <ImageFallback label="No photo" />
          )}
        </Link>
      </article>
    );
  }

  return (
    <article className="brutal-hover group flex flex-col border-2 border-ink bg-white/60">
      <Link href={`/menu/${item.slug}`} className="relative block aspect-[4/3] overflow-hidden border-b-2 border-ink">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.name_en}
            fill
            priority={priority}
            sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 420px"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <ImageFallback />
        )}
        <div className="absolute left-2 top-2 flex items-center gap-1.5">
          <span className="flex h-6 w-6 items-center justify-center border border-ink bg-ivory">
            <FoodMarker type={item.food_type} />
          </span>
          {item.is_demo === 1 ? <DemoTag /> : null}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-[16px] font-bold leading-tight tracking-tight text-ink">
            <Link href={`/menu/${item.slug}`} className="hover:text-ember">
              {name}
            </Link>
          </h3>
          {item.is_combo === 1 ? <span className="chip shrink-0">Combo</span> : null}
        </div>
        {description ? <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-charcoal/65">{description}</p> : null}
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <span className="font-display text-[17px] font-extrabold tabular-nums text-ink">{inr(item.price_paise)}</span>
            {item.compare_at_price_paise ? (
              <span className="ml-2 text-[11px] text-ash line-through">{inr(item.compare_at_price_paise)}</span>
            ) : null}
            {item.spice_level >= 2 ? (
              <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ember">
                <Flame className="h-3 w-3" aria-hidden /> Spicy
              </span>
            ) : null}
          </div>
          {addControl}
        </div>
      </div>
    </article>
  );
}
