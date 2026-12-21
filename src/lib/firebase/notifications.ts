import { formatINR, type CustomRequest } from "@/lib/shared";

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
  const total = request.totalPayable ?? (request.finalPrice ?? request.estimatedPrice) + (request.shippingFee ?? 0);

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

/**
 * Notification hook for WhatsApp Business API integration.
 * - When `NEXT_PUBLIC_WHATSAPP_WEBHOOK_URL` is configured, posts structured
 *   event payloads to your backend/WhatsApp Cloud API relay.
 * - In Demo Mode, returns a `wa.me` deep-link URL so the admin can send the
 *   pre-filled notification directly.
 */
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
