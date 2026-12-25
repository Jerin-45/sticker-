import { NextRequest, NextResponse } from "next/server";
import { validateCouponServer } from "@/lib/server/productsStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      code?: string;
      subtotal?: number;
    };
    const code = (body.code ?? "").trim().toUpperCase();
    const subtotal = Number(body.subtotal ?? 0);

    if (!code) {
      return NextResponse.json(
        { ok: false, error: "Enter a coupon code." },
        { status: 400 }
      );
    }

    const coupon = await validateCouponServer(code, Number.isFinite(subtotal) ? subtotal : 0);
    if (!coupon) {
      return NextResponse.json(
        {
          ok: false,
          error:
            code !== "GENZ10"
              ? "Only GENZ10 is supported at checkout."
              : "Minimum order ₹199 required to apply GENZ10.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, coupon });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to validate coupon right now." },
      { status: 500 }
    );
  }
}
