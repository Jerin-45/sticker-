"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Truck } from "lucide-react";
import { formatINR } from "@/lib/shared";

/* -------------------------------------------------------------------------- */
/* 1. BottomSheet                                                             */
/* -------------------------------------------------------------------------- */

export function BottomSheet({
  open,
  onClose,
  ariaLabel = "Select poster",
  children,
}: {
  open: boolean;
  onClose: () => void;
  ariaLabel?: string;
  children: React.ReactNode;
}) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] bg-primary/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
        >
          <motion.div
            initial={prefersReducedMotion ? false : { y: 40, opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl h-[88vh] sm:h-auto sm:max-h-[88vh] rounded-t-2xl sm:rounded-2xl bg-surface border border-secondary flex flex-col overflow-hidden shadow-elevated"
          >
            <div className="sm:hidden mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-secondary shrink-0" />
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. SlotStrip                                                               */
/* -------------------------------------------------------------------------- */

export interface SlotStripItem {
  slotIndex: number;
  kind: "empty" | "catalog" | "custom";
  thumb?: string;
  label?: string;
}

export function SlotStrip({
  slots,
  activeIndex,
  onSelectSlot,
}: {
  slots: SlotStripItem[];
  activeIndex: number;
  onSelectSlot: (index: number) => void;
}) {
  return (
    <div
      className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1"
      aria-label="Pack slots"
    >
      {slots.map((s) => {
        const isActive = s.slotIndex === activeIndex;
        return (
          <button
            key={`strip-${s.slotIndex}`}
            type="button"
            onClick={() => onSelectSlot(s.slotIndex)}
            aria-label={`Slot ${s.slotIndex + 1}${s.label ? `: ${s.label}` : " (empty)"}`}
            className={`relative h-11 w-9 shrink-0 rounded-lg border overflow-hidden flex items-center justify-center transition-all ${
              isActive
                ? "border-primary ring-2 ring-accent bg-accent/25"
                : s.kind === "empty"
                  ? "border-dashed border-secondary bg-surface text-muted hover:border-primary"
                  : "border-primary/60 bg-white"
            }`}
          >
            {s.thumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={s.thumb}
                alt={s.label || `Slot ${s.slotIndex + 1}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="font-mono text-[10px] font-bold">
                {s.slotIndex + 1}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. PackProgress                                                            */
/* -------------------------------------------------------------------------- */

export function PackProgress({
  filled,
  total,
}: {
  filled: number;
  total: number;
}) {
  const pct = Math.min(100, Math.round((filled / Math.max(1, total)) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-display font-bold text-primary">
          {filled} of {total} chosen
        </span>
        <span className="text-muted">
          {filled >= total ? "All slots filled — tap Done" : `${total - filled} left`}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className="h-full bg-accent transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. useFlyToSlot                                                            */
/* -------------------------------------------------------------------------- */

interface FlyingToken {
  id: number;
  imageUrl: string;
  from: { left: number; top: number; width: number; height: number };
  to: { left: number; top: number; width: number; height: number };
}

export function useFlyToSlot() {
  const prefersReducedMotion = useReducedMotion();
  const [flying, setFlying] = useState<FlyingToken | null>(null);

  const fly = useCallback(
    (
      sourceEl: Element | null,
      targetEl: Element | null,
      imageUrl: string
    ) => {
      if (prefersReducedMotion || !sourceEl || !targetEl || !imageUrl) return;
      const fromRect = sourceEl.getBoundingClientRect();
      const toRect = targetEl.getBoundingClientRect();
      if (fromRect.width === 0 || toRect.width === 0) return;

      const id = Date.now();
      setFlying({
        id,
        imageUrl,
        from: {
          left: fromRect.left,
          top: fromRect.top,
          width: fromRect.width,
          height: fromRect.height,
        },
        to: {
          left: toRect.left,
          top: toRect.top,
          width: toRect.width,
          height: toRect.height,
        },
      });
      window.setTimeout(() => {
        setFlying((prev) => (prev?.id === id ? null : prev));
      }, 420);
    },
    [prefersReducedMotion]
  );

  const layer = (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
    >
      <AnimatePresence>
        {flying && (
          <motion.img
            key={flying.id}
            src={flying.imageUrl}
            alt=""
            initial={{
              position: "fixed",
              left: flying.from.left,
              top: flying.from.top,
              width: flying.from.width,
              height: flying.from.height,
              opacity: 0.95,
              borderRadius: 10,
            }}
            animate={{
              left: flying.to.left,
              top: flying.to.top,
              width: flying.to.width,
              height: flying.to.height,
              opacity: 0.25,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="object-cover shadow-elevated border-2 border-primary"
          />
        )}
      </AnimatePresence>
    </div>
  );

  return { fly, layer };
}

/* -------------------------------------------------------------------------- */
/* 5. SelectedTick                                                            */
/* -------------------------------------------------------------------------- */

export function SelectedTick({ count = 1 }: { count?: number }) {
  return (
    <span
      aria-label={`Selected${count > 1 ? ` ${count} times` : ""}`}
      className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-accent border border-primary px-1.5 py-0.5 text-[10px] font-bold text-primary shadow-sm"
    >
      <Check className="w-3 h-3" />
      {count > 1 ? `×${count}` : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. PosterWall                                                              */
/* -------------------------------------------------------------------------- */

export function PosterWall({ images }: { images: string[] }) {
  const unique = Array.from(new Set(images.filter(Boolean))).slice(0, 8);
  if (unique.length < 4) return null;

  return (
    <div className="rounded-2xl border border-secondary bg-[#F7F4EB] p-3 sm:p-4 overflow-hidden">
      <div className="grid grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-3">
        {unique.map((src, idx) => (
          <div
            key={`${src}-${idx}`}
            className="aspect-[3/4] w-full overflow-hidden rounded-lg border-2 border-[#111111] bg-white p-1 shadow-subtle"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt="Catalogue poster preview"
              loading="lazy"
              className="h-full w-full object-cover rounded-sm"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. DeliveryTracker                                                         */
/* -------------------------------------------------------------------------- */

export function DeliveryTracker({
  packPrice,
  freeShippingThreshold,
}: {
  packPrice: number;
  freeShippingThreshold: number;
}) {
  const remaining = Math.max(0, freeShippingThreshold - packPrice);
  const unlocked = remaining === 0 && packPrice > 0;
  const pct = Math.min(
    100,
    Math.round((packPrice / Math.max(1, freeShippingThreshold)) * 100)
  );

  return (
    <div className="rounded-2xl border border-secondary bg-surface p-3.5 sm:p-4 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="inline-flex items-center gap-2 font-semibold text-primary">
          <Truck className="w-4 h-4 text-primary shrink-0" />
          {unlocked ? (
            <span>Free Express Delivery unlocked!</span>
          ) : (
            <span>
              Add {formatINR(remaining)} more for{" "}
              <strong>Free Delivery</strong> (orders {formatINR(freeShippingThreshold)}+)
            </span>
          )}
        </span>
        <span className="font-mono text-xs font-bold text-primary shrink-0">
          {pct}%
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className="h-full bg-accent transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
