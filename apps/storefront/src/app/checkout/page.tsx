"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Truck,
} from "lucide-react";
import { getServices } from "@genz/firebase";
import {
  checkoutSchema,
  formatINR,
  INDIAN_STATES,
  type Order,
  type PaymentMethod,
} from "@genz/shared";
import { useCart } from "@/components/CartProvider";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { Button, buttonClasses, Input, Select, Textarea } from "@/components/ui";

export default function CheckoutPage() {
  const { items, coupon, getTotalsForPayment, clearCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.displayName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState<string>("Maharashtra");
  const [pinCode, setPinCode] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("prepaid_upi");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const totals = getTotalsForPayment(paymentMethod);

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-white shadow-card">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Order Confirmed (Demo Mode)
          </p>
          <h1 className="font-display font-bold text-4xl text-primary">
            Thanks, {placedOrder.customerName.split(" ")[0]}!
          </h1>
          <p className="text-sm text-muted">
            Order <strong className="text-primary">{placedOrder.orderNumber}</strong> is now in our
            print queue. Total payable:{" "}
            <strong className="text-primary">{formatINR(placedOrder.total)}</strong>.
          </p>
        </div>

        <div className="rounded-2xl border border-secondary bg-surface p-6 text-left text-sm space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Shipping To
          </p>
          <p className="font-semibold text-primary">{placedOrder.shippingAddress.fullName}</p>
          <p className="text-muted">
            {placedOrder.shippingAddress.line1}
            {placedOrder.shippingAddress.line2 ? `, ${placedOrder.shippingAddress.line2}` : ""}
          </p>
          <p className="text-muted">
            {placedOrder.shippingAddress.city}, {placedOrder.shippingAddress.state} —{" "}
            {placedOrder.shippingAddress.pinCode}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/account" className={buttonClasses({ variant: "primary", size: "lg" })}>
            View Order History
          </Link>
          <Link href="/shop" className={buttonClasses({ variant: "outline", size: "lg" })}>
            Keep Exploring
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-4">
        <h1 className="font-display font-bold text-3xl">Your bag is empty</h1>
        <Link href="/shop" className={buttonClasses({ variant: "primary", size: "lg" })}>
          Browse Catalog
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = checkoutSchema.safeParse({
      shippingAddress: {
        fullName,
        email,
        phone,
        line1,
        line2,
        city,
        state,
        pinCode,
        country: "India",
      },
      paymentMethod,
      couponCode: coupon?.code,
      notes,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your shipping details.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const order = await getServices().orders.createOrder({
        userId: user?.uid,
        customerName: parsed.data.shippingAddress.fullName,
        customerEmail: parsed.data.shippingAddress.email,
        customerPhone: parsed.data.shippingAddress.phone,
        shippingAddress: parsed.data.shippingAddress,
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          title: i.title,
          type: i.type,
          variantLabel: i.variantLabel,
          unitPrice: i.unitPrice + (i.addOnGlueDots ? 29 : 0),
          quantity: i.quantity,
          image: i.customDesign?.imageUrl || i.image,
          customDesign: i.customDesign,
        })),
        subtotal: totals.subtotal,
        bundleDiscount: totals.bundleDiscount,
        couponDiscount: totals.couponDiscount,
        couponCode: totals.couponCode ?? undefined,
        shippingFee: totals.shippingFee,
        codFee: totals.codFee,
        total: totals.total,
        paymentMethod,
        paymentStatus: paymentMethod === "cod" ? "pending" : "paid",
        status: "confirmed",
        notes: parsed.data.notes,
      });
      setPlacedOrder(order);
      clearCart();
      showToast(`Order ${order.orderNumber} placed!`);
    } catch {
      setError("Could not place order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <div className="border-b border-secondary pb-6 mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1">
          Secure Checkout · Demo Mode
        </p>
        <h1 className="font-display font-bold text-4xl text-primary">Complete Your Order</h1>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          <div className="rounded-2xl border border-secondary bg-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">1. Shipping Address</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Mehta"
              />
              <Input
                label="Phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
              />
            </div>
            <Input
              label="Email Address"
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="For order & tracking updates"
            />
            <Input
              label="Address Line 1"
              required
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              placeholder="House No., Building, Street"
            />
            <Input
              label="Landmark / Apartment"
              value={line2}
              onChange={(e) => setLine2(e.target.value)}
              placeholder="Optional"
            />
            <div className="grid sm:grid-cols-3 gap-4">
              <Input
                label="City"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
              />
              <Select
                label="State"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
              <Input
                label="PIN Code"
                required
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="400050"
                maxLength={6}
              />
            </div>
            <Textarea
              label="Delivery / Print Note"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional instructions"
              rows={2}
            />
          </div>

          <div className="rounded-2xl border border-secondary bg-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">2. Payment Method</h2>
            <div className="space-y-3">
              {[
                {
                  id: "prepaid_upi" as PaymentMethod,
                  title: "UPI (GPay / PhonePe / Paytm)",
                  desc: "Instant confirmation · No extra fee",
                  icon: Smartphone,
                },
                {
                  id: "card" as PaymentMethod,
                  title: "Credit / Debit Card",
                  desc: "Simulated prepaid gateway in demo mode",
                  icon: CreditCard,
                },
                {
                  id: "cod" as PaymentMethod,
                  title: "Cash on Delivery (COD)",
                  desc: "+₹49 handling fee · Pay at doorstep",
                  icon: Truck,
                },
              ].map((m) => (
                <label
                  key={m.id}
                  className={`flex items-center justify-between rounded-xl p-4 border cursor-pointer transition-colors ${
                    paymentMethod === m.id
                      ? "border-primary bg-background"
                      : "border-secondary bg-surface hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === m.id}
                      onChange={() => setPaymentMethod(m.id)}
                      className="accent-accent h-4 w-4"
                    />
                    <m.icon className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-sm font-semibold text-primary">{m.title}</p>
                      <p className="text-xs text-muted">{m.desc}</p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl p-3.5 border border-accent bg-accent/10 text-accent text-sm font-medium"
            >
              {error}
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 rounded-2xl border border-secondary bg-surface p-6 space-y-5 h-fit shadow-subtle">
          <h2 className="font-display font-bold text-xl border-b border-secondary pb-3">
            In Your Box ({totals.itemCount})
          </h2>

          <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
            {items.map((item) => (
              <div key={item.key} className="flex gap-3 text-xs">
                <img
                  src={item.customDesign?.imageUrl || item.image}
                  alt={item.title}
                  className="h-16 w-12 rounded-lg object-cover border border-secondary shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-primary truncate">{item.title}</p>
                  <p className="text-[11px] text-muted">{item.variantLabel}</p>
                  <p className="text-[11px] text-muted">Qty: {item.quantity}</p>
                </div>
                <span className="font-semibold text-primary shrink-0">
                  {formatINR((item.unitPrice + (item.addOnGlueDots ? 29 : 0)) * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm pt-4 border-t border-secondary">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="font-medium text-primary">{formatINR(totals.subtotal)}</span>
            </div>
            {totals.bundleDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>{totals.bundleLabel}</span>
                <span>-{formatINR(totals.bundleDiscount)}</span>
              </div>
            )}
            {totals.couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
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
            {totals.codFee > 0 && (
              <div className="flex justify-between text-muted">
                <span>COD Handling</span>
                <span className="font-medium text-primary">{formatINR(totals.codFee)}</span>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-secondary font-display font-bold text-2xl text-primary">
              <span>Total</span>
              <span>{formatINR(totals.total)}</span>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
          >
            Place Order · {formatINR(totals.total)}
          </Button>
          <p className="text-xs text-muted flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            Demo Checkout — No real payment is charged.
          </p>
        </div>
      </form>
    </div>
  );
}
