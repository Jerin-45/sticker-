"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface SubNavTab {
  href: string;
  label: string;
  exact?: boolean;
}

export const PRODUCTS_SUB_NAV: SubNavTab[] = [
  { href: "/admin/products", label: "All Products", exact: true },
  { href: "/admin/products/new", label: "Add Product", exact: true },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/inventory", label: "Inventory" },
];

export const SALES_SUB_NAV: SubNavTab[] = [
  { href: "/admin/payments", label: "Payments", exact: true },
  { href: "/admin/reports", label: "Sales Reports", exact: true },
];

export function AdminSubNav({ tabs }: { tabs: SubNavTab[] }) {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap gap-1.5 border-b border-[#E5E5E5] pb-3">
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              active
                ? "bg-[#111111] text-[#FFFFFF]"
                : "bg-white border border-[#E5E5E5] text-[#111111] hover:border-[#111111]"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
