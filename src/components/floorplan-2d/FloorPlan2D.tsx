"use client";

import React from "react";
import { BilliardTable, STATUS_META, formatIDR } from "@/types/billiard";

const LED_COLORS = {
  AVAILABLE: "#22c55e",
  BOOKED: "#f59e0b",
  PLAYING: "#06b6d4",
  MAINTENANCE: "#94a3b8",
};

export function FloorPlan2D({
  tables,
  selectedTableId,
  onSelectTable,
}: {
  tables: BilliardTable[];
  selectedTableId: string | null;
  onSelectTable: (id: string) => void;
}) {
  const activeTables = tables.filter((t) => t.is_active);
  const toPctX = (x: number) => ((x + 10) / 20.5) * 100;
  const toPctY = (z: number) => ((z + 9) / 18) * 100;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#031f39] p-4">
      <div
        className="relative h-full w-full rounded-xl border border-white/15 bg-[#052340]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      >
        {/* Cashier Bar */}
        <div className="absolute top-3 left-[15%] flex h-8 w-[40%] items-center justify-center rounded-full border border-white/15 bg-[#031f39]/90 text-[11px] font-bold uppercase tracking-widest text-slate-200">
          POS Kasir &amp; Bar Counter
        </div>

        {/* VIP Zone */}
        <div className="absolute right-3 top-14 bottom-4 w-[28%] rounded-xl border border-[#ee6123]/40 bg-[#ee6123]/10">
          <span className="absolute -top-2.5 left-3 rounded-full bg-[#ee6123] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">
            VIP Private Lounge
          </span>
        </div>

        {/* Tables */}
        {activeTables.map((table) => {
          const meta = STATUS_META[table.status];
          const led = LED_COLORS[table.status];
          const selected = table.id === selectedTableId;
          const isVertical = Math.abs(table.rotation_y % 180) === 90;

          return (
            <button
              key={table.id}
              type="button"
              onClick={() => onSelectTable(table.id)}
              style={{
                left: `${toPctX(table.pos_x)}%`,
                top: `${toPctY(table.pos_z)}%`,
                borderColor: selected ? "#ee6123" : led,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center rounded-xl border-2 transition hover:scale-105 ${
                isVertical ? "h-28 w-20" : "h-16 w-32"
              } ${
                selected
                  ? "bg-[#0a2d4d] ring-4 ring-[#ee6123]/35"
                  : "bg-[#031f39]/95 hover:bg-[#0a2d4d]"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: led }}
                />
                <span className="tabular-nums text-xs font-extrabold text-white">
                  {table.code}
                </span>
                {table.category === "VIP" && (
                  <span className="rounded bg-[#ee6123]/30 px-1 text-[9px] font-bold text-orange-200">
                    VIP
                  </span>
                )}
              </div>
              <span className="mt-0.5 text-[10px] font-semibold" style={{ color: led }}>
                {meta.short}
              </span>
              <span className="tabular-nums text-[9px] text-slate-300">
                {formatIDR(table.hourly_rate)}/jam
              </span>
            </button>
          );
        })}

        <div className="absolute bottom-3 left-3 rounded-lg border border-white/15 bg-[#031f39]/90 px-3 py-1.5 text-[11px] text-slate-300">
          Mode Denah 2D Ringan · Sinkronisasi koordinat identik dengan 3D
        </div>
      </div>
    </div>
  );
}
