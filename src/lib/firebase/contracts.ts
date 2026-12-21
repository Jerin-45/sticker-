import type {
  Category,
  ContactInquiry,
  Coupon,
  CustomerSummary,
  CustomRequest,
  Order,
  OrderStatus,
  Product,
  ProductType,
  PublicStoreSettings,
  Review,
  StoreSettings,
  UserProfile,
} from "@/lib/shared";

export interface ProductFilter {
  type?: ProductType | "all";
  category?: string;
  search?: string;
  featuredOnly?: boolean;
  trendingOnly?: boolean;
  bestsellerOnly?: boolean;
  publishedOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  status?: Product["status"] | "all";
  sort?: "featured" | "trending" | "price_asc" | "price_desc" | "newest" | "rating";
}

export interface ProductService {
  listProducts(filter?: ProductFilter): Promise<Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;
  getProductById(id: string): Promise<Product | null>;
  listCategories(): Promise<Category[]>;
  createProduct(data: Omit<Product, "id" | "createdAt" | "updatedAt">): Promise<Product>;
  updateProduct(id: string, patch: Partial<Product>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  createCategory(data: Omit<Category, "id">): Promise<Category>;
  updateVariantStock(productId: string, variantId: string, stock: number): Promise<Product>;
}

export interface OrderService {
  listOrders(userId?: string): Promise<Order[]>;
  getOrderById(id: string): Promise<Order | null>;
  createOrder(
    data: Omit<Order, "id" | "orderNumber" | "createdAt" | "updatedAt">
  ): Promise<Order>;
  updateOrderStatus(
    id: string,
    status: OrderStatus,
    tracking?: { trackingNumber?: string; courierName?: string; trackingUrl?: string }
  ): Promise<Order>;
  updatePaymentStatus(id: string, paymentStatus: Order["paymentStatus"]): Promise<Order>;
}

export interface CouponService {
  listCoupons(): Promise<Coupon[]>;
  validateCoupon(code: string, subtotal: number): Promise<Coupon | null>;
  createCoupon(data: Omit<Coupon, "id" | "usageCount">): Promise<Coupon>;
  toggleCoupon(id: string, active: boolean): Promise<Coupon>;
  deleteCoupon(id: string): Promise<void>;
}

export interface ReviewService {
  listReviewsByProduct(productId: string): Promise<Review[]>;
  createReview(data: Omit<Review, "id" | "createdAt">): Promise<Review>;
}

export interface CustomRequestUpdatePayload {
  adminNotes?: string;
  finalPrice?: number;
  shippingFee?: number;
  rejectionReason?: string;
  paymentToken?: string;
  paymentReference?: string;
}

export interface CustomRequestService {
  listRequests(): Promise<CustomRequest[]>;
  getRequestById(id: string): Promise<CustomRequest | null>;
  createRequest(
    data: Omit<CustomRequest, "id" | "requestNumber" | "createdAt" | "updatedAt">
  ): Promise<CustomRequest>;
  updateRequestStatus(
    id: string,
    status: CustomRequest["status"],
    details?: string | CustomRequestUpdatePayload
  ): Promise<CustomRequest>;
}

export interface CustomerService {
  listCustomers(): Promise<CustomerSummary[]>;
  submitInquiry(data: Omit<ContactInquiry, "id" | "createdAt">): Promise<ContactInquiry>;
}

export interface SettingsService {
  getSettings(): Promise<StoreSettings>;
  getPublicSettings(): Promise<PublicStoreSettings>;
  updateSettings(patch: Partial<StoreSettings>): Promise<StoreSettings>;
  resetDemoData(): Promise<void>;
}

export interface AuthService {
  getCurrentUser(): Promise<UserProfile | null>;
  signIn(email: string, password: string): Promise<UserProfile>;
  signUp(email: string, password: string, displayName: string, phone?: string): Promise<UserProfile>;
  signOut(): Promise<void>;
  onAuthChanged(cb: (user: UserProfile | null) => void): () => void;
}

export interface GenzServices {
  mode: "mock" | "firebase";
  products: ProductService;
  orders: OrderService;
  coupons: CouponService;
  reviews: ReviewService;
  customRequests: CustomRequestService;
  customers: CustomerService;
  settings: SettingsService;
  auth: AuthService;
}
