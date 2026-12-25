import fs from "node:fs";
import path from "node:path";
import {
  formatINR,
  formatPhoneForWaMe,
  generateId,
  type Order,
  type StoreSettings,
  type WhatsAppNotificationLog,
  type WhatsAppOrderEvent,
} from "@/lib/shared";
import { readSharedStoreSettings } from "@/lib/server/settingsStore";

function resolveLogsFile(): string {
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") {
    return "/tmp/.data/whatsapp-logs.json";
  }
  return path.join(process.cwd(), ".data", "whatsapp-logs.json");
}

export function isWhatsAppCloudApiConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      !process.env.WHATSAPP_ACCESS_TOKEN.startsWith("your_")
  );
}

export function readNotificationLogs(): WhatsAppNotificationLog[] {
  const filePath = resolveLogsFile();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as WhatsAppNotificationLog[];
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function writeNotificationLogs(logs: WhatsAppNotificationLog[]): void {
  const filePath = resolveLogsFile();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(logs.slice(0, 200), null, 2), "utf8");
  } catch {
    // read-only fallback
  }
}

export function formatOrderItemsSummary(order: Order): string {
  return order.items
    .map((i) => {
      const size = i.customDesign?.size ?? i.variantLabel;
      const rawGsm = i.customDesign?.gsm?.trim();
      const gsmPart = rawGsm
        ? `, ${/gsm/i.test(rawGsm) ? rawGsm : `${rawGsm} GSM`}`
        : "";
      return `${i.title} (Size: ${size}${gsmPart}, Qty: ${i.quantity}) — ${formatINR(i.unitPrice * i.quantity)}`;
    })
    .join(", ");
}

function interpolateTemplate(template: string, vars: Record<string, string>): string {
  let out = template;
  for (const [key, val] of Object.entries(vars)) {
    out = out.split(`{{${key}}}`).join(val);
  }
  return out;
}

export function buildOrderWhatsAppMessage(
  event: WhatsAppOrderEvent,
  order: Order,
  settings: StoreSettings
): { messageBody: string; templateName: string } {
  const vars: Record<string, string> = {
    customerName: order.customerName,
    orderNumber: order.orderNumber,
    itemsSummary: formatOrderItemsSummary(order),
    shippingFee: order.shippingFee === 0 ? "FREE" : formatINR(order.shippingFee),
    total: formatINR(order.total),
    paymentStatus: order.paymentStatus.toUpperCase(),
    orderStatus: order.status.toUpperCase(),
    courierName: order.courierName || "Courier Partner",
    trackingNumber: order.trackingNumber || "Pending AWB",
    trackingUrl: order.trackingUrl || "Will be shared shortly",
  };

  const t = settings.notifications.templates;
  switch (event) {
    case "new_order":
      return {
        templateName: "order_confirmation",
        messageBody: interpolateTemplate(t.orderConfirmation, vars),
      };
    case "payment_verified":
      return {
        templateName: "payment_confirmation",
        messageBody: interpolateTemplate(t.paymentConfirmation, vars),
      };
    case "order_confirmed":
      return {
        templateName: "order_confirmed",
        messageBody: `Hi ${order.customerName}! Your GENZ POSTERS order (${order.orderNumber}) is CONFIRMED and queued for production. Total: ${formatINR(order.total)}.`,
      };
    case "printing_started":
      return {
        templateName: "printing_started",
        messageBody: `Hi ${order.customerName}! Printing has started for your GENZ POSTERS order (${order.orderNumber}).`,
      };
    case "order_packed":
      return {
        templateName: "order_packed",
        messageBody: `Hi ${order.customerName}! Your GENZ POSTERS order (${order.orderNumber}) is PACKED in a bend-proof mailer and ready for dispatch.`,
      };
    case "order_shipped":
      return {
        templateName: "shipping_notification",
        messageBody: interpolateTemplate(t.shippingNotification, vars),
      };
    case "order_delivered":
      return {
        templateName: "delivery_confirmation",
        messageBody: interpolateTemplate(t.deliveryConfirmation, vars),
      };
    case "order_cancelled":
      return {
        templateName: "order_cancelled",
        messageBody: `Hi ${order.customerName}, your GENZ POSTERS order (${order.orderNumber}) has been CANCELLED. Reply here if you need assistance.`,
      };
  }
}

