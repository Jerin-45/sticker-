"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { formatINR, type Product } from "@/lib/shared";
import { AnimatedHeroLogo } from "./AnimatedHeroLogo";
import { buttonClasses } from "./ui";

export type WallVibeId = "anime" | "racing" | "aesthetic" | "retro";

interface VibeConfig {
  id: WallVibeId;
  label: string;
  subtitle: string;
  spotlightStyle: string;
  wallTintClass: string;
  stickerText: string;
  match: (p: Product) => boolean;
}

const VIBES: VibeConfig[] = [
  {
    id: "anime",
    label: "Anime",
    subtitle: "Tokyo ink & bold character frames",
    spotlightStyle:
      "radial-gradient(circle at 50% 0%, rgba(255, 214, 0, 0.16), transparent 68%)",
    wallTintClass: "bg-[#FAF9F5]",
    stickerText: "300 GSM MATTE",
    match: (p) =>
      p.category === "anime" ||
      /anime|ronin|mecha|samurai|manga/i.test(`${p.title} ${p.tags?.join(" ") ?? ""}`),
  },
  {
    id: "racing",
    label: "Racing",
    subtitle: "Midnight touge & apex motorsport",
    spotlightStyle:
      "radial-gradient(circle at 50% 0%, rgba(17, 17, 17, 0.08), transparent 70%)",
    wallTintClass: "bg-[#F6F6F4]",
    stickerText: "APEX EDITION",
    match: (p) =>
      p.category === "cars-and-bikes" ||
      /drift|race|racing|car|bike|porsche|gtr|f1/i.test(
        `${p.title} ${p.tags?.join(" ") ?? ""}`
      ),
  },
  {
    id: "aesthetic",
    label: "Aesthetic",
    subtitle: "Bauhaus geometry & calm spaces",
    spotlightStyle:
      "radial-gradient(circle at 50% 0%, rgba(255, 214, 0, 0.10), transparent 65%)",
    wallTintClass: "bg-[#FFFFFF]",
    stickerText: "GALLERY FIT",
    match: (p) =>
      p.category === "aesthetic" ||
      /minimal|bauhaus|botanical|aesthetic|calm/i.test(
        `${p.title} ${p.tags?.join(" ") ?? ""}`
      ),
  },
  {
    id: "retro",
    label: "Retro",
    subtitle: "Analog vinyl & neo-noir cinema",
    spotlightStyle:
      "radial-gradient(circle at 50% 0%, rgba(255, 214, 0, 0.20), transparent 72%)",
    wallTintClass: "bg-[#F9F7F0]",
    stickerText: "ARCHIVAL PRINT",
    match: (p) =>
      p.category === "movies" ||
      p.category === "music" ||
      /retro|vinyl|cinema|noir|vintage|classic/i.test(
        `${p.title} ${p.tags?.join(" ") ?? ""}`
      ),
  },
];

const FRAME_ROTATIONS = [-1.5, 1.2, -1, 1.5];

