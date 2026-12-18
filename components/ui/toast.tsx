"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Toast = { id: string; title: string; description?: string; tone: "success" | "error" | "info" };
type ToastContextValue = {
  toast: (input: { title: string; description?: string; tone?: Toast["tone"] }) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<Toast[]>([]);

  const remove = React.useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    (input: { title: string; description?: string; tone?: Toast["tone"] }) => {
      const id = Math.random().toString(36).slice(2);
      setItems((prev) => [...prev.slice(-3), { id, tone: input.tone ?? "info", title: input.title, description: input.description }]);
      setTimeout(() => remove(id), 5200);
    },
    [remove]
  );

  const value = React.useMemo<ToastContextValue>(
    () => ({
      toast,
      success: (title, description) => toast({ title, description, tone: "success" }),
      error: (title, description) => toast({ title, description, tone: "error" }),
    }),
    [toast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "pointer-events-auto flex w-full max-w-sm items-start gap-3 border-2 border-ink bg-ivory px-4 py-3 shadow-brutal-sm",
                t.tone === "error" && "bg-red-50"
              )}
            >
              <span className="mt-0.5 shrink-0">
                {t.tone === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden />
                ) : t.tone === "error" ? (
                  <AlertCircle className="h-4 w-4 text-red-700" aria-hidden />
                ) : (
                  <Info className="h-4 w-4 text-ink" aria-hidden />
                )}
              </span>
              <div className="flex-1">
                <p className="font-sans text-[13px] font-bold text-ink">{t.title}</p>
                {t.description ? <p className="mt-0.5 text-[12px] leading-relaxed text-charcoal/75">{t.description}</p> : null}
              </div>
              <button onClick={() => remove(t.id)} aria-label="Dismiss notification" className="shrink-0 text-ash hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
