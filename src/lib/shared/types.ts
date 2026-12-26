export type ProductType = "poster" | "sticker" | "wall_pack" | "accessory";

export type ProductStatus = "active" | "draft" | "archived";

export type PosterSize = "A5" | "A4" | "A3" | "A2" | "13x19";
export type PosterPrintSize = "A5" | "A4" | "A3" | "A2";
export type PosterOrientation = "portrait" | "landscape";
export type StickerSize = "2in" | "3in" | "4in" | "5in";
export type StickerShape = "square" | "circle" | "rectangle" | "die-cut" | "rounded-square" | "retro-pill";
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
  productionCost?: number;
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
  displayOrder?: number;
  featured: boolean;
}

export interface CropCoordinates {
  x: number;
  y: number;
  width: number;
  height: number;
  zoom: number;
  rotation: number;
  aspectRatio: number;
}

export interface CustomSheetOption {
  id: string;
  label: string;
  surcharge: number;
  enabled: boolean;
}

export interface CustomGsmOption {
  id: string;
  label: string;
  gsm: number;
  surcharge: number;
  enabled: boolean;
}

export interface CustomDesignSpec {
  kind: "poster" | "sticker";
  imageUrl: string;
  originalImageUrl?: string;
  fileName: string;
  originalWidthPx?: number;
  originalHeightPx?: number;
  orientation?: PosterOrientation;
  cropCoordinates?: CropCoordinates;
  effectiveDpi?: number;
  qualityTier?: "excellent" | "review_flagged" | "below_minimum";
  customDimensionsIn?: { widthIn: number; heightIn: number };
  bleedMm?: number;
  safeMarginMm?: number;
  caption?: string;
  textColor?: string;
  backgroundColor?: string;
  size: string;
  finish: string;
  sheetType?: string;
  gsm?: string;
  fitMode?: "fit-with-border" | "secondary-crop";
  border?: PosterBorder;
  shape?: StickerShape;
  quantityPack?: number;
  notes?: string;
  cloudinaryPublicId?: string;
  cloudinaryAssetUrl?: string;
  uploadProvider?: "cloudinary" | "local_demo";
  isPackItem?: boolean;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId: string;
  slug: string;
  title: string;
  type: ProductType;
  variantLabel: string;
  selectedSize?: string;
  selectedFinish?: string;
  unitPrice: number;
  compareAtPrice?: number;
  quantity: number;
  pieceCount?: number;
  image: string;
  customDesign?: CustomDesignSpec;
  addOnGlueDots?: boolean;
  packId?: string;
  packOfferId?: string;
}

export interface Address {
  fullName: string;
  email?: string;
  phone: string;
  whatsappNumber: string;
  line1: string;
  area: string;
  line2?: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  country: string;
}

export type PaymentMethod = "razorpay" | "prepaid_upi" | "card" | "cod";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "printing"
  | "packed"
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
  packId?: string;
  packOfferId?: string;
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
  paymentStatus: "paid" | "pending" | "failed" | "refunded";
  status: OrderStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignatureVerified?: boolean;
  paymentCaptured?: boolean;
  paymentFailureReason?: string;
  idempotencyKey?: string;
  trackingNumber?: string;
  courierName?: string;
  trackingUrl?: string;
  whatsappConsent?: boolean;
  whatsappNotificationStatus?: "sent" | "pending_manual" | "failed" | "disabled";
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type WhatsAppOrderEvent =
  | "new_order"
  | "payment_verified"
  | "order_confirmed"
  | "printing_started"
  | "order_packed"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled";

