"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Plus,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { getServices, uploadMediaAsset } from "@/lib/firebase";
import {
  DEMO_CATEGORIES,
  productInputSchema,
  slugify,
  type Category,
  type Product,
  type ProductType,
  type ProductVariant,
} from "@/lib/shared";

const DEFAULT_POSTER_VARIANTS = (skuPrefix: string): ProductVariant[] => [
  {
    id: `${skuPrefix}_a5`,
    label: 'A5 (5.8 × 8.3")',
    size: "A5",
    finish: "300 GSM Matte",
    price: 99,
    compareAtPrice: 179,
    sku: `GZ-${skuPrefix}-A5`,
    stock: 60,
  },
  {
    id: `${skuPrefix}_a4`,
    label: 'A4 (8.3 × 11.7")',
    size: "A4",
    finish: "300 GSM Matte",
    price: 149,
    compareAtPrice: 249,
    sku: `GZ-${skuPrefix}-A4`,
    stock: 50,
  },
  {
    id: `${skuPrefix}_a3`,
    label: 'A3 (11.7 × 16.5")',
    size: "A3",
    finish: "300 GSM Matte",
    price: 269,
    compareAtPrice: 419,
    sku: `GZ-${skuPrefix}-A3`,
    stock: 35,
  },
];

const DEFAULT_STICKER_VARIANTS = (skuPrefix: string): ProductVariant[] => [
  {
    id: `${skuPrefix}_2in`,
    label: '2" Mini Pack (6 pcs)',
    size: "2in",
    finish: "Matte Vinyl",
    price: 129,
    compareAtPrice: 199,
    sku: `GZ-${skuPrefix}-2IN`,
    stock: 90,
  },
  {
    id: `${skuPrefix}_3in`,
    label: '3" Classic Pack (10 pcs)',
    size: "3in",
    finish: "Matte Vinyl",
    price: 189,
    compareAtPrice: 299,
    sku: `GZ-${skuPrefix}-3IN`,
    stock: 75,
  },
];

