"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Rocket, Trash2, AlertTriangle } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function SetupActions({ demoMode, demoItems }: { demoMode: boolean; demoItems: number }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [pending, setPending] = React.useState<"purge" | "live" | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const run = async (action: "purge_demo" | "go_live") => {
    if (action === "purge_demo" && !window.confirm("Delete ALL demo dishes, tables, photos, highlights and coupons? This cannot be undone.")) return;
    if (action === "go_live" && !window.confirm("Mark the site as live and switch off the demo banner?")) return;
    setPending(action === "purge_demo" ? "purge" : "live");
    setMessage(null);
    try {
      await api("/api/admin/setup", { method: "POST", body: { action } });
      success(action === "purge_demo" ? "Demo data removed" : "Site is live", action === "purge_demo" ? "Add the real menu next." : "The demo banner is hidden.");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) setMessage(err.message);
      else toastError("Action failed", "Please try again.");
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="danger" size="sm" onClick={() => run("purge_demo")} disabled={pending !== null || demoItems === 0}>
          {pending === "purge" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Trash2 className="h-3.5 w-3.5" aria-hidden />}
          Remove all demo data ({demoItems} dishes)
        </Button>
        <Button variant="primary" size="sm" onClick={() => run("go_live")} disabled={pending !== null || demoItems > 0}>
          {pending === "live" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Rocket className="h-3.5 w-3.5" aria-hidden />}
          Mark site as live
        </Button>
      </div>
      {demoMode ? (
        <p className="flex items-start gap-2 border-2 border-ember bg-ember/10 px-3 py-2 text-[11.5px] leading-relaxed text-charcoal">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ember" aria-hidden />
          Demo mode suppresses every outbound WhatsApp/e-mail message and shows the demo banner to visitors.
        </p>
      ) : null}
      {message ? <p className="text-[12px] font-medium text-red-700">{message}</p> : null}
    </div>
  );
}
