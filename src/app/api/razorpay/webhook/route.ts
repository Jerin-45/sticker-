import { NextRequest, NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/server/razorpay";
import {
  findServerOrderByRazorpayOrderId,
  findServerOrderByRazorpayPaymentId,
  upsertServerOrder,
} from "@/lib/server/razorpayStore";
import { dispatchOrderWhatsAppNotification } from "@/lib/server/whatsapp";

export const dynamic = "force-dynamic";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        captured?: boolean;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
      };
    };
  };
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") ?? "";

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid Razorpay webhook signature." },
        { status: 400 }
      );
    }

    const eventData = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const eventName = eventData.event ?? "";
    const paymentEntity = eventData.payload?.payment?.entity;
    const rpOrderId =
      paymentEntity?.order_id ?? eventData.payload?.order?.entity?.id;
    const rpPaymentId = paymentEntity?.id;

    if (!rpOrderId) {
      return NextResponse.json({ received: true });
    }

    // Duplicate webhook / payment prevention
    if (rpPaymentId) {
      const alreadyPaid = findServerOrderByRazorpayPaymentId(rpPaymentId);
      if (alreadyPaid && alreadyPaid.paymentStatus === "paid" && alreadyPaid.paymentCaptured) {
        return NextResponse.json({ received: true, duplicate: true });
      }
    }

    const order = findServerOrderByRazorpayOrderId(rpOrderId);
    if (!order) {
      return NextResponse.json({ received: true, unmatched: true });
    }

    if (eventName === "payment.captured" || eventName === "order.paid") {
      if (order.paymentStatus !== "paid" || !order.paymentCaptured) {
        const updated = upsertServerOrder({
          ...order,
          razorpayPaymentId: rpPaymentId ?? order.razorpayPaymentId,
          razorpaySignatureVerified: true,
          paymentCaptured: true,
          paymentStatus: "paid",
          status: order.status === "pending" ? "confirmed" : order.status,
          paymentFailureReason: undefined,
          updatedAt: new Date().toISOString(),
        });
        await dispatchOrderWhatsAppNotification({
          order: updated,
          event: "payment_verified",
        });
      }
    } else if (eventName === "payment.failed") {
      if (order.paymentStatus !== "paid") {
        upsertServerOrder({
          ...order,
          paymentStatus: "failed",
          paymentFailureReason:
            paymentEntity?.error_description || "Razorpay webhook reported payment failure.",
          updatedAt: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 400 }
    );
  }
}
