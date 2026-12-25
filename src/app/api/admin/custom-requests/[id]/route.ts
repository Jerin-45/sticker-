import { NextRequest, NextResponse } from "next/server";
import {
  canTransitionCustomRequestStatus,
  generatePaymentToken,
  type CustomRequestStatus,
} from "@/lib/shared";
import {
  getPersistentCustomRequestById,
  savePersistentCustomRequest,
} from "@/lib/server/customRequestsStore";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!(await verifyAdminSessionToken(token))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const existing = await getPersistentCustomRequestById(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Custom request not found." },
        { status: 404 }
      );
    }

    const body = (await req.json()) as {
      status?: CustomRequestStatus;
      finalPrice?: number;
      shippingFee?: number;
      adminNotes?: string;
      rejectionReason?: string;
    };

    const nextStatus = body.status ?? existing.status;
    if (!canTransitionCustomRequestStatus(existing.status, nextStatus)) {
      return NextResponse.json(
        {
          error: `Invalid status transition from "${existing.status}" to "${nextStatus}".`,
        },
        { status: 400 }
      );
    }

    const finalPrice =
      typeof body.finalPrice === "number" && body.finalPrice >= 0
        ? body.finalPrice
        : existing.finalPrice ?? existing.estimatedPrice;
    const shippingFee =
      typeof body.shippingFee === "number" && body.shippingFee >= 0
        ? body.shippingFee
        : existing.shippingFee ?? 0;

    const updated = await savePersistentCustomRequest({
      ...existing,
      status: nextStatus,
      finalPrice,
      shippingFee,
      totalPayable: finalPrice + shippingFee,
      adminNotes:
        body.adminNotes !== undefined ? body.adminNotes : existing.adminNotes,
      rejectionReason:
        body.rejectionReason !== undefined
          ? body.rejectionReason
          : existing.rejectionReason,
      paymentToken:
        nextStatus === "approved" || nextStatus === "awaiting_payment"
          ? existing.paymentToken || generatePaymentToken()
          : existing.paymentToken,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ request: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update custom request." },
      { status: 500 }
    );
  }
}
