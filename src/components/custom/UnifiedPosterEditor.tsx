"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Cropper, { type Area } from "react-easy-crop";
import {
  AlertCircle,
  Check,
  Crop,
  ImagePlus,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  ZoomIn,
} from "lucide-react";
import { uploadPrivatePrintAsset } from "@/lib/firebase";
import {
  calculateConfiguredCustomPosterPrice,
  formatINR,
  type PosterOrientation,
  type PosterPrintSize,
} from "@/lib/shared";
import { useCart } from "@/components/CartProvider";
import { useStoreSettings } from "@/components/SettingsProvider";
import { useToast } from "@/components/ToastProvider";

const ACCEPTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

function detectImagePixels(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 2400,
        height: img.naturalHeight || 1600,
      });
    };
    img.onerror = () => reject(new Error("Could not read image dimensions"));
    img.src = src;
  });
}

async function renderCroppedDataUrl(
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

export function UnifiedPosterEditor() {
  const router = useRouter();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const settings = useStoreSettings();
  const cp = settings.customPrinting;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const maxUploadMb = Math.min(10, cp.maxUploadSizeMb || 10);

  const enabledSizes = useMemo(() => {
    const list = cp.posterSizes.filter((s) => s.enabled);
    return list.length > 0 ? list : cp.posterSizes;
  }, [cp.posterSizes]);

  const enabledSheets = useMemo(() => {
    const list = (cp.sheetTypes ?? []).filter((s) => s.enabled);
    return list.length > 0
      ? list
      : [
          { id: "matte-art", label: "Matte Art Sheet", surcharge: 0, enabled: true },
          { id: "glossy-photo", label: "Glossy Photo Sheet", surcharge: 20, enabled: true },
        ];
  }, [cp.sheetTypes]);

  const enabledGsm = useMemo(() => {
    const list = (cp.gsmOptions ?? []).filter((g) => g.enabled);
    return list.length > 0
      ? list
      : [
          { id: "250gsm", label: "250 GSM", gsm: 250, surcharge: 0, enabled: true },
          { id: "300gsm", label: "300 GSM", gsm: 300, surcharge: 30, enabled: true },
        ];
  }, [cp.gsmOptions]);

  // Step 1-4: Upload, Validate & Crop
  const [stage, setStage] = useState<"upload" | "crop" | "configure">("upload");
  const [originalImageUrl, setOriginalImageUrl] = useState<string>("");
  const [croppedPreviewUrl, setCroppedPreviewUrl] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [fileSizeMb, setFileSizeMb] = useState<number>(0);
  const [naturalDims, setNaturalDims] = useState<{ width: number; height: number } | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Cropper State (Fixed 3:2 ratio)
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [confirmingCrop, setConfirmingCrop] = useState(false);

  // Step 6-10: Poster Configuration
  const [orientation, setOrientation] = useState<PosterOrientation>("landscape");
  const [sizeId, setSizeId] = useState<PosterPrintSize>(
    (enabledSizes.find((s) => s.id === "A4")?.id ?? enabledSizes[0]?.id ?? "A4") as PosterPrintSize
  );
  const [sheetTypeId, setSheetTypeId] = useState<string>(enabledSheets[0]?.id ?? "matte-art");
  const [gsmId, setGsmId] = useState<string>(enabledGsm[0]?.id ?? "250gsm");
  const [fitMode, setFitMode] = useState<"fit-with-border" | "secondary-crop">(
    "fit-with-border"
  );
  const [quantity, setQuantity] = useState<number>(
    Math.max(1, cp.minOrderQuantityPoster || 1)
  );

  // Fixed 3:2 ratio (3:2 for horizontal, 2:3 for vertical)
  const cropAspect = orientation === "landscape" ? 3 / 2 : 2 / 3;

  const selectedSize =
    enabledSizes.find((s) => s.id === sizeId) ?? enabledSizes[0];
  const selectedSheet =
    enabledSheets.find((s) => s.id === sheetTypeId) ?? enabledSheets[0];
  const selectedGsm = enabledGsm.find((g) => g.id === gsmId) ?? enabledGsm[0];

  const unitPrice = useMemo(
    () =>
      calculateConfiguredCustomPosterPrice(
        selectedSize?.id ?? "A4",
        selectedSheet?.id,
        selectedGsm?.id,
        cp
      ),
    [selectedSize, selectedSheet, selectedGsm, cp]
  );

  const finalPrice = unitPrice * Math.max(1, quantity);

  const handleFileSelected = async (file?: File) => {
    if (!file) return;
    setUploadError(null);

    if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
      setUploadError("Unsupported format. Please upload a JPG, PNG, or WebP image.");
      return;
    }

    const sizeMb = file.size / (1024 * 1024);
    if (sizeMb > maxUploadMb) {
      setUploadError(
        `File size (${sizeMb.toFixed(1)} MB) exceeds the ${maxUploadMb} MB limit.`
      );
      return;
    }

    setUploading(true);
    try {
      // Server-side validation
      const valRes = await fetch("/api/custom-upload/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      });
      const valData = (await valRes.json()) as { valid?: boolean; error?: string };
      if (!valRes.ok || !valData.valid) {
        setUploadError(valData.error || "File validation failed.");
        return;
      }

      const uploaded = await uploadPrivatePrintAsset(file, "genz-custom-poster-originals");
      const pixels = await detectImagePixels(uploaded.url);
      setOriginalImageUrl(uploaded.url);
      setFileName(file.name);
      setFileSizeMb(Number(sizeMb.toFixed(2)));
      setNaturalDims(pixels);
      setOrientation(pixels.width >= pixels.height ? "landscape" : "portrait");
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedPreviewUrl("");
      setStage("crop");
    } catch {
      setUploadError("Could not process the selected image. Please try another file.");
    } finally {
      setUploading(false);
    }
  };

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleConfirmCrop = async () => {
    if (!originalImageUrl) return;
    setConfirmingCrop(true);
    try {
      const preview = croppedAreaPixels
        ? await renderCroppedDataUrl(originalImageUrl, croppedAreaPixels)
        : originalImageUrl;
      setCroppedPreviewUrl(preview);
      setStage("configure");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setCroppedPreviewUrl(originalImageUrl);
      setStage("configure");
    } finally {
      setConfirmingCrop(false);
    }
  };

  const addConfiguredPosterToCart = () => {
    if (!originalImageUrl || !croppedPreviewUrl) {
      showToast("Please upload and crop your artwork first.", "error");
      return false;
    }

    const minQty = Math.max(1, cp.minOrderQuantityPoster || 1);
    const safeQty = Math.max(minQty, quantity);
    const orientLabel = orientation === "landscape" ? "Horizontal" : "Vertical";

    addItem(
      {
        key: `custom_poster_${Date.now()}`,
        productId: "custom_poster",
        variantId: `${selectedSize.id}_${selectedSheet.id}_${selectedGsm.id}_${orientation}`,
        slug: "customize",
        title: `Custom Poster (${selectedSize.label})`,
        type: "poster",
        variantLabel: `${selectedSize.label} · ${selectedSheet.label} · ${selectedGsm.label} · ${orientLabel}`,
        selectedSize: selectedSize.id,
        selectedFinish: `${selectedSheet.label} (${selectedGsm.label})`,
        unitPrice,
        quantity: safeQty,
        image: croppedPreviewUrl,
        customDesign: {
          kind: "poster",
          imageUrl: croppedPreviewUrl,
          originalImageUrl,
          fileName,
          originalWidthPx: naturalDims?.width,
          originalHeightPx: naturalDims?.height,
          orientation,
          cropCoordinates: croppedAreaPixels
            ? {
                x: Math.round(croppedAreaPixels.x),
                y: Math.round(croppedAreaPixels.y),
                width: Math.round(croppedAreaPixels.width),
                height: Math.round(croppedAreaPixels.height),
                zoom,
                rotation: 0,
                aspectRatio: cropAspect,
              }
            : undefined,
          size: selectedSize.id,
          finish: selectedSheet.id,
          sheetType: selectedSheet.id,
          gsm: selectedGsm.id,
          fitMode,
          border: fitMode === "fit-with-border" ? "gallery-white" : "full-bleed",
        },
      },
      false
    );
    return true;
  };

  const handleAddToCart = () => {
    if (!addConfiguredPosterToCart()) return;
    showToast("Custom poster added to cart!");
  };

  const handleBuyNow = () => {
    if (!addConfiguredPosterToCart()) return;
    showToast("Custom poster added to cart! Proceeding to checkout.");
    router.push("/checkout");
  };

  return (
    <div className="w-full bg-background text-primary">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handleFileSelected(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* Page Header */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-8 pb-5 border-b border-secondary">
        <span className="inline-block rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider mb-2">
          Custom Poster Studio
        </span>
        <h1 className="font-display font-bold text-2xl sm:text-4xl text-primary">
          Customize Your Own Poster
        </h1>
        <p className="text-xs sm:text-sm text-muted mt-1">
          Upload your artwork, crop to 3:2, choose paper &amp; size, and buy in minutes.
        </p>
      </div>

      {/* STEP 1-2: UPLOAD ARTWORK */}
      {stage === "upload" && (
        <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 sm:py-14">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileSelected(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="rounded-2xl border-2 border-dashed border-primary/30 bg-surface hover:border-primary hover:bg-surface-subtle p-8 sm:p-14 text-center cursor-pointer transition-colors space-y-4"
          >
            <div className="mx-auto h-14 w-14 rounded-2xl bg-accent text-primary flex items-center justify-center shadow-subtle">
              <ImagePlus className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display font-bold text-xl text-primary">
                {uploading ? "Validating & Loading Artwork..." : "Upload Your Artwork"}
              </h2>
              <p className="text-sm text-muted max-w-md mx-auto">
                Tap to choose from your phone gallery or drag and drop your image here.
              </p>
              <p className="text-xs font-mono text-muted pt-1">
                JPG, PNG, or WebP · Max {maxUploadMb} MB · Original resolution preserved
              </p>
            </div>
            <div>
              <span className="inline-flex items-center justify-center rounded-xl bg-accent text-primary px-6 py-3 text-sm font-semibold shadow-subtle">
                Choose Image
              </span>
            </div>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-primary bg-surface-subtle p-3.5 flex items-start gap-2.5 text-xs font-medium text-primary"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>
      )}

      {/* STEP 3-4: IMAGE CROP EDITOR (FIXED 3:2) */}
      {stage === "crop" && originalImageUrl && (
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl text-primary">
                Crop Your Artwork (3:2 Ratio)
              </h2>
              <p className="text-xs text-muted">
                Drag to reposition and zoom. Original {naturalDims?.width} ×{" "}
                {naturalDims?.height} px ({fileSizeMb} MB) preserved.
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-secondary bg-surface px-3.5 py-2 text-xs font-semibold text-primary hover:border-primary min-h-[40px]"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Replace Image
            </button>
          </div>

          <div className="flex items-center gap-2">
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
                className={`rounded-xl px-4 py-2 text-xs font-semibold border min-h-[40px] transition-colors ${
                  orientation === opt.id
                    ? "bg-accent border-accent text-primary"
                    : "bg-surface border-secondary text-primary hover:border-primary"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative h-[320px] sm:h-[420px] w-full overflow-hidden rounded-2xl border border-secondary bg-primary">
            <Cropper
              image={originalImageUrl}
              crop={crop}
              zoom={zoom}
              aspect={cropAspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          </div>

          <div className="rounded-2xl border border-secondary bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <ZoomIn className="w-4 h-4 text-primary shrink-0" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Zoom image"
                className="w-full accent-[#FFD600]"
              />
              <span className="font-mono text-xs text-muted shrink-0">
                {zoom.toFixed(1)}×
              </span>
            </div>

            <button
              type="button"
              disabled={confirmingCrop}
              onClick={handleConfirmCrop}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent text-primary px-6 py-3 text-sm font-semibold hover:bg-accent-hover disabled:opacity-50 transition-colors min-h-[44px]"
            >
              <Check className="w-4 h-4" />
              {confirmingCrop ? "Preparing Preview..." : "Confirm Crop"}
            </button>
          </div>
        </div>
      )}

      {/* STEP 5-12: STATIONARY STICKY PREVIEW + SCROLLING OPTIONS */}
      {stage === "configure" && croppedPreviewUrl && (
        <div className="mx-auto max-w-4xl">
          {/* 5. Stationary Opaque White Preview at Top */}
          <div className="sticky top-[96px] z-30 bg-surface border-b border-secondary px-4 sm:px-6 py-3 sm:py-4 shadow-subtle">
            <div className="flex flex-col items-center gap-2.5">
              <div
                className="relative flex items-center justify-center rounded-xl border border-secondary bg-surface-subtle p-2 sm:p-3 max-h-[30vh] sm:max-h-[36vh] w-full max-w-md overflow-hidden"
              >
                <div
                  className={`relative border-2 border-primary bg-surface overflow-hidden shadow-card flex items-center justify-center ${
                    orientation === "landscape"
                      ? "aspect-[297/210] max-h-[25vh] sm:max-h-[31vh] w-auto"
                      : "aspect-[210/297] max-h-[25vh] sm:max-h-[31vh] w-auto"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={croppedPreviewUrl}
                    alt="Cropped custom poster preview"
                    className={`h-full w-full ${
                      fitMode === "fit-with-border"
                        ? "object-contain p-1.5 sm:p-2 bg-surface"
                        : "object-cover"
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="font-mono text-[11px] text-muted truncate max-w-[180px] sm:max-w-xs">
                  {fileName}
                </span>
                <button
                  type="button"
                  onClick={() => setStage("crop")}
                  className="inline-flex items-center gap-1 rounded-lg border border-secondary bg-surface px-2.5 py-1 text-xs font-semibold text-primary hover:border-primary"
                >
                  <Crop className="w-3 h-3" /> Re-crop
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-secondary bg-surface px-2.5 py-1 text-xs font-semibold text-primary hover:border-primary"
                >
                  <RefreshCw className="w-3 h-3" /> Replace
                </button>
              </div>
            </div>
          </div>

          {/* 6-12. Scrollable Options Underneath */}
          <div className="px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-16">
            {/* 3:2 Preservation Fit Mode */}
            <div className="rounded-2xl border border-secondary bg-surface p-4 sm:p-5 space-y-3">
              <div>
                <h2 className="font-display font-bold text-sm uppercase tracking-wider text-primary">
                  3:2 Artwork Fit on A-Series Paper
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Your 3:2 artwork is never stretched. Choose how it sits on A-series paper:
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFitMode("fit-with-border")}
                  className={`rounded-xl border p-3 text-left min-h-[44px] transition-colors ${
                    fitMode === "fit-with-border"
                      ? "bg-accent border-accent text-primary font-semibold"
                      : "bg-surface border-secondary text-primary hover:border-primary"
                  }`}
                >
                  <p className="text-xs font-bold">Fit with White Border</p>
                  <p className="text-[11px] text-primary/75 mt-0.5">
                    Preserves 100% of your 3:2 crop with a clean gallery border.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setFitMode("secondary-crop")}
                  className={`rounded-xl border p-3 text-left min-h-[44px] transition-colors ${
                    fitMode === "secondary-crop"
                      ? "bg-accent border-accent text-primary font-semibold"
                      : "bg-surface border-secondary text-primary hover:border-primary"
                  }`}
                >
                  <p className="text-xs font-bold">Secondary Edge-to-Edge Crop</p>
                  <p className="text-[11px] text-primary/75 mt-0.5">
                    Fills the full A-series sheet with minimal edge trimming.
                  </p>
                </button>
              </div>
            </div>

            {/* 6. Select Poster Size */}
            <div className="rounded-2xl border border-secondary bg-surface p-4 sm:p-5 space-y-3">
              <h2 className="font-display font-bold text-sm uppercase tracking-wider text-primary">
                1. Select Poster Size
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {enabledSizes.map((sz) => {
                  const active = selectedSize.id === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setSizeId(sz.id)}
                      className={`rounded-xl border p-3 text-left min-h-[44px] transition-colors ${
                        active
                          ? "bg-accent border-accent text-primary"
                          : "bg-surface border-secondary text-primary hover:border-primary"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-bold text-sm">{sz.label}</span>
                        <span className="font-mono font-bold text-xs">{formatINR(sz.price)}</span>
                      </div>
                      <p className="text-[11px] text-primary/70 mt-0.5">
                        {sz.widthMm} × {sz.heightMm} mm
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 7. Select Sheet Type */}
            <div className="rounded-2xl border border-secondary bg-surface p-4 sm:p-5 space-y-3">
              <h2 className="font-display font-bold text-sm uppercase tracking-wider text-primary">
                2. Select Sheet Type
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {enabledSheets.map((sht) => {
                  const active = selectedSheet.id === sht.id;
                  return (
                    <button
                      key={sht.id}
                      type="button"
                      onClick={() => setSheetTypeId(sht.id)}
                      className={`rounded-xl border p-3 text-left min-h-[44px] transition-colors ${
                        active
                          ? "bg-accent border-accent text-primary"
                          : "bg-surface border-secondary text-primary hover:border-primary"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{sht.label}</span>
                        <span className="font-mono text-xs font-semibold">
                          {sht.surcharge === 0 ? "Included" : `+${formatINR(sht.surcharge)}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 8. Select GSM */}
            <div className="rounded-2xl border border-secondary bg-surface p-4 sm:p-5 space-y-3">
              <h2 className="font-display font-bold text-sm uppercase tracking-wider text-primary">
                3. Select Paper GSM
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {enabledGsm.map((g) => {
                  const active = selectedGsm.id === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGsmId(g.id)}
                      className={`rounded-xl border p-3 text-left min-h-[44px] transition-colors ${
                        active
                          ? "bg-accent border-accent text-primary"
                          : "bg-surface border-secondary text-primary hover:border-primary"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{g.label}</span>
                        <span className="font-mono text-xs font-semibold">
                          {g.surcharge === 0 ? "Included" : `+${formatINR(g.surcharge)}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 9. Select Orientation & 10. Select Quantity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-secondary bg-surface p-4 sm:p-5 space-y-3">
                <h2 className="font-display font-bold text-sm uppercase tracking-wider text-primary">
                  4. Orientation
                </h2>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: "landscape", label: "Horizontal" },
                      { id: "portrait", label: "Vertical" },
                    ] as const
                  ).map((ori) => (
                    <button
                      key={ori.id}
                      type="button"
                      onClick={() => setOrientation(ori.id)}
                      className={`rounded-xl border py-2.5 px-3 text-xs font-semibold min-h-[44px] transition-colors ${
                        orientation === ori.id
                          ? "bg-accent border-accent text-primary"
                          : "bg-surface border-secondary text-primary hover:border-primary"
                      }`}
                    >
                      {ori.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-secondary bg-surface p-4 sm:p-5 space-y-3">
                <h2 className="font-display font-bold text-sm uppercase tracking-wider text-primary">
                  5. Quantity
                </h2>
                <div className="inline-flex items-center rounded-xl border border-secondary bg-surface">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) =>
                        Math.max(cp.minOrderQuantityPoster || 1, q - 1)
                      )
                    }
                    aria-label="Decrease quantity"
                    className="h-11 w-11 flex items-center justify-center text-primary hover:bg-surface-subtle rounded-l-xl"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-mono font-bold text-sm">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                    aria-label="Increase quantity"
                    className="h-11 w-11 flex items-center justify-center text-primary hover:bg-surface-subtle rounded-r-xl"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* 11. Final Price & 12. Buy Now */}
            <div className="rounded-2xl border-2 border-primary bg-surface p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
              <div>
                <p className="text-xs font-medium text-muted">
                  Final Price ({quantity} × {formatINR(unitPrice)})
                </p>
                <p className="font-display font-bold text-3xl text-primary mt-0.5">
                  {formatINR(finalPrice)}
                </p>
                <p className="text-[11px] text-muted mt-0.5">
                  {selectedSize.label} · {selectedSheet.label} · {selectedGsm.label} ·{" "}
                  {orientation === "landscape" ? "Horizontal" : "Vertical"}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-primary bg-surface text-primary px-6 py-4 text-sm font-bold hover:bg-surface-subtle active:scale-[0.99] transition-all min-h-[48px]"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-accent text-primary px-8 py-4 text-sm font-bold hover:bg-accent-hover active:scale-[0.99] transition-all min-h-[48px] shadow-subtle"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Buy Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
