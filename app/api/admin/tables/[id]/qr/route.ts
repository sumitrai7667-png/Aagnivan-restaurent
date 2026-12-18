import QRCode from "qrcode";
import { get } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Renders the table QR as a printable SVG. The payload is the public table URL
 * containing an unguessable token — never a sequential table id.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminApi(req, "tables.manage");
    const { id } = await params;
    const table = get<{ label: string; qr_token: string }>(`SELECT label, qr_token FROM dining_tables WHERE id = ?`, [id]);
    if (!table) return jsonError(404, "Table not found.", "not_found");

    const base = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    const url = `${base.replace(/\/$/, "")}/qr/${table.qr_token}`;
    const svg = await QRCode.toString(url, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 1,
      width: 360,
      color: { dark: "#0B0B0B", light: "#FFFFFF" },
    });

    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml",
        "Content-Disposition": `inline; filename="table-${table.label}-qr.svg"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return jsonError(500, "Could not render the QR code.", "qr_error");
  }
}
