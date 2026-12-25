import { NextRequest, NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/firebase/config";
import {
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  type CustomRequest,
  type Order,
  type Product,
} from "@/lib/shared";
import { listPersistentCustomRequests } from "@/lib/server/customRequestsStore";
import { getAdminFirestore } from "@/lib/server/firebaseAdmin";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!(await verifyAdminSessionToken(token))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = getAdminFirestore();
  if (!db) {
    // Local demo fallback when Firebase Admin SDK is not configured in dev
    const requests = await listPersistentCustomRequests();
    return NextResponse.json(
      {
        products: { ok: true, data: DEMO_PRODUCTS as Product[], error: null },
        orders: { ok: true, data: DEMO_ORDERS as Order[], error: null },
        requests: { ok: true, data: requests, error: null },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const [prodRes, orderRes, reqRes] = await Promise.allSettled([
    db.collection(COLLECTIONS.products).get(),
    db.collection(COLLECTIONS.orders).orderBy("createdAt", "desc").get(),
    listPersistentCustomRequests(),
  ]);

  const products =
    prodRes.status === "fulfilled"
      ? {
          ok: true,
          data: prodRes.value.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Product, "id">),
          })),
          error: null,
        }
      : {
          ok: false,
          data: null,
          error:
            prodRes.reason instanceof Error
              ? prodRes.reason.message
              : "Failed to load products collection.",
        };

  const orders =
    orderRes.status === "fulfilled"
      ? {
          ok: true,
          data: orderRes.value.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Order, "id">),
          })),
          error: null,
        }
      : {
          ok: false,
          data: null,
          error:
            orderRes.reason instanceof Error
              ? orderRes.reason.message
              : "Failed to load orders collection.",
        };

  const requests =
    reqRes.status === "fulfilled"
      ? { ok: true, data: reqRes.value as CustomRequest[], error: null }
      : {
          ok: false,
          data: null,
          error:
            reqRes.reason instanceof Error
              ? reqRes.reason.message
              : "Failed to load custom_requests collection.",
        };

  return NextResponse.json(
    { products, orders, requests },
    { headers: { "Cache-Control": "no-store" } }
  );
}
