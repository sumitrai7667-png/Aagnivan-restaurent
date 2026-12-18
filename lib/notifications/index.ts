import { get, newId, nowIso, run } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { Locale } from "@/lib/i18n";
import { inr, normalisePhone } from "@/lib/utils";

export type Channel = "whatsapp" | "email";

export type TemplateVars = Record<string, string | number | undefined>;

function render(body: string, vars: TemplateVars): string {
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, key: string) =>
    vars[key] === undefined || vars[key] === null ? "" : String(vars[key])
  );
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.EMAIL_API_URL && process.env.EMAIL_API_KEY);
}

function record(input: {
  channel: Channel;
  templateKey: string;
  recipient: string;
  orderId?: string | null;
  reservationId?: string | null;
  status: string;
  providerMessageId?: string;
  error?: string;
  attempts?: number;
}) {
  run(
    `INSERT INTO notifications (id, channel, template_key, recipient, order_id, reservation_id, status,
      provider_message_id, error, attempts, created_at, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId(),
      input.channel,
      input.templateKey,
      input.recipient,
      input.orderId ?? null,
      input.reservationId ?? null,
      input.status,
      input.providerMessageId ?? "",
      input.error ?? "",
      input.attempts ?? 1,
      nowIso(),
      input.status === "sent" ? nowIso() : null,
    ]
  );
}

async function sendWhatsApp(to: string, body: string): Promise<{ id: string }> {
  const phone = normalisePhone(to);
  const version = process.env.WHATSAPP_API_VERSION || "v21.0";
  const url = `https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: `91${phone}`,
      type: "text",
      text: { preview_url: false, body },
    }),
  });
  const payload: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload?.error?.message || `WhatsApp provider responded ${res.status}`);
  const id = payload?.messages?.[0]?.id ?? "";
  return { id };
}

async function sendEmail(to: string, subject: string, body: string): Promise<{ id: string }> {
  const res = await fetch(process.env.EMAIL_API_URL!, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.EMAIL_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Agnivaan Grill House <no-reply@localhost>",
      to: [to],
      subject,
      text: body,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`E-mail provider responded ${res.status} ${text.slice(0, 200)}`);
  }
  const payload: any = await res.json().catch(() => ({}));
  return { id: String(payload?.id ?? "") };
}

/**
 * Sends one templated notification and always records the attempt.
 *
 * Delivery is only ever reported as "sent" when the provider's API accepted the
 * message. Without credentials the row is marked `skipped_unconfigured`, and in
 * demo mode `suppressed_demo` — so the admin never sees a false "delivered".
 */
export async function sendNotification(input: {
  channel: Channel;
  templateKey: string;
  recipient: string;
  locale?: Locale;
  vars?: TemplateVars;
  orderId?: string | null;
  reservationId?: string | null;
}): Promise<"sent" | "failed" | "skipped_unconfigured" | "suppressed_demo"> {
  const settings = getSettings();
  const recipient = (input.recipient || "").trim();
  if (!recipient) return "failed";
  if (settings.demo_mode === 1) {
    record({ ...input, status: "suppressed_demo" });
    return "suppressed_demo";
  }

  const configured = input.channel === "whatsapp" ? isWhatsAppConfigured() : isEmailConfigured();
  if (!configured) {
    record({ ...input, status: "skipped_unconfigured", error: `${input.channel} provider not configured` });
    return "skipped_unconfigured";
  }

  const template = get<{ subject: string; body_en: string; body_hi: string; is_active: number }>(
    `SELECT subject, body_en, body_hi, is_active FROM notification_templates WHERE key = ? AND channel = ?`,
    [input.templateKey, input.channel]
  );
  if (!template || !template.is_active) {
    record({ ...input, status: "failed", error: "Template missing or disabled" });
    return "failed";
  }

  const body = render(input.locale === "hi" && template.body_hi ? template.body_hi : template.body_en, input.vars ?? {});
  const subject = render(template.subject || "Agnivaan Grill House", input.vars ?? {});

  try {
    const result =
      input.channel === "whatsapp"
        ? await sendWhatsApp(recipient, body)
        : await sendEmail(recipient, subject, body);
    record({ ...input, status: "sent", providerMessageId: result.id });
    return "sent";
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    console.error(`[notifications] ${input.channel} ${input.templateKey} failed:`, message);
    record({ ...input, status: "failed", error: message.slice(0, 500) });
    return "failed";
  }
}

