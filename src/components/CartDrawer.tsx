"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Minus,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { FREE_SHIPPING_THRESHOLD, formatINR } from "@/lib/shared";
import { useCart } from "./CartProvider";
import { Badge, Button } from "./ui";

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    totals,
    updateQuantity,
    removeItem,
    toggleGlueDots,
    coupon,
    applyCouponCode,
    removeCoupon,
  } = useCart();

  const [codeInput, setCodeInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDrawerOpen, closeDrawer]);

  const progress = Math.min(
    100,
    Math.round(
      ((totals.freeShippingThreshold - totals.freeShippingRemaining) /
        Math.max(1, totals.freeShippingThreshold)) *
        100
    )
  );

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyCouponCode(codeInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCodeInput("");
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-[70] bg-primary/45"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            className="fixed inset-y-0 right-0 z-[80] w-full max-w-md bg-background border-l border-secondary flex flex-col shadow-elevated"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 h-16 border-b border-secondary bg-surface">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display font-bold text-lg text-primary">Your Bag</h2>
                <Badge variant="dark">{totals.itemCount}</Badge>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="rounded-lg p-1.5 text-muted hover:text-primary hover:bg-secondary/50 transition-colors"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free shipping meter */}
            <div className="px-5 py-3.5 bg-surface border-b border-secondary">
              <div className="flex items-center gap-2 text-xs font-medium mb-2">
                <Truck className="w-4 h-4 text-accent" />
                {totals.freeShippingRemaining === 0 && items.length > 0 ? (
                  <span className="text-[#111111] font-semibold">
                    Free Pan-India Express Shipping unlocked!
                  </span>
                ) : (
                  <span className="text-primary">
                    Add <strong>{formatINR(totals.freeShippingRemaining)}</strong> more for{" "}
                    <span className="text-accent font-semibold">FREE shipping</span>
                  </span>
                )}
              </div>
              <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${items.length === 0 ? 0 : progress}%` }}
                  className="h-full rounded-full bg-accent"
                />
              </div>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {items.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <p className="font-display font-bold text-xl">Your bag is empty</p>
                  <p className="text-sm text-muted max-w-xs mx-auto">
                    Start building your wall gallery or design a custom poster &amp; sticker pack.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
                    <Link
                      href="/shop"
                      onClick={closeDrawer}
                      className="rounded-xl px-5 py-2.5 bg-accent text-primary text-xs font-semibold hover:bg-accent-hover transition-colors"
                    >
                      Explore Drops
                    </Link>
                    <Link
                      href="/customize"
                      onClick={closeDrawer}
                      className="rounded-xl px-5 py-2.5 border border-secondary bg-surface text-primary text-xs font-semibold hover:border-primary transition-colors"
                    >
                      Custom Studio
                    </Link>
                  </div>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3.5 rounded-2xl border border-secondary bg-surface p-3.5"
                  >
                    <div className="relative h-24 w-20 shrink-0 rounded-xl bg-background border border-secondary overflow-hidden">
                      <img
                        src={item.customDesign?.imageUrl || item.image}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                      {item.customDesign && (
                        <span className="absolute top-1 left-1 rounded-md bg-accent text-primary text-[9px] font-semibold px-1.5 py-0.5">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={item.customDesign ? "/customize" : `/product/${item.slug}`}
                            onClick={closeDrawer}
                            className="font-display font-bold text-sm text-primary hover:text-primary line-clamp-1"
                          >
                            {item.title}
                          </Link>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            <span className="rounded-md bg-background border border-secondary px-1.5 py-0.5 text-[10px] font-medium text-primary">
                              Size: {item.selectedSize ?? item.variantLabel.split("·")[0]?.trim()}
                            </span>
                            <span className="rounded-md bg-background border border-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted">
                              {item.selectedFinish ?? "Matte"}
                            </span>
                          </div>
                          {item.customDesign?.caption && (
                            <p className="text-[11px] text-accent mt-0.5 truncate">
                              “{item.customDesign.caption}”
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          className="rounded-lg p-1 text-muted hover:text-primary hover:bg-background"
                          aria-label={`Remove ${item.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {item.type === "poster" && (
                        <label className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(item.addOnGlueDots)}
                            onChange={() => toggleGlueDots(item.key)}
                            className="accent-accent rounded"
                          />
                          Add wall glue dots (+₹29)
                        </label>
                      )}

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-secondary bg-background">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, item.quantity - 1)}
                            className="p-1.5 text-primary hover:bg-secondary/50 rounded-l-lg"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, item.quantity + 1)}
                            className="p-1.5 text-primary hover:bg-secondary/50 rounded-r-lg"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-display font-bold text-sm text-primary">
                          {formatINR(
                            (item.unitPrice + (item.addOnGlueDots ? 29 : 0)) * item.quantity
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {items.length > 0 && totals.postersNeeded > 0 && (
                <div className="rounded-xl p-3.5 bg-accent/20 border border-accent flex items-center gap-2.5 text-xs text-primary">
                  <Sparkles className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    Add <strong>{totals.postersNeeded} more poster(s)</strong> to meet the{" "}
                    <strong>5-poster minimum</strong> order requirement.
                  </span>
                </div>
              )}

              {items.length > 0 && totals.minOrderValueRemaining > 0 && (
                <div className="rounded-xl p-3.5 bg-surface border border-primary/25 flex items-center gap-2.5 text-xs text-primary">
                  <Sparkles className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    Add <strong>{formatINR(totals.minOrderValueRemaining)}</strong> more to reach
                    the <strong>₹199 minimum order value</strong>.
                  </span>
                </div>
              )}
            </div>

            {/* Footer totals & checkout */}
            {items.length > 0 && (
              <div className="border-t border-secondary bg-surface px-5 py-4 space-y-3">
                {coupon ? (
                  <div className="flex items-center justify-between rounded-xl bg-background border border-secondary px-3 py-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                      <Tag className="w-3.5 h-3.5 text-accent" />
                      {coupon.code} (-{formatINR(totals.couponDiscount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setCouponMsg(null);
                      }}
                      className="text-muted hover:text-primary underline text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="Coupon code (GENZ10)"
                      aria-label="Coupon code"
                      className="flex-1 rounded-xl bg-background border border-secondary px-3 py-2 text-xs uppercase focus:outline-none focus:border-primary"
                    />
                    <Button type="submit" variant="dark" size="sm">
                      Apply
                    </Button>
                  </form>
                )}
                {couponMsg && !coupon && (
                  <p className={`text-xs ${couponMsg.ok ? "text-[#111111]" : "text-accent"}`}>
                    {couponMsg.text}
                  </p>
                )}

                <div className="space-y-1.5 text-xs pt-1">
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
                  <div className="flex justify-between pt-2 border-t border-secondary font-display font-bold text-base text-primary">
                    <span>Total</span>
                    <span>{formatINR(totals.total)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/cart"
                    onClick={closeDrawer}
                    className="flex items-center justify-center rounded-xl py-3 border border-secondary bg-surface text-xs font-semibold text-primary hover:border-primary transition-colors"
                  >
                    View Bag
                  </Link>
                  {totals.canCheckout ? (
                    <Link
                      href="/checkout"
                      onClick={closeDrawer}
                      className="flex items-center justify-center gap-1.5 rounded-xl py-3 bg-accent text-primary text-xs font-semibold hover:bg-accent-hover transition-colors"
                    >
                      Checkout <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex items-center justify-center gap-1.5 rounded-xl py-3 bg-secondary text-muted text-xs font-semibold cursor-not-allowed"
                    >
                      Checkout Locked
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
