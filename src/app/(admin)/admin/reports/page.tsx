"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AdminSubNav, SALES_SUB_NAV } from "@/components/admin/AdminSubNav";
import { getServices } from "@/lib/firebase";
import { formatINR, type Order, type Product } from "@/lib/shared";

export default function AdminReportsPage() {
  const services = getServices();
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    services.orders.listOrders().then(setOrders);
    services.products
      .listProducts({ status: "all", publishedOnly: false })
      .then(setProducts);
  }, []);

  const activeOrders = orders.filter((o) => o.status !== "cancelled");
  const revenue = activeOrders.reduce((s, o) => s + o.total, 0);
  const prodCost = Math.round(revenue * 0.38);
  const profit = revenue - prodCost;

  const byPayment = (["prepaid_upi", "card", "cod"] as const).map((method) => {
    const list = activeOrders.filter((o) => o.paymentMethod === method);
    return {
      method: method.replace("_", " ").toUpperCase(),
      count: list.length,
      total: list.reduce((s, o) => s + o.total, 0),
    };
  });

  const exportCsv = () => {
    const header = "OrderNumber,Customer,City,PaymentMethod,PaymentStatus,Status,Total\n";
    const rows = orders
      .map(
        (o) =>
          `${o.orderNumber},"${o.customerName}","${o.shippingAddress.city}",${o.paymentMethod},${o.paymentStatus},${o.status},${o.total}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "genz-posters-orders-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <AdminSubNav tabs={SALES_SUB_NAV} />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-1">
            Analytics
          </p>
          <h1 className="font-display font-bold text-3xl text-[#111111]">
            Business Reports
          </h1>
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl bg-[#111111] text-white px-5 py-2.5 text-xs font-semibold hover:bg-[#FFD600] transition-colors self-start"
        >
          <Download className="w-4 h-4" /> Export Orders CSV
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
          <p className="text-xs text-[#6B6B6B]">Gross Revenue</p>
          <p className="font-display font-bold text-3xl mt-1">{formatINR(revenue)}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
          <p className="text-xs text-[#6B6B6B]">Est. Production Costs (38%)</p>
          <p className="font-display font-bold text-3xl mt-1">{formatINR(prodCost)}</p>
        </div>
        <div className="rounded-2xl border border-[#111111] bg-[#111111] text-white p-6">
          <p className="text-xs text-white/70">Estimated Net Profit</p>
          <p className="font-display font-bold text-3xl mt-1 text-[#111111]">
            {formatINR(profit)}
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Payment Method Breakdown</h2>
          <div className="space-y-3">
            {byPayment.map((row) => (
              <div
                key={row.method}
                className="flex items-center justify-between rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold">{row.method}</p>
                  <p className="text-xs text-[#6B6B6B]">{row.count} order(s)</p>
                </div>
                <span className="font-display font-bold">{formatINR(row.total)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Catalog Mix</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-3.5">
              <span>Wall Posters</span>
              <strong>{products.filter((p) => p.type === "poster").length}</strong>
            </div>
            <div className="flex justify-between rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-3.5">
              <span>Vinyl Stickers</span>
              <strong>{products.filter((p) => p.type === "sticker").length}</strong>
            </div>
            <div className="flex justify-between rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-3.5">
              <span>Combo Wall Packs</span>
              <strong>{products.filter((p) => p.type === "wall_pack").length}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
