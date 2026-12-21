"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Cropper, { type Area } from "react-easy-crop";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  RotateCw,
  Send,
  ShieldCheck,
  Sparkles,
  ZoomIn,
} from "lucide-react";
import {
  getServices,
  isCloudinaryConfigured,
  uploadPrivatePrintAsset,
} from "@genz/firebase";
import {
  calculateCustomPosterOrderPrice,
  calculateEffectivePrintDpi,
  DEFAULT_MAX_UPLOAD_MB,
  DEFAULT_MIN_PRINT_DPI,
  evaluatePrintQuality,
  formatINR,
  getPrintDimensionsMm,
  POSTER_PRINT_DIMENSIONS_MM,
  posterCustomRequestSchema,
  type CustomRequest,
  type PosterOrientation,
  type PosterPrintSize,
} from "@genz/shared";
import { useToast } from "@/components/ToastProvider";
import { useStoreSettings } from "@/components/SettingsProvider";
import { Badge, Button, buttonClasses, Input, Textarea } from "@/components/ui";

const ACCEPTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_UPLOAD_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB) || DEFAULT_MAX_UPLOAD_MB;
const MIN_PRINT_DPI = Number(process.env.NEXT_PUBLIC_MIN_PRINT_DPI) || DEFAULT_MIN_PRINT_DPI;

const SAMPLE_HIGHRES_PRESET = {
  url: "/images/poster-drift.svg",
  fileName: "sample-tokyo-drift.svg",
  width: 2480,
  height: 3508,
};

