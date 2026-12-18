"use client";

import * as React from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { MenuItemCard, type MenuCardItem } from "@/components/menu/menu-item-card";
import { EmptyState } from "@/components/ui/section";
import { cn } from "@/lib/utils";

type Category = { id: string; slug: string; name_en: string; name_hi: string };

export function MenuBrowser({
  categories,
  items,
  locale = "en",
  requiredModifiers,
}: {
  categories: Category[];
  items: MenuCardItem[];
  locale?: "en" | "hi";
  requiredModifiers: string[];
}) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<string>("all");
  const [diet, setDiet] = React.useState<"all" | "veg" | "non_veg">("all");
  const [sort, setSort] = React.useState<"default" | "price_asc" | "price_desc">("default");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items.filter((item) => {
      if (category !== "all" && item.category_slug !== category) return false;
      if (diet !== "all" && item.food_type !== diet) {
        if (!(diet === "veg" && item.food_type === "egg")) return false;
      }
      if (!q) return true;
      return (
        item.name_en.toLowerCase().includes(q) ||
        (item.name_hi ?? "").toLowerCase().includes(q) ||
        (item.description_en ?? "").toLowerCase().includes(q) ||
        (item.category_name ?? "").toLowerCase().includes(q)
      );
    });
    if (sort === "price_asc") list = [...list].sort((a, b) => a.price_paise - b.price_paise);
    if (sort === "price_desc") list = [...list].sort((a, b) => b.price_paise - a.price_paise);
    return list;
  }, [items, query, category, diet, sort]);

  const activeCategory = categories.find((c) => c.slug === category);
  const activeFilters = (query ? 1 : 0) + (category !== "all" ? 1 : 0) + (diet !== "all" ? 1 : 0) + (sort !== "default" ? 1 : 0);

  const reset = () => {
    setQuery("");
    setCategory("all");
    setDiet("all");
    setSort("default");
  };

  return (
    <div>
      <div className="sticky top-[68px] z-30 -mx-5 border-y-2 border-ink bg-ivory px-5 py-3 sm:-mx-8 sm:px-8 lg:top-[76px] lg:-mx-12 lg:px-12">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ash" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={locale === "hi" ? "व्यंजन खोजें…" : "Search dishes, categories…"}
              aria-label={locale === "hi" ? "मेन्यू खोजें" : "Search the menu"}
              className="field h-11 border-ink/25 pl-9 pr-9 text-[14px]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ash hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5">
            {[
              { key: "all", label: locale === "hi" ? "सभी" : "All" },
              { key: "veg", label: locale === "hi" ? "शाकाहारी" : "Veg" },
              { key: "non_veg", label: locale === "hi" ? "मांसाहारी" : "Non-veg" },
            ].map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setDiet(option.key as typeof diet)}
                aria-pressed={diet === option.key}
                className={cn(
                  "shrink-0 border-2 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] transition",
                  diet === option.key ? "border-ink bg-ink text-ivory" : "border-ink/25 bg-white text-charcoal hover:border-ink"
                )}
              >
                {option.label}
              </button>
            ))}
            <div className="mx-1 h-6 w-px shrink-0 bg-ink/15" aria-hidden />
            <label className="sr-only" htmlFor="sort">
              Sort dishes
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="h-[38px] shrink-0 border-2 border-ink/25 bg-white px-2 text-[11px] font-bold uppercase tracking-[0.1em] text-charcoal"
            >
              <option value="default">Menu order</option>
              <option value="price_asc">Price: low → high</option>
              <option value="price_desc">Price: high → low</option>
            </select>
          </div>
        </div>

        <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={cn(
              "shrink-0 border-b-2 px-1 pb-1 text-[12px] font-bold uppercase tracking-[0.1em] transition",
              category === "all" ? "border-ember text-ink" : "border-transparent text-ash hover:text-ink"
            )}
          >
            Full menu
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.slug)}
              aria-pressed={category === c.slug}
              className={cn(
                "shrink-0 border-b-2 px-1 pb-1 text-[12px] font-bold uppercase tracking-[0.1em] transition",
                category === c.slug ? "border-ember text-ink" : "border-transparent text-ash hover:text-ink"
              )}
            >
              {locale === "hi" && c.name_hi ? c.name_hi : c.name_en}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-ash">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
          {filtered.length} {filtered.length === 1 ? "dish" : "dishes"}
          {activeCategory ? ` · ${activeCategory.name_en}` : ""}
        </p>
        {activeFilters > 0 ? (
          <button type="button" onClick={reset} className="text-[11px] font-bold uppercase tracking-[0.12em] text-ember underline underline-offset-4">
            Clear filters ({activeFilters})
          </button>
        ) : null}
      </div>

      {filtered.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <MenuItemCard
              key={item.id}
              item={{ ...item, has_required_modifiers: requiredModifiers.includes(item.id) }}
              locale={locale}
            />
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <EmptyState
            title="No dishes match those filters"
            description="Try a different category, switch the veg filter, or clear the search."
            action={
              <button type="button" onClick={reset} className="btn btn-outline">
                Clear filters
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
