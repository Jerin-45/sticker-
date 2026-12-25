"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getServices } from "@/lib/firebase";
import {
  calculateCartTotals,
  type CartItem,
  type CartTotals,
  type Coupon,
  type PaymentMethod,
} from "@/lib/shared";
import { useStoreSettings } from "./SettingsProvider";

const CART_KEY = "genz_posters_cart_v1";
const WISHLIST_KEY = "genz_posters_wishlist_v1";

interface CartContextValue {
  items: CartItem[];
  wishlist: string[];
  coupon: Coupon | null;
  isDrawerOpen: boolean;
  totals: CartTotals;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem, openAfter?: boolean) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  toggleGlueDots: (key: string) => void;
  clearCart: () => void;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  getTotalsForPayment: (paymentMethod: PaymentMethod) => CartTotals;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const settings = useStoreSettings();
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem(CART_KEY);
      if (savedCart) setItems(JSON.parse(savedCart) as CartItem[]);
      const savedWish = window.localStorage.getItem(WISHLIST_KEY);
      if (savedWish) setWishlist(JSON.parse(savedWish) as string[]);
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, hydrated]);

  const totals = useMemo(
    () =>
      calculateCartTotals(items, {
        coupon,
        freeShippingEnabled: settings.shipping.freeShippingEnabled,
        freeShippingThreshold: settings.shipping.freeShippingThreshold,
        standardShippingFee: settings.shipping.standardShippingFee,
        codFeeAmount: settings.shipping.codFee,
        minPosterOrderQty: settings.shipping.minPosterOrderQty,
        minOrderValue: settings.shipping.minOrderValue,
        bundleOfferEnabled: settings.storefront.bundleOfferEnabled,
        bundleOfferMinQty: settings.storefront.bundleOfferMinQty,
        bundleOfferDiscountPercent: settings.storefront.bundleOfferDiscountPercent,
      }),
    [items, coupon, settings]
  );

  const getTotalsForPayment = useCallback(
    (paymentMethod: PaymentMethod) =>
      calculateCartTotals(items, {
        coupon,
        paymentMethod,
        freeShippingEnabled: settings.shipping.freeShippingEnabled,
        freeShippingThreshold: settings.shipping.freeShippingThreshold,
        standardShippingFee: settings.shipping.standardShippingFee,
        codFeeAmount: settings.shipping.codFee,
        minPosterOrderQty: settings.shipping.minPosterOrderQty,
        minOrderValue: settings.shipping.minOrderValue,
        bundleOfferEnabled: settings.storefront.bundleOfferEnabled,
        bundleOfferMinQty: settings.storefront.bundleOfferMinQty,
        bundleOfferDiscountPercent: settings.storefront.bundleOfferDiscountPercent,
      }),
    [items, coupon, settings]
  );

  const addItem = useCallback((incoming: CartItem, openAfter = true) => {
    if (!incoming.productId || incoming.quantity <= 0 || incoming.unitPrice < 0) {
      return;
    }
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.key === incoming.key);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: next[idx].quantity + incoming.quantity,
        };
        return next;
      }
      return [...prev, incoming];
    });
    if (openAfter) setIsDrawerOpen(true);
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity } : i)));
  }, []);

  const toggleGlueDots = useCallback((key: string) => {
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, addOnGlueDots: !i.addOnGlueDots } : i))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const applyCouponCode = useCallback(
    async (code: string) => {
      const services = getServices();
      const cleaned = code.trim().toUpperCase();
      if (!cleaned) return { ok: false, message: "Enter a coupon code." };
      const found = await services.coupons.validateCoupon(
        cleaned,
        totals.subtotal
      );
      if (!found) {
        return {
          ok: false,
          message:
            totals.subtotal < 199
              ? "Minimum ₹199 order required to apply GENZ10."
              : "Code invalid, expired, or minimum order not met. Try GENZ10.",
        };
      }
      setCoupon(found);
      return { ok: true, message: `Coupon ${found.code} applied!` };
    },
    [totals.subtotal]
  );

  const removeCoupon = useCallback(() => setCoupon(null), []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        wishlist,
        coupon,
        isDrawerOpen,
        totals,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addItem,
        removeItem,
        updateQuantity,
        toggleGlueDots,
        clearCart,
        applyCouponCode,
        removeCoupon,
        toggleWishlist,
        isWishlisted,
        getTotalsForPayment,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