export default function CustomizePosterPage() {
  const { showToast } = useToast();
  const settings = useStoreSettings();
  const cp = settings.customPrinting;
  const maxUploadMb = cp.maxUploadSizeMb || MAX_UPLOAD_MB;
  const minPrintDpi = cp.minAcceptedPrintDpi || MIN_PRINT_DPI;
  const enabledPosterSizes = useMemo(() => {
    const active = cp.posterSizes.filter((s) => s.enabled);
    return active.length > 0 ? active : cp.posterSizes;
  }, [cp.posterSizes]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // 1-4. Poster Configuration
  const [size, setSize] = useState<PosterPrintSize>("A4");
  const [orientation, setOrientation] = useState<PosterOrientation>("portrait");
  const [finish, setFinish] = useState<"matte" | "glossy">("matte");
  const [quantity, setQuantity] = useState<number>(1);

  // 5. Image Upload & Actual Pixel Dimensions
  const [originalImageUrl, setOriginalImageUrl] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [fileSizeMb, setFileSizeMb] = useState<number>(0);
  const [naturalDims, setNaturalDims] = useState<{ width: number; height: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // 6. Cropper State (react-easy-crop)
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // 7. Preview Mode
  const [previewWall, setPreviewWall] = useState<"light" | "dark">("light");

  // 8-9. Customer Details & Submission
  const [customerName, setCustomerName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<CustomRequest | null>(null);

  const dimsMm = getPrintDimensionsMm(size, orientation);
  const targetAspect = dimsMm.widthMm / dimsMm.heightMm;

  const pricing = useMemo(() => {
    const sizeCfg = cp.posterSizes.find((s) => s.id === size);
    const base = sizeCfg ? sizeCfg.price : calculateCustomPosterOrderPrice(size, finish, 1).unitPrice;
    const surcharge = finish === "glossy" ? cp.glossySurcharge : cp.matteSurcharge;
    const unitPrice = base + surcharge;
    return { unitPrice, totalPrice: unitPrice * Math.max(1, quantity) };
  }, [cp.posterSizes, cp.glossySurcharge, cp.matteSurcharge, size, finish, quantity]);

  // Detect natural pixel dimensions without upscaling
  const detectImagePixels = (src: string): Promise<{ width: number; height: number }> =>
    new Promise((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => {
        const w = img.naturalWidth || 2480;
        const h = img.naturalHeight || 3508;
        resolve({ width: w, height: h });
      };
      img.onerror = () => reject(new Error("Could not read image dimensions"));
      img.src = src;
    });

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
      const uploaded = await uploadPrivatePrintAsset(file, "genz-custom-poster-originals");
      const pixels = await detectImagePixels(uploaded.url);
      setOriginalImageUrl(uploaded.url);
      setFileName(file.name);
      setFileSizeMb(Number(sizeMb.toFixed(2)));
      setNaturalDims(pixels);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      showToast(
        uploaded.provider === "cloudinary"
          ? "Original uploaded privately to Cloudinary."
          : "Original image loaded in Demo Mode (preserved at native resolution)."
      );
    } catch {
      setUploadError("Failed to load the selected image. Please try another file.");
    } finally {
      setUploading(false);
    }
  };

  const loadHighResDemoSample = () => {
    setUploadError(null);
    setOriginalImageUrl(SAMPLE_HIGHRES_PRESET.url);
    setFileName(SAMPLE_HIGHRES_PRESET.fileName);
    setFileSizeMb(1.8);
    setNaturalDims({
      width: SAMPLE_HIGHRES_PRESET.width,
      height: SAMPLE_HIGHRES_PRESET.height,
    });
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  // Automatic Aspect Ratio Check against target orientation
  const aspectValidation = useMemo(() => {
    if (!naturalDims) return null;
    const imgAspect = naturalDims.width / naturalDims.height;
    const diff = Math.abs(imgAspect - targetAspect) / targetAspect;
    const imageIsLandscape = imgAspect > 1.05;
    const targetIsLandscape = orientation === "landscape";

    if (imageIsLandscape !== targetIsLandscape && Math.abs(imgAspect - 1) > 0.1) {
      return {
        warning: true,
        message: `Your photo is ${
          imageIsLandscape ? "landscape" : "portrait"
        }, while ${orientation} is selected. Consider switching orientation or adjusting the crop.`,
      };
    }
    if (diff > 0.25) {
      return {
        warning: true,
        message:
          "Original aspect ratio differs from A-series proportions — edges will be cropped to fit.",
      };
    }
    return {
      warning: false,
      message: "Aspect ratio aligns cleanly with selected poster size.",
    };
  }, [naturalDims, targetAspect, orientation]);

  // Effective Print DPI based on cropped pixel dimensions (NO artificial upscaling)
  const dpiReport = useMemo(() => {
    if (!croppedAreaPixels || !naturalDims) return null;
    const { dpiX, dpiY, effectiveDpi } = calculateEffectivePrintDpi(
      croppedAreaPixels.width,
      croppedAreaPixels.height,
      size,
      orientation
    );
    const quality = evaluatePrintQuality(effectiveDpi, minPrintDpi);
    return { dpiX, dpiY, effectiveDpi, ...quality };
  }, [croppedAreaPixels, naturalDims, size, orientation, minPrintDpi]);

  // Render real-time cropped poster preview onto HTML5 canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !originalImageUrl || !croppedAreaPixels) return;
    let cancelled = false;

    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const previewW = orientation === "portrait" ? 360 : 480;
      const previewH = Math.round(previewW / targetAspect);
      canvas.width = previewW;
      canvas.height = previewH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, previewW, previewH);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, previewW, previewH);

      // Draw cropped region accurately (never claims upscaled DPI)
      ctx.save();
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
  }, [originalImageUrl, croppedAreaPixels, orientation, targetAspect, rotation]);

  const handleSubmitForApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalImageUrl || !croppedAreaPixels || !naturalDims || !dpiReport) {
      showToast("Please upload and crop your poster image first.", "error");
      return;
    }
    if (!dpiReport.canSubmit) {
      showToast(
        `Resolution (${dpiReport.effectiveDpi} DPI) is below the ${MIN_PRINT_DPI} DPI minimum.`,
        "error"
      );
      return;
    }

    const parsed = posterCustomRequestSchema.safeParse({
      customerName,
      whatsappNumber,
      customerEmail,
      size,
      orientation,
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
        kind: "poster",
        quantity: parsed.data.quantity,
        estimatedPrice: pricing.totalPrice,
        status: "pending_review",
        spec: {
          kind: "poster",
          imageUrl: originalImageUrl,
          originalImageUrl,
          fileName,
          originalWidthPx: naturalDims.width,
          originalHeightPx: naturalDims.height,
          orientation,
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
          size,
          finish,
          notes: parsed.data.specialInstructions || undefined,
        },
      });
      setSubmittedRequest(created);
      showToast(`Request ${created.requestNumber} submitted for admin review!`);
    } catch {
      showToast("Could not submit request. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRequest) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:py-20 text-center space-y-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-white shadow-card">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <Badge variant="dark">Status: Pending Review · No Payment Requested Yet</Badge>
          <h1 className="font-display font-bold text-4xl text-primary pt-1">
            Request ID: {submittedRequest.requestNumber}
          </h1>
          <p className="text-sm text-muted max-w-lg mx-auto">
            Your custom poster has been submitted for print-quality approval. Our studio
            team will review your original upload and crop coordinates, then message you on{" "}
            <strong className="text-primary">{submittedRequest.whatsappNumber}</strong>{" "}
            with payment &amp; confirmation.
          </p>
        </div>

        <div className="rounded-2xl border border-secondary bg-surface p-6 text-left text-xs space-y-2.5 shadow-subtle">
          <div className="flex justify-between py-1 border-b border-secondary">
            <span className="text-muted">Poster Configuration</span>
            <span className="font-semibold text-primary">
              {submittedRequest.spec.size} ({dimsMm.widthMm} × {dimsMm.heightMm} mm) ·{" "}
              {submittedRequest.spec.orientation} · {submittedRequest.spec.finish}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-secondary">
            <span className="text-muted">Quantity &amp; Estimated Quote</span>
            <span className="font-semibold text-primary">
              {submittedRequest.quantity} × {formatINR(pricing.unitPrice)} ={" "}
              {formatINR(submittedRequest.estimatedPrice)}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-secondary">
            <span className="text-muted">Effective Print DPI</span>
            <span className="font-mono font-semibold text-primary">
              {submittedRequest.spec.effectiveDpi} DPI
            </span>
          </div>
          {submittedRequest.spec.cropCoordinates && (
            <div className="flex justify-between py-1">
              <span className="text-muted">Preserved Crop Coordinates</span>
              <span className="font-mono text-primary">
                x:{submittedRequest.spec.cropCoordinates.x}, y:
                {submittedRequest.spec.cropCoordinates.y}, w:
                {submittedRequest.spec.cropCoordinates.width}, h:
                {submittedRequest.spec.cropCoordinates.height} (rot{" "}
                {submittedRequest.spec.cropCoordinates.rotation}°)
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button
            variant="primary"
            size="lg"
            onClick={() => setSubmittedRequest(null)}
          >
            Design Another Poster
          </Button>
          <Link href="/posters" className={buttonClasses({ variant: "outline", size: "lg" })}>
            Browse Ready Posters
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
              <Sparkles className="w-3 h-3" /> Print-Ready Custom Poster Studio
            </Badge>
            <Badge variant="muted">
              {isCloudinaryConfigured() ? "Private Cloudinary" : "Demo Mode · Local Preview"}
            </Badge>
          </div>
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-primary">
            Customize Your Poster
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            Upload your high-resolution photo, crop to exact ISO print proportions, verify
            effective print DPI, and submit for studio approval before paying.
          </p>
        </div>

        <div className="rounded-2xl border border-secondary bg-surface px-4 sm:px-5 py-3 sm:py-3.5 text-left md:text-right shrink-0 w-full md:w-auto">
          <p className="text-xs text-muted">Estimated Quote (Pay after approval)</p>
          <p className="font-display font-bold text-2xl text-primary">
            {formatINR(pricing.totalPrice)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* LEFT COLUMN: CROPPER + REAL-TIME PREVIEW */}
        <div className="lg:col-span-7 min-w-0 w-full max-w-full space-y-6">
          {/* Upload & Cropper Stage */}
          <div className="w-full max-w-full rounded-2xl border border-secondary bg-surface p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-primary">
                  5–6. Upload &amp; Crop ({size} · {dimsMm.widthMm} × {dimsMm.heightMm} mm)
                </h2>
                <p className="text-xs text-muted">
                  JPG, PNG, WebP · Max {MAX_UPLOAD_MB} MB · Aspect ratio locked to{" "}
                  {orientation}
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  leftIcon={<ImagePlus className="w-4 h-4" />}
                >
                  {originalImageUrl ? "Change Image" : "Select Image"}
                </Button>
                <Button variant="ghost" size="sm" onClick={loadHighResDemoSample}>
                  Load Sample
                </Button>
              </div>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="rounded-xl border border-accent bg-accent/10 p-3.5 text-xs font-medium text-accent flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {!originalImageUrl ? (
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
                  if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                }}
                className="w-full max-w-full rounded-2xl border-2 border-dashed border-secondary hover:border-primary bg-background p-6 sm:p-12 text-center cursor-pointer transition-colors space-y-3 flex flex-col items-center justify-center"
              >
                <ImagePlus className="w-10 h-10 text-accent mx-auto shrink-0" />
                <p className="font-display font-bold text-base sm:text-lg text-primary break-words max-w-full">
                  {uploading ? "Reading image..." : "Drag & drop your photo or tap to browse"}
                </p>
                <p className="text-xs text-muted max-w-sm mx-auto break-words">
                  Supports mobile gallery &amp; desktop files (JPG, PNG, WebP up to{" "}
                  {MAX_UPLOAD_MB} MB). Original resolution is preserved without upscaling.
                </p>
              </div>
            ) : (
              <>
                {/* Locked Aspect-Ratio Cropper */}
                <div className="relative h-[260px] min-[375px]:h-[320px] sm:h-[420px] w-full max-w-full rounded-2xl overflow-hidden bg-primary touch-none">
                  <Cropper
                    image={originalImageUrl}
                    crop={crop}
                    zoom={zoom}
                    rotation={rotation}
                    aspect={targetAspect}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onRotationChange={setRotation}
                    onCropComplete={onCropComplete}
                    showGrid
                  />
                </div>

                {/* Zoom & Rotation Controls */}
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

                {/* Detected Pixel Info & DPI Meter */}
                {naturalDims && (
                  <div className="rounded-xl border border-secondary bg-background p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-muted">
                        Original:{" "}
                        <strong className="font-mono text-primary">
                          {naturalDims.width} × {naturalDims.height} px
                        </strong>{" "}
                        ({fileSizeMb} MB)
                      </span>
                      {croppedAreaPixels && (
                        <span className="text-muted">
                          Cropped:{" "}
                          <strong className="font-mono text-primary">
                            {Math.round(croppedAreaPixels.width)} ×{" "}
                            {Math.round(croppedAreaPixels.height)} px
                          </strong>
                        </span>
                      )}
                    </div>

                    {aspectValidation && (
                      <p
                        className={`flex items-center gap-1.5 ${
                          aspectValidation.warning ? "text-amber-700" : "text-emerald-700"
                        }`}
                      >
                        {aspectValidation.warning ? (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {aspectValidation.message}
                      </p>
                    )}

                    {dpiReport && (
                      <div
                        className={`rounded-xl p-3 border flex items-start gap-2.5 ${
                          dpiReport.tier === "excellent"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                            : dpiReport.tier === "review_flagged"
                            ? "bg-amber-50 border-amber-200 text-amber-900"
                            : "bg-accent/10 border-accent text-primary"
                        }`}
                      >
                        {dpiReport.tier === "excellent" ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-0.5">
                          <p className="font-semibold">
                            Effective Print DPI: {dpiReport.effectiveDpi} DPI —{" "}
                            {dpiReport.label}
                          </p>
                          <p className="opacity-85">{dpiReport.message}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* 7. Real-Time Final Poster Preview */}
          {originalImageUrl && (
            <div className="w-full max-w-full rounded-2xl border border-secondary bg-surface p-4 sm:p-6 space-y-4 shadow-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-lg text-primary">
                    7. Real-Time Final Poster Preview
                  </h2>
                  <p className="text-xs text-muted break-words">
                    {finish === "matte" ? "300 GSM Matte Finish" : "Glossy UV-Coated Finish"} ·{" "}
                    {dimsMm.widthMm} × {dimsMm.heightMm} mm
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-secondary bg-background p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewWall("light")}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      previewWall === "light" ? "bg-primary text-surface" : "text-primary"
                    }`}
                  >
                    Light Wall
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewWall("dark")}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      previewWall === "dark" ? "bg-primary text-surface" : "text-primary"
                    }`}
                  >
                    Dark Wall
                  </button>
                </div>
              </div>

              <div
                className={`rounded-2xl p-4 sm:p-8 flex items-center justify-center overflow-hidden transition-colors ${
                  previewWall === "dark" ? "bg-primary" : "bg-[#ECE9E2]"
                }`}
              >
                <div className="relative max-w-full bg-white p-2.5 sm:p-3 rounded-lg shadow-elevated overflow-hidden">
                  <canvas
                    ref={previewCanvasRef}
                    className="block max-w-full h-auto rounded-sm"
                  />
                  {finish === "glossy" && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent pointer-events-none"
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: STEPS 1-4 & STEPS 8-9 */}
        <form
          onSubmit={handleSubmitForApproval}
          noValidate
          className="lg:col-span-5 min-w-0 w-full max-w-full rounded-2xl border border-secondary bg-surface p-4 sm:p-6 space-y-5 sm:space-y-6 shadow-subtle"
        >
          {/* 1. Poster Size */}
          <div className="space-y-2.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
              1. Poster Size
            </label>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
              {enabledPosterSizes.map((spec) => {
                const active = size === spec.id;
                return (
                  <button
                    type="button"
                    key={spec.id}
                    onClick={() => setSize(spec.id)}
                    className={`w-full min-w-0 min-h-[44px] rounded-xl p-3 border text-left transition-colors ${
                      active
                        ? "border-primary bg-primary text-surface"
                        : "border-secondary bg-background hover:border-primary/40"
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-xs font-bold">{spec.label}</span>
                      <span className={`text-xs font-bold shrink-0 ${active ? "text-accent" : "text-primary"}`}>
                        {formatINR(spec.price)}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-0.5 break-words ${active ? "text-surface/75" : "text-muted"}`}>
                      {spec.widthMm} × {spec.heightMm} mm
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Orientation */}
          <div className="space-y-2.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
              2. Orientation
            </label>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
              {(["portrait", "landscape"] as const).map((ori) => (
                <button
                  type="button"
                  key={ori}
                  onClick={() => setOrientation(ori)}
                  className={`w-full min-w-0 min-h-[44px] rounded-xl py-2.5 px-3 border text-xs font-semibold capitalize transition-colors ${
                    orientation === ori
                      ? "border-primary bg-primary text-surface"
                      : "border-secondary bg-background text-primary hover:border-primary/40"
                  }`}
                >
                  {ori} ({ori === "portrait" ? "Vertical" : "Horizontal"})
                </button>
              ))}
            </div>
          </div>

          {/* 3. Finish & 4. Quantity */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0">
            <div className="sm:col-span-2 space-y-2 min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
                3. Finish
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "matte", label: "Matte", extra: "Included" },
                    { id: "glossy", label: "Glossy", extra: "+₹20" },
                  ] as const
                ).map((f) => (
                  <button
                    type="button"
                    key={f.id}
                    onClick={() => setFinish(f.id)}
                    className={`w-full min-w-0 min-h-[44px] rounded-xl py-2.5 px-2.5 border text-left transition-colors ${
                      finish === f.id
                        ? "border-accent bg-accent text-white"
                        : "border-secondary bg-background text-primary hover:border-primary/40"
                    }`}
                  >
                    <p className="text-xs font-bold">{f.label}</p>
                    <p className={`text-[10px] ${finish === f.id ? "text-white/85" : "text-muted"}`}>
                      {f.extra}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 min-w-0">
              <Input
                label="4. Qty"
                type="number"
                min={1}
                max={50}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.min(50, Math.max(1, Number(e.target.value) || 1)))
                }
              />
            </div>
          </div>

          {/* 8. Customer Details & Special Instructions */}
          <div className="pt-4 border-t border-secondary space-y-4">
            <h2 className="font-display font-bold text-base text-primary">
              8. Your Details &amp; Print Instructions
            </h2>
            <Input
              label="Customer Name"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              error={fieldErrors.customerName}
              placeholder="e.g. Aarav Mehta"
            />
            <Input
              label="WhatsApp Number"
              required
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              error={fieldErrors.whatsappNumber}
              hint="We will send studio approval & payment link here."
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
              placeholder="Any color notes, framing intent, or print guidance..."
              rows={3}
            />
          </div>

          {/* 9. Submit for Admin Approval */}
          <div className="pt-4 border-t border-secondary space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Estimated Total ({quantity}× {size})</span>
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
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              No payment required now. Pay only after our print team approves your file.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
