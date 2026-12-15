"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Plus,
  Radio,
  Settings2,
  ShieldCheck,
  UtensilsCrossed,
  BarChart3,
  Clock,
  CalendarCheck,
  ChefHat,
  ExternalLink,
} from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { StaffRole } from "@/types/billiard";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const {
    tables,
    bookings,
    activeShift,
    setSelectedTableId,
    currentUser,
    loginAs,
    realtimeConnected,
    lastSyncedAt,
  } = useVenue();

  // Public customer-facing routes render standalone without staff sidebar
  if (pathname === "/booking" || pathname.startsWith("/table/")) {
    return <>{children}</>;
  }

  const pendingBookingsCount = bookings.filter((b) => b.status === "PENDING").length;
  const activeKdsCount = tables.reduce((acc, t) => {
    if (!t.active_session) return acc;
    return (
      acc +
      t.active_session.orders.filter(
        (o) => o.status === "PENDING" || o.status === "PREPARING"
      ).length
    );
  }, 0);

  const navItems = [
    {
      href: "/pos",
      label: "Denah 3D & POS",
      icon: Box,
      roles: ["ADMIN", "CASHIER", "KITCHEN"],
      badge: 0,
    },
    {
      href: "/bookings",
      label: "Konfirmasi Booking",
      icon: CalendarCheck,
      roles: ["ADMIN", "CASHIER"],
      badge: pendingBookingsCount,
    },
    {
      href: "/kds",
      label: "Kitchen & Bar (KDS)",
      icon: ChefHat,
      roles: ["ADMIN", "CASHIER", "KITCHEN"],
      badge: activeKdsCount,
    },
    {
      href: "/reports",
      label: "Laporan & Shift",
      icon: BarChart3,
      roles: ["ADMIN", "CASHIER"],
      badge: 0,
    },
    {
      href: "/admin/menu",
      label: "Menu FnB",
      icon: UtensilsCrossed,
      roles: ["ADMIN", "CASHIER"],
      badge: 0,
    },
    {
      href: "/admin/tables",
      label: "Master Meja 3D",
      icon: Settings2,
      roles: ["ADMIN"],
      badge: 0,
    },
    {
      href: "/login",
      label: "Switch Role",
      icon: LogIn,
      roles: ["ADMIN", "CASHIER", "KITCHEN"],
      badge: 0,
    },
  ];

  const handleQuickOpenTable = () => {
    const firstAvail = tables.find((t) => t.is_active && t.status === "AVAILABLE");
    if (firstAvail) setSelectedTableId(firstAvail.id);
    router.push("/pos");
  };

  const pageTitle =
    pathname === "/admin/tables"
      ? "Master Meja & Koordinat 3D"
      : pathname === "/admin/menu"
        ? "Manajemen Menu FnB"
        : pathname === "/reports"
          ? "Laporan Penjualan & Shift Kasir"
          : pathname === "/bookings"
            ? "Konfirmasi & Check-In Booking"
            : pathname === "/kds"
              ? "Kitchen & Bar Display System (KDS)"
              : pathname === "/login"
                ? "Autentikasi & Peran Staf"
                : "Denah Biliar 3D & POS Meja";

  return (
    <div className="flex min-h-screen bg-[#fffdf8] text-[#031f39]">
      {/* Bitly Deep Navy Collapsible Sidebar */}
      <aside
        className={`no-print sticky top-0 z-40 flex h-screen flex-col border-r border-[#0a2d4d] bg-[#031f39] text-white transition-all duration-200 ${
          collapsed ? "w-[74px]" : "w-[244px]"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link href="/pos" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ee6123] text-base font-black text-white shadow-sm">
              c
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <div className="text-base font-extrabold tracking-tight text-white">
                  cue<span className="text-[#ee6123]">3d</span>
                </div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-300">
                  Billiard POS
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Perluas sidebar" : "Lipat sidebar"}
            className="hidden h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white md:flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Bitly Orange Primary CTA */}
        <div className="p-3.5">
          <button
            type="button"
            onClick={handleQuickOpenTable}
            className={`flex w-full items-center justify-center gap-2 rounded-lg bg-[#ee6123] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#d85116] ${
              collapsed ? "px-0" : "px-3.5"
            }`}
            title="Pilih meja kosong & Open Table"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            {!collapsed && <span>Open Table Baru</span>}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || (item.href === "/pos" && pathname === "/");
            const allowed = !currentUser || item.roles.includes(currentUser.role);
            if (!allowed) return null;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-white/15 text-white ring-1 ring-white/15"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                } ${collapsed ? "justify-center px-0" : ""}`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[#ee6123]" : "text-slate-300"
                    }`}
                  />
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && item.badge > 0 && (
                  <span className="tabular-nums rounded-full bg-[#ee6123] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {!collapsed && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Portal Pelanggan
              </div>
              <Link
                href="/booking"
                target="_blank"
                className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <span>Booking Online 3D</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#ee6123]" />
              </Link>
            </div>
          )}
        </nav>

        {!collapsed && (
          <div className="border-t border-white/10 p-3.5 text-[11px] text-slate-400">
            <div className="font-semibold text-slate-200">Fase 3 · Hybrid Live</div>
            <div className="mt-0.5 text-[10px]">Booking 3D · QR Order · KDS</div>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-[#031f39]">
              {pageTitle}
            </h1>
            <p className="hidden text-[11px] text-[#52637a] sm:block">
              Single-Venue Billiard Lounge · Sinkronisasi real-time antar layar
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/reports"
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold md:flex ${
                activeShift
                  ? "border-blue-200 bg-blue-50 text-[#2a5bd7]"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              <Clock className="h-3 w-3" />
              {activeShift ? `Shift Aktif · ${activeShift.cashier_name}` : "Shift Belum Dibuka"}
            </Link>

            <div
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:flex ${
                realtimeConnected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
              title={`Terakhir sinkron: ${lastSyncedAt}`}
            >
              <Radio className="h-3 w-3 animate-pulse" />
              <span className="tabular-nums">{lastSyncedAt}</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#f4f6fa] px-2.5 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2a5bd7]" />
              <select
                aria-label="Peran aktif"
                value={currentUser?.role ?? "ADMIN"}
                onChange={(e) => loginAs(e.target.value as StaffRole)}
                className="bg-transparent text-xs font-bold text-[#031f39] outline-none"
              >
                <option value="ADMIN">ADMIN · Raka</option>
                <option value="CASHIER">CASHIER · Dina</option>
                <option value="KITCHEN">KITCHEN · Budi</option>
              </select>
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
