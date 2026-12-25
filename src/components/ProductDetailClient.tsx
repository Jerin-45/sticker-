"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
  ZoomIn,
} from "lucide-react";
import { getServices, shouldUseMockData } from "@/lib/firebase";
import {
  computeDiscountPercent,
  DEMO_REVIEWS,
  formatINR,
  formatPhoneForWaMe,
  formatShortDate,
  reviewInputSchema,
  type Product,
  type Review,
} from "@/lib/shared";
import { useCart } from "@/components/CartProvider";
import { useStoreSettings } from "@/components/SettingsProvider";
import { useToast } from "@/components/ToastProvider";
import { ProductCard } from "@/components/ProductCard";
import {
  Badge,
  Button,
  Dialog,
  Input,
  ProductDetailSkeleton,
  Textarea,
} from "@/components/ui";

type FinishOption = {
  id: "matte" | "glossy";
  label: string;
  note: string;
  surcharge: number;
};

const FINISH_OPTIONS: FinishOption[] = [
  {
    id: "matte",
    label: "Matte Finish",
    note: "Glare-free museum texture",
    surcharge: 0,
  },
  {
    id: "glossy",
    label: "Glossy Finish",
    note: "Vibrant high-sheen UV coat",
    surcharge: 20,
  },
];

export function ProductDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const { addItem, toggleWishlist, isWishlisted } = useCart();
  const { showToast } = useToast();
  const settings = useStoreSettings();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedFinish, setSelectedFinish] = useState<FinishOption["id"]>("matte");
  const [qty, setQty] = useState(1);
  const [withGlueDots, setWithGlueDots] = useState(false);
  const [framedPreview, setFramedPreview] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [zoomDialogOpen, setZoomDialogOpen] = useState(false);
  const [infoTab, setInfoTab] = useState<"specs" | "printing" | "shipping">("specs");

  // Hover zoom state on desktop gallery
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const mobileGalleryRef = useRef<HTMLDivElement>(null);

  // Review form
  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revError, setRevError] = useState<string | null>(null);

  useEffect(() => {
    const services = getServices();
    setLoading(true);
    services.products
      .getProductBySlug(slug)
      .then((found) => {
        setProduct(found);
        setActiveImage(0);
        setQty(1);
        if (found) {
          const firstInStockIdx = found.variants.findIndex((v) => v.stock > 0);
          const defaultIdx =
            found.variants.length > 1 && found.variants[1].stock > 0
              ? 1
              : firstInStockIdx >= 0
              ? firstInStockIdx
              : 0;
          setSelectedVariantIdx(defaultIdx);

          services.reviews
            .listReviewsByProduct(found.id)
            .then((revs) =>
              setReviews(
                revs.length > 0
                  ? revs
                  : shouldUseMockData()
                    ? DEMO_REVIEWS.slice(0, 2)
                    : []
              )
            );

          services.products.listProducts({ publishedOnly: true }).then((all) => {
            const sameCat = all.filter(
              (p) => p.id !== found.id && p.category === found.category
            );
            const fallback = all.filter(
              (p) => p.id !== found.id && p.category !== found.category
            );
            setRelated([...sameCat, ...fallback].slice(0, 4));
          });
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const variant = product?.variants[selectedVariantIdx] ?? product?.variants[0];
  const finishObj =
    FINISH_OPTIONS.find((f) => f.id === selectedFinish) ?? FINISH_OPTIONS[0];

  const isUnavailable =
    !product || !product.published || product.status !== "active";
  const isVariantOutOfStock = !variant || variant.stock <= 0 || !product?.inStock;
  const maxQty = variant && variant.stock > 0 ? Math.min(20, variant.stock) : 1;

  useEffect(() => {
    if (qty > maxQty) setQty(maxQty);
  }, [maxQty, qty]);

  const unitPrice = useMemo(() => {
    if (!variant) return 0;
    return variant.price + finishObj.surcharge;
  }, [variant, finishObj.surcharge]);

  const originalUnitPrice = useMemo(() => {
    if (!variant) return 0;
    const baseCompare = variant.compareAtPrice ?? variant.price;
    return baseCompare + finishObj.surcharge;
  }, [variant, finishObj.surcharge]);

  const lineUnitWithAddons = unitPrice + (withGlueDots ? 29 : 0);
  const totalPrice = lineUnitWithAddons * qty;
  const discount = computeDiscountPercent(unitPrice, originalUnitPrice);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (!product || isUnavailable || !variant) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-5">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary mx-auto">
          <AlertTriangle className="w-7 h-7 text-accent" />
        </div>
        <h1 className="font-display font-bold text-3xl text-primary">
          {product ? "Product Currently Unavailable" : "Product Not Found"}
        </h1>
        <p className="text-sm text-muted">
          This item is either unpublished, archived, or no longer available. Explore our
          live catalog to find similar prints and stickers.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/posters">
            <Button variant="primary" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Browse Posters
            </Button>
          </Link>
          <Link href="/stickers">
            <Button variant="outline">Browse Stickers</Button>
          </Link>
        </div>
      </div>
    );
  }

  const galleryImages =
    product.images.length > 0 ? product.images : ["/images/poster-drift.svg"];
  const wishlisted = isWishlisted(product.id);

  const buildCartPayload = () => ({
    key: `${product.id}__${variant.id}__${selectedFinish}${withGlueDots ? "__glue" : ""}`,
    productId: product.id,
    variantId: `${variant.id}_${selectedFinish}`,
    slug: product.slug,
    title: product.title,
    type: product.type,
    variantLabel: `${variant.label} · ${finishObj.label}`,
    selectedSize: variant.size,
    selectedFinish: finishObj.label,
    unitPrice,
    compareAtPrice: originalUnitPrice,
    quantity: qty,
    pieceCount: product.pieceCount,
    image: galleryImages[0],
    addOnGlueDots: withGlueDots,
  });

  const handleAddToCart = () => {
    if (isVariantOutOfStock) return;
    addItem(buildCartPayload(), true);
    showToast(`Added ${qty}× ${product.title} (${variant.size}, ${finishObj.label}) to cart`);
  };

  const handleBuyNow = () => {
    if (isVariantOutOfStock) return;
    addItem(buildCartPayload(), false);
    router.push("/checkout");
  };

  const handleDesktopMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  const scrollMobileGalleryTo = (idx: number) => {
    setActiveImage(idx);
    const el = mobileGalleryRef.current;
    if (!el) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
  };

  const handleMobileScroll = () => {
    const el = mobileGalleryRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (nextIdx !== activeImage && nextIdx >= 0 && nextIdx < galleryImages.length) {
      setActiveImage(nextIdx);
    }
  };

  const whatsappText = encodeURIComponent(
    `Hi ${settings.general.storeName}! I'm interested in "${product.title}" (${variant.label}, ${finishObj.label}, Qty: ${qty}). Is this available?`
  );
  const whatsappUrl = `https://wa.me/${formatPhoneForWaMe(
    settings.contact.whatsappNumber
  )}?text=${whatsappText}`;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = reviewInputSchema.safeParse({
      productId: product.id,
      authorName: revName,
      rating: revRating,
      title: revTitle,
      comment: revComment,
    });
    if (!parsed.success) {
      setRevError(parsed.error.issues[0]?.message ?? "Check review fields");
      return;
    }
    setRevError(null);
    const created = await getServices().reviews.createReview({
      ...parsed.data,
      verifiedPurchase: true,
    });
    setReviews((prev) => [created, ...prev]);
    setRevName("");
    setRevTitle("");
    setRevComment("");
    showToast("Thanks for your review!");
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 lg:py-12 pb-28 md:pb-12">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted mb-6">
        <Link href="/" className="hover:text-primary">Home</Link>
        <span>/</span>
        <Link
          href={product.type === "sticker" ? "/stickers" : "/posters"}
          className="hover:text-primary"
        >
          {product.type === "sticker" ? "Stickers" : "Posters"}
        </Link>
        <span>/</span>
        <span className="text-primary font-medium truncate">{product.title}</span>
      </div>

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14">
        {/* LEFT: IMAGE GALLERY (Mobile Swipeable + Desktop Zoom) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Mobile Swipeable Gallery */}
          <div className="sm:hidden relative">
            <div
              ref={mobileGalleryRef}
              onScroll={handleMobileScroll}
              className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar rounded-2xl border border-secondary bg-surface"
            >
              {galleryImages.map((img, idx) => (
                <div
                  key={idx}
                  className="snap-center shrink-0 w-full p-5 flex items-center justify-center min-h-[360px]"
                >
                  <img
                    src={img}
                    alt={`${product.title} view ${idx + 1}`}
                    className={`max-h-[420px] w-auto rounded-xl object-contain ${
                      framedPreview ? "border-[10px] border-primary p-2 bg-white shadow-card" : ""
                    }`}
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setZoomDialogOpen(true)}
              aria-label="Open full-screen image zoom"
              className="absolute top-3 right-3 h-9 w-9 rounded-xl bg-surface/95 border border-secondary flex items-center justify-center text-primary shadow-subtle"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            {galleryImages.length > 1 && (
              <div className="flex justify-center gap-1.5 mt-3">
                {galleryImages.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => scrollMobileGalleryTo(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      activeImage === idx ? "w-6 bg-accent" : "w-2 bg-secondary"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Desktop Large Gallery with Interactive Hover Zoom */}
          <div className="hidden sm:block space-y-4">
            <div
              onMouseEnter={() => setZoomActive(true)}
              onMouseLeave={() => setZoomActive(false)}
              onMouseMove={handleDesktopMouseMove}
              onClick={() => setZoomDialogOpen(true)}
              className="relative rounded-2xl border border-secondary bg-surface p-8 lg:p-10 flex items-center justify-center min-h-[500px] overflow-hidden cursor-zoom-in"
            >
              <div
                className={`relative overflow-hidden transition-transform duration-150 ${
                  framedPreview
                    ? "p-5 bg-white rounded-lg border-[14px] border-primary shadow-elevated"
                    : "rounded-xl shadow-card"
                }`}
              >
                <img
                  src={galleryImages[activeImage]}
                  alt={product.title}
                  style={
                    zoomActive
                      ? {
                          transform: "scale(1.65)",
                          transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                        }
                      : undefined
                  }
                  className={`max-h-[540px] w-auto object-contain transition-transform duration-150 ${
                    product.type === "sticker" ? "aspect-square" : "aspect-[3/4]"
                  }`}
                />
              </div>

              <div className="absolute top-4 left-4 flex items-center gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-background/95 border border-secondary px-3 py-1 text-[11px] font-medium text-muted">
                  <ZoomIn className="w-3.5 h-3.5 text-accent" />
                  Hover or click to zoom
                </span>
              </div>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImage((i) => (i - 1 + galleryImages.length) % galleryImages.length);
                    }}
                    aria-label="Previous image"
                    className="absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 rounded-xl bg-surface/90 border border-secondary flex items-center justify-center text-primary hover:border-primary shadow-subtle"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImage((i) => (i + 1) % galleryImages.length);
                    }}
                    aria-label="Next image"
                    className="absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 rounded-xl bg-surface/90 border border-secondary flex items-center justify-center text-primary hover:border-primary shadow-subtle"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {product.type === "poster" && (
                <Button
                  variant="dark"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFramedPreview((v) => !v);
                  }}
                  className="absolute bottom-4 right-4"
                >
                  {framedPreview ? "View Unframed" : "Preview Framed"}
                </Button>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="flex gap-3">
                {galleryImages.map((img, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    aria-label={`Select image ${idx + 1}`}
                    className={`h-24 w-20 rounded-xl border overflow-hidden transition-all ${
                      activeImage === idx
                        ? "border-primary ring-2 ring-primary/15"
                        : "border-secondary opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: PRODUCT DETAILS & BUY BOX */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge variant="dark">
                {product.type === "wall_pack"
                  ? "Combo Wall Pack"
                  : product.type === "sticker"
                  ? "Die-Cut Vinyl"
                  : "300 GSM Matte Poster"}
              </Badge>
              {product.isNewDrop && <Badge variant="accent">New Arrival</Badge>}
              {product.isDemo && <Badge variant="muted">Demo Product</Badge>}
              <span className="inline-flex items-center gap-1 text-xs text-muted ml-auto">
                <Star className="w-3.5 h-3.5 fill-[#FFD600] text-[#111111]" />
                <strong className="text-primary">{product.rating.toFixed(1)}</strong> ({product.reviewCount})
              </span>
            </div>

            <h1 className="font-display font-bold text-3xl sm:text-4xl text-primary leading-tight">
              {product.title}
            </h1>
            <p className="text-sm text-muted mt-1.5">{product.subtitle}</p>
          </div>

          {/* Dynamic Price + Stock Status */}
          <div className="pb-5 border-b border-secondary flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <span className="font-display font-bold text-3xl text-primary">
                {formatINR(unitPrice)}
              </span>
              {originalUnitPrice > unitPrice && (
                <>
                  <span className="text-base text-muted line-through">
                    {formatINR(originalUnitPrice)}
                  </span>
                  <Badge variant="accent">Save {discount}%</Badge>
                </>
              )}
            </div>

            {isVariantOutOfStock ? (
              <Badge variant="muted">Out of Stock</Badge>
            ) : variant.stock <= 10 ? (
              <Badge variant="accent">Only {variant.stock} left</Badge>
            ) : (
              <Badge variant="success">In Stock ({variant.stock} ready)</Badge>
            )}
          </div>

          {/* Size Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                1. Select {product.type === "sticker" ? "Pack Size" : "Size"}
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {product.variants.map((v, idx) => {
                const oos = v.stock <= 0;
                const selected = selectedVariantIdx === idx;
                return (
                  <button
                    type="button"
                    key={v.id}
                    onClick={() => setSelectedVariantIdx(idx)}
                    className={`rounded-xl p-3.5 border text-left transition-all ${
                      selected
                        ? "border-primary bg-primary text-surface shadow-subtle"
                        : "border-secondary bg-surface hover:border-primary/40"
                    } ${oos ? "opacity-55" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{v.size}</span>
                      {oos && (
                        <span className="text-[10px] font-semibold uppercase text-accent">
                          Sold Out
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        selected ? "text-surface/75" : "text-muted"
                      }`}
                    >
                      {v.label}
                    </p>
                    <p
                      className={`font-display text-sm font-bold mt-1.5 ${
                        selected ? "text-accent" : "text-primary"
                      }`}
                    >
                      {formatINR(v.price + finishObj.surcharge)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matte or Glossy Finish Selection */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-primary">
              2. Select Finish
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {FINISH_OPTIONS.map((f) => {
                const active = selectedFinish === f.id;
                return (
                  <button
                    type="button"
                    key={f.id}
                    onClick={() => setSelectedFinish(f.id)}
                    className={`rounded-xl p-3 border text-left transition-all ${
                      active
                        ? "border-primary bg-primary text-surface"
                        : "border-secondary bg-surface hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{f.label}</span>
                      <span className={`text-[11px] font-semibold ${active ? "text-accent" : "text-muted"}`}>
                        {f.surcharge === 0 ? "Included" : `+${formatINR(f.surcharge)}`}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-0.5 ${active ? "text-surface/75" : "text-muted"}`}>
                      {f.note}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Glue Dots */}
          {product.type === "poster" && (
            <label className="flex items-center justify-between rounded-xl border border-secondary bg-surface p-3.5 cursor-pointer hover:border-primary/40 transition-colors">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={withGlueDots}
                  onChange={(e) => setWithGlueDots(e.target.checked)}
                  className="accent-accent h-4 w-4 rounded"
                />
                <div>
                  <p className="text-sm font-semibold text-primary">
                    Add Damage-Free Wall Glue Dots
                  </p>
                  <p className="text-xs text-muted">
                    100 clear double-sided dots · safe on painted walls
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-primary">+₹29</span>
            </label>
          )}

          {/* Quantity & Primary CTAs */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-secondary bg-surface">
                <button
                  type="button"
                  disabled={isVariantOutOfStock || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-3 hover:bg-background rounded-l-xl disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  disabled={isVariantOutOfStock || qty >= maxQty}
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  className="px-3.5 py-3 hover:bg-background rounded-r-xl disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={isVariantOutOfStock}
                onClick={handleAddToCart}
              >
                {isVariantOutOfStock
                  ? "Out of Stock"
                  : `Add to Cart · ${formatINR(totalPrice)}`}
              </Button>

              <button
                type="button"
                onClick={() => {
                  toggleWishlist(product.id);
                  showToast(wishlisted ? "Removed from wishlist" : "Saved to wishlist", "info");
                }}
                aria-label="Save to wishlist"
                className={`h-12 px-4 rounded-xl border transition-colors ${
                  wishlisted
                    ? "bg-primary border-primary text-accent"
                    : "bg-surface border-secondary text-primary hover:border-primary"
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="dark"
                size="lg"
                fullWidth
                disabled={isVariantOutOfStock}
                leftIcon={<Zap className="w-4 h-4 text-accent" />}
                onClick={handleBuyNow}
              >
                Buy Now
              </Button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="h-12 px-5 rounded-xl border border-[#111111] bg-[#111111]/10 text-[#128C7E] hover:bg-[#111111] hover:text-white inline-flex items-center justify-center gap-2 text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Enquiry
              </a>
            </div>
          </div>

          {product.type === "poster" && (
            <div className="rounded-xl p-3.5 bg-surface border border-secondary flex items-center gap-2.5 text-xs text-primary">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <span>
                <strong>Order Rules:</strong> Minimum 5 posters per order (mix &amp; match any
                designs/sizes) · Min order ₹199 · Free delivery at ₹299+.
              </span>
            </div>
          )}

          {/* Description */}
          <p className="text-sm text-muted leading-relaxed pt-2 border-t border-secondary">
            {product.description}
          </p>

          {/* Product Specifications / Printing Quality / Shipping Tabs */}
          <div className="rounded-2xl border border-secondary bg-surface overflow-hidden">
            <div className="grid grid-cols-3 border-b border-secondary bg-background">
              {(
                [
                  { id: "specs", label: "Specifications" },
                  { id: "printing", label: "Print Quality" },
                  { id: "shipping", label: "Shipping" },
                ] as const
              ).map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setInfoTab(tab.id)}
                  className={`py-3 px-2 text-xs font-semibold transition-colors ${
                    infoTab === tab.id
                      ? "bg-surface text-primary border-b-2 border-accent"
                      : "text-muted hover:text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5 text-xs space-y-2.5 text-primary">
              {infoTab === "specs" && (
                <>
                  <div className="flex justify-between py-1 border-b border-secondary/60">
                    <span className="text-muted">SKU</span>
                    <span className="font-mono font-semibold">{variant.sku}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-secondary/60">
                    <span className="text-muted">Category</span>
                    <span className="font-semibold capitalize">{product.category.replace(/-/g, " ")}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-secondary/60">
                    <span className="text-muted">Material</span>
                    <span className="font-semibold text-right">{product.materialSpec}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-muted">Selected Finish</span>
                    <span className="font-semibold">{finishObj.label}</span>
                  </div>
                </>
              )}

              {infoTab === "printing" && (
                <div className="space-y-2.5 text-muted leading-relaxed">
                  <p className="flex items-start gap-2 text-primary">
                    <Layers className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                    <span>
                      <strong>Archival Color Density:</strong> Printed with fade-resistant
                      pigment inks calibrated for deep blacks and crisp highlights.
                    </span>
                  </p>
                  <p className="flex items-start gap-2 text-primary">
                    <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                    <span>{product.dimensionsNote}</span>
                  </p>
                </div>
              )}

              {infoTab === "shipping" && (
                <div className="space-y-2.5 text-muted leading-relaxed">
                  <p className="flex items-start gap-2 text-primary">
                    <Truck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span>
                      Dispatched in 24–48 hours in rigid bend-proof kraft mailers. Free
                      Pan-India delivery on orders of ₹299 or more (₹59 below).
                    </span>
                  </p>
                  <p className="flex items-start gap-2 text-primary">
                    <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                    <span>
                      Cash on Delivery available nationwide (+₹49). Free replacement within
                      48 hours for any transit damage.
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Zoom Lightbox */}
      <Dialog
        open={zoomDialogOpen}
        onClose={() => setZoomDialogOpen(false)}
        title={product.title}
        description={`${variant.label} · ${finishObj.label}`}
        maxWidthClass="max-w-3xl"
      >
        <div className="flex items-center justify-center bg-background rounded-xl p-4">
          <img
            src={galleryImages[activeImage]}
            alt={product.title}
            className="max-h-[70vh] w-auto rounded-lg object-contain"
          />
        </div>
      </Dialog>

      {/* Size Guide Dialog */}
      <Dialog
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        title="Poster & Sticker Size Guide"
        description="Compare dimensions to pick the best fit for your space."
      >
        <div className="space-y-3 text-sm">
          <div className="rounded-xl border border-secondary bg-background p-3.5 flex justify-between">
            <span className="font-semibold">A5 (5.8 × 8.3 in)</span>
            <span className="text-muted">Desk shelves &amp; mini collages</span>
          </div>
          <div className="rounded-xl border border-secondary bg-background p-3.5 flex justify-between">
            <span className="font-semibold">A4 (8.3 × 11.7 in)</span>
            <span className="text-muted">Standard room &amp; grid walls</span>
          </div>
          <div className="rounded-xl border border-secondary bg-background p-3.5 flex justify-between">
            <span className="font-semibold">A3 (11.7 × 16.5 in)</span>
            <span className="text-muted">Statement wall print</span>
          </div>
          <div className="rounded-xl border border-secondary bg-background p-3.5 flex justify-between">
            <span className="font-semibold">13 × 19 in Gallery</span>
            <span className="text-muted">Oversized centerpiece</span>
          </div>
        </div>
      </Dialog>

      {/* Reviews Section */}
      <section className="mt-20 pt-12 border-t border-secondary grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="font-display font-bold text-2xl">
              Customer Reviews ({reviews.length})
            </h2>
            <Badge variant="muted">Demo Sample</Badge>
          </div>
          {reviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl border border-secondary bg-surface p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm">{rev.authorName}</span>
                  {rev.verifiedPurchase && <Badge variant="success">Verified</Badge>}
                </div>
                <span className="text-xs text-muted">{formatShortDate(rev.createdAt)}</span>
              </div>
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < rev.rating ? "fill-[#FFD600] text-[#111111]" : "text-secondary"
                    }`}
                  />
                ))}
              </div>
              <p className="font-semibold text-sm">{rev.title}</p>
              <p className="text-sm text-muted">{rev.comment}</p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmitReview}
          className="lg:col-span-5 rounded-2xl border border-secondary bg-surface p-6 space-y-4 h-fit"
        >
          <h3 className="font-display font-bold text-lg">Write a Review</h3>
          <Input
            label="Your Name"
            value={revName}
            onChange={(e) => setRevName(e.target.value)}
            placeholder="e.g. Aarav"
          />
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted">Rating:</span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => setRevRating(star)}
                className="p-0.5"
                aria-label={`Rate ${star} stars`}
              >
                <Star
                  className={`w-5 h-5 ${
                    star <= revRating ? "fill-[#FFD600] text-[#111111]" : "text-secondary"
                  }`}
                />
              </button>
            ))}
          </div>
          <Input
            label="Headline"
            value={revTitle}
            onChange={(e) => setRevTitle(e.target.value)}
            placeholder="e.g. Insane matte texture!"
          />
          <Textarea
            label="Your Review"
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder="Tell everyone how it looks on your wall..."
            rows={3}
          />
          {revError && <p className="text-xs text-accent font-medium">{revError}</p>}
          <Button type="submit" variant="dark" fullWidth>
            Submit Review
          </Button>
        </form>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-secondary">
          <div className="flex items-center justify-between mb-8">
            <h2 className="font-display font-bold text-2xl">Related Products</h2>
            <Link
              href={product.type === "sticker" ? "/stickers" : "/posters"}
              className="text-xs font-semibold text-accent hover:underline"
            >
              View More
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Add to Cart Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-secondary px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-elevated flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-muted truncate">
            {variant.size} · {finishObj.label.replace(" Finish", "")}
          </p>
          <p className="font-display font-bold text-lg text-primary leading-tight">
            {formatINR(totalPrice)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="dark"
            size="sm"
            disabled={isVariantOutOfStock}
            onClick={handleBuyNow}
          >
            Buy Now
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isVariantOutOfStock}
            leftIcon={<PackageCheck className="w-3.5 h-3.5" />}
            onClick={handleAddToCart}
          >
            {isVariantOutOfStock ? "Sold Out" : "Add to Cart"}
          </Button>
        </div>
      </div>
    </div>
  );
}
