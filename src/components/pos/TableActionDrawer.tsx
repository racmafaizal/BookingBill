"use client";

import React, { useEffect, useState } from "react";
import {
  Clock,
  Play,
  QrCode,
  Wrench,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Copy,
  Check,
  UtensilsCrossed,
  ArrowRightLeft,
  Receipt,
  PlusCircle,
  Ban,
  XCircle,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import {
  BillingMode,
  BilliardTable,
  STATUS_META,
  Transaction,
  formatIDR,
} from "@/types/billiard";
import { useVenue } from "@/context/VenueContext";
import { calculateSessionBilling } from "@/lib/billing";
import { AddFnbModal } from "@/components/pos/AddFnbModal";
import { MoveTableModal } from "@/components/pos/MoveTableModal";
import { CheckoutModal } from "@/components/pos/CheckoutModal";
import { ReceiptModal } from "@/components/pos/ReceiptModal";

export function TableActionDrawer({ table }: { table: BilliardTable | null }) {
  const {
    updateTableStatus,
    extendPackage,
    voidSession,
    cancelFnbOrderItem,
    markOrderServed,
    currentUser,
  } = useVenue();

  const [nowMs, setNowMs] = useState<number | null>(null);
  const [billingMode, setBillingMode] = useState<BillingMode>("OPEN_BILLING");
  const [packageMinutes, setPackageMinutes] = useState<number>(120);
  const [customerLabel, setCustomerLabel] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [voidMsg, setVoidMsg] = useState<string | null>(null);

  // Phase 2 Modals
  const [showFnbModal, setShowFnbModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [completedTrx, setCompletedTrx] = useState<Transaction | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!table) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
        <MapPin className="mb-3 h-8 w-8 text-slate-300" />
        <p className="text-sm font-bold text-[#031f39]">
          Pilih Meja pada Denah 3D / 2D
        </p>
        <p className="mt-1 text-xs text-[#52637a]">
          Klik salah satu meja biliar untuk membuka sesi, menambah FnB, atau checkout.
        </p>
      </div>
    );
  }

  const meta = STATUS_META[table.status];
  const canOperate =
    currentUser?.role === "ADMIN" || currentUser?.role === "CASHIER";
  const bill =
    table.active_session && nowMs !== null
      ? calculateSessionBilling(table.active_session, nowMs)
      : null;

  const qrUrl = table.active_session
    ? `/table/${table.code}?token=${table.active_session.qr_session_token}`
    : "";

  const handleCopyQr = () => {
    if (!qrUrl) return;
    navigator.clipboard?.writeText(window.location.origin + qrUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleVoid = () => {
    const res = voidSession(table.id);
    if (!res.ok && res.error) {
      setVoidMsg(res.error);
      setTimeout(() => setVoidMsg(null), 3500);
    }
  };

  return (
    <>
      <div className="flex h-full flex-col overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        {/* Table Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="tabular-nums rounded-md bg-[#031f39] px-2.5 py-0.5 text-sm font-extrabold text-white">
                {table.code}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                  table.category === "VIP"
                    ? "border-orange-200 bg-orange-50 text-[#ee6123]"
                    : "border-slate-200 bg-[#f4f6fa] text-[#52637a]"
                }`}
              >
                {table.category}
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-extrabold text-[#031f39]">
              {table.name}
            </h2>
            <p className="tabular-nums text-xs text-[#52637a]">
              Tarif: <strong className="text-[#031f39]">{formatIDR(table.hourly_rate)}</strong>/jam
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: meta.color }}
            />
            {meta.label}
          </span>
        </div>

        {/* Active Session Live Billing & Folio */}
        {table.status === "PLAYING" && table.active_session && bill && (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5">
              <div className="flex items-center justify-between text-xs text-sky-900">
                <span className="flex items-center gap-1.5 font-bold">
                  <Clock className="h-3.5 w-3.5 text-[#2a5bd7]" />
                  {table.active_session.billing_mode === "PACKAGE"
                    ? `Paket ${table.active_session.package_minutes} mnt`
                    : "Open Billing"}
                </span>
                <span className="text-[11px] font-semibold text-[#52637a]">
                  {table.active_session.customer_label}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#52637a]">
                    Durasi Berjalan
                  </div>
                  <div className="tabular-nums mt-0.5 text-lg font-extrabold text-[#031f39]">
                    {bill.elapsedFormatted}
                  </div>
                  {bill.overtimeMinutes > 0 && (
                    <span className="mt-0.5 inline-block rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      Overtime +{bill.overtimeMinutes} mnt
                    </span>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#52637a]">
                    Total Sementara
                  </div>
                  <div className="tabular-nums mt-0.5 text-lg font-extrabold text-[#ee6123]">
                    {formatIDR(bill.grandTotal)}
                  </div>
                  <div className="tabular-nums text-[10px] text-[#52637a]">
                    Meja {formatIDR(bill.tableSubtotal)} · FnB {formatIDR(bill.fnbSubtotal)}
                  </div>
                </div>
              </div>

              {/* Quick Actions for Playing Table */}
              {canOperate && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFnbModal(true)}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-[#2a5bd7] py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
                  >
                    <UtensilsCrossed className="h-3.5 w-3.5" />
                    Tambah FnB
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMoveModal(true)}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-xs font-bold text-[#031f39] transition hover:border-[#2a5bd7] hover:text-[#2a5bd7]"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    Pindah Meja
                  </button>
                </div>
              )}

              {/* Extend Package Quick Buttons */}
              {canOperate && table.active_session.billing_mode === "PACKAGE" && (
                <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]">
                  <span className="font-semibold text-[#52637a]">Perpanjang Paket:</span>
                  <div className="flex items-center gap-1">
                    {[30, 60].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => extendPackage(table.id, m)}
                        className="inline-flex items-center gap-0.5 rounded bg-[#f4f6fa] px-2 py-0.5 font-bold text-[#031f39] hover:bg-blue-50 hover:text-[#2a5bd7]"
                      >
                        <PlusCircle className="h-3 w-3" />+{m}m
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* FnB Folio List */}
            <div className="rounded-xl border border-slate-200 bg-[#fffdf8] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#031f39]">
                  Pesanan FnB Meja ({bill.activeFnbCount} item)
                </span>
                <span className="tabular-nums text-xs font-extrabold text-[#2a5bd7]">
                  {formatIDR(bill.fnbSubtotal)}
                </span>
              </div>

              {table.active_session.orders.length === 0 ? (
                <p className="mt-2 text-[11px] text-[#52637a]">
                  Belum ada pesanan FnB. Klik <strong>Tambah FnB</strong> untuk memasukkan pesanan pelanggan.
                </p>
              ) : (
                <div className="mt-2.5 max-h-44 space-y-2 overflow-y-auto pr-0.5">
                  {table.active_session.orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            ord.status === "SERVED"
                              ? "bg-emerald-50 text-emerald-700"
                              : ord.status === "CANCELLED"
                                ? "bg-slate-100 text-slate-500"
                                : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {ord.status}
                        </span>
                        {canOperate &&
                          (ord.status === "PENDING" || ord.status === "PREPARING") && (
                            <button
                              type="button"
                              onClick={() => markOrderServed(table.id, ord.id)}
                              className="text-[10px] font-bold text-emerald-700 hover:underline"
                            >
                              Tandai Served ✓
                            </button>
                          )}
                      </div>
                      {ord.items.map((it) => (
                        <div
                          key={it.id}
                          className={`flex items-center justify-between py-0.5 text-[11px] ${
                            it.status === "CANCELLED"
                              ? "text-slate-400 line-through"
                              : "text-[#031f39]"
                          }`}
                        >
                          <span className="truncate pr-2">
                            {it.qty}× {it.name}
                            {it.notes && (
                              <span className="ml-1 text-[10px] text-[#52637a]">
                                ({it.notes})
                              </span>
                            )}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="tabular-nums font-semibold">
                              {formatIDR(it.qty * it.unit_price_snapshot)}
                            </span>
                            {canOperate && it.status === "ACTIVE" && (
                              <button
                                type="button"
                                onClick={() =>
                                  cancelFnbOrderItem(table.id, ord.id, it.id)
                                }
                                title="Batalkan item"
                                className="text-slate-400 hover:text-rose-600"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dynamic QR Token Compact Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#031f39]">
                  <QrCode className="h-3.5 w-3.5 text-[#ee6123]" />
                  QR Session Token
                </span>
                <div className="flex items-center gap-1.5">
                  <Link
                    href={qrUrl}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#2a5bd7] hover:bg-blue-100"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Buka QR
                  </Link>
                  <button
                    type="button"
                    onClick={handleCopyQr}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                      copied
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-[#f4f6fa] text-[#031f39] hover:border-[#2a5bd7]"
                    }`}
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Tersalin" : "Salin"}
                  </button>
                </div>
              </div>
              <p className="mt-1 truncate font-mono text-[10px] text-[#52637a]">
                {qrUrl}
              </p>
            </div>

            {/* Primary Checkout CTA + Void Option */}
            {canOperate && (
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCheckoutModal(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ee6123] px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#d85116]"
                >
                  <Receipt className="h-4 w-4" />
                  Close Table &amp; Checkout ({formatIDR(bill.grandTotal)})
                </button>

                <button
                  type="button"
                  onClick={handleVoid}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-1.5 text-[11px] font-bold text-[#52637a] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Ban className="h-3 w-3" />
                  Void Sesi (&lt; 5 menit tanpa FnB)
                </button>
                {voidMsg && (
                  <p className="text-center text-[11px] font-semibold text-rose-600">
                    {voidMsg}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Booked / Maintenance Note */}
        {(table.status === "BOOKED" || table.status === "MAINTENANCE") &&
          table.booked_note && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-[#f4f6fa] p-3.5 text-xs text-[#031f39]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#52637a]">
                Catatan Status
              </div>
              <p className="mt-1 font-medium">{table.booked_note}</p>
            </div>
          )}

        {/* Open Table Panel when NOT Playing */}
        {table.status !== "PLAYING" && (
          <div className="mt-5 space-y-4">
            {!canOperate ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
                Mode pantau ({currentUser?.role}). Ganti peran ke <strong>ADMIN</strong> atau{" "}
                <strong>CASHIER</strong> untuk membuka meja.
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-slate-200 bg-[#fffdf8] p-4">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#031f39]">
                    Buka Sesi Meja (Open Table)
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBillingMode("OPEN_BILLING")}
                      className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                        billingMode === "OPEN_BILLING"
                          ? "border-[#2a5bd7] bg-[#2a5bd7]/10 text-[#2a5bd7]"
                          : "border-slate-200 bg-white text-[#52637a]"
                      }`}
                    >
                      Open Billing
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingMode("PACKAGE")}
                      className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                        billingMode === "PACKAGE"
                          ? "border-[#2a5bd7] bg-[#2a5bd7]/10 text-[#2a5bd7]"
                          : "border-slate-200 bg-white text-[#52637a]"
                      }`}
                    >
                      Paket Durasi
                    </button>
                  </div>

                  {billingMode === "PACKAGE" && (
                    <div className="mt-2.5 flex items-center gap-2">
                      {[60, 120, 180].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPackageMinutes(m)}
                          className={`flex-1 rounded-lg border py-1.5 text-xs font-bold ${
                            packageMinutes === m
                              ? "border-[#2a5bd7] bg-[#2a5bd7] text-white"
                              : "border-slate-200 bg-white text-[#52637a]"
                          }`}
                        >
                          {m / 60} Jam
                        </button>
                      ))}
                    </div>
                  )}

                  <input
                    type="text"
                    value={customerLabel}
                    onChange={(e) => setCustomerLabel(e.target.value)}
                    placeholder="Nama pelanggan / catatan (opsional)"
                    className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39] outline-none focus:border-[#2a5bd7]"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      updateTableStatus(table.id, "PLAYING", {
                        billing_mode: billingMode,
                        package_minutes:
                          billingMode === "PACKAGE" ? packageMinutes : null,
                        customer_label: customerLabel || "Walk-in Guest",
                      });
                      setCustomerLabel("");
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#ee6123] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#d85116]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Open Table Sekarang
                  </button>
                </div>

                {/* Quick Status Switcher */}
                <div className="rounded-xl border border-slate-200 bg-[#f4f6fa] p-3.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#031f39]">
                    Ubah Status Meja
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => updateTableStatus(table.id, "AVAILABLE")}
                      className="flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-white py-2 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Available
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTableStatus(table.id, "BOOKED")}
                      className="flex items-center justify-center gap-1 rounded-lg border border-amber-200 bg-white py-2 text-[11px] font-bold text-amber-700 hover:bg-amber-50"
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      Booked
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTableStatus(table.id, "MAINTENANCE")}
                      className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      Maint.
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Phase 2 Modals */}
      {showFnbModal && table.active_session && (
        <AddFnbModal table={table} onClose={() => setShowFnbModal(false)} />
      )}
      {showMoveModal && table.active_session && (
        <MoveTableModal sourceTable={table} onClose={() => setShowMoveModal(false)} />
      )}
      {showCheckoutModal && table.active_session && (
        <CheckoutModal
          table={table}
          onClose={() => setShowCheckoutModal(false)}
          onCompleted={(trx) => {
            setShowCheckoutModal(false);
            setCompletedTrx(trx);
          }}
        />
      )}
      {completedTrx && (
        <ReceiptModal
          transaction={completedTrx}
          onClose={() => setCompletedTrx(null)}
        />
      )}
    </>
  );
}
