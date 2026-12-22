"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  DEMO_CATEGORIES,
  type Category,
  type Product,
  type ProductType,
} from "@/lib/shared";
import { ProductCard } from "./ProductCard";
import { Button, Input, ProductGridSkeleton, Select } from "./ui";

const PAGE_SIZE = 12;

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
  const [search, setSearch] = useState<string>(initialSearch);
  const [sort, setSort] = useState<
    "alpha_asc" | "alpha_desc" | "trending" | "price_asc" | "price_desc" | "newest"
  >("alpha_asc");
  const [page, setPage] = useState(1);
  const [categoryOpen, setCategoryOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!categoryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCategoryOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCategoryOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [categoryOpen]);

  const filtered = useMemo(() => {
    let list = products.filter((p) => p.published && p.status === "active");

    if (typeFilter !== "all") {
      list = list.filter((p) => p.type === typeFilter);
    }
    if (categoryFilter !== "all") {
      list = list.filter((p) => p.category === categoryFilter);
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
      case "alpha_desc":
        list.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "price_asc":
        list.sort((a, b) => {
          const pa = (a.variants[1] ?? a.variants[0])?.price ?? a.offerPrice;
          const pb = (b.variants[1] ?? b.variants[0])?.price ?? b.offerPrice;
          return pa - pb;
        });
        break;
      case "price_desc":
        list.sort((a, b) => {
          const pa = (a.variants[1] ?? a.variants[0])?.price ?? a.offerPrice;
          const pb = (b.variants[1] ?? b.variants[0])?.price ?? b.offerPrice;
          return pb - pa;
        });
        break;
      case "newest":
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case "trending":
        list.sort(
          (a, b) =>
            Number(b.trending) - Number(a.trending) || a.title.localeCompare(b.title)
        );
        break;
      case "alpha_asc":
      default:
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
    }
    return list;
  }, [products, typeFilter, categoryFilter, search, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const visibleCategories = useMemo(() => {
    if (lockedType === "poster") {
      return categories.filter((c) => !c.productType || c.productType === "poster");
    }
    if (lockedType === "sticker") {
      return categories.filter((c) => c.productType === "sticker" || c.slug === "stickers");
    }
    return categories;
  }, [categories, lockedType]);

  const activeCategoryLabel =
    categoryFilter === "all"
      ? lockedType === "poster"
        ? "All Posters"
        : "All Categories"
      : visibleCategories.find((c) => c.slug === categoryFilter)?.name ?? categoryFilter;

  const selectCategory = (slug: string) => {
    setCategoryFilter(slug);
    setPage(1);
    setCategoryOpen(false);
  };

  const clearFilters = () => {
    if (!lockedType) setTypeFilter("all");
    setCategoryFilter("all");
    setSearch("");
    setSort("alpha_asc");
    setPage(1);
  };

  const hasFilters =
    (!lockedType && typeFilter !== "all") ||
    categoryFilter !== "all" ||
    search.trim() !== "";

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      {/* Header */}
      <div className="border-b border-secondary pb-6 mb-6 space-y-2">
        <span className="inline-block rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
          {eyebrow}
        </span>
        <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-primary">
          {title}
        </h1>
        <p className="text-sm text-muted max-w-xl">{subtitle}</p>
      </div>

      {/* Prominent Category Button + Search + Optional Sort */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-7">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Prominent Category Button & Desktop Dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setCategoryOpen((o) => !o)}
              aria-expanded={categoryOpen}
              aria-haspopup="listbox"
              className="inline-flex items-center gap-2.5 rounded-xl bg-accent text-primary px-4 py-2.5 min-h-[44px] text-sm font-semibold shadow-subtle hover:bg-accent-hover transition-colors"
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span>Category: {activeCategoryLabel}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  categoryOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Desktop Dropdown */}
            {categoryOpen && (
              <div
                role="listbox"
                aria-label="Select category"
                className="hidden md:block absolute left-0 top-full mt-2 w-64 rounded-2xl border border-secondary bg-surface p-2 shadow-elevated z-40 max-h-80 overflow-y-auto"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={categoryFilter === "all"}
                  onClick={() => selectCategory("all")}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    categoryFilter === "all"
                      ? "bg-accent text-primary font-semibold"
                      : "text-primary hover:bg-surface-subtle"
                  }`}
                >
                  <span>{lockedType === "poster" ? "All Posters" : "All Categories"}</span>
                  {categoryFilter === "all" && <Check className="w-4 h-4" />}
                </button>
                {visibleCategories.map((cat) => {
                  const active = categoryFilter === cat.slug;
                  return (
                    <button
                      type="button"
                      role="option"
                      key={cat.id}
                      aria-selected={active}
                      onClick={() => selectCategory(cat.slug)}
                      className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "bg-accent text-primary font-semibold"
                          : "text-primary hover:bg-surface-subtle"
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {showTypeTabs && (
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "poster", label: "Posters" },
                  { value: "sticker", label: "Stickers" },
                  { value: "wall_pack", label: "Combos" },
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
                  className={`rounded-xl px-3.5 py-2 min-h-[44px] text-xs font-semibold border transition-colors ${
                    typeFilter === tab.value
                      ? "bg-primary text-surface border-primary"
                      : "bg-surface text-primary border-secondary hover:border-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-secondary bg-surface px-3 py-2 min-h-[44px] text-xs font-semibold text-primary hover:border-primary"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full md:w-auto">
          <div className="sm:w-56">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search posters..."
              aria-label="Search posters"
              leftElement={<Search className="w-4 h-4" />}
            />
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
              <option value="alpha_asc">Name: A to Z</option>
              <option value="alpha_desc">Name: Z to A</option>
              <option value="trending">Trending</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Drops</option>
            </Select>
          </div>
        </div>
      </div>

      <p className="text-xs font-medium text-muted mb-5">
        {loading ? "Loading..." : `Showing ${filtered.length} published items`}
      </p>

      {/* Mobile Bottom Sheet for Category Selection */}
      {categoryOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-primary/50 flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Choose category"
          onClick={() => setCategoryOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-surface border-t border-secondary p-5 pb-8 max-h-[78vh] overflow-y-auto space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-secondary mb-2" />
            <div className="flex items-center justify-between pb-2 border-b border-secondary">
              <h2 className="font-display font-bold text-lg text-primary">Select Category</h2>
              <button
                type="button"
                onClick={() => setCategoryOpen(false)}
                className="p-2 text-primary"
                aria-label="Close category selector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => selectCategory("all")}
                className={`w-full flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium min-h-[44px] ${
                  categoryFilter === "all"
                    ? "bg-accent text-primary font-semibold"
                    : "bg-surface-subtle text-primary"
                }`}
              >
                <span>{lockedType === "poster" ? "All Posters" : "All Categories"}</span>
                {categoryFilter === "all" && <Check className="w-4 h-4" />}
              </button>
              {visibleCategories.map((cat) => {
                const active = categoryFilter === cat.slug;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => selectCategory(cat.slug)}
                    className={`w-full flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium min-h-[44px] ${
                      active
                        ? "bg-accent text-primary font-semibold"
                        : "bg-surface-subtle text-primary"
                    }`}
                  >
                    <span>{cat.name}</span>
                    {active && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Product Grid: 2 cols mobile, 3 cols tablet, 4 cols laptop */}
      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : paginated.length === 0 ? (
        <div className="rounded-2xl border border-secondary bg-surface p-14 text-center space-y-4">
          <p className="font-display font-bold text-2xl">No matching products found</p>
          <p className="text-sm text-muted">
            Try clearing your search or choosing another category.
          </p>
          <Button variant="primary" onClick={clearFilters}>
            Show All
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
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
                          ? "bg-accent border-accent text-primary"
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
