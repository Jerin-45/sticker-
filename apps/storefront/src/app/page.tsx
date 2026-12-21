"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Instagram,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  Sticker,
  Truck,
  Wand2,
} from "lucide-react";
import { getServices } from "@genz/firebase";
import {
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  DEMO_REVIEWS,
  type Category,
  type Product,
} from "@genz/shared";
import { DropMarquee, Reveal } from "@/components/MotionPrimitives";
import { ProductCarousel } from "@/components/ProductCarousel";
import { FaqAccordion, type FaqItem } from "@/components/FaqAccordion";
import { Badge, buttonClasses } from "@/components/ui";

const TRUST_SPECS = [
  { icon: Layers, label: "300 GSM Archival Matte" },
  { icon: ShieldCheck, label: "Waterproof UV Vinyl" },
  { icon: Truck, label: "Free Shipping Over ₹499" },
  { icon: Wand2, label: "Live Custom Print Studio" },
];

const COMBO_TIERS = [
  {
    qty: "3+ Posters",
    discount: "12% OFF",
    title: "Trio Starter",
    desc: "Ideal for above-desk triptychs and compact bedroom corners.",
    badge: "Auto-Applied",
  },
  {
    qty: "4+ Posters",
    discount: "20% OFF",
    title: "Wall Builder",
    desc: "Our most popular bundle for balanced asymmetrical wall grids.",
    badge: "Best Value",
    featured: true,
  },
  {
    qty: "6+ Posters",
    discount: "25% OFF",
    title: "Mega Room Drop",
    desc: "Full-wall transformation with maximum savings in your bag.",
    badge: "Max Savings",
  },
];

const IG_TILES = [
  { img: "/images/hero-wall.svg", label: "@arjun.setups · 9-pack grid" },
  { img: "/images/poster-drift.svg", label: "Midnight Run · A3 matte" },
  { img: "/images/stickers-holo.svg", label: "Holo drop restocked" },
  { img: "/images/poster-ronin.svg", label: "Crimson Sun · framed" },
  { img: "/images/stickers-pack.svg", label: "Y2K laptop bomb" },
  { img: "/images/wall-pack-collage.svg", label: "Studio Wall · Bengaluru" },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "What paper & ink quality do you use for wall posters?",
    answer:
      "Every poster is printed on heavyweight 300 GSM archival matte art board using fade-resistant pigment inks. The matte finish eliminates harsh glare from room lights and LED strips.",
  },
  {
    question: "Are GENZ POSTERS stickers waterproof and laptop-safe?",
    answer:
      "Yes. Our die-cut stickers are printed on 120-micron PVC vinyl with a UV-protective laminate. They are waterproof, scratch-resistant, and peel off cleanly without sticky residue.",
  },
  {
    question: "How do Combo Offers and bundle discounts work?",
    answer:
      "Multi-buy poster discounts apply automatically in your cart—no coupon needed: 12% off on 3+ posters, 20% off on 4+ posters, and 25% off on 6+ posters. You can also stack eligible promo codes like GENZ10.",
  },
  {
    question: "How can I create a custom poster or custom sticker pack?",
    answer:
      "Head to our Custom Studio, upload your photo or graphic, pick your size, finish, border, or die-cut shape, and preview it live before adding it straight to your bag.",
  },
  {
    question: "How fast is shipping and what if a print arrives damaged?",
    answer:
      "Orders ship within 24–48 hours in rigid bend-proof mailers across India. Delivery takes 3–6 business days, and any transit damage is replaced free within 48 hours of reporting.",
  },
];

