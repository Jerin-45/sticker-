import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth";
import {
  canTransitionCustomRequestStatus,
  DEMO_CATEGORIES,
  DEMO_SETTINGS,
  generateOrderNumber,
  generatePaymentToken,
  generateRequestNumber,
  slugify,
  toPublicStoreSettings,
  type Category,
  type ContactInquiry,
  type Coupon,
  type CustomerSummary,
  type CustomRequest,
  type Order,
  type Product,
  type Review,
  type StoreSettings,
  type UserProfile,
} from "@/lib/shared";
import { COLLECTIONS, getAdminEmailAllowlist, getFirebaseClient } from "./config";
import type { GenzServices, ProductFilter } from "./contracts";
import { createMockServices } from "./mock";

export function createFirestoreServices(): GenzServices {
  const client = getFirebaseClient();
  if (!client) {
    return createMockServices();
  }

  const { auth, db } = client;

  const mapUser = (
    uid: string,
    email: string | null,
    displayName: string | null
  ): UserProfile => {
    const safeEmail = (email ?? "").toLowerCase();
    return {
      uid,
      email: safeEmail,
      displayName: displayName ?? safeEmail.split("@")[0] ?? "Member",
      role: getAdminEmailAllowlist().includes(safeEmail) ? "admin" : "customer",
      createdAt: new Date().toISOString(),
    };
  };

  const resolveUserProfile = async (
    uid: string,
    email: string | null,
    displayName: string | null
  ): Promise<UserProfile> => {
    const safeEmail = (email ?? "").toLowerCase();
    const base: UserProfile = {
      uid,
      email: safeEmail,
      displayName: displayName ?? safeEmail.split("@")[0] ?? "Member",
      role: "customer",
      createdAt: new Date().toISOString(),
    };
    try {
      const adminSnap = await getDoc(doc(db, COLLECTIONS.admins, uid));
      const rawRole = adminSnap.data()?.role;
      if (
        adminSnap.exists() &&
        typeof rawRole === "string" &&
        rawRole.trim() === "admin" &&
        adminSnap.data()?.active === true
      ) {
        return { ...base, role: "admin" };
      }
    } catch {
      // Server-side /api/admin/auth/session performs authoritative admins/{uid} check
    }
    return base;
  };

  return {
    mode: "firebase",
    products: {
      async listProducts(filter?: ProductFilter) {
        const isPublicRead =
          filter?.publishedOnly !== false && filter?.status !== "all";
        if (isPublicRead && typeof window !== "undefined") {
          const params = new URLSearchParams();
          if (filter?.type && filter.type !== "all") params.set("type", filter.type);
          if (filter?.category && filter.category !== "all") {
            params.set("category", filter.category);
          }
          if (filter?.featuredOnly) params.set("featuredOnly", "true");
          if (filter?.bestsellerOnly) params.set("bestsellerOnly", "true");
          if (filter?.search?.trim()) params.set("search", filter.search.trim());
          if (filter?.sort) params.set("sort", filter.sort);
          const qs = params.toString();
          const res = await fetch(`/api/products/public${qs ? `?${qs}` : ""}`, {
            cache: "no-store",
          });
          if (!res.ok) throw new Error("Unable to load products");
          const data = (await res.json()) as { products?: Product[] };
          return data.products ?? [];
        }

        const snap = await getDocs(collection(db, COLLECTIONS.products));
        let items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, "id">) }));

        if (isPublicRead) {
          items = items.filter((p) => p.published && p.status === "active");
        } else if (filter?.status && filter.status !== "all") {
          items = items.filter((p) => p.status === filter.status);
        }
        if (filter?.type && filter.type !== "all") {
          items = items.filter((p) => p.type === filter.type);
        }
        if (filter?.category && filter.category !== "all") {
          items = items.filter((p) => p.category === filter.category);
        }
        if (filter?.featuredOnly) items = items.filter((p) => p.featured);
        if (filter?.bestsellerOnly) items = items.filter((p) => p.bestseller);
        if (filter?.search?.trim()) {
          const q = filter.search.trim().toLowerCase();
          items = items.filter(
            (p) =>
              p.title.toLowerCase().includes(q) ||
              p.subtitle.toLowerCase().includes(q) ||
              p.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        if (filter?.sort === "price_asc") items.sort((a, b) => a.basePrice - b.basePrice);
        if (filter?.sort === "price_desc") items.sort((a, b) => b.basePrice - a.basePrice);
        if (filter?.sort === "newest") items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        if (filter?.sort === "rating") items.sort((a, b) => b.rating - a.rating);
        return items;
      },
      async getProductBySlug(slug) {
        if (typeof window !== "undefined") {
          const res = await fetch(
            `/api/products/public?slug=${encodeURIComponent(slug)}`,
            { cache: "no-store" }
          );
          if (res.status === 404) return null;
          if (!res.ok) return null;
          const data = (await res.json()) as { product?: Product | null };
          return data.product ?? null;
        }
        const q = query(collection(db, COLLECTIONS.products), where("slug", "==", slug));
        const snap = await getDocs(q);
        if (snap.empty) return null;
        const d = snap.docs[0];
        return { id: d.id, ...(d.data() as Omit<Product, "id">) };
      },
      async getProductById(id) {
        const snap = await getDoc(doc(db, COLLECTIONS.products, id));
        if (!snap.exists()) return null;
        return { id: snap.id, ...(snap.data() as Omit<Product, "id">) };
      },
      async listCategories() {
        const snap = await getDocs(collection(db, COLLECTIONS.categories));
        if (snap.empty) return [...DEMO_CATEGORIES];
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, "id">) }));
      },
      async createProduct(data) {
        const now = new Date().toISOString();
        const payload = {
          ...data,
          slug: data.slug ? slugify(data.slug) : slugify(data.title),
          createdAt: now,
          updatedAt: now,
        };
        const ref = await addDoc(collection(db, COLLECTIONS.products), payload);
        return { id: ref.id, ...payload };
      },
      async updateProduct(id, patch) {
        const updatedAt = new Date().toISOString();
        await updateDoc(doc(db, COLLECTIONS.products, id), { ...patch, updatedAt });
        const snap = await getDoc(doc(db, COLLECTIONS.products, id));
        return { id: snap.id, ...(snap.data() as Omit<Product, "id">) };
      },
      async deleteProduct(id) {
        await deleteDoc(doc(db, COLLECTIONS.products, id));
      },
      async createCategory(data) {
        const ref = await addDoc(collection(db, COLLECTIONS.categories), data);
        return { id: ref.id, ...data };
      },
      async updateVariantStock(productId, variantId, stock) {
        const snap = await getDoc(doc(db, COLLECTIONS.products, productId));
        if (!snap.exists()) throw new Error("Product not found");
        const prod = snap.data() as Omit<Product, "id">;
        const nextVariants = prod.variants.map((v) =>
          v.id === variantId ? { ...v, stock: Math.max(0, stock) } : v
        );
        const totalStock = nextVariants.reduce((sum, v) => sum + v.stock, 0);
        await updateDoc(doc(db, COLLECTIONS.products, productId), {
          variants: nextVariants,
          stockCount: totalStock,
          inStock: totalStock > 0,
          updatedAt: new Date().toISOString(),
        });
        const updated = await getDoc(doc(db, COLLECTIONS.products, productId));
        return { id: updated.id, ...(updated.data() as Omit<Product, "id">) };
      },
    },
    orders: {
      async listOrders(userId) {
        const col = collection(db, COLLECTIONS.orders);
        const q = userId
          ? query(col, where("userId", "==", userId), orderBy("createdAt", "desc"))
          : query(col, orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, "id">) }));
      },
      async getOrderById(id) {
        const snap = await getDoc(doc(db, COLLECTIONS.orders, id));
        if (!snap.exists()) return null;
        return { id: snap.id, ...(snap.data() as Omit<Order, "id">) };
      },
      async createOrder(data) {
        const now = new Date().toISOString();
        const payload = {
          ...data,
          orderNumber: generateOrderNumber(),
          createdAt: now,
          updatedAt: now,
        };
        const ref = await addDoc(collection(db, COLLECTIONS.orders), payload);
        return { id: ref.id, ...payload };
      },
      async updateOrderStatus(id, status, tracking) {
        const patch: Record<string, unknown> = {
          status,
          updatedAt: new Date().toISOString(),
        };
        if (tracking?.trackingNumber !== undefined) patch.trackingNumber = tracking.trackingNumber;
        if (tracking?.courierName !== undefined) patch.courierName = tracking.courierName;
        if (tracking?.trackingUrl !== undefined) patch.trackingUrl = tracking.trackingUrl;
        await updateDoc(doc(db, COLLECTIONS.orders, id), patch);
        const snap = await getDoc(doc(db, COLLECTIONS.orders, id));
        return { id: snap.id, ...(snap.data() as Omit<Order, "id">) };
      },
      async updatePaymentStatus(id, paymentStatus) {
        await updateDoc(doc(db, COLLECTIONS.orders, id), {
          paymentStatus,
          updatedAt: new Date().toISOString(),
        });
        const snap = await getDoc(doc(db, COLLECTIONS.orders, id));
        return { id: snap.id, ...(snap.data() as Omit<Order, "id">) };
      },
    },
    coupons: {
      async listCoupons() {
        const snap = await getDocs(collection(db, COLLECTIONS.coupons));
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, "id">) }));
      },
      async validateCoupon(code, subtotal) {
        if (typeof window !== "undefined") {
          const res = await fetch("/api/coupons/validate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, subtotal }),
          });
          if (!res.ok) return null;
          const data = (await res.json()) as { ok?: boolean; coupon?: Coupon | null };
          return data.coupon ?? null;
        }
        const q = query(
          collection(db, COLLECTIONS.coupons),
          where("code", "==", code.trim().toUpperCase()),
          where("active", "==", true)
        );
        const snap = await getDocs(q);
        if (snap.empty) return null;
        const cpn = { id: snap.docs[0].id, ...(snap.docs[0].data() as Omit<Coupon, "id">) };
        if (subtotal < cpn.minSubtotal) return null;
        return cpn;
      },
      async createCoupon(data) {
        const payload = { ...data, code: data.code.toUpperCase(), usageCount: 0 };
        const ref = await addDoc(collection(db, COLLECTIONS.coupons), payload);
        return { id: ref.id, ...payload };
      },
      async toggleCoupon(id, active) {
        await updateDoc(doc(db, COLLECTIONS.coupons, id), { active });
        const snap = await getDoc(doc(db, COLLECTIONS.coupons, id));
        return { id: snap.id, ...(snap.data() as Omit<Coupon, "id">) };
      },
      async deleteCoupon(id) {
        await deleteDoc(doc(db, COLLECTIONS.coupons, id));
      },
    },
    reviews: {
      async listReviewsByProduct(productId) {
        const q = query(
          collection(db, COLLECTIONS.reviews),
          where("productId", "==", productId)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, "id">) }));
      },
      async createReview(data) {
        const payload = { ...data, createdAt: new Date().toISOString() };
        const ref = await addDoc(collection(db, COLLECTIONS.reviews), payload);
        return { id: ref.id, ...payload };
      },
    },
    customRequests: {
      async listRequests() {
        const q = query(
          collection(db, COLLECTIONS.customRequests),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CustomRequest, "id">),
        }));
      },
      async getRequestById(id) {
        const snap = await getDoc(doc(db, COLLECTIONS.customRequests, id));
        if (!snap.exists()) return null;
        return { id: snap.id, ...(snap.data() as Omit<CustomRequest, "id">) };
      },
      async createRequest(data) {
        const now = new Date().toISOString();
        const payload = {
          ...data,
          requestNumber: generateRequestNumber(),
          createdAt: now,
          updatedAt: now,
        };
        const ref = await addDoc(collection(db, COLLECTIONS.customRequests), payload);
        return { id: ref.id, ...payload };
      },
      async updateRequestStatus(id, status, details) {
        const snap = await getDoc(doc(db, COLLECTIONS.customRequests, id));
        if (!snap.exists()) throw new Error("Custom request not found");
        const current = { id: snap.id, ...(snap.data() as Omit<CustomRequest, "id">) };
        if (!canTransitionCustomRequestStatus(current.status, status)) {
          throw new Error(`Invalid status transition from ${current.status} to ${status}`);
        }
        const detailObj = typeof details === "string" ? { adminNotes: details } : details ?? {};
        const finalPrice = detailObj.finalPrice ?? current.finalPrice ?? current.estimatedPrice;
        const shippingFee = detailObj.shippingFee ?? current.shippingFee ?? 0;
        const patch: Record<string, unknown> = {
          status,
          finalPrice,
          shippingFee,
          totalPayable: finalPrice + shippingFee,
          updatedAt: new Date().toISOString(),
        };
        if (detailObj.adminNotes !== undefined) patch.adminNotes = detailObj.adminNotes;
        if (detailObj.rejectionReason !== undefined) patch.rejectionReason = detailObj.rejectionReason;
        if (detailObj.paymentReference !== undefined) patch.paymentReference = detailObj.paymentReference;
        if ((status === "approved" || status === "awaiting_payment") && !current.paymentToken) {
          patch.paymentToken = detailObj.paymentToken ?? generatePaymentToken();
        }
        await updateDoc(doc(db, COLLECTIONS.customRequests, id), patch);
        const updated = await getDoc(doc(db, COLLECTIONS.customRequests, id));
        return { id: updated.id, ...(updated.data() as Omit<CustomRequest, "id">) };
      },
    },
    customers: {
      async listCustomers() {
        const ordersSnap = await getDocs(collection(db, COLLECTIONS.orders));
        const map = new Map<string, CustomerSummary>();
        for (const d of ordersSnap.docs) {
          const o = d.data() as Order;
          const key = o.customerEmail.toLowerCase();
          const prev = map.get(key);
          if (prev) {
            prev.totalOrders += 1;
            prev.totalSpent += o.total;
            if (o.createdAt > prev.lastOrderAt) prev.lastOrderAt = o.createdAt;
          } else {
            map.set(key, {
              id: key,
              name: o.customerName,
              email: o.customerEmail,
              phone: o.customerPhone,
              city: o.shippingAddress.city,
              totalOrders: 1,
              totalSpent: o.total,
              lastOrderAt: o.createdAt,
              joinedAt: o.createdAt,
            });
          }
        }
        return Array.from(map.values());
      },
      async submitInquiry(data) {
        const payload = { ...data, createdAt: new Date().toISOString() };
        const ref = await addDoc(collection(db, COLLECTIONS.inquiries), payload);
        return { id: ref.id, ...(payload as Omit<ContactInquiry, "id">) };
      },
    },
    settings: {
      async getSettings() {
        const snap = await getDoc(doc(db, COLLECTIONS.settings, "store"));
        if (!snap.exists()) return structuredClone(DEMO_SETTINGS);
        return { ...structuredClone(DEMO_SETTINGS), ...(snap.data() as Partial<StoreSettings>) };
      },
      async getPublicSettings() {
        const snap = await getDoc(doc(db, COLLECTIONS.settings, "public"));
        if (snap.exists()) {
          return {
            ...toPublicStoreSettings(DEMO_SETTINGS),
            ...(snap.data() as Partial<ReturnType<typeof toPublicStoreSettings>>),
          };
        }
        const full = await this.getSettings();
        return toPublicStoreSettings(full);
      },
      async updateSettings(patch) {
        await setDoc(doc(db, COLLECTIONS.settings, "store"), patch, { merge: true });
        const snap = await getDoc(doc(db, COLLECTIONS.settings, "store"));
        const full = {
          ...structuredClone(DEMO_SETTINGS),
          ...(snap.data() as Partial<StoreSettings>),
        };
        await setDoc(doc(db, COLLECTIONS.settings, "public"), toPublicStoreSettings(full), {
          merge: true,
        });
        return full;
      },
      async resetDemoData() {
        throw new Error("Reset demo data is only available in mock mode.");
      },
    },
    auth: {
      async getCurrentUser() {
        const u = auth.currentUser;
        return u ? resolveUserProfile(u.uid, u.email, u.displayName) : null;
      },
      async signIn(email, password) {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        return resolveUserProfile(cred.user.uid, cred.user.email, cred.user.displayName);
      },
      async signUp(email, password, displayName, phone) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName });
        const profile: UserProfile = {
          ...mapUser(cred.user.uid, cred.user.email, displayName),
          phone,
        };
        await setDoc(doc(db, COLLECTIONS.users, cred.user.uid), profile, { merge: true });
        return profile;
      },
      async signOut() {
        await firebaseSignOut(auth);
      },
      onAuthChanged(cb) {
        return onAuthStateChanged(auth, (u) => {
          if (!u) {
            cb(null);
            return;
          }
          resolveUserProfile(u.uid, u.email, u.displayName)
            .then(cb)
            .catch(() => cb(mapUser(u.uid, u.email, u.displayName)));
        });
      },
    },
  };
}
