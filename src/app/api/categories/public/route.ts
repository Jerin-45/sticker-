import { NextResponse } from "next/server";
import { readSharedCategories } from "@/lib/server/categoriesStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const categories = readSharedCategories();
  return NextResponse.json(
    { categories },
    { headers: { "Cache-Control": "no-store" } }
  );
}
