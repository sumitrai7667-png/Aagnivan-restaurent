import { z } from "zod";
import { newId, nowIso, run } from "@/lib/db";
import { ApiError, assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { normalisePhone } from "@/lib/utils";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  phone: z.string().trim().min(6).max(20),
  email: z.union([z.string().trim().email("Enter a valid e-mail"), z.literal("")]).optional(),
  subject: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10, "Please write a short message").max(1500),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    enforceRateLimit(`contact:${clientIp(req)}`, 5, 600);
    const input = schema.parse(await req.json().catch(() => ({})));
    const phone = normalisePhone(input.phone);
    if (!/^[6-9]\d{9}$/.test(phone)) {
      throw new ApiError(422, "Enter a valid 10-digit mobile number.", "validation", { phone: "Enter a valid 10-digit mobile number" });
    }
    const id = newId();
    run(
      `INSERT INTO contact_messages (id, name, phone, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, input.name, phone, input.email ?? "", input.subject ?? "", input.message, nowIso()]
    );
    return jsonOk({ reference: `MSG-${id.slice(0, 6).toUpperCase()}` });
  } catch (error) {
    return handleError(error);
  }
}
