import { NextRequest, NextResponse } from "next/server";
import { storeSettingsSchema } from "@/lib/shared";
import {
  readPersistentStoreSettings,
  writePersistentStoreSettings,
} from "@/lib/server/settingsStore";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  return Boolean(await verifyAdminSessionToken(token));
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const settings = await readPersistentStoreSettings();
  return NextResponse.json(
    { settings },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = storeSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid settings payload.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }
    const saved = await writePersistentStoreSettings(parsed.data);
    return NextResponse.json({ settings: saved });
  } catch {
    return NextResponse.json(
      { error: "Unable to save settings." },
      { status: 500 }
    );
  }
}
