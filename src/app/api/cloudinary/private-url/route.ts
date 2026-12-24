import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!(await verifyAdminSessionToken(token))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET || "";
  if (!cloudName || !apiSecret) {
    return NextResponse.json(
      { error: "Cloudinary credentials are not configured." },
      { status: 503 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { publicId?: string };
  const publicId = (body.publicId ?? "").trim();
  if (!publicId) {
    return NextResponse.json({ error: "publicId is required." }, { status: 400 });
  }

  const toSign = `${publicId}${apiSecret}`;
  const sig = crypto
    .createHash("sha1")
    .update(toSign)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .slice(0, 8);

  const signedUrl = `https://res.cloudinary.com/${cloudName}/image/authenticated/s--${sig}--/${publicId}`;
  return NextResponse.json({ signedUrl });
}
