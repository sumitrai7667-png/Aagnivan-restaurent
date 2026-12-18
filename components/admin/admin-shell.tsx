"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  CalendarCheck,
  QrCode,
  Users,
  Ticket,
  Bike,
  UserCog,
  LineChart,
  Settings,
  ListChecks,
  LogOut,
  Menu,
  X,
  ChefHat,
  BellRing,
} from "lucide-react";
import { api } from "@/lib/api-client";
import { cn, initials } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, permission: "orders.view" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, permission: "orders.view" },
  { href: "/admin/kitchen", label: "Kitchen board", icon: ChefHat, permission: "kitchen.board" },
  { href: "/admin/reservations", label: "Reservations", icon: CalendarCheck, permission: "reservations.view" },
  { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed, permission: "menu.manage" },
  { href: "/admin/tables", label: "Tables & QR", icon: QrCode, permission: "tables.manage" },
  { href: "/admin/customers", label: "Customers", icon: Users, permission: "customers.view" },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket, permission: "coupons.manage" },
  { href: "/admin/delivery", label: "Delivery", icon: Bike, permission: "delivery.manage" },
  { href: "/admin/staff", label: "Staff & roles", icon: UserCog, permission: "staff.manage" },
  { href: "/admin/analytics", label: "Analytics", icon: LineChart, permission: "analytics.view" },
  { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings.manage" },
  { href: "/admin/setup", label: "Setup & launch", icon: ListChecks, permission: "settings.manage" },
];

export function AdminShell({
  children,
  user,
  permissions,
  brand,
  pendingOrders,
  pendingReservations,
}: {
  children: React.ReactNode;
  user: { name: string; role: string };
  permissions: string[];
  brand: string;
  pendingOrders: number;
  pendingReservations: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  React.useEffect(() => setOpen(false), [pathname]);

  const logout = async () => {
    setSigningOut(true);
    try {
      await api("/api/auth?action=logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const items = NAV.filter((item) => permissions.includes(item.permission) || item.permission === "orders.view");

  const nav = (
    <nav aria-label="Admin sections" className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        const Icon = item.icon;
        const badge =
          item.href === "/admin/orders" && pendingOrders > 0
            ? pendingOrders
            : item.href === "/admin/reservations" && pendingReservations > 0
              ? pendingReservations
              : null;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 border-l-2 px-3 py-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] transition",
              active ? "border-ember bg-white/10 text-ivory" : "border-transparent text-ivory/60 hover:bg-white/5 hover:text-ivory"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="flex-1">{item.label}</span>
            {badge ? (
              <span className="inline-flex h-4 min-w-4 items-center justify-center bg-ember px-1 text-[9px] font-black text-ivory">{badge}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-r-2 border-ink bg-ink text-ivory lg:flex">
        <div className="border-b border-white/10 px-4 py-4">
          <p className="font-display text-[13px] font-extrabold uppercase tracking-tight">{brand}</p>
          <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.24em] text-gold">Admin console</p>
        </div>
        {nav}
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center border border-white/20 bg-white/5 font-display text-[11px] font-extrabold">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11.5px] font-semibold text-ivory">{user.name}</p>
              <p className="text-[9px] uppercase tracking-[0.16em] text-gold">{user.role.replace("_", " ")}</p>
            </div>
            <button onClick={logout} disabled={signingOut} aria-label="Sign out" className="text-ivory/50 hover:text-ivory">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <Link href="/" className="mt-3 block text-[10px] uppercase tracking-[0.14em] text-ivory/40 hover:text-gold">
            ← View public site
          </Link>
        </div>
      </aside>

      {/* mobile top bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b-2 border-ink bg-ink px-4 py-3 text-ivory lg:hidden">
          <div className="flex items-center gap-2">
            <button onClick={() => setOpen((v) => !v)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} className="border border-white/25 p-1.5">
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div>
              <p className="font-display text-[12px] font-extrabold uppercase tracking-tight">{brand}</p>
              <p className="text-[8px] uppercase tracking-[0.2em] text-gold">Admin · {user.role.replace("_", " ")}</p>
            </div>
          </div>
          <Link href="/admin/orders" className="relative" aria-label={`Orders (${pendingOrders} pending)`}>
            <BellRing className="h-5 w-5" />
            {pendingOrders > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center bg-ember px-1 text-[9px] font-black">
                {pendingOrders}
              </span>
            ) : null}
          </Link>
        </header>

        {open ? (
          <div className="border-b-2 border-ink bg-ink text-ivory lg:hidden">
            {nav}
            <button onClick={logout} className="flex w-full items-center gap-2 border-t border-white/10 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-ivory/60">
              <LogOut className="h-3.5 w-3.5" aria-hidden /> Sign out
            </button>
          </div>
        ) : null}

        <main className="min-w-0 flex-1 bg-[#F7F4EE] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>
      </div>
    </div>
  );
}
