import { NextRequest, NextResponse } from "next/server";
import {
  readPublicProductBySlugPersistent,
  readPublicProductsPersistent,
} from "@/lib/server/productsStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");

  if (slug) {
    const product = await readPublicProductBySlugPersistent(slug);
    if (!product) {
      return NextResponse.json(
        { product: null },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { product },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  let products = await readPublicProductsPersistent();

  const type = searchParams.get("type");
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const sort = searchParams.get("sort");
  const featuredOnly = searchParams.get("featuredOnly") === "true";
  const bestsellerOnly = searchParams.get("bestsellerOnly") === "true";

  if (type && type !== "all") {
    products = products.filter((p) => p.type === type);
  }
  if (category && category !== "all") {
    products = products.filter((p) => p.category === category);
  }
  if (featuredOnly) {
    products = products.filter((p) => p.featured);
  }
  if (bestsellerOnly) {
    products = products.filter((p) => p.bestseller);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    products = products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  if (sort === "price_asc") {
    products.sort((a, b) => a.basePrice - b.basePrice);
  } else if (sort === "price_desc") {
    products.sort((a, b) => b.basePrice - a.basePrice);
  } else if (sort === "newest") {
    products.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } else if (sort === "rating") {
    products.sort((a, b) => b.rating - a.rating);
  }

  return NextResponse.json(
    { products },
    { headers: { "Cache-Control": "no-store" } }
  );
}
