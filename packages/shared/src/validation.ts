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
    .regex(/^[+]?[\d\s-]{10,14}$/, "Enter a valid 10-digit WhatsApp number"),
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
  addOnGlueDots: z.boolean().optional(),
  image: z.string().min(1),
  customDesign: z.lazy(() => customDesignSchema).optional(),
});

export const checkoutSchema = z.object({
  shippingAddress: addressSchema,
  paymentMethod: z.enum(["prepaid_upi", "card", "cod"]),
  upiId: z.string().trim().max(80).optional(),
  couponCode: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(300).optional(),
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
  border: z.enum(["full-bleed", "gallery-white", "polaroid"]).optional(),
  shape: z
    .enum(["square", "circle", "rectangle", "die-cut", "rounded-square", "retro-pill"])
    .optional(),
  quantityPack: z.number().int().min(1).max(200).optional(),
  notes: z.string().trim().max(280).optional(),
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
    .regex(/^[+]?[\d\s-]{10,14}$/, "Enter a valid 10-digit WhatsApp number"),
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
    .regex(/^[+]?[\d\s-]{10,14}$/, "Enter a valid 10-digit WhatsApp number"),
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
