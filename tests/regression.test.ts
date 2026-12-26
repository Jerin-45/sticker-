import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateCartTotals,
  calculateConfiguredCustomPosterPrice,
} from "../src/lib/shared/utils.ts";
import { customDesignSchema } from "../src/lib/shared/validation.ts";
import { DEMO_COUPONS, DEMO_SETTINGS } from "../src/lib/shared/seed.ts";
import {
  calculatePackOfferPrice,
  MAX_PACK_QTY,
  PACK_OFFERS,
  PHOTOS_ONLY_MIN_PACK_QTY,
  PHOTOS_ONLY_PACK_OFFERS,
} from "../src/lib/shared/packOffers.ts";
import type { CartItem } from "../src/lib/shared/types.ts";

function makePosterItem(quantity: number, unitPrice = 179): CartItem {
  return {
    key: `item_${quantity}_${unitPrice}`,
    productId: "prod_test",
    variantId: "var_a4",
    slug: "test-poster",
    title: "Test Poster",
    type: "poster",
    variantLabel: "A4 · Matte Art Sheet",
    selectedSize: "A4",
    selectedFinish: "Matte Art Sheet",
    unitPrice,
    quantity,
    image: "/images/poster-drift.svg",
  };
}

test("Business rule: minimum 5 posters per order", () => {
  const fourPosters = calculateCartTotals([makePosterItem(4, 179)]);
  assert.equal(fourPosters.posterCount, 4);
  assert.equal(fourPosters.postersNeeded, 1);
  assert.equal(fourPosters.canCheckout, false);

  const fivePosters = calculateCartTotals([makePosterItem(5, 179)]);
  assert.equal(fivePosters.posterCount, 5);
  assert.equal(fivePosters.postersNeeded, 0);
  assert.equal(fivePosters.canCheckout, true);
});

test("Business rule: minimum order value Rs.199 and free delivery from Rs.299", () => {
  const underMin = calculateCartTotals([
    {
      key: "stk_1",
      productId: "stk_1",
      variantId: "v1",
      slug: "sticker-1",
      title: "Sticker Pack",
      type: "sticker",
      variantLabel: "3x3",
      unitPrice: 99,
      quantity: 1,
      image: "/images/stickers-pack.svg",
    },
  ]);
  assert.equal(underMin.minOrderValueRemaining, 100);
  assert.equal(underMin.canCheckout, false);
  assert.equal(underMin.shippingFee, 59);

  const between199And299 = calculateCartTotals([
    {
      key: "stk_2",
      productId: "stk_2",
      variantId: "v1",
      slug: "sticker-2",
      title: "Sticker Pack",
      type: "sticker",
      variantLabel: "3x3",
      unitPrice: 220,
      quantity: 1,
      image: "/images/stickers-pack.svg",
    },
  ]);
  assert.equal(between199And299.minOrderValueRemaining, 0);
  assert.equal(between199And299.canCheckout, true);
  assert.equal(between199And299.shippingFee, 59);

  const above299 = calculateCartTotals([makePosterItem(5, 100)]);
  assert.equal(above299.shippingFee, 0);
  assert.equal(above299.freeShippingRemaining, 0);
});

test("Business rule: GENZ10 gives 10% discount for orders >= Rs.199", () => {
  const genz10 = DEMO_COUPONS.find((c) => c.code === "GENZ10");
  assert.ok(genz10, "GENZ10 coupon must exist in DEMO_COUPONS");

  const valid = calculateCartTotals([makePosterItem(5, 100)], {
    coupon: genz10,
  });
  assert.equal(valid.subtotal, 500);
  assert.equal(valid.couponDiscount, 50);
  assert.equal(valid.couponCode, "GENZ10");
  assert.equal(valid.total, 450);

  const belowMin = calculateCartTotals(
    [
      {
        key: "stk_small",
        productId: "stk_small",
        variantId: "v1",
        slug: "stk-small",
        title: "Sticker",
        type: "sticker",
        variantLabel: "2x2",
        unitPrice: 150,
        quantity: 1,
        image: "/images/stickers-pack.svg",
      },
    ],
    { coupon: genz10 }
  );
  assert.equal(belowMin.couponDiscount, 0);
  assert.equal(belowMin.couponCode, null);
});

