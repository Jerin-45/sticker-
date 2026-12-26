"use client";

import React from "react";

export type PackSizeId = "A5" | "A4" | "A3" | "13x19";

interface PackSizeMeta {
  id: PackSizeId;
  label: string;
  widthMm: number;
  heightMm: number;
  inchesLabel: string;
  scaleFactor: number;
  hint: string;
}

export const PACK_SIZE_META: Record<PackSizeId, PackSizeMeta> = {
  A5: {
    id: "A5",
    label: "A5",
    widthMm: 148,
    heightMm: 210,
    inchesLabel: "5.8 × 8.3 in",
    scaleFactor: 0.43,
    hint: "Compact desk & collage grid",
  },
  A4: {
    id: "A4",
    label: "A4",
    widthMm: 210,
    heightMm: 297,
    inchesLabel: "8.3 × 11.7 in",
    scaleFactor: 0.61,
    hint: "Classic bedroom & studio wall",
  },
  A3: {
    id: "A3",
    label: "A3",
    widthMm: 297,
    heightMm: 420,
    inchesLabel: "11.7 × 16.5 in",
    scaleFactor: 0.87,
    hint: "Large statement wall print",
  },
  "13x19": {
    id: "13x19",
    label: "13×19",
    widthMm: 330,
    heightMm: 483,
    inchesLabel: "13 × 19 in",
    scaleFactor: 1,
    hint: "XL Collector gallery print",
  },
};

export function PackSizeModelPreview({
  sizeId,
  previewImageUrl,
}: {
  sizeId: PackSizeId;
  previewImageUrl?: string;
}) {
  const meta = PACK_SIZE_META[sizeId];
  // Base A3 box dimensions in the 4:3 SVG/stage (proportional to 297:420)
  const posterW = Math.round(138 * meta.scaleFactor);
  const posterH = Math.round(195 * meta.scaleFactor);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-secondary bg-[#F7F4EB] shadow-subtle">
      {/* Top spec pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] bg-surface px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-accent px-2 py-0.5 font-display font-bold text-primary">
            {meta.label}
          </span>
          <span className="font-mono font-semibold text-primary">
            {meta.widthMm} × {meta.heightMm} mm
          </span>
          <span className="text-muted hidden sm:inline">({meta.inchesLabel})</span>
        </div>
        <span className="font-medium text-muted">300 GSM Matte Art Sheet</span>
      </div>

      {/* Interactive Realistic Scale Wall + Model Scene */}
      <div className="relative aspect-[4/3] w-full bg-gradient-to-b from-[#FAF9F6] via-[#F4F1E8] to-[#EAE5D8] flex items-end justify-between px-4 sm:px-8 pt-6 pb-0 select-none overflow-hidden">
        {/* Soft window daylight gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-56 w-56 rounded-full bg-[#FFD600]/15 blur-2xl"
        />

        {/* Realistic Human Scale Figure (5'7" / 170cm reference) */}
        <svg
          viewBox="0 0 180 280"
          className="h-[84%] w-auto shrink-0 drop-shadow-sm"
          aria-hidden="true"
        >
          {/* Wall baseboard */}
          <rect x="0" y="266" width="180" height="14" fill="#DDD7C7" />
          {/* Soft floor shadow */}
          <ellipse cx="82" cy="268" rx="44" ry="6" fill="#111111" opacity="0.1" />
          {/* Legs / relaxed streetwear trousers */}
          <path d="M62 175 L55 266 L73 266 L80 188 L88 266 L106 266 L99 175 Z" fill="#1E1E1E" />
          {/* Oversized tee torso */}
          <path
            d="M46 95 C46 82 58 76 81 76 C104 76 116 82 116 95 L125 130 L108 134 L104 114 L102 178 L59 178 L57 114 L53 134 L37 130 Z"
            fill="#111111"
          />
          {/* Subtle yellow pocket accent */}
          <rect x="88" y="106" width="10" height="11" rx="2" fill="#FFD600" />
          {/* Neck & Head */}
          <rect x="74" y="58" width="14" height="20" rx="6" fill="#D9A882" />
          <ellipse cx="81" cy="46" rx="19" ry="22" fill="#E2B48F" />
          {/* Hair */}
          <path
            d="M61 44 C60 24 75 18 88 20 C100 22 103 33 101 44 C97 34 88 31 79 32 C70 33 64 38 61 44 Z"
            fill="#191919"
          />
          {/* Left arm resting */}
          <path d="M40 129 L35 174 C35 179 42 181 45 176 L53 133 Z" fill="#D9A882" />
          {/* Right arm gesturing toward poster */}
          <path d="M122 128 L138 148 C142 152 136 158 131 154 L112 134 Z" fill="#D9A882" />
          {/* Height reference label */}
          <line x1="16" y1="24" x2="16" y2="266" stroke="#111111" strokeOpacity="0.2" strokeDasharray="3 3" />
          <text x="12" y="148" fill="#6B6B6B" fontSize="8" fontFamily="monospace" transform="rotate(-90 12 148)">
            170 cm scale
          </text>
        </svg>

        {/* Dynamic Scaled Poster on Wall */}
        <div className="flex-1 flex flex-col items-center justify-center self-center pb-8 pl-2">
          <div
            style={{
              width: `${posterW}px`,
              height: `${posterH}px`,
            }}
            className="relative rounded-sm border-[5px] border-[#111111] bg-white shadow-[0_14px_30px_rgba(17,17,17,0.18)] transition-all duration-300 ease-out flex flex-col items-center justify-center overflow-hidden"
          >
            {previewImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewImageUrl}
                alt={`${meta.label} poster scale preview`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-2 text-center">
                <span className="font-display font-extrabold text-lg sm:text-2xl text-primary leading-none">
                  {meta.label}
                </span>
                <span className="mt-1 font-mono text-[9px] sm:text-[10px] text-muted leading-tight">
                  {meta.widthMm}×{meta.heightMm} mm
                </span>
              </div>
            )}

            {/* Dimension callout badge */}
            <span className="absolute bottom-1.5 right-1.5 rounded bg-accent px-1.5 py-0.5 font-mono text-[9px] font-bold text-primary shadow-sm">
              {meta.label}
            </span>
          </div>

          <p className="mt-2.5 text-[11px] font-medium text-muted text-center">
            {meta.hint}
          </p>
        </div>
      </div>
    </div>
  );
}
