"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { Product } from "@/lib/shared";
import { ProductCard } from "./ProductCard";

export interface ProductCarouselProps {
  eyebrow: string;
  title: string;
  viewAllHref: string;
  viewAllLabel?: string;
  products: Product[];
  dark?: boolean;
  autoScrollIntervalMs?: number;
}

export function ProductCarousel({
  eyebrow,
  title,
  viewAllHref,
  viewAllLabel = "View All",
  products,
  dark = false,
  autoScrollIntervalMs = 3600,
}: ProductCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const resumeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const pauseTemporarily = useCallback(() => {
    setIsPaused(true);
    if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      setIsPaused(false);
    }, 5000);
  }, []);

  const scrollByCard = useCallback((direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.72));
    if (direction === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 16) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    } else if (direction === -1 && el.scrollLeft <= 16) {
      el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    } else {
      el.scrollBy({ left: direction * step, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    if (isPaused || prefersReducedMotion || products.length <= 1) return;
    const id = window.setInterval(() => {
      scrollByCard(1);
    }, autoScrollIntervalMs);
    return () => window.clearInterval(id);
  }, [isPaused, prefersReducedMotion, products.length, autoScrollIntervalMs, scrollByCard]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="space-y-8"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider mb-2">
            {eyebrow}
          </span>
          <h2
            className={`font-display font-bold text-2xl sm:text-3xl lg:text-4xl ${
              dark ? "text-surface" : "text-primary"
            }`}
          >
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                pauseTemporarily();
                scrollByCard(-1);
              }}
              aria-label={`Previous ${title}`}
              className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-colors ${
                dark
                  ? "border-white/20 text-surface hover:bg-white/10"
                  : "border-secondary bg-surface text-primary hover:border-primary"
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                pauseTemporarily();
                scrollByCard(1);
              }}
              aria-label={`Next ${title}`}
              className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-colors ${
                dark
                  ? "border-white/20 text-surface hover:bg-white/10"
                  : "border-secondary bg-surface text-primary hover:border-primary"
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
                className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-colors ${
                  dark
                    ? "border-white/20 text-surface/75 hover:bg-white/10"
                    : "border-secondary bg-surface text-muted hover:text-primary hover:border-primary"
                }`}
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          <Link
            href={viewAllHref}
            className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors pl-2 ${
              dark ? "text-accent hover:text-white" : "text-primary hover:text-primary"
            }`}
          >
            {viewAllLabel} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Horizontal Swipeable Track */}
      <div
        ref={trackRef}
        onTouchStart={pauseTemporarily}
        onPointerDown={pauseTemporarily}
        role="region"
        aria-roledescription="carousel"
        aria-label={title}
        className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth pb-2 touch-pan-x"
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="snap-start shrink-0 w-[68%] sm:w-[44%] md:w-[31%] lg:w-[23.5%]"
          >
            <ProductCard product={product} dark={dark} />
          </div>
        ))}
      </div>
    </div>
  );
}
