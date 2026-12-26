"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ImagePlus,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import type { PosterOrientation } from "@/lib/shared";

const PAPER_DIMENSIONS_MM: Record<string, { w: number; h: number }> = {
  A5: { w: 148, h: 210 },
  A4: { w: 210, h: 297 },
  A3: { w: 297, h: 420 },
  A2: { w: 420, h: 594 },
  "13x19": { w: 330.2, h: 482.6 },
};

export function getPaperAspectRatio(
  sizeId: string,
  orientation: PosterOrientation
): number {
  const mm = PAPER_DIMENSIONS_MM[sizeId] ?? PAPER_DIMENSIONS_MM.A4;
  return orientation === "landscape" ? mm.h / mm.w : mm.w / mm.h;
}

export function computeCenterCropArea(
  naturalW: number,
  naturalH: number,
  orientation: PosterOrientation,
  sizeId: string
): Area {
  const targetRatio = getPaperAspectRatio(sizeId, orientation);
  const imgRatio = naturalW / Math.max(1, naturalH);
  if (imgRatio > targetRatio) {
    const width = Math.round(naturalH * targetRatio);
    const x = Math.round((naturalW - width) / 2);
    return { x, y: 0, width, height: naturalH };
  }
  const height = Math.round(naturalW / targetRatio);
  const y = Math.round((naturalH - height) / 2);
  return { x: 0, y, width: naturalW, height };
}

export async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export async function detectImagePixels(
  src: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 1200,
        height: img.naturalHeight || 1600,
      });
    img.onerror = () => resolve({ width: 1200, height: 1600 });
    img.src = src;
  });
}

export function estimateEffectiveDpiForSize(
  cropW: number,
  cropH: number,
  sizeId: string
): number {
  const mm = PAPER_DIMENSIONS_MM[sizeId] ?? PAPER_DIMENSIONS_MM.A4;
  const longIn = mm.h / 25.4;
  const shortIn = mm.w / 25.4;
  const longPx = Math.max(cropW, cropH);
  const shortPx = Math.min(cropW, cropH);
  return Math.round(Math.min(longPx / longIn, shortPx / shortIn));
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "Sample";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getRadianAngle(degreeValue: number): number {
  return (degreeValue * Math.PI) / 180;
}

function rotateSize(width: number, height: number, rotation: number) {
  const rotRad = getRadianAngle(rotation);
  return {
    width:
      Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height:
      Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

export async function renderCroppedDataUrl(
  imageSrc: string,
  pixelCrop: Area,
  rotation = 0
): Promise<string> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });

  const rotRad = getRadianAngle(rotation);
  const { width: bBoxWidth, height: bBoxHeight } = rotateSize(
    image.naturalWidth || 1200,
    image.naturalHeight || 1600,
    rotation
  );

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = Math.max(1, Math.round(bBoxWidth));
  tempCanvas.height = Math.max(1, Math.round(bBoxHeight));
  const tempCtx = tempCanvas.getContext("2d");
  if (!tempCtx) return imageSrc;

  tempCtx.translate(tempCanvas.width / 2, tempCanvas.height / 2);
  tempCtx.rotate(rotRad);
  tempCtx.translate(-image.naturalWidth / 2, -image.naturalHeight / 2);
  tempCtx.drawImage(image, 0, 0);

  const outCanvas = document.createElement("canvas");
  const maxDim = 2000;
  const scale = Math.min(
    1,
    maxDim / Math.max(1, pixelCrop.width, pixelCrop.height)
  );
  outCanvas.width = Math.max(1, Math.round(pixelCrop.width * scale));
  outCanvas.height = Math.max(1, Math.round(pixelCrop.height * scale));
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) return imageSrc;

  outCtx.drawImage(
    tempCanvas,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outCanvas.width,
    outCanvas.height
  );

  return outCanvas.toDataURL("image/jpeg", 0.94);
}

