"use client";

import React, { useState } from "react";
import { AlertTriangle, Banknote, CreditCard, QrCode, X } from "lucide-react";
import {
  BilliardTable,
  PaymentMethod,
  Transaction,
  formatIDR,
} from "@/types/billiard";
import { calculateSessionBilling } from "@/lib/billing";
import { useVenue } from "@/context/VenueContext";

export function CheckoutModal({
  table,
  onClose,
  onCompleted,
}: {
  table: BilliardTable;
  onClose: () => void;
  onCompleted: (trx: Transaction) => void;
}) {
  const { checkoutTable } = useVenue();
  const [applyTax, setApplyTax] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [cashReceived, setCashReceived] = useState<number>(0);

  if (!table.active_session) return null;

  const bill = calculateSessionBilling(table.active_session, Date.now(), {
    applyTax,
  });

  const effectiveCash =
    paymentMethod === "CASH"
      ? cashReceived > 0
        ? cashReceived
        : bill.grandTotal
      : bill.grandTotal;
  const changeAmount = Math.max(0, effectiveCash - bill.grandTotal);
  const insufficientCash =
    paymentMethod === "CASH" && cashReceived > 0 && cashReceived < bill.grandTotal;

  const handleCheckout = () => {
    if (insufficientCash) return;
    const trx = checkoutTable(table.id, {
      paymentMethod,
      applyTax,
      cashReceived: effectiveCash,
    });
    if (trx) onCompleted(trx);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031f39]/65 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#031f39] px-5 py-4 text-white">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#ee6123]">
              Close Table &amp; Checkout Gabungan
            </div>
            <h3 className="text-base font-extrabold">
              {table.code} · {table.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 p-1.5 text-slate-300 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* PRD Bab 4.5 Edge Case Warning: Unserved FnB */}
          {bill.unservedOrderCount > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <div className="font-extrabold">
                  Perhatian: {bill.unservedOrderCount} pesanan FnB belum berstatus SERVED
                </div>
                <p className="mt-0.5 text-[11px]">
                  Pastikan pesanan sudah diantar ke pelanggan atau batalkan item terlebih dahulu sebelum menyelesaikan checkout.
                </p>
              </div>
            </div>
          )}

          {/* Itemized Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-[#fffdf8] p-4">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#52637a]">
              Rincian Tagihan
            </div>

            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#031f39]">
                  <strong>Sewa Meja</strong> (
                  {table.active_session.billing_mode === "PACKAGE"
                    ? `Paket ${table.active_session.package_minutes} mnt`
                    : `Open Billing · ${bill.elapsedMinutes} mnt`}
                  )
                </span>
                <span className="tabular-nums font-bold text-[#031f39]">
                  {formatIDR(bill.baseTableFee)}
                </span>
              </div>

              {bill.overtimeMinutes > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span className="font-semibold">
                    Overtime ({bill.overtimeMinutes} menit)
                  </span>
                  <span className="tabular-nums font-bold">
                    {formatIDR(bill.overtimeFee)}
                  </span>
                </div>
              )}

              {bill.fnbLines.length > 0 && (
                <div className="border-t border-slate-200 pt-2">
                  <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#52637a]">
                    Pesanan FnB ({bill.activeFnbCount} item)
                  </div>
                  {bill.fnbLines.map((line, i) => (
                    <div key={i} className="flex justify-between py-0.5 text-slate-700">
                      <span>
                        {line.qty}× {line.name}
                      </span>
                      <span className="tabular-nums font-semibold">
                        {formatIDR(line.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#52637a]">
                  <input
                    type="checkbox"
                    checked={applyTax}
                    onChange={(e) => setApplyTax(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#2a5bd7]"
                  />
                  Tambahkan PB1 / Service (10%)
                </label>
                <span className="tabular-nums font-semibold text-[#031f39]">
                  {formatIDR(bill.taxAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between border-t-2 border-[#031f39] pt-2.5 text-base font-extrabold text-[#031f39]">
                <span>GRAND TOTAL</span>
                <span className="tabular-nums text-[#ee6123]">
                  {formatIDR(bill.grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#52637a]">
              Metode Pembayaran
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "CASH", label: "Tunai", icon: Banknote },
                  { id: "QRIS_STATIC", label: "QRIS Statis", icon: QrCode },
                  { id: "TRANSFER", label: "Transfer", icon: CreditCard },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 text-xs font-bold transition ${
                      active
                        ? "border-[#2a5bd7] bg-blue-50 text-[#2a5bd7] ring-1 ring-[#2a5bd7]"
                        : "border-slate-200 bg-white text-[#52637a] hover:bg-[#f4f6fa]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cash Calculator */}
          {paymentMethod === "CASH" && (
            <div className="rounded-xl border border-slate-200 bg-[#f4f6fa] p-4">
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs font-bold text-[#031f39]">
                  Uang Diterima (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={cashReceived || ""}
                  placeholder={String(bill.grandTotal)}
                  onChange={(e) => setCashReceived(Number(e.target.value))}
                  className="tabular-nums w-40 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-right text-sm font-extrabold text-[#031f39] outline-none focus:border-[#2a5bd7]"
                />
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[bill.grandTotal, 100000, 200000, 500000].map((amt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCashReceived(amt)}
                    className="tabular-nums rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#031f39] hover:border-[#2a5bd7] hover:text-[#2a5bd7]"
                  >
                    {idx === 0 ? "Uang Pas" : formatIDR(amt)}
                  </button>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs">
                <span className="font-semibold text-[#52637a]">Kembalian</span>
                <span
                  className={`tabular-nums text-sm font-extrabold ${
                    insufficientCash ? "text-rose-600" : "text-emerald-700"
                  }`}
                >
                  {insufficientCash
                    ? "Nominal kurang"
                    : formatIDR(changeAmount)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-white px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-[#52637a] hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={insufficientCash}
            onClick={handleCheckout}
            className="rounded-lg bg-[#ee6123] px-5 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#d85116] disabled:opacity-40"
          >
            Selesaikan Pembayaran &amp; Cetak Struk
          </button>
        </div>
      </div>
    </div>
  );
}
