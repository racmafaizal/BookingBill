"use client";

import dynamic from "next/dynamic";
import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Box,
  Calendar,
  CheckCircle2,
  Clock,
  Map,
  Sparkles,
} from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { Booking, STATUS_META, formatIDR } from "@/types/billiard";
import { FloorPlan2D } from "@/components/floorplan-2d/FloorPlan2D";

const BilliardLounge3D = dynamic(
  () =>
    import("@/components/scene/BilliardLounge3D").then(
      (mod) => mod.BilliardLounge3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#031f39] text-xs text-slate-300">
        Memuat Denah 3D Interaktif...
      </div>
    ),
  }
);

export default function PublicBookingPage() {
  const { tables, bookings, createBooking, viewMode, setViewMode, triggerAutoFallback } =
    useVenue();

  const activeTables = tables.filter((t) => t.is_active);
  const [selectedId, setSelectedId] = useState<string>(
    activeTables.find((t) => t.status === "AVAILABLE")?.id ?? activeTables[0]?.id ?? ""
  );

  const todayStr = new Date().toISOString().slice(0, 10);
  const [dateStr, setDateStr] = useState(todayStr);
  const [timeStr, setTimeStr] = useState("19:00");
  const [durationHours, setDurationHours] = useState(2);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [dpNote, setDpNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  const selectedTable = activeTables.find((t) => t.id === selectedId) ?? null;

  const tableBookings = bookings.filter(
    (b) =>
      b.table_id === selectedId &&
      (b.status === "PENDING" || b.status === "CONFIRMED")
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedTable) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg("Nama lengkap dan nomor WhatsApp wajib diisi.");
      return;
    }
    const startIso = new Date(`${dateStr}T${timeStr}:00`).toISOString();
    const res = createBooking({
      tableId: selectedTable.id,
      customerName,
      customerPhone,
      startTimeIso: startIso,
      durationHours,
      dpProofNote: dpNote,
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal membuat reservasi.");
      return;
    }
    setCreatedBooking(res.booking ?? null);
    setCustomerName("");
    setCustomerPhone("");
    setDpNote("");
  };

  return (
    <div className="min-h-screen bg-[#fffdf8] text-[#031f39]">
      {/* Bitly Public Customer Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ee6123] text-base font-black text-white">
              c
            </div>
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight text-[#031f39]">
                cue<span className="text-[#ee6123]">3d</span>{" "}
                <span className="font-semibold text-[#52637a]">· Online Booking</span>
              </div>
              <div className="text-[11px] text-[#52637a]">
                Pilih meja langsung dari denah 3D interaktif
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-[#f4f6fa] p-1">
              <button
                type="button"
                onClick={() => setViewMode("3D")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  viewMode === "3D" ? "bg-[#031f39] text-white" : "text-[#52637a]"
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D
              </button>
              <button
                type="button"
                onClick={() => setViewMode("2D")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  viewMode === "2D" ? "bg-[#031f39] text-white" : "text-[#52637a]"
                }`}
              >
                <Map className="h-3.5 w-3.5" />
                2D
              </button>
            </div>
            <Link
              href="/pos"
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#2a5bd7] hover:bg-blue-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              POS Staf
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        {/* Left: Interactive 3D/2D Venue Map */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className="h-[460px] overflow-hidden rounded-2xl border border-slate-200 shadow-sm lg:h-[600px]">
            {viewMode === "3D" ? (
              <BilliardLounge3D
                tables={activeTables}
                selectedTableId={selectedId}
                onSelectTable={(id) => {
                  setSelectedId(id);
                  setErrorMsg(null);
                  setCreatedBooking(null);
                }}
                onAutoFallback={triggerAutoFallback}
              />
            ) : (
              <FloorPlan2D
                tables={activeTables}
                selectedTableId={selectedId}
                onSelectTable={(id) => {
                  setSelectedId(id);
                  setErrorMsg(null);
                  setCreatedBooking(null);
                }}
              />
            )}
          </div>
        </div>

        {/* Right: Customer Booking Form Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            {createdBooking ? (
              <div className="py-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h2 className="mt-3 text-lg font-extrabold text-[#031f39]">
                  Permintaan Booking Terkirim!
                </h2>
                <p className="mt-1 text-xs text-[#52637a]">
                  Tunjukkan kode booking berikut kepada kasir saat tiba di venue:
                </p>
                <div className="mt-4 rounded-xl border border-dashed border-[#2a5bd7] bg-blue-50/60 p-4">
                  <div className="font-mono text-xl font-extrabold text-[#2a5bd7]">
                    {createdBooking.booking_code}
                  </div>
                  <div className="mt-1 text-xs font-bold text-[#031f39]">
                    {createdBooking.table_code} · {createdBooking.table_name}
                  </div>
                  <div className="mt-0.5 text-xs text-[#52637a]">
                    {new Date(createdBooking.start_time).toLocaleString("id-ID")} ({createdBooking.duration_hours} jam)
                  </div>
                  <span className="mt-2 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                    STATUS: MENUNGGU KONFIRMASI KASIR
                  </span>
                </div>

                <div className="mt-5 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCreatedBooking(null)}
                    className="rounded-lg bg-[#ee6123] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#d85116]"
                  >
                    Booking Meja Lain
                  </button>
                  <Link
                    href="/bookings"
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-[#2a5bd7] hover:bg-blue-50"
                  >
                    Lihat di Panel Kasir →
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#031f39] px-2.5 py-0.5 font-mono text-sm font-extrabold text-white">
                        {selectedTable?.code ?? "-"}
                      </span>
                      {selectedTable?.category === "VIP" && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#ee6123]">
                          <Sparkles className="h-3 w-3" />
                          VIP
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-base font-extrabold text-[#031f39]">
                      {selectedTable?.name ?? "Pilih Meja di Denah"}
                    </h2>
                    {selectedTable && (
                      <p className="tabular-nums text-xs text-[#52637a]">
                        Tarif:{" "}
                        <strong className="text-[#2a5bd7]">
                          {formatIDR(selectedTable.hourly_rate)}
                        </strong>
                        /jam
                      </p>
                    )}
                  </div>
                  {selectedTable && (
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        STATUS_META[selectedTable.status].bgClass
                      } ${STATUS_META[selectedTable.status].textClass} ${
                        STATUS_META[selectedTable.status].borderClass
                      }`}
                    >
                      {STATUS_META[selectedTable.status].label}
                    </span>
                  )}
                </div>

                {/* Existing Reserved Slots on Selected Table */}
                {tableBookings.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
                    <div className="font-bold text-amber-900">
                      Jadwal Terpesan di {selectedTable?.code}:
                    </div>
                    <ul className="mt-1 space-y-0.5 text-[11px] text-amber-800">
                      {tableBookings.map((b) => (
                        <li key={b.id} className="tabular-nums">
                          •{" "}
                          {new Date(b.start_time).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          –
                          {new Date(b.end_time).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          ({b.status})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-bold text-[#52637a]">
                      <Calendar className="h-3 w-3" /> Tanggal
                    </label>
                    <input
                      type="date"
                      value={dateStr}
                      onChange={(e) => setDateStr(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
                      required
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-bold text-[#52637a]">
                      <Clock className="h-3 w-3" /> Jam Mulai
                    </label>
                    <input
                      type="time"
                      value={timeStr}
                      onChange={(e) => setTimeStr(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#52637a]">
                    Durasi Bermain
                  </label>
                  <div className="mt-1 grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setDurationHours(h)}
                        className={`rounded-lg border py-2 text-xs font-bold transition ${
                          durationHours === h
                            ? "border-[#2a5bd7] bg-[#2a5bd7] text-white"
                            : "border-slate-200 bg-white text-[#52637a] hover:bg-[#f4f6fa]"
                        }`}
                      >
                        {h} Jam
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold text-[#52637a]">
                      Nama Lengkap
                    </label>
                    <input
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nama pemesan"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#52637a]">
                      Nomor WhatsApp
                    </label>
                    <input
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#52637a]">
                    Catatan / Info Bukti DP Manual (Opsional)
                  </label>
                  <input
                    value={dpNote}
                    onChange={(e) => setDpNote(e.target.value)}
                    placeholder="Contoh: Transfer BCA Rp50.000 a.n. Budi"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
                  />
                </div>

                {selectedTable && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#f4f6fa] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[#52637a]">
                      Estimasi Sewa ({durationHours} jam)
                    </span>
                    <span className="tabular-nums text-sm font-extrabold text-[#031f39]">
                      {formatIDR(selectedTable.hourly_rate * durationHours)}
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!selectedTable || selectedTable.status === "MAINTENANCE"}
                  className="w-full rounded-xl bg-[#ee6123] py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#d85116] disabled:opacity-40"
                >
                  Ajukan Booking Meja {selectedTable?.code}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
