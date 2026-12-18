import { all } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth/admin";
import { handleError, jsonOk } from "@/lib/http";
import type { KitchenTicket } from "@/components/admin/kitchen-board";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdminApi(req, "kitchen.board");
    const rows = all<{
      id: string;
      order_number: string;
      status: string;
      fulfilment: string;
      placed_at: string;
      customer_name: string;
      customer_notes: string;
      table_label: string | null;
      total_paise: number;
    }>(
      `SELECT o.id, o.order_number, o.status, o.fulfilment, o.placed_at, o.customer_name, o.customer_notes,
              o.total_paise, t.label AS table_label
       FROM orders o LEFT JOIN dining_tables t ON t.id = o.table_id
       WHERE o.status IN ('pending','confirmed','accepted','preparing','ready')
       ORDER BY o.placed_at ASC LIMIT 60`
    );

    const ids = rows.map((r) => r.id);
    const items = ids.length
      ? all<{ order_id: string; name_snapshot: string; quantity: number; notes: string; modifiers_json: string }>(
          `SELECT order_id, name_snapshot, quantity, notes, modifiers_json FROM order_items WHERE order_id IN (${ids
            .map(() => "?")
            .join(",")})`,
          ids
        )
      : [];

    const tickets: KitchenTicket[] = rows.map((row) => ({
      id: row.id,
      order_number: row.order_number,
      status: row.status as KitchenTicket["status"],
      fulfilment: row.fulfilment,
      placed_at: row.placed_at,
      customer_name: row.customer_name,
      customer_notes: row.customer_notes,
      table_label: row.table_label,
      total_paise: row.total_paise,
      items: items
        .filter((i) => i.order_id === row.id)
        .map((i) => ({
          name: i.name_snapshot,
          quantity: i.quantity,
          notes: i.notes,
          modifiers: (JSON.parse(i.modifiers_json || "[]") as Array<{ name: string }>).map((m) => m.name),
        })),
    }));

    return jsonOk({ tickets });
  } catch (error) {
    return handleError(error);
  }
}
