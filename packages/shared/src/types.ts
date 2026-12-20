export type ProductType = "poster" | "sticker" | "wall_pack" | "accessory";

export type ProductStatus = "active" | "draft" | "archived";

export type PosterSize = "A5" | "A4" | "A3" | "13x19";
export type StickerSize = "2in" | "3in" | "4in" | "5in";
export type StickerShape = "die-cut" | "circle" | "rounded-square" | "retro-pill";
export type StickerFinish = "matte" | "glossy" | "holographic";
export type PosterFinish = "300gsm-matte" | "soft-touch" | "framed-matte-black";
export type PosterBorder = "full-bleed" | "gallery-white" | "polaroid";

export interface ProductVariant {
  id: string;
  label: string;
  size: string;
  finish?: string;
  price: number;
  compareAtPrice?: number;
  sku: string;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  type: ProductType;
  category: string;
  tags: string[];
  images: string[];
  availableSizes: string[];
  variants: ProductVariant[];
  sellingPrice: number;
  offerPrice: number;
  basePrice: number;
  compareAtPrice?: number;
  inStock: boolean;
  stockCount: number;
  rating: number;
  reviewCount: number;
  featured: boolean;
  trending: boolean;
  bestseller: boolean;
  isNewDrop: boolean;
  published: boolean;
  status: ProductStatus;
  materialSpec: string;
  finish: string;
  dimensionsNote: string;
  pieceCount?: number;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  accentColor: string;
  productType?: ProductType;
  featured: boolean;
}

export interface CustomDesignSpec {
  kind: "poster" | "sticker";
  imageUrl: string;
  fileName: string;
  caption?: string;
  textColor?: string;
  backgroundColor?: string;
  size: string;
  finish: string;
  border?: PosterBorder;
  shape?: StickerShape;
  quantityPack?: number;
  notes?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId: string;
  slug: string;
  title: string;
  type: ProductType;
  variantLabel: string;
  unitPrice: number;
  compareAtPrice?: number;
  quantity: number;
  image: string;
  customDesign?: CustomDesignSpec;
  addOnGlueDots?: boolean;
}

export interface Address {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
}

export type PaymentMethod = "prepaid_upi" | "card" | "cod";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "printing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  productId: string;
  variantId: string;
  title: string;
  type: ProductType;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  image: string;
  customDesign?: CustomDesignSpec;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Address;
  items: OrderItem[];
  subtotal: number;
  bundleDiscount: number;
  couponDiscount: number;
  couponCode?: string;
  shippingFee: number;
  codFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "paid" | "pending" | "refunded";
  status: OrderStatus;
  trackingNumber?: string;
  courierName?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  value: number;
  minSubtotal: number;
  maxDiscount?: number;
  active: boolean;
  usageCount: number;
  usageLimit?: number;
  expiresAt?: string;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CustomRequest {
  id: string;
  requestNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  kind: "poster" | "sticker";
  spec: CustomDesignSpec;
  quantity: number;
  estimatedPrice: number;
  status: "new" | "in_review" | "approved" | "revision_requested" | "printed";
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: "customer" | "admin";
  avatarUrl?: string;
  savedAddresses?: Address[];
  wishlist?: string[];
  createdAt: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string;
  joinedAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  instagramUrl: string;
  supportEmail: string;
  supportPhone: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  codFee: number;
  announcementText: string;
  bundleOfferEnabled: boolean;
  bundleOfferMinQty: number;
  bundleOfferDiscountPercent: number;
}

export interface CartTotals {
  subtotal: number;
  itemCount: number;
  posterCount: number;
  stickerCount: number;
  bundleDiscount: number;
  bundleLabel: string | null;
  couponDiscount: number;
  couponCode: string | null;
  shippingFee: number;
  codFee: number;
  total: number;
  freeShippingRemaining: number;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: "general" | "custom_bulk" | "college_fest" | "order_help";
  message: string;
  createdAt: string;
}
