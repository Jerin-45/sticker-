"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Heart,
  Layers,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { getServices } from "@genz/firebase";
import {
  computeDiscountPercent,
  DEMO_REVIEWS,
  formatINR,
  formatShortDate,
  reviewInputSchema,
  type Product,
  type Review,
} from "@genz/shared";
import { useCart } from "@/components/CartProvider";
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

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const { addItem, toggleWishlist, isWishlisted } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(1);
  const [qty, setQty] = useState(1);
  const [withGlueDots, setWithGlueDots] = useState(false);
  const [framedPreview, setFramedPreview] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [loading, setLoading] = useState(true);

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
        if (found) {
          setSelectedVariantIdx(found.variants.length > 1 ? 1 : 0);
          services.reviews
            .listReviewsByProduct(found.id)
            .then((revs) =>
              setReviews(revs.length > 0 ? revs : DEMO_REVIEWS.slice(0, 2))
            );
          services.products.listProducts().then((all) => {
            setRelated(all.filter((p) => p.id !== found.id).slice(0, 4));
          });
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-24 text-center space-y-4">
        <h1 className="font-display font-bold text-3xl">Drop not found</h1>
        <Link href="/shop" className="inline-block">
          <Button variant="dark" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Shop
          </Button>
        </Link>
      </div>
    );
  }

  const variant = product.variants[selectedVariantIdx] ?? product.variants[0];
  const discount = computeDiscountPercent(variant.price, variant.compareAtPrice);
  const wishlisted = isWishlisted(product.id);

  const handleAddToCart = () => {
    addItem({
      key: `${product.id}__${variant.id}${withGlueDots ? "__glue" : ""}`,
      productId: product.id,
      variantId: variant.id,
      slug: product.slug,
      title: product.title,
      type: product.type,
      variantLabel: variant.label,
      unitPrice: variant.price,
      compareAtPrice: variant.compareAtPrice,
      quantity: qty,
      image: product.images[0],
      addOnGlueDots: withGlueDots,
    });
    showToast(`Added ${qty}× ${product.title} (${variant.size}) to bag`);
  };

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
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Catalog
      </Link>

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative rounded-2xl border border-secondary bg-surface p-5 sm:p-10 flex items-center justify-center min-h-[420px]">
            <div
              className={`relative overflow-hidden transition-all duration-300 ${
                framedPreview
                  ? "p-4 sm:p-6 bg-white rounded-lg border-[14px] border-primary shadow-elevated"
                  : "rounded-xl shadow-card"
              }`}
            >
              <img
                src={product.images[activeImage] ?? product.images[0]}
                alt={product.title}
                className={`max-h-[540px] w-auto object-contain ${
                  product.type === "sticker" ? "aspect-square" : "aspect-[3/4]"
                }`}
              />
            </div>

            {product.type === "poster" && (
              <Button
                variant="dark"
                size="sm"
                onClick={() => setFramedPreview((v) => !v)}
                className="absolute bottom-4 right-4"
              >
                {framedPreview ? "View Unframed" : "Preview Framed"}
              </Button>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3">
              {product.images.map((img, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  aria-label={`View image ${idx + 1}`}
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

        {/* Buy Box */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge variant="dark">
                {product.type === "wall_pack"
                  ? "Wall Setup Pack"
                  : product.type === "sticker"
                  ? "Die-Cut Vinyl"
                  : "300 GSM Matte Poster"}
              </Badge>
              {product.isNewDrop && <Badge variant="accent">New Drop</Badge>}
              <span className="inline-flex items-center gap-1 text-xs text-muted ml-auto">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <strong className="text-primary">{product.rating.toFixed(1)}</strong> ({product.reviewCount})
              </span>
            </div>

            <h1 className="font-display font-bold text-3xl sm:text-4xl text-primary leading-tight">
              {product.title}
            </h1>
            <p className="text-sm text-muted mt-1.5">{product.subtitle}</p>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3 pb-5 border-b border-secondary">
            <span className="font-display font-bold text-3xl text-primary">
              {formatINR(variant.price)}
            </span>
            {variant.compareAtPrice && variant.compareAtPrice > variant.price && (
              <>
                <span className="text-base text-muted line-through">
                  {formatINR(variant.compareAtPrice)}
                </span>
                <Badge variant="accent">Save {discount}%</Badge>
              </>
            )}
          </div>

          {/* Variant Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Select {product.type === "sticker" ? "Pack Size" : "Dimensions"}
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
              {product.variants.map((v, idx) => (
                <button
                  type="button"
                  key={v.id}
                  onClick={() => setSelectedVariantIdx(idx)}
                  className={`rounded-xl p-3.5 border text-left transition-all ${
                    selectedVariantIdx === idx
                      ? "border-primary bg-primary text-surface shadow-subtle"
                      : "border-secondary bg-surface hover:border-primary/40"
                  }`}
                >
                  <p className="text-xs font-bold">{v.size}</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      selectedVariantIdx === idx ? "text-surface/75" : "text-muted"
                    }`}
                  >
                    {v.label}
                  </p>
                  <p
                    className={`font-display text-sm font-bold mt-1.5 ${
                      selectedVariantIdx === idx ? "text-accent" : "text-primary"
                    }`}
                  >
                    {formatINR(v.price)}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Glue Dots add-on */}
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

          {/* Bundle callout */}
          {product.type === "poster" && (
            <div className="rounded-xl p-3.5 bg-surface border border-secondary flex items-center gap-2.5 text-xs text-primary">
              <Sparkles className="w-4 h-4 text-accent shrink-0" />
              <span>
                <strong>Auto-Bundle:</strong> Buy 3+ posters for 12% off · 4+ for 20% off · 6+ for 25% off.
              </span>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex gap-3">
            <div className="inline-flex items-center rounded-xl border border-secondary bg-surface">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-3 hover:bg-background rounded-l-xl"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="px-3.5 py-3 hover:bg-background rounded-r-xl"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={handleAddToCart}
            >
              Add to Bag · {formatINR((variant.price + (withGlueDots ? 29 : 0)) * qty)}
            </Button>
            <button
              type="button"
              onClick={() => {
                toggleWishlist(product.id);
                showToast(wishlisted ? "Removed from wishlist" : "Saved to wishlist", "info");
              }}
              aria-label="Save to wishlist"
              className={`px-4 rounded-xl border transition-colors ${
                wishlisted
                  ? "bg-primary border-primary text-accent"
                  : "bg-surface border-secondary text-primary hover:border-primary"
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Description & Specs */}
          <div className="pt-5 border-t border-secondary space-y-4">
            <p className="text-sm text-muted leading-relaxed">{product.description}</p>
            <div className="space-y-2.5 text-xs text-primary">
              <div className="flex items-start gap-2.5">
                <Layers className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>{product.materialSpec}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>{product.dimensionsNote}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>Dispatched in 24–48 hrs · Free shipping over ₹499</span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>Damage-proof replacement guarantee on transit bends</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Size Guide Dialog */}
      <Dialog
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        title="Poster & Sticker Size Guide"
        description="Compare print dimensions to find the right fit for your wall or gear."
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
          <h2 className="font-display font-bold text-2xl">
            Wall Reviews ({reviews.length})
          </h2>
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
                      i < rev.rating ? "fill-amber-400 text-amber-400" : "text-secondary"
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
                    star <= revRating ? "fill-amber-400 text-amber-400" : "text-secondary"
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
          <h2 className="font-display font-bold text-2xl mb-8">Pair It With</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
