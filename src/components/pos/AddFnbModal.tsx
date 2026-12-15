"use client";

import React, { useState } from "react";
import { Minus, Plus, Search, ShoppingBag, X } from "lucide-react";
import { BilliardTable, FnbCategory, FnbItem, formatIDR } from "@/types/billiard";
import { useVenue } from "@/context/VenueContext";

export function AddFnbModal({
  table,
  onClose,
}: {
  table: BilliardTable;
  onClose: () => void;
}) {
  const { fnbItems, addFnbOrderToTable } = useVenue();
  const [category, setCategory] = useState<"ALL" | FnbCategory>("ALL");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<
    Record<string, { item: FnbItem; qty: number; notes: string }>
  >({});

  const filtered = fnbItems.filter((it) => {
    const matchCat = category === "ALL" || it.category === category;
    const matchText =
      !search.trim() ||
      it.name.toLowerCase().includes(search.trim().toLowerCase());
    return matchCat && matchText;
  });

  const cartList = Object.values(cart);
  const totalQty = cartList.reduce((acc, c) => acc + c.qty, 0);
  const totalPrice = cartList.reduce((acc, c) => acc + c.qty * c.item.price, 0);

  const setQty = (item: FnbItem, delta: number) => {
    setCart((prev) => {
      const existing = prev[item.id];
      const nextQty = (existing?.qty ?? 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      }
      return {
        ...prev,
        [item.id]: {
          item,
          qty: nextQty,
          notes: existing?.notes ?? "",
        },
      };
    });
  };

  const setNotes = (itemId: string, notes: string) => {
    setCart((prev) => {
      if (!prev[itemId]) return prev;
      return { ...prev, [itemId]: { ...prev[itemId], notes } };
    });
  };

  const handleSubmit = () => {
    if (cartList.length === 0) return;
    addFnbOrderToTable(table.id, cartList);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031f39]/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#fffdf8] px-5 py-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#ee6123]">
              Tambah Pesanan FnB · {table.code}
            </div>
            <h3 className="text-base font-extrabold text-[#031f39]">
              {table.name} ({table.active_session?.customer_label})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-1.5 text-[#52637a] hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-5 py-3">
          <div className="flex items-center gap-1.5">
            {(["ALL", "FOOD", "DRINK", "SNACK"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  category === cat
                    ? "bg-[#031f39] text-white"
                    : "bg-[#f4f6fa] text-[#52637a] hover:text-[#031f39]"
                }`}
              >
                {cat === "ALL" ? "Semua" : cat}
              </button>
            ))}
          </div>
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu makanan/minuman..."
              className="w-full rounded-lg border border-slate-200 bg-[#f4f6fa] py-1.5 pl-8 pr-3 text-xs text-[#031f39] outline-none focus:border-[#2a5bd7] focus:bg-white"
            />
          </div>
        </div>

        {/* Menu Grid */}
        <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto bg-[#fffdf8] p-5 sm:grid-cols-2">
          {filtered.map((item) => {
            const inCart = cart[item.id];
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                  !item.is_available
                    ? "border-slate-200 bg-slate-100/70 opacity-60"
                    : inCart
                      ? "border-[#2a5bd7] bg-blue-50/40"
                      : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[#f4f6fa] px-1.5 py-0.5 text-[9px] font-bold text-[#52637a]">
                        {item.station}
                      </span>
                      <span className="text-[10px] font-semibold text-[#52637a]">
                        {item.category}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-extrabold text-[#031f39]">
                      {item.name}
                    </div>
                    <div className="tabular-nums mt-0.5 text-xs font-bold text-[#2a5bd7]">
                      {formatIDR(item.price)}
                    </div>
                  </div>

                  {!item.is_available ? (
                    <span className="rounded-md bg-slate-200 px-2 py-1 text-[10px] font-bold text-slate-600">
                      Habis
                    </span>
                  ) : inCart ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQty(item, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#031f39] hover:bg-slate-50"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="tabular-nums w-6 text-center text-xs font-extrabold text-[#031f39]">
                        {inCart.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQty(item, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2a5bd7] text-white hover:bg-blue-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setQty(item, 1)}
                      className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#031f39] hover:border-[#ee6123] hover:text-[#ee6123]"
                    >
                      <Plus className="h-3 w-3" />
                      Tambah
                    </button>
                  )}
                </div>

                {inCart && (
                  <input
                    type="text"
                    value={inCart.notes}
                    onChange={(e) => setNotes(item.id, e.target.value)}
                    placeholder="Catatan (misal: es sedikit, pedas)..."
                    className="mt-2.5 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-[#031f39] outline-none focus:border-[#2a5bd7]"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Submit Bar */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-5 py-3.5">
          <div>
            <div className="text-[11px] font-semibold text-[#52637a]">
              {totalQty} item dipilih
            </div>
            <div className="tabular-nums text-base font-extrabold text-[#031f39]">
              {formatIDR(totalPrice)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-[#52637a] hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={cartList.length === 0}
              onClick={handleSubmit}
              className="flex items-center gap-2 rounded-lg bg-[#ee6123] px-5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#d85116] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Kirim ke Tagihan Meja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