export function ProductEditorForm({ existing }: { existing?: Product | null }) {
  const router = useRouter();
  const services = getServices();

  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);
  const [type, setType] = useState<ProductType>(existing?.type ?? "poster");
  const [title, setTitle] = useState(existing?.title ?? "");
  const [subtitle, setSubtitle] = useState(existing?.subtitle ?? "");
  const [category, setCategory] = useState(existing?.category ?? "anime");
  const [description, setDescription] = useState(
    existing?.description ??
      "Printed on heavyweight 300 GSM archival matte art board with fade-resistant pigment inks."
  );
  const [materialSpec, setMaterialSpec] = useState(
    existing?.materialSpec ?? "300 GSM Archival Matte Art Board"
  );
  const [finish, setFinish] = useState(existing?.finish ?? "Glare-Free Matte");
  const [productionCost, setProductionCost] = useState(
    String(existing?.productionCost ?? 55)
  );
  const [images, setImages] = useState<string[]>(
    existing?.images?.length ? existing.images : ["/images/poster-drift.svg"]
  );
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [variants, setVariants] = useState<ProductVariant[]>(
    existing?.variants?.length
      ? existing.variants
      : DEFAULT_POSTER_VARIANTS("NEW")
  );
  const [featured, setFeatured] = useState(existing?.featured ?? false);
  const [trending, setTrending] = useState(existing?.trending ?? false);
  const [isNewDrop, setIsNewDrop] = useState(existing?.isNewDrop ?? true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    services.products.listCategories().then(setCategories).catch(() => {});
  }, []);

  const handleTypeChange = (nextType: ProductType) => {
    setType(nextType);
    if (!existing) {
      if (nextType === "sticker") {
        setCategory("stickers");
        setMaterialSpec("120 Micron Waterproof PVC Vinyl · UV Laminated");
        setFinish("Matte Vinyl");
        setVariants(DEFAULT_STICKER_VARIANTS("STK"));
        setProductionCost("45");
      } else {
        setCategory("anime");
        setMaterialSpec("300 GSM Archival Matte Art Board");
        setFinish("Glare-Free Matte");
        setVariants(DEFAULT_POSTER_VARIANTS("PST"));
        setProductionCost("55");
      }
    }
  };

  const handleMultiImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadMediaAsset(file, "genz-posters/products");
        uploadedUrls.push(res.url);
      }
      setImages((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "One or more image uploads failed."
      );
    } finally {
      setUploading(false);
    }
  };

  const addImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setImages((prev) => [...prev, url]);
    setImageUrlInput("");
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setImages(copy);
  };

  const removeImage = (index: number) => {
    if (images.length <= 1) {
      setError("At least one product image is required.");
      return;
    }
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, patch: Partial<ProductVariant>) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, ...patch } : v))
    );
  };

  const addVariantRow = () => {
    const idx = variants.length + 1;
    setVariants((prev) => [
      ...prev,
      {
        id: `var_${Date.now()}_${idx}`,
        label: type === "sticker" ? '4" Large Pack' : '13 × 19" Gallery',
        size: type === "sticker" ? "4in" : "13x19",
        finish,
        price: type === "sticker" ? 249 : 399,
        compareAtPrice: type === "sticker" ? 399 : 599,
        sku: `GZ-VAR-${idx}`,
        stock: 25,
      },
    ]);
  };

  const removeVariantRow = (index: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const saveWithPublishState = async (publish: boolean) => {
    setError(null);
    const availableSizes = variants.map((v) => v.size);
    const minOffer = Math.min(...variants.map((v) => v.price));
    const maxCompare = Math.max(
      ...variants.map((v) => v.compareAtPrice ?? v.price)
    );
    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);

    const parsed = productInputSchema.safeParse({
      title,
      slug: existing?.slug || slugify(title),
      subtitle: subtitle || `${title} — ${finish}`,
      description,
      type,
      category,
      tags: [category, type],
      images,
      availableSizes,
      variants,
      productionCost: Number(productionCost) || 0,
      rating: existing?.rating ?? 4.9,
      reviewCount: existing?.reviewCount ?? 0,
      featured,
      trending,
      bestseller: trending,
      isNewDrop,
      published: publish,
      status: publish ? "active" : "draft",
      materialSpec,
      finish,
      dimensionsNote: "Ships flat-packed in rigid protective mailer",
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check all required fields.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...parsed.data,
        slug: parsed.data.slug || slugify(parsed.data.title),
        sellingPrice: maxCompare,
        offerPrice: minOffer,
        basePrice: minOffer,
        compareAtPrice: maxCompare,
        inStock: totalStock > 0,
        stockCount: totalStock,
        isDemo: existing?.isDemo ?? true,
      };

      if (existing) {
        await services.products.updateProduct(existing.id, payload);
      } else {
        await services.products.createProduct(payload);
      }
      router.push("/admin/products");
    } catch {
      setError("Failed to save product. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl min-w-0 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#111111] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Products
          </Link>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#111111]">
            {existing ? `Edit: ${existing.title}` : "Add New Product"}
          </h1>
          <p className="text-sm text-[#6B6B6B] mt-1">
            Published products appear immediately on the storefront; drafts stay hidden.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E5E5] bg-white p-3 min-[360px]:p-4 sm:p-8 space-y-7">
        {/* 1. Product Details */}
        <section className="space-y-4">
          <h2 className="font-display font-bold text-base border-b border-[#E5E5E5] pb-2">
            1. Product Details
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Product Type *</label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as ProductType)}
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
              >
                <option value="poster">Poster</option>
                <option value="sticker">Sticker</option>
                <option value="wall_pack">Combo Pack</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Product Name *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Neon Skyline Poster"
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Short Tagline *</label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. 300 GSM matte cyberpunk art print"
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Description *</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
            />
          </div>
        </section>

        {/* 2. Image Upload */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-2">
            <h2 className="font-display font-bold text-base">
              2. Image Upload ({images.length})
            </h2>
            <label className="inline-flex items-center gap-2 rounded-xl border border-[#111111] px-3.5 py-1.5 text-xs font-semibold cursor-pointer hover:bg-[#FFFFFF]">
              <ImagePlus className="w-3.5 h-3.5" />
              {uploading ? "Uploading..." : "Upload Images"}
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleMultiImageUpload(e.target.files)}
              />
            </label>
          </div>

          <div className="flex flex-col min-[360px]:flex-row gap-2">
            <input
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Or paste image URL (e.g. /images/poster-ronin.svg)"
              className="flex-1 min-w-0 w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2 text-xs font-mono"
            />
            <button
              type="button"
              onClick={addImageUrl}
              className="rounded-xl bg-[#111111] text-white px-4 py-2 min-h-[44px] shrink-0 text-xs font-semibold hover:bg-[#FFD600]"
            >
              Add URL
            </button>
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-3">
            {images.map((img, idx) => (
              <div
                key={`${img}-${idx}`}
                className="rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-2 space-y-2"
              >
                <div className="relative aspect-[3/4] rounded-lg overflow-hidden bg-white">
                  <img src={img} alt={`Preview ${idx + 1}`} className="h-full w-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 rounded-md bg-[#111111] text-white text-[10px] font-semibold px-1.5 py-0.5">
                      Primary
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveImage(idx, -1)}
                      className="rounded-lg border border-[#E5E5E5] bg-white min-w-[36px] min-h-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 disabled:opacity-35"
                      aria-label="Move image left"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => moveImage(idx, 1)}
                      className="rounded-lg border border-[#E5E5E5] bg-white min-w-[36px] min-h-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 disabled:opacity-35"
                      aria-label="Move image right"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="rounded-lg p-1 min-w-[36px] min-h-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center text-[#6B6B6B] hover:text-[#111111]"
                    aria-label="Remove image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Price, Size & Stock */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-2">
            <h2 className="font-display font-bold text-base">
              3. Price, Size &amp; Stock
            </h2>
            <button
              type="button"
              onClick={addVariantRow}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E5E5E5] px-3 py-1.5 text-xs font-semibold hover:border-[#111111]"
            >
              <Plus className="w-3.5 h-3.5" /> Add Size Variant
            </button>
          </div>

          <div className="space-y-3">
            {variants.map((v, idx) => (
              <div
                key={v.id}
                className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-12 gap-2.5 rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-3 items-end"
              >
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-[#6B6B6B] mb-1">
                    Size
                  </label>
                  <input
                    value={v.size}
                    onChange={(e) => updateVariant(idx, { size: e.target.value })}
                    className="w-full rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-semibold text-[#6B6B6B] mb-1">
                    Display Label
                  </label>
                  <input
                    value={v.label}
                    onChange={(e) => updateVariant(idx, { label: e.target.value })}
                    className="w-full rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-[#6B6B6B] mb-1">
                    Selling MRP (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={v.compareAtPrice ?? v.price}
                    onChange={(e) =>
                      updateVariant(idx, { compareAtPrice: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-[#6B6B6B] mb-1">
                    Offer Price (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={v.price}
                    onChange={(e) =>
                      updateVariant(idx, { price: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs font-mono font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-[#6B6B6B] mb-1">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={v.stock}
                    onChange={(e) =>
                      updateVariant(idx, { stock: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={variants.length <= 1}
                    onClick={() => removeVariantRow(idx)}
                    className="rounded-lg p-2 text-[#6B6B6B] hover:text-[#111111] disabled:opacity-30"
                    aria-label="Remove variant"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Advanced Settings (Optional) */}
        <details className="rounded-xl border border-[#E5E5E5] bg-[#FAF9F6] p-4">
          <summary className="cursor-pointer font-display font-bold text-sm text-[#111111] select-none">
            Advanced Settings (Material, Cost &amp; Homepage Visibility)
          </summary>
          <div className="mt-4 space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Production Cost (₹ per unit)
                </label>
                <input
                  type="number"
                  min={0}
                  value={productionCost}
                  onChange={(e) => setProductionCost(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Material Spec</label>
                <input
                  value={materialSpec}
                  onChange={(e) => setMaterialSpec(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Finish</label>
                <input
                  value={finish}
                  onChange={(e) => setFinish(e.target.value)}
                  placeholder="Glare-Free Matte / Glossy UV"
                  className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-sm pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="accent-[#FFD600] h-4 w-4"
                />
                Featured Product
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={trending}
                  onChange={(e) => setTrending(e.target.checked)}
                  className="accent-[#FFD600] h-4 w-4"
                />
                Trending Product
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewDrop}
                  onChange={(e) => setIsNewDrop(e.target.checked)}
                  className="accent-[#FFD600] h-4 w-4"
                />
                New Arrival
              </label>
            </div>
          </div>
        </details>

        {error && (
          <p role="alert" className="text-xs font-semibold text-[#111111]">
            {error}
          </p>
        )}

        {/* Save Draft vs Publish Product */}
        <div className="pt-5 border-t border-[#E5E5E5] grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center justify-end gap-3">
          <Link
            href="/admin/products"
            className="inline-flex justify-center items-center min-h-[44px] rounded-xl border border-[#E5E5E5] px-5 py-2.5 text-xs font-semibold text-[#111111]"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveWithPublishState(false)}
            className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-xl border border-[#111111] bg-white text-[#111111] px-5 py-2.5 text-xs font-semibold hover:bg-[#FFFFFF] disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveWithPublishState(true)}
            className="inline-flex items-center justify-center min-h-[44px] min-[360px]:col-span-2 gap-1.5 rounded-xl bg-[#FFD600] text-[#111111] px-6 py-2.5 text-xs font-semibold hover:bg-[#E6C100] disabled:opacity-60"
          >
            <Send className="w-4 h-4" /> {saving ? "Saving..." : "Publish Product"}
          </button>
        </div>
      </div>
    </div>
  );
}
