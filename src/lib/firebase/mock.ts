import {
  canTransitionCustomRequestStatus,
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
  generatePaymentToken,
  generateRequestNumber,
  slugify,
  syncTopLevelStoreSettings,
  toPublicStoreSettings,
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
} from "@/lib/shared";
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
        if (typeof window !== "undefined") {
          try {
            const res = await fetch("/api/categories/public", { cache: "no-store" });
            if (res.ok) {
              const data = (await res.json()) as { categories?: Category[] };
              if (Array.isArray(data.categories) && data.categories.length > 0) {
                const db = loadDb();
                db.categories = data.categories;
                persistDb(db);
                return data.categories;
              }
            }
          } catch {
            // fallback to local demo store
          }
        }
        return [...loadDb().categories].sort(
          (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
        );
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
      async createCategory(data) {
        if (typeof window !== "undefined") {
          try {
            const res = await fetch("/api/admin/categories", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
            });
            if (res.ok) {
              const json = (await res.json()) as {
                category: Category;
                categories?: Category[];
              };
              const db = loadDb();
              if (Array.isArray(json.categories)) {
                db.categories = json.categories;
              } else {
                db.categories.push(json.category);
              }
              persistDb(db);
              return json.category;
            }
          } catch {
            // fallback to local demo store
          }
        }
        const db = loadDb();
        const cat: Category = {
          ...data,
          id: generateId("cat"),
          displayOrder: data.displayOrder ?? db.categories.length,
        };
        db.categories.push(cat);
        persistDb(db);
        return cat;
      },
      async updateVariantStock(productId, variantId, stock) {
        const db = loadDb();
        const idx = db.products.findIndex((p) => p.id === productId);
        if (idx === -1) throw new Error("Product not found");
        const prod = db.products[idx];
        const nextVariants = prod.variants.map((v) =>
          v.id === variantId ? { ...v, stock: Math.max(0, stock) } : v
        );
        const totalStock = nextVariants.reduce((sum, v) => sum + v.stock, 0);
        db.products[idx] = {
          ...prod,
          variants: nextVariants,
          stockCount: totalStock,
          inStock: totalStock > 0,
          updatedAt: new Date().toISOString(),
        };
        persistDb(db);
        return db.products[idx];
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
        const custKey = (order.customerEmail || order.customerPhone).toLowerCase();
        const existing = db.customers.find(
          (c) =>
            (order.customerEmail && c.email.toLowerCase() === order.customerEmail.toLowerCase()) ||
            c.phone === order.customerPhone
        );
        if (existing) {
          existing.totalOrders += 1;
          existing.totalSpent += order.total;
          existing.lastOrderAt = now;
        } else {
          db.customers.unshift({
            id: generateId("cust"),
            name: order.customerName,
            email: order.customerEmail || `${custKey}@guest.genzposters.in`,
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
        const current = db.orders[idx];
        const updated: Order = {
          ...current,
          status,
          trackingNumber: tracking?.trackingNumber ?? current.trackingNumber,
          courierName: tracking?.courierName ?? current.courierName,
          trackingUrl: tracking?.trackingUrl ?? current.trackingUrl,
          paymentStatus:
            status === "delivered" && current.paymentMethod === "cod"
              ? "paid"
              : current.paymentStatus,
          updatedAt: new Date().toISOString(),
        };
        db.orders[idx] = updated;
        persistDb(db);
        return updated;
      },
      async updatePaymentStatus(id, paymentStatus) {
        const db = loadDb();
        const idx = db.orders.findIndex((o) => o.id === id);
        if (idx === -1) throw new Error("Order not found");
        db.orders[idx] = {
          ...db.orders[idx],
          paymentStatus,
          updatedAt: new Date().toISOString(),
        };
        persistDb(db);
        return db.orders[idx];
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
      async getRequestById(id) {
        return (
          loadDb().customRequests.find(
            (r) => r.id === id || r.requestNumber === id
          ) ?? null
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
      async updateRequestStatus(id, status, details) {
        const db = loadDb();
        const idx = db.customRequests.findIndex((r) => r.id === id);
        if (idx === -1) throw new Error("Custom request not found");
        const current = db.customRequests[idx];
        if (!canTransitionCustomRequestStatus(current.status, status)) {
          throw new Error(`Invalid status transition from ${current.status} to ${status}`);
        }
        const patch =
          typeof details === "string" ? { adminNotes: details } : details ?? {};
        const finalPrice = patch.finalPrice ?? current.finalPrice ?? current.estimatedPrice;
        const shippingFee = patch.shippingFee ?? current.shippingFee ?? 0;
        const needsToken =
          (status === "approved" || status === "awaiting_payment") &&
          !current.paymentToken &&
          !patch.paymentToken;

        const updated: CustomRequest = {
          ...current,
          status,
          adminNotes: patch.adminNotes ?? current.adminNotes,
          finalPrice,
          shippingFee,
          totalPayable: finalPrice + shippingFee,
          rejectionReason: patch.rejectionReason ?? current.rejectionReason,
          paymentToken:
            patch.paymentToken ?? (needsToken ? generatePaymentToken() : current.paymentToken),
          paymentReference: patch.paymentReference ?? current.paymentReference,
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
        if (typeof window !== "undefined") {
          try {
            const res = await fetch("/api/admin/settings", { cache: "no-store" });
            if (res.ok) {
              const data = (await res.json()) as { settings?: StoreSettings };
              if (data.settings) {
                const db = loadDb();
                db.settings = syncTopLevelStoreSettings({
                  ...structuredClone(DEMO_SETTINGS),
                  ...data.settings,
                });
                persistDb(db);
                return db.settings;
              }
            }
          } catch {
            // fallback to local mock DB if API route is unavailable
          }
        }
        return syncTopLevelStoreSettings({
          ...structuredClone(DEMO_SETTINGS),
          ...loadDb().settings,
        });
      },
      async getPublicSettings() {
        if (typeof window !== "undefined") {
          try {
            const res = await fetch("/api/settings/public", { cache: "no-store" });
            if (res.ok) {
              const data = (await res.json()) as { settings?: ReturnType<typeof toPublicStoreSettings> };
              if (data.settings) return data.settings;
            }
          } catch {
            // fallback
          }
        }
        return toPublicStoreSettings(loadDb().settings);
      },
      async updateSettings(patch) {
        const db = loadDb();
        const merged = syncTopLevelStoreSettings({
          ...structuredClone(DEMO_SETTINGS),
          ...db.settings,
          ...patch,
          updatedAt: new Date().toISOString(),
        });
        if (typeof window !== "undefined") {
          const res = await fetch("/api/admin/settings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(merged),
          });
          if (!res.ok) {
            const err = (await res.json().catch(() => ({}))) as { error?: string };
            throw new Error(err.error || "Failed to save settings");
          }
          const data = (await res.json()) as { settings: StoreSettings };
          db.settings = data.settings;
          persistDb(db);
          return data.settings;
        }
        db.settings = merged;
        persistDb(db);
        return merged;
      },
      async resetDemoData() {
        if (typeof window !== "undefined") {
          try {
            await fetch("/api/admin/settings/reset", { method: "POST" });
          } catch {
            // ignore if endpoint unavailable on storefront
          }
        }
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
