import { NextRequest, NextResponse } from "next/server";
import { slugify, type Category, type ProductType } from "@/lib/shared";
import {
  readPersistentCategories,
  writePersistentCategories,
} from "@/lib/server/categoriesStore";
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
  return NextResponse.json(
    { categories: await readPersistentCategories() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<Category>;
    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ error: "Category name is required." }, { status: 400 });
    }
    const existing = await readPersistentCategories();
    const nextCategory: Category = {
      id: `cat_${Date.now().toString(36)}`,
      name,
      slug: body.slug ? slugify(body.slug) : slugify(name),
      description: body.description?.trim() || `${name} collection`,
      image: body.image?.trim() || "/images/poster-minimal.svg",
      accentColor: body.accentColor?.trim() || "#FFD600",
      productType: (body.productType as ProductType) || "poster",
      featured: body.featured ?? true,
      displayOrder: existing.length,
    };
    const saved = await writePersistentCategories([...existing, nextCategory]);
    return NextResponse.json({ category: nextCategory, categories: saved });
  } catch {
    return NextResponse.json({ error: "Unable to create category." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { categories?: Category[] };
    if (!Array.isArray(body.categories) || body.categories.length === 0) {
      return NextResponse.json({ error: "Categories array is required." }, { status: 400 });
    }
    const saved = await writePersistentCategories(body.categories);
    return NextResponse.json({ categories: saved });
  } catch {
    return NextResponse.json({ error: "Unable to update categories." }, { status: 500 });
  }
}
