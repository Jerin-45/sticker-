"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Edit2,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminSubNav, PRODUCTS_SUB_NAV } from "@/components/admin/AdminSubNav";
import { getServices } from "@/lib/firebase";
import {
  formatINR,
  productInputSchema,
  slugify,
  type Category,
  type Product,
  type ProductType,
} from "@/lib/shared";

const BULK_SAMPLE = `title,subtitle,type,category,offerPrice,sellingPrice,stock,published
Cyber Samurai Poster,300 GSM matte anime print,poster,anime,149,249,60,true
Retro Racer Stickers,Waterproof 10-piece vinyl pack,sticker,stickers,179,299,80,true`;

export default function AdminProductsPage() {
  const services = getServices();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ProductType | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Bulk upload modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState(BULK_SAMPLE);
  const [bulkErrors, setBulkErrors] = useState<string[]>([]);
  const [bulkImporting, setBulkImporting] = useState(false);

  const load = () => {
    services.products
      .listProducts({ status: "all", publishedOnly: false })
      .then(setProducts);
    services.products.listCategories().then(setCategories).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = products.filter((p) => {
    if (typeFilter !== "all" && p.type !== typeFilter) return false;
    if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
    if (statusFilter === "published" && !p.published) return false;
    if (statusFilter === "draft" && p.published) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleTogglePublish = async (p: Product) => {
    const nextPublished = !p.published;
    await services.products.updateProduct(p.id, {
      published: nextPublished,
      status: nextPublished ? "active" : "draft",
    });
    load();
  };

  const handleDuplicate = async (p: Product) => {
    const copyTitle = `${p.title} (Copy)`;
    await services.products.createProduct({
      ...p,
      slug: `${slugify(copyTitle)}-${Date.now().toString(36)}`,
      title: copyTitle,
      published: false,
      status: "draft",
      reviewCount: 0,
    });
    load();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await services.products.deleteProduct(deleteTarget.id);
    setDeleteTarget(null);
    load();
  };

  const handleBulkImport = async () => {
    setBulkErrors([]);
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      setBulkErrors(["Provide a header row and at least one product row."]);
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim());
    const errors: string[] = [];
    const validPayloads: Omit<Product, "id" | "createdAt" | "updatedAt">[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] ?? "";
      });

      const title = row.title || "";
      const type = (row.type as ProductType) || "poster";
      const offerPrice = Number(row.offerPrice) || 149;
      const sellingPrice = Number(row.sellingPrice) || offerPrice + 80;
      const stock = Math.max(0, Number(row.stock) || 30);
      const published = row.published === "true";

      const candidate = {
        title,
        slug: slugify(title),
        subtitle: row.subtitle || `${title} print`,
        description: `${title} — Demo bulk imported product on archival stock.`,
        type,
        category: row.category || (type === "sticker" ? "stickers" : "anime"),
        tags: [row.category || type],
        images: [
          type === "sticker" ? "/images/stickers-pack.svg" : "/images/poster-drift.svg",
        ],
        availableSizes: type === "sticker" ? ["3in"] : ["A4"],
        variants: [
          {
            id: `bulk_${Date.now()}_${i}`,
            label: type === "sticker" ? "10-Piece Pack" : 'A4 (8.3 × 11.7")',
            size: type === "sticker" ? "3in" : "A4",
            price: offerPrice,
            compareAtPrice: sellingPrice,
            sku: `GZ-BLK-${i}`,
            stock,
          },
        ],
        productionCost: 50,
        featured: false,
        trending: false,
        bestseller: false,
        isNewDrop: true,
        published,
        status: published ? ("active" as const) : ("draft" as const),
        materialSpec:
          type === "sticker"
            ? "120 Micron Waterproof PVC Vinyl"
            : "300 GSM Archival Matte Art Board",
        finish: type === "sticker" ? "Matte Vinyl" : "Glare-Free Matte",
        dimensionsNote: "Ships flat-packed in rigid protective mailer",
      };

      const res = productInputSchema.safeParse(candidate);
      if (!res.success) {
        errors.push(`Row ${i + 1}: ${res.error.issues[0]?.message ?? "Invalid data"}`);
      } else {
        validPayloads.push({
          ...res.data,
          slug: res.data.slug || slugify(res.data.title),
          sellingPrice,
          offerPrice,
          basePrice: offerPrice,
          compareAtPrice: sellingPrice,
          inStock: stock > 0,
          stockCount: stock,
          isDemo: true,
        });
      }
    }

    if (errors.length > 0) {
      setBulkErrors(errors);
      return;
    }

    setBulkImporting(true);
    try {
      for (const item of validPayloads) {
        await services.products.createProduct(item);
      }
      setBulkOpen(false);
      load();
    } finally {
      setBulkImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminSubNav tabs={PRODUCTS_SUB_NAV} />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-1">
            Catalog Management
          </p>
          <h1 className="font-display font-bold text-3xl text-[#111111]">
            Products ({products.length})
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-xs font-semibold text-[#111111] hover:border-[#111111]"
          >
            <Upload className="w-4 h-4" /> Bulk Upload
          </button>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFD600] text-[#111111] px-5 py-2.5 text-xs font-semibold hover:bg-[#E6C100] transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Product
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU..."
            className="w-full rounded-xl border border-[#E5E5E5] bg-white pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as ProductType | "all")}
          className="rounded-xl border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm"
        >
          <option value="all">All Types</option>
          <option value="poster">Posters</option>
          <option value="sticker">Stickers</option>
          <option value="wall_pack">Combo Packs</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-xl border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm"
        >
          <option value="all">All Visibility</option>
          <option value="published">Published</option>
          <option value="draft">Draft / Unpublished</option>
        </select>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {filtered.map((p) => (
          <div
            key={`mob_${p.id}`}
            className="rounded-2xl border border-[#E5E5E5] bg-white p-4 space-y-3"
          >
            <div className="flex items-start gap-3">
              <img
                src={p.images[0]}
                alt={p.title}
                className="h-16 w-14 rounded-lg object-cover border border-[#E5E5E5] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{p.title}</p>
                <p className="text-xs text-[#6B6B6B] capitalize">
                  {p.type} · {p.category.replace(/-/g, " ")}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-bold text-sm">{formatINR(p.offerPrice)}</span>
                  <span className="text-xs text-[#6B6B6B]">· {p.stockCount} in stock</span>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => handleTogglePublish(p)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold border ${
                  p.published
                    ? "bg-[#FFD600]/25 text-[#111111] border-[#FFD600]"
                    : "bg-[#FFD600]/20 text-[#111111] border-[#FFD600]"
                }`}
              >
                {p.published ? "Published" : "Draft"}
              </button>
              <div className="flex gap-1.5">
                <Link
                  href={`/admin/products/${p.id}/edit`}
                  className="rounded-lg p-2 border border-[#E5E5E5]"
                  aria-label="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleDuplicate(p)}
                  className="rounded-lg p-2 border border-[#E5E5E5]"
                  aria-label="Duplicate"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(p)}
                  className="rounded-lg p-2 border border-[#E5E5E5] text-[#111111]"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop/Tablet Product Table */}
      <div className="hidden md:block rounded-2xl border border-[#E5E5E5] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FFFFFF] border-b border-[#E5E5E5] text-xs font-semibold text-[#6B6B6B]">
            <tr>
              <th className="px-5 py-3">Product</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Offer Price</th>
              <th className="px-5 py-3">Stock</th>
              <th className="px-5 py-3">Visibility</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5]">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#FFFFFF]/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={p.images[0]}
                      alt={p.title}
                      className="h-12 w-10 rounded-lg object-cover border border-[#E5E5E5] shrink-0"
                    />
                    <div>
                      <p className="font-semibold">{p.title}</p>
                      <p className="text-[11px] text-[#6B6B6B]">
                        {p.type} · {p.variants.length} size(s)
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 text-xs capitalize">{p.category.replace(/-/g, " ")}</td>
                <td className="px-5 py-3 font-semibold">{formatINR(p.offerPrice)}</td>
                <td className="px-5 py-3 text-xs">{p.stockCount} units</td>
                <td className="px-5 py-3">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(p)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                      p.published
                        ? "bg-[#FFD600]/25 text-[#111111] border-[#FFD600] hover:bg-[#FFD600]/25"
                        : "bg-[#FFD600]/20 text-[#111111] border-[#FFD600] hover:bg-[#FFD600]/20"
                    }`}
                  >
                    {p.published ? (
                      <>
                        <Eye className="w-3 h-3" /> Published
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" /> Draft
                      </>
                    )}
                  </button>
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="rounded-lg p-2 border border-[#E5E5E5] hover:border-[#111111]"
                      aria-label="Edit product"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(p)}
                      className="rounded-lg p-2 border border-[#E5E5E5] hover:border-[#111111]"
                      aria-label="Duplicate product"
                      title="Duplicate as Draft"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="rounded-lg p-2 border border-[#E5E5E5] hover:border-[#FFD600] hover:text-[#111111]"
                      aria-label="Delete product"
                      title="Delete"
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

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5E5E5] p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">Delete Product?</h2>
            <p className="text-sm text-[#6B6B6B]">
              Are you sure you want to delete{" "}
              <strong className="text-[#111111]">{deleteTarget.title}</strong>? Historical
              orders that include this product will remain intact.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#E5E5E5] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-[#FFD600] text-[#111111] px-4 py-2 text-xs font-semibold hover:bg-[#E6C100]"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Upload Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-[#E5E5E5] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h2 className="font-display font-bold text-lg">
                Bulk Product Upload (CSV)
              </h2>
              <button type="button" onClick={() => setBulkOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#6B6B6B]">
              Paste CSV rows below. Each row is validated against the shared product schema
              before import.
            </p>
            <textarea
              rows={7}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-3 font-mono text-xs"
            />
            {bulkErrors.length > 0 && (
              <div className="rounded-xl bg-[#FFD600]/10 border border-[#FFD600] p-3 text-xs text-[#111111] space-y-1">
                {bulkErrors.map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="rounded-xl border border-[#E5E5E5] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkImporting}
                onClick={handleBulkImport}
                className="rounded-xl bg-[#FFD600] text-[#111111] px-5 py-2 text-xs font-semibold hover:bg-[#E6C100] disabled:opacity-60"
              >
                {bulkImporting ? "Importing..." : "Validate & Import"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
