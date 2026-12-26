import {
  calculateCartTotals,
  calculateConfiguredCustomPosterPrice,
  calculateCustomStickerPackPrice,
  checkoutSchema,
  generateId,
  generateOrderNumber,
  getPackOfferById,
  type CartItem,
  type CartTotals,
  type Order,
  type OrderItem,
} from "@/lib/shared";
import {
  readProductByIdServer,
  validateCouponServer,
} from "@/lib/server/productsStore";
import { readPersistentStoreSettings } from "@/lib/server/settingsStore";

export type ValidatedOrderResult =
  | { ok: true; order: Order; totals: CartTotals }
  | { ok: false; status: number; error: string };

export async function validateAndBuildAuthoritativeOrder(
  rawBody: unknown
): Promise<ValidatedOrderResult> {
  const parsed = checkoutSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: parsed.error.issues[0]?.message ?? "Invalid checkout payload.",
    };
  }

  const {
    shippingAddress,
    paymentMethod,
    couponCode,
    notes,
    whatsappConsent,
    idempotencyKey,
    items,
  } = parsed.data;

  const storeSettings = await readPersistentStoreSettings();
  if (paymentMethod === "cod" && !storeSettings.shipping.codEnabled) {
    return {
      ok: false,
      status: 400,
      error: "Cash on Delivery is currently disabled by store settings.",
    };
  }

  if (!items || items.length === 0) {
    return { ok: false, status: 400, error: "Your cart is empty." };
  }

  const verifiedCartItems: CartItem[] = [];
  const orderItems: OrderItem[] = [];

  for (const rawItem of items) {
    if (rawItem.customDesign) {
      if (rawItem.customDesign.kind === "poster") {
        const allowedSizes = rawItem.customDesign.isPackItem
          ? ["A5", "A4", "A3", "13x19"]
          : ["A4", "A5"];
        if (!allowedSizes.includes(rawItem.customDesign.size)) {
          return {
            ok: false,
            status: 400,
            error: rawItem.customDesign.isPackItem
              ? "Poster pack items are only available in A5, A4, A3, and 13×19 sizes."
              : "Custom posters are only available in A4 (210 × 297 mm) and A5 (148 × 210 mm).",
          };
        }
      }
      const spec =
        rawItem.customDesign.kind === "poster"
          ? {
              ...rawItem.customDesign,
              sheetType: "Matte Art Sheet",
              gsm: "300 GSM",
              finish: "Matte Art Sheet",
            }
          : rawItem.customDesign;
      if (spec.kind === "poster" && !/\.(jpg|jpeg|png|webp|svg)$/i.test(spec.fileName)) {
        return {
          ok: false,
          status: 400,
          error: `Invalid artwork file type for "${rawItem.title}".`,
        };
      }
      const authoritativePrice =
        spec.kind === "poster"
          ? calculateConfiguredCustomPosterPrice(
              spec.size,
              spec.sheetType,
              spec.gsm,
              storeSettings.customPrinting
            )
          : calculateCustomStickerPackPrice(
              spec.size,
              spec.finish,
              spec.quantityPack ?? 10
            ).total;

      verifiedCartItems.push({
        key: `${rawItem.productId}_${rawItem.variantId}`,
        productId: rawItem.productId,
        variantId: rawItem.variantId,
        slug: "customize",
        title: rawItem.title,
        type: rawItem.type,
        variantLabel: rawItem.variantLabel,
        selectedSize: spec.size,
        selectedFinish: spec.finish,
        unitPrice: authoritativePrice,
        quantity: rawItem.quantity,
        image: rawItem.image,
        customDesign: spec,
        addOnGlueDots: rawItem.addOnGlueDots,
        packGroupId: rawItem.packGroupId,
        packOfferId: rawItem.packOfferId,
      });

      orderItems.push({
        productId: rawItem.productId,
        variantId: rawItem.variantId,
        title: rawItem.title,
        type: rawItem.type,
        variantLabel: rawItem.variantLabel,
        unitPrice: authoritativePrice + (rawItem.addOnGlueDots ? 29 : 0),
        quantity: rawItem.quantity,
        image: rawItem.image,
        customDesign: spec,
      });
      continue;
    }

    const product = await readProductByIdServer(rawItem.productId);
    if (!product || !product.published || product.status !== "active") {
      return {
        ok: false,
        status: 409,
        error: `"${rawItem.title}" is currently unavailable.`,
      };
    }

    const isPackVariant = rawItem.variantId.startsWith("pack_");
    const packSize = isPackVariant ? rawItem.variantId.replace("pack_", "") : "";
    const baseVariantId = rawItem.variantId.replace(/_(matte|glossy)$/, "");
    const variant =
      product.variants.find((v) => v.id === baseVariantId) ?? product.variants[0];

    if (!variant || !product.inStock || (!isPackVariant && variant.stock < rawItem.quantity)) {
      return {
        ok: false,
        status: 409,
        error: `Insufficient stock for "${product.title}" (${variant?.size ?? "selected size"}).`,
      };
    }

    const finishSurcharge =
      !isPackVariant && rawItem.selectedFinish === "Glossy Finish" ? 20 : 0;
    const authoritativePrice =
      isPackVariant &&
      (packSize === "A5" ||
        packSize === "A4" ||
        packSize === "A3" ||
        packSize === "13x19")
        ? calculateConfiguredCustomPosterPrice(
            packSize,
            "Matte Art Sheet",
            "300 GSM",
            storeSettings.customPrinting
          )
        : variant.price + finishSurcharge;

    verifiedCartItems.push({
      key: `${product.id}_${variant.id}`,
      productId: product.id,
      variantId: rawItem.variantId,
      slug: product.slug,
      title: product.title,
      type: product.type,
      variantLabel: rawItem.variantLabel,
      selectedSize: rawItem.selectedSize ?? variant.size,
      selectedFinish: rawItem.selectedFinish ?? variant.finish,
      unitPrice: authoritativePrice,
      quantity: rawItem.quantity,
      pieceCount: product.pieceCount,
      image: product.images[0],
      addOnGlueDots: rawItem.addOnGlueDots,
      packGroupId: rawItem.packGroupId,
      packOfferId: rawItem.packOfferId,
    });

    orderItems.push({
      productId: product.id,
      variantId: rawItem.variantId,
      title: product.title,
      type: product.type,
      variantLabel: rawItem.variantLabel,
      unitPrice: authoritativePrice + (rawItem.addOnGlueDots ? 29 : 0),
      quantity: rawItem.quantity,
      image: product.images[0],
    });
  }

  // Apply authoritative pack offer pricing when a complete pack group is present
  const packGroups = new Map<string, number[]>();
  verifiedCartItems.forEach((item, idx) => {
    if (item.packGroupId && item.packOfferId) {
      const list = packGroups.get(item.packGroupId) ?? [];
      list.push(idx);
      packGroups.set(item.packGroupId, list);
    }
  });
  for (const [, indices] of packGroups.entries()) {
    const offer = getPackOfferById(verifiedCartItems[indices[0]]?.packOfferId);
    if (!offer) continue;
    const totalGroupQty = indices.reduce(
      (sum, idx) => sum + verifiedCartItems[idx].quantity,
      0
    );
    if (totalGroupQty === offer.totalCount) {
      let paidRemaining = offer.paidCount;
      for (const idx of indices) {
        const item = verifiedCartItems[idx];
        const qty = item.quantity;
        if (paidRemaining >= qty) {
          paidRemaining -= qty;
        } else {
          const glueCost = item.addOnGlueDots ? 29 : 0;
          verifiedCartItems[idx] = { ...item, unitPrice: 0 };
          orderItems[idx] = { ...orderItems[idx], unitPrice: glueCost };
        }
      }
    }
  }

  const settingsTotalsOpts = {
    paymentMethod,
    freeShippingEnabled: storeSettings.shipping.freeShippingEnabled,
    freeShippingThreshold: storeSettings.shipping.freeShippingThreshold,
    standardShippingFee: storeSettings.shipping.standardShippingFee,
    codFeeAmount: storeSettings.shipping.codFee,
    minPosterOrderQty: storeSettings.shipping.minPosterOrderQty,
    minOrderValue: storeSettings.shipping.minOrderValue,
  };

  const initialTotals = calculateCartTotals(verifiedCartItems, settingsTotalsOpts);

  if (initialTotals.postersNeeded > 0) {
    const minQty = storeSettings.shipping.minPosterOrderQty ?? 5;
    return {
      ok: false,
      status: 400,
      error: `Minimum order quantity is ${minQty} posters. Please add ${initialTotals.postersNeeded} more poster(s).`,
    };
  }

  if (initialTotals.minOrderValueRemaining > 0) {
    const minVal = storeSettings.shipping.minOrderValue ?? 199;
    return {
      ok: false,
      status: 400,
      error: `Minimum order value is ₹${minVal}. Please add ₹${initialTotals.minOrderValueRemaining} more to continue.`,
    };
  }

  const validCoupon = couponCode
    ? await validateCouponServer(couponCode, initialTotals.subtotal)
    : null;

  const totals = calculateCartTotals(verifiedCartItems, {
    ...settingsTotalsOpts,
    coupon: validCoupon,
  });

  const now = new Date().toISOString();
  const order: Order = {
    id: generateId("ord"),
    orderNumber: generateOrderNumber(),
    customerName: shippingAddress.fullName,
    customerEmail: shippingAddress.email ?? "",
    customerPhone: shippingAddress.phone,
    shippingAddress,
    items: orderItems,
    subtotal: totals.subtotal,
    bundleDiscount: totals.bundleDiscount,
    couponDiscount: totals.couponDiscount,
    couponCode: totals.couponCode ?? undefined,
    shippingFee: totals.shippingFee,
    codFee: totals.codFee,
    total: totals.total,
    paymentMethod,
    paymentStatus: "pending",
    status: "pending",
    whatsappConsent,
    idempotencyKey,
    notes,
    createdAt: now,
    updatedAt: now,
  };

  return { ok: true, order, totals };
}
