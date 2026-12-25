"use client";

import React, { useEffect, useState } from "react";
import { getServices } from "@/lib/firebase";
import { formatINR, formatShortDate, type CustomerSummary } from "@/lib/shared";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);

  useEffect(() => {
    getServices().customers.listCustomers().then(setCustomers);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#111111] mb-1">
          Directory
        </p>
        <h1 className="font-display font-black uppercase text-3xl">
          Customers ({customers.length})
        </h1>
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {customers.length === 0 ? (
          <div className="rounded-2xl border border-hairline bg-surface p-6 text-center text-sm text-ink-muted">
            No customers found yet.
          </div>
        ) : (
          customers.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-hairline bg-surface p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-primary truncate">{c.name}</p>
                  <p className="font-mono text-[11px] text-ink-muted break-all">
                    {c.email ? `${c.email} · ` : ""}{c.phone}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-primary shrink-0">
                  {formatINR(c.totalSpent)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline text-xs font-mono text-ink-muted">
                <span>{c.city || "India"}</span>
                <span>{c.totalOrders} order(s)</span>
                <span>{formatShortDate(c.lastOrderAt)}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop / Tablet Table */}
      <div className="hidden md:block border border-hairline bg-surface overflow-x-auto rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="bg-canvas border-b border-hairline font-mono text-[10px] uppercase tracking-widest text-ink-muted">
            <tr>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">City</th>
              <th className="px-5 py-3">Orders</th>
              <th className="px-5 py-3">Last Order</th>
              <th className="px-5 py-3 text-right">Lifetime Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-canvas/60">
                <td className="px-5 py-3.5">
                  <p className="font-semibold">{c.name}</p>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {c.email} · {c.phone}
                  </p>
                </td>
                <td className="px-5 py-3.5 font-mono text-xs">{c.city}</td>
                <td className="px-5 py-3.5 font-mono text-xs font-bold">{c.totalOrders}</td>
                <td className="px-5 py-3.5 font-mono text-xs text-ink-muted">
                  {formatShortDate(c.lastOrderAt)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-bold">
                  {formatINR(c.totalSpent)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
