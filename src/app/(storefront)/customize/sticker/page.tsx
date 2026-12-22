"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Cropper, { type Area } from "react-easy-crop";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  RectangleHorizontal,
  RotateCw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  ZoomIn,
} from "lucide-react";
import { getServices, isCloudinaryConfigured } from "@/lib/firebase";
import {
  calculateCustomStickerOrderPrice,
  calculateEffectivePrintDpiFromInches,
  DEFAULT_MIN_PRINT_DPI,
  evaluatePrintQuality,
  formatINR,
  STICKER_BLEED_CONFIG,
  STICKER_PRINT_SIZES,
  stickerCustomRequestSchema,
  type CustomRequest,
} from "@/lib/shared";
import { useToast } from "@/components/ToastProvider";
import { useStoreSettings } from "@/components/SettingsProvider";
import { Badge, Button, buttonClasses, Input, Textarea } from "@/components/ui";
import {
  PrintUploadControl,
  type UploadedPrintAsset,
} from "@/components/custom/PrintUploadControl";
import { PrintQualitySummary } from "@/components/custom/PrintQualitySummary";

type StickerBasicShape = "square" | "circle" | "rectangle";
type StickerSizeId = "2x2" | "3x3" | "4x4" | "custom";

const MIN_PRINT_DPI =
  Number(process.env.NEXT_PUBLIC_MIN_PRINT_DPI) || DEFAULT_MIN_PRINT_DPI;
const BLEED_MM =
  Number(process.env.NEXT_PUBLIC_STICKER_BLEED_MM) ||
  STICKER_BLEED_CONFIG.defaultBleedMm;
const SAFE_MARGIN_MM =
  Number(process.env.NEXT_PUBLIC_STICKER_SAFE_MARGIN_MM) ||
  STICKER_BLEED_CONFIG.defaultSafeMarginMm;

const SAMPLE_STICKER_PRESET = {
  url: "/images/stickers-holo.svg",
  fileName: "sample-holo-sticker.svg",
  width: 1400,
  height: 1400,
};

