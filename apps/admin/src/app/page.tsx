"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  IndianRupee,
  Package,
  ShoppingCart,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { getServices } from "@genz/firebase";
import {
  formatINR,
  formatShortDate,
  getOrderStatusMeta,
  type CustomRequest,
  type Order,
  type Product,
} from "@genz/shared";

const WEEKLY_BARS = [
  { day: "Mon", rev: 2800 },
  { day: "Tue", rev: 4100 },
  { day: "Wed", rev: 3650 },
  { day: "Thu", rev: 5200 },
  { day: "Fri", rev: 6900 },
  { day: "Sat", rev: 8400 },
  { day: "Sun", rev: 7350 },
];

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<CustomRequest[]>([]);

  useEffect(() => {
    const services = getServices();
    services.products.listProducts({ status: "all" }).then(setProducts);
    services.orders.listOrders().then(setOrders);
    services.customRequests.listRequests().then(setRequests);
  }, []);

  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "confirmed" || o.status === "printing"
  ).length;
  const openCustom = requests.filter(
    (r) => r.status === "new" || r.status === "in_review"
  ).length;
  const maxRev = Math.max(...WEEKLY_BARS.map((b) => b.rev));

  const kpis = [
    {
      label: "Total Revenue",
      value: formatINR(totalRevenue),
      note: "+18.4% vs last week",
      icon: IndianRupee,
      accent: "bg-ink text-lime",
    },
    {
      label: "Active Orders",
      value: String(orders.length),
      note: `${pendingOrders} in fulfillment`,
      icon: ShoppingCart,
      accent: "bg-vermilion text-white",
    },
    {
      label: "Catalog Drops",
      value: String(products.length),
      note: `${products.filter((p) => p.status === "active").length} live on storefront`,
      icon: Package,
      accent: "bg-lime text-ink",
    },
    {
      label: "Custom Queue",
      value: String(openCustom),
      note: "Awaiting proof review",
      icon: Sparkles,
      accent: "bg-surface border border-ink text-ink",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermilion mb-1">
            Dashboard
          </p>
          <h1 className="font-display font-black uppercase text-3xl sm:text-4xl tracking-[-0.03em]">
            Store Overview
          </h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/products"
            className="px-4 py-2.5 bg-ink text-canvas font-mono text-[11px] uppercase tracking-widest hover:bg-vermilion transition-colors"
          >
            + Manage Products
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="border border-hairline bg-surface p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                {kpi.label}
              </span>
              <span className={`h-8 w-8 flex items-center justify-center ${kpi.accent}`}>
                <kpi.icon className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="font-display font-black text-3xl tracking-tight">{kpi.value}</p>
              <p className="font-mono text-[11px] text-emerald-700 mt-1">{kpi.note}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Weekly Revenue Chart */}
        <div className="lg:col-span-7 border border-hairline bg-surface p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold uppercase text-lg">7-Day Revenue Pulse</h2>
              <p className="font-mono text-[11px] text-ink-muted">Demo store projection (INR)</p>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-700 font-bold">
              <TrendingUp className="w-4 h-4" /> ₹38,400
            </span>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-4">
            {WEEKLY_BARS.map((bar, idx) => {
              const pct = Math.round((bar.rev / maxRev) * 100);
              return (
                <div key={bar.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-[10px] text-ink-muted">
                    ₹{(bar.rev / 1000).toFixed(1)}k
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ duration: 0.5, delay: idx * 0.06 }}
                    className={`w-full max-w-[44px] ${
                      bar.day === "Sat" ? "bg-vermilion" : "bg-ink"
                    }`}
                  />
                  <span className="font-mono text-[11px] uppercase text-ink-muted">{bar.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Custom Requests Queue */}
        <div className="lg:col-span-5 border border-hairline bg-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold uppercase text-lg">Custom Queue</h2>
            <Link
              href="/custom-requests"
              className="font-mono text-[11px] uppercase text-vermilion inline-flex items-center gap-1 hover:underline"
            >
              Open <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {requests.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="flex items-center gap-3 border border-hairline bg-canvas p-3"
              >
                <img
                  src={req.spec.imageUrl}
                  alt=""
                  className="h-12 w-10 object-cover border border-hairline shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">
                    {req.requestNumber} · {req.customerName}
                  </p>
                  <p className="font-mono text-[10px] text-ink-muted uppercase">
                    {req.kind} · {req.spec.size} · {req.spec.finish}
                  </p>
                </div>
                <span className="font-mono text-[10px] uppercase bg-lime px-2 py-0.5 font-bold shrink-0">
                  {req.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="border border-hairline bg-surface overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
          <h2 className="font-display font-bold uppercase text-lg">Recent Orders</h2>
          <Link
            href="/orders"
            className="font-mono text-[11px] uppercase text-vermilion inline-flex items-center gap-1 hover:underline"
          >
            View All <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas border-b border-hairline font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              <tr>
                <th className="px-6 py-3">Order</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Payment</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {orders.slice(0, 6).map((order) => {
                const meta = getOrderStatusMeta(order.status);
                return (
                  <tr key={order.id} className="hover:bg-canvas/60">
                    <td className="px-6 py-3.5 font-mono font-bold text-xs">{order.orderNumber}</td>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold">{order.customerName}</p>
                      <p className="font-mono text-[10px] text-ink-muted">
                        {order.shippingAddress.city}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-ink-muted">
                      {formatShortDate(order.createdAt)}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] uppercase">
                      {order.paymentMethod.replace("_", " ")}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`font-mono text-[10px] uppercase px-2 py-0.5 border ${meta.colorClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-bold">
                      {formatINR(order.total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
