"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, CreditCard } from "lucide-react";
import { AdminSubNav, SALES_SUB_NAV } from "@/components/admin/AdminSubNav";
import { getServices } from "@/lib/firebase";
import { formatINR, formatShortDate, type Order } from "@/lib/shared";

export default function AdminPaymentsPage() {
  const services = getServices();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"all" | "paid" | "pending" | "failed" | "refunded">("all");

  const load = () => {
    services.orders.listOrders().then(setOrders);
  };

  useEffect(() => {
    load();
  }, []);

  const visible =
    filter === "all" ? orders : orders.filter((o) => o.paymentStatus === filter);

  const verifiedTotal = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((s, o) => s + o.total, 0);
  const pendingTotal = orders
    .filter((o) => o.paymentStatus === "pending")
    .reduce((s, o) => s + o.total, 0);

  const markStatus = async (id: string, paymentStatus: Order["paymentStatus"]) => {
    await services.orders.updatePaymentStatus(id, paymentStatus);
    load();
  };

  return (
    <div className="space-y-5">
      <AdminSubNav tabs={SALES_SUB_NAV} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-1">
          Finance &amp; Reconciliation
        </p>
        <h1 className="font-display font-bold text-3xl text-[#111111]">Payments</h1>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5">
          <p className="text-xs text-[#6B6B6B] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#111111]" /> Verified Payments
          </p>
          <p className="font-display font-bold text-2xl mt-2">{formatINR(verifiedTotal)}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5">
          <p className="text-xs text-[#6B6B6B] flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#111111]" /> Pending COD / Collection
          </p>
          <p className="font-display font-bold text-2xl mt-2">{formatINR(pendingTotal)}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5">
          <p className="text-xs text-[#6B6B6B] flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-[#111111]" /> Total Transactions
          </p>
          <p className="font-display font-bold text-2xl mt-2">{orders.length}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "paid", "pending", "failed", "refunded"] as const).map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold border capitalize ${
              filter === st
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white border-[#E5E5E5] text-[#111111]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {visible.map((o) => (
          <div key={`mob_${o.id}`} className="rounded-2xl border border-[#E5E5E5] bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-xs">{o.orderNumber}</span>
              <span className="font-display font-bold text-sm">{formatINR(o.total)}</span>
            </div>
            <p className="text-sm font-medium">{o.customerName}</p>
            <div className="flex items-center justify-between text-xs text-[#6B6B6B]">
              <span className="uppercase">{o.paymentMethod.replace("_", " ")} · {o.paymentStatus}</span>
              {o.paymentStatus !== "paid" && (
                <button
                  onClick={() => markStatus(o.id, "paid")}
                  className="rounded-lg bg-[#111111] text-white px-3 py-1.5 text-xs font-semibold"
                >
                  Verify Paid
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block rounded-2xl border border-[#E5E5E5] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FFFFFF] border-b border-[#E5E5E5] text-xs font-semibold text-[#6B6B6B]">
            <tr>
              <th className="px-5 py-3">Order</th>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Method</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5]">
            {visible.map((o) => (
              <tr key={o.id} className="hover:bg-[#FFFFFF]/60">
                <td className="px-5 py-3.5 font-mono font-bold text-xs">{o.orderNumber}</td>
                <td className="px-5 py-3.5 font-medium">{o.customerName}</td>
                <td className="px-5 py-3.5 text-xs uppercase">
                  <p>{o.paymentMethod.replace("_", " ")}</p>
                  {o.razorpayPaymentId && (
                    <p className="font-mono text-[10px] text-[#555555]">{o.razorpayPaymentId}</p>
                  )}
                </td>
                <td className="px-5 py-3.5 text-xs text-[#6B6B6B]">
                  {formatShortDate(o.createdAt)}
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={`rounded-full text-[11px] font-medium px-2.5 py-0.5 border capitalize ${
                      o.paymentStatus === "paid"
                        ? "bg-[#FFD600]/25 text-[#111111] border-[#FFD600]"
                        : o.paymentStatus === "pending"
                        ? "bg-[#FFD600]/20 text-[#111111] border-[#FFD600]"
                        : "bg-[#111111]/5 text-[#111111] border-[#111111]/25"
                    }`}
                  >
                    {o.paymentStatus}
                  </span>
                </td>
                <td className="px-5 py-3.5 font-semibold">{formatINR(o.total)}</td>
                <td className="px-5 py-3.5 text-right">
                  {o.paymentStatus !== "paid" ? (
                    <button
                      onClick={() => markStatus(o.id, "paid")}
                      className="rounded-lg bg-[#111111] text-white px-3 py-1.5 text-xs font-semibold hover:bg-[#FFD600] transition-colors"
                    >
                      Verify Paid
                    </button>
                  ) : (
                    <button
                      onClick={() => markStatus(o.id, "refunded")}
                      className="rounded-lg border border-[#E5E5E5] px-3 py-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#111111]"
                    >
                      Mark Refunded
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
