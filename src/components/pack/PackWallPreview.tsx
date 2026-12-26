"use client";

import React from "react";
import { Plus, Ruler } from "lucide-react";
import type { PosterOrientation, Product } from "@/lib/shared";

export type WallSlotItem =
  | { slotIndex: number; kind: "empty" }
  | { slotIndex: number; kind: "catalog"; product: Product }
  | {
      slotIndex: number;
      kind: "custom";
      id: string;
      fileName: string;
      croppedPreviewUrl: string;
      orientation: PosterOrientation;
      uploadStatus: "uploading" | "uploaded" | "error";
    };

const MM_PER_FOOT = 304.8;
const WALL_GAP_MM = 25; // ~1 inch spacing between framed prints

function getWallColumns(packQty: number): number {
  if (packQty <= 7) return 4;
  if (packQty <= 10) return 5;
  return 6;
}

export function PackWallPreview({
  slots,
  packQty,
  sizeLabel,
  widthMm,
  heightMm,
  onSlotTap,
}: {
  slots: WallSlotItem[];
  packQty: number;
  sizeLabel: string;
  widthMm: number;
  heightMm: number;
  onSlotTap: (slotIndex: number) => void;
}) {
  const cols = getWallColumns(packQty);
  const rows = Math.ceil(packQty / cols);

  const totalWidthMm = cols * widthMm + Math.max(0, cols - 1) * WALL_GAP_MM;
  const totalHeightMm = rows * heightMm + Math.max(0, rows - 1) * WALL_GAP_MM;

  const widthFt = (totalWidthMm / MM_PER_FOOT).toFixed(1);
  const heightFt = (totalHeightMm / MM_PER_FOOT).toFixed(1);

  return (
    <div className="rounded-2xl border border-secondary bg-[#F7F4EB] p-3.5 sm:p-6 space-y-4">
      {/* Wall Dimensions Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-secondary px-2.5 py-1.5 font-semibold text-primary">
          <Ruler className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>
            Wall Coverage: <strong className="font-mono">{widthFt} ft × {heightFt} ft</strong>
          </span>
        </div>
        <span className="font-mono text-[11px] text-muted">
          {cols} cols × {rows} rows · {sizeLabel} ({widthMm}×{heightMm} mm)
        </span>
      </div>

      {/* Real-Ratio Wall Grid (mobile/tablet: column grid; desktop lg+: 150px centered wrapping slots) */}
      <div
        className="w-full rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] p-3 sm:p-5 shadow-inner"
      >
        <div
          style={
            {
              "--wall-cols": cols,
            } as React.CSSProperties
          }
          className="grid grid-cols-[repeat(var(--wall-cols),minmax(0,1fr))] gap-1.5 sm:gap-3 items-center justify-items-center lg:flex lg:flex-wrap lg:justify-center lg:gap-4"
        >
          {slots.map((slot, idx) => {
            const isLandscape =
              slot.kind === "custom" && slot.orientation === "landscape";
            const aspectW = isLandscape ? heightMm : widthMm;
            const aspectH = isLandscape ? widthMm : heightMm;

            return (
              <button
                key={`wall-slot-${idx}`}
                data-slot={idx}
                type="button"
                onClick={() => onSlotTap(idx)}
                style={{ aspectRatio: `${aspectW} / ${aspectH}` }}
                aria-label={
                  slot.kind === "empty"
                    ? `Empty wall slot ${idx + 1}. Tap to pick poster`
                    : `Wall slot ${idx + 1}: ${
                        slot.kind === "catalog" ? slot.product.title : slot.fileName
                      }. Tap to replace`
                }
                className={`group relative w-full lg:w-[150px] lg:shrink-0 overflow-hidden rounded-sm transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  slot.kind === "empty"
                    ? "border border-dashed border-primary/45 bg-surface hover:border-primary hover:bg-accent/20 flex flex-col items-center justify-center"
                    : "border-2 sm:border-[3px] border-[#111111] bg-white shadow-subtle hover:scale-[1.03]"
                }`}
              >
                {slot.kind === "empty" ? (
                  <div className="flex flex-col items-center justify-center p-1 text-center">
                    <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
                    <span className="font-mono text-[9px] sm:text-[10px] font-bold text-muted">
                      {idx + 1}
                    </span>
                  </div>
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        slot.kind === "catalog"
                          ? slot.product.images[0]
                          : slot.croppedPreviewUrl
                      }
                      alt={
                        slot.kind === "catalog" ? slot.product.title : slot.fileName
                      }
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-0.5 left-0.5 rounded bg-primary/85 text-surface px-1 py-0.2 font-mono text-[8px] sm:text-[9px] font-bold leading-tight">
                      {idx + 1}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom feet ruler bar */}
      <div className="flex items-center justify-between text-[11px] text-muted px-1">
        <span>← {widthFt} ft wide →</span>
        <span>↑ {heightFt} ft tall ↓</span>
      </div>
    </div>
  );
}