export function LivingWallHero({ products }: { products: Product[] }) {
  const prefersReducedMotion = useReducedMotion();
  const [activeVibeId, setActiveVibeId] = useState<WallVibeId>("anime");

  const activeVibe = useMemo(
    () => VIBES.find((v) => v.id === activeVibeId) ?? VIBES[0],
    [activeVibeId]
  );

  const wallPosters = useMemo(() => {
    const publishedPosters = products.filter(
      (p) => p.type === "poster" && p.published && p.status === "active"
    );
    const matched = publishedPosters.filter(activeVibe.match);
    const extras = publishedPosters.filter((p) => !matched.some((m) => m.id === p.id));
    return [...matched, ...extras].slice(0, 4);
  }, [products, activeVibe]);

  return (
    <section className="relative overflow-hidden border-b border-secondary bg-background">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* LEFT COLUMN: Brand Logo, Headline, Vibe Switcher & Primary CTAs */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6 min-w-0">
            <div className="w-full flex justify-center lg:justify-start">
              <AnimatedHeroLogo />
            </div>

            <div className="space-y-3 max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                <Sparkles className="w-3.5 h-3.5" />
                The Living Wall
              </span>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-primary leading-[1.06]">
                YOUR WALL. YOUR RULES.
              </h1>
              <p className="text-sm sm:text-base text-muted leading-relaxed">
                Switch your room vibe below to preview real archival prints pinned to
                our gallery wall — or upload your own artwork in seconds.
              </p>
            </div>

            {/* Interactive Vibe Selector */}
            <div className="w-full space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Select Room Vibe ·{" "}
                <span className="text-primary">{activeVibe.subtitle}</span>
              </p>
              <div
                role="tablist"
                aria-label="Gallery wall vibe"
                className="flex flex-wrap items-center justify-center lg:justify-start gap-2"
              >
                {VIBES.map((vibe) => {
                  const isActive = vibe.id === activeVibeId;
                  return (
                    <button
                      key={vibe.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveVibeId(vibe.id)}
                      className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-bold border transition-all ${
                        isActive
                          ? "bg-accent border-primary text-primary shadow-subtle"
                          : "bg-surface border-secondary text-primary hover:border-primary"
                      }`}
                    >
                      {vibe.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary CTAs */}
            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 w-full max-w-md sm:max-w-none">
              <Link
                href="/customize"
                className={buttonClasses({
                  variant: "primary",
                  size: "lg",
                  className: "min-w-[200px]",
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
                  className: "min-w-[180px] border-primary",
                })}
              >
                Shop Posters
              </Link>
            </div>
          </div>

          {/* RIGHT COLUMN: Textured Interior Gallery Wall */}
          <div className="lg:col-span-7 min-w-0">
            <div
              className={`relative rounded-3xl border-2 border-primary ${activeVibe.wallTintClass} p-4 sm:p-6 lg:p-8 shadow-card transition-colors duration-500 overflow-hidden`}
            >
              {/* Subtle Paper / Plaster Wall Texture */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.045]"
                style={{
                  backgroundImage:
                    "radial-gradient(#111111 0.85px, transparent 0.85px), radial-gradient(#111111 0.85px, transparent 0.85px)",
                  backgroundSize: "20px 20px",
                  backgroundPosition: "0 0, 10px 10px",
                }}
              />

              {/* Ambient Overhead Gallery Spotlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-all duration-500"
                style={{ background: activeVibe.spotlightStyle }}
              />

              {/* Subtle Top Wall Sticker Badge */}
              <div className="relative z-10 flex items-center justify-between gap-2 mb-4 sm:mb-5">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-primary bg-surface px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary shadow-subtle -rotate-1">
                  {activeVibe.stickerText}
                </span>
                <span className="inline-flex items-center rounded-md border border-primary bg-accent px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary rotate-1">
                  TAP POSTER TO VIEW
                </span>
              </div>

              {/* Pinned Posters Grid */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeVibeId}
                  initial={prefersReducedMotion ? false : { opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0.4 }}
                  transition={{ duration: 0.2 }}
                  className="relative z-10 grid grid-cols-2 sm:grid-cols-2 gap-4 sm:gap-5"
                >
                  {wallPosters.map((poster, idx) => {
                    const price =
                      poster.variants[1]?.price ??
                      poster.offerPrice ??
                      poster.basePrice;
                    const rot = prefersReducedMotion
                      ? 0
                      : FRAME_ROTATIONS[idx % FRAME_ROTATIONS.length];

                    return (
                      <motion.div
                        key={poster.id}
                        initial={
                          prefersReducedMotion
                            ? false
                            : { opacity: 0, y: -16, scale: 0.96, rotate: rot * 1.4 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1, rotate: rot }}
                        transition={{
                          duration: 0.42,
                          delay: prefersReducedMotion ? 0 : idx * 0.08,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="min-w-0"
                      >
                        <Link
                          href={`/product/${poster.slug}`}
                          className="group relative block rounded-xl border-2 border-primary bg-surface p-2 sm:p-2.5 shadow-card hover:-translate-y-1 transition-transform duration-200"
                        >
                          {/* Subtle Masking Tape Accent at Top Center */}
                          <span
                            aria-hidden="true"
                            className="absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-10 rounded-sm bg-accent/90 border border-primary/40 shadow-sm"
                          />

                          <div className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-surface-subtle border border-secondary">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={poster.images[0]}
                              alt={poster.title}
                              className="h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                            <p className="font-display font-bold text-xs sm:text-sm text-primary truncate">
                              {poster.title}
                            </p>
                            <span className="font-mono text-[11px] font-bold text-primary bg-accent px-1.5 py-0.5 rounded shrink-0">
                              {formatINR(price)}
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>

              {/* Subtle Interior Baseboard / Shelf Line */}
              <div
                aria-hidden="true"
                className="relative z-10 mt-6 h-2.5 w-full rounded-full bg-primary/10 border-t border-primary/20"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