test("Custom poster rules: A4/A5 only, fixed Matte Art Sheet & 300 GSM pricing", () => {
  const a4Price = calculateConfiguredCustomPosterPrice(
    "A4",
    "Matte Art Sheet",
    "300 GSM",
    DEMO_SETTINGS.customPrinting
  );
  const a5Price = calculateConfiguredCustomPosterPrice(
    "A5",
    "Matte Art Sheet",
    "300 GSM",
    DEMO_SETTINGS.customPrinting
  );
  assert.equal(a4Price, 179);
  assert.equal(a5Price, 129);

  const okA4 = customDesignSchema.safeParse({
    kind: "poster",
    imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    fileName: "sample.jpg",
    size: "A4",
    finish: "Matte Art Sheet",
    sheetType: "Matte Art Sheet",
    gsm: "300 GSM",
    orientation: "portrait",
  });
  assert.equal(okA4.success, true);

  const badA3 = customDesignSchema.safeParse({
    kind: "poster",
    imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    fileName: "sample.jpg",
    size: "A3",
    finish: "Matte Art Sheet",
    orientation: "portrait",
  });
  assert.equal(badA3.success, false);

  const packA3 = customDesignSchema.safeParse({
    kind: "poster",
    isPackItem: true,
    imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    fileName: "sample.jpg",
    size: "A3",
    finish: "Matte Art Sheet",
    sheetType: "Matte Art Sheet",
    gsm: "300 GSM",
    orientation: "portrait",
  });
  assert.equal(packA3.success, true);

  const a3PackPrice = calculateConfiguredCustomPosterPrice(
    "A3",
    "Matte Art Sheet",
    "300 GSM",
    DEMO_SETTINGS.customPrinting
  );
  assert.equal(a3PackPrice, 299);

  const pack13x19 = customDesignSchema.safeParse({
    kind: "poster",
    isPackItem: true,
    imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    fileName: "sample.jpg",
    size: "13x19",
    finish: "Matte Art Sheet",
    sheetType: "Matte Art Sheet",
    gsm: "300 GSM",
    orientation: "portrait",
  });
  assert.equal(pack13x19.success, true);

  const p13x19 = calculateConfiguredCustomPosterPrice(
    "13x19",
    "Matte Art Sheet",
    "300 GSM",
    DEMO_SETTINGS.customPrinting
  );
  assert.equal(p13x19, 399);

  assert.equal(MAX_PACK_QTY, 36);
  assert.deepEqual(
    PACK_OFFERS.map((o) => [o.totalCount, o.paidCount]),
    [
      [7, 4],
      [10, 5],
      [18, 6],
      [36, 10],
    ]
  );
  assert.equal(calculatePackOfferPrice(PACK_OFFERS[0], 179), 4 * 179);
  assert.equal(calculatePackOfferPrice(PACK_OFFERS[3], 399), 10 * 399);
});

test("Pack discount in calculateCartTotals: complete pack applies discount, removing an item removes discount", () => {
  const packId = "pack_test_1";
  const completePack: CartItem[] = Array.from({ length: 7 }, (_, i) => ({
    ...makePosterItem(1, 179),
    key: `pack_item_${i}`,
    packId,
    packOfferId: "pack-7",
  }));

  const completeTotals = calculateCartTotals(completePack);
  assert.equal(completeTotals.subtotal, 7 * 179);
  assert.equal(completeTotals.bundleDiscount, 3 * 179);
  assert.equal(completeTotals.total, 4 * 179);
  assert.equal(completeTotals.bundleLabel, "Pack Offer (7 Posters · Pay 4)");

  // Remove 1 item from the pack -> incomplete pack -> discount must be 0
  const incompletePack = completePack.slice(0, 6);
  const incompleteTotals = calculateCartTotals(incompletePack);
  assert.equal(incompleteTotals.subtotal, 6 * 179);
  assert.equal(incompleteTotals.bundleDiscount, 0);
  assert.equal(incompleteTotals.bundleLabel, null);
  assert.equal(incompleteTotals.total, 6 * 179);
});

test("Your photos only mode: offers 1, 4 (pay 3), 7 (pay 4), 10 (pay 5), 18 (pay 6) and allows 1 & 4 checkout", () => {
  assert.equal(PHOTOS_ONLY_MIN_PACK_QTY, 1);
  assert.deepEqual(
    PHOTOS_ONLY_PACK_OFFERS.map((o) => [o.totalCount, o.paidCount]),
    [
      [1, 1],
      [4, 3],
      [7, 4],
      [10, 5],
      [18, 6],
    ]
  );

  const makePhotosOnlyItem = (idx: number, offerId: "photos-1" | "photos-4"): CartItem => ({
    ...makePosterItem(1, 179),
    key: `photos_${offerId}_${idx}`,
    packId: `pack_${offerId}`,
    packOfferId: offerId,
    customDesign: {
      kind: "poster",
      isPackItem: true,
      imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      fileName: `photo_${idx}.jpg`,
      size: "A4",
      finish: "Matte Art Sheet",
      sheetType: "Matte Art Sheet",
      gsm: "300 GSM",
      orientation: "portrait",
    },
  });

  // 1-poster Your photos only pack is allowed to checkout
  const oneTotals = calculateCartTotals([makePhotosOnlyItem(0, "photos-1")]);
  assert.equal(oneTotals.postersNeeded, 0);
  assert.equal(oneTotals.minOrderValueRemaining, 0);
  assert.equal(oneTotals.canCheckout, true);
  assert.equal(oneTotals.bundleDiscount, 0);
  assert.equal(oneTotals.subtotal, 179);

  // 4-poster (pay 3) Your photos only pack applies 1 free poster discount and allows checkout
  const fourTotals = calculateCartTotals(
    Array.from({ length: 4 }, (_, i) => makePhotosOnlyItem(i, "photos-4"))
  );
  assert.equal(fourTotals.postersNeeded, 0);
  assert.equal(fourTotals.canCheckout, true);
  assert.equal(fourTotals.subtotal, 4 * 179);
  assert.equal(fourTotals.bundleDiscount, 1 * 179);
  assert.equal(fourTotals.total, 3 * 179);

  // Standard poster without photos-only mode still enforces min 5 posters
  const regularFour = calculateCartTotals([makePosterItem(4, 179)]);
  assert.equal(regularFour.postersNeeded, 1);
  assert.equal(regularFour.canCheckout, false);
});
