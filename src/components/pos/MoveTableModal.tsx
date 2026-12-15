"use client";

import React, { useState } from "react";
import { ArrowRightLeft, X } from "lucide-react";
import { BilliardTable, formatIDR } from "@/types/billiard";
import { useVenue } from "@/context/VenueContext";

export function MoveTableModal({
  sourceTable,
  onClose,
}: {
  sourceTable: BilliardTable;
  onClose: () => void;
}) {
  const { tables, moveTable } = useVenue();
  const availableTargets = tables.filter(
    (t) => t.is_active && t.status === "AVAILABLE" && t.id !== sourceTable.id
  );
  const [targetId, setTargetId] = useState<string>(availableTargets[0]?.id ?? "");

  const handleConfirm = () => {
    if (!targetId) return;
    moveTable(sourceTable.id, targetId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031f39]/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#fffdf8] px-5 py-4">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-[#2a5bd7]" />
            <h3 className="text-sm font-extrabold text-[#031f39]">
              Pindah Meja dari {sourceTable.code}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-1 text-[#52637a] hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-xs leading-relaxed text-[#52637a]">
            Durasi berjalan dan seluruh pesanan FnB akan dipindahkan secara atomik ke meja tujuan.
            Token QR lama di <strong>{sourceTable.code}</strong> otomatis hangus.
          </p>

          {availableTargets.length === 0 ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
              Tidak ada meja berstatus <strong>Available</strong> saat ini.
            </div>
          ) : (
            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto">
              {availableTargets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTargetId(t.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                    targetId === t.id
                      ? "border-[#2a5bd7] bg-blue-50/60 ring-1 ring-[#2a5bd7]"
                      : "border-slate-200 bg-white hover:bg-[#f4f6fa]"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#031f39] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                        {t.code}
                      </span>
                      <span className="text-xs font-bold text-[#031f39]">{t.name}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-[#52637a]">
                      {t.category}
                    </span>
                  </div>
                  <span className="tabular-nums text-xs font-bold text-[#2a5bd7]">
                    {formatIDR(t.hourly_rate)}/jam
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-[#52637a] hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!targetId}
              onClick={handleConfirm}
              className="rounded-lg bg-[#2a5bd7] px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-700 disabled:opacity-40"
            >
              Konfirmasi Pindah Meja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
