"use client";

import React, { useEffect, useState } from "react";
import { Edit2, ImagePlus, Plus, Search, Trash2, X } from "lucide-react";
import { getServices, uploadMediaAsset } from "@genz/firebase";
import {
  formatINR,
  slugify,
  type Product,
  type ProductStatus,
  type ProductType,
} from "@genz/shared";

interface DraftForm {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  type: ProductType;
  category: string;
  basePrice: string;
  compareAtPrice: string;
  stock: string;
  image: string;
  materialSpec: string;
  status: ProductStatus;
  featured: boolean;
  bestseller: boolean;
  isNewDrop: boolean;
}

const EMPTY_FORM: DraftForm = {
  title: "",
  subtitle: "",
  description: "Printed on heavyweight 300 GSM archival matte art board with vivid pigment inks.",
  type: "poster",
  category: "auto-jdm",
  basePrice: "149",
  compareAtPrice: "249",
  stock: "50",
  image: "/images/poster-drift.svg",
  materialSpec: "300 GSM Archival Matte Art Board",
  status: "active",
  featured: false,
  bestseller: false,
  isNewDrop: true,
};

export default function AdminProductsPage() {
  const services = getServices();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ProductType | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DraftForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = () => {
    services.products.listProducts({ status: "all" }).then(setProducts);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = products.filter((p) => {
    if (typeFilter !== "all" && p.type !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle,
      description: p.description,
      type: p.type,
      category: p.category,
      basePrice: String(p.basePrice),
      compareAtPrice: String(p.compareAtPrice ?? ""),
      stock: String(p.variants[0]?.stock ?? 40),
      image: p.images[0] ?? "/images/poster-drift.svg",
      materialSpec: p.materialSpec,
      status: p.status,
      featured: p.featured,
      bestseller: p.bestseller,
      isNewDrop: p.isNewDrop,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (file?: File) => {
    if (!file) return;
    const res = await uploadMediaAsset(file, "genz-products");
    setForm((f) => ({ ...f, image: res.url }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const price = Math.max(19, Number(form.basePrice) || 149);
      const compareAt = form.compareAtPrice ? Number(form.compareAtPrice) : undefined;
      const stock = Math.max(0, Number(form.stock) || 0);
      const slug = slugify(form.title);

      if (form.id) {
        await services.products.updateProduct(form.id, {
          title: form.title,
          slug,
          subtitle: form.subtitle,
          description: form.description,
          type: form.type,
          category: form.category,
          basePrice: price,
          offerPrice: price,
          sellingPrice: compareAt ?? price + 80,
          compareAtPrice: compareAt,
          inStock: stock > 0,
          stockCount: stock,
          images: [form.image],
          materialSpec: form.materialSpec,
          status: form.status,
          published: form.status === "active",
          featured: form.featured,
          trending: form.bestseller,
          bestseller: form.bestseller,
          isNewDrop: form.isNewDrop,
        });
      } else {
        await services.products.createProduct({
          slug,
          title: form.title,
          subtitle: form.subtitle,
          description: form.description,
          type: form.type,
          category: form.category,
          tags: [form.category, form.type],
          images: [form.image],
          availableSizes: form.type === "sticker" ? ["2in", "3in", "4in"] : ["A5", "A4", "A3", "13x19"],
          variants: [
            {
              id: `v_${Date.now()}`,
              label: form.type === "sticker" ? "Standard Pack" : 'A4 · 8.3 × 11.7"',
              size: form.type === "sticker" ? "Pack" : "A4",
              price,
              compareAtPrice: compareAt,
              sku: `GZ-${slug.slice(0, 6).toUpperCase()}-01`,
              stock,
            },
          ],
          sellingPrice: compareAt ?? price + 80,
          offerPrice: price,
          basePrice: price,
          compareAtPrice: compareAt,
          inStock: stock > 0,
          stockCount: stock,
          rating: 4.9,
          reviewCount: 0,
          featured: form.featured,
          trending: form.bestseller,
          bestseller: form.bestseller,
          isNewDrop: form.isNewDrop,
          published: form.status === "active",
          status: form.status,
          materialSpec: form.materialSpec,
          finish: form.type === "sticker" ? "Matte Vinyl" : "Glare-Free Matte",
          dimensionsNote: "Ships flat-packed in rigid protective mailer",
          isDemo: true,
        });
      }
      setModalOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this product from the catalog?")) return;
    await services.products.deleteProduct(id);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermilion mb-1">
            Catalog Management
          </p>
          <h1 className="font-display font-black uppercase text-3xl">Products ({products.length})</h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-ink text-lime px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest hover:bg-vermilion hover:text-white transition-colors self-start"
        >
          <Plus className="w-4 h-4" /> Add New Drop
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full border border-hairline bg-surface pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-ink"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(["all", "poster", "sticker", "wall_pack"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-2 border font-mono text-[11px] uppercase tracking-wider ${
                typeFilter === t
                  ? "bg-ink text-lime border-ink font-bold"
                  : "bg-surface border-hairline hover:border-ink"
              }`}
            >
              {t.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Product Table */}
      <div className="border border-hairline bg-surface overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-canvas border-b border-hairline font-mono text-[10px] uppercase tracking-widest text-ink-muted">
            <tr>
              <th className="px-5 py-3">Product</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Price</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-canvas/50">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={p.images[0]}
                      alt={p.title}
                      className="h-12 w-10 object-cover border border-hairline shrink-0"
                    />
                    <div>
                      <p className="font-semibold">{p.title}</p>
                      <p className="font-mono text-[10px] text-ink-muted">
                        {p.variants.length} variant(s)
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 font-mono text-[11px] uppercase">{p.type}</td>
                <td className="px-5 py-3 font-mono text-[11px] text-ink-muted">{p.category}</td>
                <td className="px-5 py-3 font-mono font-bold">{formatINR(p.basePrice)}</td>
                <td className="px-5 py-3">
                  <span
                    className={`font-mono text-[10px] uppercase px-2 py-0.5 border ${
                      p.status === "active"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : "bg-amber-100 text-amber-800 border-amber-200"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="inline-flex gap-1">
                    <button
                      onClick={() => openEdit(p)}
                      className="p-2 border border-hairline hover:border-ink"
                      aria-label="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="p-2 border border-hairline hover:border-vermilion hover:text-vermilion"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/60 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-surface border border-ink max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-surface border-b border-hairline px-6 py-4 flex items-center justify-between">
              <h2 className="font-display font-bold uppercase text-lg">
                {form.id ? "Edit Product" : "Create New Drop"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Product Title *"
                  className="border border-hairline bg-canvas px-3 py-2.5 text-sm"
                />
                <input
                  required
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="Short Subtitle *"
                  className="border border-hairline bg-canvas px-3 py-2.5 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as ProductType })}
                  className="border border-hairline bg-canvas px-3 py-2.5 text-sm"
                >
                  <option value="poster">Poster</option>
                  <option value="sticker">Sticker</option>
                  <option value="wall_pack">Wall Pack</option>
                </select>
                <input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Category slug"
                  className="border border-hairline bg-canvas px-3 py-2.5 text-sm"
                />
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
                  className="border border-hairline bg-canvas px-3 py-2.5 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <input
                  type="number"
                  value={form.basePrice}
                  onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                  placeholder="Price (INR)"
                  className="border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm"
                />
                <input
                  type="number"
                  value={form.compareAtPrice}
                  onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                  placeholder="MRP (Compare At)"
                  className="border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm"
                />
                <input
                  type="number"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  placeholder="Stock Qty"
                  className="border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm"
                />
              </div>

              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                placeholder="Product description..."
                className="w-full border border-hairline bg-canvas px-3 py-2.5 text-sm"
              />

              <div className="flex items-center gap-4">
                <img
                  src={form.image}
                  alt=""
                  className="h-20 w-16 object-cover border border-hairline"
                />
                <div className="flex-1 space-y-2">
                  <input
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="Image URL"
                    className="w-full border border-hairline bg-canvas px-3 py-2 font-mono text-xs"
                  />
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 border border-ink font-mono text-[10px] uppercase cursor-pointer hover:bg-canvas">
                    <ImagePlus className="w-3.5 h-3.5" /> Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 text-xs">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-ink"
                  />
                  Featured
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.bestseller}
                    onChange={(e) => setForm({ ...form, bestseller: e.target.checked })}
                    className="accent-ink"
                  />
                  Bestseller
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isNewDrop}
                    onChange={(e) => setForm({ ...form, isNewDrop: e.target.checked })}
                    className="accent-ink"
                  />
                  New Drop Badge
                </label>
              </div>

              <div className="pt-4 border-t border-hairline flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 border border-hairline font-mono text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-vermilion text-white font-mono text-xs font-bold uppercase tracking-widest hover:bg-ink transition-colors"
                >
                  {saving ? "Saving..." : form.id ? "Save Changes" : "Create Drop"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
