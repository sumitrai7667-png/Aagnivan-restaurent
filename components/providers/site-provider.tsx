"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api-client";
import { useToast } from "@/components/ui/toast";
import type { PublicConfig } from "@/lib/settings";
import type { Locale } from "@/lib/i18n";

/* ------------------------------------------------------------------ cart -- */

export type CartModifier = { id: string; name: string; pricePaise: number };

export type CartLine = {
  key: string;
  menuItemId: string;
  slug: string;
  name: string;
  foodType: "veg" | "non_veg" | "egg";
  imageUrl: string;
  basePricePaise: number;
  modifierOptionIds: string[];
  modifiers: CartModifier[];
  unitPricePaise: number;
  quantity: number;
  notes: string;
};

type CartState = {
  lines: CartLine[];
  tableToken: string | null;
  add: (item: Omit<CartLine, "key" | "quantity">, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  count: number;
  subtotalPaise: number;
  setTableToken: (token: string | null) => void;
  ready: boolean;
};

const CartContext = React.createContext<CartState | null>(null);
const STORAGE_KEY = "agh_cart_v1";

function lineKey(menuItemId: string, modifierOptionIds: string[], notes: string) {
  return `${menuItemId}::${[...modifierOptionIds].sort().join(",")}::${notes.trim()}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = React.useState<CartLine[]>([]);
  const [tableToken, setTableTokenState] = React.useState<string | null>(null);
  const [ready, setReady] = React.useState(false);
  const { success } = useToast();

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { lines?: CartLine[]; tableToken?: string | null };
        if (Array.isArray(parsed.lines)) setLines(parsed.lines.filter((l) => l && l.menuItemId && l.quantity > 0));
        if (parsed.tableToken) setTableTokenState(parsed.tableToken);
      }
    } catch {
      /* corrupted cart — start clean */
    }
    setReady(true);
  }, []);

  React.useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, tableToken }));
    } catch {
      /* storage full or blocked */
    }
  }, [lines, tableToken, ready]);

  const add = React.useCallback(
    (item: Omit<CartLine, "key" | "quantity">, quantity = 1) => {
      const key = lineKey(item.menuItemId, item.modifierOptionIds, item.notes ?? "");
      setLines((prev) => {
        const existing = prev.find((l) => l.key === key);
        if (existing) {
          return prev.map((l) =>
            l.key === key ? { ...l, quantity: Math.min(l.quantity + quantity, 30) } : l
          );
        }
        return [...prev, { ...item, key, quantity: Math.min(quantity, 30) }];
      });
      success(`${item.name} added`, "View your cart when you are ready to check out.");
    },
    [success]
  );

  const setQuantity = React.useCallback((key: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(quantity, 30) } : l))
    );
  }, []);

  const remove = React.useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }, []);

  const clear = React.useCallback(() => setLines([]), []);

  const setTableToken = React.useCallback((token: string | null) => setTableTokenState(token), []);

  const value = React.useMemo<CartState>(
    () => ({
      lines,
      tableToken,
      add,
      setQuantity,
      remove,
      clear,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotalPaise: lines.reduce((sum, l) => sum + l.unitPricePaise * l.quantity, 0),
      setTableToken,
      ready,
    }),
    [lines, tableToken, add, setQuantity, remove, clear, setTableToken, ready]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = React.useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}

/* --------------------------------------------------------- site + locale -- */

type SiteState = {
  config: PublicConfig;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  user: { id: string; full_name: string; roles: string[] } | null;
};

const SiteContext = React.createContext<SiteState | null>(null);

export function SiteProvider({
  config,
  initialLocale,
  user,
  children,
}: {
  config: PublicConfig;
  initialLocale: Locale;
  user: SiteState["user"];
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = React.useState<Locale>(initialLocale);
  const router = useRouter();

  const setLocale = React.useCallback(
    (next: Locale) => {
      setLocaleState(next);
      document.cookie = `ag_locale=${next}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = next === "hi" ? "hi-IN" : "en-IN";
      router.refresh();
    },
    [router]
  );

  const value = React.useMemo<SiteState>(() => ({ config, locale, setLocale, user }), [config, locale, setLocale, user]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = React.useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside <SiteProvider>");
  return ctx;
}

/* ------------------------------------------------------------ form helper -- */

export function useFormSubmit<T>(handler: (values: T) => Promise<void>) {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});

  const submit = React.useCallback(
    async (values: T) => {
      setPending(true);
      setError(null);
      setFields({});
      try {
        await handler(values);
      } catch (err) {
        if (err instanceof ApiClientError) {
          setError(err.message);
          setFields(err.fields ?? {});
        } else {
          setError("Something went wrong. Please try again.");
        }
      } finally {
        setPending(false);
      }
    },
    [handler]
  );

  return { submit, pending, error, fields, setError, setFields };
}

export { api, ApiClientError };
