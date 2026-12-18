"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, LayoutDashboard, ShoppingBag, CalendarCheck, MapPin, Settings } from "lucide-react";
import { api } from "@/lib/api-client";
import { cn, initials } from "@/lib/utils";

const TABS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "Orders", icon: ShoppingBag },
  { href: "/account/reservations", label: "Reservations", icon: CalendarCheck },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/settings", label: "Settings", icon: Settings },
];

export function AccountNav({ name, email, isStaff }: { name: string; email: string | null; isStaff: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  const logout = async () => {
    setPending(true);
    try {
      await api("/api/auth?action=logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="border-2 border-ink bg-white/60">
      <div className="flex items-center gap-3 border-b-2 border-ink/10 p-4">
        <span className="flex h-11 w-11 items-center justify-center border-2 border-ink bg-ink font-display text-sm font-extrabold text-ivory">
          {initials(name)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-[14px] font-extrabold uppercase tracking-tight">{name}</p>
          <p className="truncate text-[11px] text-ash">{email ?? "No e-mail on file"}</p>
        </div>
      </div>
      <nav aria-label="Account" className="no-scrollbar flex overflow-x-auto lg:flex-col">
        {TABS.map((tab) => {
          const active = tab.href === "/account" ? pathname === "/account" : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2 border-b border-ink/8 px-4 py-3 text-[11.5px] font-bold uppercase tracking-[0.1em] transition last:border-0 lg:border-b last:lg:border-0",
                active ? "bg-ink text-ivory" : "text-charcoal/75 hover:bg-ink/5"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {tab.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t-2 border-ink/10 p-3">
        {isStaff ? (
          <Link href="/admin" className="mb-2 flex items-center gap-2 px-2 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-ember">
            <LayoutDashboard className="h-3.5 w-3.5" aria-hidden /> Staff dashboard
          </Link>
        ) : null}
        <button
          type="button"
          onClick={logout}
          disabled={pending}
          className="flex w-full items-center gap-2 px-2 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-ash hover:text-ink"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden /> {pending ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );
}
