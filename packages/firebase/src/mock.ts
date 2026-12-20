import {
  DEMO_CATEGORIES,
  DEMO_COUPONS,
  DEMO_CUSTOMERS,
  DEMO_CUSTOM_REQUESTS,
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  DEMO_REVIEWS,
  DEMO_SETTINGS,
  generateId,
  generateOrderNumber,
  generateRequestNumber,
  slugify,
  type Category,
  type ContactInquiry,
  type Coupon,
  type CustomerSummary,
  type CustomRequest,
  type Order,
  type OrderStatus,
  type Product,
  type Review,
  type StoreSettings,
  type UserProfile,
} from "@genz/shared";
import { getAdminEmailAllowlist } from "./config";
import type { GenzServices, ProductFilter } from "./contracts";

const STORAGE_KEY = "genz_posters_mock_db_v2";
const AUTH_STORAGE_KEY = "genz_posters_mock_auth_v1";

interface MockDatabase {
  products: Product[];
  categories: Category[];
  orders: Order[];
  coupons: Coupon[];
  reviews: Review[];
  customRequests: CustomRequest[];
  customers: CustomerSummary[];
  inquiries: ContactInquiry[];
  settings: StoreSettings;
}

function createInitialDb(): MockDatabase {
  return {
    products: structuredClone(DEMO_PRODUCTS),
    categories: structuredClone(DEMO_CATEGORIES),
    orders: structuredClone(DEMO_ORDERS),
    coupons: structuredClone(DEMO_COUPONS),
    reviews: structuredClone(DEMO_REVIEWS),
    customRequests: structuredClone(DEMO_CUSTOM_REQUESTS),
    customers: structuredClone(DEMO_CUSTOMERS),
    inquiries: [],
    settings: structuredClone(DEMO_SETTINGS),
  };
}

let memoryDb: MockDatabase | null = null;
const authListeners = new Set<(user: UserProfile | null) => void>();

function loadDb(): MockDatabase {
  if (typeof window === "undefined") {
    if (!memoryDb) memoryDb = createInitialDb();
    return memoryDb;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDatabase;
      if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
        memoryDb = parsed;
        return parsed;
      }
    }
  } catch {
    // fallback to seed data
  }
  memoryDb = createInitialDb();
  persistDb(memoryDb);
  return memoryDb;
}

function persistDb(db: MockDatabase): void {
  memoryDb = db;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota errors for oversized demo uploads
    }
  }
}

