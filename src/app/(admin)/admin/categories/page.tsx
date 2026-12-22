"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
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
    load();
  };

  return (
    <div className="space-y-8">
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

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const count = products.filter((p) => p.category === cat.slug).length;
          return (
            <div
              key={cat.id}
              className="rounded-2xl border border-[#E5E5E5] bg-white p-4 flex items-center gap-4"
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
                  {count} product(s) · <span className="font-mono text-[#6B6B6B]">/{cat.slug}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
