"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { FnbOrder, FnbStation } from "@/types/billiard";

interface KdsTicket {
  tableId: string;
  tableCode: string;
  customerLabel: string;
  order: FnbOrder;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Browser autoplay policy may block before user interaction
  }
}

export default function KdsPage() {
  const { tables, updateKdsOrderStatus } = useVenue();
  const [station, setStation] = useState<"ALL" | FnbStation>("ALL");
  const [showServed, setShowServed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const prevPendingRef = useRef<number>(0);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  // Flatten all orders across active tables (FIFO: oldest first!)
  const allTickets: KdsTicket[] = [];
  for (const tbl of tables) {
    if (!tbl.active_session) continue;
    for (const order of tbl.active_session.orders || []) {
      const hasStationItem =
        station === "ALL" ||
        order.items.some((i) => i.station === station && i.status === "ACTIVE");
      if (!hasStationItem) continue;
      if (!showServed && (order.status === "SERVED" || order.status === "CANCELLED")) {
        continue;
      }
      if (showServed && order.status !== "SERVED") continue;

      allTickets.push({
        tableId: tbl.id,
        tableCode: tbl.code,
        customerLabel: tbl.active_session.customer_label || "Guest",
        order,
      });
    }
  }

  allTickets.sort(
    (a, b) =>
      new Date(a.order.created_at).getTime() -
      new Date(b.order.created_at).getTime()
  );

  // Chime on new incoming order
  const pendingCount = allTickets.filter((t) => t.order.status === "PENDING").length;
  useEffect(() => {
    if (soundEnabled && pendingCount > prevPendingRef.current) {
      playChime();
    }
    prevPendingRef.current = pendingCount;
  }, [pendingCount, soundEnabled]);

  return (
    <main className="mx-auto max-w-7xl px-5 py-6">
      {/* Header Controls */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#031f39]">
            <ChefHat className="h-5 w-5 text-[#ee6123]" />
            Kitchen &amp; Bar Display System (KDS)
          </h2>
          <p className="mt-0.5 text-xs text-[#52637a]">
            Antrean FIFO real-time dari QR Meja &amp; Kasir. Kartu berubah merah otomatis jika menunggu &gt; 15 menit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Station Filter */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {(["ALL", "KITCHEN", "BAR"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStation(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  station === st
                    ? "bg-[#031f39] text-white"
                    : "text-[#52637a] hover:bg-[#f4f6fa]"
                }`}
              >
                {st === "ALL" ? "Semua Station" : st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowServed((v) => !v)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
              showServed
                ? "border-[#2a5bd7] bg-blue-50 text-[#2a5bd7]"
                : "border-slate-200 bg-white text-[#52637a]"
            }`}
          >
            {showServed ? "Lihat Antrean Aktif" : "Riwayat Served"}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playChime();
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
              soundEnabled
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            {soundEnabled ? "Suara Aktif" : "Bisu"}
          </button>
        </div>
      </div>

      {/* KDS FIFO Cards Grid (3-4 columns) */}
      {allTickets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 text-base font-extrabold text-[#031f39]">
            {showServed ? "Belum ada pesanan berstatus Served" : "Semua pesanan sudah disiapkan!"}
          </h3>
          <p className="mt-1 text-xs text-[#52637a]">
            Pesanan baru dari QR meja pelanggan atau kasir akan langsung muncul di layar ini disertai bunyi notifikasi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {allTickets.map(({ tableId, tableCode, customerLabel, order }) => {
            const waitMins = Math.max(
              0,
              Math.floor((nowMs - new Date(order.created_at).getTime()) / 60000)
            );
            const isLate = !showServed && waitMins > 15;
            const visibleItems = order.items.filter(
              (i) =>
                i.status === "ACTIVE" &&
                (station === "ALL" || i.station === station)
            );

            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-white shadow-xs ${
                  isLate
                    ? "border-rose-500 ring-2 ring-rose-500/20"
                    : order.status === "PREPARING"
                      ? "border-[#2a5bd7]"
                      : "border-slate-200"
                }`}
              >
                {/* Ticket Header */}
                <div
                  className={`flex items-center justify-between px-4 py-3 ${
                    isLate
                      ? "bg-rose-600 text-white"
                      : order.status === "PREPARING"
                        ? "bg-[#2a5bd7] text-white"
                        : "bg-[#031f39] text-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-white/20 px-2 py-0.5 font-mono text-sm font-extrabold">
                        {tableCode}
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-90">
                        {order.ordered_by === "CUSTOMER_QR" ? "QR Self-Order" : "Kasir"}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-85">
                      {customerLabel}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1 font-mono text-xs font-extrabold">
                      <Clock className="h-3.5 w-3.5" />
                      {waitMins} mnt
                    </div>
                    <div className="text-[10px] font-bold uppercase opacity-90">
                      {isLate ? "TERLAMBAT!" : order.status}
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="flex-1 divide-y divide-slate-100 p-4">
                  {visibleItems.map((it) => (
                    <div key={it.id} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#031f39]">
                          <span className="mr-1.5 inline-block rounded bg-[#f4f6fa] px-1.5 py-0.5 font-mono text-xs text-[#ee6123]">
                            {it.qty}×
                          </span>
                          {it.name}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-600">
                          {it.station}
                        </span>
                      </div>
                      {it.notes && (
                        <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-900">
                          Catatan: {it.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Action Footer */}
                {!showServed && (
                  <div className="flex items-center gap-2 border-t border-slate-100 bg-[#f4f6fa] p-3">
                    {order.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() =>
                          updateKdsOrderStatus(tableId, order.id, "PREPARING")
                        }
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2a5bd7] py-2.5 text-xs font-extrabold text-white hover:bg-blue-700"
                      >
                        <Flame className="h-3.5 w-3.5" />
                        Mulai Masak / Racik
                      </button>
                    )}
                    {order.status === "PREPARING" && (
                      <button
                        type="button"
                        onClick={() =>
                          updateKdsOrderStatus(tableId, order.id, "SERVED")
                        }
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Tandai Siap Antar (Served)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        updateKdsOrderStatus(tableId, order.id, "CANCELLED")
                      }
                      title="Batalkan pesanan"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
