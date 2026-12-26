import { z } from "zod";

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter customer full name").max(80),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,14}$/, "Enter a valid 10-digit mobile number"),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\+\d{1,3}[\s-]?\d{6,14}$|^[+]?[\d\s-]{10,15}$/, "Enter a valid WhatsApp number with country code (e.g. +91 9876543210)"),
  line1: z.string().trim().min(4, "Enter house number and street").max(160),
  area: z.string().trim().min(2, "Enter area or locality").max(100),
  line2: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter your city").max(60),
  district: z.string().trim().min(2, "Enter your district").max(60),
  state: z.string().trim().min(2, "Select your state").max(60),
  pinCode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  country: z.string().trim().min(2).default("India"),
});

export const checkoutItemInputSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  title: z.string().min(1),
  type: z.enum(["poster", "sticker", "wall_pack", "accessory"]),
  variantLabel: z.string().min(1),
  selectedSize: z.string().optional(),
  selectedFinish: z.string().optional(),
  quantity: z.number().int().min(1).max(100),
  pieceCount: z.number().int().min(1).max(50).optional(),
  addOnGlueDots: z.boolean().optional(),
  packId: z.string().trim().max(80).optional(),
  packOfferId: z
    .enum([
      "pack-7",
      "pack-10",
      "pack-18",
      "pack-36",
      "photos-1",
      "photos-4",
      "photos-7",
      "photos-10",
      "photos-18",
    ])
    .optional(),
  image: z.string().min(1),
  customDesign: z.lazy(() => customDesignSchema).optional(),
});

export const checkoutSchema = z.object({
  shippingAddress: addressSchema,
  paymentMethod: z.enum(["razorpay", "prepaid_upi", "card", "cod"]),
  upiId: z.string().trim().max(80).optional(),
  couponCode: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(300).optional(),
  idempotencyKey: z.string().trim().max(80).optional(),
  whatsappConsent: z
    .boolean()
    .refine((val) => val === true, "Please consent to receive transactional WhatsApp order updates"),
  items: z.array(checkoutItemInputSchema).min(1, "Cart cannot be empty").optional(),
});

export const customDesignSchema = z.object({
  kind: z.enum(["poster", "sticker"]),
  imageUrl: z.string().min(1, "Please upload an image or pick a preset"),
  fileName: z.string().min(1).max(160),
  caption: z.string().trim().max(60).optional(),
  textColor: z.string().trim().max(20).optional(),
  backgroundColor: z.string().trim().max(20).optional(),
  size: z.string().min(1),
  finish: z.string().min(1),
  sheetType: z.string().trim().max(60).optional(),
  gsm: z.string().trim().max(40).optional(),
  fitMode: z.enum(["fit-with-border", "secondary-crop"]).optional(),
  originalImageUrl: z.string().optional(),
  originalWidthPx: z.number().int().positive().optional(),
  originalHeightPx: z.number().int().positive().optional(),
  effectiveDpi: z.number().nonnegative().optional(),
  qualityTier: z.enum(["excellent", "review_flagged", "below_minimum"]).optional(),
  cropCoordinates: z
    .object({
      x: z.number(),
      y: z.number(),
      width: z.number(),
      height: z.number(),
      zoom: z.number(),
      rotation: z.number(),
      aspectRatio: z.number(),
    })
    .optional(),
  cloudinaryPublicId: z.string().trim().max(260).optional(),
  cloudinaryAssetUrl: z.string().trim().max(500).optional(),
  uploadProvider: z.enum(["cloudinary", "local_demo"]).optional(),
  orientation: z.enum(["portrait", "landscape"]).optional(),
  border: z.enum(["full-bleed", "gallery-white", "polaroid"]).optional(),
  shape: z
    .enum(["square", "circle", "rectangle", "die-cut", "rounded-square", "retro-pill"])
    .optional(),
  quantityPack: z.number().int().min(1).max(200).optional(),
  notes: z.string().trim().max(280).optional(),
  isPackItem: z.boolean().optional(),
}).superRefine((data, ctx) => {
  if (data.kind === "poster") {
    const allowed = data.isPackItem ? ["A5", "A4", "A3", "13x19"] : ["A4", "A5"];
    if (!allowed.includes(data.size)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["size"],
        message: data.isPackItem
          ? "Poster pack items are available in A5, A4, A3, and 13×19 sizes."
          : "Custom posters are only available in A4 (210 × 297 mm) and A5 (148 × 210 mm).",
      });
    }
  }
});

