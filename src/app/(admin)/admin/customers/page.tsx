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
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermilion mb-1">
          Directory
        </p>
        <h1 className="font-display font-black uppercase text-3xl">
          Customers ({customers.length})
        </h1>
      </div>

      <div className="border border-hairline bg-surface overflow-x-auto">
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
