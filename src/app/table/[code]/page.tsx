"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Minus,
  Plus,
  ShieldAlert,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { FnbCategory, FnbItem, formatIDR } from "@/types/billiard";
import { calculateSessionBilling } from "@/lib/billing";

function QrSelfOrderContent() {
  const params = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const tableCode = (params.code || "").toUpperCase();
  const token = searchParams.get("token") || "";

  const { tables, fnbItems, submitQrOrder } = useVenue();
  const [category, setCategory] = useState<"ALL" | FnbCategory>("ALL");
  const [cart, setCart] = useState<
    Record<string, { item: FnbItem; qty: number; notes: string }>
  >({});
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  const table = tables.find((t) => t.code.toUpperCase() === tableCode);
  const isValidSession =
    Boolean(table) &&
    table?.status === "PLAYING" &&
    Boolean(table?.active_session) &&
    Boolean(token) &&
    table?.active_session?.qr_session_token === token;

  // PRD Bab 4.3 Security Guard (HTTP 403 equivalent)
  if (!isValidSession || !table || !table.active_session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#fffdf8] px-5 text-center">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <span className="mt-3 inline-block rounded bg-rose-100 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700">
            403 · SESSION TOKEN INVALID / EXPIRED
          </span>
          <h1 className="mt-2 text-lg font-extrabold text-[#031f39]">
            Meja {tableCode || "-"} Belum Aktif / Sesi Berakhir
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#52637a]">
            Pemesanan FnB via QR hanya dapat dilakukan saat meja berstatus{" "}
            <strong>Open Table (PLAYING)</strong> dengan token sesi aktif. Silakan hubungi kasir.
          </p>
          <Link
            href="/pos"
            className="mt-5 inline-flex rounded-lg bg-[#031f39] px-4 py-2 text-xs font-bold text-white hover:bg-[#0a2d4d]"
          >
            Kembali ke POS Staf
          </Link>
        </div>
      </div>
    );
  }

  const bill = calculateSessionBilling(table.active_session, nowMs);
  const filtered = fnbItems.filter(
    (it) => category === "ALL" || it.category === category
  );
  const cartList = Object.values(cart);
  const cartQty = cartList.reduce((s, c) => s + c.qty, 0);
  const cartTotal = cartList.reduce((s, c) => s + c.qty * c.item.price, 0);

  const setQty = (item: FnbItem, delta: number) => {
    setCart((prev) => {
      const cur = prev[item.id];
      const nextQty = (cur?.qty ?? 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      }
      return {
        ...prev,
        [item.id]: { item, qty: nextQty, notes: cur?.notes ?? "" },
      };
    });
  };

  const handleOrder = () => {
    setErrorMsg(null);
    const res = submitQrOrder(table.code, token, cartList);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal mengirim pesanan.");
      return;
    }
    setCart({});
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 3500);
  };

  return (
    <div className="min-h-screen bg-[#fffdf8] pb-28 text-[#031f39]">
      {/* Sticky Mobile-First Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#031f39] px-4 py-3.5 text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#ee6123] px-2 py-0.5 font-mono text-xs font-extrabold">
                {table.code}
              </span>
              <span className="text-xs font-bold text-slate-200">
                QR Self-Order FnB
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-300">
              {table.active_session.customer_label} · Durasi {bill.elapsedFormatted}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-300">
              Tagihan Berjalan
            </div>
            <div className="tabular-nums text-sm font-extrabold text-[#ee6123]">
              {formatIDR(bill.grandTotal)}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pt-4">
        {submittedNotice && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            Pesanan berhasil dikirim ke Dapur/Bar (KDS) dan masuk ke tagihan {table.code}!
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* Horizontal Category Tabs */}
        <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          {(["ALL", "FOOD", "DRINK", "SNACK"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                category === cat
                  ? "bg-[#031f39] text-white"
                  : "border border-slate-200 bg-white text-[#52637a]"
              }`}
            >
              {cat === "ALL" ? "Semua Menu" : cat}
            </button>
          ))}
        </div>

        {/* Menu List */}
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const inCart = cart[item.id];
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 shadow-xs ${
                  !item.is_available
                    ? "border-slate-200 bg-slate-100/80 opacity-65"
                    : inCart
                      ? "border-[#2a5bd7] bg-blue-50/40"
                      : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <UtensilsCrossed className="h-3 w-3 text-[#ee6123]" />
                      <span className="text-[10px] font-bold text-[#52637a]">
                        {item.category} · {item.station}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-extrabold text-[#031f39]">
                      {item.name}
                    </div>
                    <div className="tabular-nums mt-0.5 text-xs font-bold text-[#2a5bd7]">
                      {formatIDR(item.price)}
                    </div>
                  </div>

                  {!item.is_available ? (
                    <span className="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600">
                      Habis
                    </span>
                  ) : inCart ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQty(item, -1)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-[#031f39]"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="tabular-nums w-6 text-center text-sm font-extrabold">
                        {inCart.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQty(item, 1)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2a5bd7] text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setQty(item, 1)}
                      className="flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-[#031f39] hover:border-[#ee6123] hover:text-[#ee6123]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah
                    </button>
                  )}
                </div>

                {inCart && (
                  <input
                    type="text"
                    value={inCart.notes}
                    onChange={(e) =>
                      setCart((p) => ({
                        ...p,
                        [item.id]: { ...p[item.id], notes: e.target.value },
                      }))
                    }
                    placeholder="Catatan pesanan (misal: tanpa es, level pedas)..."
                    className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#031f39] outline-none focus:border-[#2a5bd7]"
                  />
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* Sticky Bottom Cart Bar */}
      {cartQty > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 p-3.5 shadow-lg backdrop-blur">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold text-[#52637a]">
                {cartQty} item di keranjang
              </div>
              <div className="tabular-nums text-base font-extrabold text-[#031f39]">
                {formatIDR(cartTotal)}
              </div>
            </div>
            <button
              type="button"
              onClick={handleOrder}
              className="flex items-center gap-2 rounded-xl bg-[#ee6123] px-5 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#d85116]"
            >
              <ShoppingBag className="h-4 w-4" />
              Kirim Pesanan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QrSelfOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#fffdf8] text-xs text-[#52637a]">
          Memvalidasi sesi meja...
        </div>
      }
    >
      <QrSelfOrderContent />
    </Suspense>
  );
}