function readAuthUser(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function writeAuthUser(user: UserProfile | null): void {
  if (typeof window !== "undefined") {
    try {
      if (user) {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }
  authListeners.forEach((cb) => cb(user));
}

function applyProductFilter(list: Product[], filter?: ProductFilter): Product[] {
  let result = [...list];

  if (filter?.publishedOnly !== false && filter?.status !== "all") {
    result = result.filter((p) => p.published && p.status === "active");
  } else if (filter?.status && filter.status !== "all") {
    result = result.filter((p) => p.status === filter.status);
  }

  if (filter?.type && filter.type !== "all") {
    result = result.filter((p) => p.type === filter.type);
  }

  if (filter?.category && filter.category !== "all") {
    result = result.filter((p) => p.category === filter.category);
  }

  if (filter?.featuredOnly) {
    result = result.filter((p) => p.featured);
  }

  if (filter?.trendingOnly || filter?.bestsellerOnly) {
    result = result.filter((p) => p.trending || p.bestseller);
  }

  if (typeof filter?.minPrice === "number") {
    result = result.filter((p) => p.offerPrice >= filter.minPrice!);
  }

  if (typeof filter?.maxPrice === "number") {
    result = result.filter((p) => p.offerPrice <= filter.maxPrice!);
  }

  if (filter?.search?.trim()) {
    const q = filter.search.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  switch (filter?.sort) {
    case "price_asc":
      result.sort((a, b) => a.offerPrice - b.offerPrice);
      break;
    case "price_desc":
      result.sort((a, b) => b.offerPrice - a.offerPrice);
      break;
    case "newest":
      result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case "rating":
      result.sort((a, b) => b.rating - a.rating);
      break;
    case "trending":
      result.sort((a, b) => Number(b.trending) - Number(a.trending) || b.reviewCount - a.reviewCount);
      break;
    default:
      result.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.trending) - Number(a.trending));
  }

  return result;
}

export function createMockServices(): GenzServices {
  return {
    mode: "mock",
    products: {
      async listProducts(filter) {
        return applyProductFilter(loadDb().products, filter);
      },
      async getProductBySlug(slug) {
        return loadDb().products.find((p) => p.slug === slug) ?? null;
      },
      async getProductById(id) {
        return loadDb().products.find((p) => p.id === id) ?? null;
      },
      async listCategories() {
        return [...loadDb().categories];
      },
      async createProduct(data) {
        const db = loadDb();
        const now = new Date().toISOString();
        const created: Product = {
          ...data,
          id: generateId("prod"),
          slug: data.slug ? slugify(data.slug) : slugify(data.title),
          createdAt: now,
          updatedAt: now,
        };
        db.products.unshift(created);
        persistDb(db);
        return created;
      },
      async updateProduct(id, patch) {
        const db = loadDb();
        const idx = db.products.findIndex((p) => p.id === id);
        if (idx === -1) throw new Error("Product not found");
        const updated: Product = {
          ...db.products[idx],
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        db.products[idx] = updated;
        persistDb(db);
        return updated;
      },
      async deleteProduct(id) {
        const db = loadDb();
        db.products = db.products.filter((p) => p.id !== id);
        persistDb(db);
      },
    },
    orders: {
      async listOrders(userId) {
        const orders = [...loadDb().orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        if (userId) return orders.filter((o) => o.userId === userId);
        return orders;
      },
      async getOrderById(id) {
        return loadDb().orders.find((o) => o.id === id || o.orderNumber === id) ?? null;
      },
      async createOrder(data) {
        const db = loadDb();
        const now = new Date().toISOString();
        const order: Order = {
          ...data,
          id: generateId("ord"),
          orderNumber: generateOrderNumber(),
          createdAt: now,
          updatedAt: now,
        };
        db.orders.unshift(order);

        // Update customer summary
        const existing = db.customers.find(
          (c) => c.email.toLowerCase() === order.customerEmail.toLowerCase()
        );
        if (existing) {
          existing.totalOrders += 1;
          existing.totalSpent += order.total;
          existing.lastOrderAt = now;
        } else {
          db.customers.unshift({
            id: generateId("cust"),
            name: order.customerName,
            email: order.customerEmail,
            phone: order.customerPhone,
            city: order.shippingAddress.city,
            totalOrders: 1,
            totalSpent: order.total,
            lastOrderAt: now,
            joinedAt: now,
          });
        }

        // Increment coupon usage
        if (order.couponCode) {
          const cpn = db.coupons.find(
            (c) => c.code.toUpperCase() === order.couponCode?.toUpperCase()
          );
          if (cpn) cpn.usageCount += 1;
        }

        persistDb(db);
        return order;
      },
      async updateOrderStatus(id, status: OrderStatus, tracking) {
        const db = loadDb();
        const idx = db.orders.findIndex((o) => o.id === id);
        if (idx === -1) throw new Error("Order not found");
        const updated: Order = {
          ...db.orders[idx],
          status,
          trackingNumber: tracking?.trackingNumber ?? db.orders[idx].trackingNumber,
          courierName: tracking?.courierName ?? db.orders[idx].courierName,
          paymentStatus:
            status === "delivered" ? "paid" : db.orders[idx].paymentStatus,
          updatedAt: new Date().toISOString(),
        };
        db.orders[idx] = updated;
        persistDb(db);
        return updated;
      },
    },
    coupons: {
      async listCoupons() {
        return [...loadDb().coupons];
      },
      async validateCoupon(code, subtotal) {
        const normalized = code.trim().toUpperCase();
        const cpn = loadDb().coupons.find(
          (c) => c.code.toUpperCase() === normalized && c.active
        );
        if (!cpn) return null;
        if (subtotal < cpn.minSubtotal) return null;
        if (cpn.expiresAt && new Date(cpn.expiresAt).getTime() < Date.now()) return null;
        if (cpn.usageLimit && cpn.usageCount >= cpn.usageLimit) return null;
        return cpn;
      },
      async createCoupon(data) {
        const db = loadDb();
        const coupon: Coupon = {
          ...data,
          id: generateId("cpn"),
          code: data.code.toUpperCase(),
          usageCount: 0,
        };
        db.coupons.unshift(coupon);
        persistDb(db);
        return coupon;
      },
      async toggleCoupon(id, active) {
        const db = loadDb();
        const idx = db.coupons.findIndex((c) => c.id === id);
        if (idx === -1) throw new Error("Coupon not found");
        db.coupons[idx] = { ...db.coupons[idx], active };
        persistDb(db);
        return db.coupons[idx];
      },
      async deleteCoupon(id) {
        const db = loadDb();
        db.coupons = db.coupons.filter((c) => c.id !== id);
        persistDb(db);
      },
    },
    reviews: {
      async listReviewsByProduct(productId) {
        return loadDb()
          .reviews.filter((r) => r.productId === productId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      async createReview(data) {
        const db = loadDb();
        const review: Review = {
          ...data,
          id: generateId("rev"),
          createdAt: new Date().toISOString(),
        };
        db.reviews.unshift(review);
        persistDb(db);
        return review;
      },
    },
    customRequests: {
      async listRequests() {
        return [...loadDb().customRequests].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
      },
      async createRequest(data) {
        const db = loadDb();
        const now = new Date().toISOString();
        const req: CustomRequest = {
          ...data,
          id: generateId("creq"),
          requestNumber: generateRequestNumber(),
          createdAt: now,
          updatedAt: now,
        };
        db.customRequests.unshift(req);
        persistDb(db);
        return req;
      },
      async updateRequestStatus(id, status, adminNotes) {
        const db = loadDb();
        const idx = db.customRequests.findIndex((r) => r.id === id);
        if (idx === -1) throw new Error("Custom request not found");
        const updated: CustomRequest = {
          ...db.customRequests[idx],
          status,
          adminNotes: adminNotes ?? db.customRequests[idx].adminNotes,
          updatedAt: new Date().toISOString(),
        };
        db.customRequests[idx] = updated;
        persistDb(db);
        return updated;
      },
    },
    customers: {
      async listCustomers() {
        return [...loadDb().customers].sort((a, b) =>
          b.lastOrderAt.localeCompare(a.lastOrderAt)
        );
      },
      async submitInquiry(data) {
        const db = loadDb();
        const inquiry: ContactInquiry = {
          ...data,
          id: generateId("inq"),
          createdAt: new Date().toISOString(),
        };
        db.inquiries.unshift(inquiry);
        persistDb(db);
        return inquiry;
      },
    },
    settings: {
      async getSettings() {
        return { ...loadDb().settings };
      },
      async updateSettings(patch) {
        const db = loadDb();
        db.settings = { ...db.settings, ...patch };
        persistDb(db);
        return { ...db.settings };
      },
      async resetDemoData() {
        const fresh = createInitialDb();
        persistDb(fresh);
      },
    },
    auth: {
      async getCurrentUser() {
        return readAuthUser();
      },
      async signIn(email, _password) {
        const lower = email.trim().toLowerCase();
        const isAdmin = getAdminEmailAllowlist().includes(lower);
        const user: UserProfile = {
          uid: isAdmin ? "demo_admin_01" : `demo_user_${slugify(lower)}`,
          email: lower,
          displayName: isAdmin
            ? "GENZ Admin"
            : lower.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          role: isAdmin ? "admin" : "customer",
          createdAt: new Date().toISOString(),
        };
        writeAuthUser(user);
        return user;
      },
      async signUp(email, _password, displayName, phone) {
        const lower = email.trim().toLowerCase();
        const isAdmin = getAdminEmailAllowlist().includes(lower);
        const user: UserProfile = {
          uid: `demo_user_${Date.now().toString(36)}`,
          email: lower,
          displayName: displayName.trim(),
          phone,
          role: isAdmin ? "admin" : "customer",
          createdAt: new Date().toISOString(),
        };
        writeAuthUser(user);
        return user;
      },
      async signOut() {
        writeAuthUser(null);
      },
      onAuthChanged(cb) {
        authListeners.add(cb);
        return () => {
          authListeners.delete(cb);
        };
      },
    },
  };
}
