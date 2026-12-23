"use client";

import React from "react";
import { AlertCircle, Eye, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { formatINR, generateId, type StoreSettings } from "@/lib/shared";
import {
  Field,
  ImageUploadField,
  inputClass,
  SectionCard,
  ToggleRow,
} from "./SettingsUI";

interface TabProps {
  settings: StoreSettings;
  errors: Record<string, string>;
  onChange: (updater: (prev: StoreSettings) => StoreSettings) => void;
}

export function ShippingTab({ settings, errors, onChange }: TabProps) {
  const sh = settings.shipping;
  const setSh = (patch: Partial<typeof sh>) =>
    onChange((prev) => ({
      ...prev,
      shipping: { ...prev.shipping, ...patch },
    }));

  return (
    <div className="space-y-6">
      <SectionCard
        title="Shipping Charges & Free Delivery"
        subtitle="Used live in the Cart Drawer, Cart Page, Checkout, and server-side order totals."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            label="Standard Shipping Charge (₹)"
            required
            error={errors["shipping.standardShippingFee"]}
          >
            <input
              type="number"
              min={0}
              value={sh.standardShippingFee}
              onChange={(e) => setSh({ standardShippingFee: Math.max(0, Number(e.target.value)) })}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field
            label="Free Shipping Minimum Order (₹)"
            required
            error={errors["shipping.freeShippingThreshold"]}
          >
            <input
              type="number"
              min={0}
              disabled={!sh.freeShippingEnabled}
              value={sh.freeShippingThreshold}
              onChange={(e) => setSh({ freeShippingThreshold: Math.max(0, Number(e.target.value)) })}
              className={`${inputClass} font-mono disabled:opacity-50`}
            />
          </Field>
          <Field
            label="Minimum Poster Order Quantity"
            error={errors["shipping.minPosterOrderQty"]}
          >
            <input
              type="number"
              min={1}
              max={50}
              value={sh.minPosterOrderQty ?? 5}
              onChange={(e) =>
                setSh({ minPosterOrderQty: Math.max(1, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field
            label="Minimum Order Value (₹)"
            error={errors["shipping.minOrderValue"]}
          >
            <input
              type="number"
              min={0}
              value={sh.minOrderValue ?? 199}
              onChange={(e) =>
                setSh({ minOrderValue: Math.max(0, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
        </div>

        <ToggleRow
          label="Enable Free Shipping Above Minimum Order"
          description={
            sh.freeShippingEnabled
              ? `Orders of ${formatINR(sh.freeShippingThreshold)} or more get free shipping.`
              : "Free shipping is disabled; standard shipping applies to all orders."
          }
          checked={sh.freeShippingEnabled}
          onChange={(freeShippingEnabled) => setSh({ freeShippingEnabled })}
        />
      </SectionCard>

      <SectionCard
        title="Cash on Delivery (COD)"
        subtitle="Disabled by default to prevent fake COD orders. Enable only if your courier supports COD."
      >
        <ToggleRow
          label="Enable Cash on Delivery (COD)"
          description={
            sh.codEnabled
              ? `COD is active at checkout with a ${formatINR(sh.codFee)} handling fee.`
              : "COD is hidden at checkout (recommended for custom & prepaid print stores)."
          }
          checked={sh.codEnabled}
          onChange={(codEnabled) => setSh({ codEnabled })}
        />

        <Field
          label="COD Handling Fee (₹)"
          hint="Applied only when Cash on Delivery is enabled and selected."
          error={errors["shipping.codFee"]}
        >
          <input
            type="number"
            min={0}
            disabled={!sh.codEnabled}
            value={sh.codFee}
            onChange={(e) => setSh({ codFee: Math.max(0, Number(e.target.value)) })}
            className={`${inputClass} font-mono max-w-xs disabled:opacity-50`}
          />
        </Field>
      </SectionCard>

      <SectionCard
        title="Delivery Timelines & Coverage"
        subtitle="Displayed to customers on product pages, checkout, and shipping policy."
      >
        <div className="grid sm:grid-cols-3 gap-4">
          <Field
            label="Min Delivery Days"
            required
            error={errors["shipping.estimatedDeliveryMinDays"]}
          >
            <input
              type="number"
              min={1}
              max={30}
              value={sh.estimatedDeliveryMinDays}
              onChange={(e) =>
                setSh({ estimatedDeliveryMinDays: Math.max(1, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field
            label="Max Delivery Days"
            required
            error={errors["shipping.estimatedDeliveryMaxDays"]}
          >
            <input
              type="number"
              min={1}
              max={60}
              value={sh.estimatedDeliveryMaxDays}
              onChange={(e) =>
                setSh({ estimatedDeliveryMaxDays: Math.max(1, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field
            label="Order Processing Time"
            required
            error={errors["shipping.orderProcessingTime"]}
          >
            <input
              value={sh.orderProcessingTime}
              onChange={(e) => setSh({ orderProcessingTime: e.target.value })}
              className={inputClass}
              placeholder="24–48 business hours"
            />
          </Field>
        </div>
        <Field
          label="Delivery Locations"
          required
          error={errors["shipping.deliveryLocations"]}
        >
          <input
            value={sh.deliveryLocations}
            onChange={(e) => setSh({ deliveryLocations: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field
          label="Shipping & Packaging Instructions"
          error={errors["shipping.shippingInstructions"]}
        >
          <textarea
            rows={3}
            value={sh.shippingInstructions}
            onChange={(e) => setSh({ shippingInstructions: e.target.value })}
            className={inputClass}
          />
        </Field>
      </SectionCard>
    </div>
  );
}

export function PaymentTab({ settings, errors, onChange }: TabProps) {
  const p = settings.payment;
  const setP = (patch: Partial<typeof p>) =>
    onChange((prev) => ({
      ...prev,
      payment: { ...prev.payment, ...patch },
    }));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#FFD600] bg-[#FFD600]/15 p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
        <div className="text-xs text-[#111111] space-y-1">
          <p className="font-semibold">
            Demo Payment Mode — Manual Verification Only
          </p>
          <p>
            Use clearly labelled demo UPI details until verified business payment credentials are
            connected. Never store UPI PINs, banking passwords, or OTPs. Payments are never
            auto-confirmed from screenshots.
          </p>
        </div>
      </div>

      <SectionCard
        title="UPI & GPay Configuration"
        subtitle="Customers see these details at checkout and on custom request payment links."
      >
        <ToggleRow
          label="Enable UPI / GPay Payment"
          description="Show UPI ID and QR code at checkout."
          checked={p.upiEnabled}
          onChange={(upiEnabled) => setP({ upiEnabled })}
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Business UPI ID" required error={errors["payment.upiId"]}>
            <input
              value={p.upiId}
              onChange={(e) => setP({ upiId: e.target.value })}
              className={`${inputClass} font-mono`}
              placeholder="genzposters.demo@okicici"
            />
          </Field>
          <Field
            label="Business Account Holder Name"
            required
            error={errors["payment.accountHolderName"]}
          >
            <input
              value={p.accountHolderName}
              onChange={(e) => setP({ accountHolderName: e.target.value })}
              className={inputClass}
              placeholder="GENZ POSTERS STUDIO (DEMO)"
            />
          </Field>
        </div>

        <ImageUploadField
          label="GPay / UPI QR Code Image"
          value={p.gpayQrUrl}
          onChange={(gpayQrUrl) => setP({ gpayQrUrl })}
          hint="Upload your UPI QR PNG/JPG for checkout display"
          aspectNote="Square 1:1 recommended"
        />

        <Field
          label="Customer Payment Instructions"
          error={errors["payment.paymentInstructions"]}
        >
          <textarea
            rows={3}
            value={p.paymentInstructions}
            onChange={(e) => setP({ paymentInstructions: e.target.value })}
            className={inputClass}
          />
        </Field>
      </SectionCard>

      <SectionCard
        title="Verification & Safety Rules"
        subtitle="Private payment verification controls."
      >
        <ToggleRow
          label="Require Payment Screenshot Upload"
          description="Ask customers to attach a payment confirmation screenshot or UTR reference."
          checked={p.requirePaymentScreenshot}
          onChange={(requirePaymentScreenshot) => setP({ requirePaymentScreenshot })}
        />
        <ToggleRow
          label="Manual Seller Verification Required"
          description="Always require admin verification before marking any order or custom print as paid."
          checked={p.manualVerificationRequired}
          onChange={(manualVerificationRequired) => setP({ manualVerificationRequired })}
        />
        <ToggleRow
          label="Label Checkout Payment as Demo Mode"
          description="Keep clear demo labelling until live Razorpay/PhonePe/UPI gateway is connected."
          checked={p.isDemoPayment}
          onChange={(isDemoPayment) => setP({ isDemoPayment })}
        />
      </SectionCard>
    </div>
  );
}

export function StorefrontTab({ settings, errors, onChange }: TabProps) {
  const sf = settings.storefront;
  const setSf = (patch: Partial<typeof sf>) =>
    onChange((prev) => ({
      ...prev,
      storefront: { ...prev.storefront, ...patch },
    }));

  const syncAnnouncementWithRules = () => {
    const shippingPart = settings.shipping.freeShippingEnabled
      ? `Free Pan-India Shipping over ${formatINR(settings.shipping.freeShippingThreshold)}`
      : `Flat ${formatINR(settings.shipping.standardShippingFee)} Pan-India Shipping`;
    const bundlePart = sf.bundleOfferEnabled
      ? `Buy ${sf.bundleOfferMinQty}+ Posters & Save ${sf.bundleOfferDiscountPercent}%`
      : sf.promotionalMessage;
    const couponPart = sf.promoCouponCode.trim()
      ? `Use Code ${sf.promoCouponCode.trim().toUpperCase()}`
      : "";
    const text = [shippingPart, bundlePart, couponPart].filter(Boolean).join(" · ");
    setSf({ announcementText: text });
  };

  return (
    <div className="space-y-6">
      <SectionCard
        title="Announcement Ribbon & Promotions"
        subtitle="Keep announcement messages consistent with actual bundle & shipping thresholds."
      >
        <ToggleRow
          label="Show Top Announcement Bar"
          description="Display the promotional ribbon above the main navigation bar."
          checked={sf.announcementEnabled}
          onChange={(announcementEnabled) => setSf({ announcementEnabled })}
        />

        <Field
          label="Announcement Message"
          error={errors["storefront.announcementText"]}
        >
          <input
            value={sf.announcementText}
            onChange={(e) => setSf({ announcementText: e.target.value })}
            className={`${inputClass} font-mono text-xs`}
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-muted">
            Tip: Auto-sync builds the ribbon from your live Shipping, Bundle, and Coupon settings.
          </p>
          <button
            type="button"
            onClick={syncAnnouncementWithRules}
            className="rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold hover:border-ink transition-colors"
          >
            Sync Message with Rules
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Promotional Message" error={errors["storefront.promotionalMessage"]}>
            <input
              value={sf.promotionalMessage}
              onChange={(e) => setSf({ promotionalMessage: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Featured Coupon Code" error={errors["storefront.promoCouponCode"]}>
            <input
              value={sf.promoCouponCode}
              onChange={(e) => setSf({ promoCouponCode: e.target.value.toUpperCase() })}
              className={`${inputClass} font-mono uppercase`}
            />
          </Field>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-hairline">
          <div className="sm:col-span-3">
            <ToggleRow
              label="Enable Multi-Poster Bundle Discount"
              description="Automatically discounts posters in the cart when quantity reaches the threshold."
              checked={sf.bundleOfferEnabled}
              onChange={(bundleOfferEnabled) => setSf({ bundleOfferEnabled })}
            />
          </div>
          <Field label="Bundle Min Posters" error={errors["storefront.bundleOfferMinQty"]}>
            <input
              type="number"
              min={2}
              max={20}
              disabled={!sf.bundleOfferEnabled}
              value={sf.bundleOfferMinQty}
              onChange={(e) =>
                setSf({ bundleOfferMinQty: Math.max(2, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Bundle Discount (%)" error={errors["storefront.bundleOfferDiscountPercent"]}>
            <input
              type="number"
              min={0}
              max={80}
              disabled={!sf.bundleOfferEnabled}
              value={sf.bundleOfferDiscountPercent}
              onChange={(e) =>
                setSf({
                  bundleOfferDiscountPercent: Math.min(80, Math.max(0, Number(e.target.value))),
                })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="Hero Banner & Homepage Sections"
        subtitle="Customize homepage hero copy, featured collection, and floating widgets."
      >
        <ImageUploadField
          label="Hero Banner Artwork"
          value={sf.heroBannerImageUrl}
          onChange={(heroBannerImageUrl) =>
            setSf({ heroBannerImageUrl: heroBannerImageUrl || "/images/hero-wall.svg" })
          }
          hint="SVG, PNG, JPG, or WebP"
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Hero Heading" required error={errors["storefront.heroHeading"]}>
            <input
              value={sf.heroHeading}
              onChange={(e) => setSf({ heroHeading: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field
            label="Featured Collection Title"
            required
            error={errors["storefront.featuredCollectionTitle"]}
          >
            <input
              value={sf.featuredCollectionTitle}
              onChange={(e) => setSf({ featuredCollectionTitle: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Hero Description" required error={errors["storefront.heroDescription"]}>
          <textarea
            rows={2}
            value={sf.heroDescription}
            onChange={(e) => setSf({ heroDescription: e.target.value })}
            className={inputClass}
          />
        </Field>

        <Field
          label="Footer Copyright Text"
          required
          error={errors["storefront.footerCopyrightText"]}
        >
          <input
            value={sf.footerCopyrightText}
            onChange={(e) => setSf({ footerCopyrightText: e.target.value })}
            className={inputClass}
          />
        </Field>

        <div className="grid sm:grid-cols-2 gap-3">
          <ToggleRow
            label="Show Instagram Showcase Section"
            checked={sf.instagramSectionEnabled}
            onChange={(instagramSectionEnabled) => setSf({ instagramSectionEnabled })}
          />
          <ToggleRow
            label="Show Floating WhatsApp Button"
            checked={sf.whatsappButtonEnabled}
            onChange={(whatsappButtonEnabled) => setSf({ whatsappButtonEnabled })}
          />
        </div>

        <div className="rounded-xl border border-[#111111]/25 bg-[#111111]/5/70 p-3.5">
          <ToggleRow
            label="Store Maintenance Mode"
            description="Temporarily shows a maintenance notice on the storefront while you update products."
            checked={sf.maintenanceMode}
            onChange={(maintenanceMode) => setSf({ maintenanceMode })}
          />
        </div>
      </SectionCard>

      {/* Gallery Wall Images Manager */}
      <SectionCard
        title="Homepage Gallery Wall Images"
        subtitle="Manage the posters arranged in the homepage Gallery Wall section."
        badge={
          <button
            type="button"
            onClick={() =>
              setSf({
                galleryWallImages: [
                  ...(sf.galleryWallImages ?? []),
                  {
                    id: generateId("gw"),
                    src: "/images/poster-minimal.svg",
                    alt: "Gallery wall poster",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-ink text-white px-3 py-1.5 text-xs font-semibold hover:bg-accent hover:text-ink"
          >
            <Plus className="w-3.5 h-3.5" /> Add Tile
          </button>
        }
      >
        <div className="space-y-3">
          {(sf.galleryWallImages ?? []).map((tile) => (
            <div
              key={tile.id}
              className="rounded-xl border border-hairline bg-canvas/50 p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tile.src}
                alt={tile.alt}
                className="h-14 w-12 rounded-lg object-cover border border-hairline sm:col-span-2"
              />
              <input
                value={tile.src}
                onChange={(e) =>
                  setSf({
                    galleryWallImages: (sf.galleryWallImages ?? []).map((g) =>
                      g.id === tile.id ? { ...g, src: e.target.value } : g
                    ),
                  })
                }
                placeholder="/images/poster-ronin.svg"
                className={`${inputClass} font-mono text-xs sm:col-span-5`}
              />
              <input
                value={tile.alt}
                onChange={(e) =>
                  setSf({
                    galleryWallImages: (sf.galleryWallImages ?? []).map((g) =>
                      g.id === tile.id ? { ...g, alt: e.target.value } : g
                    ),
                  })
                }
                placeholder="Poster description"
                className={`${inputClass} sm:col-span-4`}
              />
              <button
                type="button"
                onClick={() =>
                  setSf({
                    galleryWallImages: (sf.galleryWallImages ?? []).filter(
                      (g) => g.id !== tile.id
                    ),
                  })
                }
                className="sm:col-span-1 text-ink-muted hover:text-[#111111] p-1.5 justify-self-end"
                aria-label="Remove gallery wall tile"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Genuine Customer Reviews Manager */}
      <SectionCard
        title="Homepage Customer Reviews"
        subtitle="Manage the genuine customer reviews displayed on the storefront homepage."
        badge={
          <button
            type="button"
            onClick={() =>
              setSf({
                featuredReviews: [
                  ...(sf.featuredReviews ?? []),
                  {
                    id: generateId("rev"),
                    authorName: "Customer Name",
                    rating: 5,
                    title: "Great print quality",
                    comment: "Clean matte finish and safe delivery.",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-ink text-white px-3 py-1.5 text-xs font-semibold hover:bg-accent hover:text-ink"
          >
            <Plus className="w-3.5 h-3.5" /> Add Review
          </button>
        }
      >
        <div className="space-y-3">
          {(sf.featuredReviews ?? []).map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-hairline bg-canvas/50 p-3.5 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <input
                  value={rev.authorName}
                  onChange={(e) =>
                    setSf({
                      featuredReviews: (sf.featuredReviews ?? []).map((r) =>
                        r.id === rev.id ? { ...r, authorName: e.target.value } : r
                      ),
                    })
                  }
                  placeholder="Customer Name"
                  className={`${inputClass} sm:col-span-4`}
                />
                <input
                  value={rev.title}
                  onChange={(e) =>
                    setSf({
                      featuredReviews: (sf.featuredReviews ?? []).map((r) =>
                        r.id === rev.id ? { ...r, title: e.target.value } : r
                      ),
                    })
                  }
                  placeholder="Review Title"
                  className={`${inputClass} sm:col-span-5`}
                />
                <select
                  value={rev.rating}
                  onChange={(e) =>
                    setSf({
                      featuredReviews: (sf.featuredReviews ?? []).map((r) =>
                        r.id === rev.id ? { ...r, rating: Number(e.target.value) } : r
                      ),
                    })
                  }
                  className={`${inputClass} sm:col-span-2`}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} ★
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setSf({
                      featuredReviews: (sf.featuredReviews ?? []).filter(
                        (r) => r.id !== rev.id
                      ),
                    })
                  }
                  className="sm:col-span-1 text-ink-muted hover:text-[#111111] p-1.5 justify-self-end"
                  aria-label="Remove review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={rev.comment}
                onChange={(e) =>
                  setSf({
                    featuredReviews: (sf.featuredReviews ?? []).map((r) =>
                      r.id === rev.id ? { ...r, comment: e.target.value } : r
                    ),
                  })
                }
                placeholder="Customer review comment..."
                className={inputClass}
              />
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Live Preview Before Saving */}
      <SectionCard
        title="Live Storefront Preview"
        subtitle="Preview how your announcement bar, hero copy, and footer appear before saving."
        badge={
          <span className="inline-flex items-center gap-1 rounded-full bg-ink text-white px-2.5 py-1 text-[10px] font-mono uppercase">
            <Eye className="w-3 h-3" /> Preview
          </span>
        }
      >
        <div className="rounded-xl border border-hairline overflow-hidden bg-[#FFFFFF]">
          {sf.announcementEnabled && (
            <div className="bg-[#111111] text-[#FFFFFF] px-3 py-2 text-center text-[11px] font-medium">
              {sf.announcementText || "Announcement message"}
            </div>
          )}
          {sf.maintenanceMode && (
            <div className="bg-[#FFD600]/20 text-[#111111] px-3 py-2 text-center text-xs font-semibold flex items-center justify-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" /> Maintenance Mode Active
            </div>
          )}
          <div className="p-5 grid sm:grid-cols-3 gap-4 items-center">
            <div className="sm:col-span-2 space-y-2">
              <p className="text-[10px] font-mono uppercase tracking-widest text-[#111111]">
                {settings.general.storeName} · {settings.general.tagline}
              </p>
              <h3 className="font-display font-bold text-xl text-[#111111] leading-tight">
                {sf.heroHeading}
              </h3>
              <p className="text-xs text-[#6B6B6B]">{sf.heroDescription}</p>
            </div>
            <div className="h-24 rounded-lg border border-[#E5E5E5] bg-white overflow-hidden flex items-center justify-center">
              {sf.heroBannerImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={sf.heroBannerImageUrl}
                  alt="Hero preview"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
          </div>
          <div className="bg-[#111111] text-[#FFFFFF]/70 px-4 py-2.5 text-[11px] flex flex-wrap justify-between gap-2">
            <span>{sf.footerCopyrightText}</span>
            <span>{settings.contact.supportEmail}</span>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
