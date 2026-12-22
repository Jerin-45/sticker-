"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  IndianRupee,
  Package,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  formatINR,
  formatShortDate,
  getOrderStatusMeta,
  type CustomRequest,
  type Order,
  type Product,
} from "@/lib/shared";

const DAILY_SALES = [
  { label: "Mon", value: 2800 },
  { label: "Tue", value: 4100 },
  { label: "Wed", value: 3650 },
  { label: "Thu", value: 5200 },
  { label: "Fri", value: 6900 },
  { label: "Sat", value: 8400 },
  { label: "Sun", value: 7350 },
];

const MONTHLY_SALES = [
  { label: "Jul", value: 42000 },
  { label: "Aug", value: 51500 },
  { label: "Sep", value: 48200 },
  { label: "Oct", value: 64800 },
  { label: "Nov", value: 79400 },
  { label: "Dec", value: 94200 },
];

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [chartMode, setChartMode] = useState<"daily" | "monthly">("daily");

  useEffect(() => {
    const services = getServices();
    services.products.listProducts({ status: "all", publishedOnly: false }).then(setProducts);
    services.orders.listOrders().then(setOrders);
    services.customRequests.listRequests().then(setRequests);
  }, []);

  const activeOrders = orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const productsSold = activeOrders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const pendingOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "confirmed" || o.status === "printing"
  ).length;
  const pendingCustom = requests.filter(
    (r) => r.status === "pending_review" || r.status === "new" || r.status === "in_review"
  ).length;
  const verifiedPayments = activeOrders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.total, 0);

  // Estimated 38% production + packaging cost on active revenue
  const productionCosts = Math.round(totalRevenue * 0.38);
  const estimatedProfit = totalRevenue - productionCosts;

  const chartSeries = chartMode === "daily" ? DAILY_SALES : MONTHLY_SALES;
  const maxVal = Math.max(...chartSeries.map((b) => b.value), 1);

  const kpis = [
    {
      label: "Total Revenue",
      value: formatINR(totalRevenue),
      note: `${activeOrders.length} active orders`,
      icon: IndianRupee,
    },
    {
      label: "Total Orders",
      value: String(orders.length),
      note: `${products.length} catalog products`,
      icon: ShoppingCart,
    },
    {
      label: "Products Sold",
      value: String(productsSold),
      note: "Units across all orders",
      icon: ShoppingBag,
    },
    {
      label: "Pending Orders",
      value: String(pendingOrders),
      note: "Awaiting print / dispatch",
      icon: Clock,
    },
    {
      label: "Pending Custom Requests",
      value: String(pendingCustom),
      note: "Awaiting studio approval",
      icon: Sparkles,
    },
    {
      label: "Verified Payments",
      value: formatINR(verifiedPayments),
      note: "Confirmed UPI / Card / Paid",
      icon: CheckCircle2,
    },
    {
      label: "Production Costs",
      value: formatINR(productionCosts),
      note: "Est. print & mailer cost (38%)",
      icon: Package,
    },
    {
      label: "Estimated Profit",
      value: formatINR(estimatedProfit),
      note: "Net margin ~62%",
      icon: DollarSign,
      highlight: true,
    },
  ];

  const recentActivity = [
    ...orders.slice(0, 3).map((o) => ({
      id: o.id,
      title: `Order ${o.orderNumber} (${o.status})`,
      detail: `${o.customerName} · ${formatINR(o.total)}`,
      date: o.createdAt,
      href: "/admin/orders",
    })),
    ...requests.slice(0, 2).map((r) => ({
      id: r.id,
      title: `Custom Request ${r.requestNumber} (${r.status.replace("_", " ")})`,
      detail: `${r.customerName} · ${r.kind} · ${r.spec.size}`,
      date: r.createdAt,
      href: "/admin/custom-requests",
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-1">
            Dashboard Overview
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#111111]">
            Business Snapshot
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/products/new"
            className="rounded-xl bg-[#FFD600] text-[#111111] px-4 py-2.5 text-xs font-semibold hover:bg-[#E6C100] transition-colors"
          >
            + Add Product
          </Link>
          <Link
            href="/admin/reports"
            className="rounded-xl border border-[#E5E5E5] bg-white text-[#111111] px-4 py-2.5 text-xs font-semibold hover:border-[#111111] transition-colors"
          >
            View Reports
          </Link>
        </div>
      </div>

      {/* 8 Core KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.03 }}
            className={`rounded-2xl border p-5 space-y-3 ${
              kpi.highlight
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white text-[#111111] border-[#E5E5E5]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-medium ${
                  kpi.highlight ? "text-white/70" : "text-[#6B6B6B]"
                }`}
              >
                {kpi.label}
              </span>
              <span
                className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                  kpi.highlight ? "bg-[#FFD600] text-[#111111]" : "bg-[#FFFFFF] text-[#111111]"
                }`}
              >
                <kpi.icon className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="font-display font-bold text-2xl sm:text-3xl">{kpi.value}</p>
              <p
                className={`text-[11px] mt-1 ${
                  kpi.highlight ? "text-white/70" : "text-[#6B6B6B]"
                }`}
              >
                {kpi.note}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Daily & Monthly Sales Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E5E5] bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#111111]">
                {chartMode === "daily" ? "Daily Sales (This Week)" : "Monthly Sales (6 Months)"}
              </h2>
              <p className="text-xs text-[#6B6B6B]">
                Demo sales trend in INR · Switch between daily &amp; monthly
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-1">
              <button
                type="button"
                onClick={() => setChartMode("daily")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  chartMode === "daily" ? "bg-[#111111] text-white" : "text-[#6B6B6B]"
                }`}
              >
                Daily
              </button>
              <button
                type="button"
                onClick={() => setChartMode("monthly")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  chartMode === "monthly" ? "bg-[#111111] text-white" : "text-[#6B6B6B]"
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-4">
            {chartSeries.map((bar, idx) => {
              const pct = Math.max(12, Math.round((bar.value / maxVal) * 100));
              return (
                <div
                  key={`${chartMode}-${bar.label}`}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="font-mono text-[10px] text-[#6B6B6B]">
                    ₹{(bar.value / 1000).toFixed(1)}k
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ duration: 0.4, delay: idx * 0.04 }}
                    className={`w-full max-w-[44px] rounded-t-xl ${
                      idx === chartSeries.length - 1 || bar.label === "Sat"
                        ? "bg-[#FFD600]"
                        : "bg-[#111111]"
                    }`}
                  />
                  <span className="text-xs font-medium text-[#6B6B6B]">{bar.label}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#E5E5E5] flex items-center justify-between text-xs text-[#6B6B6B]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#111111]">
              <TrendingUp className="w-4 h-4" />
              {chartMode === "daily" ? "Weekly Total: ₹38,400" : "6-Month Total: ₹3,80,100"}
            </span>
            <Link href="/admin/reports" className="font-semibold text-[#111111] hover:underline">
              Full Sales Report →
            </Link>
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E5E5E5] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[#111111]">Recent Activity</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-[#111111] inline-flex items-center gap-1 hover:underline"
            >
              All Orders <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {recentActivity.map((act) => (
              <Link
                key={act.id}
                href={act.href}
                className="block rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-3.5 hover:border-[#111111] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#111111] truncate">{act.title}</p>
                  <span className="text-[11px] text-[#6B6B6B] shrink-0">
                    {formatShortDate(act.date)}
                  </span>
                </div>
                <p className="text-xs text-[#6B6B6B] mt-0.5 truncate">{act.detail}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="rounded-2xl border border-[#E5E5E5] bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E5E5] flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-[#111111]">Recent Orders</h2>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[#111111] inline-flex items-center gap-1 hover:underline"
          >
            Manage Orders <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FFFFFF] border-b border-[#E5E5E5] text-xs font-semibold text-[#6B6B6B]">
              <tr>
                <th className="px-6 py-3">Order</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Payment</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {orders.slice(0, 6).map((order) => {
                const meta = getOrderStatusMeta(order.status);
                return (
                  <tr key={order.id} className="hover:bg-[#FFFFFF]/70">
                    <td className="px-6 py-3.5 font-mono font-bold text-xs">{order.orderNumber}</td>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold">{order.customerName}</p>
                      <p className="text-xs text-[#6B6B6B]">{order.shippingAddress.city}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#6B6B6B]">
                      {formatShortDate(order.createdAt)}
                    </td>
                    <td className="px-6 py-3.5 text-xs uppercase">
                      {order.paymentMethod.replace("_", " ")}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`rounded-full text-[11px] font-medium px-2.5 py-0.5 border ${meta.colorClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-semibold">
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