/* ------------------------------------------------------- domain shortcuts -- */

const ORDER_STATUS_TEMPLATES: Record<string, { whatsapp?: string; email?: string }> = {
  pending: { whatsapp: "order_received", email: "order_received" },
  confirmed: { whatsapp: "order_confirmed", email: "order_confirmed" },
  preparing: { whatsapp: "order_preparing" },
  ready: { whatsapp: "order_ready" },
  out_for_delivery: { whatsapp: "order_dispatched" },
  completed: { whatsapp: "order_completed" },
  cancelled: { whatsapp: "order_cancelled", email: "order_cancelled" },
};

export async function notifyOrderStatus(order: {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  total_paise: number;
  fulfilment: string;
  status: string;
  cancellation_reason?: string;
}) {
  const templates = ORDER_STATUS_TEMPLATES[order.status];
  if (!templates) return;
  const vars: TemplateVars = {
    name: order.customer_name.split(" ")[0] || "there",
    order_number: order.order_number,
    total: inr(order.total_paise),
    fulfilment_eta: order.fulfilment === "delivery" ? "as soon as it is dispatched" : "at the restaurant",
    ready_hint: order.fulfilment === "dinein" ? " — it will be served at your table" : "",
    reason: order.cancellation_reason ? `Reason: ${order.cancellation_reason}` : "",
  };
  if (templates.whatsapp) {
    await sendNotification({
      channel: "whatsapp",
      templateKey: templates.whatsapp,
      recipient: order.customer_phone,
      orderId: order.id,
      vars,
    });
  }
  if (templates.email && order.customer_email) {
    await sendNotification({
      channel: "email",
      templateKey: templates.email,
      recipient: order.customer_email,
      orderId: order.id,
      vars,
    });
  }
}

export async function notifyStaffOfNewOrder(order: { id: string; order_number: string; total_paise: number; fulfilment: string }) {
  const settings = getSettings();
  if (settings.demo_mode === 1) return;
  if (settings.notify_whatsapp) {
    await sendNotification({
      channel: "whatsapp",
      templateKey: "order_received",
      recipient: settings.notify_whatsapp,
      orderId: order.id,
      vars: {
        name: "team",
        order_number: order.order_number,
        total: inr(order.total_paise),
        fulfilment_eta: order.fulfilment,
      },
    });
  }
}

export async function notifyReservation(res: {
  id: string;
  reference: string;
  customer_name: string;
  phone: string;
  email: string;
  reserved_date: string;
  reserved_time: string;
  guests: number;
  status: string;
  staff_note: string;
}) {
  const map: Record<string, string> = {
    confirmed: "reservation_confirmed",
    pending: "reservation_pending",
    rejected: "reservation_rejected",
    cancelled: "reservation_rejected",
  };
  const key = map[res.status];
  if (!key) return;
  const vars: TemplateVars = {
    name: res.customer_name.split(" ")[0] || "there",
    reference: res.reference,
    date: res.reserved_date,
    time: res.reserved_time,
    guests: res.guests,
    reason: res.staff_note || "",
  };
  await sendNotification({
    channel: "whatsapp",
    templateKey: key,
    recipient: res.phone,
    reservationId: res.id,
    vars,
  });
  if (res.email) {
    await sendNotification({
      channel: "email",
      templateKey: key,
      recipient: res.email,
      reservationId: res.id,
      vars,
    });
  }
}

export async function notifyWelcome(user: { full_name: string; email: string | null; phone: string | null }) {
  if (user.email) {
    await sendNotification({
      channel: "email",
      templateKey: "registration_welcome",
      recipient: user.email,
      vars: { name: user.full_name.split(" ")[0] || "there" },
    });
  }
}
