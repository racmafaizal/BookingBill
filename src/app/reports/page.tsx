"use client";

import React, { useState } from "react";
import {
  Download,
  Printer,
  Clock,
  Wallet,
  UtensilsCrossed,
  LayoutGrid,
  Receipt,
} from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { PAYMENT_LABELS, PaymentMethod, Transaction, formatIDR } from "@/types/billiard";
import { ReceiptModal } from "@/components/pos/ReceiptModal";

export default function ReportsPage() {
  const { transactions, activeShift, shifts, openShift, closeShift } = useVenue();
  const [openingCash, setOpeningCash] = useState(500000);
  const [closingCash, setClosingCash] = useState(0);
  const [selectedReceipt, setSelectedReceipt] = useState<Transaction | null>(null);

  const totalRevenue = transactions.reduce((s, t) => s + t.grand_total, 0);
  const tableRevenue = transactions.reduce((s, t) => s + t.table_subtotal, 0);
  const fnbRevenue = transactions.reduce((s, t) => s + t.fnb_subtotal, 0);

  const byMethod: Record<PaymentMethod, number> = {
    CASH: transactions
      .filter((t) => t.payment_method === "CASH")
      .reduce((s, t) => s + t.grand_total, 0),
    QRIS_STATIC: transactions
      .filter((t) => t.payment_method === "QRIS_STATIC")
      .reduce((s, t) => s + t.grand_total, 0),
    TRANSFER: transactions
      .filter((t) => t.payment_method === "TRANSFER")
      .reduce((s, t) => s + t.grand_total, 0),
  };

  const handleExportCsv = () => {
    const headers = [
      "Invoice",
      "Waktu Bayar",
      "Meja",
      "Pelanggan",
      "Durasi (mnt)",
      "Sewa Meja",
      "FnB",
      "Pajak",
      "Grand Total",
      "Metode Bayar",
      "Kasir",
    ];
    const rows = transactions.map((t) => [
      t.invoice_no,
      new Date(t.paid_at).toLocaleString("id-ID"),
      t.table_code,
      `"${t.customer_label}"`,
      t.duration_minutes,
      t.table_subtotal,
      t.fnb_subtotal,
      t.tax_amount,
      t.grand_total,
      PAYMENT_LABELS[t.payment_method],
      `"${t.cashier_name}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-cue3d-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-6">
      {/* Header + Export CSV */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#031f39]">
            Laporan Penjualan Harian &amp; Shift Kasir
          </h2>
          <p className="mt-1 text-xs text-[#52637a]">
            Ringkasan omzet Sewa Meja vs FnB, rekap metode pembayaran, buka/tutup shift, dan ekspor CSV.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="flex items-center gap-1.5 rounded-lg bg-[#031f39] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#0a2d4d]"
        >
          <Download className="h-3.5 w-3.5 text-[#ee6123]" />
          Unduh CSV
        </button>
      </div>

      {/* 4 Bitly Bento KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#52637a]">
            <span>Total Omzet</span>
            <Wallet className="h-4 w-4 text-[#ee6123]" />
          </div>
          <div className="tabular-nums mt-2 text-2xl font-extrabold text-[#031f39]">
            {formatIDR(totalRevenue)}
          </div>
          <div className="mt-1 text-[11px] text-[#52637a]">
            {transactions.length} transaksi lunas
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#52637a]">
            <span>Omzet Sewa Meja</span>
            <LayoutGrid className="h-4 w-4 text-[#2a5bd7]" />
          </div>
          <div className="tabular-nums mt-2 text-2xl font-extrabold text-[#2a5bd7]">
            {formatIDR(tableRevenue)}
          </div>
          <div className="mt-1 text-[11px] text-[#52637a]">Billing Open &amp; Paket</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#52637a]">
            <span>Omzet FnB</span>
            <UtensilsCrossed className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="tabular-nums mt-2 text-2xl font-extrabold text-emerald-700">
            {formatIDR(fnbRevenue)}
          </div>
          <div className="mt-1 text-[11px] text-[#52637a]">Makanan, Minuman &amp; Snack</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#52637a]">
            <span>Rekap Metode Bayar</span>
            <Receipt className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 space-y-1 text-xs">
            {(["CASH", "QRIS_STATIC", "TRANSFER"] as PaymentMethod[]).map((m) => (
              <div key={m} className="flex justify-between">
                <span className="text-[#52637a]">{PAYMENT_LABELS[m]}</span>
                <span className="tabular-nums font-bold text-[#031f39]">
                  {formatIDR(byMethod[m])}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cashier Shift Control Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2a5bd7]">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#031f39]">
                {activeShift
                  ? `Shift Aktif — ${activeShift.cashier_name}`
                  : "Belum Ada Shift Aktif"}
              </h3>
              <p className="text-xs text-[#52637a]">
                {activeShift
                  ? `Dibuka pukul ${new Date(activeShift.opened_at).toLocaleTimeString("id-ID")} · Modal awal: ${formatIDR(activeShift.opening_cash)}`
                  : "Buka shift kasir terlebih dahulu sebelum memulai operasional harian."}
              </p>
            </div>
          </div>

          {activeShift ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                step={10000}
                value={closingCash || ""}
                onChange={(e) => setClosingCash(Number(e.target.value))}
                placeholder={`Kas akhir (est. ${activeShift.opening_cash + byMethod.CASH})`}
                className="tabular-nums w-56 rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031f39]"
              />
              <button
                type="button"
                onClick={() =>
                  closeShift(closingCash || activeShift.opening_cash + byMethod.CASH)
                }
                className="rounded-lg bg-[#031f39] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0a2d4d]"
              >
                Tutup Shift
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="number"
                step={50000}
                value={openingCash}
                onChange={(e) => setOpeningCash(Number(e.target.value))}
                className="tabular-nums w-44 rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031f39]"
              />
              <button
                type="button"
                onClick={() => openShift(openingCash)}
                className="rounded-lg bg-[#ee6123] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#d85116]"
              >
                Buka Shift Baru
              </button>
            </div>
          )}
        </div>

        {shifts.filter((s) => s.status === "CLOSED").length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-[#52637a]">
            Shift terakhir ditutup:{" "}
            <strong>
              {shifts.find((s) => s.status === "CLOSED")?.cashier_name}
            </strong>{" "}
            (Kas akhir:{" "}
            <strong className="tabular-nums text-[#031f39]">
              {formatIDR(shifts.find((s) => s.status === "CLOSED")?.closing_cash ?? 0)}
            </strong>
            )
          </div>
        )}
      </div>

      {/* Transaction History Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#031f39]">
          Riwayat Transaksi Lunas
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-[#f4f6fa] text-[11px] font-bold uppercase tracking-wider text-[#52637a]">
            <tr>
              <th className="px-4 py-3">No. Nota</th>
              <th className="px-4 py-3">Meja &amp; Pelanggan</th>
              <th className="px-4 py-3">Sewa Meja</th>
              <th className="px-4 py-3">FnB</th>
              <th className="px-4 py-3">Grand Total</th>
              <th className="px-4 py-3">Metode</th>
              <th className="px-4 py-3 text-right">Struk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.map((t) => (
              <tr key={t.id} className="hover:bg-[#fffdf8]">
                <td className="px-4 py-3">
                  <div className="font-mono font-bold text-[#031f39]">{t.invoice_no}</div>
                  <div className="text-[10px] text-[#52637a]">
                    {new Date(t.paid_at).toLocaleString("id-ID")}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-bold text-[#031f39]">{t.table_code}</div>
                  <div className="text-[10px] text-[#52637a]">
                    {t.customer_label} · {t.duration_minutes} mnt
                  </div>
                </td>
                <td className="tabular-nums px-4 py-3 text-[#031f39]">
                  {formatIDR(t.table_subtotal)}
                </td>
                <td className="tabular-nums px-4 py-3 text-[#031f39]">
                  {formatIDR(t.fnb_subtotal)}
                </td>
                <td className="tabular-nums px-4 py-3 font-extrabold text-[#ee6123]">
                  {formatIDR(t.grand_total)}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full border border-slate-200 bg-[#f4f6fa] px-2.5 py-0.5 text-[10px] font-bold text-[#031f39]">
                    {PAYMENT_LABELS[t.payment_method]}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(t)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#2a5bd7] hover:bg-blue-50"
                  >
                    <Printer className="h-3 w-3" />
                    Struk
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedReceipt && (
        <ReceiptModal
          transaction={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </main>
  );
}
