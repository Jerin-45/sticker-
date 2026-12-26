import { getPackOfferById } from "./packOffers.ts";
import type {
  CartItem,
  CartTotals,
  Coupon,
  CustomRequestStatus,
  OrderStatus,
  PaymentMethod,
  PublicStoreSettings,
  StoreSettings,
} from "./types";

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(safe);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function generateId(prefix = "id"): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateOrderNumber(): string {
  const yr = new Date().getFullYear().toString().slice(-2);
  const num = Math.floor(10000 + Math.random() * 89999);
  return `GZ${yr}-${num}`;
}

export function generateRequestNumber(): string {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `CST-${num}`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

export function computeDiscountPercent(price: number, compareAtPrice?: number): number {
  if (!compareAtPrice || compareAtPrice <= price) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

export const MIN_POSTER_ORDER_QTY = 5;
export const MIN_ORDER_VALUE_INR = 199;
export const FREE_SHIPPING_THRESHOLD = 299;
export const STANDARD_SHIPPING_FEE = 59;
export const COD_FEE = 49;

export const POSTER_PRINT_DIMENSIONS_MM = {
  A5: { id: "A5", label: "A5", widthMm: 148, heightMm: 210, basePrice: 129, note: "148 × 210 mm · Desk & collage" },
  A4: { id: "A4", label: "A4", widthMm: 210, heightMm: 297, basePrice: 179, note: "210 × 297 mm · Standard wall" },
  A3: { id: "A3", label: "A3", widthMm: 297, heightMm: 420, basePrice: 299, note: "297 × 420 mm · Statement print" },
  "13x19": { id: "13x19", label: "13×19", widthMm: 330, heightMm: 483, basePrice: 399, note: "330 × 483 mm · XL Collector" },
  A2: { id: "A2", label: "A2", widthMm: 420, heightMm: 594, basePrice: 499, note: "420 × 594 mm · Large gallery" },
} as const;

export const DEFAULT_MAX_UPLOAD_MB = 10;
export const TARGET_PRINT_DPI = 300;
export const DEFAULT_MIN_PRINT_DPI = 150;

export function getPrintDimensionsMm(
  size: keyof typeof POSTER_PRINT_DIMENSIONS_MM,
  orientation: "portrait" | "landscape"
): { widthMm: number; heightMm: number } {
  const spec = POSTER_PRINT_DIMENSIONS_MM[size];
  return orientation === "portrait"
    ? { widthMm: spec.widthMm, heightMm: spec.heightMm }
    : { widthMm: spec.heightMm, heightMm: spec.widthMm };
}

export function calculateEffectivePrintDpi(
  croppedWidthPx: number,
  croppedHeightPx: number,
  size: keyof typeof POSTER_PRINT_DIMENSIONS_MM,
  orientation: "portrait" | "landscape"
): { dpiX: number; dpiY: number; effectiveDpi: number } {
  const { widthMm, heightMm } = getPrintDimensionsMm(size, orientation);
  const widthInches = widthMm / 25.4;
  const heightInches = heightMm / 25.4;
  const dpiX = croppedWidthPx / widthInches;
  const dpiY = croppedHeightPx / heightInches;
  return {
    dpiX: Math.round(dpiX),
    dpiY: Math.round(dpiY),
    effectiveDpi: Math.max(0, Math.round(Math.min(dpiX, dpiY))),
  };
}

export function evaluatePrintQuality(
  effectiveDpi: number,
  minDpiThreshold = DEFAULT_MIN_PRINT_DPI
): {
  tier: "excellent" | "review_flagged" | "below_minimum";
  label: string;
  canSubmit: boolean;
  message: string;
} {
  if (effectiveDpi >= TARGET_PRINT_DPI) {
    return {
      tier: "excellent",
      label: "Excellent (300+ DPI)",
      canSubmit: true,
      message: "Crisp gallery print quality. Meets our 300 DPI print standard.",
    };
  }
  if (effectiveDpi >= minDpiThreshold) {
    return {
      tier: "review_flagged",
      label: `Flagged for Review (${effectiveDpi} DPI)`,
      canSubmit: true,
      message:
        "Acceptable resolution, but below 300 DPI. Our print team will inspect it before printing.",
    };
  }
  return {
    tier: "below_minimum",
    label: `Too Low (${effectiveDpi} DPI)`,
    canSubmit: false,
    message: `Below minimum ${minDpiThreshold} DPI threshold. Please select a smaller poster size or upload a higher-resolution image.`,
  };
}

export function calculateCustomPosterOrderPrice(
  size: keyof typeof POSTER_PRINT_DIMENSIONS_MM,
  finish: "matte" | "glossy",
  quantity: number
): { unitPrice: number; totalPrice: number } {
  const spec = POSTER_PRINT_DIMENSIONS_MM[size];
  const unitPrice = spec.basePrice + (finish === "glossy" ? 20 : 0);
  return {
    unitPrice,
    totalPrice: unitPrice * Math.max(1, quantity),
  };
}

export function calculateConfiguredCustomPosterPrice(
  sizeId: string,
  sheetTypeId: string | undefined,
  gsmId: string | undefined,
  customPrinting: {
    posterSizes: Array<{ id: string; price: number }>;
    sheetTypes?: Array<{ id: string; surcharge: number }>;
    gsmOptions?: Array<{ id: string; surcharge: number }>;
    matteSurcharge?: number;
    glossySurcharge?: number;
  }
): number {
  const sizeSpec = customPrinting.posterSizes.find((s) => s.id === sizeId);
  const base =
    sizeSpec?.price ??
    POSTER_PRINT_DIMENSIONS_MM[sizeId as keyof typeof POSTER_PRINT_DIMENSIONS_MM]?.basePrice ??
    179;
  const sheetSpec = customPrinting.sheetTypes?.find((s) => s.id === sheetTypeId);
  const sheetSurcharge =
    sheetSpec?.surcharge ??
    (sheetTypeId === "glossy" ? customPrinting.glossySurcharge ?? 20 : 0);
  const gsmSpec = customPrinting.gsmOptions?.find((g) => g.id === gsmId);
  const gsmSurcharge = gsmSpec?.surcharge ?? 0;
  return base + sheetSurcharge + gsmSurcharge;
}

export const STICKER_PRINT_SIZES = [
  { id: "2x2", label: "2 × 2 in", widthIn: 2, heightIn: 2, baseUnitPrice: 22, note: "Laptop corner & phone" },
  { id: "3x3", label: "3 × 3 in", widthIn: 3, heightIn: 3, baseUnitPrice: 32, note: "Classic bottle & lid" },
  { id: "4x4", label: "4 × 4 in", widthIn: 4, heightIn: 4, baseUnitPrice: 45, note: "Large helmet & board" },
  { id: "custom", label: "Custom Size", widthIn: 3, heightIn: 3, baseUnitPrice: 49, note: "Subject to admin approval" },
] as const;

export const STICKER_BLEED_CONFIG = {
  defaultBleedMm: 3,
  defaultSafeMarginMm: 3,
} as const;

export function calculateEffectivePrintDpiFromInches(
  croppedWidthPx: number,
  croppedHeightPx: number,
  widthIn: number,
  heightIn: number
): { dpiX: number; dpiY: number; effectiveDpi: number } {
  const safeW = Math.max(0.5, widthIn);
  const safeH = Math.max(0.5, heightIn);
  const dpiX = croppedWidthPx / safeW;
  const dpiY = croppedHeightPx / safeH;
  return {
    dpiX: Math.round(dpiX),
    dpiY: Math.round(dpiY),
    effectiveDpi: Math.max(0, Math.round(Math.min(dpiX, dpiY))),
  };
}

export function calculateCustomStickerOrderPrice(
  sizeId: "2x2" | "3x3" | "4x4" | "custom",
  finish: "matte" | "glossy",
  quantity: number
): { unitPrice: number; totalPrice: number; discountPercent: number } {
  const spec = STICKER_PRINT_SIZES.find((s) => s.id === sizeId) ?? STICKER_PRINT_SIZES[1];
  const discountPercent =
    quantity >= 50 ? 35 : quantity >= 25 ? 25 : quantity >= 10 ? 12 : 0;
  const rawUnit = spec.baseUnitPrice + (finish === "glossy" ? 4 : 0);
  const unitPrice = Math.round(rawUnit * (1 - discountPercent / 100));
  return {
    unitPrice,
    totalPrice: Math.max(49, unitPrice * Math.max(1, quantity)),
    discountPercent,
  };
}

export const CUSTOM_POSTER_PRICING = {
  sizes: [
    { id: "A5", label: 'A5 (5.8 × 8.3")', price: 129, note: "Desk & collage friendly" },
    { id: "A4", label: 'A4 (8.3 × 11.7")', price: 179, note: "Most popular room size" },
    { id: "A3", label: 'A3 (11.7 × 16.5")', price: 299, note: "Statement wall print" },
    { id: "13x19", label: '13 × 19"', price: 449, note: "Gallery centerpiece" },
  ],
  finishes: [
    { id: "300gsm-matte", label: "300 GSM Matte Board", surcharge: 0 },
    { id: "soft-touch", label: "Velvet Soft-Touch", surcharge: 60 },
    { id: "framed-matte-black", label: "Framed (Matte Black)", surcharge: 349 },
  ],
  borders: [
    { id: "full-bleed", label: "Full Bleed" },
    { id: "gallery-white", label: "Gallery White Border" },
    { id: "polaroid", label: "Polaroid Caption Frame" },
  ],
} as const;

export const CUSTOM_STICKER_PRICING = {
  sizes: [
    { id: "2in", label: '2" Mini', unitPrice: 22 },
    { id: "3in", label: '3" Classic', unitPrice: 32 },
    { id: "4in", label: '4" Large', unitPrice: 45 },
    { id: "5in", label: '5" Bumper', unitPrice: 62 },
  ],
  finishes: [
    { id: "matte", label: "Matte Vinyl", multiplier: 1 },
    { id: "glossy", label: "Glossy Weatherproof", multiplier: 1.05 },
    { id: "holographic", label: "Holographic Chrome", multiplier: 1.35 },
  ],
  packs: [
    { qty: 5, discount: 0 },
    { qty: 10, discount: 0.12 },
    { qty: 25, discount: 0.25 },
    { qty: 50, discount: 0.35 },
  ],
  shapes: [
    { id: "die-cut", label: "Die-Cut Contour" },
    { id: "circle", label: "Circle" },
    { id: "rounded-square", label: "Rounded Square" },
    { id: "retro-pill", label: "Retro Pill" },
  ],
} as const;

export function calculateCustomPosterPrice(sizeId: string, finishId: string): number {
  const size =
    CUSTOM_POSTER_PRICING.sizes.find((s) => s.id === sizeId) ??
    CUSTOM_POSTER_PRICING.sizes[1];
  const finish =
    CUSTOM_POSTER_PRICING.finishes.find((f) => f.id === finishId) ??
    CUSTOM_POSTER_PRICING.finishes[0];
  return size.price + finish.surcharge;
}

export function calculateCustomStickerPackPrice(
  sizeId: string,
  finishId: string,
  qty: number
): { total: number; perSticker: number; savingsPercent: number } {
  const size =
    CUSTOM_STICKER_PRICING.sizes.find((s) => s.id === sizeId) ??
    CUSTOM_STICKER_PRICING.sizes[1];
  const finish =
    CUSTOM_STICKER_PRICING.finishes.find((f) => f.id === finishId) ??
    CUSTOM_STICKER_PRICING.finishes[0];
  const pack =
    CUSTOM_STICKER_PRICING.packs.find((p) => p.qty === qty) ??
    CUSTOM_STICKER_PRICING.packs[0];

  const baseUnit = size.unitPrice * finish.multiplier;
  const discountedUnit = Math.round(baseUnit * (1 - pack.discount));
  const total = Math.max(49, discountedUnit * qty);

  return {
    total,
    perSticker: Math.round(total / qty),
    savingsPercent: Math.round(pack.discount * 100),
  };
}

export function calculateCartTotals(
  items: CartItem[],
  options?: {
    coupon?: Coupon | null;
    paymentMethod?: PaymentMethod;
    freeShippingEnabled?: boolean;
    freeShippingThreshold?: number;
    standardShippingFee?: number;
    codFeeAmount?: number;
    minPosterOrderQty?: number;
    minOrderValue?: number;
    bundleOfferEnabled?: boolean;
    bundleOfferMinQty?: number;
    bundleOfferDiscountPercent?: number;
  }
): CartTotals {
  const freeShippingEnabled = options?.freeShippingEnabled ?? true;
  const freeThreshold = options?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;
  const baseShippingFee = options?.standardShippingFee ?? STANDARD_SHIPPING_FEE;
  const baseCodFee = options?.codFeeAmount ?? COD_FEE;
  const minPosterQty = options?.minPosterOrderQty ?? MIN_POSTER_ORDER_QTY;
  const minOrderVal = options?.minOrderValue ?? MIN_ORDER_VALUE_INR;

  let subtotal = 0;
  let itemCount = 0;
  let posterCount = 0;
  let stickerCount = 0;

  for (const item of items) {
    const line = item.unitPrice * item.quantity + (item.addOnGlueDots ? 29 * item.quantity : 0);
    subtotal += line;
    itemCount += item.quantity;
    if (item.type === "poster") {
      posterCount += item.quantity;
    } else if (item.type === "wall_pack") {
      posterCount += item.quantity * (item.pieceCount ?? 6);
    } else if (item.type === "sticker") {
      stickerCount += item.quantity;
    }
  }

  // Pack offer discount: only applied when all items in a packId group equal offer.totalCount
  let bundleDiscount = 0;
  let bundleLabel: string | null = null;
  const packGroups = new Map<string, CartItem[]>();
  for (const item of items) {
    if (item.packId && item.packOfferId) {
      const list = packGroups.get(item.packId) ?? [];
      list.push(item);
      packGroups.set(item.packId, list);
    }
  }
  let completedPacks = 0;
  let lastCompletedLabel: string | null = null;
  for (const groupItems of packGroups.values()) {
    const firstOfferId = groupItems[0]?.packOfferId;
    const offer = getPackOfferById(firstOfferId);
    if (!offer) continue;
    const uniformOfferAndPoster = groupItems.every(
      (i) => i.packOfferId === firstOfferId && i.type === "poster"
    );
    if (!uniformOfferAndPoster) continue;
    const groupQty = groupItems.reduce((sum, i) => sum + i.quantity, 0);
    if (groupQty !== offer.totalCount) continue;

    const groupSubtotal = groupItems.reduce(
      (sum, i) => sum + i.unitPrice * i.quantity,
      0
    );
    const groupDiscount = Math.round(
      (groupSubtotal * offer.freeCount) / offer.totalCount
    );
    if (groupDiscount > 0) {
      bundleDiscount += groupDiscount;
      completedPacks += 1;
      lastCompletedLabel = `Pack Offer (${offer.title} · Pay ${offer.paidCount})`;
    }
  }
  if (completedPacks === 1) {
    bundleLabel = lastCompletedLabel;
  } else if (completedPacks > 1) {
    bundleLabel = `Pack Offers (${completedPacks} Packs)`;
  }

  const afterBundle = Math.max(0, subtotal - bundleDiscount);

  // Coupon discount (GENZ10: 10%)
  let couponDiscount = 0;
  let couponCode: string | null = null;
  const coupon = options?.coupon;
  if (coupon && coupon.active && afterBundle >= coupon.minSubtotal) {
    if (coupon.discountType === "percent") {
      couponDiscount = Math.round((afterBundle * coupon.value) / 100);
      if (coupon.maxDiscount && couponDiscount > coupon.maxDiscount) {
        couponDiscount = coupon.maxDiscount;
      }
    } else {
      couponDiscount = Math.round(coupon.value);
    }
    couponDiscount = Math.min(couponDiscount, afterBundle);
    couponCode = coupon.code;
  }

  const discountedSubtotal = Math.max(0, afterBundle - couponDiscount);
  const qualifiesForFreeShipping = freeShippingEnabled && discountedSubtotal >= freeThreshold;
  const shippingFee =
    items.length === 0 || qualifiesForFreeShipping ? 0 : baseShippingFee;
  const codFee =
    items.length > 0 && options?.paymentMethod === "cod" ? baseCodFee : 0;
  const total = discountedSubtotal + shippingFee + codFee;

  const posterItems = items.filter(
    (i) => i.type === "poster" || i.type === "wall_pack"
  );
  const isPhotosOnlyOnlyCart =
    posterItems.length > 0 &&
    items.every(
      (i) =>
        i.type === "poster" &&
        Boolean(i.packId) &&
        Boolean(i.packOfferId?.startsWith("photos-")) &&
        i.customDesign?.isPackItem === true
    ) &&
    Array.from(packGroups.entries()).every(([, groupItems]) => {
      const offer = getPackOfferById(groupItems[0]?.packOfferId);
      if (!offer) return false;
      const qty = groupItems.reduce((sum, i) => sum + i.quantity, 0);
      return qty === offer.totalCount;
    });

  const effectiveMinPosterQty = isPhotosOnlyOnlyCart ? 1 : minPosterQty;
  const effectiveMinOrderVal = isPhotosOnlyOnlyCart ? 0 : minOrderVal;

  const postersNeeded =
    posterCount > 0 ? Math.max(0, effectiveMinPosterQty - posterCount) : 0;
  const minOrderValueRemaining =
    items.length > 0 ? Math.max(0, effectiveMinOrderVal - subtotal) : minOrderVal;
  const canCheckout =
    items.length > 0 && postersNeeded === 0 && minOrderValueRemaining === 0;

  return {
    subtotal,
    itemCount,
    posterCount,
    stickerCount,
    bundleDiscount,
    bundleLabel,
    couponDiscount,
    couponCode,
    shippingFee,
    codFee,
    total,
    razorpayAmountPaise: Math.round(total * 100),
    freeShippingRemaining: freeShippingEnabled
      ? Math.max(0, freeThreshold - discountedSubtotal)
      : 0,
    freeShippingThreshold: freeThreshold,
    postersNeeded,
    minOrderValueRemaining,
    canCheckout,
  };
}

export function getOrderStatusMeta(status: OrderStatus): {
  label: string;
  colorClass: string;
  step: number;
} {
  const map: Record<OrderStatus, { label: string; colorClass: string; step: number }> = {
    pending: { label: "Pending", colorClass: "bg-[#FFFFFF] text-[#111111] border-[#111111]/25", step: 0 },
    confirmed: { label: "Confirmed", colorClass: "bg-[#FFD600]/30 text-[#111111] border-[#FFD600]", step: 1 },
    printing: { label: "Printing", colorClass: "bg-[#FFD600]/55 text-[#111111] border-[#FFD600]", step: 2 },
    packed: { label: "Packed", colorClass: "bg-[#FFD600]/80 text-[#111111] border-[#FFD600]", step: 3 },
    shipped: { label: "Shipped", colorClass: "bg-[#FFD600] text-[#111111] border-[#111111]", step: 4 },
    delivered: { label: "Delivered", colorClass: "bg-[#111111] text-[#111111] border-[#111111]", step: 5 },
    cancelled: { label: "Cancelled", colorClass: "bg-[#F7F7F7] text-[#555555] border-[#E5E5E5] line-through", step: -1 },
  };
  return map[status];
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const CUSTOM_REQUEST_TRANSITIONS: Record<CustomRequestStatus, CustomRequestStatus[]> = {
  pending_review: ["approved", "rejected", "revision_required", "cancelled"],
  new: ["pending_review", "approved", "rejected", "revision_required", "cancelled"],
  in_review: ["approved", "rejected", "revision_required", "cancelled"],
  revision_required: ["pending_review", "approved", "rejected", "cancelled"],
  revision_requested: ["pending_review", "approved", "rejected", "cancelled"],
  approved: ["awaiting_payment", "printing", "cancelled"],
  awaiting_payment: ["payment_verification", "payment_confirmed", "printing", "cancelled"],
  payment_verification: ["payment_confirmed", "awaiting_payment", "cancelled"],
  payment_confirmed: ["printing", "cancelled"],
  printing: ["packed", "shipped", "completed", "cancelled"],
  printed: ["packed", "shipped", "completed"],
  packed: ["shipped", "completed", "cancelled"],
  shipped: ["delivered", "completed"],
  delivered: ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
};

export function canTransitionCustomRequestStatus(
  from: CustomRequestStatus,
  to: CustomRequestStatus
): boolean {
  if (from === to) return true;
  return (CUSTOM_REQUEST_TRANSITIONS[from] ?? []).includes(to);
}

export function getCustomRequestStatusMeta(status: CustomRequestStatus): {
  label: string;
  colorClass: string;
} {
  const map: Record<CustomRequestStatus, { label: string; colorClass: string }> = {
    pending_review: { label: "Pending", colorClass: "bg-[#FFFFFF] text-[#111111] border-[#111111]/25" },
    new: { label: "Pending", colorClass: "bg-[#FFFFFF] text-[#111111] border-[#111111]/25" },
    in_review: { label: "In Review", colorClass: "bg-[#FFD600]/25 text-[#111111] border-[#FFD600]" },
    approved: { label: "Approved", colorClass: "bg-[#FFD600] text-[#111111] border-[#FFD600]" },
    awaiting_payment: { label: "Awaiting Payment", colorClass: "bg-[#FFD600]/40 text-[#111111] border-[#FFD600]" },
    payment_verification: { label: "Payment Verification", colorClass: "bg-[#FFD600]/65 text-[#111111] border-[#111111]/30" },
    payment_confirmed: { label: "Payment Confirmed", colorClass: "bg-[#111111] text-[#FFFFFF] border-[#111111]" },
    printing: { label: "Printing", colorClass: "bg-[#FFD600]/55 text-[#111111] border-[#FFD600]" },
    printed: { label: "Printed", colorClass: "bg-[#FFD600]/55 text-[#111111] border-[#FFD600]" },
    packed: { label: "Packed", colorClass: "bg-[#FFD600]/80 text-[#111111] border-[#FFD600]" },
    shipped: { label: "Shipped", colorClass: "bg-[#FFD600] text-[#111111] border-[#111111]" },
    delivered: { label: "Delivered", colorClass: "bg-[#111111] text-[#FFFFFF] border-[#111111]" },
    completed: { label: "Completed", colorClass: "bg-[#111111] text-[#FFFFFF] border-[#111111]" },
    rejected: { label: "Rejected", colorClass: "bg-[#111111] text-[#FFFFFF] border-[#111111]" },
    revision_required: { label: "Revision Required", colorClass: "bg-[#F7F7F7] text-[#111111] border-[#111111]/40" },
    revision_requested: { label: "Revision Required", colorClass: "bg-[#F7F7F7] text-[#111111] border-[#111111]/40" },
    cancelled: { label: "Cancelled", colorClass: "bg-[#F7F7F7] text-[#555555] border-[#E5E5E5] line-through" },
  };
  return map[status];
}

export function generatePaymentToken(): string {
  return `pay_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export function formatPhoneForWaMe(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits || "919000012345";
}

export function syncTopLevelStoreSettings(settings: StoreSettings): StoreSettings {
  return {
    ...settings,
    storeName: settings.general.storeName,
    tagline: settings.general.tagline,
    instagramUrl: settings.social.instagram.url,
    supportEmail: settings.contact.supportEmail,
    supportPhone: settings.contact.primaryPhone,
    freeShippingThreshold: settings.shipping.freeShippingThreshold,
    standardShippingFee: settings.shipping.standardShippingFee,
    codFee: settings.shipping.codFee,
    announcementText: settings.storefront.announcementText,
    bundleOfferEnabled: settings.storefront.bundleOfferEnabled,
    bundleOfferMinQty: settings.storefront.bundleOfferMinQty,
    bundleOfferDiscountPercent: settings.storefront.bundleOfferDiscountPercent,
  };
}

export function toPublicStoreSettings(settings: StoreSettings): PublicStoreSettings {
  const synced = syncTopLevelStoreSettings(settings);
  const { ownerName: _owner, ...publicGeneral } = synced.general;
  const {
    orderNotificationEmail: _orderEmail,
    sellerWhatsAppNumber: _sellerWa,
    ...publicContact
  } = synced.contact;
  const { manualVerificationRequired: _manual, ...publicPayment } = synced.payment;

  return {
    storeName: synced.storeName,
    tagline: synced.tagline,
    instagramUrl: synced.instagramUrl,
    supportEmail: synced.supportEmail,
    supportPhone: synced.supportPhone,
    freeShippingThreshold: synced.freeShippingThreshold,
    standardShippingFee: synced.standardShippingFee,
    codFee: synced.codFee,
    announcementText: synced.announcementText,
    bundleOfferEnabled: synced.bundleOfferEnabled,
    bundleOfferMinQty: synced.bundleOfferMinQty,
    bundleOfferDiscountPercent: synced.bundleOfferDiscountPercent,
    general: publicGeneral,
    contact: publicContact,
    social: synced.social,
    shipping: synced.shipping,
    payment: publicPayment,
    storefront: synced.storefront,
    customPrinting: synced.customPrinting,
    policies: synced.policies,
    updatedAt: synced.updatedAt,
  };
}
