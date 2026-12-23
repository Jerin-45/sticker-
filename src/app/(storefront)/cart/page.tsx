"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, Sparkles, Tag, Trash2, Truck } from "lucide-react";
import { formatINR } from "@/lib/shared";
import { useCart } from "@/components/CartProvider";
import { Button, buttonClasses } from "@/components/ui";

export default function CartPage() {
  const {
    items,
    totals,
    coupon,
    updateQuantity,
    removeItem,
    toggleGlueDots,
    applyCouponCode,
    removeCoupon,
  } = useCart();

  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyCouponCode(code);
    setMsg(res.message);
    if (res.ok) setCode("");
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Your Bag</p>
        <h1 className="font-display font-bold text-4xl text-primary">Nothing hung yet.</h1>
        <p className="text-muted">
          Explore our 300 GSM wall posters, die-cut vinyl stickers, or design your own custom print.
        </p>
        <div className="flex flex-wrap gap-3 justify-center pt-2">
          <Link href="/shop" className={buttonClasses({ variant: "primary", size: "lg" })}>
            Shop Drops
          </Link>
          <Link href="/customize" className={buttonClasses({ variant: "outline", size: "lg" })}>
            Open Custom Studio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <div className="border-b border-secondary pb-6 mb-8 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1">
            Review Order
          </p>
          <h1 className="font-display font-bold text-4xl text-primary">
            Shopping Bag ({totals.itemCount})
          </h1>
        </div>
        <Link href="/shop" className="text-xs font-semibold underline hover:text-primary">
          Continue Shopping
        </Link>
      </div>

      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => (
            <div
              key={item.key}
              className="flex flex-col sm:flex-row gap-5 rounded-2xl border border-secondary bg-surface p-4 sm:p-5"
            >
              <div className="relative h-32 w-24 shrink-0 rounded-xl bg-background border border-secondary overflow-hidden">
                <img
                  src={item.customDesign?.imageUrl || item.image}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
                {item.customDesign && (
                  <span className="absolute top-1.5 left-1.5 rounded-md bg-accent text-primary text-[9px] font-semibold px-1.5 py-0.5">
                    Custom
                  </span>
                )}
              </div>

              <div className="flex-1 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      href={item.customDesign ? "/customize" : `/product/${item.slug}`}
                      className="font-display font-bold text-lg text-primary hover:text-primary"
                    >
                      {item.title}
                    </Link>
                    <div className="flex flex-wrap gap-2 mt-1.5">
                      <span className="rounded-lg bg-background border border-secondary px-2.5 py-0.5 text-xs font-medium text-primary">
                        Size: {item.selectedSize ?? item.variantLabel.split("·")[0]?.trim()}
                      </span>
                      <span className="rounded-lg bg-background border border-secondary px-2.5 py-0.5 text-xs font-medium text-muted">
                        Finish: {item.selectedFinish ?? "Matte"}
                      </span>
                    </div>
                    {item.customDesign?.caption && (
                      <p className="text-xs text-accent mt-1">
                        Caption: “{item.customDesign.caption}”
                      </p>
                    )}
                    {item.type === "poster" && (
                      <label className="mt-2 inline-flex items-center gap-2 text-xs text-muted cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(item.addOnGlueDots)}
                          onChange={() => toggleGlueDots(item.key)}
                          className="accent-accent rounded"
                        />
                        Include 100 damage-free wall glue dots (+₹29/ea)
                      </label>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    className="rounded-lg p-1.5 text-muted hover:text-primary hover:bg-background"
                    aria-label={`Remove ${item.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center rounded-xl border border-secondary bg-background">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      className="p-2 hover:bg-secondary/50 rounded-l-xl"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      className="p-2 hover:bg-secondary/50 rounded-r-xl"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="font-display font-bold text-lg text-primary">
                    {formatINR((item.unitPrice + (item.addOnGlueDots ? 29 : 0)) * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4 rounded-2xl border border-secondary bg-surface p-6 space-y-5 h-fit shadow-subtle">
          <h2 className="font-display font-bold text-xl border-b border-secondary pb-3">
            Order Summary
          </h2>

          {/* Free Delivery Progress Indicator */}
          <div className="rounded-xl border border-secondary bg-background p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-primary">
              <Truck className="w-4 h-4 text-primary shrink-0" />
              {totals.freeShippingRemaining === 0 ? (
                <span className="font-semibold">Free delivery unlocked (₹{totals.freeShippingThreshold}+)!</span>
              ) : (
                <span>
                  Add <strong>{formatINR(totals.freeShippingRemaining)}</strong> more for{" "}
                  <strong>FREE delivery</strong> (₹{totals.freeShippingThreshold}+)
                </span>
              )}
            </div>
            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((totals.freeShippingThreshold - totals.freeShippingRemaining) /
                        Math.max(1, totals.freeShippingThreshold)) *
                        100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>

          {totals.postersNeeded > 0 && (
            <div className="rounded-xl p-3.5 bg-accent/20 border border-accent flex items-center gap-2 text-xs text-primary">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <span>
                Add <strong>{totals.postersNeeded} more poster(s)</strong> to meet the{" "}
                <strong>5-poster minimum</strong> order requirement.
              </span>
            </div>
          )}

          {totals.minOrderValueRemaining > 0 && (
            <div className="rounded-xl p-3.5 bg-surface-subtle border border-primary/25 flex items-center gap-2 text-xs text-primary">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <span>
                Add <strong>{formatINR(totals.minOrderValueRemaining)}</strong> more to meet the{" "}
                <strong>₹199 minimum order value</strong>.
              </span>
            </div>
          )}

          {coupon ? (
            <div className="flex items-center justify-between rounded-xl bg-primary text-surface px-3.5 py-2.5 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-accent" /> {coupon.code}
              </span>
              <button type="button" onClick={removeCoupon} className="underline text-surface/80">
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleCoupon} className="space-y-2">
              <div className="flex gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Enter coupon code (GENZ10)"
                  aria-label="Coupon code"
                  className="flex-1 rounded-xl border border-secondary bg-background px-3 py-2 text-xs uppercase focus:outline-none focus:border-primary"
                />
                <Button type="submit" variant="dark" size="sm">
                  Apply
                </Button>
              </div>
              {msg && <p className="text-xs text-accent">{msg}</p>}
            </form>
          )}

          <div className="space-y-2 text-sm pt-2 border-t border-secondary">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="font-medium text-primary">{formatINR(totals.subtotal)}</span>
            </div>
            {totals.bundleDiscount > 0 && (
              <div className="flex justify-between text-[#111111] font-medium">
                <span>{totals.bundleLabel}</span>
                <span>-{formatINR(totals.bundleDiscount)}</span>
              </div>
            )}
            {totals.couponDiscount > 0 && (
              <div className="flex justify-between text-[#111111] font-medium">
                <span>Coupon ({totals.couponCode})</span>
                <span>-{formatINR(totals.couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <span>Shipping</span>
              <span className="font-medium text-primary">
                {totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-secondary font-display font-bold text-xl text-primary">
              <span>Total</span>
              <span>{formatINR(totals.total)}</span>
            </div>
          </div>

          {totals.canCheckout ? (
            <Link
              href="/checkout"
              className={buttonClasses({ variant: "primary", size: "lg", fullWidth: true })}
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <Button type="button" variant="secondary" size="lg" fullWidth disabled>
              Meet Order Minimums to Checkout
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
