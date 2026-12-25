"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  ExternalLink,
  IndianRupee,
  Package,
  PlusCircle,
  RefreshCw,
  Settings,
  ShoppingCart,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  formatINR,
  formatShortDate,
  getCustomRequestStatusMeta,
  getOrderStatusMeta,
  type CustomRequest,
  type Order,
  type Product,
} from "@/lib/shared";

interface SliceResult<T> {
  ok: boolean;
  data: T[] | null;
  error: string | null;
}

function buildDailySeriesFromOrders(orders: Order[]) {
  const days: Array<{ key: string; label: string; value: number }> = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", { weekday: "short" });
    days.push({ key, label, value: 0 });
  }
  for (const order of orders) {
    const dateKey = (order.createdAt || "").slice(0, 10);
    const bucket = days.find((d) => d.key === dateKey);
    if (bucket) bucket.value += order.total;
  }
  return days;
}

function buildMonthlySeriesFromOrders(orders: Order[]) {
  const months: Array<{ key: string; label: string; value: number }> = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { month: "short" });
    months.push({ key, label, value: 0 });
  }
  for (const order of orders) {
    const monthKey = (order.createdAt || "").slice(0, 7);
    const bucket = months.find((m) => m.key === monthKey);
    if (bucket) bucket.value += order.total;
  }
  return months;
}

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<CustomRequest[]>([]);

  const [productsError, setProductsError] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [requestsError, setRequestsError] = useState<string | null>(null);

  const [chartMode, setChartMode] = useState<"daily" | "monthly">("daily");
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setProductsError(null);
    setOrdersError(null);
    setRequestsError(null);

    try {
      const res = await fetch("/api/admin/dashboard-data", {
        cache: "no-store",
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        const msg =
          errJson.error || `Failed to load dashboard data (${res.status})`;
        setProductsError(msg);
        setOrdersError(msg);
        setRequestsError(msg);
        return;
      }

      const json = (await res.json()) as {
        products: SliceResult<Product>;
        orders: SliceResult<Order>;
        requests: SliceResult<CustomRequest>;
      };

      if (json.products.ok && json.products.data) {
        setProducts(json.products.data);
      } else {
        setProductsError(json.products.error || "Unable to load products.");
      }

      if (json.orders.ok && json.orders.data) {
        setOrders(json.orders.data);
      } else {
        setOrdersError(json.orders.error || "Unable to load orders.");
      }

      if (json.requests.ok && json.requests.data) {
        setRequests(json.requests.data);
      } else {
        setRequestsError(
          json.requests.error || "Unable to load custom requests."
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Network error loading dashboard.";
      setProductsError(msg);
      setOrdersError(msg);
      setRequestsError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== "cancelled"),
    [orders]
  );
  const totalSales = useMemo(
    () => activeOrders.reduce((sum, o) => sum + o.total, 0),
    [activeOrders]
  );
  const pendingOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === "pending" ||
          o.status === "confirmed" ||
          o.status === "printing"
      ).length,
    [orders]
  );
  const pendingRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status === "pending_review" ||
          r.status === "new" ||
          r.status === "in_review"
      ),
    [requests]
  );
  const verifiedPayments = useMemo(
    () =>
      activeOrders
        .filter((o) => o.paymentStatus === "paid")
        .reduce((sum, o) => sum + o.total, 0),
    [activeOrders]
  );
  const estimatedProfit = Math.round(totalSales * 0.62);

  const chartSeries = useMemo(
    () =>
      chartMode === "daily"
        ? buildDailySeriesFromOrders(activeOrders)
        : buildMonthlySeriesFromOrders(activeOrders),
    [chartMode, activeOrders]
  );
  const maxVal = Math.max(...chartSeries.map((b) => b.value), 1);

  const kpis = [
    {
      label: "Total Sales",
      value: ordersError ? "Unavailable" : formatINR(totalSales),
      note: ordersError
        ? "Orders data failed to load"
        : `${formatINR(verifiedPayments)} verified paid`,
      icon: IndianRupee,
    },
    {
      label: "Total Orders",
      value: ordersError ? "Unavailable" : String(orders.length),
      note: productsError
        ? "Products count unavailable"
        : `${products.filter((p) => p.published).length} live products`,
      icon: ShoppingCart,
    },
    {
      label: "Pending Orders",
      value: ordersError ? "Unavailable" : String(pendingOrdersCount),
      note: ordersError ? "Retry to fetch orders" : "Awaiting print or dispatch",
      icon: Clock,
    },
    {
      label: "Estimated Profit",
      value: ordersError ? "Unavailable" : formatINR(estimatedProfit),
      note: ordersError
        ? "Requires orders data"
        : "After ~38% print & mailer cost",
      icon: TrendingUp,
      highlight: true,
    },
  ];

  const combinedErrors = [
    productsError ? `Products: ${productsError}` : null,
    ordersError ? `Orders: ${ordersError}` : null,
    requestsError ? `Custom Requests: ${requestsError}` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#555555]">
            Business Overview
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#111111]">
            Store Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="self-start sm:self-auto inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Per-Collection Error Banner */}
      {combinedErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-[#111111] bg-[#FFD600]/20 p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-[#111111]"
        >
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-2 font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Some dashboard data could not be retrieved:
            </span>
            <ul className="list-disc pl-6 text-[#111111]">
              {combinedErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="rounded-lg bg-[#111111] text-white px-3 py-1.5 font-semibold"
          >
            Try Again
          </button>
        </div>
      )}

      {/* 4 Core KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-[#E5E5E5] bg-white animate-pulse p-4"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className={`rounded-2xl border min-w-0 p-3 sm:p-5 flex flex-col justify-between gap-3 ${
                kpi.highlight
                  ? "bg-[#111111] text-white border-[#111111]"
                  : "bg-white text-[#111111] border-[#E5E5E5]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-medium ${
                    kpi.highlight ? "text-white/75" : "text-[#555555]"
                  }`}
                >
                  {kpi.label}
                </span>
                <span
                  className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                    kpi.highlight
                      ? "bg-[#FFD600] text-[#111111]"
                      : "bg-[#F7F7F7] text-[#111111]"
                  }`}
                >
                  <kpi.icon className="w-4 h-4" />
                </span>
              </div>
              <div>
                <p className="font-display font-bold text-lg sm:text-2xl break-words tabular-nums">
                  {kpi.value}
                </p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    kpi.highlight ? "text-white/70" : "text-[#6B6B6B]"
                  }`}
                >
                  {kpi.note}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4 sm:p-5 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#555555]">
          Quick Actions
        </p>
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap gap-2.5">
          <Link
            href="/admin/products/new"
            className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-xl bg-[#FFD600] text-[#111111] px-4 py-2.5 text-xs font-bold hover:bg-[#E6C100] transition-colors"
          >
            <PlusCircle className="w-4 h-4" /> Add Product
          </Link>
          <Link
            href="/admin/custom-requests"
            className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-xl bg-[#111111] text-white px-4 py-2.5 text-xs font-semibold hover:bg-[#111111]/90 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-[#FFD600]" />
            Review Custom Requests ({requestsError ? "?" : pendingRequests.length})
          </Link>
          <Link
            href="/admin/orders"
            className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-xl border border-[#E5E5E5] bg-white text-[#111111] px-4 py-2.5 text-xs font-semibold hover:border-[#111111]"
          >
            <Package className="w-4 h-4" /> Manage Orders
          </Link>
          <Link
            href="/admin/settings"
            className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-xl border border-[#E5E5E5] bg-white text-[#111111] px-4 py-2.5 text-xs font-semibold hover:border-[#111111]"
          >
            <Settings className="w-4 h-4" /> Store Settings
          </Link>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-xl border border-[#E5E5E5] bg-white text-[#111111] px-4 py-2.5 text-xs font-semibold hover:border-[#111111]"
          >
            <ExternalLink className="w-4 h-4" /> View Store
          </a>
        </div>
      </div>

      {/* Main Grid: Pending Custom Requests + Sales Chart */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Pending Custom Requests (Prominent) */}
        <div className="lg:col-span-5 rounded-2xl border-2 border-[#111111] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="inline-block rounded-md bg-[#FFD600] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#111111]">
                Needs Review
              </span>
              <h2 className="font-display font-bold text-lg text-[#111111] mt-1">
                Pending Custom Requests (
                {requestsError ? "—" : pendingRequests.length})
              </h2>
            </div>
            <Link
              href="/admin/custom-requests"
              className="text-xs font-semibold text-[#111111] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Open All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="h-32 rounded-xl bg-[#F7F7F7] animate-pulse" />
          ) : requestsError ? (
            <div className="rounded-xl border border-[#111111]/30 bg-[#FAF9F6] p-5 text-center text-xs text-[#111111]">
              Could not load custom requests: {requestsError}
            </div>
          ) : pendingRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E5E5] p-6 text-center text-xs text-[#6B6B6B]">
              No pending custom poster requests right now.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingRequests.slice(0, 4).map((req) => {
                const meta = getCustomRequestStatusMeta(req.status);
                return (
                  <Link
                    key={req.id}
                    href="/admin/custom-requests"
                    className="flex items-center gap-3 rounded-xl border border-[#E5E5E5] p-2.5 hover:border-[#111111] transition-colors"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={req.spec.imageUrl}
                      alt={req.requestNumber}
                      className="h-12 w-10 rounded-lg object-cover border border-[#E5E5E5] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#111111]">
                          {req.requestNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${meta.colorClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#111111] truncate mt-0.5">
                        {req.customerName}
                      </p>
                      <p className="text-[11px] text-[#6B6B6B] truncate">
                        {req.items?.length ?? 1} image(s) · {req.quantity} pcs ·{" "}
                        {formatINR(req.estimatedPrice)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Real Sales Chart from Orders */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E5E5] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#111111]">
                {chartMode === "daily" ? "Sales — Last 7 Days" : "Sales — Last 6 Months"}
              </h2>
              <p className="text-xs text-[#6B6B6B]">
                Calculated from recorded store orders
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-[#E5E5E5] bg-[#FAF9F6] p-1">
              <button
                type="button"
                onClick={() => setChartMode("daily")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  chartMode === "daily" ? "bg-[#111111] text-white" : "text-[#6B6B6B]"
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setChartMode("monthly")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  chartMode === "monthly" ? "bg-[#111111] text-white" : "text-[#6B6B6B]"
                }`}
              >
                6 Months
              </button>
            </div>
          </div>

          {ordersError ? (
            <div className="h-48 rounded-xl border border-[#111111]/20 bg-[#FAF9F6] flex items-center justify-center text-xs text-[#111111] px-4 text-center">
              Sales chart unavailable because orders could not be retrieved.
            </div>
          ) : (
            <div className="h-48 flex items-end justify-between gap-1 sm:gap-2.5 pt-3">
              {chartSeries.map((bar) => {
                const pct =
                  bar.value === 0 ? 4 : Math.max(10, Math.round((bar.value / maxVal) * 100));
                return (
                  <div
                    key={bar.key}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-0"
                  >
                    <span title={formatINR(bar.value)} className="font-mono text-[10px] text-[#6B6B6B] truncate max-w-full">
                      {bar.value > 0 ? formatINR(bar.value) : "₹0"}
                    </span>
                    <div className="w-full max-w-[44px] h-32 bg-[#F7F7F7] rounded-xl flex items-end overflow-hidden p-0.5">
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full rounded-lg transition-all duration-300 ${
                          bar.value > 0 ? "bg-[#FFD600]" : "bg-[#E5E5E5]"
                        }`}
                      />
                    </div>
                    <span className="text-[10px] sm:text-[11px] font-semibold text-[#111111] max-w-full truncate" title={bar.label}>
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-[#E5E5E5] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E5E5] flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-lg text-[#111111]">
            Recent Orders
          </h2>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[#111111] hover:underline inline-flex items-center gap-1"
          >
            All Orders <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-5">
            <div className="h-24 rounded-xl bg-[#F7F7F7] animate-pulse" />
          </div>
        ) : ordersError ? (
          <div className="p-8 text-center text-xs text-[#111111]">
            Could not load orders: {ordersError}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6B6B6B]">
            No orders placed yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E5E5E5]">
            {orders.slice(0, 6).map((order) => {
              const meta = getOrderStatusMeta(order.status);
              return (
                <div
                  key={order.id}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FAF9F6] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-xs text-[#111111]">
                      {order.orderNumber} · {order.customerName}
                    </p>
                    <p className="text-xs text-[#6B6B6B]">
                      {order.items.length} item(s) · {formatShortDate(order.createdAt)} ·{" "}
                      {order.paymentStatus === "paid" ? "Paid" : "Payment Pending"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-sm text-[#111111]">
                      {formatINR(order.total)}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.colorClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
