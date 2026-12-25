"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { getServices, shouldUseMockData } from "@/lib/firebase";
import {
  DEMO_CATEGORIES,
  DEMO_REVIEWS,
  type Category,
  type Product,
} from "@/lib/shared";
import { AnimatedHeroLogo } from "@/components/AnimatedHeroLogo";
import { CategoryTwoRowSlider } from "@/components/CategoryTwoRowSlider";
import { Reveal } from "@/components/MotionPrimitives";
import { ProductCarousel } from "@/components/ProductCarousel";
import { useStoreSettings } from "@/components/SettingsProvider";
import { buttonClasses } from "@/components/ui";

const GALLERY_WALL_ART = [
  {
    src: "/images/poster-ronin.svg",
    alt: "Crimson Sun Ronin poster on gallery wall",
    span: "col-span-2 row-span-2",
  },
  {
    src: "/images/poster-drift.svg",
    alt: "Midnight Run drift poster",
    span: "col-span-1 row-span-1",
  },
  {
    src: "/images/poster-vinyl.svg",
    alt: "Chrome Vinyl music poster",
    span: "col-span-1 row-span-1",
  },
  {
    src: "/images/poster-apex.svg",
    alt: "Apex Cricketers & Sports poster",
    span: "col-span-1 row-span-1",
  },
  {
    src: "/images/poster-minimal.svg",
    alt: "Bauhaus aesthetic poster",
    span: "col-span-1 row-span-1",
  },
  {
    src: "/images/poster-cinema.svg",
    alt: "Neo-noir cinema poster",
    span: "col-span-2 row-span-1",
  },
];

