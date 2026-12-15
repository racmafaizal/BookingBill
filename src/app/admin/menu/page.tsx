"use client";

import React, { useState } from "react";
import { Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { FnbCategory, FnbStation, formatIDR } from "@/types/billiard";

export default function AdminMenuPage() {
  const { fnbItems, addFnbItem, updateFnbItem, deleteFnbItem } = useVenue();
  const [filterCat, setFilterCat] = useState<"ALL" | FnbCategory>("ALL");
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<FnbCategory>("FOOD");
  const [station, setStation] = useState<FnbStation>("KITCHEN");
  const [price, setPrice] = useState(25000);

  const filtered = fnbItems.filter(
    (it) => filterCat === "ALL" || it.category === filterCat
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addFnbItem({
      name: name.trim(),
      category,
      station,
      price: Number(price) || 10000,
      is_available: true,
    });
    setName("");
    setPrice(25000);
    setShowAdd(false);
  };

  return (
    <main className="mx-auto max-w-6xl px-5 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
        <div>
          <h2 className="text-xl font-extrabold text-[#031f39]">
            Katalog Menu FnB (Makanan, Minuman &amp; Snack)
          </h2>
          <p className="mt-1 text-xs text-[#52637a]">
            Kelola harga, station (Kitchen/Bar), dan status ketersediaan menu (Tersedia / Habis) secara real-time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-[#ee6123] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#d85116]"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Menu FnB
        </button>
      </div>

      {/* Add Menu Form */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="mb-5 grid grid-cols-1 gap-3 rounded-2xl border border-orange-200 bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-5"
        >
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-[#52637a]">Nama Menu</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Lychee Tea / Burger Spesial"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
              required
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Kategori</label>
            <select
              value={category}
              onChange={(e) => {
                const c = e.target.value as FnbCategory;
                setCategory(c);
                setStation(c === "DRINK" ? "BAR" : "KITCHEN");
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
            >
              <option value="FOOD">FOOD</option>
              <option value="DRINK">DRINK</option>
              <option value="SNACK">SNACK</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Harga (Rp)</label>
            <input
              type="number"
              step={1000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
              required
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-[#ee6123] py-2 text-xs font-extrabold text-white hover:bg-[#d85116]"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-[#52637a]"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="mb-4 flex items-center gap-1.5">
        {(["ALL", "FOOD", "DRINK", "SNACK"] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              filterCat === cat
                ? "bg-[#031f39] text-white"
                : "border border-slate-200 bg-white text-[#52637a] hover:text-[#031f39]"
            }`}
          >
            {cat === "ALL" ? `Semua (${fnbItems.length})` : cat}
          </button>
        ))}
      </div>

      {/* Menu Table Card */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-[#f4f6fa] text-[11px] font-bold uppercase tracking-wider text-[#52637a]">
            <tr>
              <th className="px-4 py-3.5">Menu</th>
              <th className="px-4 py-3.5">Kategori</th>
              <th className="px-4 py-3.5">Station</th>
              <th className="px-4 py-3.5">Harga</th>
              <th className="px-4 py-3.5">Ketersediaan</th>
              <th className="px-4 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-[#fffdf8]">
                <td className="px-4 py-3 font-bold text-[#031f39]">
                  <span className="inline-flex items-center gap-2">
                    <UtensilsCrossed className="h-3.5 w-3.5 text-[#ee6123]" />
                    {item.name}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#52637a] font-semibold">
                  {item.category}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded bg-[#f4f6fa] px-2 py-0.5 font-mono text-[10px] font-bold text-[#031f39]">
                    {item.station}
                  </span>
                </td>
                <td className="tabular-nums px-4 py-3 font-bold text-[#2a5bd7]">
                  {formatIDR(item.price)}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      updateFnbItem(item.id, { is_available: !item.is_available })
                    }
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                      item.is_available
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    }`}
                  >
                    {item.is_available ? "Tersedia" : "Habis (Out of Stock)"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => deleteFnbItem(item.id)}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                    title="Hapus menu"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
