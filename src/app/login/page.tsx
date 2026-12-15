"use client";

import { useRouter } from "next/navigation";
import { ShieldCheck, Monitor, UtensilsCrossed, ArrowRight } from "lucide-react";
import { useVenue } from "@/context/VenueContext";
import { StaffRole } from "@/types/billiard";

const ROLE_CARDS: {
  role: StaffRole;
  title: string;
  user: string;
  desc: string;
  target: string;
  icon: typeof ShieldCheck;
  accent: string;
}[] = [
  {
    role: "ADMIN",
    title: "Admin / Manajer",
    user: "Raka Pratama · admin@lounge3d.local",
    desc: "Akses penuh: Denah 3D/2D, Open/Close Table, serta CRUD Master Meja & Koordinat 3D.",
    target: "/admin/tables",
    icon: ShieldCheck,
    accent: "border-orange-200 bg-orange-50 text-[#ee6123]",
  },
  {
    role: "CASHIER",
    title: "Kasir / Operator POS",
    user: "Dina Kusuma · kasir@lounge3d.local",
    desc: "Operasional harian: Denah 3D/2D, Open/Close Table, simulasi billing & ubah status meja.",
    target: "/pos",
    icon: Monitor,
    accent: "border-blue-200 bg-blue-50 text-[#2a5bd7]",
  },
  {
    role: "KITCHEN",
    title: "Staff Dapur / Bar (KDS)",
    user: "Budi Santoso · kitchen@lounge3d.local",
    desc: "Mode pantau denah meja (read-only). Antrean KDS FnB akan aktif pada Fase 3.",
    target: "/pos",
    icon: UtensilsCrossed,
    accent: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, loginAs } = useVenue();

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-4xl flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center">
        <span className="inline-block rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1 text-xs font-bold text-[#ee6123]">
          Simulasi Autentikasi RBAC · Fase 1
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#031f39]">
          Masuk sebagai Staf Venue
        </h1>
        <p className="mt-2 text-sm text-[#52637a]">
          Pilih peran staf di bawah ini untuk menguji perbedaan hak akses menu dan kontrol meja secara langsung.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {ROLE_CARDS.map((card) => {
          const Icon = card.icon;
          const isCurrent = currentUser?.role === card.role;
          return (
            <button
              key={card.role}
              type="button"
              onClick={() => {
                loginAs(card.role);
                router.push(card.target);
              }}
              className={`group flex flex-col justify-between rounded-2xl border p-5 text-left shadow-xs transition ${
                isCurrent
                  ? "border-[#ee6123] bg-white ring-2 ring-[#ee6123]/20"
                  : "border-slate-200 bg-white hover:border-[#2a5bd7] hover:shadow-md"
              }`}
            >
              <div>
                <div className={`inline-flex rounded-xl border p-2.5 ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-extrabold text-[#031f39]">
                  {card.title}
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-[#52637a]">
                  {card.user}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#52637a]">
                  {card.desc}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold text-[#2a5bd7]">
                <span>{isCurrent ? "Sedang Aktif" : `Masuk sebagai ${card.role}`}</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
