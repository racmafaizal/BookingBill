"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Box,
  LayoutGrid,
  LogIn,
  Radio,
  Settings2,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { StaffRole } from "@/types/billiard";

export function TopNav() {
  const pathname = usePathname();
  const { currentUser, loginAs, realtimeConnected, lastSyncedAt } = useVenue();

  const navItems = [
    { href: "/pos", label: "Denah 3D & POS", icon: Box, roles: ["ADMIN", "CASHIER", "KITCHEN"] },
    { href: "/admin/tables", label: "Master Meja 3D", icon: Settings2, roles: ["ADMIN"] },
    { href: "/login", label: "Switch Role", icon: LogIn, roles: ["ADMIN", "CASHIER", "KITCHEN"] },
  ];

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-slate-800 bg-[#0b0f14]/95 px-4 backdrop-blur">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <Link href="/pos" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-cyan-500/40 bg-cyan-500/15 text-cyan-400">
            <LayoutGrid className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-slate-100">
              CUE<span className="text-cyan-400">3D</span> POS
            </div>
            <div className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
              Fase 1 · Localhost Preview
            </div>
          </div>
        </Link>

        {/* Nav Links */}
        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href === "/pos" && pathname === "/");
            const allowed = !currentUser || item.roles.includes(currentUser.role);
            if (!allowed) return null;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-slate-800 text-slate-50 ring-1 ring-slate-700"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
          <span className="ml-2 inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900/80 px-2 py-1 text-[11px] text-slate-500">
            <UtensilsCrossed className="h-3 w-3" />
            FnB &amp; KDS (Fase 2–3)
          </span>
        </nav>
      </div>

      {/* Right Status & Quick Role Switch */}
      <div className="flex items-center gap-3">
        {/* Realtime Sync Pill */}
        <div
          className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:flex ${
            realtimeConnected
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-amber-500/30 bg-amber-500/10 text-amber-400"
          }`}
          title={`Terakhir sinkron: ${lastSyncedAt}`}
        >
          <Radio className="h-3 w-3 animate-pulse" />
          <span>{realtimeConnected ? "Realtime Sync" : "Reconnecting..."}</span>
          <span className="tabular-nums text-[10px] opacity-75">· {lastSyncedAt}</span>
        </div>

        {/* Quick RBAC Switcher */}
        <div className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2 py-1">
          <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
          <select
            aria-label="Peran aktif"
            value={currentUser?.role ?? "ADMIN"}
            onChange={(e) => loginAs(e.target.value as StaffRole)}
            className="bg-transparent text-xs font-semibold text-slate-200 outline-none"
          >
            <option value="ADMIN" className="bg-slate-900">
              ADMIN · Raka
            </option>
            <option value="CASHIER" className="bg-slate-900">
              CASHIER · Dina
            </option>
            <option value="KITCHEN" className="bg-slate-900">
              KITCHEN · Budi
            </option>
          </select>
        </div>
      </div>
    </header>
  );
}
