export type TableStatus = "AVAILABLE" | "BOOKED" | "PLAYING" | "MAINTENANCE";

export type TableCategory = "REGULER" | "VIP";

export type BillingMode = "OPEN_BILLING" | "PACKAGE";

export type StaffRole = "ADMIN" | "CASHIER" | "KITCHEN";

export type FnbCategory = "FOOD" | "DRINK" | "SNACK";

export type FnbStation = "KITCHEN" | "BAR";

export type FnbOrderStatus = "PENDING" | "PREPARING" | "SERVED" | "CANCELLED";

export type PaymentMethod = "CASH" | "QRIS_STATIC" | "TRANSFER";

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CANCELLED"
  | "NO_SHOW";

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
}

export interface FnbItem {
  id: string;
  category: FnbCategory;
  name: string;
  price: number;
  is_available: boolean;
  station: FnbStation;
}

export interface FnbOrderItem {
  id: string;
  item_id: string;
  name: string;
  qty: number;
  unit_price_snapshot: number;
  notes?: string;
  station: FnbStation;
  status: "ACTIVE" | "CANCELLED";
}

export interface FnbOrder {
  id: string;
  ordered_by: "CUSTOMER_QR" | "STAFF";
  status: FnbOrderStatus;
  created_at: string;
  items: FnbOrderItem[];
}

export interface ActiveSessionPreview {
  id: string;
  billing_mode: BillingMode;
  package_minutes: number | null;
  hourly_rate_snapshot: number;
  started_at: string;
  qr_session_token: string;
  customer_label?: string;
  orders: FnbOrder[];
}

export interface BilliardTable {
  id: string;
  code: string;
  name: string;
  category: TableCategory;
  hourly_rate: number;
  status: TableStatus;
  pos_x: number;
  pos_z: number;
  rotation_y: number;
  is_active: boolean;
  active_session: ActiveSessionPreview | null;
  booked_note?: string;
}

export interface Booking {
  id: string;
  booking_code: string;
  table_id: string;
  table_code: string;
  table_name: string;
  customer_name: string;
  customer_phone: string;
  start_time: string; // ISO
  end_time: string; // ISO
  duration_hours: number;
  dp_proof_note?: string;
  status: BookingStatus;
  created_at: string;
}

export interface ReceiptLineItem {
  name: string;
  qty: number;
  unit_price: number;
  subtotal: number;
  notes?: string;
}

export interface Transaction {
  id: string;
  invoice_no: string;
  shift_id: string;
  table_code: string;
  table_name: string;
  customer_label: string;
  billing_mode: BillingMode;
  started_at: string;
  ended_at: string;
  duration_minutes: number;
  overtime_minutes: number;
  table_subtotal: number;
  fnb_subtotal: number;
  tax_amount: number;
  grand_total: number;
  payment_method: PaymentMethod;
  cash_received: number;
  change_amount: number;
  cashier_name: string;
  paid_at: string;
  fnb_lines: ReceiptLineItem[];
}

export interface CashierShift {
  id: string;
  cashier_name: string;
  opened_at: string;
  closed_at: string | null;
  opening_cash: number;
  closing_cash: number | null;
  status: "OPEN" | "CLOSED";
}

export const STATUS_META: Record<
  TableStatus,
  {
    label: string;
    short: string;
    color: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
  }
> = {
  AVAILABLE: {
    label: "Available",
    short: "Kosong",
    color: "#16a34a",
    bgClass: "bg-emerald-50",
    textClass: "text-emerald-700",
    borderClass: "border-emerald-200",
  },
  BOOKED: {
    label: "Booked",
    short: "Dipesan",
    color: "#d97706",
    bgClass: "bg-amber-50",
    textClass: "text-amber-700",
    borderClass: "border-amber-200",
  },
  PLAYING: {
    label: "Playing",
    short: "Aktif",
    color: "#0284c7",
    bgClass: "bg-sky-50",
    textClass: "text-sky-700",
    borderClass: "border-sky-200",
  },
  MAINTENANCE: {
    label: "Maintenance",
    short: "Perbaikan",
    color: "#64748b",
    bgClass: "bg-slate-100",
    textClass: "text-slate-600",
    borderClass: "border-slate-200",
  },
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: "Tunai",
  QRIS_STATIC: "QRIS Statis",
  TRANSFER: "Transfer Bank",
};

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
