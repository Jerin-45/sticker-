"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  formatINR,
  formatShortDate,
  getOrderStatusMeta,
  type Order,
  type OrderStatus,
} from "@/lib/shared";

const STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "printing",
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
  };

  const handleUpdate = async (status: OrderStatus) => {
    if (!selected) return;
    const updated = await services.orders.updateOrderStatus(selected.id, status, {
      courierName: courier || undefined,
      trackingNumber: tracking || undefined,
    });
    setSelected(updated);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermilion mb-1">
          Fulfillment
        </p>
        <h1 className="font-display font-black uppercase text-3xl">Orders ({orders.length})</h1>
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
                    <p className="font-mono text-[10px] text-ink-muted">{order.customerEmail}</p>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs">{order.items.length} item(s)</td>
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
        <div className="fixed inset-0 z-50 bg-ink/55 flex justify-end">
          <div className="w-full max-w-lg bg-surface border-l border-ink h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-hairline pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase text-vermilion">Order Detail</p>
                <h2 className="font-display font-black text-2xl">{selected.orderNumber}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm space-y-1">
              <p className="font-mono text-[10px] uppercase text-ink-muted">Customer &amp; Shipping</p>
              <p className="font-bold">{selected.customerName}</p>
              <p className="text-ink-muted">{selected.customerEmail} · {selected.customerPhone}</p>
              <p className="text-ink-muted">
                {selected.shippingAddress.line1}, {selected.shippingAddress.city},{" "}
                {selected.shippingAddress.state} — {selected.shippingAddress.pinCode}
              </p>
            </div>

            <div className="space-y-3">
              <p className="font-mono text-[10px] uppercase text-ink-muted">Line Items</p>
              {selected.items.map((item, idx) => (
                <div key={idx} className="flex gap-3 border border-hairline bg-canvas p-3 text-xs">
                  <img src={item.image} alt="" className="h-16 w-12 object-cover border border-hairline" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate">{item.title}</p>
                    <p className="font-mono text-[10px] text-ink-muted">{item.variantLabel}</p>
                    {item.customDesign && (
                      <p className="font-mono text-[10px] text-vermilion mt-1">
                        CUSTOM: {item.customDesign.fileName}
                        {item.customDesign.caption ? ` · “${item.customDesign.caption}”` : ""}
                      </p>
                    )}
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold">{formatINR(item.unitPrice * item.quantity)}</p>
                    <p className="text-[10px] text-ink-muted">×{item.quantity}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-4 border-t border-hairline">
              <p className="font-mono text-[10px] uppercase text-ink-muted">
                Tracking &amp; Fulfillment Status
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  placeholder="Courier (e.g. Delhivery)"
                  className="border border-hairline bg-canvas px-3 py-2 text-xs"
                />
                <input
                  value={tracking}
                  onChange={(e) => setTracking(e.target.value)}
                  placeholder="Tracking # AWB"
                  className="border border-hairline bg-canvas px-3 py-2 font-mono text-xs"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    onClick={() => handleUpdate(st)}
                    className={`py-2 border font-mono text-[10px] uppercase tracking-wider transition-colors ${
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
          </div>
        </div>
      )}
    </div>
  );
}
