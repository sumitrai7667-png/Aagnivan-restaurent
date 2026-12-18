import { all, get } from "@/lib/db";
import type { OrderRow } from "@/lib/orders";
import type { ReservationRow } from "@/lib/reservations";

export function listCustomerOrders(userId: string, phone: string, limit = 50) {
  const phoneNorm = phone || "";
  return all<OrderRow & { item_count: number }>(
    `SELECT o.*, (SELECT COUNT(*) FROM order_items i WHERE i.order_id = o.id) AS item_count
     FROM orders o
     WHERE o.user_id = ? OR (o.user_id IS NULL AND o.customer_phone = ?)
     ORDER BY o.placed_at DESC LIMIT ?`,
    [userId, phoneNorm, limit]
  );
}

export function getCustomerOrder(userId: string, phone: string, orderId: string) {
  return get<OrderRow>(
    `SELECT * FROM orders WHERE id = ? AND (user_id = ? OR (user_id IS NULL AND customer_phone = ?))`,
    [orderId, userId, phone]
  );
}

export function listCustomerReservations(userId: string, phone: string) {
  return all<ReservationRow & { table_label: string | null }>(
    `SELECT r.*, t.label AS table_label FROM reservations r
     LEFT JOIN dining_tables t ON t.id = r.table_id
     WHERE r.user_id = ? OR (r.user_id IS NULL AND r.phone = ?)
     ORDER BY r.reserved_date DESC, r.reserved_time DESC LIMIT 50`,
    [userId, phone]
  );
}

export type AddressRow = {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  pincode: string;
  is_default: number;
  created_at: string;
};

export function listAddresses(userId: string) {
  return all<AddressRow>(`SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`, [userId]);
}

export function accountStats(userId: string, phone: string) {
  const orders = get<{ c: number; total: number; last: string | null }>(
    `SELECT COUNT(*) AS c, COALESCE(SUM(total_paise), 0) AS total, MAX(placed_at) AS last
     FROM orders WHERE user_id = ? OR (user_id IS NULL AND customer_phone = ?)`,
    [userId, phone]
  );
  const reservations = get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM reservations WHERE user_id = ? OR (user_id IS NULL AND phone = ?)`,
    [userId, phone]
  );
  return {
    orderCount: orders?.c ?? 0,
    lifetimePaise: orders?.total ?? 0,
    lastOrderAt: orders?.last ?? null,
    reservationCount: reservations?.c ?? 0,
  };
}
