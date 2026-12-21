"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  CreditCard,
  ImagePlus,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Smartphone,
  Trash2,
  Truck,
  UserCheck,
} from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  checkoutSchema,
  formatINR,
  INDIAN_STATES,
  type Order,
  type PaymentMethod,
} from "@/lib/shared";
import { useCart } from "@/components/CartProvider";
import { useAuth } from "@/components/AuthProvider";
import { useStoreSettings } from "@/components/SettingsProvider";
import { useToast } from "@/components/ToastProvider";
import { Badge, Button, buttonClasses, Input, Select, Textarea } from "@/components/ui";

export default function CheckoutPage() {
  const { items, coupon, getTotalsForPayment, clearCart } = useCart();
  const { user } = useAuth();
  const settings = useStoreSettings();
  const { showToast } = useToast();

  // Contact & Guest Checkout fields
  const [fullName, setFullName] = useState(user?.displayName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState(user?.phone ?? "");
  const [whatsappConsent, setWhatsappConsent] = useState(true);
  const [email, setEmail] = useState(user?.email ?? "");

  // Address fields
  const [line1, setLine1] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState<string>("Maharashtra");
  const [pinCode, setPinCode] = useState("");
  const [notes, setNotes] = useState("");

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("prepaid_upi");
  const [upiId, setUpiId] = useState("genzdemo@okicici");
  const [paymentScreenshot, setPaymentScreenshot] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const totals = getTotalsForPayment(paymentMethod);

  if (placedOrder) {
    const waStatus = placedOrder.whatsappNotificationStatus ?? "pending_manual";
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:py-20 text-center space-y-6">
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-card"
        >
          <CheckCircle2 className="w-9 h-9" />
        </motion.div>

        <div className="space-y-2">
          <Badge variant="dark">Order Placed · Payment Verification Pending</Badge>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-primary pt-1">
            Thank you for your order!
          </h1>
          <p className="text-sm font-mono font-semibold text-primary">
            Order ID: {placedOrder.orderNumber}
          </p>
          <p className="text-sm text-muted max-w-lg mx-auto">
            Thank you, <strong className="text-primary">{placedOrder.customerName}</strong>. All
            production, shipping, and delivery updates will be sent directly to your WhatsApp (
            <span className="font-mono text-primary">
              {placedOrder.shippingAddress.whatsappNumber}
            </span>
            ).
          </p>
        </div>

        <div className="rounded-2xl border border-secondary bg-surface p-5 sm:p-6 text-left text-sm space-y-4 shadow-subtle">
          <div className="flex items-center justify-between border-b border-secondary pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              Order Summary
            </span>
            <span className="font-display font-bold text-lg text-primary">
              {formatINR(placedOrder.total)}
            </span>
          </div>

          <div className="space-y-2 border-b border-secondary pb-3">
            {placedOrder.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                <span className="text-primary font-medium truncate">
                  {item.title} ({item.variantLabel}) × {item.quantity}
                </span>
                <span className="font-mono font-semibold shrink-0">
                  {formatINR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between text-xs text-muted pt-1">
              <span>Shipping</span>
              <span className="font-mono">
                {placedOrder.shippingFee === 0 ? "FREE" : formatINR(placedOrder.shippingFee)}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-background border border-secondary p-3 space-y-1">
              <p className="font-semibold text-primary">Payment Status</p>
              <p className="text-muted capitalize">
                {placedOrder.paymentMethod.replace("_", " ")} ·{" "}
                <strong className="text-amber-700 uppercase">
                  {placedOrder.paymentStatus === "pending"
                    ? "Pending Verification"
                    : placedOrder.paymentStatus}
                </strong>
              </p>
            </div>
            <div className="rounded-xl bg-background border border-secondary p-3 space-y-1">
              <p className="font-semibold text-primary flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                WhatsApp Notification Status
              </p>
              <p className="text-muted">
                {waStatus === "sent"
                  ? "Automatic confirmation dispatched via WhatsApp."
                  : waStatus === "disabled"
                  ? "WhatsApp notifications are currently paused by store settings."
                  : "Queued for manual WhatsApp confirmation by our team (Cloud API not configured)."}
              </p>
            </div>
          </div>

          <div className="space-y-1 text-xs text-muted pt-1">
            <p className="font-semibold text-primary">
              Delivering to: {placedOrder.shippingAddress.fullName} ·{" "}
              {placedOrder.shippingAddress.phone}
            </p>
            <p>
              {placedOrder.shippingAddress.line1}, {placedOrder.shippingAddress.area},{" "}
              {placedOrder.shippingAddress.city}, {placedOrder.shippingAddress.state} —{" "}
              {placedOrder.shippingAddress.pinCode}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/posters" className={buttonClasses({ variant: "primary", size: "lg" })}>
            Continue Shopping
          </Link>
          <Link href="/contact" className={buttonClasses({ variant: "outline", size: "lg" })}>
            Contact Support
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-4">
        <h1 className="font-display font-bold text-3xl">Your bag is empty</h1>
        <Link href="/posters" className={buttonClasses({ variant: "primary", size: "lg" })}>
          Browse Posters
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedWhatsapp = sameAsMobile ? phone : whatsappNumber;

    const payload = {
      shippingAddress: {
        fullName,
        email,
        phone,
        whatsappNumber: resolvedWhatsapp,
        line1,
        area,
        city,
        district,
        state,
        pinCode,
        country: "India",
      },
      paymentMethod,
      upiId: paymentMethod === "prepaid_upi" ? upiId : undefined,
      couponCode: coupon?.code,
      notes,
      whatsappConsent,
      items: items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        title: i.title,
        type: i.type,
        variantLabel: i.variantLabel,
        selectedSize: i.selectedSize,
        selectedFinish: i.selectedFinish,
        quantity: i.quantity,
        addOnGlueDots: i.addOnGlueDots,
        image: i.customDesign?.imageUrl || i.image,
        customDesign: i.customDesign,
      })),
    };

    const parsed = checkoutSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[issue.path.length - 1] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setFormError(parsed.error.issues[0]?.message ?? "Please check highlighted fields.");
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      // 1. Server-side validation, price verification & inventory check
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; order?: Order; error?: string };

      if (!res.ok || !data.order) {
        setFormError(data.error ?? "Order validation failed.");
        return;
      }

      // 2. Persist into active client service (local demo store / Firestore)
      const persisted = await getServices().orders.createOrder({
        userId: user?.uid,
        customerName: data.order.customerName,
        customerEmail: data.order.customerEmail,
        customerPhone: data.order.customerPhone,
        shippingAddress: data.order.shippingAddress,
        items: data.order.items,
        subtotal: data.order.subtotal,
        bundleDiscount: data.order.bundleDiscount,
        couponDiscount: data.order.couponDiscount,
        couponCode: data.order.couponCode,
        shippingFee: data.order.shippingFee,
        codFee: data.order.codFee,
        total: data.order.total,
        paymentMethod: data.order.paymentMethod,
        paymentStatus: data.order.paymentStatus,
        status: data.order.status,
        whatsappConsent: data.order.whatsappConsent,
        whatsappNotificationStatus: data.order.whatsappNotificationStatus,
        notes: data.order.notes,
      });

      setPlacedOrder(persisted);
      clearCart();
      showToast(`Order ${persisted.orderNumber} placed!`);
    } catch {
      setFormError("Could not place order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <div className="border-b border-secondary pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge variant="accent">
              <UserCheck className="w-3 h-3" /> Guest Checkout · No Account Required
            </Badge>
            <Badge variant="muted">Demo Payment Mode</Badge>
          </div>
          <h1 className="font-display font-bold text-4xl text-primary">Checkout</h1>
        </div>
        {!user && (
          <Link href="/account" className="text-xs font-medium text-muted hover:text-primary underline">
            Have an account? Sign in (optional)
          </Link>
        )}
      </div>

      <form onSubmit={handlePlaceOrder} noValidate className="grid lg:grid-cols-12 gap-10">
        {/* LEFT: GUEST SHIPPING FORM & DEMO PAYMENT */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Customer Details */}
          <div className="rounded-2xl border border-secondary bg-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">1. Contact Details</h2>
            <Input
              label="Customer Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={fieldErrors.fullName}
              placeholder="e.g. Aarav Mehta"
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Mobile Number"
                required
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (sameAsMobile) setWhatsappNumber(e.target.value);
                }}
                error={fieldErrors.phone}
                placeholder="+91 9876543210"
              />
              <div className="space-y-2">
                <Input
                  label="WhatsApp Number"
                  required
                  type="tel"
                  value={sameAsMobile ? phone : whatsappNumber}
                  disabled={sameAsMobile}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  error={fieldErrors.whatsappNumber}
                  placeholder="+91 9876543210"
                />
                <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameAsMobile}
                    onChange={(e) => {
                      setSameAsMobile(e.target.checked);
                      if (e.target.checked) setWhatsappNumber(phone);
                    }}
                    className="accent-accent rounded"
                  />
                  Same as mobile number
                </label>
              </div>
            </div>
            <Input
              label="Email Address (Optional)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              hint="Optional — receive an invoice copy if provided."
              placeholder="you@example.com"
            />
            <div className="rounded-xl border border-secondary bg-background p-3.5 space-y-1">
              <label className="flex items-start gap-2.5 text-xs text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={whatsappConsent}
                  onChange={(e) => setWhatsappConsent(e.target.checked)}
                  className="accent-accent mt-0.5 h-4 w-4 rounded shrink-0"
                />
                <span>
                  I consent to receive transactional order confirmation, printing, and delivery
                  updates via <strong>WhatsApp</strong> on the number provided above.
                </span>
              </label>
              {fieldErrors.whatsappConsent && (
                <p className="text-xs font-medium text-accent pl-6">
                  {fieldErrors.whatsappConsent}
                </p>
              )}
            </div>
          </div>

          {/* 2. Delivery Address */}
          <div className="rounded-2xl border border-secondary bg-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">2. Delivery Address</h2>
            <Input
              label="House Number & Street"
              required
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              error={fieldErrors.line1}
              placeholder="Flat 402, Skyview Residency, 12th Main Road"
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Area / Locality"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                error={fieldErrors.area}
                placeholder="Bandra West"
              />
              <Input
                label="City"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                error={fieldErrors.city}
                placeholder="Mumbai"
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <Input
                label="District"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                error={fieldErrors.district}
                placeholder="Mumbai Suburban"
              />
              <Select
                label="State"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                error={fieldErrors.state}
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
                inputMode="numeric"
                autoComplete="postal-code"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                error={fieldErrors.pinCode}
                placeholder="400050"
                maxLength={6}
              />
            </div>
            <Textarea
              label="Delivery Instructions (Optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Call before delivery, leave with security guard, etc."
              rows={2}
            />
          </div>

          {/* 3. Demo Payment Options */}
          <div className="rounded-2xl border border-secondary bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">3. Payment Method (Demo)</h2>
              <Badge variant="muted">No Real Charge</Badge>
            </div>
            <div className="space-y-3">
              {/* Demo UPI */}
              {settings.payment.upiEnabled && (
              <div
                className={`rounded-xl border transition-colors ${
                  paymentMethod === "prepaid_upi"
                    ? "border-primary bg-background"
                    : "border-secondary bg-surface"
                }`}
              >
                <label className="flex items-center justify-between p-4 cursor-pointer">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === "prepaid_upi"}
                      onChange={() => setPaymentMethod("prepaid_upi")}
                      className="accent-accent h-4 w-4"
                    />
                    <Smartphone className="w-5 h-5 text-accent" />
                    <div>
                      <p className="text-sm font-semibold text-primary">
                        {settings.payment.isDemoPayment ? "Demo " : ""}UPI (GPay / PhonePe / Paytm)
                      </p>
                      <p className="text-xs text-muted">
                        Pay to {settings.payment.accountHolderName} · Zero extra fee
                      </p>
                    </div>
                  </div>
                </label>

                {paymentMethod === "prepaid_upi" && (
                  <div className="px-4 pb-4 pt-3 border-t border-secondary/70 space-y-4">
                    <div className="grid sm:grid-cols-12 gap-4 items-center">
                      <div className="sm:col-span-8 space-y-2">
                        <div className="rounded-xl border border-secondary bg-surface p-3 text-xs space-y-1">
                          <p className="text-muted">Business UPI ID</p>
                          <p className="font-mono font-bold text-primary">{settings.payment.upiId}</p>
                          <p className="text-[11px] text-muted">{settings.payment.paymentInstructions}</p>
                        </div>
                        <Input
                          label="Your UPI ID (for reference)"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="yourname@okaxis"
                          hint={
                            settings.payment.isDemoPayment
                              ? "Demo mode — no real transaction is triggered."
                              : "Used for manual payment verification."
                          }
                        />
                      </div>
                      <div className="sm:col-span-4 rounded-xl border border-secondary bg-surface p-3 flex flex-col items-center text-center gap-1.5">
                        {settings.payment.gpayQrUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={settings.payment.gpayQrUrl}
                            alt="Business UPI QR"
                            className="h-24 w-24 object-contain"
                          />
                        ) : (
                          <QrCode className="w-10 h-10 text-primary" />
                        )}
                        <span className="text-[10px] font-semibold text-muted">
                          {settings.payment.isDemoPayment ? "Demo " : ""}GPay / UPI QR
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-dashed border-secondary bg-surface p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs">
                        <p className="font-semibold text-primary">
                          Payment Screenshot{" "}
                          {settings.payment.requirePaymentScreenshot
                            ? "(Required for Verification)"
                            : "(Optional)"}
                        </p>
                        <p className="text-[11px] text-muted">
                          Attach UPI payment screenshot for manual seller verification.
                        </p>
                      </div>
                      {paymentScreenshot ? (
                        <div className="flex items-center gap-2">
                          <img
                            src={paymentScreenshot}
                            alt="Payment screenshot preview"
                            className="h-10 w-10 rounded-lg object-cover border border-secondary"
                          />
                          <button
                            type="button"
                            onClick={() => setPaymentScreenshot(null)}
                            className="rounded-lg p-1.5 text-muted hover:text-accent"
                            aria-label="Remove payment screenshot"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="inline-flex items-center gap-1.5 rounded-xl border border-secondary bg-background px-3 py-2 text-xs font-semibold cursor-pointer hover:border-primary">
                          <ImagePlus className="w-3.5 h-3.5 text-accent" />
                          Upload Screenshot
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const reader = new FileReader();
                              reader.onload = () =>
                                setPaymentScreenshot(String(reader.result));
                              reader.readAsDataURL(f);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                )}
              </div>
              )}

              <label
                className={`flex items-center justify-between rounded-xl p-4 border cursor-pointer transition-colors ${
                  paymentMethod === "card"
                    ? "border-primary bg-background"
                    : "border-secondary bg-surface hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "card"}
                    onChange={() => setPaymentMethod("card")}
                    className="accent-accent h-4 w-4"
                  />
                  <CreditCard className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-primary">Demo Card Payment</p>
                    <p className="text-xs text-muted">Simulated prepaid card gateway</p>
                  </div>
                </div>
              </label>

              {settings.shipping.codEnabled && (
              <label
                className={`flex items-center justify-between rounded-xl p-4 border cursor-pointer transition-colors ${
                  paymentMethod === "cod"
                    ? "border-primary bg-background"
                    : "border-secondary bg-surface hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="accent-accent h-4 w-4"
                  />
                  <Truck className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-primary">
                      Cash on Delivery (COD)
                    </p>
                    <p className="text-xs text-muted">
                      +{formatINR(settings.shipping.codFee)} handling fee · Pay at doorstep
                    </p>
                  </div>
                </div>
              </label>
              )}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl p-3.5 border border-accent bg-accent/10 text-accent text-sm font-medium"
            >
              {formError}
            </div>
          )}
        </div>

        {/* RIGHT: ORDER SUMMARY */}
        <div className="lg:col-span-5 rounded-2xl border border-secondary bg-surface p-6 space-y-5 h-fit shadow-subtle">
          <h2 className="font-display font-bold text-xl border-b border-secondary pb-3">
            Order Summary ({totals.itemCount} items)
          </h2>

          <div className="max-h-80 overflow-y-auto space-y-3 pr-1">
            {items.map((item) => (
              <div key={item.key} className="flex gap-3 text-xs">
                <img
                  src={item.customDesign?.imageUrl || item.image}
                  alt={item.title}
                  className="h-16 w-12 rounded-lg object-cover border border-secondary shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-primary truncate">{item.title}</p>
                  <p className="text-[11px] text-muted">
                    Size: {item.selectedSize ?? "Standard"} · {item.selectedFinish ?? "Matte"}
                  </p>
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
            Place Demo Order · {formatINR(totals.total)}
          </Button>
          <p className="text-xs text-muted flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            Server-validated pricing &amp; inventory · No real payment charged.
          </p>
        </div>
      </form>
    </div>
  );
}
