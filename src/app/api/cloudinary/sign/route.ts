import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getCloudinaryServerConfig,
  isCloudinarySignedConfigured,
} from "@/lib/server/cloudinary";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      scope?: "admin" | "custom_artwork";
      folder?: string;
    };
    const scope = body.scope === "admin" ? "admin" : "custom_artwork";

    if (scope === "admin") {
      const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
      if (!(await verifyAdminSessionToken(token))) {
        return NextResponse.json(
          { error: "Admin authentication required for media uploads." },
          { status: 401 }
        );
      }
    }

    if (!isCloudinarySignedConfigured()) {
      return NextResponse.json(
        { error: "Cloudinary signed uploads are not configured." },
        { status: 503 }
      );
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryServerConfig();
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = (body.folder || (scope === "admin" ? "genz-posters/admin" : "genz-posters/custom-artwork"))
      .replace(/[^a-zA-Z0-9/_-]/g, "");
    const type = scope === "custom_artwork" ? "authenticated" : "upload";

    // Cloudinary signature: sorted params joined by & + apiSecret, SHA-1 hex
    const toSign = `folder=${folder}&timestamp=${timestamp}&type=${type}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(toSign).digest("hex");

    return NextResponse.json({
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      type,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign Cloudinary upload request." },
      { status: 500 }
    );
  }
}
