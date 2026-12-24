import { NextResponse } from "next/server";
import { readPersistentCategories } from "@/lib/server/categoriesStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const categories = await readPersistentCategories();
  return NextResponse.json(
    { categories },
    { headers: { "Cache-Control": "no-store" } }
  );
}
