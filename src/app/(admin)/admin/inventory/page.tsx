"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Minus, Plus } from "lucide-react";
import { AdminSubNav, PRODUCTS_SUB_NAV } from "@/components/admin/AdminSubNav";
import { getServices } from "@/lib/firebase";
import type { Product } from "@/lib/shared";

export default function AdminInventoryPage() {
  const services = getServices();
  const [products, setProducts] = useState<Product[]>([]);
  const [onlyLow, setOnlyLow] = useState(false);

  const load = () => {
    services.products
      .listProducts({ status: "all", publishedOnly: false })
      .then(setProducts);
  };

  useEffect(() => {
    load();
  }, []);

  const rows = products.flatMap((p) =>
    p.variants.map((v) => ({ product: p, variant: v }))
  );

  const lowStockCount = rows.filter((r) => r.variant.stock <= 15).length;
  const visible = onlyLow ? rows.filter((r) => r.variant.stock <= 15) : rows;

  const updateStock = async (productId: string, variantId: string, nextStock: number) => {
    await services.products.updateVariantStock(productId, variantId, nextStock);
    load();
  };

  return (
    <div className="space-y-5">
      <AdminSubNav tabs={PRODUCTS_SUB_NAV} />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-1">
            Stock Control
          </p>
          <h1 className="font-display font-bold text-3xl text-[#111111]">Inventory</h1>
        </div>
        <button
          onClick={() => setOnlyLow((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
            onlyLow
              ? "bg-[#FFD600] border-[#FFD600] text-white"
              : "bg-white border-[#E5E5E5] text-[#111111]"
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Low Stock Alerts ({lowStockCount})
        </button>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {visible.map(({ product, variant }) => (
          <div
            key={`mob_${product.id}_${variant.id}`}
            className="rounded-2xl border border-[#E5E5E5] bg-white p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{product.title}</p>
              <p className="text-xs text-[#6B6B6B]">{variant.label} · {variant.stock} units</p>
            </div>
            <div className="inline-flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => updateStock(product.id, variant.id, variant.stock - 1)}
                className="h-9 w-9 rounded-lg border border-[#E5E5E5] flex items-center justify-center"
                aria-label="Decrease stock"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => updateStock(product.id, variant.id, variant.stock + 10)}
                className="h-9 px-3 rounded-lg bg-[#111111] text-white text-xs font-semibold"
              >
                +10
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block rounded-2xl border border-[#E5E5E5] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FFFFFF] border-b border-[#E5E5E5] text-xs font-semibold text-[#6B6B6B]">
            <tr>
              <th className="px-5 py-3">Product</th>
              <th className="px-5 py-3">Variant / Size</th>
              <th className="px-5 py-3">SKU</th>
              <th className="px-5 py-3">Stock Level</th>
              <th className="px-5 py-3 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5]">
            {visible.map(({ product, variant }) => {
              const isLow = variant.stock <= 15;
              const isOut = variant.stock === 0;
              return (
                <tr key={`${product.id}_${variant.id}`} className="hover:bg-[#FFFFFF]/60">
                  <td className="px-5 py-3 font-medium">{product.title}</td>
                  <td className="px-5 py-3 text-xs text-[#6B6B6B]">{variant.label}</td>
                  <td className="px-5 py-3 font-mono text-xs">{variant.sku}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full text-xs font-semibold px-2.5 py-0.5 border ${
                        isOut
                          ? "bg-[#111111]/5 text-[#111111] border-[#111111]/25"
                          : isLow
                          ? "bg-[#FFD600]/20 text-[#111111] border-[#FFD600]"
                          : "bg-[#FFD600]/25 text-[#111111] border-[#FFD600]"
                      }`}
                    >
                      {variant.stock} units
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          updateStock(product.id, variant.id, variant.stock - 1)
                        }
                        className="h-8 w-8 rounded-lg border border-[#E5E5E5] flex items-center justify-center hover:border-[#111111]"
                        aria-label="Decrease stock"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          updateStock(product.id, variant.id, variant.stock + 10)
                        }
                        className="h-8 px-2.5 rounded-lg bg-[#111111] text-white text-xs font-semibold hover:bg-[#FFD600] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> 10
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
