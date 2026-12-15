"use client";

import React from "react";
import { Printer, X, CheckCircle2 } from "lucide-react";
import { PAYMENT_LABELS, Transaction, formatIDR } from "@/types/billiard";

export function ReceiptModal({
  transaction,
  onClose,
}: {
  transaction: Transaction;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031f39]/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Top bar (hidden when printing) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-emerald-50 px-4 py-3">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Transaksi Lunas · Struk Siap Cetak
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Thermal Receipt Printable Area (58mm / 80mm compatible) */}
        <div
          id="thermal-receipt-print"
          className="bg-white p-5 font-mono text-[11px] leading-relaxed text-black"
        >
          <div className="text-center">
            <div className="text-sm font-extrabold tracking-wide">CUE3D BILLIARD LOUNGE</div>
            <div className="text-[10px]">Jl. Arena Utama No. 88 · Lounge &amp; Cafe</div>
            <div className="my-2 border-b border-dashed border-slate-400" />
          </div>

          <div className="space-y-0.5 text-[10px]">
            <div className="flex justify-between">
              <span>No. Nota</span>
              <span className="font-bold">{transaction.invoice_no}</span>
            </div>
            <div className="flex justify-between">
              <span>Tanggal</span>
              <span>{new Date(transaction.paid_at).toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between">
              <span>Meja</span>
              <span className="font-bold">{transaction.table_code} ({transaction.customer_label})</span>
            </div>
            <div className="flex justify-between">
              <span>Kasir</span>
              <span>{transaction.cashier_name}</span>
            </div>
          </div>

          <div className="my-2 border-b border-dashed border-slate-400" />

          {/* Table Billing Line */}
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>
                Sewa {transaction.table_code} ({transaction.duration_minutes} mnt)
              </span>
              <span className="tabular-nums font-bold">
                {formatIDR(transaction.table_subtotal)}
              </span>
            </div>
            {transaction.overtime_minutes > 0 && (
              <div className="text-[10px] text-slate-600">
                * Termasuk overtime {transaction.overtime_minutes} menit
              </div>
            )}

            {/* FnB Lines */}
            {transaction.fnb_lines.map((line, i) => (
              <div key={i} className="flex justify-between">
                <span>
                  {line.qty}x {line.name}
                </span>
                <span className="tabular-nums">{formatIDR(line.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="my-2 border-b border-dashed border-slate-400" />

          <div className="space-y-0.5">
            {transaction.tax_amount > 0 && (
              <div className="flex justify-between">
                <span>PB1 / Service (10%)</span>
                <span className="tabular-nums">{formatIDR(transaction.tax_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs font-extrabold">
              <span>TOTAL</span>
              <span className="tabular-nums">{formatIDR(transaction.grand_total)}</span>
            </div>
            <div className="flex justify-between text-[10px]">
              <span>Bayar ({PAYMENT_LABELS[transaction.payment_method]})</span>
              <span className="tabular-nums">{formatIDR(transaction.cash_received)}</span>
            </div>
            {transaction.payment_method === "CASH" && (
              <div className="flex justify-between text-[10px]">
                <span>Kembali</span>
                <span className="tabular-nums">{formatIDR(transaction.change_amount)}</span>
              </div>
            )}
          </div>

          <div className="my-2 border-b border-dashed border-slate-400" />
          <div className="text-center text-[10px]">
            Terima kasih telah bermain di CUE3D Lounge!
          </div>
        </div>

        {/* Footer actions (hidden when printing) */}
        <div className="no-print flex items-center justify-end gap-2 border-t border-slate-200 bg-[#f4f6fa] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#52637a] hover:bg-slate-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-lg bg-[#031f39] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0a2d4d]"
          >
            <Printer className="h-3.5 w-3.5 text-[#ee6123]" />
            Cetak Struk (58/80mm)
          </button>
        </div>
      </div>
    </div>
  );
}