export default function HomePage() {
  const settings = useStoreSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);

  useEffect(() => {
    const services = getServices();
    services.products
      .listProducts({ publishedOnly: true })
      .then(setProducts)
      .catch(() => setProducts([]));
    services.products.listCategories().then(setCategories).catch(() => {});
  }, []);

  // Poster categories configured by admin (Anime, Music, Cricketers, etc.)
  const posterCategories = useMemo(
    () => categories.filter((c) => !c.productType || c.productType === "poster"),
    [categories]
  );

  // Limited trending poster collection (max 6)
  const trendingPosters = useMemo(() => {
    const posters = products.filter((p) => p.type === "poster");
    const trending = posters.filter((p) => p.trending);
    const list = trending.length >= 4 ? trending : posters;
    return list.slice(0, 6);
  }, [products]);

  const galleryWallArt =
    settings.storefront.galleryWallImages && settings.storefront.galleryWallImages.length > 0
      ? settings.storefront.galleryWallImages
      : GALLERY_WALL_ART;

  const reviews =
    settings.storefront.featuredReviews && settings.storefront.featuredReviews.length > 0
      ? settings.storefront.featuredReviews
      : shouldUseMockData()
        ? DEMO_REVIEWS.slice(0, 3)
        : [];

  return (
    <div className="w-full gz-paper-grain text-[#111111] overflow-x-clip">
      {/* 2 & 3. CENTERED ANIMATED LOGO + TWO MAIN CTA BUTTONS */}
      <section className="relative overflow-hidden border-b border-[#E6E4DF] bg-[#F7F4EB]">
        {/* Desktop & wide tablet full hero artwork */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 gz-hero-bg"
        />
        {/* Mobile & portrait tablet edge-adapted artwork */}
        <div
          aria-hidden="true"
          className="pointer-events-none md:hidden absolute inset-y-0 left-0 w-24 sm:w-36 opacity-80 gz-hero-edge-left"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none md:hidden absolute inset-y-0 right-0 w-24 sm:w-36 opacity-80 gz-hero-edge-right"
        />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14 sm:py-20 lg:py-24 flex flex-col items-center text-center">
          <AnimatedHeroLogo />

          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 w-full max-w-md sm:max-w-none">
            <Link
              href="/customize"
              className={buttonClasses({
                variant: "primary",
                size: "lg",
                className: "min-w-[210px]",
              })}
            >
              Customize Your Own
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/posters"
              className={buttonClasses({
                variant: "outline",
                size: "lg",
                className: "min-w-[210px] border-primary bg-surface/90",
              })}
            >
              Shop Posters
            </Link>
          </div>
        </div>
      </section>

      {/* 4. POSTER CATEGORIES IN TWO HORIZONTALLY SLIDING ROWS */}
      <section className="py-12 sm:py-16 lg:py-20 border-b border-[#E6E4DF] gz-section-fade">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <CategoryTwoRowSlider categories={posterCategories} />
        </div>
      </section>

      {/* 5. TRENDING POSTER COLLECTION (LIMITED + VIEW ALL) */}
      <section className="py-12 sm:py-16 lg:py-20 border-b border-[#E6E4DF] gz-section-fade">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <ProductCarousel
            eyebrow="Trending Now"
            title="Trending Poster Collection"
            viewAllHref="/posters"
            viewAllLabel="View All"
            products={trendingPosters}
          />
        </div>
      </section>

      {/* 6. GALLERY WALL SECTION */}
      <section className="py-12 sm:py-16 lg:py-20 border-b border-secondary bg-surface-subtle">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <Reveal className="lg:col-span-5 space-y-5 min-w-0">
            <span className="inline-block rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Gallery Wall
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-primary leading-tight">
              Curated posters arranged for your wall.
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Mix A3 statement prints with A4 and A5 frames on 300 GSM archival matte paper
              to build a balanced bedroom, desk, or studio gallery wall.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/shop?type=wall_pack"
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                Explore Wall Packs
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/customize/poster"
                className={buttonClasses({
                  variant: "outline",
                  size: "md",
                  className: "border-primary",
                })}
              >
                Print Your Own
              </Link>
            </div>
          </Reveal>

          <Reveal className="lg:col-span-7 min-w-0" delay={0.08}>
            <div className="rounded-2xl border border-secondary bg-surface p-4 sm:p-6 shadow-subtle">
              <div className="grid grid-cols-4 gap-3 sm:gap-4 auto-rows-[90px] sm:auto-rows-[120px] md:auto-rows-[135px]">
                {galleryWallArt.map((tile, idx) => {
                  const spanClass =
                    "span" in tile && typeof tile.span === "string"
                      ? tile.span
                      : idx === 0
                        ? "col-span-2 row-span-2"
                        : idx === galleryWallArt.length - 1
                          ? "col-span-2 row-span-1"
                          : "col-span-1 row-span-1";
                  return (
                    <div
                      key={`${tile.src}-${idx}`}
                      className={`${spanClass} overflow-hidden rounded-xl border-2 border-primary bg-surface p-1.5 shadow-subtle`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={tile.src}
                        alt={tile.alt}
                        loading="lazy"
                        className="h-full w-full object-cover rounded-lg"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. GENUINE CUSTOMER REVIEWS */}
      <section className="py-12 sm:py-16 lg:py-20 bg-background">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-8">
          <div>
            <span className="inline-block rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider mb-2">
              Customer Reviews
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-primary">
              What Customers Say
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reviews.map((rev, idx) => (
              <Reveal key={rev.id} delay={idx * 0.05}>
                <article className="h-full rounded-2xl border border-secondary bg-surface p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className={`w-4 h-4 ${
                            starIdx < rev.rating
                              ? "fill-accent text-primary"
                              : "text-secondary"
                          }`}
                        />
                      ))}
                    </div>
                    <h3 className="font-display font-bold text-base text-primary">
                      {rev.title}
                    </h3>
                    <p className="text-sm text-muted leading-relaxed">{rev.comment}</p>
                  </div>
                  <p className="text-xs font-semibold text-primary pt-3 border-t border-secondary">
                    {rev.authorName}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
