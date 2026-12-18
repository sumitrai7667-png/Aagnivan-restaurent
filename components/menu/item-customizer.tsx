"use client";

import * as React from "react";
import { Minus, Plus, ShoppingBag, AlertCircle } from "lucide-react";
import { useCart } from "@/components/providers/site-provider";
import type { ModifierGroup } from "@/lib/content";
import { cn, inr } from "@/lib/utils";

export function ItemCustomizer({
  item,
  groups,
  locale = "en",
}: {
  item: {
    id: string;
    slug: string;
    name: string;
    pricePaise: number;
    foodType: "veg" | "non_veg" | "egg";
    imageUrl: string;
    available: boolean;
  };
  groups: ModifierGroup[];
  locale?: "en" | "hi";
}) {
  const { add } = useCart();
  const [selected, setSelected] = React.useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const g of groups) {
      const defaults = g.options.filter((o) => o.is_default === 1 && o.is_available === 1).map((o) => o.id);
      initial[g.id] = defaults.length ? defaults : [];
    }
    return initial;
  });
  const [quantity, setQuantity] = React.useState(1);
  const [notes, setNotes] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);

  const toggle = (group: ModifierGroup, optionId: string) => {
    setSelected((prev) => {
      const current = prev[group.id] ?? [];
      const has = current.includes(optionId);
      if (group.max_select === 1) return { ...prev, [group.id]: has ? [] : [optionId] };
      if (has) return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      if (current.length >= group.max_select) return prev;
      return { ...prev, [group.id]: [...current, optionId] };
    });
  };

  const chosenOptions = React.useMemo(
    () =>
      groups.flatMap((g) =>
        (selected[g.id] ?? [])
          .map((id) => g.options.find((o) => o.id === id))
          .filter(Boolean)
          .map((o) => ({ id: o!.id, name: locale === "hi" && o!.name_hi ? o!.name_hi : o!.name_en, pricePaise: o!.price_paise }))
      ),
    [groups, selected, locale]
  );

  const unitPrice = item.pricePaise + chosenOptions.reduce((sum, o) => sum + o.pricePaise, 0);
  const total = unitPrice * quantity;

  const onAdd = () => {
    for (const g of groups) {
      if (g.is_required === 1 && (selected[g.id] ?? []).length < Math.max(1, g.min_select)) {
        setError(`Choose an option for â€œ${g.name_en}â€.`);
        return;
      }
    }
    setError(null);
    add(
      {
        menuItemId: item.id,
        slug: item.slug,
        name: item.name,
        foodType: item.foodType,
        imageUrl: item.imageUrl,
        basePricePaise: item.pricePaise,
        modifierOptionIds: chosenOptions.map((o) => o.id),
        modifiers: chosenOptions,
        unitPricePaise: unitPrice,
        notes,
      },
      quantity
    );
    setOpen(true);
  };

  return (
    <div className="border-2 border-ink bg-white/70">
      <div className="border-b-2 border-ink/10 px-5 py-4">
        <p className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em] text-ink">Customise</p>
        <p className="mt-1 text-[12px] text-ash">Options and prices come from the restaurant&apos;s own settings.</p>
      </div>

      {groups.map((group) => (
        <fieldset key={group.id} className="border-b border-ink/10 px-5 py-4">
          <legend className="flex w-full items-center justify-between gap-3">
            <span className="font-sans text-[13px] font-bold text-ink">
              {locale === "hi" && group.name_hi ? group.name_hi : group.name_en}
              {group.is_required === 1 ? <span className="ml-1 text-ember">*</span> : null}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ash">
              {group.is_required === 1 ? "Required" : group.max_select > 1 ? `Up to ${group.max_select}` : "Optional"}
            </span>
          </legend>
          <div className="mt-3 space-y-2">
            {group.options
              .filter((o) => o.is_available === 1 || selected[group.id]?.includes(o.id))
              .map((option) => {
                const checked = (selected[group.id] ?? []).includes(option.id);
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 border px-3 py-2.5 text-[13px] transition",
                      checked ? "border-ink bg-ivory" : "border-ink/15 bg-white hover:border-ink/40",
                      option.is_available !== 1 && "cursor-not-allowed opacity-50"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type={group.max_select === 1 ? "radio" : "checkbox"}
                        name={group.id}
                        checked={checked}
                        disabled={option.is_available !== 1}
                        onChange={() => toggle(group, option.id)}
                        className="h-4 w-4 appearance-none border-2 border-ink checked:bg-ember"
                      />
                      <span className="text-charcoal">{locale === "hi" && option.name_hi ? option.name_hi : option.name_en}</span>
                    </span>
                    <span className="tabular-nums text-[12px] font-semibold text-ash">
                      {option.price_paise > 0 ? `+ ${inr(option.price_paise)}` : "Included"}
                    </span>
                  </label>
                );
              })}
          </div>
        </fieldset>
      ))}

      <div className="border-b border-ink/10 px-5 py-4">
        <label htmlFor="item-notes" className="label">
          Kitchen note <span className="font-normal normal-case tracking-normal text-ash">(optional)</span>
        </label>
        <textarea
          id="item-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value.slice(0, 300))}
          rows={2}
          placeholder="Less spicy, no onion, allergy noteâ€¦"
          className="field min-h-0 resize-none text-[13px]"
        />
      </div>

      <div className="px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center border-2 border-ink" role="group" aria-label="Quantity">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              className="flex h-10 w-10 items-center justify-center disabled:opacity-40"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span aria-live="polite" className="w-10 text-center font-display text-sm font-extrabold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(30, q + 1))}
              disabled={quantity >= 30}
              className="flex h-10 w-10 items-center justify-center disabled:opacity-40"
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ash">Item total</p>
            <p className="font-display text-xl font-extrabold tabular-nums text-ink">{inr(total)}</p>
          </div>
        </div>

        {error ? (
          <p className="mt-3 flex items-start gap-1.5 text-[12px] font-medium text-red-700" role="alert">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
          </p>
        ) : null}

        {open ? (
          <p className="mt-3 border-2 border-emerald-700 bg-emerald-50 px-3 py-2 text-[12px] font-medium text-emerald-900" role="status">
            Added to your cart.{" "}
            <a href="/cart" className="underline underline-offset-2">
              View cart
            </a>{" "}
            or{" "}
            <a href="/checkout" className="underline underline-offset-2">
              check out
            </a>
            .
          </p>
        ) : null}

        <button
          type="button"
          onClick={onAdd}
          disabled={!item.available}
          className="btn btn-primary btn-block mt-4"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden />
          {item.available ? "Add to cart" : "Currently unavailable"}
        </button>
        {!item.available ? (
          <p className="mt-2 text-center text-[11px] text-ash">Call the restaurant to check when this dish is back.</p>
        ) : null}
      </div>
    </div>
  );
}
