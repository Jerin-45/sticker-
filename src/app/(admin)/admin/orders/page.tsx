"use client";

import { AdminDrawer } from "@/components/admin/AdminDrawer";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, MessageCircle, ShieldCheck, X } from "lucide-react";
import { getServices, mapOrderStatusToWhatsAppEvent } from "@/lib/firebase";
import {
  formatINR,
  formatShortDate,
  getOrderStatusMeta,
  type Order,
  type OrderStatus,
  type WhatsAppOrderEvent,
} from "@/lib/shared";

const STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "printing",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
];

export default function AdminOrdersPage() {
  const services = getServices();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [selected, setSelected] = useState<Order | null>(null);
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [waEvent, setWaEvent] = useState<WhatsAppOrderEvent>("new_order");
  const [waFeedback, setWaFeedback] = useState<string | null>(null);
  const [sendingWa, setSendingWa] = useState(false);

  const load = () => {
    services.orders.listOrders().then(setOrders);
  };

  useEffect(() => {
    load();
  }, []);

  const visible = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const openOrder = (order: Order) => {
    setSelected(order);
    setCourier(order.courierName ?? "");
    setTracking(order.trackingNumber ?? "");
    setTrackingUrl(order.trackingUrl ?? "");
    setWaEvent(mapOrderStatusToWhatsAppEvent(order.status));
    setWaFeedback(null);
  };

  const dispatchWhatsApp = async (
    order: Order,
    event: WhatsAppOrderEvent,
    forceResend = false
  ) => {
    setSendingWa(true);
    setWaFeedback(null);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order, event, forceResend }),
      });
      const data = (await res.json()) as {
        status?: "sent" | "pending_manual" | "failed" | "disabled";
        deepLinkUrl?: string;
        cloudApiConfigured?: boolean;
        log?: { error?: string };
      };

      if (data.status === "sent") {
        setWaFeedback("WhatsApp notification sent via Meta Business Cloud API.");
      } else if (data.status === "disabled") {
        setWaFeedback("WhatsApp notifications are currently disabled in Settings → Notifications.");
      } else if (data.status === "failed") {
        setWaFeedback(
          `Meta Cloud API delivery failed (${data.log?.error ?? "unknown error"}). Opened manual WhatsApp fallback.`
        );
        if (data.deepLinkUrl) window.open(data.deepLinkUrl, "_blank", "noopener,noreferrer");
      } else {
        setWaFeedback(
          "WhatsApp Cloud API is not configured — opened pre-filled WhatsApp chat for manual sending."
        );
        if (data.deepLinkUrl) window.open(data.deepLinkUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setWaFeedback("Could not dispatch WhatsApp notification.");
    } finally {
      setSendingWa(false);
    }
  };

  const handleUpdate = async (status: OrderStatus) => {
    if (!selected) return;
    const updated = await services.orders.updateOrderStatus(selected.id, status, {
      courierName: courier.trim() || undefined,
      trackingNumber: tracking.trim() || undefined,
      trackingUrl: trackingUrl.trim() || undefined,
    });
    setSelected(updated);
    const nextEvent = mapOrderStatusToWhatsAppEvent(status);
    setWaEvent(nextEvent);
    load();
    if (status === "shipped" || status === "delivered") {
      await dispatchWhatsApp(updated, nextEvent);
    }
  };

  const handleOpenPrivateArtwork = async (
    publicId?: string,
    fallbackUrl?: string
  ) => {
    if (publicId && !publicId.startsWith("demo_")) {
      try {
        const res = await fetch("/api/cloudinary/private-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publicId }),
        });
        if (res.ok) {
          const data = (await res.json()) as { signedUrl?: string };
          if (data.signedUrl) {
            window.open(data.signedUrl, "_blank", "noopener,noreferrer");
            return;
          }
        }
      } catch {
        // Fallback to stored URL if signing unavailable
      }
    }
    if (fallbackUrl) {
      window.open(fallbackUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleVerifyPayment = async () => {
    if (!selected) return;
    const updated = await services.orders.updatePaymentStatus(selected.id, "paid");
    setSelected(updated);
    load();
    setWaEvent("payment_verified");
    setWaFeedback("Payment marked as Verified (Paid). Click Send WhatsApp to notify the customer.");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#111111] mb-1">
          Fulfillment
        </p>
        <h1 className="font-display font-black uppercase text-2xl sm:text-3xl">Orders ({orders.length})</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", ...STATUSES] as const).map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3.5 py-2 border font-mono text-[11px] uppercase tracking-wider ${
              filter === st
                ? "bg-ink text-lime border-ink font-bold"
                : "bg-surface border-hairline hover:border-ink"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {visible.map((order) => {
          const meta = getOrderStatusMeta(order.status);
          return (
            <button
              type="button"
              key={`mob_${order.id}`}
              onClick={() => openOrder(order)}
              className="w-full text-left rounded-2xl border border-[#E5E5E5] bg-white p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-xs">{order.orderNumber}</span>
                <span className={`rounded-full text-[11px] font-medium px-2.5 py-0.5 border ${meta.colorClass}`}>
                  {meta.label}
                </span>
              </div>
              <p className="font-semibold text-sm">{order.customerName}</p>
              <div className="flex items-center justify-between text-xs text-[#6B6B6B]">
                <span>{order.items.length} item(s) · {formatShortDate(order.createdAt)}</span>
                <strong className="text-[#111111] text-sm">{formatINR(order.total)}</strong>
              </div>
            </button>
          );
        })}
      </div>

      <div className="hidden md:block border border-hairline bg-surface overflow-x-auto rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="bg-canvas border-b border-hairline font-mono text-[10px] uppercase tracking-widest text-ink-muted">
            <tr>
              <th className="px-5 py-3">Order ID</th>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Items</th>
              <th className="px-5 py-3">Payment</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {visible.map((order) => {
              const meta = getOrderStatusMeta(order.status);
              return (
                <tr
                  key={order.id}
                  onClick={() => openOrder(order)}
                  className="hover:bg-canvas/70 cursor-pointer"
                >
                  <td className="px-5 py-3.5 font-mono font-bold text-xs">{order.orderNumber}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold">{order.customerName}</p>
                    <p className="font-mono text-[10px] text-ink-muted">
                      {order.shippingAddress.whatsappNumber || order.customerPhone}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs">{order.items.length} item(s)</td>
                  <td className="px-5 py-3.5 font-mono text-[10px] uppercase">
                    <span
                      className={
                        order.paymentStatus === "paid" ? "text-[#111111] font-bold" : "text-[#111111]"
                      }
                    >
                      {order.paymentStatus}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-ink-muted">
                    {formatShortDate(order.createdAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`font-mono text-[10px] uppercase px-2 py-0.5 border ${meta.colorClass}`}>
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-bold">
                    {formatINR(order.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Order Drawer */}
      {selected && (
        <AdminDrawer label="Order details" onClose={() => setSelected(null)} className="w-full max-w-lg bg-surface text-ink">
          <div className="admin-drawer-content min-w-0 p-3 min-[360px]:p-4 sm:p-8 space-y-6">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-2 bg-surface border-b border-hairline py-3">
              <div className="min-w-0 break-words">
                <p className="font-mono text-[10px] uppercase text-[#111111]">Order Detail</p>
                <h2 className="font-display font-black text-2xl">{selected.orderNumber}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center rounded-lg" data-drawer-close aria-label="Close order drawer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm space-y-1">
              <p className="font-mono text-[10px] uppercase text-ink-muted">Customer &amp; Shipping</p>
              <p className="font-bold">{selected.customerName}</p>
              <p className="text-xs text-ink-muted">
                Phone: {selected.customerPhone} · WhatsApp:{" "}
                <strong className="text-ink">
                  {selected.shippingAddress.whatsappNumber || selected.customerPhone}
                </strong>
              </p>
              {selected.customerEmail && (
                <p className="text-xs text-ink-muted">Email: {selected.customerEmail}</p>
              )}
              <p className="text-xs text-ink-muted">
                {selected.shippingAddress.line1}, {selected.shippingAddress.area},{" "}
                {selected.shippingAddress.city}, {selected.shippingAddress.state} —{" "}
                {selected.shippingAddress.pinCode}
              </p>
              {selected.notes && (
                <p className="text-xs text-[#111111] bg-[#FFD600]/20 border border-[#FFD600] rounded-lg px-2.5 py-1.5 mt-1">
                  Note: {selected.notes}
                </p>
              )}
            </div>

            {/* Payment Verification */}
            <div className="rounded-xl border border-hairline bg-canvas p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs space-y-0.5">
                <p className="font-mono text-[10px] uppercase text-ink-muted">Payment Status</p>
                <p className="font-semibold text-ink uppercase">
                  {selected.paymentMethod.replace("_", " ")} ·{" "}
                  <span
                    className={
                      selected.paymentStatus === "paid" ? "text-[#111111]" : "text-[#111111]"
                    }
                  >
                    {selected.paymentStatus === "paid" ? "Verified (Paid)" : selected.paymentStatus}
                  </span>
                </p>
              </div>
              {selected.paymentStatus !== "paid" ? (
                <button
                  type="button"
                  onClick={handleVerifyPayment}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD600] text-[#111111] px-3.5 py-2 text-xs font-semibold hover:bg-[#E6C100] transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Verify Payment
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111]">
                  <CheckCircle2 className="w-4 h-4" /> Verified
                </span>
              )}
            </div>

            <div className="space-y-3">
              <p className="font-mono text-[10px] uppercase text-ink-muted">Line Items</p>
              {selected.items.map((item, idx) => (
                <div key={idx} className="flex gap-3 border border-hairline bg-canvas p-3 text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image} alt="" className="h-16 w-12 object-cover border border-hairline" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate">{item.title}</p>
                    <p className="font-mono text-[10px] text-ink-muted">{item.variantLabel}</p>
                    {item.customDesign && (
                      <div className="font-mono text-[10px] text-[#111111] mt-1.5 space-y-1">
                        <p>
                          CUSTOM: {item.customDesign.fileName}
                          {item.customDesign.caption ? ` · “${item.customDesign.caption}”` : ""}
                        </p>
                        <p className="text-ink-muted">
                          Size: {item.customDesign.size} · Paper:{" "}
                          {item.customDesign.sheetType || item.customDesign.finish}
                          {item.customDesign.gsm ? ` · ${item.customDesign.gsm}` : ""}
                          {item.customDesign.orientation
                            ? ` · ${item.customDesign.orientation}`
                            : ""}
                          {item.customDesign.fitMode
                            ? ` · ${
                                item.customDesign.fitMode === "fit-with-border"
                                  ? "White Border"
                                  : "Edge-to-Edge"
                              }`
                            : ""}
                          {item.customDesign.effectiveDpi
                            ? ` · ~${item.customDesign.effectiveDpi} DPI`
                            : ""}
                        </p>
                        {(item.customDesign.cloudinaryPublicId ||
                          item.customDesign.originalImageUrl ||
                          item.customDesign.imageUrl) && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenPrivateArtwork(
                                item.customDesign?.cloudinaryPublicId,
                                item.customDesign?.originalImageUrl ||
                                  item.customDesign?.imageUrl
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-hairline bg-surface px-2 py-1 text-[10px] font-semibold text-ink hover:bg-[#FFD600] transition-colors"
                          >
                            Preview / Download Original
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold">{formatINR(item.unitPrice * item.quantity)}</p>
                    <p className="text-[10px] text-ink-muted">×{item.quantity}</p>
                  </div>
                </div>
              ))}
              <div className="text-xs space-y-1 border-t border-hairline pt-2 font-mono">
                <div className="flex justify-between text-ink-muted">
                  <span>Subtotal</span>
                  <span>{formatINR(selected.subtotal)}</span>
                </div>
                <div className="flex justify-between text-ink-muted">
                  <span>Shipping</span>
                  <span>{selected.shippingFee === 0 ? "FREE" : formatINR(selected.shippingFee)}</span>
                </div>
                <div className="flex justify-between font-bold text-ink text-sm pt-1">
                  <span>Total</span>
                  <span>{formatINR(selected.total)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-hairline">
              <p className="font-mono text-[10px] uppercase text-ink-muted">
                Courier Details &amp; Order Status
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  placeholder="Courier (e.g. Delhivery)"
                  className="border border-hairline bg-canvas px-3 py-2 text-xs rounded-lg"
                />
                <input
                  value={tracking}
                  onChange={(e) => setTracking(e.target.value)}
                  placeholder="AWB Tracking Number"
                  className="border border-hairline bg-canvas px-3 py-2 font-mono text-xs rounded-lg"
                />
              </div>
              <input
                type="url"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                placeholder="Courier Tracking URL (https://...)"
                className="w-full border border-hairline bg-canvas px-3 py-2 text-xs rounded-lg"
              />
              <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-4 gap-2">
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    onClick={() => handleUpdate(st)}
                    className={`min-h-[44px] py-2 px-1 border font-mono text-[10px] uppercase tracking-wider transition-colors rounded-lg ${
                      selected.status === st
                        ? "bg-ink text-lime border-ink font-bold"
                        : "bg-canvas border-hairline hover:border-ink"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Direct WhatsApp Notification */}
            <div className="space-y-3 pt-4 border-t border-hairline">
              <p className="font-mono text-[10px] uppercase text-ink-muted">
                WhatsApp Customer Notification
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={waEvent}
                  onChange={(e) => setWaEvent(e.target.value as WhatsAppOrderEvent)}
                  className="flex-1 border border-hairline bg-canvas px-3 py-2 text-xs rounded-lg"
                >
                  <option value="new_order">New Order Received</option>
                  <option value="payment_verified">Payment Verified</option>
                  <option value="order_confirmed">Order Confirmed</option>
                  <option value="printing_started">Printing Started</option>
                  <option value="order_packed">Order Packed</option>
                  <option value="order_shipped">Order Shipped</option>
                  <option value="order_delivered">Order Delivered</option>
                  <option value="order_cancelled">Order Cancelled</option>
                </select>
                <button
                  type="button"
                  disabled={sendingWa}
                  onClick={() => dispatchWhatsApp(selected, waEvent, true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111111] text-white px-4 py-2 text-xs font-semibold hover:bg-[#FFD600] disabled:opacity-60 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {sendingWa ? "Sending..." : "Send / Resend WhatsApp"}
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {waFeedback && (
                <p className="text-xs text-ink-muted bg-canvas border border-hairline rounded-lg p-2.5">
                  {waFeedback}
                </p>
              )}
            </div>
          </div>
        </AdminDrawer>
      )}
    </div>
  );
}
