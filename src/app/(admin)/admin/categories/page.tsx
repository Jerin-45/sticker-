"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { AdminSubNav, PRODUCTS_SUB_NAV } from "@/components/admin/AdminSubNav";
import { getServices } from "@/lib/firebase";
import { slugify, type Category, type Product, type ProductType } from "@/lib/shared";

export default function AdminCategoriesPage() {
  const services = getServices();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [productType, setProductType] = useState<ProductType>("poster");
  const [accentColor, setAccentColor] = useState("#FFD600");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  const load = () => {
    services.products.listCategories().then(setCategories);
    services.products.listProducts({ status: "all", publishedOnly: false }).then(setProducts);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setFeedback(null);
    await services.products.createCategory({
      name: name.trim(),
      slug: slugify(name),
      description: description.trim() || `${name.trim()} collection`,
      image: "/images/poster-minimal.svg",
      accentColor,
      productType,
      featured: true,
    });
    setName("");
    setDescription("");
    setFeedback("Category created and synced to storefront.");
    load();
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const updated = reordered.map((cat, idx) => ({ ...cat, displayOrder: idx }));
    setCategories(updated);
    setSavingOrder(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: updated }),
      });
      if (res.ok) {
        const data = (await res.json()) as { categories?: Category[] };
        if (Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
        setFeedback("Display order saved and synced to storefront.");
      } else {
        setFeedback("Could not save category order.");
      }
    } catch {
      setFeedback("Could not save category order.");
    } finally {
      setSavingOrder(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminSubNav tabs={PRODUCTS_SUB_NAV} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-1">
          Catalog Structure
        </p>
        <h1 className="font-display font-bold text-3xl text-[#111111]">
          Categories ({categories.length})
        </h1>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#E5E5E5] bg-white p-6 space-y-4 max-w-2xl"
      >
        <h2 className="font-display font-bold text-lg">Add New Category</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category Name (e.g. Retro)"
            className="rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
          />
          <select
            value={productType}
            onChange={(e) => setProductType(e.target.value as ProductType)}
            className="rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
          >
            <option value="poster">Poster Category</option>
            <option value="sticker">Sticker Category</option>
            <option value="wall_pack">Combo Pack</option>
          </select>
          <input
            type="color"
            value={accentColor}
            onChange={(e) => setAccentColor(e.target.value)}
            aria-label="Accent color"
            className="h-10 w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-1 cursor-pointer"
          />
        </div>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description..."
          className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD600] text-[#111111] px-5 py-2.5 text-xs font-semibold hover:bg-[#E6C100] transition-colors"
        >
          <Plus className="w-4 h-4" /> Create Category
        </button>
      </form>

      {feedback && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-xs font-medium text-[#111111]">
          {feedback}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat, idx) => {
          const count = products.filter((p) => p.category === cat.slug).length;
          return (
            <div
              key={cat.id}
              className="rounded-2xl border border-[#E5E5E5] bg-white p-4 flex items-center gap-3.5"
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="h-16 w-14 rounded-xl object-cover border border-[#E5E5E5] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.accentColor }}
                  />
                  <h3 className="font-display font-bold text-base truncate">{cat.name}</h3>
                </div>
                <p className="text-xs text-[#6B6B6B] line-clamp-1 mt-0.5">{cat.description}</p>
                <p className="text-[11px] font-semibold text-[#111111] mt-1.5">
                  #{idx + 1} · {count} product(s) · <span className="font-mono text-[#6B6B6B]">/{cat.slug}</span>
                </p>
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0 || savingOrder}
                  onClick={() => handleMove(idx, -1)}
                  aria-label={`Move ${cat.name} up`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#FAF9F6] disabled:opacity-35"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === categories.length - 1 || savingOrder}
                  onClick={() => handleMove(idx, 1)}
                  aria-label={`Move ${cat.name} down`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#FAF9F6] disabled:opacity-35"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
