"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { Category } from "@/lib/shared";

interface CategoryTwoRowSliderProps {
  categories: Category[];
}

export function CategoryTwoRowSlider({ categories }: CategoryTwoRowSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const resumeTimerRef = useRef<number | null>(null);

  // Split categories into two balanced horizontal rows
  const columns = useMemo(() => {
    const pairs: Array<{ top: Category; bottom?: Category }> = [];
    const half = Math.ceil(categories.length / 2);
    for (let i = 0; i < half; i++) {
      pairs.push({
        top: categories[i],
        bottom: categories[i + half],
      });
    }
    return pairs;
  }, [categories]);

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

  const scrollStep = useCallback((direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.68));
    if (direction === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 16) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    } else if (direction === -1 && el.scrollLeft <= 16) {
      el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    } else {
      el.scrollBy({ left: direction * step, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    if (isPaused || prefersReducedMotion || columns.length <= 2) return;
    const id = window.setInterval(() => {
      scrollStep(1);
    }, 3400);
    return () => window.clearInterval(id);
  }, [isPaused, prefersReducedMotion, columns.length, scrollStep]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const renderCard = (cat: Category) => (
    <Link
      key={cat.id}
      href={`/posters?category=${encodeURIComponent(cat.slug)}`}
      className="group flex items-center gap-3.5 rounded-2xl border border-secondary bg-surface p-3 hover:border-primary hover:shadow-card transition-all duration-200 min-w-0"
    >
      <div className="h-16 w-14 sm:h-20 sm:w-16 shrink-0 overflow-hidden rounded-xl border border-secondary bg-surface-subtle">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cat.image}
          alt={cat.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm sm:text-base text-primary truncate">
            {cat.name}
          </h3>
          <span className="h-6 w-6 rounded-full bg-surface-subtle group-hover:bg-accent text-primary flex items-center justify-center shrink-0 transition-colors">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
        <p className="text-xs text-muted line-clamp-1 mt-0.5">{cat.description}</p>
      </div>
    </Link>
  );

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider mb-2">
            Categories
          </span>
          <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-primary">
            Shop Posters by Category
          </h2>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              pauseTemporarily();
              scrollStep(-1);
            }}
            aria-label="Previous categories"
            className="h-10 w-10 rounded-xl border border-secondary bg-surface text-primary hover:border-primary flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              pauseTemporarily();
              scrollStep(1);
            }}
            aria-label="Next categories"
            className="h-10 w-10 rounded-xl border border-secondary bg-surface text-primary hover:border-primary flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? "Resume category slider" : "Pause category slider"}
            className="h-10 w-10 rounded-xl border border-secondary bg-surface text-primary hover:border-primary flex items-center justify-center transition-colors"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Two-row horizontal swipeable slider */}
      <div
        ref={trackRef}
        onTouchStart={pauseTemporarily}
        className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth pb-2"
      >
        {columns.map((col) => (
          <div
            key={col.top.id}
            className="snap-start shrink-0 w-[78vw] min-[480px]:w-[280px] sm:w-[300px] lg:w-[320px] flex flex-col gap-3.5"
          >
            {renderCard(col.top)}
            {col.bottom && renderCard(col.bottom)}
          </div>
        ))}
      </div>
    </div>
  );
}