export const customRequestSubmissionSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your full name").max(80),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit WhatsApp number"),
  customerEmail: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
  notes: z.string().trim().max(400).optional(),
  items: z
    .array(
      z.object({
        spec: customDesignSchema,
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1, "Please upload at least one poster image")
    .max(25, "Maximum 25 images per request"),
});

export const productVariantSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1, "Variant label is required"),
  size: z.string().min(1, "Size is required"),
  finish: z.string().optional(),
  price: z.number().positive("Price must be greater than 0"),
  compareAtPrice: z.number().positive().optional(),
  sku: z.string().min(2, "SKU is required"),
  stock: z.number().int().min(0, "Stock cannot be negative"),
});

export const productInputSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  slug: z.string().trim().min(2).max(140).optional(),
  subtitle: z.string().trim().min(3, "Add a short subtitle").max(140),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(1200),
  type: z.enum(["poster", "sticker", "wall_pack", "accessory"]),
  category: z.string().trim().min(2, "Category is required"),
  tags: z.array(z.string().trim()).default([]),
  images: z.array(z.string().min(1)).min(1, "At least one image is required"),
  availableSizes: z.array(z.string().min(1)).min(1, "Select at least one size"),
  variants: z.array(productVariantSchema).min(1, "Add at least one variant"),
  productionCost: z.number().min(0).optional(),
  rating: z.number().min(0).max(5).default(4.8),
  reviewCount: z.number().int().min(0).default(0),
  featured: z.boolean().default(false),
  trending: z.boolean().default(false),
  bestseller: z.boolean().default(false),
  isNewDrop: z.boolean().default(false),
  published: z.boolean().default(false),
  status: z.enum(["active", "draft", "archived"]).default("draft"),
  materialSpec: z.string().trim().min(3).max(140),
  finish: z.string().trim().min(2).max(80).default("Glare-Free Matte"),
  dimensionsNote: z.string().trim().min(3).max(140),
  pieceCount: z.number().int().min(1).optional(),
});

export const couponInputSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,20}$/, "Use 3–20 uppercase letters, numbers, _ or -"),
  description: z.string().trim().min(4).max(160),
  discountType: z.enum(["percent", "fixed"]),
  value: z.number().positive("Discount value must be greater than 0"),
  minSubtotal: z.number().min(0).default(0),
  maxDiscount: z.number().positive().optional(),
  active: z.boolean().default(true),
  usageLimit: z.number().int().positive().optional(),
  expiresAt: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signupSchema = loginSchema.extend({
  displayName: z.string().trim().min(2, "Enter your name").max(60),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,14}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  topic: z.enum(["general", "custom_bulk", "college_fest", "order_help"]),
  message: z.string().trim().min(10, "Please share a few more details").max(1200),
});

export const posterCustomRequestSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your full name").max(80),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\+\d{1,3}[\s-]?\d{6,14}$|^[+]?[\d\s-]{10,15}$/, "Enter a valid WhatsApp number with country code (e.g. +91 9876543210)"),
  customerEmail: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  size: z.enum(["A5", "A4", "A3", "A2"]),
  orientation: z.enum(["portrait", "landscape"]),
  finish: z.enum(["matte", "glossy"]),
  quantity: z.number().int().min(1).max(50),
  specialInstructions: z.string().trim().max(400).optional(),
});

export const stickerCustomRequestSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your full name").max(80),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\+\d{1,3}[\s-]?\d{6,14}$|^[+]?[\d\s-]{10,15}$/, "Enter a valid WhatsApp number with country code (e.g. +91 9876543210)"),
  customerEmail: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  shape: z.enum(["square", "circle", "rectangle"]),
  sizeId: z.enum(["2x2", "3x3", "4x4", "custom"]),
  customWidthIn: z.number().min(1).max(12).optional(),
  customHeightIn: z.number().min(1).max(12).optional(),
  finish: z.enum(["matte", "glossy"]),
  quantity: z.number().int().min(1).max(200),
  specialInstructions: z.string().trim().max(400).optional(),
});

