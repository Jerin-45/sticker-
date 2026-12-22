"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  DEMO_CATEGORIES,
  type Category,
  type Product,
  type ProductType,
} from "@/lib/shared";
import { ProductCard } from "./ProductCard";
import { Badge, Button, Input, ProductGridSkeleton, Select } from "./ui";

const PRICE_RANGES = [
  { id: "all", label: "All Prices", min: undefined, max: undefined },
  { id: "under_120", label: "Under ₹120", min: 0, max: 119 },
  { id: "120_180", label: "₹120 – ₹180", min: 120, max: 180 },
  { id: "180_350", label: "₹180 – ₹350", min: 181, max: 350 },
  { id: "350_plus", label: "₹350+", min: 351, max: undefined },
] as const;

const PAGE_SIZE = 8;

export interface CatalogBrowserProps {
  title: string;
  subtitle: string;
  eyebrow: string;
  lockedType?: ProductType;
  showTypeTabs?: boolean;
}

export function CatalogBrowser({
  title,
  subtitle,
  eyebrow,
  lockedType,
  showTypeTabs = false,
}: CatalogBrowserProps) {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "all";
  const initialSearch = searchParams.get("search") ?? "";
  const initialType =
    lockedType ?? ((searchParams.get("type") as ProductType | "all") ?? "all");

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);
  const [loading, setLoading] = useState(true);

  const [typeFilter, setTypeFilter] = useState<ProductType | "all">(initialType);
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory);
  const [priceRangeId, setPriceRangeId] = useState<string>("all");
  const [search, setSearch] = useState<string>(initialSearch);
  const [sort, setSort] = useState<
    "featured" | "trending" | "price_asc" | "price_desc" | "newest" | "rating"
  >("featured");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setTypeFilter(
      lockedType ?? ((searchParams.get("type") as ProductType | "all") ?? "all")
    );
    setCategoryFilter(searchParams.get("category") ?? "all");
    setSearch(searchParams.get("search") ?? "");
    setPage(1);
  }, [searchParams, lockedType]);

  useEffect(() => {
    const services = getServices();
    setLoading(true);
    services.products
      .listProducts({ publishedOnly: true })
      .then(setProducts)
      .finally(() => setLoading(false));
    services.products.listCategories().then(setCategories).catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    let list = products.filter((p) => p.published && p.status === "active");

    if (typeFilter !== "all") {
      list = list.filter((p) => p.type === typeFilter);
    }
    if (categoryFilter !== "all") {
      list = list.filter((p) => p.category === categoryFilter);
    }

    const range = PRICE_RANGES.find((r) => r.id === priceRangeId);
    if (range) {
      if (typeof range.min === "number") {
        list = list.filter((p) => p.offerPrice >= range.min!);
      }
      if (typeof range.max === "number") {
        list = list.filter((p) => p.offerPrice <= range.max!);
      }
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    switch (sort) {
      case "price_asc":
        list.sort((a, b) => a.offerPrice - b.offerPrice);
        break;
      case "price_desc":
        list.sort((a, b) => b.offerPrice - a.offerPrice);
        break;
      case "newest":
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case "rating":
        list.sort((a, b) => b.rating - a.rating);
        break;
      case "trending":
        list.sort(
          (a, b) => Number(b.trending) - Number(a.trending) || b.reviewCount - a.reviewCount
        );
        break;
      default:
        list.sort(
          (a, b) =>
            Number(b.featured) - Number(a.featured) ||
            Number(b.trending) - Number(a.trending)
        );
    }
    return list;
  }, [products, typeFilter, categoryFilter, priceRangeId, search, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const visibleCategories = useMemo(() => {
    if (lockedType === "poster") {
      return categories.filter(
        (c) => c.productType === "poster"
      );
    }
    if (lockedType === "sticker") {
      return categories.filter((c) => c.slug === "stickers");
    }
    return categories;
  }, [categories, lockedType]);

  const clearFilters = () => {
    if (!lockedType) setTypeFilter("all");
    setCategoryFilter("all");
    setPriceRangeId("all");
    setSearch("");
    setSort("featured");
    setPage(1);
  };

  const hasFilters =
    (!lockedType && typeFilter !== "all") ||
    categoryFilter !== "all" ||
    priceRangeId !== "all" ||
    search.trim() !== "";

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      {/* Header */}
      <div className="border-b border-secondary pb-8 mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              {eyebrow}
            </span>
            <Badge variant="muted">Demo Catalog · Sample Products &amp; Prices</Badge>
          </div>
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-primary">
            {title}
          </h1>
          <p className="text-sm text-muted max-w-xl">{subtitle}</p>
        </div>

        {/* Search, Price & Sort */}
        <div className="grid sm:grid-cols-3 gap-3 w-full lg:w-auto">
          <div className="sm:w-56">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search products..."
              aria-label="Search products"
              leftElement={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="sm:w-44">
            <Select
              value={priceRangeId}
              onChange={(e) => {
                setPriceRangeId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by price"
            >
              {PRICE_RANGES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-2 sm:w-48">
            <SlidersHorizontal className="w-4 h-4 text-muted shrink-0 hidden sm:block" />
            <Select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as typeof sort);
                setPage(1);
              }}
              aria-label="Sort products"
            >
              <option value="featured">Featured</option>
              <option value="trending">Trending</option>
              <option value="newest">Newest Drops</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Type Tabs (when on unified /shop) */}
      {showTypeTabs && (
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "all", label: "All Drops" },
                { value: "poster", label: "Posters" },
                { value: "sticker", label: "Stickers" },
                { value: "wall_pack", label: "Combo Packs" },
              ] as const
            ).map((tab) => (
              <button
                type="button"
                key={tab.value}
                onClick={() => {
                  setTypeFilter(tab.value);
                  setCategoryFilter("all");
                  setPage(1);
                }}
                className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-colors ${
                  typeFilter === tab.value
                    ? "bg-primary text-surface border-primary"
                    : "bg-surface text-primary border-secondary hover:border-primary/40"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="text-xs font-medium text-muted">
            {loading ? "Loading..." : `Showing ${filtered.length} published items`}
          </p>
        </div>
      )}

      {/* Category Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 max-w-full">
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("all");
              setPage(1);
            }}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
              categoryFilter === "all"
                ? "border-accent bg-accent text-primary"
                : "border-secondary bg-surface text-muted hover:border-primary hover:text-primary"
            }`}
          >
            All Categories
          </button>
          {visibleCategories.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => {
                setCategoryFilter(cat.slug);
                setPage(1);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                categoryFilter === cat.slug
                  ? "border-accent bg-accent text-primary"
                  : "border-secondary bg-surface text-muted hover:border-primary hover:text-primary"
              }`}
            >
              {cat.name}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-primary underline hover:text-primary"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
        {!showTypeTabs && (
          <p className="text-xs font-medium text-muted shrink-0">
            {loading ? "Loading..." : `${filtered.length} published items`}
          </p>
        )}
      </div>

      {/* Product Grid / Skeleton */}
      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : paginated.length === 0 ? (
        <div className="rounded-2xl border border-secondary bg-surface p-16 text-center space-y-4">
          <p className="font-display font-bold text-2xl">No matching products found</p>
          <p className="text-sm text-muted">
            Try clearing your search, price range, or category filter.
          </p>
          <Button variant="primary" onClick={clearFilters}>
            Reset All Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
            {paginated.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-12 pt-8 border-t border-secondary flex flex-wrap items-center justify-between gap-4"
            >
              <p className="text-xs text-muted">
                Page <strong className="text-primary">{safePage}</strong> of{" "}
                <strong className="text-primary">{totalPages}</strong> · Showing{" "}
                {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>

              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-label="Previous page"
                  className="h-9 px-3 rounded-xl border border-secondary bg-surface text-xs font-medium text-primary hover:border-primary disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>

                {Array.from({ length: totalPages }).map((_, idx) => {
                  const num = idx + 1;
                  return (
                    <button
                      type="button"
                      key={num}
                      onClick={() => {
                        setPage(num);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      aria-current={safePage === num ? "page" : undefined}
                      className={`h-9 w-9 rounded-xl border text-xs font-semibold transition-colors ${
                        safePage === num
                          ? "bg-accent border-accent text-white"
                          : "bg-surface border-secondary text-primary hover:border-primary"
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-label="Next page"
                  className="h-9 px-3 rounded-xl border border-secondary bg-surface text-xs font-medium text-primary hover:border-primary disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
