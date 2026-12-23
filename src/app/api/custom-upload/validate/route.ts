import { NextRequest, NextResponse } from "next/server";
import { readSharedStoreSettingsServer } from "@/lib/server/settingsStore";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      fileName?: string;
      mimeType?: string;
      sizeBytes?: number;
    };

    const settings = readSharedStoreSettingsServer();
    const maxMb = Math.min(10, settings.customPrinting.maxUploadSizeMb || 10);
    const maxBytes = maxMb * 1024 * 1024;

    const fileName = (body.fileName ?? "").trim().toLowerCase();
    const mimeType = (body.mimeType ?? "").trim().toLowerCase();
    const sizeBytes = Number(body.sizeBytes ?? 0);

    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => fileName.endsWith(ext));
    if (!ALLOWED_MIME_TYPES.includes(mimeType) || !hasValidExt) {
      return NextResponse.json(
        {
          valid: false,
          error: "Unsupported file format. Please upload a JPG, PNG, or WebP image.",
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
      return NextResponse.json(
        { valid: false, error: "Invalid file size." },
        { status: 400 }
      );
    }

    if (sizeBytes > maxBytes) {
      return NextResponse.json(
        {
          valid: false,
          error: `File exceeds the maximum ${maxMb} MB upload limit.`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      maxUploadSizeMb: maxMb,
      acceptedTypes: ALLOWED_MIME_TYPES,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Unable to validate uploaded file." },
      { status: 400 }
    );
  }
}
