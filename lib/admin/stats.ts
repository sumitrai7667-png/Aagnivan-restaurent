import { all, get } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { addDays, todayInTz } from "@/lib/utils";

export function kpis() {
  const s = getSettings();
  const today = todayInTz(s.timezone);
  const yesterday = addDays(today, -1);

  const todayStats = get<{ orders: number; revenue: number }>(
    `SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status NOT IN ('cancelled','refunded') THEN total_paise ELSE 0 END), 0) AS revenue
     FROM orders WHERE date(placed_at) = ?`,
    [today]
  );
  const yesterdayStats = get<{ orders: number; revenue: number }>(
    `SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status NOT IN ('cancelled','refunded') THEN total_paise ELSE 0 END), 0) AS revenue
     FROM orders WHERE date(placed_at) = ?`,
    [yesterday]
  );
  const totals = get<{ orders: number; revenue: number; aov: number }>(
    `SELECT COUNT(*) AS orders,
            COALESCE(SUM(CASE WHEN status NOT IN ('cancelled','refunded') THEN total_paise ELSE 0 END), 0) AS revenue,
            COALESCE(AVG(CASE WHEN status NOT IN ('cancelled','refunded') THEN total_paise END), 0) AS aov
     FROM orders`
  );
  const pending = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE status IN ('pending','confirmed','accepted','preparing','ready','out_for_delivery')`)?.c ?? 0;
  const newOrders = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE status = 'pending'`)?.c ?? 0;
  const completed = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE status = 'completed'`)?.c ?? 0;
  const cancelled = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE status = 'cancelled'`)?.c ?? 0;
  const unpaid = get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM orders WHERE payment_status IN ('unpaid','pending') AND status NOT IN ('cancelled')`
  )?.c ?? 0;

  return {
    today: { orders: todayStats?.orders ?? 0, revenue: todayStats?.revenue ?? 0 },
    yesterday: { orders: yesterdayStats?.orders ?? 0, revenue: yesterdayStats?.revenue ?? 0 },
    lifetime: { orders: totals?.orders ?? 0, revenue: totals?.revenue ?? 0, aov: Math.round(totals?.aov ?? 0) },
    pending,
    newOrders,
    completed,
    cancelled,
    unpaid,
    today_date: today,
  };
}

export function revenueSeries(days = 14) {
  const s = getSettings();
  const today = todayInTz(s.timezone);
  const from = addDays(today, -(days - 1));
  const rows = all<{ d: string; orders: number; revenue: number }>(
    `SELECT date(placed_at) AS d, COUNT(*) AS orders,
            COALESCE(SUM(CASE WHEN status NOT IN ('cancelled','refunded') THEN total_paise ELSE 0 END), 0) AS revenue
     FROM orders WHERE date(placed_at) >= ? GROUP BY date(placed_at) ORDER BY d ASC`,
    [from]
  );
  const map = new Map(rows.map((r) => [r.d, r]));
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(from, i);
    const row = map.get(date);
    return { date, orders: row?.orders ?? 0, revenue: row?.revenue ?? 0 };
  });
}

export function popularItems(limit = 6) {
  return all<{ name: string; qty: number; revenue: number }>(
    `SELECT i.name_snapshot AS name, SUM(i.quantity) AS qty, SUM(i.line_total_paise) AS revenue
     FROM order_items i JOIN orders o ON o.id = i.order_id
     WHERE o.status NOT IN ('cancelled','refunded')
     GROUP BY i.name_snapshot ORDER BY qty DESC LIMIT ?`,
    [limit]
  );
}

export function paymentBreakdown() {
  return all<{ payment_method: string; c: number; total: number }>(
    `SELECT payment_method, COUNT(*) AS c, COALESCE(SUM(total_paise), 0) AS total
     FROM orders WHERE status NOT IN ('cancelled','refunded') GROUP BY payment_method ORDER BY c DESC`
  );
}

export function fulfilmentBreakdown() {
  return all<{ fulfilment: string; c: number; total: number }>(
    `SELECT fulfilment, COUNT(*) AS c, COALESCE(SUM(total_paise), 0) AS total
     FROM orders WHERE status NOT IN ('cancelled','refunded') GROUP BY fulfilment`
  );
}

export function reservationTrend(days = 14) {
  const s = getSettings();
  const today = todayInTz(s.timezone);
  const from = addDays(today, -(days - 1));
  const rows = all<{ d: string; c: number; guests: number }>(
    `SELECT reserved_date AS d, COUNT(*) AS c, COALESCE(SUM(guests), 0) AS guests
     FROM reservations WHERE reserved_date >= ? AND status NOT IN ('rejected','cancelled')
     GROUP BY reserved_date ORDER BY d ASC`,
    [from]
  );
  return rows;
}

export function couponPerformance() {
  return all<{ code: string; uses: number; discount: number }>(
    `SELECT c.code, COUNT(r.id) AS uses, COALESCE(SUM(r.amount_paise), 0) AS discount
     FROM coupons c LEFT JOIN coupon_redemptions r ON r.coupon_id = c.id
     GROUP BY c.id ORDER BY uses DESC LIMIT 10`
  );
}

export function customerGrowth(days = 30) {
  const s = getSettings();
  const today = todayInTz(s.timezone);
  const from = addDays(today, -(days - 1));
  const rows = all<{ d: string; c: number }>(
    `SELECT date(created_at) AS d, COUNT(*) AS c FROM profiles WHERE date(created_at) >= ? GROUP BY date(created_at) ORDER BY d`,
    [from]
  );
  const total = get<{ c: number }>(`SELECT COUNT(*) AS c FROM profiles`)?.c ?? 0;
  const repeat = get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM (SELECT customer_phone FROM orders GROUP BY customer_phone HAVING COUNT(*) > 1)`
  )?.c ?? 0;
  return { rows, total, repeat };
}

export function recentNotifications(limit = 8) {
  return all<{ id: string; channel: string; template_key: string; status: string; recipient: string; created_at: string }>(
    `SELECT id, channel, template_key, status, recipient, created_at FROM notifications ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
}
