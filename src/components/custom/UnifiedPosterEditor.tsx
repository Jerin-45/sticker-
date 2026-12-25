"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Area } from "react-easy-crop";
import {
  AlertCircle,
  CheckCircle2,
  CopyCheck,
  Crop,
  ImagePlus,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Upload,
} from "lucide-react";
import { uploadPrivatePrintAsset } from "@/lib/firebase";
import {
  calculateConfiguredCustomPosterPrice,
  formatINR,
  type CustomDesignSpec,
  type CustomRequest,
  type PosterOrientation,
} from "@/lib/shared";
import { useCart } from "@/components/CartProvider";
import { useStoreSettings } from "@/components/SettingsProvider";
import { useToast } from "@/components/ToastProvider";
import {
  estimateEffectiveDpiForSize,
  getPaperAspectRatio,
  PosterCropModal,
  renderCroppedDataUrl,
} from "./PosterCropModal";

const ACCEPTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

interface PosterCardItem {
  id: string;
  file: File;
  fileName: string;
  fileSizeBytes: number;
  localPreviewUrl: string;
  croppedPreviewUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  orientation: PosterOrientation;
  zoom: number;
  rotation: number;
  croppedAreaPixels: Area;
  sizeId: string;
  sheetTypeId: string;
  gsmId: string;
  fitMode: "fit-with-border" | "secondary-crop";
  quantity: number;
  uploadStatus: "uploading" | "uploaded" | "error";
  uploadProgress: number;
  uploadError?: string;
  cloudinaryUrl?: string;
  cloudinaryPublicId?: string;
  uploadProvider?: "cloudinary" | "local_demo";
}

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

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.readAsDataURL(file);
  });
}

function computeCenterCropArea(
  width: number,
  height: number,
  orientation: PosterOrientation,
  sizeId = "A4"
): Area {
  const aspect = getPaperAspectRatio(sizeId, orientation);
  const currentAspect = width / Math.max(1, height);
  if (currentAspect > aspect) {
    const cropW = Math.round(height * aspect);
    return {
      x: Math.round((width - cropW) / 2),
      y: 0,
      width: cropW,
      height,
    };
  }
  const cropH = Math.round(width / aspect);
  return {
    x: 0,
    y: Math.round((height - cropH) / 2),
    width,
    height: cropH,
  };
}

function estimateEffectiveDpi(
  cropW: number,
  cropH: number,
  sizeId: string
): number {
  return estimateEffectiveDpiForSize(cropW, cropH, sizeId);
}

