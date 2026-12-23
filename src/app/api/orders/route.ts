import { NextRequest, NextResponse } from "next/server";
import { validateAndBuildAuthoritativeOrder } from "@/lib/server/orderValidation";
import { upsertServerOrder } from "@/lib/server/razorpayStore";
import { dispatchOrderWhatsAppNotification } from "@/lib/server/whatsapp";

export async function POST(req: NextRequest) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "false"
  ) {
    return NextResponse.json(
      {
        error:
          "Live order submission is disabled in Demo Mode until persistent Firebase backend services are configured.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const validated = validateAndBuildAuthoritativeOrder(body);
    if (!validated.ok) {
      return NextResponse.json(
        { error: validated.error },
        { status: validated.status }
      );
    }

    const order = upsertServerOrder(validated.order);
    const waResult = await dispatchOrderWhatsAppNotification({
      order,
      event: "new_order",
    });
    order.whatsappNotificationStatus = waResult.status;
    upsertServerOrder(order);

    return NextResponse.json(
      {
        ok: true,
        order,
        razorpayAmountPaise: validated.totals.razorpayAmountPaise,
        whatsappNotification: {
          status: waResult.status,
          messageBody: waResult.messageBody,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process order on server." },
      { status: 500 }
    );
  }
}
