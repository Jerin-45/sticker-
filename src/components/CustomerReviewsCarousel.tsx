"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useReducedMotion } from "framer-motion";
export interface CustomerReviewCardItem {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
}

interface CustomerReviewsCarouselProps {
  reviews: CustomerReviewCardItem[];
}

export function CustomerReviewsCarousel({
  reviews,
}: CustomerReviewsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollBehavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || reviews.length === 0) return;
      const clamped = Math.max(0, Math.min(index, reviews.length - 1));
      const card = track.children[clamped] as HTMLElement | undefined;
      if (!card) return;
      track.scrollTo({
        left: card.offsetLeft,
        behavior: scrollBehavior,
      });
      setActiveIndex(clamped);
    },
    [reviews.length, scrollBehavior]
  );

  const handleStep = useCallback(
    (direction: -1 | 1) => {
      const track = trackRef.current;
      if (!track || reviews.length === 0) return;
      const firstCard = track.children[0] as HTMLElement | undefined;
      const stepPx = firstCard ? firstCard.offsetWidth + 20 : track.clientWidth * 0.85;
      const nextLeft = Math.max(
        0,
        Math.min(
          track.scrollLeft + direction * stepPx,
          track.scrollWidth - track.clientWidth
        )
      );
      track.scrollTo({ left: nextLeft, behavior: scrollBehavior });
    },
    [reviews.length, scrollBehavior]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const onScroll = () => {
      const children = Array.from(track.children) as HTMLElement[];
      if (children.length === 0) return;
      const scrollLeft = track.scrollLeft;
      let closestIdx = 0;
      let minDist = Infinity;
      children.forEach((child, idx) => {
        const dist = Math.abs(child.offsetLeft - scrollLeft);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = idx;
        }
      });
      setActiveIndex(closestIdx);
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, [reviews.length]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleStep(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleStep(-1);
    }
  };

  if (reviews.length === 0) return null;

  return (
    <section
      className="py-12 sm:py-16 lg:py-20 bg-background"
      aria-roledescription="carousel"
      aria-label="What Customers Say"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-6 sm:space-y-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="inline-block rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider mb-2">
              Customer Reviews
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-primary">
              What Customers Say
            </h2>
          </div>

          {reviews.length > 1 && (
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous customer review"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-primary bg-surface text-primary hover:bg-accent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next customer review"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-primary bg-surface text-primary hover:bg-accent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div
          ref={trackRef}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label="Customer reviews slider. Use left and right arrow keys to navigate."
          className={`flex items-stretch gap-4 md:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-2xl ${
            prefersReducedMotion ? "" : "scroll-smooth"
          }`}
        >
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="w-[84%] sm:w-[76%] md:w-[calc(50%-10px)] lg:w-[calc(33.333%-13.34px)] shrink-0 snap-start rounded-2xl border border-secondary bg-surface p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div
                  className="flex items-center gap-0.5"
                  aria-label={`Rated ${rev.rating} out of 5 stars`}
                >
                  {Array.from({ length: 5 }).map((_, starIdx) => (
                    <Star
                      key={starIdx}
                      aria-hidden="true"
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
          ))}
        </div>

        {reviews.length > 1 && (
          <div
            className="flex md:hidden items-center justify-center gap-1 pt-1"
            role="tablist"
            aria-label="Customer review pagination"
          >
            {reviews.map((rev, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={rev.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show review ${idx + 1} of ${reviews.length}`}
                  onClick={() => scrollToIndex(idx)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span
                    aria-hidden="true"
                    className={`h-2.5 rounded-full transition-all ${
                      isActive ? "w-6 bg-primary" : "w-2.5 bg-secondary"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