export function UnifiedPosterEditor() {
  const router = useRouter();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const settings = useStoreSettings();
  const cp = settings.customPrinting;

  const multiInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const maxUploadMb = Math.min(25, cp.maxUploadSizeMb || 25);
  const maxBatchImages = Math.min(25, cp.maxBatchImages || 10);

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
          { id: "gloss-art", label: "Gloss Art Sheet", surcharge: 20, enabled: true },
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

  const defaultSizeId = enabledSizes[0]?.id ?? "A4";
  const defaultSheetId = enabledSheets[0]?.id ?? "matte-art";
  const defaultGsmId = enabledGsm[0]?.id ?? "250gsm";

  const [posters, setPosters] = useState<PosterCardItem[]>([]);
  const [batchErrors, setBatchErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [croppingId, setCroppingId] = useState<string | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  // Custom Request submission state
  const [customerName, setCustomerName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [requestNotes, setRequestNotes] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<CustomRequest | null>(
    null
  );

  const startUploadForCard = async (cardId: string, file: File) => {
    setPosters((prev) =>
      prev.map((p) =>
        p.id === cardId
          ? {
              ...p,
              uploadStatus: "uploading",
              uploadProgress: 5,
              uploadError: undefined,
            }
          : p
      )
    );
    try {
      const uploaded = await uploadPrivatePrintAsset(
        file,
        "genz-custom-poster-originals",
        (percent) => {
          setPosters((prev) =>
            prev.map((p) =>
              p.id === cardId ? { ...p, uploadProgress: percent } : p
            )
          );
        }
      );
      setPosters((prev) =>
        prev.map((p) =>
          p.id === cardId
            ? {
                ...p,
                uploadStatus: "uploaded",
                uploadProgress: 100,
                cloudinaryUrl: uploaded.url,
                cloudinaryPublicId: uploaded.publicId,
                uploadProvider: uploaded.provider,
              }
            : p
        )
      );
    } catch (err) {
      setPosters((prev) =>
        prev.map((p) =>
          p.id === cardId
            ? {
                ...p,
                uploadStatus: "error",
                uploadError:
                  err instanceof Error ? err.message : "Upload failed. Try again.",
              }
            : p
        )
      );
    }
  };

  const buildPosterCard = async (
    file: File,
    existingConfig?: Pick<
      PosterCardItem,
      "sizeId" | "sheetTypeId" | "gsmId" | "fitMode" | "quantity"
    >
  ): Promise<PosterCardItem> => {
    const localPreviewUrl = await readFileAsDataUrl(file);
    const pixels = await detectImagePixels(localPreviewUrl);
    const orientation: PosterOrientation =
      pixels.width >= pixels.height ? "landscape" : "portrait";
    const sizeId = existingConfig?.sizeId ?? defaultSizeId;
    const area = computeCenterCropArea(pixels.width, pixels.height, orientation, sizeId);
    const croppedPreviewUrl = await renderCroppedDataUrl(localPreviewUrl, area, 0);

    return {
      id: `poster_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      file,
      fileName: file.name,
      fileSizeBytes: file.size,
      localPreviewUrl,
      croppedPreviewUrl,
      naturalWidth: pixels.width,
      naturalHeight: pixels.height,
      orientation,
      zoom: 1,
      rotation: 0,
      croppedAreaPixels: area,
      sizeId,
      sheetTypeId: existingConfig?.sheetTypeId ?? defaultSheetId,
      gsmId: existingConfig?.gsmId ?? defaultGsmId,
      fitMode: existingConfig?.fitMode ?? "fit-with-border",
      quantity: existingConfig?.quantity ?? Math.max(1, cp.minOrderQuantityPoster || 1),
      uploadStatus: "uploading",
      uploadProgress: 0,
    };
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, maxBatchImages - posters.length);
    if (remainingSlots === 0) {
      setBatchErrors([
        `Maximum ${maxBatchImages} images allowed per batch. Remove an image to add another.`,
      ]);
      return;
    }

    const nextErrors: string[] = [];
    const acceptedFiles: File[] = [];

    for (const file of files) {
      if (acceptedFiles.length >= remainingSlots) {
        nextErrors.push(
          `"${file.name}" skipped — batch limit is ${maxBatchImages} images.`
        );
        continue;
      }
      if (!ACCEPTED_MIME_TYPES.has(file.type)) {
        nextErrors.push(
          `"${file.name}" skipped — only JPG, JPEG, PNG, and WEBP are supported.`
        );
        continue;
      }
      if (file.size / (1024 * 1024) > maxUploadMb) {
        nextErrors.push(
          `"${file.name}" exceeds the ${maxUploadMb} MB limit (${(
            file.size /
            (1024 * 1024)
          ).toFixed(1)} MB).`
        );
        continue;
      }
      acceptedFiles.push(file);
    }

    setBatchErrors(nextErrors);

    for (const file of acceptedFiles) {
      try {
        const card = await buildPosterCard(file);
        setPosters((prev) => [...prev, card]);
        void startUploadForCard(card.id, file);
      } catch {
        setBatchErrors((prev) => [
          ...prev,
          `Could not process "${file.name}". Please try another image.`,
        ]);
      }
    }
  };

  const handleReplaceFile = async (cardId: string, file: File) => {
    if (!ACCEPTED_MIME_TYPES.has(file.type)) {
      showToast("Only JPG, JPEG, PNG, and WEBP images are supported.", "error");
      return;
    }
    if (file.size / (1024 * 1024) > maxUploadMb) {
      showToast(`File exceeds the ${maxUploadMb} MB limit.`, "error");
      return;
    }
    const existing = posters.find((p) => p.id === cardId);
    if (!existing) return;

    const updated = await buildPosterCard(file, {
      sizeId: existing.sizeId,
      sheetTypeId: existing.sheetTypeId,
      gsmId: existing.gsmId,
      fitMode: existing.fitMode,
      quantity: existing.quantity,
    });

    setPosters((prev) =>
      prev.map((p) => (p.id === cardId ? { ...updated, id: cardId } : p))
    );
    void startUploadForCard(cardId, file);
  };

  const updatePoster = (
    cardId: string,
    updater: (prev: PosterCardItem) => PosterCardItem
  ) => {
    setPosters((prev) => prev.map((p) => (p.id === cardId ? updater(p) : p)));
  };

  const handleOrientationChange = async (
    card: PosterCardItem,
    nextOrientation: PosterOrientation
  ) => {
    if (card.orientation === nextOrientation) return;
    const area = computeCenterCropArea(
      card.naturalWidth,
      card.naturalHeight,
      nextOrientation,
      card.sizeId
    );
    const croppedPreviewUrl = await renderCroppedDataUrl(
      card.localPreviewUrl,
      area,
      0
    );
    updatePoster(card.id, (p) => ({
      ...p,
      orientation: nextOrientation,
      zoom: 1,
      rotation: 0,
      croppedAreaPixels: area,
      croppedPreviewUrl,
    }));
  };

  const handleSizeChange = async (card: PosterCardItem, nextSizeId: string) => {
    if (card.sizeId === nextSizeId) return;
    const area = computeCenterCropArea(
      card.naturalWidth,
      card.naturalHeight,
      card.orientation,
      nextSizeId
    );
    const croppedPreviewUrl = await renderCroppedDataUrl(
      card.localPreviewUrl,
      area,
      0
    );
    updatePoster(card.id, (p) => ({
      ...p,
      sizeId: nextSizeId,
      zoom: 1,
      rotation: 0,
      croppedAreaPixels: area,
      croppedPreviewUrl,
    }));
  };

  const handleLoadSample = async (replaceCardId?: string) => {
    try {
      const res = await fetch("/images/poster-ronin.svg");
      const svgText = await res.text();
      const svgBlob = new Blob([svgText], { type: "image/svg+xml" });
      const img = new window.Image();
      const url = URL.createObjectURL(svgBlob);
      const pngFile = await new Promise<File>((resolve, reject) => {
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = 2400;
          canvas.height = 3200;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas unavailable"));
          ctx.drawImage(img, 0, 0, 2400, 3200);
          URL.revokeObjectURL(url);
          canvas.toBlob(
            (b) => {
              if (!b) return reject(new Error("Sample export failed"));
              resolve(new File([b], "sample-crimson-ronin.png", { type: "image/png" }));
            },
            "image/png"
          );
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Failed to load sample image"));
        };
        img.src = url;
      });

      if (replaceCardId) {
        await handleReplaceFile(replaceCardId, pngFile);
      } else {
        await handleFilesSelected([pngFile]);
      }
      showToast("Loaded sample high-res poster.");
    } catch {
      showToast("Could not load sample poster.", "error");
    }
  };

  const handleApplySameToAll = () => {
    if (posters.length < 2) return;
    const source = posters[0];
    setPosters((prev) =>
      prev.map((p, idx) =>
        idx === 0
          ? p
          : {
              ...p,
              sizeId: source.sizeId,
              sheetTypeId: source.sheetTypeId,
              gsmId: source.gsmId,
              fitMode: source.fitMode,
            }
      )
    );
    showToast("Applied Poster #1 size, paper, GSM & fit to all posters.");
  };

  const getUnitPrice = (card: PosterCardItem) =>
    calculateConfiguredCustomPosterPrice(
      card.sizeId,
      card.sheetTypeId,
      card.gsmId,
      cp
    );

  const summary = useMemo(() => {
    const totalImages = posters.length;
    const totalQuantity = posters.reduce((sum, p) => sum + p.quantity, 0);
    const totalPrice = posters.reduce(
      (sum, p) => sum + getUnitPrice(p) * p.quantity,
      0
    );
    const hasUploading = posters.some((p) => p.uploadStatus === "uploading");
    const hasErrors = posters.some((p) => p.uploadStatus === "error");
    return { totalImages, totalQuantity, totalPrice, hasUploading, hasErrors };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posters, cp]);

  const buildCardSpec = (card: PosterCardItem): CustomDesignSpec => {
    const cropAspect = getPaperAspectRatio(card.sizeId, card.orientation);
    const dpi = estimateEffectiveDpi(
      card.croppedAreaPixels.width,
      card.croppedAreaPixels.height,
      card.sizeId
    );
    return {
      kind: "poster",
      imageUrl: card.croppedPreviewUrl,
      originalImageUrl: card.cloudinaryUrl || card.localPreviewUrl,
      cloudinaryPublicId: card.cloudinaryPublicId,
      cloudinaryAssetUrl: card.cloudinaryUrl,
      uploadProvider: card.uploadProvider,
      fileName: card.fileName,
      originalWidthPx: card.naturalWidth,
      originalHeightPx: card.naturalHeight,
      effectiveDpi: dpi,
      qualityTier:
        dpi >= (cp.recommendedPrintDpi || 300)
          ? "excellent"
          : dpi >= (cp.minAcceptedPrintDpi || 150)
            ? "review_flagged"
            : "below_minimum",
      orientation: card.orientation,
      cropCoordinates: {
        x: Math.round(card.croppedAreaPixels.x),
        y: Math.round(card.croppedAreaPixels.y),
        width: Math.round(card.croppedAreaPixels.width),
        height: Math.round(card.croppedAreaPixels.height),
        zoom: card.zoom,
        rotation: card.rotation,
        aspectRatio: cropAspect,
      },
      size: card.sizeId,
      finish: card.sheetTypeId,
      sheetType: card.sheetTypeId,
      gsm: card.gsmId,
      fitMode: card.fitMode,
      border:
        card.fitMode === "fit-with-border" ? "gallery-white" : "full-bleed",
    };
  };

  const handleSubmitCustomRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (posters.length === 0) {
      setSubmitError("Please upload at least one poster image first.");
      return;
    }
    if (summary.hasUploading) {
      setSubmitError("Please wait for all image uploads to complete.");
      return;
    }
    if (summary.hasErrors) {
      setSubmitError("Please retry or remove failed image uploads before submitting.");
      return;
    }

    setSubmittingRequest(true);
    try {
      const res = await fetch("/api/custom-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          whatsappNumber,
          customerEmail,
          notes: requestNotes,
          items: posters.map((card) => ({
            spec: buildCardSpec(card),
            quantity: card.quantity,
          })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        request?: CustomRequest;
        error?: string;
      };
      if (!res.ok || !data.request) {
        throw new Error(data.error || "Could not submit custom request.");
      }
      setSubmittedRequest(data.request);
      showToast(`Custom request ${data.request.requestNumber} submitted!`);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not submit custom request."
      );
    } finally {
      setSubmittingRequest(false);
    }
  };

  const addAllToCart = (goToCheckout: boolean) => {
    if (posters.length === 0) {
      showToast("Please upload at least one image first.", "error");
      return;
    }
    if (summary.hasUploading) {
      showToast("Please wait for all image uploads to finish.", "info");
      return;
    }
    if (summary.hasErrors) {
      showToast("Please retry or remove failed uploads before continuing.", "error");
      return;
    }

    posters.forEach((card, index) => {
      const sizeObj =
        enabledSizes.find((s) => s.id === card.sizeId) ?? enabledSizes[0];
      const sheetObj =
        enabledSheets.find((s) => s.id === card.sheetTypeId) ?? enabledSheets[0];
      const gsmObj =
        enabledGsm.find((g) => g.id === card.gsmId) ?? enabledGsm[0];
      const unitPrice = getUnitPrice(card);
      const orientLabel =
        card.orientation === "landscape" ? "Horizontal" : "Vertical";
      const cropAspect = card.orientation === "landscape" ? 3 / 2 : 2 / 3;
      const dpi = estimateEffectiveDpi(
        card.croppedAreaPixels.width,
        card.croppedAreaPixels.height,
        card.sizeId
      );

      addItem(
        {
          key: `custom_poster_${card.id}_${Date.now()}_${index}`,
          productId: "custom_poster",
          variantId: `${card.sizeId}_${card.sheetTypeId}_${card.gsmId}_${card.orientation}_${card.id.slice(-5)}`,
          slug: "customize",
          title: `Custom Poster — ${card.fileName.replace(/\.[^.]+$/, "").slice(0, 28)} (${sizeObj.label})`,
          type: "poster",
          variantLabel: `${sizeObj.label} · ${sheetObj.label} · ${gsmObj.label} · ${orientLabel}`,
          selectedSize: card.sizeId,
          selectedFinish: `${sheetObj.label} (${gsmObj.label})`,
          unitPrice,
          quantity: card.quantity,
          image: card.croppedPreviewUrl,
          customDesign: buildCardSpec(card),
        },
        false
      );
    });

    showToast(
      `Added ${posters.length} custom poster design${posters.length > 1 ? "s" : ""} (${summary.totalQuantity} total) to cart!`
    );
    if (goToCheckout) {
      router.push("/checkout");
    } else {
      router.push("/cart");
    }
  };

  const croppingCard = posters.find((p) => p.id === croppingId) ?? null;

  return (
    <div className="w-full bg-background text-primary">
      <input
        ref={multiInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void handleFilesSelected(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && replacingId) void handleReplaceFile(replacingId, f);
          e.target.value = "";
          setReplacingId(null);
        }}
      />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-secondary pb-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-block rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Multi-Poster Studio
            </span>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-primary leading-tight">
              Customize Your Posters
            </h1>
            <p className="text-sm sm:text-base text-muted">
              Upload up to {maxBatchImages} images at once, crop each to 3:2, pick
              independent sizes, paper types &amp; GSM, and add your whole wall set to cart.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-muted shrink-0">
            <span className="rounded-lg border border-secondary bg-surface px-3 py-1.5 font-semibold text-primary">
              {posters.length} / {maxBatchImages} Images
            </span>
            <span className="rounded-lg border border-secondary bg-surface px-3 py-1.5">
              Max {maxUploadMb} MB each
            </span>
          </div>
        </div>

        {/* Dropzone / Add More Images */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files) void handleFilesSelected(e.dataTransfer.files);
          }}
          onClick={() => multiInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              multiInputRef.current?.click();
            }
          }}
          className={`rounded-2xl border-2 border-dashed p-6 sm:p-10 text-center cursor-pointer transition-all ${
            dragOver
              ? "border-primary bg-accent/20"
              : "border-secondary bg-surface hover:border-primary hover:bg-surface-subtle"
          }`}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary mb-3">
            <ImagePlus className="w-6 h-6" />
          </div>
          <p className="font-display font-bold text-base sm:text-lg text-primary">
            {posters.length === 0
              ? "Drag & drop multiple images, or tap to browse"
              : "Add More Images to This Batch"}
          </p>
          <p className="text-xs sm:text-sm text-muted mt-1">
            JPG, JPEG, PNG, or WEBP · Up to {maxUploadMb} MB per image · Up to{" "}
            {maxBatchImages} posters
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-xl bg-accent text-primary px-5 py-2.5 text-xs sm:text-sm font-bold shadow-subtle">
              <Upload className="w-4 h-4" />
              {posters.length === 0 ? "Select Images" : "Add More Images"}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void handleLoadSample();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-surface px-4 py-2.5 text-xs sm:text-sm font-semibold text-primary hover:bg-surface-subtle"
            >
              Load Sample
            </button>
          </div>
        </div>

        {/* Independent Validation Errors */}
        {batchErrors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-primary bg-accent/15 p-4 space-y-1.5 text-xs text-primary"
          >
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Some files could not be added:
              </span>
              <button
                type="button"
                onClick={() => setBatchErrors([])}
                className="underline text-[11px]"
              >
                Dismiss
              </button>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-muted">
              {batchErrors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Apply Same Settings to All Bar */}
        {posters.length > 1 && (
          <div className="rounded-2xl border border-secondary bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm">
              <p className="font-semibold text-primary">
                Want uniform styling across your wall?
              </p>
              <p className="text-muted text-xs">
                Copy Poster #1&apos;s size, paper type, GSM, and artwork fit to all{" "}
                {posters.length} posters.
              </p>
            </div>
            <button
              type="button"
              onClick={handleApplySameToAll}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-primary bg-accent text-primary px-4 py-2.5 text-xs font-bold hover:bg-accent-hover min-h-[42px] shrink-0"
            >
              <CopyCheck className="w-4 h-4" />
              Apply Same Settings to All
            </button>
          </div>
        )}

        {/* Responsive Poster Cards Grid: 1 col mobile, 2 col tablet, 3 col desktop */}
        {posters.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {posters.map((card, idx) => {
              const unitPrice = getUnitPrice(card);
              const lineTotal = unitPrice * card.quantity;
              const dpi = estimateEffectiveDpi(
                card.croppedAreaPixels.width,
                card.croppedAreaPixels.height,
                card.sizeId
              );
              const isLowRes = dpi < (cp.minAcceptedPrintDpi || 150);
              const isReviewRes =
                !isLowRes && dpi < (cp.recommendedPrintDpi || 300);

              return (
                <article
                  key={card.id}
                  className="rounded-2xl border border-secondary bg-surface p-4 flex flex-col justify-between gap-4 shadow-subtle min-w-0"
                >
                  <div className="space-y-3 min-w-0">
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-primary text-surface px-2 py-0.5 text-[11px] font-bold">
                        Poster #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCroppingId(card.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-secondary px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-surface-subtle"
                        >
                          <Crop className="w-3.5 h-3.5" /> Crop
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReplacingId(card.id);
                            replaceInputRef.current?.click();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-secondary px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-surface-subtle"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Replace
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPosters((prev) =>
                              prev.filter((p) => p.id !== card.id)
                            )
                          }
                          aria-label={`Remove ${card.fileName}`}
                          className="inline-flex items-center justify-center h-7 w-7 rounded-lg border border-secondary text-muted hover:text-primary hover:border-primary"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Preview Frame (never stretched) */}
                    <div className="rounded-xl border border-secondary bg-surface-subtle p-3 flex items-center justify-center h-52">
                      <div
                        className={`overflow-hidden rounded-lg bg-surface flex items-center justify-center max-h-full max-w-full ${
                          card.fitMode === "fit-with-border"
                            ? "p-2 border-2 border-primary shadow-sm"
                            : "border border-primary"
                        } ${
                          card.orientation === "landscape"
                            ? "aspect-[3/2] w-64"
                            : "aspect-[2/3] h-44"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={card.croppedPreviewUrl}
                          alt={card.fileName}
                          className="h-full w-full object-contain"
                        />
                      </div>
                    </div>

                    {/* Upload Progress / Status + Resolution */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-primary truncate">
                          {card.fileName}
                        </span>
                        <span className="font-mono text-[11px] text-muted shrink-0">
                          {card.naturalWidth}×{card.naturalHeight} px · ~{dpi} DPI
                        </span>
                      </div>

                      {card.uploadStatus === "uploading" && (
                        <div className="space-y-1">
                          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                            <div
                              className="h-full bg-accent transition-all duration-200"
                              style={{ width: `${card.uploadProgress}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-muted">
                            Uploading securely… {card.uploadProgress}%
                          </p>
                        </div>
                      )}

                      {card.uploadStatus === "uploaded" && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {card.uploadProvider === "cloudinary"
                            ? "Private Cloudinary asset saved"
                            : "Ready for checkout (Local preview)"}
                        </p>
                      )}

                      {card.uploadStatus === "error" && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary bg-accent/20 px-2.5 py-1.5 text-[11px]">
                          <span className="truncate font-medium">
                            {card.uploadError || "Upload failed"}
                          </span>
                          <button
                            type="button"
                            onClick={() => void startUploadForCard(card.id, card.file)}
                            className="font-bold underline shrink-0"
                          >
                            Retry
                          </button>
                        </div>
                      )}

                      {(isLowRes || isReviewRes) && (
                        <p className="inline-flex items-center gap-1 text-[11px] text-primary bg-accent/25 rounded-md px-2 py-0.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {isLowRes
                            ? `Low resolution (~${dpi} DPI) for ${card.sizeId} — choose a smaller size or higher-res image.`
                            : `Moderate resolution (~${dpi} DPI) — acceptable, 300 DPI is ideal.`}
                        </p>
                      )}
                    </div>

                    {/* Independent Per-Card Controls */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
                      <label className="space-y-1 min-w-0">
                        <span className="block font-semibold text-[11px] text-muted">
                          Paper Size
                        </span>
                        <select
                          value={card.sizeId}
                          onChange={(e) =>
                            void handleSizeChange(card, e.target.value)
                          }
                          className="w-full rounded-xl border border-secondary bg-surface px-2.5 py-2 text-xs font-medium text-primary"
                        >
                          {enabledSizes.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label} ({formatINR(s.price)})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1 min-w-0">
                        <span className="block font-semibold text-[11px] text-muted">
                          Paper Type
                        </span>
                        <select
                          value={card.sheetTypeId}
                          onChange={(e) =>
                            updatePoster(card.id, (p) => ({
                              ...p,
                              sheetTypeId: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-secondary bg-surface px-2.5 py-2 text-xs font-medium text-primary"
                        >
                          {enabledSheets.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                              {s.surcharge > 0 ? ` (+${formatINR(s.surcharge)})` : ""}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1 min-w-0">
                        <span className="block font-semibold text-[11px] text-muted">
                          GSM / Thickness
                        </span>
                        <select
                          value={card.gsmId}
                          onChange={(e) =>
                            updatePoster(card.id, (p) => ({
                              ...p,
                              gsmId: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-secondary bg-surface px-2.5 py-2 text-xs font-medium text-primary"
                        >
                          {enabledGsm.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.label}
                              {g.surcharge > 0 ? ` (+${formatINR(g.surcharge)})` : ""}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1 min-w-0">
                        <span className="block font-semibold text-[11px] text-muted">
                          Orientation
                        </span>
                        <select
                          value={card.orientation}
                          onChange={(e) =>
                            void handleOrientationChange(
                              card,
                              e.target.value as PosterOrientation
                            )
                          }
                          className="w-full rounded-xl border border-secondary bg-surface px-2.5 py-2 text-xs font-medium text-primary"
                        >
                          <option value="landscape">Horizontal (3:2)</option>
                          <option value="portrait">Vertical (2:3)</option>
                        </select>
                      </label>
                    </div>

                    {/* Artwork Fit */}
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: "fit-with-border", label: "White Border" },
                          { id: "secondary-crop", label: "Edge-to-Edge" },
                        ] as const
                      ).map((fit) => (
                        <button
                          key={fit.id}
                          type="button"
                          onClick={() =>
                            updatePoster(card.id, (p) => ({
                              ...p,
                              fitMode: fit.id,
                            }))
                          }
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                            card.fitMode === fit.id
                              ? "border-primary bg-accent text-primary"
                              : "border-secondary bg-surface text-muted hover:text-primary"
                          }`}
                        >
                          {fit.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quantity & Individual Price Footer */}
                  <div className="pt-3 border-t border-secondary flex items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-xl border border-secondary bg-surface">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${card.fileName}`}
                        onClick={() =>
                          updatePoster(card.id, (p) => ({
                            ...p,
                            quantity: Math.max(1, p.quantity - 1),
                          }))
                        }
                        className="h-9 w-9 flex items-center justify-center text-primary hover:bg-surface-subtle rounded-l-xl"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs font-bold">
                        {card.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${card.fileName}`}
                        onClick={() =>
                          updatePoster(card.id, (p) => ({
                            ...p,
                            quantity: Math.min(50, p.quantity + 1),
                          }))
                        }
                        className="h-9 w-9 flex items-center justify-center text-primary hover:bg-surface-subtle rounded-r-xl"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-[11px] text-muted">
                        {formatINR(unitPrice)} each
                      </p>
                      <p className="font-display font-bold text-lg text-primary">
                        {formatINR(lineTotal)}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Batch Summary & Add All to Cart */}
        {posters.length > 0 && (
          <div className="rounded-2xl border-2 border-primary bg-surface p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-card">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-muted">
                <span>
                  Total Images:{" "}
                  <strong className="text-primary">{summary.totalImages}</strong>
                </span>
                <span>
                  Total Quantity:{" "}
                  <strong className="text-primary">{summary.totalQuantity}</strong>
                </span>
                <span>
                  Free delivery at{" "}
                  <strong className="text-primary">
                    {formatINR(settings.shipping.freeShippingThreshold ?? 299)}
                  </strong>
                </span>
              </div>
              <p className="font-display font-bold text-2xl sm:text-3xl text-primary">
                Batch Total: {formatINR(summary.totalPrice)}
              </p>
              <p className="text-[11px] text-muted">
                Minimum {settings.shipping.minPosterOrderQty ?? 5} posters &amp;{" "}
                {formatINR(settings.shipping.minOrderValue ?? 199)} order value apply
                at checkout · Use <strong className="text-primary">GENZ10</strong> for
                10% off.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <button
                type="button"
                disabled={summary.hasUploading}
                onClick={() => addAllToCart(false)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-accent text-primary px-6 py-3.5 text-sm font-bold hover:bg-accent-hover disabled:opacity-60 min-h-[48px] shadow-subtle"
              >
                <ShoppingBag className="w-4 h-4" />
                Add All Posters to Cart
              </button>
              <button
                type="button"
                disabled={summary.hasUploading}
                onClick={() => addAllToCart(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-primary bg-primary text-surface px-6 py-3.5 text-sm font-bold hover:bg-primary/90 disabled:opacity-60 min-h-[48px]"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}

        {/* Custom Request Submission Form OR Success Card */}
        {submittedRequest ? (
          <div
            role="status"
            className="rounded-2xl border-2 border-primary bg-accent/15 p-6 sm:p-8 space-y-4 shadow-card"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="inline-block rounded-md bg-primary text-surface px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                  Request Submitted
                </span>
                <h2 className="font-display font-bold text-2xl text-primary">
                  Request ID: {submittedRequest.requestNumber}
                </h2>
                <p className="text-sm text-muted">
                  Your custom poster request ({submittedRequest.items?.length ?? 1}{" "}
                  image{(submittedRequest.items?.length ?? 1) > 1 ? "s" : ""},{" "}
                  {submittedRequest.quantity} total poster
                  {submittedRequest.quantity > 1 ? "s" : ""}) has been saved with
                  status <strong className="text-primary">Pending</strong>. Our print
                  team will review your artwork and message you on WhatsApp (
                  {submittedRequest.whatsappNumber || submittedRequest.customerPhone}).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSubmittedRequest(null);
                  setPosters([]);
                  setRequestNotes("");
                }}
                className="rounded-xl border border-primary bg-surface px-5 py-2.5 text-xs font-bold text-primary hover:bg-surface-subtle"
              >
                Submit Another Custom Request
              </button>
            </div>
          </div>
        ) : (
          posters.length > 0 && (
            <form
              onSubmit={handleSubmitCustomRequest}
              className="rounded-2xl border border-secondary bg-surface p-5 sm:p-6 space-y-4 shadow-subtle"
            >
              <div>
                <span className="inline-block rounded-md bg-accent text-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Option B · Print Review Request
                </span>
                <h2 className="font-display font-bold text-xl text-primary">
                  Or Submit for Admin Print Review
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Send your cropped high-res artwork directly to our print desk for
                  quality review and WhatsApp confirmation before payment.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-primary">
                    Full Name *
                  </span>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Aarav Mehta"
                    className="w-full rounded-xl border border-secondary bg-surface px-3.5 py-2.5 text-sm text-primary"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-primary">
                    WhatsApp Number *
                  </span>
                  <input
                    required
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full rounded-xl border border-secondary bg-surface px-3.5 py-2.5 text-sm text-primary"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-primary">
                    Email (Optional)
                  </span>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-secondary bg-surface px-3.5 py-2.5 text-sm text-primary"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="block font-semibold text-primary">
                  Special Instructions (Optional)
                </span>
                <textarea
                  rows={2}
                  value={requestNotes}
                  onChange={(e) => setRequestNotes(e.target.value)}
                  placeholder="Any color, border, or delivery notes..."
                  className="w-full rounded-xl border border-secondary bg-surface px-3.5 py-2.5 text-sm text-primary"
                />
              </label>

              {submitError && (
                <p role="alert" className="text-xs font-semibold text-primary">
                  {submitError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  Estimated Total:{" "}
                  <strong className="text-primary">
                    {formatINR(summary.totalPrice)}
                  </strong>{" "}
                  (Verified on server)
                </p>
                <button
                  type="submit"
                  disabled={submittingRequest || summary.hasUploading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-accent text-primary px-6 py-3 text-sm font-bold hover:bg-accent-hover disabled:opacity-60 min-h-[44px]"
                >
                  {submittingRequest ? "Submitting Request..." : "Submit Custom Request"}
                </button>
              </div>
            </form>
          )
        )}
      </div>

      {/* Individual Advanced Crop Modal */}
      {croppingCard && (
        <PosterCropModal
          title={croppingCard.fileName}
          imageSrc={croppingCard.localPreviewUrl}
          sizeId={croppingCard.sizeId}
          naturalWidth={croppingCard.naturalWidth}
          naturalHeight={croppingCard.naturalHeight}
          fileSizeBytes={croppingCard.fileSizeBytes}
          minAcceptedPrintDpi={cp.minAcceptedPrintDpi}
          recommendedPrintDpi={cp.recommendedPrintDpi}
          initialOrientation={croppingCard.orientation}
          initialZoom={croppingCard.zoom}
          initialRotation={croppingCard.rotation}
          onChangeImage={(file) => {
            void handleReplaceFile(croppingCard.id, file);
          }}
          onLoadSample={() => {
            void handleLoadSample(croppingCard.id);
          }}
          onCancel={() => setCroppingId(null)}
          onConfirm={({
            orientation,
            zoom,
            rotation,
            croppedAreaPixels,
            croppedPreviewUrl,
          }) => {
            updatePoster(croppingCard.id, (p) => ({
              ...p,
              orientation,
              zoom,
              rotation,
              croppedAreaPixels,
              croppedPreviewUrl,
            }));
            setCroppingId(null);
            showToast("Updated poster crop.");
          }}
        />
      )}
    </div>
  );
}