export default function CustomizeStickerPage() {
  const { showToast } = useToast();
  const settings = useStoreSettings();
  const cp = settings.customPrinting;
  const minPrintDpi = cp.minAcceptedPrintDpi || MIN_PRINT_DPI;
  const enabledStickerSizes = useMemo(() => {
    const active = cp.stickerSizes.filter((s) => s.enabled);
    return active.length > 0 ? active : cp.stickerSizes;
  }, [cp.stickerSizes]);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // 1. Sticker Configuration
  const [shape, setShape] = useState<StickerBasicShape>("circle");
  const [sizeId, setSizeId] = useState<StickerSizeId>("3x3");
  const [customWidthIn, setCustomWidthIn] = useState<number>(3.5);
  const [customHeightIn, setCustomHeightIn] = useState<number>(2.5);
  const [finish, setFinish] = useState<"matte" | "glossy">("matte");
  const [quantity, setQuantity] = useState<number>(10);

  // 2. Uploaded Image State (original preserved untouched)
  const [originalImageUrl, setOriginalImageUrl] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [fileSizeMb, setFileSizeMb] = useState<number>(0);
  const [mimeType, setMimeType] = useState<string>("");
  const [naturalDims, setNaturalDims] = useState<{ width: number; height: number } | null>(
    null
  );

  // 3. Cropper State
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [showSafeGuides, setShowSafeGuides] = useState(true);

  // 4. Customer Details
  const [customerName, setCustomerName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<CustomRequest | null>(null);

  // Physical dimensions in inches
  const physicalDimsIn = useMemo(() => {
    if (sizeId === "custom") {
      return {
        widthIn: Math.min(12, Math.max(1, customWidthIn || 3)),
        heightIn: Math.min(12, Math.max(1, customHeightIn || 3)),
      };
    }
    const preset =
      STICKER_PRINT_SIZES.find((s) => s.id === sizeId) ?? STICKER_PRINT_SIZES[1];
    if (shape === "rectangle") {
      return {
        widthIn: Number((preset.widthIn * 1.25).toFixed(2)),
        heightIn: Number((preset.heightIn * 0.85).toFixed(2)),
      };
    }
    return { widthIn: preset.widthIn, heightIn: preset.heightIn };
  }, [sizeId, customWidthIn, customHeightIn, shape]);

  const targetAspect =
    shape === "rectangle" || sizeId === "custom"
      ? physicalDimsIn.widthIn / physicalDimsIn.heightIn
      : 1;

  const pricing = useMemo(
    () => calculateCustomStickerOrderPrice(sizeId, finish, quantity),
    [sizeId, finish, quantity]
  );

  const handleUploaded = (asset: UploadedPrintAsset) => {
    setOriginalImageUrl(asset.url);
    setFileName(asset.fileName);
    setFileSizeMb(asset.fileSizeMb);
    setMimeType(asset.mimeType);
    setNaturalDims({ width: asset.width, height: asset.height });
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    showToast(
      asset.provider === "cloudinary"
        ? "Sticker artwork uploaded privately."
        : "Sticker artwork loaded in Demo Mode (transparency preserved)."
    );
  };

  const loadSample = () => {
    setOriginalImageUrl(SAMPLE_STICKER_PRESET.url);
    setFileName(SAMPLE_STICKER_PRESET.fileName);
    setFileSizeMb(0.9);
    setMimeType("image/png");
    setNaturalDims({
      width: SAMPLE_STICKER_PRESET.width,
      height: SAMPLE_STICKER_PRESET.height,
    });
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const aspectValidation = useMemo(() => {
    if (!naturalDims) return null;
    const imgAspect = naturalDims.width / naturalDims.height;
    const diff = Math.abs(imgAspect - targetAspect) / targetAspect;
    if (diff > 0.25) {
      return {
        warning: true,
        message:
          "Original aspect ratio differs from selected sticker shape — outer edges will be cropped to fit.",
      };
    }
    return {
      warning: false,
      message: "Aspect ratio fits cleanly inside the selected sticker shape.",
    };
  }, [naturalDims, targetAspect]);

  const dpiReport = useMemo(() => {
    if (!croppedAreaPixels || !naturalDims) return null;
    const { dpiX, dpiY, effectiveDpi } = calculateEffectivePrintDpiFromInches(
      croppedAreaPixels.width,
      croppedAreaPixels.height,
      physicalDimsIn.widthIn,
      physicalDimsIn.heightIn
    );
    const quality = evaluatePrintQuality(effectiveDpi, minPrintDpi);
    return { dpiX, dpiY, effectiveDpi, ...quality };
  }, [croppedAreaPixels, naturalDims, physicalDimsIn, minPrintDpi]);

  // Real-time preview canvas preserving PNG transparency
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !originalImageUrl || !croppedAreaPixels) return;
    let cancelled = false;

    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const previewW = 300;
      const previewH = Math.round(previewW / targetAspect);
      canvas.width = previewW;
      canvas.height = previewH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Clear without filling white so PNG transparency is preserved
      ctx.clearRect(0, 0, previewW, previewH);

      ctx.save();
      if (shape === "circle") {
        ctx.beginPath();
        ctx.arc(previewW / 2, previewH / 2, Math.min(previewW, previewH) / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      }
      if (rotation !== 0) {
        ctx.translate(previewW / 2, previewH / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.translate(-previewW / 2, -previewH / 2);
      }
      ctx.drawImage(
        img,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        previewW,
        previewH
      );
      ctx.restore();
    };
    img.src = originalImageUrl;

    return () => {
      cancelled = true;
    };
  }, [originalImageUrl, croppedAreaPixels, shape, targetAspect, rotation]);

  const handleSubmitForApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalImageUrl || !croppedAreaPixels || !naturalDims || !dpiReport) {
      showToast("Please upload and crop your sticker design first.", "error");
      return;
    }
    if (!dpiReport.canSubmit) {
      showToast(
        `Resolution (${dpiReport.effectiveDpi} DPI) is below the ${MIN_PRINT_DPI} DPI minimum.`,
        "error"
      );
      return;
    }

    const parsed = stickerCustomRequestSchema.safeParse({
      customerName,
      whatsappNumber,
      customerEmail,
      shape,
      sizeId,
      customWidthIn: sizeId === "custom" ? physicalDimsIn.widthIn : undefined,
      customHeightIn: sizeId === "custom" ? physicalDimsIn.heightIn : undefined,
      finish,
      quantity,
      specialInstructions,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      showToast(parsed.error.issues[0]?.message ?? "Check required fields.", "error");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await getServices().customRequests.createRequest({
        customerName: parsed.data.customerName,
        customerEmail: parsed.data.customerEmail || "",
        customerPhone: parsed.data.whatsappNumber,
        whatsappNumber: parsed.data.whatsappNumber,
        kind: "sticker",
        quantity: parsed.data.quantity,
        estimatedPrice: pricing.totalPrice,
        status: "pending_review",
        spec: {
          kind: "sticker",
          imageUrl: originalImageUrl,
          originalImageUrl,
          fileName,
          originalWidthPx: naturalDims.width,
          originalHeightPx: naturalDims.height,
          shape,
          size: `${physicalDimsIn.widthIn}x${physicalDimsIn.heightIn}in`,
          customDimensionsIn:
            sizeId === "custom" ? physicalDimsIn : undefined,
          bleedMm: BLEED_MM,
          safeMarginMm: SAFE_MARGIN_MM,
          cropCoordinates: {
            x: Math.round(croppedAreaPixels.x),
            y: Math.round(croppedAreaPixels.y),
            width: Math.round(croppedAreaPixels.width),
            height: Math.round(croppedAreaPixels.height),
            zoom,
            rotation,
            aspectRatio: Number(targetAspect.toFixed(4)),
          },
          effectiveDpi: dpiReport.effectiveDpi,
          qualityTier: dpiReport.tier,
          finish,
          quantityPack: parsed.data.quantity,
          notes: parsed.data.specialInstructions || undefined,
        },
      });
      setSubmittedRequest(created);
      showToast(`Sticker request ${created.requestNumber} sent for approval!`);
    } catch {
      showToast("Could not submit sticker request. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRequest) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:py-20 text-center space-y-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary shadow-card">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <Badge variant="dark">Status: Pending Review · No Payment Requested Yet</Badge>
          <h1 className="font-display font-bold text-4xl text-primary pt-1">
            Request ID: {submittedRequest.requestNumber}
          </h1>
          <p className="text-sm text-muted max-w-lg mx-auto">
            Your custom sticker design is in the admin review queue. We will inspect your
            safe-area alignment{sizeId === "custom" ? " and custom dimensions" : ""}, then
            message you on <strong className="text-primary">{submittedRequest.whatsappNumber}</strong>.
          </p>
        </div>

        <div className="rounded-2xl border border-secondary bg-surface p-6 text-left text-xs space-y-2.5 shadow-subtle">
          <div className="flex justify-between py-1 border-b border-secondary">
            <span className="text-muted">Shape &amp; Dimensions</span>
            <span className="font-semibold text-primary capitalize">
              {submittedRequest.spec.shape} · {submittedRequest.spec.size} ·{" "}
              {submittedRequest.spec.finish}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-secondary">
            <span className="text-muted">Quantity &amp; Estimated Quote</span>
            <span className="font-semibold text-primary">
              {submittedRequest.quantity} pcs · {formatINR(submittedRequest.estimatedPrice)}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-secondary">
            <span className="text-muted">Effective Print DPI</span>
            <span className="font-mono font-semibold text-primary">
              {submittedRequest.spec.effectiveDpi} DPI
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-muted">Bleed / Safe Area</span>
            <span className="font-mono text-primary">
              {BLEED_MM}mm bleed · {SAFE_MARGIN_MM}mm safe margin
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="primary" size="lg" onClick={() => setSubmittedRequest(null)}>
            Design Another Sticker
          </Button>
          <Link href="/stickers" className={buttonClasses({ variant: "outline", size: "lg" })}>
            Browse Sticker Packs
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-10 py-6 sm:py-10 lg:py-14 pb-24 sm:pb-14 space-y-6 sm:space-y-10">
      {/* Header */}
      <div className="border-b border-secondary pb-6 sm:pb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
        <div className="space-y-2 min-w-0">
          <Link
            href="/customize"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Custom Studio
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">
              <Sparkles className="w-3 h-3" /> Custom Vinyl Sticker Studio
            </Badge>
            <Badge variant="muted">
              {isCloudinaryConfigured() ? "Private Cloudinary" : "Demo Mode · Transparency Ready"}
            </Badge>
          </div>
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-primary">
            Customize Your Sticker
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            Upload your artwork (including transparent PNGs), choose square, circle, or
            rectangle cuts, preview safe printing margins, and submit for studio approval.
          </p>
        </div>

        <div className="rounded-2xl border border-secondary bg-surface px-4 sm:px-5 py-3 sm:py-3.5 text-left md:text-right shrink-0 w-full md:w-auto">
          <p className="text-xs text-muted">
            Estimated Quote ({quantity} pcs · {formatINR(pricing.unitPrice)}/ea)
          </p>
          <p className="font-display font-bold text-2xl text-primary">
            {formatINR(pricing.totalPrice)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* LEFT: UPLOAD, CROPPER WITH BLEED/SAFE AREA & TRANSPARENT PREVIEW */}
        <div className="lg:col-span-7 min-w-0 w-full max-w-full space-y-6">
          <div className="w-full max-w-full rounded-2xl border border-secondary bg-surface p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-primary">
                  Upload &amp; Crop ({shape} · {physicalDimsIn.widthIn} × {physicalDimsIn.heightIn}&quot;)
                </h2>
                <p className="text-xs text-muted">
                  Transparent PNGs supported · {BLEED_MM}mm bleed &amp; {SAFE_MARGIN_MM}mm safe zone
                </p>
              </div>
              {originalImageUrl && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSafeGuides}
                    onChange={(e) => setShowSafeGuides(e.target.checked)}
                    className="accent-accent rounded"
                  />
                  Show Safe Print Area
                </label>
              )}
            </div>

            <PrintUploadControl
              hasImage={Boolean(originalImageUrl)}
              folder="genz-custom-sticker-originals"
              onUploaded={handleUploaded}
              onLoadSample={loadSample}
              sampleLabel="Load Sample Sticker"
              helperText="Supports JPG, transparent PNG & WebP. Original file is preserved untouched for printing."
            />

            {originalImageUrl && (
              <>
                <div className="relative h-[260px] min-[375px]:h-[320px] sm:h-[410px] w-full max-w-full rounded-2xl overflow-hidden bg-primary touch-none">
                  <Cropper
                    image={originalImageUrl}
                    crop={crop}
                    zoom={zoom}
                    rotation={rotation}
                    aspect={targetAspect}
                    cropShape={shape === "circle" ? "round" : "rect"}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onRotationChange={setRotation}
                    onCropComplete={onCropComplete}
                    showGrid
                  />
                  {showSafeGuides && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    >
                      <div
                        className={`border-2 border-dashed border-accent/80 ${
                          shape === "circle"
                            ? "w-[220px] h-[220px] sm:w-[260px] sm:h-[260px] rounded-full"
                            : "w-[230px] h-[200px] sm:w-[270px] sm:h-[230px] rounded-lg"
                        }`}
                      />
                    </div>
                  )}
                </div>

                {/* Zoom & Rotation */}
                <div className="grid sm:grid-cols-2 gap-4 pt-1">
                  <label className="space-y-1.5 block">
                    <span className="flex items-center justify-between text-xs font-medium text-primary">
                      <span className="inline-flex items-center gap-1.5">
                        <ZoomIn className="w-3.5 h-3.5 text-accent" /> Zoom
                      </span>
                      <span className="font-mono text-muted">{zoom.toFixed(2)}×</span>
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full accent-accent"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <span className="flex items-center justify-between text-xs font-medium text-primary">
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5 text-accent" /> Rotation
                      </span>
                      <span className="font-mono text-muted">{rotation}°</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        step={1}
                        value={rotation > 45 ? 0 : rotation}
                        onChange={(e) => setRotation(Number(e.target.value))}
                        className="flex-1 accent-accent"
                      />
                      <button
                        type="button"
                        onClick={() => setRotation((r) => (r + 90) % 360)}
                        className="rounded-lg border border-secondary px-2.5 py-1 text-xs font-semibold hover:border-primary"
                      >
                        +90°
                      </button>
                    </div>
                  </div>
                </div>

                {naturalDims && (
                  <PrintQualitySummary
                    naturalDims={naturalDims}
                    fileSizeMb={fileSizeMb}
                    croppedWidth={croppedAreaPixels?.width}
                    croppedHeight={croppedAreaPixels?.height}
                    aspectMessage={aspectValidation?.message}
                    aspectWarning={aspectValidation?.warning}
                    dpiReport={dpiReport}
                  />
                )}
              </>
            )}
          </div>

          {/* Real-Time Transparent-Aware Sticker Preview */}
          {originalImageUrl && (
            <div className="w-full max-w-full rounded-2xl border border-secondary bg-surface p-4 sm:p-6 space-y-4 shadow-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-lg text-primary">
                    Final Sticker &amp; Safe-Area Preview
                  </h2>
                  <p className="text-xs text-muted">
                    {mimeType === "image/png"
                      ? "PNG transparency preserved · "
                      : ""}
                    Dashed inner ring = {SAFE_MARGIN_MM}mm safe printing zone
                  </p>
                </div>
                <Badge variant="outline" className="capitalize">
                  {shape} · {finish}
                </Badge>
              </div>

              <div
                className="rounded-2xl p-4 sm:p-8 flex items-center justify-center border border-secondary overflow-hidden"
                style={{
                  backgroundImage:
                    "linear-gradient(45deg, #ECEAE4 25%, transparent 25%), linear-gradient(-45deg, #ECEAE4 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ECEAE4 75%), linear-gradient(-45deg, transparent 75%, #ECEAE4 75%)",
                  backgroundSize: "20px 20px",
                  backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                  backgroundColor: "#FFFFFF",
                }}
              >
                <div
                  className={`relative p-2 bg-white/85 shadow-elevated ${
                    shape === "circle" ? "rounded-full" : "rounded-2xl"
                  }`}
                >
                  <canvas
                    ref={previewCanvasRef}
                    className={`block max-w-full h-auto ${
                      shape === "circle" ? "rounded-full" : "rounded-xl"
                    }`}
                  />
                  {showSafeGuides && (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-4 border-2 border-dashed border-accent/80 ${
                        shape === "circle" ? "rounded-full" : "rounded-lg"
                      }`}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: SHAPE, DIMENSIONS, FINISH, QUANTITY & APPROVAL FORM */}
        <form
          onSubmit={handleSubmitForApproval}
          noValidate
          className="lg:col-span-5 min-w-0 w-full max-w-full rounded-2xl border border-secondary bg-surface p-4 sm:p-6 space-y-5 sm:space-y-6 shadow-subtle"
        >
          {/* Shape */}
          <div className="space-y-2.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
              1. Sticker Shape
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "square", label: "Square", icon: Square },
                  { id: "circle", label: "Circle", icon: Circle },
                  { id: "rectangle", label: "Rectangle", icon: RectangleHorizontal },
                ] as const
              ).map((sh) => {
                const active = shape === sh.id;
                return (
                  <button
                    type="button"
                    key={sh.id}
                    onClick={() => setShape(sh.id)}
                    className={`w-full min-w-0 min-h-[44px] rounded-xl py-3 px-1.5 sm:px-2 border flex flex-col items-center gap-1.5 text-[11px] sm:text-xs font-semibold transition-colors ${
                      active
                        ? "border-primary bg-primary text-surface"
                        : "border-secondary bg-background text-primary hover:border-primary/40"
                    }`}
                  >
                    <sh.icon className={`w-4 h-4 ${active ? "text-accent" : "text-primary"}`} />
                    <span className="truncate max-w-full">{sh.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dimensions */}
          <div className="space-y-2.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
              2. Dimensions
            </label>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
              {enabledStickerSizes.map((s) => {
                const active = sizeId === s.id;
                return (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setSizeId(s.id)}
                    className={`w-full min-w-0 min-h-[44px] rounded-xl p-3 border text-left transition-colors ${
                      active
                        ? "border-primary bg-primary text-surface"
                        : "border-secondary bg-background hover:border-primary/40"
                    }`}
                  >
                    <p className="text-xs font-bold">{s.label}</p>
                    <p className={`text-[11px] mt-0.5 break-words ${active ? "text-surface/75" : "text-muted"}`}>
                      {s.note}
                    </p>
                  </button>
                );
              })}
            </div>

            {sizeId === "custom" && (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Input
                  label="Width (inches)"
                  type="number"
                  step="0.25"
                  min={1}
                  max={12}
                  value={customWidthIn}
                  onChange={(e) => setCustomWidthIn(Number(e.target.value) || 3)}
                />
                <Input
                  label="Height (inches)"
                  type="number"
                  step="0.25"
                  min={1}
                  max={12}
                  value={customHeightIn}
                  onChange={(e) => setCustomHeightIn(Number(e.target.value) || 3)}
                />
              </div>
            )}
          </div>

          {/* Finish */}
          <div className="space-y-2.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
              3. Vinyl Finish
            </label>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
              {(
                [
                  { id: "matte", label: "Matte Vinyl", note: "Smooth non-glare" },
                  { id: "glossy", label: "Glossy UV", note: "Vibrant sheen (+₹4/ea)" },
                ] as const
              ).map((f) => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setFinish(f.id)}
                  className={`w-full min-w-0 min-h-[44px] rounded-xl p-3 border text-left transition-colors ${
                    finish === f.id
                      ? "border-accent bg-accent text-primary"
                      : "border-secondary bg-background text-primary hover:border-primary/40"
                  }`}
                >
                  <p className="text-xs font-bold">{f.label}</p>
                  <p className={`text-[11px] mt-0.5 ${finish === f.id ? "text-white/85" : "text-muted"}`}>
                    {f.note}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity */}
          <div className="space-y-2.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
              4. Quantity {pricing.discountPercent > 0 && `(Save ${pricing.discountPercent}%)`}
            </label>
            <div className="grid grid-cols-2 min-[360px]:grid-cols-4 gap-2">
              {[5, 10, 25, 50].map((q) => (
                <button
                  type="button"
                  key={q}
                  onClick={() => setQuantity(q)}
                  className={`rounded-xl py-2.5 border text-xs font-bold transition-colors ${
                    quantity === q
                      ? "border-primary bg-primary text-surface"
                      : "border-secondary bg-background text-primary hover:border-primary/40"
                  }`}
                >
                  {q} pcs
                </button>
              ))}
            </div>
            <Input
              label="Or Custom Quantity (1–200)"
              type="number"
              min={1}
              max={200}
              value={quantity}
              onChange={(e) =>
                setQuantity(Math.min(200, Math.max(1, Number(e.target.value) || 1)))
              }
            />
          </div>

          {/* Customer Details */}
          <div className="pt-4 border-t border-secondary space-y-4">
            <h2 className="font-display font-bold text-base text-primary">
              5. Your Details &amp; Print Notes
            </h2>
            <Input
              label="Customer Name"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              error={fieldErrors.customerName}
              placeholder="e.g. Diya Sharma"
            />
            <Input
              label="WhatsApp Number"
              required
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              error={fieldErrors.whatsappNumber}
              placeholder="+91 9876543210"
            />
            <Input
              label="Email (Optional)"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              error={fieldErrors.customerEmail}
              placeholder="you@example.com"
            />
            <Textarea
              label="Special Instructions"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Optional border notes, transparent background details, or custom size guidance..."
              rows={3}
            />
          </div>

          {/* Submit */}
          <div className="pt-4 border-t border-secondary space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Estimated Total ({quantity} pcs)</span>
              <span className="font-display font-bold text-2xl text-primary">
                {formatINR(pricing.totalPrice)}
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              disabled={!originalImageUrl || !dpiReport?.canSubmit}
              leftIcon={<Send className="w-4 h-4" />}
            >
              Submit for Admin Approval
            </Button>

            <p className="text-xs text-muted flex items-center justify-center gap-1.5 text-center">
              <ShieldCheck className="w-4 h-4 text-[#111111] shrink-0" />
              No payment required now. Approved requests move to print confirmation.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
