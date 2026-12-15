"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  BillingMode,
  BilliardTable,
  Booking,
  CashierShift,
  FnbItem,
  FnbOrder,
  FnbOrderItem,
  FnbOrderStatus,
  PaymentMethod,
  StaffRole,
  StaffUser,
  TableStatus,
  Transaction,
} from "@/types/billiard";
import {
  createSeedBookings,
  createSeedFnbItems,
  createSeedShift,
  createSeedTables,
  createSeedTransactions,
  DEMO_USERS,
} from "@/lib/seed-tables";
import { calculateSessionBilling } from "@/lib/billing";

const STORAGE_TABLES = "billiard_3d_pos_tables_v3";
const STORAGE_FNB = "billiard_3d_pos_fnb_v3";
const STORAGE_TRX = "billiard_3d_pos_trx_v3";
const STORAGE_SHIFTS = "billiard_3d_pos_shifts_v3";
const STORAGE_BOOKINGS = "billiard_3d_pos_bookings_v3";
const USER_STORAGE_KEY = "billiard_3d_pos_user_v1";
const CHANNEL_NAME = "billiard-3d-pos-realtime-v3";

interface VenueContextValue {
  tables: BilliardTable[];
  fnbItems: FnbItem[];
  bookings: Booking[];
  transactions: Transaction[];
  shifts: CashierShift[];
  activeShift: CashierShift | null;
  selectedTableId: string | null;
  setSelectedTableId: (id: string | null) => void;
  viewMode: "3D" | "2D";
  setViewMode: (mode: "3D" | "2D") => void;
  fallbackReason: string | null;
  triggerAutoFallback: (reason: string) => void;
  currentUser: StaffUser | null;
  loginAs: (role: StaffRole) => void;
  logout: () => void;
  realtimeConnected: boolean;
  lastSyncedAt: string;

  // Table & Session operations
  updateTableStatus: (
    id: string,
    status: TableStatus,
    options?: {
      billing_mode?: BillingMode;
      package_minutes?: number | null;
      customer_label?: string;
      booked_note?: string;
    }
  ) => void;
  extendPackage: (tableId: string, extraMinutes: number) => void;
  moveTable: (fromTableId: string, toTableId: string) => boolean;
  voidSession: (tableId: string) => { ok: boolean; error?: string };

  // FnB & KDS operations
  addFnbOrderToTable: (
    tableId: string,
    cart: { item: FnbItem; qty: number; notes?: string }[],
    orderedBy?: "STAFF" | "CUSTOMER_QR"
  ) => void;
  submitQrOrder: (
    tableCode: string,
    token: string,
    cart: { item: FnbItem; qty: number; notes?: string }[]
  ) => { ok: boolean; status: number; error?: string };
  cancelFnbOrderItem: (tableId: string, orderId: string, orderItemId: string) => void;
  markOrderServed: (tableId: string, orderId: string) => void;
  updateKdsOrderStatus: (
    tableId: string,
    orderId: string,
    status: FnbOrderStatus
  ) => void;

  // Booking Online & Cashier Confirmation (Phase 3)
  createBooking: (params: {
    tableId: string;
    customerName: string;
    customerPhone: string;
    startTimeIso: string;
    durationHours: number;
    dpProofNote?: string;
  }) => { ok: boolean; booking?: Booking; error?: string };
  confirmBooking: (bookingId: string) => void;
  cancelBooking: (bookingId: string) => void;
  markBookingNoShow: (bookingId: string) => void;
  checkInBooking: (bookingId: string) => { ok: boolean; error?: string };

  // Checkout
  checkoutTable: (
    tableId: string,
    params: {
      paymentMethod: PaymentMethod;
      applyTax: boolean;
      cashReceived: number;
    }
  ) => Transaction | null;

  // Master Table CRUD
  addTable: (table: Omit<BilliardTable, "id" | "active_session">) => void;
  updateTable: (id: string, patch: Partial<BilliardTable>) => void;
  deleteTable: (id: string) => void;
  resetSeed: () => void;

