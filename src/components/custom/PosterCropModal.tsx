"use client";

import React, { useCallback, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Check, X, ZoomIn } from "lucide-react";
import type { PosterOrientation } from "@/lib/shared";

export async function renderCroppedDataUrl(
  imageSrc: string,
  pixelCrop: Area
): Promise<string> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });

  const canvas = document.createElement("canvas");
  const maxDim = 1800;
  const scale = Math.min(1, maxDim / Math.max(pixelCrop.width, pixelCrop.height));
  canvas.width = Math.max(1, Math.round(pixelCrop.width * scale));
  canvas.height = Math.max(1, Math.round(pixelCrop.height * scale));

  const ctx = canvas.getContext("2d");
  if (!ctx) return imageSrc;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  return canvas.toDataURL("image/jpeg", 0.92);
}

export function PosterCropModal({
  title,
  imageSrc,
  initialOrientation,
  initialZoom = 1,
  onCancel,
  onConfirm,
}: {
  title: string;
  imageSrc: string;
  initialOrientation: PosterOrientation;
  initialZoom?: number;
  onCancel: () => void;
  onConfirm: (result: {
    orientation: PosterOrientation;
    crop: { x: number; y: number };
    zoom: number;
    croppedAreaPixels: Area;
    croppedPreviewUrl: string;
  }) => void;
}) {
  const [orientation, setOrientation] =
    useState<PosterOrientation>(initialOrientation);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(initialZoom);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [applying, setApplying] = useState(false);

  const cropAspect = orientation === "landscape" ? 3 / 2 : 2 / 3;

  const onCropComplete = useCallback((_: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const handleConfirm = async () => {
    if (!croppedAreaPixels) return;
    setApplying(true);
    try {
      const croppedPreviewUrl = await renderCroppedDataUrl(
        imageSrc,
        croppedAreaPixels
      );
      onConfirm({
        orientation,
        crop,
        zoom,
        croppedAreaPixels,
        croppedPreviewUrl,
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Crop ${title}`}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-secondary bg-surface p-4 sm:p-6 space-y-4 shadow-card max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg text-primary truncate">
              Crop Artwork (3:2)
            </h2>
            <p className="text-xs text-muted truncate">{title}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close crop editor"
            className="h-9 w-9 rounded-xl border border-secondary flex items-center justify-center text-primary hover:bg-surface-subtle shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-secondary bg-surface-subtle p-1">
            {(
              [
                { id: "landscape", label: "Horizontal (3:2)" },
                { id: "portrait", label: "Vertical (2:3)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOrientation(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  orientation === opt.id
                    ? "bg-accent text-primary"
                    : "text-muted hover:text-primary"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-medium text-muted">
            Drag to reposition · Pinch or slide to zoom
          </span>
        </div>

        <div className="relative h-[300px] sm:h-[380px] w-full overflow-hidden rounded-xl bg-primary">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={cropAspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            objectFit="contain"
          />
        </div>

        <div className="flex items-center gap-3">
          <ZoomIn className="w-4 h-4 text-muted shrink-0" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="w-full accent-[#FFD600]"
          />
          <span className="font-mono text-xs text-muted w-11 text-right">
            {zoom.toFixed(1)}×
          </span>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto rounded-xl border border-secondary bg-surface px-5 py-3 text-sm font-semibold text-primary hover:bg-surface-subtle min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={applying || !croppedAreaPixels}
            onClick={handleConfirm}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-accent text-primary px-6 py-3 text-sm font-bold hover:bg-accent-hover disabled:opacity-60 min-h-[44px]"
          >
            <Check className="w-4 h-4" />
            {applying ? "Applying Crop..." : "Confirm Crop"}
          </button>
        </div>
      </div>
    </div>
  );
}
