"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Plus, Star } from "lucide-react";
import { computeDiscountPercent, formatINR, type Product } from "@/lib/shared";
import { useCart } from "./CartProvider";
import { useToast } from "./ToastProvider";
import { Badge } from "./ui";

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
  const defaultVariant = product.variants[1] ?? product.variants[0];
  const discount = computeDiscountPercent(product.basePrice, product.compareAtPrice);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      key: `${product.id}__${defaultVariant.id}`,
      productId: product.id,
      variantId: defaultVariant.id,
      slug: product.slug,
      title: product.title,
      type: product.type,
      variantLabel: defaultVariant.label,
      selectedSize: defaultVariant.size,
      selectedFinish: defaultVariant.finish ?? product.finish,
      unitPrice: defaultVariant.price,
      compareAtPrice: defaultVariant.compareAtPrice,
      quantity: 1,
      image: product.images[0],
    });
    showToast(`Added ${product.title} (${defaultVariant.size}) to bag`);
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="group flex flex-col"
    >
      <Link href={`/product/${product.slug}`} className="block relative">
        <div
          className={`relative overflow-hidden rounded-2xl border ${
            product.type === "sticker" ? "aspect-square" : "aspect-[3/4]"
          } ${
            dark
              ? "bg-[#1A1A1A] border-white/10 group-hover:border-white/25"
              : "bg-surface border-secondary group-hover:border-primary/40 shadow-subtle group-hover:shadow-card"
          } transition-all duration-300`}
        >
          <img
            src={product.images[0]}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />

          {/* Top Badges */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {product.isNewDrop && <Badge variant="dark">New</Badge>}
            {product.bestseller && !product.isNewDrop && (
              <Badge variant="outline">Bestseller</Badge>
            )}
            {discount > 0 && <Badge variant="accent">-{discount}%</Badge>}
          </div>

          {/* Wishlist Button */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id);
              showToast(wishlisted ? "Removed from wishlist" : "Saved to wishlist", "info");
            }}
            aria-label={wishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
            className={`absolute top-3 right-3 h-10 w-10 sm:h-9 sm:w-9 rounded-full flex items-center justify-center border transition-colors ${
              wishlisted
                ? "bg-accent border-accent text-primary"
                : "bg-surface/95 border-secondary text-primary hover:bg-primary hover:text-surface"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${wishlisted ? "fill-current" : ""}`} />
          </button>

          {/* Quick Add CTA */}
          <button
            type="button"
            onClick={handleQuickAdd}
            className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 rounded-xl bg-accent text-primary py-2.5 text-xs font-semibold shadow-card opacity-100 sm:opacity-0 sm:translate-y-2 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 hover:bg-accent-hover transition-all duration-200"
          >
            <Plus className="w-3.5 h-3.5" />
            Quick Add · {defaultVariant.size}
          </button>
        </div>

        <div className="pt-3.5 flex items-start justify-between gap-3 px-0.5">
          <div className="min-w-0">
            <p className={`text-[11px] font-medium mb-0.5 ${dark ? "text-white/55" : "text-muted"}`}>
              {product.type === "wall_pack"
                ? `Wall Pack · ${product.pieceCount ?? 6} pcs`
                : product.type === "sticker"
                ? `Vinyl Stickers · ${product.pieceCount ?? 8} pcs`
                : "300 GSM Matte Poster"}
            </p>
            <h3
              className={`font-display font-bold text-[15px] leading-snug truncate ${
                dark ? "text-surface group-hover:text-primary" : "text-primary group-hover:text-primary"
              } transition-colors`}
            >
              {product.title}
            </h3>
            <div
              className={`mt-1 inline-flex items-center gap-1 text-xs ${
                dark ? "text-white/60" : "text-muted"
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-accent text-primary" />
              <span className="font-medium">{product.rating.toFixed(1)}</span>
              <span>({product.reviewCount})</span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className={`font-display font-bold text-sm ${dark ? "text-surface" : "text-primary"}`}>
              {formatINR(product.basePrice)}
            </p>
            {product.compareAtPrice && product.compareAtPrice > product.basePrice && (
              <p className={`text-xs line-through ${dark ? "text-white/40" : "text-muted/75"}`}>
                {formatINR(product.compareAtPrice)}
              </p>
            )}
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