  // Master FnB CRUD
  addFnbItem: (item: Omit<FnbItem, "id">) => void;
  updateFnbItem: (id: string, patch: Partial<FnbItem>) => void;
  deleteFnbItem: (id: string) => void;

  // Shift operations
  openShift: (openingCash: number) => void;
  closeShift: (closingCash: number) => void;
}

const VenueContext = createContext<VenueContextValue | null>(null);

function generateToken(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `qrs-${crypto.randomUUID()}`;
  }
  return `qrs-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}

export function VenueProvider({ children }: { children: React.ReactNode }) {
  const [tables, setTables] = useState<BilliardTable[]>(() => createSeedTables());
  const [fnbItems, setFnbItems] = useState<FnbItem[]>(() => createSeedFnbItems());
  const [bookings, setBookings] = useState<Booking[]>(() => createSeedBookings());
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    createSeedTransactions()
  );
  const [shifts, setShifts] = useState<CashierShift[]>(() => [createSeedShift()]);
  const [selectedTableId, setSelectedTableId] = useState<string | null>("tbl-01");
  const [viewMode, setViewMode] = useState<"3D" | "2D">("3D");
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(DEMO_USERS.ADMIN);
  const [realtimeConnected, setRealtimeConnected] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("--:--:--");

  useEffect(() => {
    setLastSyncedAt(new Date().toLocaleTimeString("id-ID"));
    try {
      const sTables = localStorage.getItem(STORAGE_TABLES);
      if (sTables) setTables(JSON.parse(sTables));
      const sFnb = localStorage.getItem(STORAGE_FNB);
      if (sFnb) setFnbItems(JSON.parse(sFnb));
      const sBookings = localStorage.getItem(STORAGE_BOOKINGS);
      if (sBookings) setBookings(JSON.parse(sBookings));
      const sTrx = localStorage.getItem(STORAGE_TRX);
      if (sTrx) setTransactions(JSON.parse(sTrx));
      const sShifts = localStorage.getItem(STORAGE_SHIFTS);
      if (sShifts) setShifts(JSON.parse(sShifts));
      const sUser = localStorage.getItem(USER_STORAGE_KEY);
      if (sUser) setCurrentUser(JSON.parse(sUser));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = (e) => {
        const { type, payload } = e.data || {};
        if (type === "TABLES_SYNC") setTables(payload);
        if (type === "FNB_SYNC") setFnbItems(payload);
        if (type === "BOOKINGS_SYNC") setBookings(payload);
        if (type === "TRX_SYNC") setTransactions(payload);
        if (type === "SHIFTS_SYNC") setShifts(payload);
        setLastSyncedAt(new Date().toLocaleTimeString("id-ID"));
      };
    }

    const onOnline = () => setRealtimeConnected(true);
    const onOffline = () => setRealtimeConnected(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      ch?.close();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const broadcast = useCallback((type: string, key: string, payload: unknown) => {
    setLastSyncedAt(new Date().toLocaleTimeString("id-ID"));
    try {
      localStorage.setItem(key, JSON.stringify(payload));
      if (typeof BroadcastChannel !== "undefined") {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        ch.postMessage({ type, payload });
        ch.close();
      }
    } catch {
      // ignore
    }
  }, []);

  const saveTables = useCallback(
    (next: BilliardTable[]) => {
      setTables(next);
      broadcast("TABLES_SYNC", STORAGE_TABLES, next);
    },
    [broadcast]
  );

  const saveFnb = useCallback(
    (next: FnbItem[]) => {
      setFnbItems(next);
      broadcast("FNB_SYNC", STORAGE_FNB, next);
    },
    [broadcast]
  );

  const saveBookings = useCallback(
    (next: Booking[]) => {
      setBookings(next);
      broadcast("BOOKINGS_SYNC", STORAGE_BOOKINGS, next);
    },
    [broadcast]
  );

  const saveTrx = useCallback(
    (next: Transaction[]) => {
      setTransactions(next);
      broadcast("TRX_SYNC", STORAGE_TRX, next);
    },
    [broadcast]
  );

  const saveShifts = useCallback(
    (next: CashierShift[]) => {
      setShifts(next);
      broadcast("SHIFTS_SYNC", STORAGE_SHIFTS, next);
    },
    [broadcast]
  );

  const activeShift = shifts.find((s) => s.status === "OPEN") ?? null;

  const triggerAutoFallback = useCallback((reason: string) => {
    setFallbackReason(reason);
    setViewMode("2D");
  }, []);

  const loginAs = useCallback((role: StaffRole) => {
    const user = DEMO_USERS[role];
    setCurrentUser(user);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
  }, []);

  const logout = useCallback(() => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const updateTableStatus = useCallback(
    (
      id: string,
      status: TableStatus,
      options?: {
        billing_mode?: BillingMode;
        package_minutes?: number | null;
        customer_label?: string;
        booked_note?: string;
      }
    ) => {
      const next = tables.map((t) => {
        if (t.id !== id) return t;
        if (status === "PLAYING") {
          return {
            ...t,
            status: "PLAYING" as TableStatus,
            booked_note: undefined,
            active_session: {
              id: `ses-${Date.now()}`,
              billing_mode: options?.billing_mode ?? "OPEN_BILLING",
              package_minutes:
                options?.billing_mode === "PACKAGE"
                  ? options?.package_minutes ?? 120
                  : null,
              hourly_rate_snapshot: t.hourly_rate,
              started_at: new Date().toISOString(),
              qr_session_token: generateToken(),
              customer_label: options?.customer_label || "Walk-in Guest",
              orders: [],
            },
          };
        }
        return {
          ...t,
          status,
          active_session: null,
          booked_note:
            status === "BOOKED"
              ? options?.booked_note || "Reservasi dikonfirmasi kasir"
              : status === "MAINTENANCE"
                ? options?.booked_note || "Sedang dalam perawatan"
                : undefined,
        };
      });
      saveTables(next);
    },
    [tables, saveTables]
  );

  const extendPackage = useCallback(
    (tableId: string, extraMinutes: number) => {
      const next = tables.map((t) => {
        if (t.id !== tableId || !t.active_session) return t;
        return {
          ...t,
          active_session: {
            ...t.active_session,
            billing_mode: "PACKAGE" as BillingMode,
            package_minutes: (t.active_session.package_minutes ?? 60) + extraMinutes,
          },
        };
      });
      saveTables(next);
    },
    [tables, saveTables]
  );

  const moveTable = useCallback(
    (fromTableId: string, toTableId: string): boolean => {
      const source = tables.find((t) => t.id === fromTableId);
      const target = tables.find((t) => t.id === toTableId);
      if (!source?.active_session || !target || target.status !== "AVAILABLE") {
        return false;
      }
      const movedSession = {
        ...source.active_session,
        qr_session_token: generateToken(),
      };
      const next = tables.map((t) => {
        if (t.id === fromTableId) {
          return { ...t, status: "AVAILABLE" as TableStatus, active_session: null };
        }
        if (t.id === toTableId) {
          return {
            ...t,
            status: "PLAYING" as TableStatus,
            booked_note: undefined,
            active_session: movedSession,
          };
        }
        return t;
      });
      saveTables(next);
      setSelectedTableId(toTableId);
      return true;
    },
    [tables, saveTables]
  );

  const voidSession = useCallback(
    (tableId: string): { ok: boolean; error?: string } => {
      const table = tables.find((t) => t.id === tableId);
      if (!table?.active_session) return { ok: false, error: "Sesi tidak ditemukan." };
      const elapsedMin =
        (Date.now() - new Date(table.active_session.started_at).getTime()) / 60000;
      const hasActiveFnb = table.active_session.orders.some(
        (o) => o.status !== "CANCELLED" && o.items.some((i) => i.status === "ACTIVE")
      );
      if (elapsedMin > 5) {
        return {
          ok: false,
          error: "Void hanya diizinkan untuk sesi < 5 menit (PRD 4.2).",
        };
      }
      if (hasActiveFnb) {
        return {
          ok: false,
          error: "Tidak bisa Void karena sudah ada pesanan FnB aktif.",
        };
      }
      saveTables(
        tables.map((t) =>
          t.id === tableId
            ? { ...t, status: "AVAILABLE" as TableStatus, active_session: null }
            : t
        )
      );
      return { ok: true };
    },
    [tables, saveTables]
  );

  const addFnbOrderToTable = useCallback(
    (
      tableId: string,
      cart: { item: FnbItem; qty: number; notes?: string }[],
      orderedBy: "STAFF" | "CUSTOMER_QR" = "STAFF"
    ) => {
      if (cart.length === 0) return;
      const newOrder: FnbOrder = {
        id: `ord-${Date.now()}`,
        ordered_by: orderedBy,
        status: "PENDING",
        created_at: new Date().toISOString(),
        items: cart.map(
          (c, idx): FnbOrderItem => ({
            id: `oi-${Date.now()}-${idx}`,
            item_id: c.item.id,
            name: c.item.name,
            qty: c.qty,
            unit_price_snapshot: c.item.price,
            notes: c.notes?.trim() || undefined,
            station: c.item.station,
            status: "ACTIVE",
          })
        ),
      };
      saveTables(
        tables.map((t) => {
          if (t.id !== tableId || !t.active_session) return t;
          return {
            ...t,
            active_session: {
              ...t.active_session,
              orders: [newOrder, ...(t.active_session.orders || [])],
            },
          };
        })
      );
    },
    [tables, saveTables]
  );

  // Strict QR Session Token Validation (PRD Bab 4.3)
  const submitQrOrder = useCallback(
    (
      tableCode: string,
      token: string,
      cart: { item: FnbItem; qty: number; notes?: string }[]
    ): { ok: boolean; status: number; error?: string } => {
      const table = tables.find(
        (t) => t.code.toUpperCase() === tableCode.toUpperCase()
      );
      if (!table || table.status !== "PLAYING" || !table.active_session) {
        return {
          ok: false,
          status: 403,
          error: "Meja belum aktif / sesi telah berakhir. Silakan hubungi kasir.",
        };
      }
      if (!token || table.active_session.qr_session_token !== token) {
        return {
          ok: false,
          status: 403,
          error: "Token QR sesi tidak valid atau sudah kedaluwarsa.",
        };
      }
      addFnbOrderToTable(table.id, cart, "CUSTOMER_QR");
      return { ok: true, status: 201 };
    },
    [tables, addFnbOrderToTable]
  );

  const cancelFnbOrderItem = useCallback(
    (tableId: string, orderId: string, orderItemId: string) => {
      saveTables(
        tables.map((t) => {
          if (t.id !== tableId || !t.active_session) return t;
          const orders = t.active_session.orders.map((o) => {
            if (o.id !== orderId) return o;
            const items = o.items.map((it) =>
              it.id === orderItemId ? { ...it, status: "CANCELLED" as const } : it
            );
            const allCancelled = items.every((it) => it.status === "CANCELLED");
            return {
              ...o,
              items,
              status: allCancelled ? ("CANCELLED" as const) : o.status,
            };
          });
          return { ...t, active_session: { ...t.active_session, orders } };
        })
      );
    },
    [tables, saveTables]
  );

  const updateKdsOrderStatus = useCallback(
    (tableId: string, orderId: string, status: FnbOrderStatus) => {
      saveTables(
        tables.map((t) => {
          if (t.id !== tableId || !t.active_session) return t;
          const orders = t.active_session.orders.map((o) => {
            if (o.id !== orderId) return o;
            return {
              ...o,
              status,
              items:
                status === "CANCELLED"
                  ? o.items.map((it) => ({ ...it, status: "CANCELLED" as const }))
                  : o.items,
            };
          });
          return { ...t, active_session: { ...t.active_session, orders } };
        })
      );
    },
    [tables, saveTables]
  );

  const markOrderServed = useCallback(
    (tableId: string, orderId: string) => {
      updateKdsOrderStatus(tableId, orderId, "SERVED");
    },
    [updateKdsOrderStatus]
  );

  // Booking Online with Overlap Protection (PRD Bab 4.4)
  const createBooking = useCallback(
    (params: {
      tableId: string;
      customerName: string;
      customerPhone: string;
      startTimeIso: string;
      durationHours: number;
      dpProofNote?: string;
    }): { ok: boolean; booking?: Booking; error?: string } => {
      const table = tables.find((t) => t.id === params.tableId);
      if (!table || !table.is_active || table.status === "MAINTENANCE") {
        return { ok: false, error: "Meja tidak tersedia untuk reservasi." };
      }

      const startMs = new Date(params.startTimeIso).getTime();
      const endMs = startMs + params.durationHours * 3600 * 1000;

      const conflict = bookings.find((b) => {
        if (b.table_id !== params.tableId) return false;
        if (b.status !== "PENDING" && b.status !== "CONFIRMED") return false;
        const bStart = new Date(b.start_time).getTime();
        const bEnd = new Date(b.end_time).getTime();
        return startMs < bEnd && endMs > bStart;
      });

      if (conflict) {
        const fmt = (iso: string) =>
          new Date(iso).toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          });
        return {
          ok: false,
          error: `Slot waktu bentrok dengan reservasi lain (${conflict.booking_code}) pada ${fmt(conflict.start_time)}–${fmt(conflict.end_time)}.`,
        };
      }

      const dateTag = new Date(startMs).toISOString().slice(0, 10).replace(/-/g, "");
      const seq = String(bookings.length + 1).padStart(3, "0");
      const newBooking: Booking = {
        id: `bk-${Date.now()}`,
        booking_code: `BK-${dateTag}-${seq}`,
        table_id: table.id,
        table_code: table.code,
        table_name: table.name,
        customer_name: params.customerName.trim(),
        customer_phone: params.customerPhone.trim(),
        start_time: new Date(startMs).toISOString(),
        end_time: new Date(endMs).toISOString(),
        duration_hours: params.durationHours,
        dp_proof_note: params.dpProofNote?.trim() || undefined,
        status: "PENDING",
        created_at: new Date().toISOString(),
      };

      saveBookings([newBooking, ...bookings]);
      return { ok: true, booking: newBooking };
    },
    [tables, bookings, saveBookings]
  );

  const confirmBooking = useCallback(
    (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;
      saveBookings(
        bookings.map((b) =>
          b.id === bookingId ? { ...b, status: "CONFIRMED" as const } : b
        )
      );
      const fmt = (iso: string) =>
        new Date(iso).toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
      saveTables(
        tables.map((t) =>
          t.id === target.table_id && t.status === "AVAILABLE"
            ? {
                ...t,
                status: "BOOKED" as TableStatus,
                booked_note: `${target.booking_code} · ${target.customer_name} (${fmt(target.start_time)}–${fmt(target.end_time)})`,
              }
            : t
        )
      );
    },
    [bookings, tables, saveBookings, saveTables]
  );

  const cancelBooking = useCallback(
    (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;
      saveBookings(
        bookings.map((b) =>
          b.id === bookingId ? { ...b, status: "CANCELLED" as const } : b
        )
      );
      saveTables(
        tables.map((t) =>
          t.id === target.table_id && t.status === "BOOKED"
            ? { ...t, status: "AVAILABLE" as TableStatus, booked_note: undefined }
            : t
        )
      );
    },
    [bookings, tables, saveBookings, saveTables]
  );

  const markBookingNoShow = useCallback(
    (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;
      saveBookings(
        bookings.map((b) =>
          b.id === bookingId ? { ...b, status: "NO_SHOW" as const } : b
        )
      );
      saveTables(
        tables.map((t) =>
          t.id === target.table_id && t.status === "BOOKED"
            ? { ...t, status: "AVAILABLE" as TableStatus, booked_note: undefined }
            : t
        )
      );
    },
    [bookings, tables, saveBookings, saveTables]
  );

  const checkInBooking = useCallback(
    (bookingId: string): { ok: boolean; error?: string } => {
      const bk = bookings.find((b) => b.id === bookingId);
      if (!bk) return { ok: false, error: "Booking tidak ditemukan." };
      const tbl = tables.find((t) => t.id === bk.table_id);
      if (!tbl || tbl.status === "PLAYING" || tbl.status === "MAINTENANCE") {
        return {
          ok: false,
          error: `Meja ${bk.table_code} sedang ${tbl?.status ?? "tidak tersedia"}.`,
        };
      }
      saveBookings(
        bookings.map((b) =>
          b.id === bookingId ? { ...b, status: "CHECKED_IN" as const } : b
        )
      );
      updateTableStatus(bk.table_id, "PLAYING", {
        billing_mode: "PACKAGE",
        package_minutes: bk.duration_hours * 60,
        customer_label: `${bk.booking_code} · ${bk.customer_name}`,
      });
      setSelectedTableId(bk.table_id);
      return { ok: true };
    },
    [bookings, tables, saveBookings, updateTableStatus]
  );

  const checkoutTable = useCallback(
    (
      tableId: string,
      params: { paymentMethod: PaymentMethod; applyTax: boolean; cashReceived: number }
    ): Transaction | null => {
      const table = tables.find((t) => t.id === tableId);
      if (!table?.active_session) return null;

      const nowMs = Date.now();
      const bill = calculateSessionBilling(table.active_session, nowMs, {
        applyTax: params.applyTax,
      });

      const dateTag = new Date(nowMs).toISOString().slice(0, 10).replace(/-/g, "");
      const seq = String(transactions.length + 1).padStart(3, "0");
      const cashReceived =
        params.paymentMethod === "CASH"
          ? Math.max(bill.grandTotal, params.cashReceived)
          : bill.grandTotal;

      const trx: Transaction = {
        id: `trx-${nowMs}`,
        invoice_no: `INV-${dateTag}-${seq}`,
        shift_id: activeShift?.id ?? "shift-unassigned",
        table_code: table.code,
        table_name: table.name,
        customer_label: table.active_session.customer_label || "Walk-in Guest",
        billing_mode: table.active_session.billing_mode,
        started_at: table.active_session.started_at,
        ended_at: new Date(nowMs).toISOString(),
        duration_minutes: bill.elapsedMinutes,
        overtime_minutes: bill.overtimeMinutes,
        table_subtotal: bill.tableSubtotal,
        fnb_subtotal: bill.fnbSubtotal,
        tax_amount: bill.taxAmount,
        grand_total: bill.grandTotal,
        payment_method: params.paymentMethod,
        cash_received: cashReceived,
        change_amount: Math.max(0, cashReceived - bill.grandTotal),
        cashier_name: currentUser?.name ?? "Kasir",
        paid_at: new Date(nowMs).toISOString(),
        fnb_lines: bill.fnbLines,
      };

      saveTables(
        tables.map((t) =>
          t.id === tableId
            ? { ...t, status: "AVAILABLE" as TableStatus, active_session: null }
            : t
        )
      );
      saveTrx([trx, ...transactions]);
      return trx;
    },
    [tables, transactions, activeShift, currentUser, saveTables, saveTrx]
  );

  const addTable = useCallback(
    (table: Omit<BilliardTable, "id" | "active_session">) => {
      const newTable: BilliardTable = {
        ...table,
        id: `tbl-${Date.now()}`,
        active_session: null,
      };
      saveTables([...tables, newTable]);
      setSelectedTableId(newTable.id);
    },
    [tables, saveTables]
  );

  const updateTable = useCallback(
    (id: string, patch: Partial<BilliardTable>) => {
      saveTables(tables.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    },
    [tables, saveTables]
  );

  const deleteTable = useCallback(
    (id: string) => {
      const next = tables.filter((t) => t.id !== id);
      saveTables(next);
      if (selectedTableId === id) setSelectedTableId(next[0]?.id ?? null);
    },
    [tables, selectedTableId, saveTables]
  );

  const resetSeed = useCallback(() => {
    const freshTables = createSeedTables();
    saveTables(freshTables);
    saveFnb(createSeedFnbItems());
    saveBookings(createSeedBookings());
    saveTrx(createSeedTransactions());
    saveShifts([createSeedShift()]);
    setSelectedTableId(freshTables[0]?.id ?? null);
  }, [saveTables, saveFnb, saveBookings, saveTrx, saveShifts]);

  const addFnbItem = useCallback(
    (item: Omit<FnbItem, "id">) => {
      saveFnb([...fnbItems, { ...item, id: `fnb-${Date.now()}` }]);
    },
    [fnbItems, saveFnb]
  );

  const updateFnbItem = useCallback(
    (id: string, patch: Partial<FnbItem>) => {
      saveFnb(fnbItems.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    },
    [fnbItems, saveFnb]
  );

  const deleteFnbItem = useCallback(
    (id: string) => {
      saveFnb(fnbItems.filter((it) => it.id !== id));
    },
    [fnbItems, saveFnb]
  );

  const openShift = useCallback(
    (openingCash: number) => {
      const newShift: CashierShift = {
        id: `shift-${Date.now()}`,
        cashier_name: currentUser?.name ?? "Kasir",
        opened_at: new Date().toISOString(),
        closed_at: null,
        opening_cash: openingCash,
        closing_cash: null,
        status: "OPEN",
      };
      saveShifts([newShift, ...shifts]);
    },
    [currentUser, shifts, saveShifts]
  );

  const closeShift = useCallback(
    (closingCash: number) => {
      saveShifts(
        shifts.map((s) =>
          s.status === "OPEN"
            ? {
                ...s,
                status: "CLOSED" as const,
                closed_at: new Date().toISOString(),
                closing_cash: closingCash,
              }
            : s
        )
      );
    },
    [shifts, saveShifts]
  );

  return (
    <VenueContext.Provider
      value={{
        tables,
        fnbItems,
        bookings,
        transactions,
        shifts,
        activeShift,
        selectedTableId,
        setSelectedTableId,
        viewMode,
        setViewMode,
        fallbackReason,
        triggerAutoFallback,
        currentUser,
        loginAs,
        logout,
        realtimeConnected,
        lastSyncedAt,
        updateTableStatus,
        extendPackage,
        moveTable,
        voidSession,
        addFnbOrderToTable,
        submitQrOrder,
        cancelFnbOrderItem,
        markOrderServed,
        updateKdsOrderStatus,
        createBooking,
        confirmBooking,
        cancelBooking,
        markBookingNoShow,
        checkInBooking,
        checkoutTable,
        addTable,
        updateTable,
        deleteTable,
        resetSeed,
        addFnbItem,
        updateFnbItem,
        deleteFnbItem,
        openShift,
        closeShift,
      }}
    >
      {children}
    </VenueContext.Provider>
  );
}

export function useVenue() {
  const ctx = useContext(VenueContext);
  if (!ctx) throw new Error("useVenue must be used inside VenueProvider");
  return ctx;
}
