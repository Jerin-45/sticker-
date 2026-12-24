import { NextResponse } from "next/server";
import { readPublicStoreSettingsPersistent } from "@/lib/server/settingsStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await readPublicStoreSettingsPersistent();
  return NextResponse.json(
    { settings },
    { headers: { "Cache-Control": "no-store" } }
  );
}