export function PosterCropModal({
  title,
  imageSrc,
  sizeId,
  naturalWidth,
  naturalHeight,
  fileSizeBytes,
  minAcceptedPrintDpi = 150,
  recommendedPrintDpi = 300,
  initialOrientation,
  initialZoom = 1,
  initialRotation = 0,
  onChangeImage,
  onLoadSample,
  onCancel,
  onConfirm,
}: {
  title: string;
  imageSrc: string;
  sizeId: string;
  naturalWidth: number;
  naturalHeight: number;
  fileSizeBytes: number;
  minAcceptedPrintDpi?: number;
  recommendedPrintDpi?: number;
  initialOrientation: PosterOrientation;
  initialZoom?: number;
  initialRotation?: number;
  onChangeImage: (file: File) => void;
  onLoadSample: () => void;
  onCancel: () => void;
  onConfirm: (result: {
    orientation: PosterOrientation;
    crop: { x: number; y: number };
    zoom: number;
    rotation: number;
    croppedAreaPixels: Area;
    croppedPreviewUrl: string;
  }) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [orientation, setOrientation] =
    useState<PosterOrientation>(initialOrientation);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(initialZoom);
  const [rotation, setRotation] = useState(initialRotation);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [applying, setApplying] = useState(false);

  const cropAspect = useMemo(
    () => getPaperAspectRatio(sizeId, orientation),
    [sizeId, orientation]
  );

  const onCropComplete = useCallback((_: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const cropW = Math.round(croppedAreaPixels?.width ?? naturalWidth);
  const cropH = Math.round(croppedAreaPixels?.height ?? naturalHeight);
  const estimatedDpi = estimateEffectiveDpiForSize(cropW, cropH, sizeId);
  const actualAspect = cropW / Math.max(1, cropH);
  const aspectMatches = Math.abs(actualAspect - cropAspect) <= 0.03;

  const qualityState =
    estimatedDpi >= recommendedPrintDpi
      ? "excellent"
      : estimatedDpi >= minAcceptedPrintDpi
        ? "moderate"
        : "low";

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  const handleRotate90 = () => {
    setRotation((prev) => {
      const next = prev + 90;
      return next > 180 ? next - 360 : next;
    });
  };

  const handleConfirm = async () => {
    if (!croppedAreaPixels) return;
    setApplying(true);
    try {
      const croppedPreviewUrl = await renderCroppedDataUrl(
        imageSrc,
        croppedAreaPixels,
        rotation
      );
      onConfirm({
        orientation,
        crop,
        zoom,
        rotation,
        croppedAreaPixels,
        croppedPreviewUrl,
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Crop ${title}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onChangeImage(f);
          e.target.value = "";
        }}
      />

      <div className="w-full max-w-3xl rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] p-4 sm:p-6 space-y-4 shadow-2xl max-h-[95vh] overflow-y-auto text-[#111111]">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#111111] truncate">
              Advanced Poster Crop Editor
            </h2>
            <p className="text-xs text-[#555555] truncate">
              {title} · Locked to {sizeId} ({orientation === "landscape" ? "Landscape" : "Portrait"})
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close crop editor"
            className="h-9 w-9 rounded-xl border border-[#E5E5E5] flex items-center justify-center text-[#111111] hover:border-[#111111] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Toolbar: Orientation + Change Image + Load Sample + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-1">
            {(
              [
                { id: "landscape", label: "Landscape" },
                { id: "portrait", label: "Portrait" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOrientation(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  orientation === opt.id
                    ? "bg-[#FFD600] text-[#111111]"
                    : "text-[#555555] hover:text-[#111111]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]"
            >
              <ImagePlus className="w-3.5 h-3.5" /> Change Image
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]"
            >
              <Sparkles className="w-3.5 h-3.5" /> Load Sample
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Rule-of-thirds Crop Area */}
        <div className="relative h-[280px] sm:h-[370px] w-full overflow-hidden rounded-xl bg-[#111111]">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={cropAspect}
            showGrid={true}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
            onCropComplete={onCropComplete}
            objectFit="contain"
          />
        </div>

        {/* Zoom & Rotation Sliders */}
        <div className="grid sm:grid-cols-2 gap-3 rounded-xl border border-[#E5E5E5] bg-[#FAF9F6] p-3.5">
          <div className="flex items-center gap-3">
            <ZoomIn className="w-4 h-4 text-[#555555] shrink-0" />
            <div className="flex-1">
              <div className="flex justify-between text-[11px] font-semibold mb-1">
                <span>Zoom</span>
                <span className="font-mono">{zoom.toFixed(2)}×</span>
              </div>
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
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <RotateCw className="w-4 h-4 text-[#555555] shrink-0" />
            <div className="flex-1">
              <div className="flex justify-between text-[11px] font-semibold mb-1">
                <span>Rotation</span>
                <span className="font-mono">{rotation}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                aria-label="Rotation"
                className="w-full accent-[#FFD600]"
              />
            </div>
            <button
              type="button"
              onClick={handleRotate90}
              className="rounded-lg border border-[#111111] bg-white px-2.5 py-1.5 text-[11px] font-bold hover:bg-[#FFD600] shrink-0"
            >
              +90°
            </button>
          </div>
        </div>

        {/* Live Image Metrics, DPI, Quality & Aspect Ratio Validation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-2.5">
            <span className="block text-[10px] text-[#555555]">Original Size</span>
            <strong className="font-mono">
              {naturalWidth}×{naturalHeight} px
            </strong>
            <span className="block text-[10px] text-[#555555] mt-0.5">
              {formatBytes(fileSizeBytes)}
            </span>
          </div>
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-2.5">
            <span className="block text-[10px] text-[#555555]">Cropped Area</span>
            <strong className="font-mono">
              {cropW}×{cropH} px
            </strong>
            <span className="block text-[10px] text-[#555555] mt-0.5">
              Ratio {actualAspect.toFixed(2)}:1
            </span>
          </div>
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-2.5">
            <span className="block text-[10px] text-[#555555]">Est. Print DPI</span>
            <strong className="font-mono">{estimatedDpi} DPI</strong>
            <span className="block text-[10px] text-[#555555] mt-0.5">
              Target {recommendedPrintDpi}+ DPI
            </span>
          </div>
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-2.5">
            <span className="block text-[10px] text-[#555555]">Validation</span>
            <strong className="inline-flex items-center gap-1 mt-0.5">
              {qualityState === "excellent" && aspectMatches ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#111111]" /> Print Ready
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-[#111111]" />
                  {qualityState === "low" ? "Low DPI" : "Moderate DPI"}
                </>
              )}
            </strong>
            <span className="block text-[10px] text-[#555555] mt-0.5">
              {aspectMatches ? `${sizeId} ratio locked` : "Adjust crop"}
            </span>
          </div>
        </div>

        {qualityState !== "excellent" && (
          <div className="rounded-xl border border-[#FFD600] bg-[#FFD600]/20 px-3.5 py-2.5 text-xs text-[#111111] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {qualityState === "low"
                ? `Estimated print resolution is ${estimatedDpi} DPI (below ${minAcceptedPrintDpi} DPI minimum for ${sizeId}). Try zooming out, selecting a smaller paper size, or uploading a higher-resolution photo.`
                : `Estimated print resolution is ${estimatedDpi} DPI. Prints look good, though ${recommendedPrintDpi}+ DPI is ideal for sharpest detail.`}
            </span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto rounded-xl border border-[#E5E5E5] bg-white px-5 py-3 text-sm font-semibold text-[#111111] hover:border-[#111111] min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={applying || !croppedAreaPixels}
            onClick={handleConfirm}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFD600] text-[#111111] px-6 py-3 text-sm font-bold hover:bg-[#E6C100] disabled:opacity-60 min-h-[44px]"
          >
            <Check className="w-4 h-4" />
            {applying ? "Applying Crop..." : "Apply Crop"}
          </button>
        </div>
      </div>
    </div>
  );
}
