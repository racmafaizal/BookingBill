"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  Check,
  ExternalLink,
  Play,
  UserX,
  X,
} from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { BookingStatus } from "@/types/billiard";

const STATUS_BADGE: Record<BookingStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-800",
  CONFIRMED: "border-blue-200 bg-blue-50 text-[#2a5bd7]",
  CHECKED_IN: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CANCELLED: "border-slate-200 bg-slate-100 text-slate-500",
  NO_SHOW: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function CashierBookingsPage() {
  const router = useRouter();
  const {
    bookings,
    confirmBooking,
    cancelBooking,
    markBookingNoShow,
    checkInBooking,
  } = useVenue();

  const [tab, setTab] = useState<"PENDING" | "CONFIRMED" | "DONE" | "ALL">("ALL");
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = bookings.filter((b) => {
    if (tab === "PENDING") return b.status === "PENDING";
    if (tab === "CONFIRMED") return b.status === "CONFIRMED";
    if (tab === "DONE")
      return (
        b.status === "CHECKED_IN" ||
        b.status === "CANCELLED" ||
        b.status === "NO_SHOW"
      );
    return true;
  });

  const handleCheckIn = (id: string) => {
    const res = checkInBooking(id);
    if (!res.ok) {
      setNotice(res.error ?? "Gagal check-in.");
      setTimeout(() => setNotice(null), 3500);
      return;
    }
    router.push("/pos");
  };

  return (
    <main className="mx-auto max-w-6xl px-5 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
        <div>
          <h2 className="text-xl font-extrabold text-[#031f39]">
            Panel Konfirmasi &amp; Check-In Booking
          </h2>
          <p className="mt-1 text-xs text-[#52637a]">
            Verifikasi permintaan booking online, lakukan Check-In menjadi sesi meja aktif, atau tandai No-Show untuk melepas meja.
          </p>
        </div>

        <Link
          href="/booking"
          target="_blank"
          className="flex items-center gap-1.5 rounded-lg bg-[#ee6123] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#d85116]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Buka Portal Booking Pelanggan
        </Link>
      </div>

      {notice && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
          {notice}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "ALL", label: `Semua (${bookings.length})` },
            {
              id: "PENDING",
              label: `Menunggu Konfirmasi (${bookings.filter((b) => b.status === "PENDING").length})`,
            },
            {
              id: "CONFIRMED",
              label: `Terkonfirmasi (${bookings.filter((b) => b.status === "CONFIRMED").length})`,
            },
            { id: "DONE", label: "Riwayat / Selesai" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              tab === t.id
                ? "bg-[#031f39] text-white"
                : "border border-slate-200 bg-white text-[#52637a] hover:text-[#031f39]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Bookings Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-[#f4f6fa] text-[11px] font-bold uppercase tracking-wider text-[#52637a]">
            <tr>
              <th className="px-4 py-3.5">Kode &amp; Pemesan</th>
              <th className="px-4 py-3.5">Meja</th>
              <th className="px-4 py-3.5">Jadwal &amp; Durasi</th>
              <th className="px-4 py-3.5">Info DP</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Tindakan Kasir</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((b) => (
              <tr key={b.id} className="hover:bg-[#fffdf8]">
                <td className="px-4 py-3">
                  <div className="font-mono font-extrabold text-[#031f39]">
                    {b.booking_code}
                  </div>
                  <div className="font-bold text-[#031f39]">{b.customer_name}</div>
                  <div className="text-[10px] text-[#52637a]">{b.customer_phone}</div>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded bg-[#031f39] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {b.table_code}
                  </span>
                  <div className="mt-0.5 text-[10px] text-[#52637a]">{b.table_name}</div>
                </td>
                <td className="tabular-nums px-4 py-3 text-[#031f39]">
                  <div className="font-bold">
                    {new Date(b.start_time).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    –
                    {new Date(b.end_time).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  <div className="text-[10px] text-[#52637a]">
                    {new Date(b.start_time).toLocaleDateString("id-ID")} · {b.duration_hours} jam
                  </div>
                </td>
                <td className="px-4 py-3 text-[11px] text-[#52637a]">
                  {b.dp_proof_note || "-"}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE[b.status]}`}
                  >
                    {b.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                    {b.status === "PENDING" && (
                      <>
                        <button
                          type="button"
                          onClick={() => confirmBooking(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#2a5bd7] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                        >
                          <Check className="h-3 w-3" />
                          Konfirmasi
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelBooking(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                        >
                          <X className="h-3 w-3" />
                          Tolak
                        </button>
                      </>
                    )}
                    {b.status === "CONFIRMED" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCheckIn(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#ee6123] px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#d85116]"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          Check-In → Open
                        </button>
                        <button
                          type="button"
                          onClick={() => markBookingNoShow(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <UserX className="h-3 w-3" />
                          No-Show
                        </button>
                      </>
                    )}
                    {(b.status === "CHECKED_IN" ||
                      b.status === "CANCELLED" ||
                      b.status === "NO_SHOW") && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <CalendarCheck className="h-3.5 w-3.5" />
                        Selesai
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