export default function HomePage() {
  const prefersReducedMotion = useReducedMotion();
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);

  useEffect(() => {
    const services = getServices();
    services.products.listProducts().then(setProducts).catch(() => {});
    services.products.listCategories().then(setCategories).catch(() => {});
  }, []);

  const trendingPosters = products.filter((p) => p.type === "poster");
  const bestSellingStickers = products.filter((p) => p.type === "sticker");
  const newArrivals = [...products].sort((a, b) =>
    Number(b.isNewDrop) - Number(a.isNewDrop) || b.createdAt.localeCompare(a.createdAt)
  );
  const wallPacks = products.filter((p) => p.type === "wall_pack").slice(0, 2);

  return (
    <div className="w-full">
      {/* 3 & 4. PREMIUM ANIMATED HERO SECTION WITH POSTER COLLAGE & CTAs */}
      <section className="bg-background border-b border-secondary overflow-hidden">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-12 lg:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 min-w-0 space-y-6">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38 }}
              className="inline-flex items-center gap-2 rounded-full border border-secondary bg-surface px-3.5 py-1.5 text-xs font-medium text-primary shadow-subtle"
            >
              <span className="h-2 w-2 rounded-full bg-accent" />
              Your Space. Your Vibe. · Drop 04 Live
            </motion.div>

            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.04 }}
              className="font-display font-bold text-[clamp(2.6rem,5.4vw,4.85rem)] leading-[0.98] tracking-[-0.03em] text-primary"
            >
              Wall art &amp; vinyls
              <br />
              built for <span className="text-accent">your</span> space.
            </motion.h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="text-base sm:text-lg text-muted max-w-xl leading-relaxed"
            >
              Museum-grade 300 GSM matte wall posters, waterproof die-cut stickers, and a
              live Custom Studio to print your own photos and designs.
            </motion.p>

            {/* Primary CTAs */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="flex flex-wrap gap-3 pt-1"
            >
              <Link
                href="/posters"
                className={buttonClasses({ variant: "primary", size: "lg" })}
              >
                Shop Posters
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/customize"
                className={buttonClasses({ variant: "outline", size: "lg" })}
              >
                <Sparkles className="w-4 h-4 text-accent" />
                Create Your Own
              </Link>
            </motion.div>

            {/* Trust strip */}
            <div className="pt-6 border-t border-secondary grid grid-cols-2 sm:grid-cols-4 gap-3">
              {TRUST_SPECS.map((spec) => (
                <div key={spec.label} className="flex items-center gap-2 text-xs text-primary font-medium">
                  <spec.icon className="w-4 h-4 text-accent shrink-0" />
                  <span className="leading-tight">{spec.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Animated Editorial Poster Collage */}
          <div className="lg:col-span-6 min-w-0 relative">
            <div className="grid grid-cols-12 gap-3 sm:gap-4 items-center">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="col-span-7 min-w-0 rounded-2xl border border-secondary bg-surface p-2.5 shadow-elevated"
              >
                <img
                  src="/images/hero-wall.svg"
                  alt="GENZ POSTERS gallery wall setup"
                  className="w-full rounded-xl aspect-[4/3] object-cover"
                />
              </motion.div>

              <div className="col-span-5 min-w-0 space-y-3 sm:space-y-4">
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.14 }}
                  className="rounded-2xl border border-secondary bg-surface p-2 shadow-card"
                >
                  <img
                    src="/images/poster-drift.svg"
                    alt="Midnight Tokyo Drift Poster"
                    className="w-full rounded-xl aspect-[3/4] object-cover"
                  />
                </motion.div>
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="rounded-2xl border border-secondary bg-surface p-2 shadow-card"
                >
                  <img
                    src="/images/stickers-pack.svg"
                    alt="Y2K Street Vinyl Sticker Pack"
                    className="w-full rounded-xl aspect-square object-cover"
                  />
                </motion.div>
              </div>
            </div>

            <div className="hidden sm:flex absolute -bottom-3 left-4 rounded-2xl bg-primary text-surface px-4 py-3 shadow-elevated items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-accent" />
              <div className="text-xs">
                <p className="font-semibold">Buy 4+ Posters → 20% Off</p>
                <p className="text-surface/65 text-[11px]">Auto-applied in cart</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <DropMarquee
        items={[
          "YOUR SPACE. YOUR VIBE.",
          "300 GSM ARCHIVAL MATTE",
          "WATERPROOF DIE-CUT VINYL",
          "CUSTOM PHOTO POSTERS",
          "FREE SHIPPING OVER ₹499",
          "CASH ON DELIVERY",
        ]}
      />

      {/* 5. SHOP BY CATEGORY */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1.5">
              Curated Aesthetics
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-primary">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-accent transition-colors self-start sm:self-auto"
          >
            Explore All Categories <ArrowRight className="w-4 h-4" />
          </Link>
        </Reveal>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {categories.map((cat, idx) => (
            <Reveal key={cat.id} delay={idx * 0.03}>
              <Link
                href={
                  cat.productType === "sticker"
                    ? "/stickers"
                    : cat.productType === "wall_pack"
                    ? "/shop?type=wall_pack"
                    : `/posters?category=${cat.slug}`
                }
                className="group block rounded-2xl border border-secondary bg-surface hover:border-primary/40 shadow-subtle hover:shadow-card transition-all overflow-hidden"
              >
                <div className="aspect-[4/5] overflow-hidden bg-background">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="px-3 py-2.5 flex items-center justify-between gap-1.5">
                  <span className="font-display font-semibold text-xs text-primary truncate">
                    {cat.name}
                  </span>
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.accentColor }}
                  />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 6. TRENDING POSTERS (SWIPEABLE AUTO-SCROLLING CAROUSEL) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pb-16 lg:pb-20">
        <ProductCarousel
          eyebrow="Most Hung Right Now"
          title="Trending Posters"
          viewAllHref="/posters"
          viewAllLabel="All Posters"
          products={trendingPosters}
          autoScrollIntervalMs={3800}
        />
      </section>

      {/* 7. BEST-SELLING STICKERS (DARK SWIPEABLE CAROUSEL) */}
      <section className="bg-primary text-surface py-16 lg:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <ProductCarousel
            eyebrow="Laptops · Helmets · Bottles"
            title="Best-Selling Stickers"
            viewAllHref="/stickers"
            viewAllLabel="All Stickers"
            products={bestSellingStickers}
            dark
            autoScrollIntervalMs={4200}
          />
        </div>
      </section>

      {/* 8. NEW ARRIVALS (SWIPEABLE CAROUSEL) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20 border-b border-secondary">
        <ProductCarousel
          eyebrow="Fresh Off the Press"
          title="New Arrivals"
          viewAllHref="/shop"
          viewAllLabel="Shop New Drops"
          products={newArrivals}
          autoScrollIntervalMs={4000}
        />
      </section>

      {/* 9. CUSTOMIZE YOUR OWN POSTER */}
      <section className="bg-surface border-b border-secondary">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <Reveal className="lg:col-span-6 min-w-0 space-y-5">
            <Badge variant="accent">
              <Sparkles className="w-3 h-3" /> Custom Poster Studio
            </Badge>
            <h2 className="font-display font-bold text-3xl sm:text-5xl leading-[1.03] text-primary">
              Customize Your Own Poster
            </h2>
            <p className="text-sm sm:text-base text-muted max-w-lg leading-relaxed">
              Turn concert photos, 35mm film shots, car builds, or original illustrations into
              museum-grade 300 GSM matte wall art. Choose A5 to 13×19&quot;, gallery borders,
              or matte black framing with live preview.
            </p>
            <ul className="space-y-2 text-sm text-primary">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                Live border &amp; Polaroid caption preview
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                Optional matte black frame &amp; wall glue dots
              </li>
            </ul>
            <div className="pt-2">
              <Link
                href="/customize/poster"
                className={buttonClasses({ variant: "primary", size: "lg" })}
              >
                Create Custom Poster <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-6 min-w-0">
            <div className="rounded-2xl border border-secondary bg-background p-3 shadow-card">
              <img
                src="/images/poster-custom-studio.svg"
                alt="Custom poster studio flat-lay"
                loading="lazy"
                className="w-full rounded-xl aspect-[4/3] object-cover"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 10. CUSTOMIZE YOUR OWN STICKER */}
      <section className="bg-background border-b border-secondary">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <Reveal className="lg:col-span-6 min-w-0 order-2 lg:order-1">
            <div className="rounded-2xl border border-secondary bg-surface p-3 shadow-card grid grid-cols-2 gap-3">
              <img
                src="/images/stickers-pack.svg"
                alt="Custom die-cut matte stickers"
                loading="lazy"
                className="w-full rounded-xl aspect-square object-cover"
              />
              <img
                src="/images/stickers-holo.svg"
                alt="Custom holographic vinyl stickers"
                loading="lazy"
                className="w-full rounded-xl aspect-square object-cover"
              />
            </div>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-6 min-w-0 order-1 lg:order-2 space-y-5">
            <Badge variant="dark">
              <Sticker className="w-3 h-3" /> Custom Sticker Studio
            </Badge>
            <h2 className="font-display font-bold text-3xl sm:text-5xl leading-[1.03] text-primary">
              Customize Your Own Sticker Pack
            </h2>
            <p className="text-sm sm:text-base text-muted max-w-lg leading-relaxed">
              Upload logos, memes, club badges, or pet portraits. Pick die-cut contour,
              circle, or retro pill shapes in matte, glossy, or holographic vinyl—with up to
              35% bulk pack savings.
            </p>
            <ul className="space-y-2 text-sm text-primary">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                Packs of 5, 10, 25, or 50 weatherproof stickers
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                Optional designer proof review before printing
              </li>
            </ul>
            <div className="pt-2">
              <Link
                href="/customize/sticker"
                className={buttonClasses({ variant: "primary", size: "lg" })}
              >
                Create Custom Stickers <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 11. COMBO OFFERS */}
      <section className="bg-surface border-b border-secondary">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20 space-y-12">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1.5">
                Build Your Wall &amp; Save
              </p>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-primary">
                Combo Offers &amp; Wall Packs
              </h2>
            </div>
            <Link
              href="/shop?type=wall_pack"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-accent"
            >
              All Wall Packs <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>

          {/* Auto-Bundle Tiers */}
          <div className="grid md:grid-cols-3 gap-5">
            {COMBO_TIERS.map((tier) => (
              <div
                key={tier.title}
                className={`rounded-2xl p-6 border flex flex-col justify-between gap-4 ${
                  tier.featured
                    ? "bg-primary text-surface border-primary shadow-card"
                    : "bg-background text-primary border-secondary"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                      {tier.qty}
                    </span>
                    <Badge variant={tier.featured ? "accent" : "outline"}>{tier.badge}</Badge>
                  </div>
                  <p className="font-display font-bold text-3xl">{tier.discount}</p>
                  <p className="font-display font-semibold text-lg">{tier.title}</p>
                  <p className={`text-sm ${tier.featured ? "text-surface/75" : "text-muted"}`}>
                    {tier.desc}
                  </p>
                </div>
                <Link
                  href="/shop?type=poster"
                  className={buttonClasses({
                    variant: tier.featured ? "primary" : "outline",
                    size: "sm",
                  })}
                >
                  Mix &amp; Match Posters
                </Link>
              </div>
            ))}
          </div>

          {/* Curated Wall Packs */}
          <div className="grid md:grid-cols-2 gap-6">
            {wallPacks.map((pack) => (
              <Link
                key={pack.id}
                href={`/product/${pack.slug}`}
                className="group block rounded-2xl border border-secondary bg-background hover:border-primary/40 shadow-subtle hover:shadow-card transition-all overflow-hidden"
              >
                <div className="aspect-[16/10] overflow-hidden bg-surface">
                  <img
                    src={pack.images[0]}
                    alt={pack.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-accent">
                      Pre-Curated Pack · Glue dots included
                    </span>
                    <h3 className="font-display font-bold text-xl mt-1 text-primary group-hover:text-accent transition-colors">
                      {pack.title}
                    </h3>
                    <p className="text-sm text-muted mt-1">{pack.subtitle}</p>
                  </div>
                  <span className={buttonClasses({ variant: "primary", size: "md", className: "shrink-0" })}>
                    From ₹{pack.basePrice}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 12. CUSTOMER REVIEWS (CLEARLY IDENTIFIED DEMO CONTENT) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20 border-b border-secondary">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <Badge variant="muted" className="mb-2">
              Demo Customer Reviews · Sample Data
            </Badge>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-primary">
              Loved by 1,200+ Setups
            </h2>
          </div>
          <p className="text-xs text-muted max-w-xs">
            Sample reviews displayed for client demonstration. Live customer reviews are
            managed per product.
          </p>
        </Reveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {DEMO_REVIEWS.map((rev, idx) => (
            <Reveal key={rev.id} delay={idx * 0.04}>
              <div className="h-full rounded-2xl border border-secondary bg-surface p-6 flex flex-col justify-between gap-4 shadow-subtle">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <Badge variant="outline">Demo Review</Badge>
                  </div>
                  <h3 className="font-display font-bold text-base text-primary">{rev.title}</h3>
                  <p className="text-sm text-muted leading-relaxed">“{rev.comment}”</p>
                </div>
                <div className="pt-3 border-t border-secondary flex items-center justify-between text-xs">
                  <span className="font-semibold text-primary">{rev.authorName}</span>
                  <span className="text-emerald-700 font-medium">Verified Sample</span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 13. INSTAGRAM SHOWCASE */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20 border-b border-secondary">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1.5">
              Community Wall Gallery
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-primary">
              @_genz_posters_ on Instagram
            </h2>
          </div>
          <a
            href="https://www.instagram.com/_genz_posters_/"
            target="_blank"
            rel="noreferrer"
            className={buttonClasses({ variant: "dark", size: "md" })}
          >
            <Instagram className="w-4 h-4" />
            Follow @_genz_posters_
          </a>
        </Reveal>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {IG_TILES.map((tile, idx) => (
            <a
              key={idx}
              href="https://www.instagram.com/_genz_posters_/"
              target="_blank"
              rel="noreferrer"
              className="group relative aspect-square overflow-hidden rounded-2xl border border-secondary bg-surface"
            >
              <img
                src={tile.img}
                alt={tile.label}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-primary/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                <p className="text-xs font-medium text-surface">{tile.label}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 14. FREQUENTLY ASKED QUESTIONS */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Got Questions?
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-primary">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Everything you need to know about our 300 GSM matte paper, waterproof vinyl,
              custom uploads, and Pan-India shipping.
            </p>
            <Link
              href="/contact"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              Ask Our Studio <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="lg:col-span-7">
            <FaqAccordion items={FAQ_ITEMS} />
          </div>
        </div>
      </section>
    </div>
  );
}
