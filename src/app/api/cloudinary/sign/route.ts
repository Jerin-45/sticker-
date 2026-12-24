import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getCloudinaryServerConfig,
  isCloudinarySignedConfigured,
} from "@/lib/server/cloudinary";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ADMIN_UPLOAD_PRESET = "genz_posters_products";
const ADMIN_DEFAULT_FOLDER = "genz-posters/products";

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
    const defaultFolder =
      scope === "admin" ? ADMIN_DEFAULT_FOLDER : "genz-posters/custom-artwork";
    const folder = (body.folder || defaultFolder).replace(/[^a-zA-Z0-9/_-]/g, "");

    const signParams: Record<string, string | number> =
      scope === "admin"
        ? {
            folder,
            timestamp,
            upload_preset: ADMIN_UPLOAD_PRESET,
          }
        : {
            folder,
            timestamp,
            type: "authenticated",
          };

    // Cloudinary requires parameters sorted alphabetically, joined with &, followed by apiSecret
    const toSign =
      Object.keys(signParams)
        .sort()
        .map((k) => `${k}=${signParams[k]}`)
        .join("&") + apiSecret;

    const signature = crypto.createHash("sha1").update(toSign).digest("hex");

    return NextResponse.json({
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      upload_preset: scope === "admin" ? ADMIN_UPLOAD_PRESET : undefined,
      type: scope === "custom_artwork" ? "authenticated" : undefined,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign Cloudinary upload request." },
      { status: 500 }
    );
  }
}
