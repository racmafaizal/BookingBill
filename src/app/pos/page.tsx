"use client";

import dynamic from "next/dynamic";
import React from "react";
import { AlertTriangle, Box, Map } from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { STATUS_META, TableStatus } from "@/types/billiard";
import { FloorPlan2D } from "@/components/floorplan-2d/FloorPlan2D";
import { TableActionDrawer } from "@/components/pos/TableActionDrawer";

const BilliardLounge3D = dynamic(
  () =>
    import("@/components/scene/BilliardLounge3D").then(
      (mod) => mod.BilliardLounge3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#031f39] text-xs font-medium text-slate-300">
        Memuat kanvas 3D Three.js...
      </div>
    ),
  }
);

export default function PosPage() {
  const {
    tables,
    selectedTableId,
    setSelectedTableId,
    viewMode,
    setViewMode,
    fallbackReason,
    triggerAutoFallback,
  } = useVenue();

  const activeTables = tables.filter((t) => t.is_active);
  const selectedTable =
    activeTables.find((t) => t.id === selectedTableId) ?? activeTables[0] ?? null;

  const counts: Record<TableStatus, number> = {
    AVAILABLE: activeTables.filter((t) => t.status === "AVAILABLE").length,
    PLAYING: activeTables.filter((t) => t.status === "PLAYING").length,
    BOOKED: activeTables.filter((t) => t.status === "BOOKED").length,
    MAINTENANCE: activeTables.filter((t) => t.status === "MAINTENANCE").length,
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col overflow-hidden bg-[#fffdf8] p-4 lg:p-5">
      {/* Bitly Bento KPI Bar + 3D/2D Mode Switch */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4 lg:max-w-2xl">
          {(["AVAILABLE", "PLAYING", "BOOKED", "MAINTENANCE"] as TableStatus[]).map(
            (st) => {
              const m = STATUS_META[st];
              return (
                <div
                  key={st}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="text-xs font-bold text-[#52637a]">
                      {m.label}
                    </span>
                  </div>
                  <span className="tabular-nums text-base font-extrabold text-[#031f39]">
                    {counts[st]}
                  </span>
                </div>
              );
            }
          )}
        </div>

        {/* Bitly Segmented 3D / 2D Toggle */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode("3D")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              viewMode === "3D"
                ? "bg-[#031f39] text-white"
                : "text-[#52637a] hover:bg-[#f4f6fa] hover:text-[#031f39]"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            Mode 3D
          </button>
          <button
            type="button"
            onClick={() => setViewMode("2D")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              viewMode === "2D"
                ? "bg-[#031f39] text-white"
                : "text-[#52637a] hover:bg-[#f4f6fa] hover:text-[#031f39]"
            }`}
          >
            <Map className="h-3.5 w-3.5" />
            Denah 2D
          </button>
        </div>
      </div>

      {/* Auto-Fallback Notice */}
      {fallbackReason && viewMode === "2D" && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            {fallbackReason}
          </span>
          <button
            type="button"
            onClick={() => setViewMode("3D")}
            className="font-bold text-[#2a5bd7] underline"
          >
            Coba 3D lagi
          </button>
        </div>
      )}

      {/* Split-Screen 65% Framed Navy 3D Showcase / 35% Crisp White Action Card */}
      <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-12">
        <div className="relative min-h-[380px] overflow-hidden rounded-2xl border border-slate-200 shadow-sm lg:col-span-8">
          {viewMode === "3D" ? (
            <BilliardLounge3D
              tables={activeTables}
              selectedTableId={selectedTable?.id ?? null}
              onSelectTable={setSelectedTableId}
              onAutoFallback={triggerAutoFallback}
            />
          ) : (
            <FloorPlan2D
              tables={activeTables}
              selectedTableId={selectedTable?.id ?? null}
              onSelectTable={setSelectedTableId}
            />
          )}
        </div>

        <aside className="overflow-hidden lg:col-span-4">
          <TableActionDrawer table={selectedTable} />
        </aside>
      </div>
    </div>
  );
}
