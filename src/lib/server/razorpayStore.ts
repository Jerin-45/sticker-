import fs from "node:fs";
import path from "node:path";
import type { Order } from "@/lib/shared";

function resolveOrdersFile(): string {
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") {
    return "/tmp/.data/orders-records.json";
  }
  return path.join(process.cwd(), ".data", "orders-records.json");
}

export function readServerOrders(): Order[] {
  const filePath = resolveOrdersFile();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as Order[];
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function writeServerOrders(orders: Order[]): void {
  const filePath = resolveOrdersFile();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(orders.slice(0, 500), null, 2), "utf8");
  } catch {
    // read-only fallback
  }
}

export function upsertServerOrder(order: Order): Order {
  const orders = readServerOrders();
  const idx = orders.findIndex(
    (o) =>
      o.id === order.id ||
      (order.razorpayOrderId && o.razorpayOrderId === order.razorpayOrderId)
  );
  if (idx >= 0) {
    orders[idx] = order;
  } else {
    orders.unshift(order);
  }
  writeServerOrders(orders);
  return order;
}

export function findServerOrderById(id: string): Order | null {
  return readServerOrders().find((o) => o.id === id) ?? null;
}

export function findServerOrderByIdempotencyKey(key?: string): Order | null {
  if (!key) return null;
  return readServerOrders().find((o) => o.idempotencyKey === key) ?? null;
}

export function findServerOrderByRazorpayOrderId(rpOrderId?: string): Order | null {
  if (!rpOrderId) return null;
  return readServerOrders().find((o) => o.razorpayOrderId === rpOrderId) ?? null;
}

export function findServerOrderByRazorpayPaymentId(rpPaymentId?: string): Order | null {
  if (!rpPaymentId) return null;
  return readServerOrders().find((o) => o.razorpayPaymentId === rpPaymentId) ?? null;
}
