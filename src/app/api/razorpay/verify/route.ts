import { NextRequest, NextResponse } from "next/server";
import { verifyRazorpayPaymentSignature } from "@/lib/server/razorpay";
import {
  findServerOrderById,
  findServerOrderByRazorpayOrderId,
  findServerOrderByRazorpayPaymentId,
  upsertServerOrder,
} from "@/lib/server/razorpayStore";
import { dispatchOrderWhatsAppNotification } from "@/lib/server/whatsapp";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

    const rpOrderId = (body.razorpay_order_id ?? "").trim();
    const rpPaymentId = (body.razorpay_payment_id ?? "").trim();
    const rpSignature = (body.razorpay_signature ?? "").trim();

    if (!rpOrderId || !rpPaymentId || !rpSignature) {
      return NextResponse.json(
        { error: "Missing Razorpay payment verification parameters." },
        { status: 400 }
      );
    }

    // 1. Duplicate payment prevention
    const existingByPayment = findServerOrderByRazorpayPaymentId(rpPaymentId);
    if (existingByPayment && existingByPayment.paymentStatus === "paid") {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        order: existingByPayment,
      });
    }

    // 2. Locate authoritative server order
    const order =
      findServerOrderByRazorpayOrderId(rpOrderId) ??
      (body.orderId ? findServerOrderById(body.orderId) : null);

    if (!order) {
      return NextResponse.json(
        { error: "Matching server order not found." },
        { status: 404 }
      );
    }

    if (order.paymentStatus === "paid" && order.razorpaySignatureVerified) {
      return NextResponse.json({ ok: true, duplicate: true, order });
    }

    // 3. Server-side HMAC-SHA256 signature verification
    const signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: rpOrderId,
      razorpayPaymentId: rpPaymentId,
      razorpaySignature: rpSignature,
    });

    if (!signatureValid) {
      const failed = upsertServerOrder({
        ...order,
        paymentStatus: "failed",
        razorpaySignatureVerified: false,
        paymentFailureReason: "Invalid Razorpay payment signature.",
        updatedAt: new Date().toISOString(),
      });
      return NextResponse.json(
        { error: "Payment signature verification failed.", order: failed },
        { status: 400 }
      );
    }

    const updated = upsertServerOrder({
      ...order,
      razorpayOrderId: rpOrderId,
      razorpayPaymentId: rpPaymentId,
      razorpaySignatureVerified: true,
      paymentCaptured: true,
      paymentStatus: "paid",
      status: "confirmed",
      paymentFailureReason: undefined,
      updatedAt: new Date().toISOString(),
    });

    const waResult = await dispatchOrderWhatsAppNotification({
      order: updated,
      event: "payment_verified",
    });
    updated.whatsappNotificationStatus = waResult.status;
    upsertServerOrder(updated);

    return NextResponse.json({
      ok: true,
      order: updated,
      whatsappNotification: {
        status: waResult.status,
        messageBody: waResult.messageBody,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to verify Razorpay payment." },
      { status: 500 }
    );
  }
}
