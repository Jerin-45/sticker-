import { NextResponse } from "next/server";
import { readPublicStoreSettingsServer } from "@/lib/settingsStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = readPublicStoreSettingsServer();
  return NextResponse.json(
    { settings },
    { headers: { "Cache-Control": "no-store" } }
  );
}