export interface WhatsAppNotificationLog {
  id: string;
  orderId?: string;
  orderNumber?: string;
  requestId?: string;
  requestNumber?: string;
  event: string;
  recipientPhone: string;
  templateName?: string;
  messageBody: string;
  channel: "whatsapp_cloud_api" | "wa_me_manual";
  status: "sent" | "failed" | "manual_ready";
  error?: string;
  dedupeKey: string;
  createdAt: string;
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

export type CustomRequestStatus =
  | "pending_review"
  | "approved"
  | "awaiting_payment"
  | "payment_verification"
  | "payment_confirmed"
  | "printing"
  | "packed"
  | "shipped"
  | "delivered"
  | "completed"
  | "rejected"
  | "revision_required"
  | "cancelled"
  | "new"
  | "in_review"
  | "revision_requested"
  | "printed";

export interface CustomRequestPosterItem {
  id: string;
  spec: CustomDesignSpec;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CustomRequest {
  id: string;
  requestNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  whatsappNumber?: string;
  kind: "poster" | "sticker";
  spec: CustomDesignSpec;
  items?: CustomRequestPosterItem[];
  quantity: number;
  estimatedPrice: number;
  finalPrice?: number;
  shippingFee?: number;
  totalPayable?: number;
  paymentToken?: string;
  paymentReference?: string;
  rejectionReason?: string;
  status: CustomRequestStatus;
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

export interface SocialPlatformSetting {
  url: string;
  enabled: boolean;
}

export interface OtherSocialLink {
  id: string;
  label: string;
  url: string;
  enabled: boolean;
}

export interface CustomPosterSizeConfig {
  id: "A5" | "A4" | "A3" | "A2" | "13x19";
  label: string;
  widthMm: number;
  heightMm: number;
  price: number;
  note: string;
  enabled: boolean;
}

export interface CustomStickerSizeConfig {
  id: "2x2" | "3x3" | "4x4" | "custom";
  label: string;
  widthIn: number;
  heightIn: number;
  baseUnitPrice: number;
  note: string;
  enabled: boolean;
}

export interface CustomFrameOptionConfig {
  id: string;
  label: string;
  surcharge: number;
  enabled: boolean;
}

export interface NotificationChannelPreference {
  customer: boolean;
  seller: boolean;
}

export type NotificationEventKey =
  | "newOrder"
  | "newCustomRequest"
  | "customRequestApproved"
  | "customRequestRejected"
  | "paymentSubmitted"
  | "paymentConfirmed"
  | "orderShipped"
  | "orderDelivered";

export interface StoreSettingsGeneral {
  storeName: string;
  tagline: string;
  ownerName: string;
  businessAddress: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  gstin?: string;
  logoUrl?: string;
  faviconUrl?: string;
}

export interface StoreSettingsContact {
  primaryPhone: string;
  alternativePhone?: string;
  whatsappNumber: string;
  supportEmail: string;
  orderNotificationEmail: string;
  sellerWhatsAppNumber: string;
  operatingHours: string;
  googleMapsUrl?: string;
}

export interface StoreSettingsSocial {
  instagram: SocialPlatformSetting;
  facebook: SocialPlatformSetting;
  youtube: SocialPlatformSetting;
  otherLinks: OtherSocialLink[];
}

export interface StoreSettingsShipping {
  standardShippingFee: number;
  freeShippingEnabled: boolean;
  freeShippingThreshold: number;
  minPosterOrderQty?: number;
  minOrderValue?: number;
  codEnabled: boolean;
  codFee: number;
  estimatedDeliveryMinDays: number;
  estimatedDeliveryMaxDays: number;
  orderProcessingTime: string;
  deliveryLocations: string;
  shippingInstructions: string;
}

export interface StoreSettingsPayment {
  upiEnabled: boolean;
  upiId: string;
  accountHolderName: string;
  gpayQrUrl?: string;
  paymentInstructions: string;
  requirePaymentScreenshot: boolean;
  manualVerificationRequired: boolean;
  isDemoPayment: boolean;
}

export interface GalleryWallTile {
  id: string;
  src: string;
  alt: string;
}

export interface StorefrontReviewItem {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
}

export interface StoreSettingsStorefront {
  announcementEnabled: boolean;
  announcementText: string;
  promotionalMessage: string;
  promoCouponCode: string;
  heroBannerImageUrl: string;
  heroHeading: string;
  heroDescription: string;
  featuredCollectionTitle: string;
  featuredCollectionCategory: string;
  instagramSectionEnabled: boolean;
  whatsappButtonEnabled: boolean;
  footerCopyrightText: string;
  maintenanceMode: boolean;
  bundleOfferEnabled: boolean;
  bundleOfferMinQty: number;
  bundleOfferDiscountPercent: number;
  galleryWallImages?: GalleryWallTile[];
  featuredReviews?: StorefrontReviewItem[];
}

export interface StoreSettingsCustomPrinting {
  posterSizes: CustomPosterSizeConfig[];
  stickerSizes: CustomStickerSizeConfig[];
  allowPortrait: boolean;
  allowLandscape: boolean;
  paperMaterials: string[];
  enableMatteFinish: boolean;
  enableGlossyFinish: boolean;
  matteSurcharge: number;
  glossySurcharge: number;
  sheetTypes?: CustomSheetOption[];
  gsmOptions?: CustomGsmOption[];
  frameOptions: CustomFrameOptionConfig[];
  minOrderQuantityPoster: number;
  minOrderQuantitySticker: number;
  maxUploadSizeMb: number;
  maxBatchImages?: number;
  recommendedPrintDpi: number;
  minAcceptedPrintDpi: number;
  requireCustomApproval: boolean;
}

export interface StoreSettingsNotificationTemplates {
  orderConfirmation: string;
  paymentConfirmation: string;
  shippingNotification: string;
  deliveryConfirmation: string;
}

export interface StoreSettingsNotifications {
  enabled: boolean;
  businessWhatsAppNumber: string;
  whatsappCloudApiConfigured: boolean;
  templates: StoreSettingsNotificationTemplates;
  events: Record<NotificationEventKey, NotificationChannelPreference>;
}

export interface StoreSettingsPolicies {
  isDraftPlaceholder: boolean;
  privacyPolicy: string;
  termsAndConditions: string;
  shippingPolicy: string;
  refundAndCancellationPolicy: string;
  customProductReturnPolicy: string;
}

export interface StoreSettingsSecurity {
  adminName: string;
  adminEmail: string;
  roleLabel: string;
  sessionTimeoutMinutes: number;
  lastPasswordChangedAt: string;
  staffAccountsEnabled: boolean;
}

export interface StoreSettings {
  // Convenience top-level fields for backwards compatibility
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

  // Structured modules
  general: StoreSettingsGeneral;
  contact: StoreSettingsContact;
  social: StoreSettingsSocial;
  shipping: StoreSettingsShipping;
  payment: StoreSettingsPayment;
  storefront: StoreSettingsStorefront;
  customPrinting: StoreSettingsCustomPrinting;
  notifications: StoreSettingsNotifications;
  policies: StoreSettingsPolicies;
  security: StoreSettingsSecurity;
  updatedAt?: string;
}

export interface PublicStoreSettings {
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

  general: Omit<StoreSettingsGeneral, "ownerName">;
  contact: Omit<StoreSettingsContact, "orderNotificationEmail" | "sellerWhatsAppNumber">;
  social: StoreSettingsSocial;
  shipping: StoreSettingsShipping;
  payment: Omit<StoreSettingsPayment, "manualVerificationRequired">;
  storefront: StoreSettingsStorefront;
  customPrinting: StoreSettingsCustomPrinting;
  policies: StoreSettingsPolicies;
  updatedAt?: string;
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
  razorpayAmountPaise: number;
  freeShippingRemaining: number;
  freeShippingThreshold: number;
  postersNeeded: number;
  minOrderValueRemaining: number;
  canCheckout: boolean;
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
