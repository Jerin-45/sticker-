import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";
import {
  dispatchOrderWhatsAppNotification,
  isWhatsAppCloudApiConfigured,
  readNotificationLogs,
} from "@/lib/server/whatsapp";
import type { Order, WhatsAppOrderEvent } from "@/lib/shared";

export const dynamic = "force-dynamic";

async function requireAdmin(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  return Boolean(await verifyAdminSessionToken(token));
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  return NextResponse.json(
    {
      cloudApiConfigured: isWhatsAppCloudApiConfigured(),
      logs: readNotificationLogs(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      order?: Order;
      event?: WhatsAppOrderEvent;
      forceResend?: boolean;
    };
    if (!body.order || !body.event) {
      return NextResponse.json(
        { error: "Order payload and notification event are required." },
        { status: 400 }
      );
    }
    const result = await dispatchOrderWhatsAppNotification({
      order: body.order,
      event: body.event,
      forceResend: body.forceResend,
    });
    return NextResponse.json({
      cloudApiConfigured: isWhatsAppCloudApiConfigured(),
      ...result,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process WhatsApp notification." },
      { status: 500 }
    );
  }
}
