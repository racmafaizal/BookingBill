import type { ActiveSessionPreview, ReceiptLineItem } from "../types/billiard";

export interface BillingBreakdown {
  elapsedSeconds: number;
  elapsedFormatted: string;
  elapsedMinutes: number;
  overtimeMinutes: number;
  baseTableFee: number;
  overtimeFee: number;
  tableSubtotal: number;
  fnbSubtotal: number;
  taxAmount: number;
  grandTotal: number;
  activeFnbCount: number;
  unservedOrderCount: number;
  fnbLines: ReceiptLineItem[];
}

export function formatDurationHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

/**
 * Deterministic server-style billing calculation (PRD Bab 4.2 & 4.5).
 * - OPEN_BILLING: per-minute pro-rata with minimum 15 minutes charge, rounded to nearest Rp500.
 * - PACKAGE: fixed package fee + per-minute overtime fee if elapsed > package_minutes.
 */
export function calculateSessionBilling(
  session: ActiveSessionPreview,
  nowMs: number,
  options?: { applyTax?: boolean; taxRate?: number }
): BillingBreakdown {
  const startMs = new Date(session.started_at).getTime();
  const elapsedSeconds = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const elapsedMinutes = Math.max(1, Math.ceil(elapsedSeconds / 60));
  const rate = session.hourly_rate_snapshot;

  let baseTableFee = 0;
  let overtimeMinutes = 0;
  let overtimeFee = 0;

  if (session.billing_mode === "PACKAGE" && session.package_minutes) {
    baseTableFee = Math.round((session.package_minutes / 60) * rate);
    if (elapsedMinutes > session.package_minutes) {
      overtimeMinutes = elapsedMinutes - session.package_minutes;
      overtimeFee = Math.ceil(((overtimeMinutes / 60) * rate) / 500) * 500;
    }
  } else {
    const billableMinutes = Math.max(15, elapsedMinutes);
    baseTableFee = Math.ceil(((billableMinutes / 60) * rate) / 500) * 500;
  }

  const tableSubtotal = baseTableFee + overtimeFee;

  // Aggregate active FnB items
  const fnbLines: ReceiptLineItem[] = [];
  let fnbSubtotal = 0;
  let activeFnbCount = 0;
  let unservedOrderCount = 0;

  for (const order of session.orders || []) {
    if (order.status === "CANCELLED") continue;
    if (order.status === "PENDING" || order.status === "PREPARING") {
      unservedOrderCount += 1;
    }
    for (const item of order.items) {
      if (item.status === "CANCELLED") continue;
      const lineSub = item.qty * item.unit_price_snapshot;
      fnbSubtotal += lineSub;
      activeFnbCount += item.qty;
      fnbLines.push({
        name: item.name,
        qty: item.qty,
        unit_price: item.unit_price_snapshot,
        subtotal: lineSub,
        notes: item.notes,
      });
    }
  }

  const preTax = tableSubtotal + fnbSubtotal;
  const taxRate = options?.taxRate ?? 0.1;
  const taxAmount = options?.applyTax ? Math.round(preTax * taxRate) : 0;
  const grandTotal = preTax + taxAmount;

  return {
    elapsedSeconds,
    elapsedFormatted: formatDurationHMS(elapsedSeconds),
    elapsedMinutes,
    overtimeMinutes,
    baseTableFee,
    overtimeFee,
    tableSubtotal,
    fnbSubtotal,
    taxAmount,
    grandTotal,
    activeFnbCount,
    unservedOrderCount,
    fnbLines,
  };
}