export async function dispatchOrderWhatsAppNotification(params: {
  order: Order;
  event: WhatsAppOrderEvent;
  forceResend?: boolean;
}): Promise<{
  status: "sent" | "pending_manual" | "failed" | "disabled";
  log?: WhatsAppNotificationLog;
  deepLinkUrl: string;
  messageBody: string;
}> {
  const settings = readSharedStoreSettings();
  const recipientRaw =
    params.order.shippingAddress?.whatsappNumber || params.order.customerPhone;
  const recipientPhone = formatPhoneForWaMe(recipientRaw);
  const { messageBody, templateName } = buildOrderWhatsAppMessage(
    params.event,
    params.order,
    settings
  );
  const deepLinkUrl = `https://wa.me/${recipientPhone}?text=${encodeURIComponent(messageBody)}`;

  if (!settings.notifications.enabled) {
    return { status: "disabled", deepLinkUrl, messageBody };
  }

  const logs = readNotificationLogs();
  const dedupeKey = `${params.order.id}:${params.event}`;
  if (!params.forceResend) {
    const existingSent = logs.find(
      (l) => l.dedupeKey === dedupeKey && l.status === "sent"
    );
    if (existingSent) {
      return { status: "sent", log: existingSent, deepLinkUrl, messageBody };
    }
  }

  const cloudConfigured = isWhatsAppCloudApiConfigured();
  if (!cloudConfigured) {
    const log: WhatsAppNotificationLog = {
      id: generateId("walog"),
      orderId: params.order.id,
      orderNumber: params.order.orderNumber,
      event: params.event,
      recipientPhone,
      templateName,
      messageBody,
      channel: "wa_me_manual",
      status: "manual_ready",
      dedupeKey,
      createdAt: new Date().toISOString(),
    };
    writeNotificationLogs([log, ...logs]);
    return { status: "pending_manual", log, deepLinkUrl, messageBody };
  }

  const apiVersion = process.env.WHATSAPP_API_VERSION || "v21.0";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!;

  try {
    const response = await fetch(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipientPhone,
          type: "template",
          template: {
            name: templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: messageBody }],
              },
            ],
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      const failLog: WhatsAppNotificationLog = {
        id: generateId("walog"),
        orderId: params.order.id,
        orderNumber: params.order.orderNumber,
        event: params.event,
        recipientPhone,
        templateName,
        messageBody,
        channel: "whatsapp_cloud_api",
        status: "failed",
        error: `Meta API ${response.status}: ${errText.slice(0, 180)}`,
        dedupeKey,
        createdAt: new Date().toISOString(),
      };
      writeNotificationLogs([failLog, ...logs]);
      return { status: "failed", log: failLog, deepLinkUrl, messageBody };
    }

    const sentLog: WhatsAppNotificationLog = {
      id: generateId("walog"),
      orderId: params.order.id,
      orderNumber: params.order.orderNumber,
      event: params.event,
      recipientPhone,
      templateName,
      messageBody,
      channel: "whatsapp_cloud_api",
      status: "sent",
      dedupeKey,
      createdAt: new Date().toISOString(),
    };
    writeNotificationLogs([sentLog, ...logs]);
    return { status: "sent", log: sentLog, deepLinkUrl, messageBody };
  } catch (err) {
    const failLog: WhatsAppNotificationLog = {
      id: generateId("walog"),
      orderId: params.order.id,
      orderNumber: params.order.orderNumber,
      event: params.event,
      recipientPhone,
      templateName,
      messageBody,
      channel: "whatsapp_cloud_api",
      status: "failed",
      error: err instanceof Error ? err.message : "Network error calling Meta Cloud API",
      dedupeKey,
      createdAt: new Date().toISOString(),
    };
    writeNotificationLogs([failLog, ...logs]);
    return { status: "failed", log: failLog, deepLinkUrl, messageBody };
  }
}
