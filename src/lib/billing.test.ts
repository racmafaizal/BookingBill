import test from "node:test";
import assert from "node:assert/strict";
import { calculateSessionBilling, formatDurationHMS } from "./billing.ts";
import type { ActiveSessionPreview } from "../types/billiard.ts";

function makeSession(
  overrides: Partial<ActiveSessionPreview> = {}
): ActiveSessionPreview {
  return {
    id: "ses-test",
    billing_mode: "OPEN_BILLING",
    package_minutes: null,
    hourly_rate_snapshot: 60000, // Rp1.000 / minute for clean verification
    started_at: "2026-12-15T10:00:00.000Z",
    qr_session_token: "qrs-test-token",
    orders: [],
    ...overrides,
  };
}

test("formatDurationHMS formats seconds accurately", () => {
  assert.equal(formatDurationHMS(0), "00:00:00");
  assert.equal(formatDurationHMS(65), "00:01:05");
  assert.equal(formatDurationHMS(3661), "01:01:01");
});

test("OPEN_BILLING applies 15-minute minimum charge", () => {
  const session = makeSession();
  const nowMs = new Date("2026-12-15T10:05:00.000Z").getTime(); // 5 minutes
  const bill = calculateSessionBilling(session, nowMs);
  assert.equal(bill.elapsedMinutes, 5);
  assert.equal(bill.tableSubtotal, 15000); // 15 min * Rp1.000
  assert.equal(bill.grandTotal, 15000);
});

test("OPEN_BILLING calculates 45 minutes accurately with Rp0 discrepancy", () => {
  const session = makeSession({ hourly_rate_snapshot: 45000 });
  const nowMs = new Date("2026-12-15T10:45:00.000Z").getTime();
  const bill = calculateSessionBilling(session, nowMs);
  assert.equal(bill.elapsedMinutes, 45);
  // 45/60 * 45000 = 33750 -> rounded up to nearest Rp500 = 34000
  assert.equal(bill.tableSubtotal, 34000);
});

test("PACKAGE mode charges fixed fee when within package duration", () => {
  const session = makeSession({
    billing_mode: "PACKAGE",
    package_minutes: 120,
    hourly_rate_snapshot: 50000,
  });
  const nowMs = new Date("2026-12-15T11:30:00.000Z").getTime(); // 90 mins
  const bill = calculateSessionBilling(session, nowMs);
  assert.equal(bill.overtimeMinutes, 0);
  assert.equal(bill.overtimeFee, 0);
  assert.equal(bill.tableSubtotal, 100000);
});

test("PACKAGE mode computes overtime fee when exceeding duration", () => {
  const session = makeSession({
    billing_mode: "PACKAGE",
    package_minutes: 120,
    hourly_rate_snapshot: 60000,
  });
  const nowMs = new Date("2026-12-15T12:15:00.000Z").getTime(); // 135 mins (+15 overtime)
  const bill = calculateSessionBilling(session, nowMs);
  assert.equal(bill.overtimeMinutes, 15);
  assert.equal(bill.baseTableFee, 120000);
  assert.equal(bill.overtimeFee, 15000);
  assert.equal(bill.tableSubtotal, 135000);
});

test("FnB aggregation excludes CANCELLED items/orders and counts unserved orders", () => {
  const session = makeSession({
    billing_mode: "PACKAGE",
    package_minutes: 60,
    hourly_rate_snapshot: 50000,
    orders: [
      {
        id: "o1",
        ordered_by: "CUSTOMER_QR",
        status: "PREPARING",
        created_at: "2026-12-15T10:10:00.000Z",
        items: [
          {
            id: "i1",
            item_id: "f1",
            name: "Es Teh",
            qty: 2,
            unit_price_snapshot: 12000,
            station: "BAR",
            status: "ACTIVE",
          },
          {
            id: "i2",
            item_id: "f2",
            name: "Batal Item",
            qty: 1,
            unit_price_snapshot: 30000,
            station: "KITCHEN",
            status: "CANCELLED",
          },
        ],
      },
      {
        id: "o2",
        ordered_by: "STAFF",
        status: "CANCELLED",
        created_at: "2026-12-15T10:15:00.000Z",
        items: [
          {
            id: "i3",
            item_id: "f3",
            name: "Canceled Order",
            qty: 1,
            unit_price_snapshot: 50000,
            station: "KITCHEN",
            status: "CANCELLED",
          },
        ],
      },
    ],
  });

  const nowMs = new Date("2026-12-15T10:30:00.000Z").getTime();
  const bill = calculateSessionBilling(session, nowMs, { applyTax: true, taxRate: 0.1 });
  assert.equal(bill.tableSubtotal, 50000);
  assert.equal(bill.fnbSubtotal, 24000);
  assert.equal(bill.activeFnbCount, 2);
  assert.equal(bill.unservedOrderCount, 1);
  assert.equal(bill.taxAmount, 7400); // 10% of 74000
  assert.equal(bill.grandTotal, 81400);
});
