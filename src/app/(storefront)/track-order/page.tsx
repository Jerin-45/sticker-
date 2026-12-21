"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Package, Search, Truck } from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  DEMO_ORDERS,
  formatINR,
  formatShortDate,
  getOrderStatusMeta,
  type Order,
} from "@/lib/shared";
import { Badge, Button, buttonClasses, Input } from "@/components/ui";

const STEPS = ["Confirmed", "Printing", "Shipped", "Delivered"];

export default function TrackOrderPage() {
  const [query, setQuery] = useState("GZ26-48120");
  const [order, setOrder] = useState<Order | null>(DEMO_ORDERS[0]);
  const [searched, setSearched] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    setLoading(true);
    try {
      const found = await getServices().orders.getOrderById(cleaned);
      setOrder(found);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const meta = order ? getOrderStatusMeta(order.status) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 lg:py-16 space-y-8">
      <div className="space-y-2 text-center">
        <Badge variant="accent">Live Order Tracker</Badge>
        <h1 className="font-display font-bold text-4xl text-primary">Track Your Drop</h1>
        <p className="text-sm text-muted max-w-md mx-auto">
          Enter your GENZ POSTERS order number (e.g.{" "}
          <button
            type="button"
            onClick={() => setQuery("GZ26-48120")}
            className="font-mono font-semibold text-primary underline"
          >
            GZ26-48120
          </button>{" "}
          or{" "}
          <button
            type="button"
            onClick={() => setQuery("GZ26-48129")}
            className="font-mono font-semibold text-primary underline"
          >
            GZ26-48129
          </button>
          ).
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="rounded-2xl border border-secondary bg-surface p-5 flex flex-col sm:flex-row gap-3 shadow-subtle"
      >
        <div className="flex-1">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order Number (e.g. GZ26-48120)"
            aria-label="Order Number"
            leftElement={<Search className="w-4 h-4" />}
          />
        </div>
        <Button type="submit" variant="primary" size="md" loading={loading}>
          Track Order
        </Button>
      </form>

      {searched && !order && (
        <div className="rounded-2xl border border-secondary bg-surface p-10 text-center space-y-3">
          <Package className="w-8 h-8 text-muted mx-auto" />
          <h2 className="font-display font-bold text-xl">Order not found</h2>
          <p className="text-sm text-muted">
            Double-check your order ID from your confirmation email, or try demo order{" "}
            <span className="font-mono font-semibold text-primary">GZ26-48120</span>.
          </p>
        </div>
      )}

      {order && meta && (
        <div className="rounded-2xl border border-secondary bg-surface p-6 sm:p-8 space-y-6 shadow-subtle">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-secondary">
            <div>
              <p className="text-xs font-medium text-muted">Order Number</p>
              <h2 className="font-display font-bold text-2xl text-primary">
                {order.orderNumber}
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Placed on {formatShortDate(order.createdAt)} · {order.shippingAddress.city}
              </p>
            </div>
            <div className="text-right space-y-1">
              <span className={`inline-block rounded-full text-xs font-semibold px-3 py-1 border ${meta.colorClass}`}>
                {meta.label}
              </span>
              <p className="font-display font-bold text-lg">{formatINR(order.total)}</p>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="grid grid-cols-4 gap-2">
            {STEPS.map((label, idx) => {
              const reached = meta.step >= idx + 1;
              return (
                <div key={label} className="space-y-2">
                  <div
                    className={`h-2 rounded-full transition-colors ${
                      reached ? "bg-accent" : "bg-secondary"
                    }`}
                  />
                  <p
                    className={`text-xs font-medium flex items-center gap-1 ${
                      reached ? "text-primary font-semibold" : "text-muted"
                    }`}
                  >
                    {reached && <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0" />}
                    <span>{label}</span>
                  </p>
                </div>
              );
            })}
          </div>

          {order.trackingNumber && (
            <div className="rounded-xl bg-background border border-secondary p-4 flex items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-2 font-medium text-primary">
                <Truck className="w-4 h-4 text-accent" />
                {order.courierName} · AWB: <strong className="font-mono">{order.trackingNumber}</strong>
              </span>
            </div>
          )}

          <div className="space-y-3 pt-2 border-t border-secondary">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Items</p>
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-14 w-11 rounded-lg object-cover border border-secondary"
                  />
                  <div>
                    <p className="font-semibold text-primary">{item.title}</p>
                    <p className="text-xs text-muted">
                      {item.variantLabel} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-semibold">{formatINR(item.unitPrice * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <Link href="/contact" className={buttonClasses({ variant: "outline", size: "sm" })}>
              Need Help with This Order?
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
