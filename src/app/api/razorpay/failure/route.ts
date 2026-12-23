import { NextRequest, NextResponse } from "next/server";
import {
  findServerOrderById,
  findServerOrderByRazorpayOrderId,
  upsertServerOrder,
} from "@/lib/server/razorpayStore";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      razorpayOrderId?: string;
      reason?: string;
    };

    const order =
      (body.razorpayOrderId
        ? findServerOrderByRazorpayOrderId(body.razorpayOrderId)
        : null) ?? (body.orderId ? findServerOrderById(body.orderId) : null);

    if (!order) {
      return NextResponse.json({ ok: true });
    }

    if (order.paymentStatus === "paid") {
      return NextResponse.json({ ok: true, order });
    }

    const updated = upsertServerOrder({
      ...order,
      paymentStatus: "failed",
      paymentFailureReason:
        body.reason || "Payment was cancelled or failed in Razorpay Checkout.",
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, order: updated });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
