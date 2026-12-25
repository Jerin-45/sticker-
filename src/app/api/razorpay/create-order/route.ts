import { NextRequest, NextResponse } from "next/server";
import { validateAndBuildAuthoritativeOrder } from "@/lib/server/orderValidation";
import { createRazorpayClient, getRazorpayServerConfig } from "@/lib/server/razorpay";
import {
  findServerOrderByIdempotencyKey,
  upsertServerOrder,
} from "@/lib/server/razorpayStore";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "false"
  ) {
    return NextResponse.json(
      {
        error:
          "Live Razorpay orders are disabled in Demo Mode until persistent Firebase Firestore storage is connected.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as { idempotencyKey?: string };

    // Prevent duplicate order creation for the same checkout attempt
    const existing = findServerOrderByIdempotencyKey(body.idempotencyKey);
    if (existing && existing.razorpayOrderId) {
      if (existing.paymentStatus === "paid") {
        return NextResponse.json(
          { error: "This order has already been paid.", order: existing },
          { status: 409 }
        );
      }
      const cfg = getRazorpayServerConfig();
      return NextResponse.json({
        ok: true,
        order: existing,
        razorpayOrderId: existing.razorpayOrderId,
        amountPaise: Math.round(existing.total * 100),
        currency: "INR",
        keyId: cfg.publicKeyId || cfg.keyId,
        isTestMode: cfg.isTestMode,
      });
    }

    const validated = await validateAndBuildAuthoritativeOrder(body);
    if (!validated.ok) {
      return NextResponse.json(
        { error: validated.error },
        { status: validated.status }
      );
    }

    const cfg = getRazorpayServerConfig();
    if (!cfg.isConfigured) {
      return NextResponse.json(
        {
          error:
            "Razorpay test credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured on the server.",
        },
        { status: 503 }
      );
    }

    const razorpay = createRazorpayClient();
    const rpOrder = await razorpay.orders.create({
      amount: validated.totals.razorpayAmountPaise,
      currency: "INR",
      receipt: validated.order.orderNumber,
      notes: {
        internalOrderId: validated.order.id,
        orderNumber: validated.order.orderNumber,
        customerPhone: validated.order.customerPhone,
      },
    });

    const savedOrder = upsertServerOrder({
      ...validated.order,
      razorpayOrderId: rpOrder.id,
      paymentMethod: "razorpay",
      paymentStatus: "pending",
      razorpaySignatureVerified: false,
      paymentCaptured: false,
    });

    return NextResponse.json(
      {
        ok: true,
        order: savedOrder,
        razorpayOrderId: rpOrder.id,
        amountPaise: validated.totals.razorpayAmountPaise,
        currency: "INR",
        keyId: cfg.publicKeyId || cfg.keyId,
        isTestMode: cfg.isTestMode,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to initialize Razorpay order.",
      },
      { status: 500 }
    );
  }
}
