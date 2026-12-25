import { NextRequest, NextResponse } from "next/server";
import { listPersistentCustomRequests } from "@/lib/server/customRequestsStore";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!(await verifyAdminSessionToken(token))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const requests = await listPersistentCustomRequests();
  return NextResponse.json(
    { requests },
    { headers: { "Cache-Control": "no-store" } }
  );
}
