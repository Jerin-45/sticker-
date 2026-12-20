import type {
  CartItem,
  CartTotals,
  Coupon,
  OrderStatus,
  PaymentMethod,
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

export const FREE_SHIPPING_THRESHOLD = 499;
export const STANDARD_SHIPPING_FEE = 59;
export const COD_FEE = 49;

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
    freeShippingThreshold?: number;
    standardShippingFee?: number;
    codFeeAmount?: number;
  }
): CartTotals {
  const freeThreshold = options?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;
  const baseShippingFee = options?.standardShippingFee ?? STANDARD_SHIPPING_FEE;
  const baseCodFee = options?.codFeeAmount ?? COD_FEE;

  let subtotal = 0;
  let itemCount = 0;
  let posterCount = 0;
  let stickerCount = 0;
  let posterSubtotal = 0;

  for (const item of items) {
    const line = item.unitPrice * item.quantity + (item.addOnGlueDots ? 29 * item.quantity : 0);
    subtotal += line;
    itemCount += item.quantity;
    if (item.type === "poster") {
      posterCount += item.quantity;
      posterSubtotal += item.unitPrice * item.quantity;
    } else if (item.type === "sticker") {
      stickerCount += item.quantity;
    }
  }

  // Automatic Bundle Offer engine (inspired by wall-poster multi-buy promos)
  let bundleDiscount = 0;
  let bundleLabel: string | null = null;
  if (posterCount >= 6) {
    bundleDiscount = Math.round(posterSubtotal * 0.25);
    bundleLabel = "Mega Drop: 25% off 6+ posters";
  } else if (posterCount >= 4) {
    bundleDiscount = Math.round(posterSubtotal * 0.2);
    bundleLabel = "Wall Builder: 20% off 4+ posters";
  } else if (posterCount >= 3) {
    bundleDiscount = Math.round(posterSubtotal * 0.12);
    bundleLabel = "Trio Bundle: 12% off 3+ posters";
  }

  const afterBundle = Math.max(0, subtotal - bundleDiscount);

  // Coupon discount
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
  const shippingFee =
    items.length === 0 || discountedSubtotal >= freeThreshold ? 0 : baseShippingFee;
  const codFee =
    items.length > 0 && options?.paymentMethod === "cod" ? baseCodFee : 0;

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
    total: discountedSubtotal + shippingFee + codFee,
    freeShippingRemaining: Math.max(0, freeThreshold - discountedSubtotal),
  };
}

export function getOrderStatusMeta(status: OrderStatus): {
  label: string;
  colorClass: string;
  step: number;
} {
  const map: Record<OrderStatus, { label: string; colorClass: string; step: number }> = {
    pending: { label: "Pending", colorClass: "bg-amber-100 text-amber-800 border-amber-200", step: 0 },
    confirmed: { label: "Confirmed", colorClass: "bg-blue-100 text-blue-800 border-blue-200", step: 1 },
    printing: { label: "Printing", colorClass: "bg-purple-100 text-purple-800 border-purple-200", step: 2 },
    shipped: { label: "Shipped", colorClass: "bg-indigo-100 text-indigo-800 border-indigo-200", step: 3 },
    delivered: { label: "Delivered", colorClass: "bg-emerald-100 text-emerald-800 border-emerald-200", step: 4 },
    cancelled: { label: "Cancelled", colorClass: "bg-red-100 text-red-800 border-red-200", step: -1 },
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
