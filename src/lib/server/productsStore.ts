import { COLLECTIONS, shouldUseMockData } from "@/lib/firebase/config";
import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/server/firebaseAdmin";
import {
  DEMO_COUPONS,
  DEMO_PRODUCTS,
  type Coupon,
  type Product,
} from "@/lib/shared";

export async function readPublicProductsPersistent(): Promise<Product[]> {
  if (shouldUseMockData() || !isFirebaseAdminConfigured()) {
    return DEMO_PRODUCTS.filter((p) => p.published && p.status === "active");
  }
  const db = getAdminFirestore();
  if (!db) {
    return [];
  }
  try {
    const snap = await db.collection(COLLECTIONS.products).get();
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Product, "id">),
    }));
    return items.filter((p) => p.published && p.status === "active");
  } catch (err) {
    console.error("[productsStore] Failed to read public products from Firestore:", err);
    return [];
  }
}

export async function readPublicProductBySlugPersistent(
  slug: string
): Promise<Product | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;

  if (shouldUseMockData() || !isFirebaseAdminConfigured()) {
    const found = DEMO_PRODUCTS.find(
      (p) => p.slug === cleanSlug && p.published && p.status === "active"
    );
    return found ?? null;
  }

  const db = getAdminFirestore();
  if (!db) return null;
  try {
    const snap = await db
      .collection(COLLECTIONS.products)
      .where("slug", "==", cleanSlug)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const d = snap.docs[0];
    const product = { id: d.id, ...(d.data() as Omit<Product, "id">) };
    if (!product.published || product.status !== "active") {
      return null;
    }
    return product;
  } catch (err) {
    console.error("[productsStore] Failed to read product by slug:", err);
    return null;
  }
}

export async function readProductByIdServer(id: string): Promise<Product | null> {
  const cleanId = id.trim();
  if (!cleanId) return null;

  if (shouldUseMockData() || !isFirebaseAdminConfigured()) {
    return DEMO_PRODUCTS.find((p) => p.id === cleanId) ?? null;
  }

  const db = getAdminFirestore();
  if (!db) return null;
  try {
    const docSnap = await db.collection(COLLECTIONS.products).doc(cleanId).get();
    if (!docSnap.exists) {
      return null;
    }
    return { id: docSnap.id, ...(docSnap.data() as Omit<Product, "id">) };
  } catch (err) {
    console.error("[productsStore] Failed to read product by ID:", err);
    return null;
  }
}

export async function validateCouponServer(
  code: string,
  subtotal: number
): Promise<Coupon | null> {
  const cleaned = code.trim().toUpperCase();
  if (cleaned !== "GENZ10") return null;

  if (shouldUseMockData() || !isFirebaseAdminConfigured()) {
    const found = DEMO_COUPONS.find(
      (c) => c.code.toUpperCase() === "GENZ10" && c.active
    );
    if (!found || subtotal < found.minSubtotal) return null;
    return {
      ...found,
      discountType: "percent",
      value: 10,
    };
  }

  const db = getAdminFirestore();
  if (!db) return null;
  try {
    const snap = await db
      .collection(COLLECTIONS.coupons)
      .where("code", "==", "GENZ10")
      .limit(1)
      .get();

    if (!snap.empty) {
      const cpn = {
        id: snap.docs[0].id,
        ...(snap.docs[0].data() as Omit<Coupon, "id">),
      };
      if (!cpn.active) return null;
      if (cpn.expiresAt && new Date(cpn.expiresAt).getTime() < Date.now()) {
        return null;
      }
      if (
        typeof cpn.usageLimit === "number" &&
        cpn.usageLimit > 0 &&
        cpn.usageCount >= cpn.usageLimit
      ) {
        return null;
      }
      const minSub = Math.max(199, cpn.minSubtotal || 199);
      if (subtotal < minSub) return null;
      return {
        ...cpn,
        discountType: "percent",
        value: 10,
        minSubtotal: minSub,
      };
    }

    const genz10 = DEMO_COUPONS.find((c) => c.code === "GENZ10") ?? null;
    if (genz10 && genz10.active && subtotal >= genz10.minSubtotal) {
      return genz10;
    }
    return null;
  } catch (err) {
    console.error("[productsStore] Failed to validate coupon:", err);
    return null;
  }
}
