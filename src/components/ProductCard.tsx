"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Plus } from "lucide-react";
import { formatINR, type Product } from "@/lib/shared";
import { useCart } from "./CartProvider";
import { useToast } from "./ToastProvider";

export function ProductCard({
  product,
  dark = false,
}: {
  product: Product;
  dark?: boolean;
}) {
  const { addItem, toggleWishlist, isWishlisted } = useCart();
  const { showToast } = useToast();
  const wishlisted = isWishlisted(product.id);
  const selectedVariant = product.variants[1] ?? product.variants[0];
  const displayPrice = selectedVariant?.price ?? product.offerPrice ?? product.basePrice;
  const comparePrice = selectedVariant?.compareAtPrice;
  const isUnavailable = !product.published || product.status !== "active";
  const isOutOfStock =
    isUnavailable ||
    !product.inStock ||
    !selectedVariant ||
    selectedVariant.stock <= 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!selectedVariant || isOutOfStock) return;
    addItem({
      key: `${product.id}__${selectedVariant.id}`,
      productId: product.id,
      variantId: selectedVariant.id,
      slug: product.slug,
      title: product.title,
      type: product.type,
      variantLabel: selectedVariant.label,
      selectedSize: selectedVariant.size,
      selectedFinish: selectedVariant.finish ?? product.finish,
      unitPrice: selectedVariant.price,
      compareAtPrice: selectedVariant.compareAtPrice,
      quantity: 1,
      pieceCount: product.pieceCount,
      image: product.images[0],
    });
    showToast(`Added ${product.title} (${selectedVariant.size}) to cart`);
  };

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col h-full min-w-0"
    >
      <div
        className={`relative overflow-hidden rounded-2xl border ${
          product.type === "sticker" ? "aspect-square" : "aspect-[3/4]"
        } ${
          dark
            ? "bg-[#1A1A1A] border-white/10 group-hover:border-white/25"
            : "bg-surface-subtle border-secondary group-hover:border-primary shadow-subtle group-hover:shadow-card"
        } transition-all duration-300`}
      >
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.images[0]}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-contain p-2 transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {/* Wishlist Button (sibling of Link — avoids nested interactive controls) */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
            showToast(wishlisted ? "Removed from wishlist" : "Saved to wishlist", "info");
          }}
          aria-label={
            wishlisted
              ? `Remove ${product.title} from wishlist`
              : `Save ${product.title} to wishlist`
          }
          className={`absolute top-2.5 right-2.5 z-10 h-9 w-9 rounded-full flex items-center justify-center border transition-colors ${
            wishlisted
              ? "bg-accent border-accent text-primary"
              : "bg-surface/95 border-secondary text-primary hover:bg-primary hover:text-surface"
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className="pt-3 flex flex-col flex-1 justify-between gap-2.5 min-w-0">
        <Link href={`/product/${product.slug}`} className="flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <h3
              className={`font-display font-bold text-sm sm:text-[15px] leading-snug line-clamp-2 ${
                dark ? "text-surface" : "text-primary"
              }`}
            >
              {product.title}
            </h3>
            {selectedVariant?.size && (
              <p className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-muted"}`}>
                Size: {selectedVariant.size}
              </p>
            )}
          </div>

          <div className="text-right shrink-0">
            <p className={`font-display font-bold text-sm sm:text-base ${dark ? "text-surface" : "text-primary"}`}>
              {formatINR(displayPrice)}
            </p>
            {comparePrice && comparePrice > displayPrice && (
              <p className={`text-[11px] line-through ${dark ? "text-white/40" : "text-muted/75"}`}>
                {formatINR(comparePrice)}
              </p>
            )}
          </div>
        </Link>

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent text-primary px-3 py-2 text-xs font-semibold hover:bg-accent-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          {isOutOfStock ? "Out of Stock" : "Add to Cart"}
        </button>
      </div>
    </motion.article>
  );
}
