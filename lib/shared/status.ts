/**
 * Status vocabulary shared by the server and the browser.
 *
 * This module must stay free of any server-only imports (database, fs, crypto)
 * so client components — kitchen board, order actions, reservation table — can
 * import the labels and transition rules without pulling Node modules into the
 * browser bundle.
 */

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "accepted",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled",
  "refund_requested",
  "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type StatusTone = "amber" | "sky" | "orange" | "emerald" | "indigo" | "red" | "slate" | "neutral" | "gold" | "ember" | "green";

export const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["accepted", "preparing", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["out_for_delivery", "completed", "cancelled"],
  out_for_delivery: ["completed"],
  completed: ["refund_requested"],
  cancelled: [],
  refund_requested: ["refunded", "completed"],
  refunded: [],
};

export const STATUS_META: Record<OrderStatus, { label: string; labelHi: string; tone: StatusTone; step: number }> = {
  pending: { label: "Pending", labelHi: "प्रतीक्षित", tone: "amber", step: 0 },
  confirmed: { label: "Confirmed", labelHi: "पुष्ट", tone: "sky", step: 1 },
  accepted: { label: "Accepted", labelHi: "स्वीकृत", tone: "sky", step: 2 },
  preparing: { label: "Preparing", labelHi: "तैयार हो रहा", tone: "orange", step: 3 },
  ready: { label: "Ready", labelHi: "तैयार", tone: "emerald", step: 4 },
  out_for_delivery: { label: "Out for delivery", labelHi: "डिलीवरी के लिए निकला", tone: "indigo", step: 4 },
  completed: { label: "Completed", labelHi: "पूर्ण", tone: "emerald", step: 5 },
  cancelled: { label: "Cancelled", labelHi: "रद्द", tone: "red", step: -1 },
  refund_requested: { label: "Refund requested", labelHi: "रिफंड अनुरोध", tone: "amber", step: 5 },
  refunded: { label: "Refunded", labelHi: "रिफंड किया गया", tone: "red", step: 5 },
};

export const PAYMENT_STATUS_META: Record<string, { label: string; tone: StatusTone }> = {
  unpaid: { label: "Unpaid", tone: "amber" },
  pending: { label: "Pending", tone: "amber" },
  paid: { label: "Paid", tone: "emerald" },
  failed: { label: "Failed", tone: "red" },
  refund_pending: { label: "Refund pending", tone: "amber" },
  refunded: { label: "Refunded", tone: "red" },
};

export const FULFILMENT_META: Record<string, { label: string; labelHi: string }> = {
  delivery: { label: "Home delivery", labelHi: "होम डिलीवरी" },
  pickup: { label: "Restaurant pickup", labelHi: "रेस्तरां से पिकअप" },
  dinein: { label: "Dine-in", labelHi: "टेबल पर भोजन" },
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return (STATUS_FLOW[from] ?? []).includes(to);
}

export const RESERVATION_STATUSES = ["pending", "confirmed", "rejected", "cancelled", "seated", "completed", "no_show"] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const RESERVATION_STATUS_META: Record<ReservationStatus, { label: string; tone: StatusTone }> = {
  pending: { label: "Pending approval", tone: "amber" },
  confirmed: { label: "Confirmed", tone: "emerald" },
  rejected: { label: "Not available", tone: "red" },
  cancelled: { label: "Cancelled", tone: "slate" },
  seated: { label: "Seated", tone: "sky" },
  completed: { label: "Completed", tone: "emerald" },
  no_show: { label: "No show", tone: "red" },
};
