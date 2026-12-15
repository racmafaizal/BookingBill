"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Box,
  Plus,
  RotateCcw,
  Trash2,
  ShieldAlert,
  RotateCw,
} from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import {
  STATUS_META,
  TableCategory,
  TableStatus,
  formatIDR,
} from "@/types/billiard";

export default function AdminTablesPage() {
  const {
    tables,
    currentUser,
    addTable,
    updateTable,
    deleteTable,
    resetSeed,
    setSelectedTableId,
  } = useVenue();

  const [showAdd, setShowAdd] = useState(false);
  const [code, setCode] = useState("T11");
  const [name, setName] = useState("Meja 11 · New Spot");
  const [category, setCategory] = useState<TableCategory>("REGULER");
  const [hourlyRate, setHourlyRate] = useState(50000);
  const [posX, setPosX] = useState(-3);
  const [posZ, setPosZ] = useState(5.6);
  const [rotationY, setRotationY] = useState(0);

  if (currentUser?.role !== "ADMIN") {
    return (
      <main className="mx-auto max-w-xl px-5 py-16 text-center">
        <div className="rounded-2xl border border-amber-200 bg-white p-7 shadow-xs">
          <ShieldAlert className="mx-auto h-9 w-9 text-[#ee6123]" />
          <h1 className="mt-3 text-lg font-extrabold text-[#031f39]">
            Akses Khusus Role ADMIN
          </h1>
          <p className="mt-2 text-xs text-[#52637a]">
            Halaman Master Meja &amp; Editor Koordinat 3D hanya dapat diakses oleh{" "}
            <strong>ADMIN</strong>. Ubah peran di pojok kanan atas untuk mengakses halaman ini.
          </p>
          <Link
            href="/pos"
            className="mt-5 inline-flex rounded-lg bg-[#031f39] px-4 py-2 text-xs font-bold text-white hover:bg-[#0a2d4d]"
          >
            Kembali ke Denah 3D
          </Link>
        </div>
      </main>
    );
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    addTable({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category,
      hourly_rate: Number(hourlyRate) || 45000,
      status: "AVAILABLE",
      pos_x: Number(posX),
      pos_z: Number(posZ),
      rotation_y: Number(rotationY),
      is_active: true,
    });
    const nextNum = tables.length + 2;
    setCode(`T${String(nextNum).padStart(2, "0")}`);
    setName(`Meja ${String(nextNum).padStart(2, "0")} · Arena`);
    setShowAdd(false);
  };

  return (
    <main className="mx-auto max-w-6xl px-5 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
        <div>
          <h2 className="text-xl font-extrabold text-[#031f39]">
            Daftar Meja Biliar &amp; Tata Letak 3D
          </h2>
          <p className="mt-1 text-xs text-[#52637a]">
            Perubahan tarif, status, atau koordinat (X, Z, Rotasi) langsung tersinkronisasi ke kanvas 3D &amp; 2D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/pos"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#031f39] shadow-xs hover:border-[#2a5bd7] hover:text-[#2a5bd7]"
          >
            <Box className="h-3.5 w-3.5 text-[#2a5bd7]" />
            Lihat di Denah 3D
          </Link>
          <button
            type="button"
            onClick={resetSeed}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#52637a] shadow-xs hover:bg-[#f4f6fa]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset 10 Meja
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg bg-[#ee6123] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#d85116]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Meja
          </button>
        </div>
      </div>

      {/* Add Table Form */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="mb-5 grid grid-cols-1 gap-3 rounded-2xl border border-orange-200 bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Kode Meja</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
              required
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Nama Meja</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
              required
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TableCategory)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
            >
              <option value="REGULER">REGULER</option>
              <option value="VIP">VIP</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Tarif / Jam (Rp)</label>
            <input
              type="number"
              step={5000}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(Number(e.target.value))}
              className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Posisi X (-8 s.d. 8)</label>
            <input
              type="number"
              step={0.5}
              value={posX}
              onChange={(e) => setPosX(Number(e.target.value))}
              className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Posisi Z (-6 s.d. 6)</label>
            <input
              type="number"
              step={0.5}
              value={posZ}
              onChange={(e) => setPosZ(Number(e.target.value))}
              className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#52637a]">Rotasi Y (°)</label>
            <select
              value={rotationY}
              onChange={(e) => setRotationY(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031f39]"
            >
              <option value={0}>0° (Horizontal)</option>
              <option value={90}>90° (Vertikal)</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-[#ee6123] py-2 text-xs font-extrabold text-white hover:bg-[#d85116]"
            >
              Simpan Meja
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-[#52637a] hover:bg-[#f4f6fa]"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Modular White Table Card */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-[#f4f6fa] text-[11px] font-bold uppercase tracking-wider text-[#52637a]">
            <tr>
              <th className="px-4 py-3.5">Kode</th>
              <th className="px-4 py-3.5">Nama &amp; Kategori</th>
              <th className="px-4 py-3.5">Tarif / Jam</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Koordinat 3D (X, Z, Rot)</th>
              <th className="px-4 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tables.map((t) => {
              const meta = STATUS_META[t.status];
              return (
                <tr key={t.id} className="hover:bg-[#fffdf8]">
                  <td className="px-4 py-3 font-mono font-extrabold text-[#031f39]">
                    {t.code}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#031f39]">{t.name}</div>
                    <span className="text-[10px] font-semibold text-[#52637a]">
                      {t.category}
                    </span>
                  </td>
                  <td className="tabular-nums px-4 py-3 font-semibold text-[#031f39]">
                    {formatIDR(t.hourly_rate)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={t.status}
                      onChange={(e) =>
                        updateTable(t.id, { status: e.target.value as TableStatus })
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold outline-none ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                    >
                      <option value="AVAILABLE">AVAILABLE</option>
                      <option value="BOOKED">BOOKED</option>
                      <option value="PLAYING">PLAYING</option>
                      <option value="MAINTENANCE">MAINTENANCE</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step={0.5}
                        value={t.pos_x}
                        onChange={(e) =>
                          updateTable(t.id, { pos_x: Number(e.target.value) })
                        }
                        aria-label={`Posisi X ${t.code}`}
                        className="tabular-nums w-16 rounded-lg border border-slate-200 bg-[#f4f6fa] px-2 py-1 text-[11px] font-semibold text-[#031f39]"
                      />
                      <input
                        type="number"
                        step={0.5}
                        value={t.pos_z}
                        onChange={(e) =>
                          updateTable(t.id, { pos_z: Number(e.target.value) })
                        }
                        aria-label={`Posisi Z ${t.code}`}
                        className="tabular-nums w-16 rounded-lg border border-slate-200 bg-[#f4f6fa] px-2 py-1 text-[11px] font-semibold text-[#031f39]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateTable(t.id, {
                            rotation_y: t.rotation_y === 0 ? 90 : 0,
                          })
                        }
                        title="Putar meja 90°"
                        className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-[#031f39] hover:border-[#2a5bd7] hover:text-[#2a5bd7]"
                      >
                        <RotateCw className="h-3 w-3" />
                        {t.rotation_y}°
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        href="/pos"
                        onClick={() => setSelectedTableId(t.id)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#2a5bd7] hover:bg-blue-50"
                      >
                        Fokus 3D
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteTable(t.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                        title="Hapus meja"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
