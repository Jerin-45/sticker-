import { NextRequest, NextResponse } from "next/server";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { isCloudinarySignedConfigured } from "@/lib/server/cloudinary";
import { isFirebaseAdminConfigured } from "@/lib/server/firebaseAdmin";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!(await verifyAdminSessionToken(token))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const firebaseClientConfigured = isFirebaseConfigured();
  const firebaseAdminConfigured = isFirebaseAdminConfigured();
  const cloudinarySignedConfigured = isCloudinarySignedConfigured();
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );
  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );

  return NextResponse.json(
    {
      firebaseClientConfigured,
      firebaseAdminConfigured,
      cloudinarySignedConfigured,
      whatsappConfigured,
      razorpayConfigured,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