export const reviewInputSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().trim().min(2, "Enter your name").max(60),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2, "Add a headline").max(80),
  comment: z.string().trim().min(6, "Share a quick thought").max(600),
});

const isValidPhone = (val: string): boolean => {
  const cleaned = val.replace(/[\s()-]/g, "");
  return /^(\+?[1-9]\d{1,3})?[6-9]\d{9}$/.test(cleaned) || /^\+\d{8,15}$/.test(cleaned);
};
const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid URL starting with https:// or http://" }
  );

export const storeSettingsSchema = z.object({
  storeName: z.string().trim().min(2, "Store name is required").max(80),
  tagline: z.string().trim().min(2).max(120),
  instagramUrl: z.string().trim().optional().default(""),
  supportEmail: z.string().trim().email("Enter a valid support email"),
  supportPhone: z.string().trim().min(10).max(20),
  freeShippingThreshold: z.number().min(0),
  standardShippingFee: z.number().min(0),
  codFee: z.number().min(0),
  announcementText: z.string().trim().max(300),
  bundleOfferEnabled: z.boolean(),
  bundleOfferMinQty: z.number().int().min(1).max(20),
  bundleOfferDiscountPercent: z.number().min(0).max(80),

  general: z.object({
    storeName: z.string().trim().min(2, "Store name is required").max(80),
    tagline: z.string().trim().min(2, "Business tagline is required").max(120),
    ownerName: z.string().trim().min(2, "Business owner name is required").max(80),
    businessAddress: z.string().trim().min(4, "Business address is required").max(220),
    city: z.string().trim().min(2, "City is required").max(60),
    district: z.string().trim().min(2, "District is required").max(60),
    state: z.string().trim().min(2, "State is required").max(60),
    pinCode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
    gstin: z
      .string()
      .trim()
      .refine(
        (v) => !v || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(v.toUpperCase()),
        { message: "Enter a valid 15-character GSTIN or leave blank" }
      )
      .optional()
      .or(z.literal("")),
    logoUrl: z.string().optional().or(z.literal("")),
    faviconUrl: z.string().optional().or(z.literal("")),
  }),

  contact: z.object({
    primaryPhone: z
      .string()
      .trim()
      .refine(isValidPhone, "Enter a valid Indian or international phone number"),
    alternativePhone: z
      .string()
      .trim()
      .refine((v) => !v || isValidPhone(v), {
        message: "Enter a valid alternative phone number",
      })
      .optional()
      .or(z.literal("")),
    whatsappNumber: z
      .string()
      .trim()
      .refine(isValidPhone, "Enter a valid WhatsApp number"),
    supportEmail: z.string().trim().email("Enter a valid customer support email"),
    orderNotificationEmail: z.string().trim().email("Enter a valid order notification email"),
    sellerWhatsAppNumber: z
      .string()
      .trim()
      .refine(isValidPhone, "Enter a valid seller WhatsApp number"),
    operatingHours: z.string().trim().min(3, "Operating hours are required").max(120),
    googleMapsUrl: optionalUrlSchema.optional().or(z.literal("")),
  }),

  social: z.object({
    instagram: z.object({
      url: optionalUrlSchema,
      enabled: z.boolean(),
    }),
    facebook: z.object({
      url: optionalUrlSchema,
      enabled: z.boolean(),
    }),
    youtube: z.object({
      url: optionalUrlSchema,
      enabled: z.boolean(),
    }),
    otherLinks: z.array(
      z.object({
        id: z.string().min(1),
        label: z.string().trim().min(1, "Label is required").max(40),
        url: optionalUrlSchema,
        enabled: z.boolean(),
      })
    ),
  }),

  shipping: z
    .object({
      standardShippingFee: z.number().min(0, "Shipping fee cannot be negative"),
      freeShippingEnabled: z.boolean(),
      freeShippingThreshold: z.number().min(0, "Threshold cannot be negative"),
      minPosterOrderQty: z.number().int().min(1).max(50).optional(),
      minOrderValue: z.number().min(0).max(10000).optional(),
      codEnabled: z.boolean(),
      codFee: z.number().min(0, "COD fee cannot be negative"),
      estimatedDeliveryMinDays: z.number().int().min(1).max(30),
      estimatedDeliveryMaxDays: z.number().int().min(1).max(60),
      orderProcessingTime: z.string().trim().min(2).max(100),
      deliveryLocations: z.string().trim().min(2).max(160),
      shippingInstructions: z.string().trim().max(400),
    })
    .refine((s) => s.estimatedDeliveryMaxDays >= s.estimatedDeliveryMinDays, {
      message: "Max delivery days must be greater than or equal to min delivery days",
      path: ["estimatedDeliveryMaxDays"],
    }),

  payment: z.object({
    upiEnabled: z.boolean(),
    upiId: z.string().trim().min(3, "Enter a valid UPI ID").max(80),
    accountHolderName: z.string().trim().min(2, "Account holder name is required").max(100),
    gpayQrUrl: z.string().optional().or(z.literal("")),
    paymentInstructions: z.string().trim().max(400),
    requirePaymentScreenshot: z.boolean(),
    manualVerificationRequired: z.boolean(),
    isDemoPayment: z.boolean(),
  }),

  storefront: z.object({
    announcementEnabled: z.boolean(),
    announcementText: z.string().trim().max(300),
    promotionalMessage: z.string().trim().max(200),
    promoCouponCode: z.string().trim().max(30),
    heroBannerImageUrl: z.string().trim().min(1, "Hero banner image is required"),
    heroHeading: z.string().trim().min(3, "Hero heading is required").max(140),
    heroDescription: z.string().trim().min(10, "Hero description is required").max(320),
    featuredCollectionTitle: z.string().trim().min(2).max(80),
    featuredCollectionCategory: z.string().trim().min(1).max(60),
    instagramSectionEnabled: z.boolean(),
    whatsappButtonEnabled: z.boolean(),
    footerCopyrightText: z.string().trim().min(4).max(160),
    maintenanceMode: z.boolean(),
    bundleOfferEnabled: z.boolean(),
    bundleOfferMinQty: z.number().int().min(1).max(20),
    bundleOfferDiscountPercent: z.number().min(0).max(80),
    galleryWallImages: z
      .array(
        z.object({
          id: z.string().min(1),
          src: z.string().min(1),
          alt: z.string().trim().min(1).max(140),
        })
      )
      .optional(),
    featuredReviews: z
      .array(
        z.object({
          id: z.string().min(1),
          authorName: z.string().trim().min(1).max(80),
          rating: z.number().int().min(1).max(5),
          title: z.string().trim().min(1).max(120),
          comment: z.string().trim().min(1).max(600),
        })
      )
      .optional(),
  }),

  customPrinting: z
    .object({
      posterSizes: z.array(
        z.object({
          id: z.enum(["A5", "A4", "A3", "A2", "13x19"]),
          label: z.string().trim().min(1),
          widthMm: z.number().positive(),
          heightMm: z.number().positive(),
          price: z.number().min(1),
          note: z.string().trim().max(120),
          enabled: z.boolean(),
        })
      ),
      stickerSizes: z.array(
        z.object({
          id: z.enum(["2x2", "3x3", "4x4", "custom"]),
          label: z.string().trim().min(1),
          widthIn: z.number().positive(),
          heightIn: z.number().positive(),
          baseUnitPrice: z.number().min(1),
          note: z.string().trim().max(120),
          enabled: z.boolean(),
        })
      ),
      allowPortrait: z.boolean(),
      allowLandscape: z.boolean(),
      paperMaterials: z.array(z.string().trim().min(1)),
      enableMatteFinish: z.boolean(),
      enableGlossyFinish: z.boolean(),
      matteSurcharge: z.number().min(0),
      glossySurcharge: z.number().min(0),
      sheetTypes: z
        .array(
          z.object({
            id: z.string().min(1),
            label: z.string().trim().min(1),
            surcharge: z.number().min(0),
            enabled: z.boolean(),
          })
        )
        .optional(),
      gsmOptions: z
        .array(
          z.object({
            id: z.string().min(1),
            label: z.string().trim().min(1),
            gsm: z.number().int().min(100).max(600),
            surcharge: z.number().min(0),
            enabled: z.boolean(),
          })
        )
        .optional(),
      frameOptions: z.array(
        z.object({
          id: z.string().min(1),
          label: z.string().trim().min(1),
          surcharge: z.number().min(0),
          enabled: z.boolean(),
        })
      ),
      minOrderQuantityPoster: z.number().int().min(1).max(50),
      minOrderQuantitySticker: z.number().int().min(1).max(200),
      maxUploadSizeMb: z.number().int().min(1).max(100),
      maxBatchImages: z.number().int().min(1).max(25).optional(),
      recommendedPrintDpi: z.number().int().min(150).max(600),
      minAcceptedPrintDpi: z.number().int().min(72).max(300),
      requireCustomApproval: z.boolean(),
    })
    .refine((c) => c.recommendedPrintDpi >= c.minAcceptedPrintDpi, {
      message: "Recommended DPI must be greater than or equal to minimum accepted DPI",
      path: ["recommendedPrintDpi"],
    })
    .refine((c) => c.allowPortrait || c.allowLandscape, {
      message: "At least one orientation (Portrait or Landscape) must be enabled",
      path: ["allowPortrait"],
    })
    .refine((c) => c.enableMatteFinish || c.enableGlossyFinish, {
      message: "At least one finish (Matte or Glossy) must be enabled",
      path: ["enableMatteFinish"],
    }),

  notifications: z.object({
    enabled: z.boolean(),
    businessWhatsAppNumber: z
      .string()
      .trim()
      .refine(isValidPhone, "Enter a valid Business WhatsApp number"),
    whatsappCloudApiConfigured: z.boolean(),
    templates: z.object({
      orderConfirmation: z.string().trim().min(10, "Order confirmation template is required"),
      paymentConfirmation: z.string().trim().min(10, "Payment confirmation template is required"),
      shippingNotification: z.string().trim().min(10, "Shipping notification template is required"),
      deliveryConfirmation: z.string().trim().min(10, "Delivery confirmation template is required"),
    }),
    events: z.object({
      newOrder: z.object({ customer: z.boolean(), seller: z.boolean() }),
      newCustomRequest: z.object({ customer: z.boolean(), seller: z.boolean() }),
      customRequestApproved: z.object({ customer: z.boolean(), seller: z.boolean() }),
      customRequestRejected: z.object({ customer: z.boolean(), seller: z.boolean() }),
      paymentSubmitted: z.object({ customer: z.boolean(), seller: z.boolean() }),
      paymentConfirmed: z.object({ customer: z.boolean(), seller: z.boolean() }),
      orderShipped: z.object({ customer: z.boolean(), seller: z.boolean() }),
      orderDelivered: z.object({ customer: z.boolean(), seller: z.boolean() }),
    }),
  }),

  policies: z.object({
    isDraftPlaceholder: z.boolean(),
    privacyPolicy: z.string().trim().min(10, "Privacy policy cannot be empty"),
    termsAndConditions: z.string().trim().min(10, "Terms and conditions cannot be empty"),
    shippingPolicy: z.string().trim().min(10, "Shipping policy cannot be empty"),
    refundAndCancellationPolicy: z.string().trim().min(10, "Refund policy cannot be empty"),
    customProductReturnPolicy: z.string().trim().min(10, "Custom return policy cannot be empty"),
  }),

  security: z.object({
    adminName: z.string().trim().min(2).max(80),
    adminEmail: z.string().trim().email(),
    roleLabel: z.string().trim().min(2).max(60),
    sessionTimeoutMinutes: z.number().int().min(15).max(1440),
    lastPasswordChangedAt: z.string(),
    staffAccountsEnabled: z.boolean(),
  }),

  updatedAt: z.string().optional(),
});
