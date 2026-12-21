"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { getServices } from "@/lib/firebase";
import { couponInputSchema, formatINR, type Coupon } from "@/lib/shared";

export default function AdminCouponsPage() {
  const services = getServices();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("15");
  const [minSubtotal, setMinSubtotal] = useState("499");
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    services.coupons.listCoupons().then(setCoupons);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = couponInputSchema.safeParse({
      code,
      description,
      discountType,
      value: Number(value),
      minSubtotal: Number(minSubtotal),
      active: true,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid coupon input");
      return;
    }
    setError(null);
    await services.coupons.createCoupon(parsed.data);
    setCode("");
    setDescription("");
    load();
  };

  const toggle = async (c: Coupon) => {
    await services.coupons.toggleCoupon(c.id, !c.active);
    load();
  };

  const remove = async (id: string) => {
    await services.coupons.deleteCoupon(id);
    load();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermilion mb-1">
          Promotions
        </p>
        <h1 className="font-display font-black uppercase text-3xl">Coupons ({coupons.length})</h1>
      </div>

      <form
        onSubmit={handleCreate}
        className="border border-ink bg-surface p-6 space-y-4 max-w-2xl"
      >
        <h2 className="font-display font-bold uppercase text-lg">Create Promo Code</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Code (e.g. WINTER15)"
            className="border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm uppercase"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="border border-hairline bg-canvas px-3 py-2.5 text-sm"
          />
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as "percent" | "fixed")}
            className="border border-hairline bg-canvas px-3 py-2.5 text-sm"
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Value"
            className="border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm"
          />
          <input
            type="number"
            value={minSubtotal}
            onChange={(e) => setMinSubtotal(e.target.value)}
            placeholder="Min Subtotal"
            className="border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm"
          />
        </div>
        {error && <p className="text-xs text-vermilion">{error}</p>}
        <button
          type="submit"
          className="inline-flex items-center gap-2 bg-ink text-lime px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest hover:bg-vermilion hover:text-white transition-colors"
        >
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div key={c.id} className="border border-hairline bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-lg bg-ink text-lime px-2.5 py-0.5">
                {c.code}
              </span>
              <button
                onClick={() => remove(c.id)}
                className="text-ink-muted hover:text-vermilion"
                aria-label="Delete coupon"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-ink-muted">{c.description}</p>
            <div className="font-mono text-xs space-y-1 pt-2 border-t border-hairline">
              <p>
                Discount:{" "}
                <strong>
                  {c.discountType === "percent" ? `${c.value}%` : formatINR(c.value)}
                </strong>
              </p>
              <p>Min order: {formatINR(c.minSubtotal)}</p>
              <p>Used: {c.usageCount} times</p>
            </div>
            <button
              onClick={() => toggle(c)}
              className={`w-full py-2 font-mono text-[11px] uppercase tracking-wider border ${
                c.active
                  ? "bg-emerald-100 border-emerald-300 text-emerald-800"
                  : "bg-canvas border-hairline text-ink-muted"
              }`}
            >
              {c.active ? "Active (Click to Pause)" : "Paused (Click to Enable)"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
