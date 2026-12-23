"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  CreditCard,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Truck,
  UserCheck,
} from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  checkoutSchema,
  formatINR,
  generateId,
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("razorpay");
  const idempotencyKeyRef = useRef<string>(generateId("idem"));
  const [paymentFailedMsg, setPaymentFailedMsg] = useState<string | null>(null);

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
          className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#FFD600] text-[#111111] shadow-card"
        >
          <CheckCircle2 className="w-9 h-9" />
        </motion.div>

        <div className="space-y-2">
          <Badge variant="dark">
            {placedOrder.paymentStatus === "paid"
              ? "Payment Verified · Order Confirmed"
              : "Order Placed · Pending Collection"}
          </Badge>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-primary pt-1">
            Thank you for your order!
          </h1>
          <p className="text-sm font-mono font-semibold text-primary">
            Order ID: {placedOrder.orderNumber}
          </p>
          {placedOrder.razorpayPaymentId && (
            <p className="text-xs font-mono text-muted">
              Razorpay Payment ID: {placedOrder.razorpayPaymentId}
            </p>
          )}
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
                <strong className="text-[#111111] uppercase">
                  {placedOrder.paymentStatus === "pending"
                    ? "Pending Verification"
                    : placedOrder.paymentStatus}
                </strong>
              </p>
            </div>
            <div className="rounded-xl bg-background border border-secondary p-3 space-y-1">
              <p className="font-semibold text-primary flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-[#111111]" />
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
      couponCode: coupon?.code,
      notes,
      idempotencyKey: idempotencyKeyRef.current,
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
        pieceCount: i.pieceCount,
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
    setPaymentFailedMsg(null);
    setSubmitting(true);

    try {
      if (paymentMethod === "razorpay") {
        const createRes = await fetch("/api/razorpay/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const createData = (await createRes.json()) as {
          ok?: boolean;
          order?: Order;
          razorpayOrderId?: string;
          amountPaise?: number;
          currency?: string;
          keyId?: string;
          error?: string;
        };

        if (!createRes.ok || !createData.order || !createData.razorpayOrderId || !createData.keyId) {
          setFormError(createData.error ?? "Unable to initialize Razorpay order.");
          setSubmitting(false);
          return;
        }

        const RazorpayCtor = (
          window as unknown as {
            Razorpay?: new (opts: Record<string, unknown>) => {
              open: () => void;
              on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
            };
          }
        ).Razorpay;

        if (!RazorpayCtor) {
          setFormError("Razorpay Checkout script is still loading. Please try again.");
          setSubmitting(false);
          return;
        }

        const serverOrder = createData.order;
        const rzp = new RazorpayCtor({
          key: createData.keyId,
          amount: createData.amountPaise,
          currency: createData.currency ?? "INR",
          name: settings.general.storeName || "GENZ POSTERS",
          description: `Order ${serverOrder.orderNumber}`,
          order_id: createData.razorpayOrderId,
          prefill: {
            name: fullName,
            email: email || undefined,
            contact: resolvedWhatsapp,
          },
          theme: { color: "#FFD600" },
          handler: async (rpResponse: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verifyRes = await fetch("/api/razorpay/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: serverOrder.id,
                  ...rpResponse,
                }),
              });
              const verifyData = (await verifyRes.json()) as {
                ok?: boolean;
                order?: Order;
                error?: string;
              };
              if (!verifyRes.ok || !verifyData.order) {
                setPaymentFailedMsg(
                  verifyData.error ?? "Payment signature verification failed. Please retry."
                );
                setSubmitting(false);
                return;
              }
              const persisted = await getServices().orders.createOrder({
                userId: user?.uid,
                customerName: verifyData.order.customerName,
                customerEmail: verifyData.order.customerEmail,
                customerPhone: verifyData.order.customerPhone,
                shippingAddress: verifyData.order.shippingAddress,
                items: verifyData.order.items,
                subtotal: verifyData.order.subtotal,
                bundleDiscount: verifyData.order.bundleDiscount,
                couponDiscount: verifyData.order.couponDiscount,
                couponCode: verifyData.order.couponCode,
                shippingFee: verifyData.order.shippingFee,
                codFee: verifyData.order.codFee,
                total: verifyData.order.total,
                paymentMethod: "razorpay",
                paymentStatus: "paid",
                status: "confirmed",
                razorpayOrderId: verifyData.order.razorpayOrderId,
                razorpayPaymentId: verifyData.order.razorpayPaymentId,
                razorpaySignatureVerified: true,
                paymentCaptured: true,
                whatsappConsent: verifyData.order.whatsappConsent,
                whatsappNotificationStatus: verifyData.order.whatsappNotificationStatus,
                notes: verifyData.order.notes,
              });
              setPlacedOrder(persisted);
              clearCart();
              showToast(`Payment verified! Order ${persisted.orderNumber} confirmed.`);
            } catch {
              setPaymentFailedMsg("Unable to verify payment. Please contact support or retry.");
            } finally {
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: async () => {
              await fetch("/api/razorpay/failure", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: serverOrder.id,
                  razorpayOrderId: createData.razorpayOrderId,
                  reason: "Customer closed Razorpay Checkout before completing payment.",
                }),
              }).catch(() => {});
              idempotencyKeyRef.current = generateId("idem");
              setPaymentFailedMsg("Payment was not completed. You can retry below.");
              setSubmitting(false);
            },
          },
        });

        rzp.on("payment.failed", async (resp) => {
          const reason = resp.error?.description || "Payment failed in Razorpay.";
          await fetch("/api/razorpay/failure", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: serverOrder.id,
              razorpayOrderId: createData.razorpayOrderId,
              reason,
            }),
          }).catch(() => {});
          idempotencyKeyRef.current = generateId("idem");
          setPaymentFailedMsg(`${reason} Please retry your payment.`);
          setSubmitting(false);
        });

        rzp.open();
        return;
      }

      // COD flow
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
      if (paymentMethod !== "razorpay") {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="border-b border-secondary pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge variant="accent">
              <UserCheck className="w-3 h-3" /> Guest Checkout · No Account Required
            </Badge>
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

          {/* 3. Razorpay Standard Checkout */}
          <div className="rounded-2xl border border-secondary bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">3. Payment Method</h2>
              <Badge variant="muted">Razorpay Secured</Badge>
            </div>
            <div className="space-y-3">
              <label
                className={`flex items-center justify-between rounded-xl p-4 border cursor-pointer transition-colors ${
                  paymentMethod === "razorpay"
                    ? "border-primary bg-background"
                    : "border-secondary bg-surface hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "razorpay"}
                    onChange={() => setPaymentMethod("razorpay")}
                    className="accent-accent h-4 w-4"
                  />
                  <CreditCard className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-primary">
                      Razorpay Standard Checkout (UPI, Cards, Netbanking, Wallets)
                    </p>
                    <p className="text-xs text-muted">
                      Instant server-verified payment capture · Zero extra fee
                    </p>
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

          {paymentFailedMsg && (
            <div
              role="alert"
              className="rounded-xl p-4 border border-primary bg-accent/15 text-primary text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3"
            >
              <span>{paymentFailedMsg}</span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent text-primary px-3.5 py-2 text-xs font-bold hover:bg-accent-hover"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry Payment
              </button>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-xl p-3.5 border border-primary bg-surface-subtle text-primary text-sm font-medium"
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

          {!totals.canCheckout && (
            <div className="rounded-xl p-4 border border-accent bg-accent/15 text-xs text-primary space-y-1.5">
              {totals.postersNeeded > 0 && (
                <p>
                  Minimum poster order is <strong>5 posters</strong>. Please add{" "}
                  <strong>{totals.postersNeeded} more poster(s)</strong>.
                </p>
              )}
              {totals.minOrderValueRemaining > 0 && (
                <p>
                  Minimum order value is <strong>₹199</strong>. Please add{" "}
                  <strong>{formatINR(totals.minOrderValueRemaining)}</strong> more.
                </p>
              )}
              <Link href="/posters" className="inline-block font-semibold underline pt-1">
                Browse Posters to Complete Order
              </Link>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={!totals.canCheckout}
            loading={submitting}
          >
            {paymentMethod === "razorpay"
              ? `Pay ${formatINR(totals.total)} via Razorpay`
              : `Place COD Order · ${formatINR(totals.total)}`}
          </Button>
          <p className="text-xs text-muted flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#111111]" />
            Server-validated pricing &amp; HMAC-verified Razorpay checkout.
          </p>
        </div>
      </form>
    </div>
  );
}
