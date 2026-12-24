import { NextRequest, NextResponse } from "next/server";
import { resetPersistentStoreSettings } from "@/lib/server/settingsStore";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!(await verifyAdminSessionToken(token))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Demo data reset is disabled in production." },
      { status: 403 }
    );
  }
  const settings = await resetPersistentStoreSettings();
  return NextResponse.json({ settings });
}
