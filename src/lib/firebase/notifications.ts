import {
  formatINR,
  formatPhoneForWaMe,
  type CustomRequest,
  type Order,
  type OrderStatus,
  type WhatsAppOrderEvent,
} from "@/lib/shared";

export type WhatsAppNotificationEvent =
  | "custom_approved"
  | "custom_revision_required"
  | "custom_rejected"
  | "custom_shipped";

export interface WhatsAppNotificationResult {
  dispatchedVia: "whatsapp_cloud_api" | "wa_me_deep_link";
  deepLinkUrl: string;
  messageBody: string;
}

export function mapOrderStatusToWhatsAppEvent(status: OrderStatus): WhatsAppOrderEvent {
  switch (status) {
    case "pending":
      return "new_order";
    case "confirmed":
      return "order_confirmed";
    case "printing":
      return "printing_started";
    case "packed":
      return "order_packed";
    case "shipped":
      return "order_shipped";
    case "delivered":
      return "order_delivered";
    case "cancelled":
      return "order_cancelled";
  }
}

export function buildOrderWhatsAppDeepLink(order: Order, messageBody: string): string {
  const raw = order.shippingAddress?.whatsappNumber || order.customerPhone;
  const phone = formatPhoneForWaMe(raw);
  return `https://wa.me/${phone}?text=${encodeURIComponent(messageBody)}`;
}

export function buildOrderConfirmationPreviewMessage(order: Order): string {
  const itemsText = order.items
    .map((i) => `${i.title} (${i.variantLabel}) x${i.quantity} = ${formatINR(i.unitPrice * i.quantity)}`)
    .join("\n• ");
  const shippingText = order.shippingFee === 0 ? "FREE" : formatINR(order.shippingFee);
  return [
    `Hi ${order.customerName}! Thank you for your GENZ POSTERS order.`,
    `Order ID: ${order.orderNumber}`,
    `Items:\n• ${itemsText}`,
    `Shipping: ${shippingText}`,
    `Total: ${formatINR(order.total)}`,
    `Payment Status: ${order.paymentStatus.toUpperCase()}`,
    `Order Status: ${order.status.toUpperCase()}`,
    `We will send your production & shipping updates right here on WhatsApp!`,
  ].join("\n");
}

export function buildCustomPaymentLink(
  request: CustomRequest,
  storefrontBaseUrl = process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_STOREFRONT_URL ||
    (typeof window !== "undefined" ? window.location.origin : "")
): string {
  const token = request.paymentToken ?? "";
  const base = storefrontBaseUrl.replace(/\/+$/, "");
  return `${base}/custom-pay/${request.id}?token=${encodeURIComponent(token)}`;
}

export function buildCustomWhatsAppMessage(
  event: WhatsAppNotificationEvent,
  request: CustomRequest,
  storefrontBaseUrl?: string
): string {
  const paymentLink = buildCustomPaymentLink(request, storefrontBaseUrl);
  const total =
    request.totalPayable ??
    (request.finalPrice ?? request.estimatedPrice) + (request.shippingFee ?? 0);

  switch (event) {
    case "custom_approved":
      return `Hi ${request.customerName}! Your GENZ POSTERS custom ${request.kind} request (${request.requestNumber}) is APPROVED.\nFinal Total: ${formatINR(total)} (incl. shipping).\nComplete payment here: ${paymentLink}`;
    case "custom_revision_required":
      return `Hi ${request.customerName}, for your GENZ POSTERS custom request (${request.requestNumber}), we need a replacement image: ${request.rejectionReason || request.adminNotes || "Please upload a higher-resolution file."}`;
    case "custom_rejected":
      return `Hi ${request.customerName}, unfortunately your GENZ POSTERS custom request (${request.requestNumber}) could not be approved. Reason: ${request.rejectionReason || "Does not meet print guidelines."}`;
    case "custom_shipped":
      return `Hi ${request.customerName}! Your GENZ POSTERS custom ${request.kind} (${request.requestNumber}) has been SHIPPED!`;
  }
}

export async function sendWhatsAppNotification(
  event: WhatsAppNotificationEvent,
  request: CustomRequest,
  storefrontBaseUrl?: string
): Promise<WhatsAppNotificationResult> {
  const messageBody = buildCustomWhatsAppMessage(event, request, storefrontBaseUrl);
  const rawPhone = (request.whatsappNumber || request.customerPhone || "").replace(/[^\d]/g, "");
  const normalizedPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
  const deepLinkUrl = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(messageBody)}`;

  const webhookUrl = process.env.NEXT_PUBLIC_WHATSAPP_WEBHOOK_URL;
  if (webhookUrl) {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event,
        requestId: request.id,
        requestNumber: request.requestNumber,
        phone: normalizedPhone,
        message: messageBody,
      }),
    });
    return { dispatchedVia: "whatsapp_cloud_api", deepLinkUrl, messageBody };
  }

  return { dispatchedVia: "wa_me_deep_link", deepLinkUrl, messageBody };
}
