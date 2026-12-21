import { NextRequest, NextResponse } from "next/server";
import {
  calculateCartTotals,
  calculateCustomPosterPrice,
  calculateCustomStickerPackPrice,
  checkoutSchema,
  DEMO_COUPONS,
  DEMO_PRODUCTS,
  generateId,
  generateOrderNumber,
  type CartItem,
  type Order,
  type OrderItem,
} from "@/lib/shared";
import { readSharedStoreSettingsServer } from "@/lib/server/settingsStore";
import { dispatchOrderWhatsAppNotification } from "@/lib/server/whatsapp";

/**
 * Server-Side Order Creation Endpoint
 *
 * Architecture Note for Firebase Integration:
 * - Currently validates prices, coupons, and inventory against the demo catalog.
 * - When switching to live Firebase, replace the catalog/coupon lookups and
 *   order persistence below with Firebase Admin SDK `db.runTransaction(...)`
 *   to atomically verify stock, decrement variant counts, and write to `orders`.
 */
export async function POST(req: NextRequest) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "false"
  ) {
    return NextResponse.json(
      {
        error:
          "Live order submission is disabled in Demo Mode until persistent Firebase backend services are configured.",
      },
      { status: 503 }
    );
  }
  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid checkout payload.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { shippingAddress, paymentMethod, couponCode, notes, whatsappConsent, items } = parsed.data;
    const storeSettings = readSharedStoreSettingsServer();
    if (paymentMethod === "cod" && !storeSettings.shipping.codEnabled) {
      return NextResponse.json(
        { error: "Cash on Delivery is currently disabled by store settings." },
        { status: 400 }
      );
    }
    if (!items || items.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    const verifiedCartItems: CartItem[] = [];
    const orderItems: OrderItem[] = [];

    // 1. Server-side price validation & inventory checking
    for (const rawItem of items) {
      if (rawItem.customDesign) {
        const spec = rawItem.customDesign;
        const authoritativePrice =
          spec.kind === "poster"
            ? calculateCustomPosterPrice(spec.size, spec.finish)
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

      const product = DEMO_PRODUCTS.find((p) => p.id === rawItem.productId);
      if (!product || !product.published || product.status !== "active") {
        return NextResponse.json(
          { error: `"${rawItem.title}" is currently unavailable.` },
          { status: 409 }
        );
      }

      // Match base variant ID (strip optional _matte / _glossy suffix)
      const baseVariantId = rawItem.variantId.replace(/_(matte|glossy)$/, "");
      const variant =
        product.variants.find((v) => v.id === baseVariantId) ?? product.variants[0];

      if (!variant || !product.inStock || variant.stock < rawItem.quantity) {
        return NextResponse.json(
          {
            error: `Insufficient stock for "${product.title}" (${variant?.size ?? "selected size"}).`,
          },
          { status: 409 }
        );
      }

      const finishSurcharge = rawItem.selectedFinish === "Glossy Finish" ? 20 : 0;
      const authoritativePrice = variant.price + finishSurcharge;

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
        image: product.images[0],
        addOnGlueDots: rawItem.addOnGlueDots,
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

    // 2. Server-side coupon validation using configured shipping & bundle rules
    const settingsTotalsOpts = {
      paymentMethod,
      freeShippingEnabled: storeSettings.shipping.freeShippingEnabled,
      freeShippingThreshold: storeSettings.shipping.freeShippingThreshold,
      standardShippingFee: storeSettings.shipping.standardShippingFee,
      codFeeAmount: storeSettings.shipping.codFee,
      bundleOfferEnabled: storeSettings.storefront.bundleOfferEnabled,
      bundleOfferMinQty: storeSettings.storefront.bundleOfferMinQty,
      bundleOfferDiscountPercent: storeSettings.storefront.bundleOfferDiscountPercent,
    };
    const initialTotals = calculateCartTotals(verifiedCartItems, settingsTotalsOpts);
    const afterBundle = Math.max(0, initialTotals.subtotal - initialTotals.bundleDiscount);
    const validCoupon = couponCode
      ? DEMO_COUPONS.find(
          (c) =>
            c.code.toUpperCase() === couponCode.trim().toUpperCase() &&
            c.active &&
            afterBundle >= c.minSubtotal
        ) ?? null
      : null;

    const totals = calculateCartTotals(verifiedCartItems, {
      ...settingsTotalsOpts,
      coupon: validCoupon,
    });

    // 3. Construct authoritative Order record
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
      notes,
      createdAt: now,
      updatedAt: now,
    };

    const waResult = await dispatchOrderWhatsAppNotification({
      order,
      event: "new_order",
    });
    order.whatsappNotificationStatus = waResult.status;

    return NextResponse.json(
      {
        ok: true,
        order,
        whatsappNotification: {
          status: waResult.status,
          messageBody: waResult.messageBody,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process order on server." },
      { status: 500 }
    );
  }
}
