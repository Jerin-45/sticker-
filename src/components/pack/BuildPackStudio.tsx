"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Layers,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { getServices, uploadPrivatePrintAsset } from "@/lib/firebase";
import {
  calculateConfiguredCustomPosterPrice,
  calculatePackOfferPrice,
  formatINR,
  MAX_PACK_QTY,
  PACK_OFFERS,
  POSTER_PRINT_DIMENSIONS_MM,
  type Category,
  type CropCoordinates,
  type CustomDesignSpec,
  type PackOffer,
  type PosterOrientation,
  type Product,
} from "@/lib/shared";
import { useCart } from "@/components/CartProvider";
import { useStoreSettings } from "@/components/SettingsProvider";
import { useToast } from "@/components/ToastProvider";
import {
  estimateEffectiveDpiForSize,
  getPaperAspectRatio,
  PosterCropModal,
} from "@/components/custom/PosterCropModal";
import { PackSizeModelPreview, type PackSizeId } from "./PackSizeModelPreview";
import { PackWallPreview } from "./PackWallPreview";

type PackSlot =
  | {
      slotIndex: number;
      kind: "empty";
    }
  | {
      slotIndex: number;
      kind: "catalog";
      product: Product;
    }
  | {
      slotIndex: number;
      kind: "custom";
      id: string;
      fileName: string;
      localPreviewUrl: string;
      croppedPreviewUrl: string;
      naturalWidth: number;
      naturalHeight: number;
      fileSizeBytes: number;
      orientation: PosterOrientation;
      zoom: number;
      rotation: number;
      croppedAreaPixels: { x: number; y: number; width: number; height: number };
      cloudinaryPublicId?: string;
      cloudinaryUrl?: string;
      uploadProvider: "cloudinary" | "local_demo";
      uploadStatus: "uploading" | "uploaded" | "error";
    };

const FIXED_SHEET_TYPE = "Matte Art Sheet";
const FIXED_GSM = "300 GSM";

export function BuildPackStudio() {
  const router = useRouter();
  const settings = useStoreSettings();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const cp = settings.customPrinting;
  const maxUploadMb = Math.min(25, cp.maxUploadSizeMb || 10);

  // Admin-configured A5, A4, A3, and 13x19 sizes & prices
  const packSizes = useMemo(() => {
    const ids: PackSizeId[] = ["A5", "A4", "A3", "13x19"];
    return ids.map((id) => {
      const configured = cp.posterSizes.find((s) => s.id === id);
      const base = POSTER_PRINT_DIMENSIONS_MM[id];
      return {
        id,
        label: configured?.label ?? base.label,
        widthMm: configured?.widthMm ?? base.widthMm,
        heightMm: configured?.heightMm ?? base.heightMm,
        price: calculateConfiguredCustomPosterPrice(
          id,
          FIXED_SHEET_TYPE,
          FIXED_GSM,
          cp
        ),
        note: configured?.note ?? base.note,
      };
    });
  }, [cp]);

  const [selectedSize, setSelectedSize] = useState<PackSizeId>("A4");
  const [selectedOffer, setSelectedOffer] = useState<PackOffer>(PACK_OFFERS[0]);
  const packQty = selectedOffer.totalCount;
  const [slots, setSlots] = useState<PackSlot[]>(() =>
    Array.from({ length: PACK_OFFERS[0].totalCount }, (_, i) => ({
      slotIndex: i,
      kind: "empty",
    }))
  );

  // Catalogue state
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Slot picker modal state
  const [pickerSlotIndex, setPickerSlotIndex] = useState<number | null>(null);
  const [pickerTab, setPickerTab] = useState<"catalog" | "upload">("catalog");
  const [pickerCategory, setPickerCategory] = useState<string>("all");
  const [pickerSearch, setPickerSearch] = useState<string>("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  // Crop modal state for custom upload into a pack slot
  const [cropDraft, setCropDraft] = useState<{
    slotIndex: number;
    file: File | null;
    imageSrc: string;
    fileName: string;
    naturalWidth: number;
    naturalHeight: number;
    fileSizeBytes: number;
    orientation: PosterOrientation;
    initialZoom?: number;
    initialRotation?: number;
  } | null>(null);

  useEffect(() => {
    const services = getServices();
    setLoadingCatalog(true);
    Promise.all([
      services.products.listProducts({ publishedOnly: true, type: "poster" }),
      services.products.listCategories(),
    ])
      .then(([prods, cats]) => {
        setCatalogProducts(prods.filter((p) => p.inStock));
        setCategories(cats.filter((c) => !c.productType || c.productType === "poster"));
      })
      .catch(() => {
        setCatalogProducts([]);
      })
      .finally(() => setLoadingCatalog(false));
  }, []);

  // Resize slots array when pack offer changes while preserving existing selections
  const handleSelectOffer = (offer: PackOffer) => {
    const nextQty = Math.min(MAX_PACK_QTY, offer.totalCount);
    setSelectedOffer(offer);
    setSlots((prev) => {
      if (nextQty === prev.length) return prev;
      if (nextQty > prev.length) {
        return [
          ...prev,
          ...Array.from({ length: nextQty - prev.length }, (_, idx) => ({
            slotIndex: prev.length + idx,
            kind: "empty" as const,
          })),
        ];
      }
      return prev.slice(0, nextQty).map((s, idx) => ({ ...s, slotIndex: idx }));
    });
  };

  const activeSizeObj =
    packSizes.find((s) => s.id === selectedSize) ?? packSizes[1];
  const unitPrice = activeSizeObj.price;

  const filledCount = useMemo(
    () => slots.filter((s) => s.kind !== "empty").length,
    [slots]
  );
  const totalPackPrice = calculatePackOfferPrice(selectedOffer, unitPrice);
  const isPackComplete = filledCount === packQty;
  const hasUploading = slots.some(
    (s) => s.kind === "custom" && s.uploadStatus === "uploading"
  );

  const firstFilledPreview = useMemo(() => {
    const first = slots.find((s) => s.kind !== "empty");
    if (!first) return undefined;
    if (first.kind === "catalog") return first.product.images[0];
    if (first.kind === "custom") return first.croppedPreviewUrl;
    return undefined;
  }, [slots]);

  const filteredCatalog = useMemo(() => {
    return catalogProducts.filter((p) => {
      if (pickerCategory !== "all" && p.category !== pickerCategory) return false;
      if (pickerSearch.trim()) {
        const q = pickerSearch.trim().toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [catalogProducts, pickerCategory, pickerSearch]);

  const findNextEmptySlot = (list: PackSlot[], fromIdx: number): number | null => {
    for (let i = fromIdx + 1; i < list.length; i++) {
      if (list[i].kind === "empty") return i;
    }
    for (let i = 0; i < fromIdx; i++) {
      if (list[i].kind === "empty") return i;
    }
    return null;
  };

  const selectedCountByProductId = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of slots) {
      if (s.kind === "catalog") {
        map.set(s.product.id, (map.get(s.product.id) ?? 0) + 1);
      }
    }
    return map;
  }, [slots]);

  const handleSelectCatalogProduct = (product: Product) => {
    if (pickerSlotIndex === null) return;
    const currentIdx = pickerSlotIndex;
    const nextSlots = slots.map((s, idx) =>
      idx === currentIdx ? { slotIndex: idx, kind: "catalog" as const, product } : s
    );
    setSlots(nextSlots);
    const nextEmpty = findNextEmptySlot(nextSlots, currentIdx);
    if (nextEmpty !== null) {
      setPickerSlotIndex(nextEmpty);
    }
    showToast(`Added "${product.title}" to Slot #${currentIdx + 1}`);
  };

  const handleRemoveSlot = (slotIndex: number) => {
    setSlots((prev) =>
      prev.map((s, idx) =>
        idx === slotIndex ? { slotIndex: idx, kind: "empty" } : s
      )
    );
  };

  const handleMoveSlot = (fromIndex: number, direction: -1 | 1) => {
    const toIndex = fromIndex + direction;
    if (toIndex < 0 || toIndex >= slots.length) return;
    setSlots((prev) => {
      const next = [...prev];
      const temp = next[fromIndex];
      next[fromIndex] = { ...next[toIndex], slotIndex: fromIndex };
      next[toIndex] = { ...temp, slotIndex: toIndex };
      return next;
    });
  };

  const handleFillRemaining = () => {
    const pool = filteredCatalog.length > 0 ? filteredCatalog : catalogProducts;
    if (pool.length === 0) {
      showToast("No published posters available in catalogue yet.", "info");
      return;
    }
    let poolIdx = 0;
    let filled = 0;
    setSlots((prev) =>
      prev.map((slot, idx) => {
        if (slot.kind !== "empty") return slot;
        const product = pool[poolIdx % pool.length];
        poolIdx += 1;
        filled += 1;
        return { slotIndex: idx, kind: "catalog", product };
      })
    );
    if (filled > 0) {
      showToast(`Filled ${filled} empty slot(s) from the catalogue.`);
    } else {
      showToast("All slots are already filled.", "info");
    }
  };

  const handleClearPack = () => {
    setSlots(
      Array.from({ length: packQty }, (_, i) => ({ slotIndex: i, kind: "empty" }))
    );
  };

  const startUploadFile = async (file: File, targetSlotIndex: number) => {
    setUploadError(null);
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setUploadError("Only JPG, PNG, and WebP images are supported.");
      return;
    }
    if (file.size > maxUploadMb * 1024 * 1024) {
      setUploadError(`Image must be ${maxUploadMb} MB or smaller.`);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const orientation: PosterOrientation =
        img.naturalWidth > img.naturalHeight ? "landscape" : "portrait";
      setCropDraft({
        slotIndex: targetSlotIndex,
        file,
        imageSrc: objectUrl,
        fileName: file.name,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        fileSizeBytes: file.size,
        orientation,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setUploadError("Could not read this image file. Please try another photo.");
    };
    img.src = objectUrl;
  };

  const handleCropConfirm = async (result: {
    orientation: PosterOrientation;
    crop: { x: number; y: number };
    zoom: number;
    rotation: number;
    croppedAreaPixels: { x: number; y: number; width: number; height: number };
    croppedPreviewUrl: string;
  }) => {
    if (!cropDraft) return;
    const slotIdx = cropDraft.slotIndex;
    const cardId = `pack_custom_${Date.now()}_${slotIdx}`;

    const nextSlots = slots.map((s, idx) =>
      idx === slotIdx
        ? {
            slotIndex: idx,
            kind: "custom" as const,
            id: cardId,
            fileName: cropDraft.fileName,
            localPreviewUrl: cropDraft.imageSrc,
            croppedPreviewUrl: result.croppedPreviewUrl,
            naturalWidth: cropDraft.naturalWidth,
            naturalHeight: cropDraft.naturalHeight,
            fileSizeBytes: cropDraft.fileSizeBytes,
            orientation: result.orientation,
            zoom: result.zoom,
            rotation: result.rotation,
            croppedAreaPixels: result.croppedAreaPixels,
            uploadProvider: "local_demo" as const,
            uploadStatus: (cropDraft.file ? "uploading" : "uploaded") as
              | "uploading"
              | "uploaded",
          }
        : s
    );
    setSlots(nextSlots);
    if (pickerSlotIndex !== null) {
      const nextEmpty = findNextEmptySlot(nextSlots, slotIdx);
      if (nextEmpty !== null) {
        setPickerSlotIndex(nextEmpty);
      }
    }

    const fileToUpload = cropDraft.file;
    setCropDraft(null);

    if (fileToUpload) {
      try {
        const uploaded = await uploadPrivatePrintAsset(fileToUpload);
        setSlots((prev) =>
          prev.map((s, idx) =>
            idx === slotIdx && s.kind === "custom" && s.id === cardId
              ? {
                  ...s,
                  cloudinaryPublicId: uploaded.publicId || undefined,
                  cloudinaryUrl: uploaded.url || undefined,
                  uploadProvider: uploaded.provider,
                  uploadStatus: "uploaded",
                }
              : s
          )
        );
      } catch {
        setSlots((prev) =>
          prev.map((s, idx) =>
            idx === slotIdx && s.kind === "custom" && s.id === cardId
              ? { ...s, uploadStatus: "error" }
              : s
          )
        );
      }
    }
  };

  const handleAddPackToCart = () => {
    if (!isPackComplete) {
      showToast(
        `Please fill all ${packQty} slots (${packQty - filledCount} remaining) for the ${selectedOffer.title} offer.`,
        "error"
      );
      return;
    }
    if (hasUploading) {
      showToast("Please wait for your custom photo upload to finish.", "info");
      return;
    }

    const batchTag = Date.now();
    const packId = `pack_${batchTag}`;

    slots.forEach((slot, idx) => {
      if (slot.kind === "empty") return;
      const slotTag = `${selectedOffer.title} (${selectedOffer.subtitle})`;

      if (slot.kind === "catalog") {
        addItem(
          {
            key: `pack_${selectedSize}_${slot.product.id}_${batchTag}_${idx}`,
            productId: slot.product.id,
            variantId: `pack_${selectedSize}`,
            slug: slot.product.slug,
            title: `${slot.product.title} (Pack #${idx + 1})`,
            type: "poster",
            variantLabel: `${activeSizeObj.label} · ${FIXED_SHEET_TYPE} · ${FIXED_GSM} · ${slotTag}`,
            selectedSize: selectedSize,
            selectedFinish: `${FIXED_SHEET_TYPE} (${FIXED_GSM})`,
            unitPrice,
            quantity: 1,
            image: slot.product.images[0],
            packId,
            packOfferId: selectedOffer.id,
          },
          false
        );
        return;
      }

      const cropAspect = getPaperAspectRatio(selectedSize, slot.orientation);
      const dpi = estimateEffectiveDpiForSize(
        slot.croppedAreaPixels.width,
        slot.croppedAreaPixels.height,
        selectedSize
      );
      const cropCoordinates: CropCoordinates = {
        x: Math.round(slot.croppedAreaPixels.x),
        y: Math.round(slot.croppedAreaPixels.y),
        width: Math.round(slot.croppedAreaPixels.width),
        height: Math.round(slot.croppedAreaPixels.height),
        zoom: slot.zoom,
        rotation: slot.rotation,
        aspectRatio: cropAspect,
      };
      const customDesign: CustomDesignSpec = {
        kind: "poster",
        isPackItem: true,
        imageUrl: slot.croppedPreviewUrl,
        originalImageUrl: slot.cloudinaryUrl || slot.localPreviewUrl,
        cloudinaryPublicId: slot.cloudinaryPublicId,
        cloudinaryAssetUrl: slot.cloudinaryUrl,
        uploadProvider: slot.uploadProvider,
        fileName: slot.fileName,
        originalWidthPx: slot.naturalWidth,
        originalHeightPx: slot.naturalHeight,
        effectiveDpi: dpi,
        qualityTier:
          dpi >= (cp.recommendedPrintDpi || 300)
            ? "excellent"
            : dpi >= (cp.minAcceptedPrintDpi || 150)
              ? "review_flagged"
              : "below_minimum",
        orientation: slot.orientation,
        cropCoordinates,
        size: selectedSize,
        finish: FIXED_SHEET_TYPE,
        sheetType: FIXED_SHEET_TYPE,
        gsm: FIXED_GSM,
        border: "full-bleed",
      };

      addItem(
        {
          key: `pack_custom_${slot.id}_${batchTag}`,
          productId: "custom_poster",
          variantId: `${selectedSize}_pack_${slot.orientation}_${slot.id.slice(-5)}`,
          slug: "build-pack",
          title: `Pack Custom Poster — ${slot.fileName.replace(/\.[^.]+$/, "").slice(0, 24)} (${activeSizeObj.label})`,
          type: "poster",
          variantLabel: `${activeSizeObj.label} · ${FIXED_SHEET_TYPE} · ${FIXED_GSM} · ${
            slot.orientation === "landscape" ? "Horizontal" : "Vertical"
          } · ${slotTag}`,
          selectedSize,
          selectedFinish: `${FIXED_SHEET_TYPE} (${FIXED_GSM})`,
          unitPrice,
          quantity: 1,
          image: slot.croppedPreviewUrl,
          customDesign,
          packId,
          packOfferId: selectedOffer.id,
        },
        false
      );
    });

    showToast(
      `Added ${packQty}-poster pack (${activeSizeObj.label}, ${formatINR(totalPackPrice)}) to your bag!`
    );
    router.push("/cart");
  };

  return (
    <div className="w-full bg-background text-primary pb-28 sm:pb-32">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-secondary pb-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-accent text-primary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5" />
              Build Your Poster Pack
            </span>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-primary leading-tight">
              Curate Your Own Wall Pack
            </h1>
            <p className="text-sm sm:text-base text-muted">
              Pick A5, A4, A3, or 13×19 on 300 GSM Matte Art Sheet, choose a pack
              offer, and mix published catalogue prints with your own cropped photos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="rounded-lg border border-secondary bg-surface px-3 py-1.5 font-semibold text-primary">
              Up to {MAX_PACK_QTY} Posters
            </span>
            <span className="rounded-lg border border-secondary bg-surface px-3 py-1.5 text-muted">
              300 GSM Matte Art Sheet
            </span>
          </div>
        </div>

        {/* Top Configurator: Left = Model Size Preview, Right = Size & Quantity Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-6 min-w-0">
            <PackSizeModelPreview
              sizeId={selectedSize}
              previewImageUrl={firstFilledPreview}
            />
          </div>

          <div className="lg:col-span-6 min-w-0 space-y-6 rounded-2xl border border-secondary bg-surface p-5 sm:p-6 shadow-subtle">
            {/* 1. Poster Size */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base sm:text-lg text-primary">
                  1. Choose Poster Size
                </h2>
                <span className="text-xs font-medium text-muted">
                  300 GSM Matte Art Sheet
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {packSizes.map((sz) => {
                  const active = sz.id === selectedSize;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setSelectedSize(sz.id)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? "border-primary bg-accent text-primary shadow-subtle"
                          : "border-secondary bg-background text-primary hover:border-primary"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-extrabold text-base sm:text-lg">
                          {sz.label}
                        </span>
                        {active && <Check className="w-4 h-4 shrink-0" />}
                      </div>
                      <p className="mt-1 font-mono text-[10px] sm:text-[11px] opacity-80">
                        {sz.widthMm}×{sz.heightMm} mm
                      </p>
                      <p className="mt-1.5 font-display font-bold text-sm">
                        {formatINR(sz.price)}/pc
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Pack Offer Cards */}
            <div className="space-y-3 border-t border-secondary pt-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-base sm:text-lg text-primary">
                  2. Choose Pack Offer
                </h2>
                <span className="font-mono text-xs text-muted">
                  Pay {selectedOffer.paidCount} · Get {selectedOffer.totalCount}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {PACK_OFFERS.map((offer) => {
                  const active = selectedOffer.id === offer.id;
                  const offerTotal = calculatePackOfferPrice(offer, unitPrice);
                  return (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => handleSelectOffer(offer)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? "border-primary bg-primary text-background shadow-subtle"
                          : "border-secondary bg-background text-primary hover:border-primary"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-extrabold text-sm sm:text-base">
                          {offer.title}
                        </span>
                        {offer.badge && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              active
                                ? "bg-accent text-primary"
                                : "bg-secondary text-primary"
                            }`}
                          >
                            {offer.badge}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-1 text-[11px] ${
                          active ? "text-background/80" : "text-muted"
                        }`}
                      >
                        {offer.subtitle}
                      </p>
                      <p className="mt-1.5 font-display font-bold text-sm">
                        {formatINR(offerTotal)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Pack Actions */}
            <div className="flex flex-wrap items-center gap-2.5 border-t border-secondary pt-5">
              <button
                type="button"
                onClick={handleFillRemaining}
                className="flex-1 min-w-[160px] min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-accent text-primary px-4 py-2.5 text-xs sm:text-sm font-bold hover:bg-accent-hover transition-colors"
              >
                <Wand2 className="w-4 h-4 shrink-0" />
                Fill Remaining ({Math.max(0, packQty - filledCount)})
              </button>
              <button
                type="button"
                onClick={handleClearPack}
                disabled={filledCount === 0}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-secondary bg-background px-4 py-2.5 text-xs font-semibold text-primary hover:border-primary disabled:opacity-40"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* 3. Interactive Wall Arrangement Preview */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-primary">
                3. Wall Preview &amp; Arrangement ({filledCount} / {packQty})
              </h2>
              <p className="text-xs sm:text-sm text-muted">
                Scaled to real {activeSizeObj.label} ({activeSizeObj.widthMm}×{activeSizeObj.heightMm} mm) paper proportions. Tap any slot to pick or replace a poster.
              </p>
            </div>
          </div>

          <PackWallPreview
            slots={slots}
            packQty={packQty}
            sizeLabel={activeSizeObj.label}
            widthMm={activeSizeObj.widthMm}
            heightMm={activeSizeObj.heightMm}
            onSlotTap={(idx) => {
              setPickerTab(slots[idx]?.kind === "custom" ? "upload" : "catalog");
              setUploadError(null);
              setPickerSlotIndex(idx);
            }}
          />

          <div className="rounded-2xl border border-secondary bg-[#F7F4EB] p-4 sm:p-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
              {slots.map((slot, idx) => {
                if (slot.kind === "empty") {
                  return (
                    <button
                      key={`empty-${idx}`}
                      type="button"
                      onClick={() => {
                        setPickerTab("catalog");
                        setUploadError(null);
                        setPickerSlotIndex(idx);
                      }}
                      className="group aspect-[3/4] rounded-xl border-2 border-dashed border-primary/35 bg-surface/80 hover:border-primary hover:bg-surface flex flex-col items-center justify-center gap-2 p-3 text-center transition-all"
                    >
                      <span className="h-10 w-10 rounded-full bg-accent text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                        <Plus className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-bold text-primary">
                        Slot #{idx + 1}
                      </span>
                      <span className="text-[11px] text-muted leading-tight">
                        Pick poster or upload photo
                      </span>
                    </button>
                  );
                }

                const thumb =
                  slot.kind === "catalog"
                    ? slot.product.images[0]
                    : slot.croppedPreviewUrl;
                const title =
                  slot.kind === "catalog" ? slot.product.title : slot.fileName;

                return (
                  <div
                    key={
                      slot.kind === "catalog"
                        ? `cat-${idx}-${slot.product.id}`
                        : `cust-${idx}-${slot.id}`
                    }
                    className="rounded-xl border border-primary bg-surface p-2 flex flex-col justify-between gap-2 shadow-subtle min-w-0"
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#FAF9F6] border border-secondary">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumb}
                        alt={title}
                        className="h-full w-full object-contain p-1"
                      />
                      <span className="absolute top-1.5 left-1.5 rounded bg-primary/90 text-surface px-1.5 py-0.5 font-mono text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                      {slot.kind === "custom" && (
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-accent text-primary px-1.5 py-0.5 text-[10px] font-bold">
                          {slot.uploadStatus === "uploading"
                            ? "Uploading…"
                            : "Custom"}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <p className="text-xs font-bold text-primary truncate">
                        {title}
                      </p>

                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveSlot(idx, -1)}
                            disabled={idx === 0}
                            aria-label={`Move slot ${idx + 1} left`}
                            className="h-7 w-7 rounded-lg border border-secondary flex items-center justify-center hover:border-primary disabled:opacity-35"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSlot(idx, 1)}
                            disabled={idx === slots.length - 1}
                            aria-label={`Move slot ${idx + 1} right`}
                            className="h-7 w-7 rounded-lg border border-secondary flex items-center justify-center hover:border-primary disabled:opacity-35"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setPickerTab(
                                slot.kind === "custom" ? "upload" : "catalog"
                              );
                              setUploadError(null);
                              setPickerSlotIndex(idx);
                            }}
                            className="h-7 rounded-lg border border-secondary px-2 text-[10px] font-semibold hover:border-primary"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(idx)}
                            aria-label={`Remove slot ${idx + 1}`}
                            className="h-7 w-7 rounded-lg border border-secondary flex items-center justify-center text-muted hover:text-primary hover:border-primary"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Bottom Summary & Add to Cart Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-secondary bg-surface/95 backdrop-blur-md shadow-elevated">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-x-3 gap-y-1 min-w-0">
            <span className="font-display font-bold text-xs sm:text-sm text-primary whitespace-nowrap">
              {filledCount} of {packQty} chosen
            </span>

            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span className="font-display font-extrabold text-base sm:text-lg text-primary">
                {formatINR(totalPackPrice)}
              </span>
              <span className="text-xs text-muted line-through">
                {formatINR(packQty * unitPrice)}
              </span>
              <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] sm:text-xs font-bold text-primary whitespace-nowrap">
                Save {formatINR(Math.max(0, packQty * unitPrice - totalPackPrice))}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddPackToCart}
            disabled={!isPackComplete || hasUploading}
            className="w-full sm:w-auto min-h-[42px] sm:min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-accent text-primary px-5 py-2 text-xs sm:text-sm font-bold hover:bg-accent-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            {hasUploading
              ? "Uploading Artwork…"
              : isPackComplete
                ? `Add to Cart · ${formatINR(totalPackPrice)}`
                : `Add to Cart (${packQty - filledCount} left)`}
          </button>
        </div>
      </div>

      {/* Slot Picker Bottom Sheet (Mobile) / Modal (Desktop) */}
      {pickerSlotIndex !== null && (
        <div
          className="fixed inset-0 z-[80] bg-primary/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Select poster for Slot ${pickerSlotIndex + 1}`}
        >
          <div className="w-full max-w-3xl h-[88vh] sm:h-auto sm:max-h-[88vh] rounded-t-2xl sm:rounded-2xl bg-surface border border-secondary flex flex-col overflow-hidden shadow-elevated">
            <div className="sm:hidden mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-secondary shrink-0" />
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-secondary shrink-0">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-base sm:text-lg text-primary truncate">
                  Filling Slot #{pickerSlotIndex + 1}
                </h3>
                <p className="text-xs text-muted">
                  {activeSizeObj.label} ({activeSizeObj.widthMm}×
                  {activeSizeObj.heightMm} mm) · 300 GSM Matte Art Sheet
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlotIndex(null)}
                aria-label="Close slot picker"
                className="h-9 w-9 rounded-full border border-secondary flex items-center justify-center hover:border-primary shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* "x of y chosen" Progress Bar */}
            <div className="px-4 sm:px-5 py-2.5 bg-background border-b border-secondary shrink-0 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-bold text-primary">
                  {filledCount} of {packQty} chosen
                </span>
                <span className="text-muted">
                  {filledCount === packQty
                    ? "All slots filled — tap Done"
                    : `${packQty - filledCount} left`}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full bg-accent transition-all duration-200"
                  style={{
                    width: `${Math.min(100, Math.round((filledCount / Math.max(1, packQty)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-secondary bg-background px-4 sm:px-5 pt-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPickerTab("catalog")}
                className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition-colors ${
                  pickerTab === "catalog"
                    ? "border-primary bg-surface text-primary"
                    : "border-transparent text-muted hover:text-primary"
                }`}
              >
                Catalogue Posters
              </button>
              <button
                type="button"
                onClick={() => setPickerTab("upload")}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition-colors ${
                  pickerTab === "upload"
                    ? "border-primary bg-surface text-primary"
                    : "border-transparent text-muted hover:text-primary"
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Your Photo
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {pickerTab === "catalog" ? (
                <div className="space-y-3.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      placeholder="Search posters by title or tag…"
                      className="w-full rounded-xl border border-secondary bg-background pl-9 pr-3 py-2 text-xs sm:text-sm text-primary focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => setPickerCategory("all")}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                        pickerCategory === "all"
                          ? "bg-primary text-background border-primary"
                          : "bg-background text-primary border-secondary hover:border-primary"
                      }`}
                    >
                      All
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setPickerCategory(cat.slug)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                          pickerCategory === cat.slug
                            ? "bg-primary text-background border-primary"
                            : "bg-background text-primary border-secondary hover:border-primary"
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  {loadingCatalog ? (
                    <p className="py-10 text-center text-sm text-muted">
                      Loading published posters…
                    </p>
                  ) : filteredCatalog.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted">
                      No matching published posters found. Try another filter or upload your own photo.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {filteredCatalog.map((prod) => {
                        const chosenCount = selectedCountByProductId.get(prod.id) ?? 0;
                        const isSelected = chosenCount > 0;
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => handleSelectCatalogProduct(prod)}
                            className={`group relative rounded-xl border p-2 text-left transition-all ${
                              isSelected
                                ? "border-primary ring-1 ring-primary bg-accent/10"
                                : "border-secondary bg-background hover:border-primary"
                            }`}
                          >
                            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-surface border border-secondary">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={prod.images[0]}
                                alt={prod.title}
                                className="h-full w-full object-contain p-1 group-hover:scale-105 transition-transform"
                              />
                              {isSelected && (
                                <span
                                  aria-label={`Selected${chosenCount > 1 ? ` ${chosenCount} times` : ""}`}
                                  className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-accent border border-primary px-1.5 py-0.5 text-[10px] font-bold text-primary shadow-sm"
                                >
                                  <Check className="w-3 h-3" />
                                  {chosenCount > 1 ? `×${chosenCount}` : null}
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-xs font-bold text-primary line-clamp-1">
                              {prod.title}
                            </p>
                            <p className="text-[11px] text-muted">
                              {formatINR(unitPrice)} ({activeSizeObj.label})
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file && pickerSlotIndex !== null) {
                        void startUploadFile(file, pickerSlotIndex);
                      }
                    }}
                    className="rounded-2xl border-2 border-dashed border-primary/40 bg-background p-8 text-center space-y-3"
                  >
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-accent text-primary flex items-center justify-center">
                      <ImagePlus className="w-6 h-6" />
                    </div>
                    <p className="font-display font-bold text-base text-primary">
                      Upload Your Own Artwork
                    </p>
                    <p className="text-xs text-muted max-w-sm mx-auto">
                      Supports JPG, PNG, and WebP up to {maxUploadMb} MB. Next, crop,
                      zoom, rotate, and pick portrait or landscape orientation.
                    </p>
                    <input
                      ref={uploadInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && pickerSlotIndex !== null) {
                          void startUploadFile(file, pickerSlotIndex);
                        }
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl bg-accent text-primary px-5 py-2.5 text-xs font-bold hover:bg-accent-hover"
                    >
                      <Sparkles className="w-4 h-4" />
                      Choose Photo
                    </button>
                  </div>

                  {uploadError && (
                    <p className="text-xs font-semibold text-red-600 text-center">
                      {uploadError}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Sheet Footer: "x of y chosen" + Done */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-secondary bg-surface shrink-0">
              <span className="text-xs sm:text-sm font-display font-bold text-primary">
                {filledCount} of {packQty} chosen
              </span>
              <button
                type="button"
                onClick={() => setPickerSlotIndex(null)}
                className="min-h-[40px] rounded-xl bg-accent text-primary px-6 py-2 text-xs sm:text-sm font-bold hover:bg-accent-hover transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Crop Modal (crop, zoom, rotation, orientation) */}
      {cropDraft && (
        <PosterCropModal
          title={cropDraft.fileName}
          imageSrc={cropDraft.imageSrc}
          naturalWidth={cropDraft.naturalWidth}
          naturalHeight={cropDraft.naturalHeight}
          fileSizeBytes={cropDraft.fileSizeBytes}
          sizeId={selectedSize}
          initialOrientation={cropDraft.orientation}
          initialZoom={cropDraft.initialZoom}
          initialRotation={cropDraft.initialRotation}
          onChangeImage={(file) => void startUploadFile(file, cropDraft.slotIndex)}
          onLoadSample={() => {
            setCropDraft((prev) =>
              prev
                ? {
                    ...prev,
                    file: null,
                    imageSrc: "/images/poster-ronin.svg",
                    fileName: "sample-ronin.svg",
                    naturalWidth: 1200,
                    naturalHeight: 1600,
                    fileSizeBytes: 0,
                  }
                : null
            );
          }}
          onConfirm={(res) => void handleCropConfirm(res)}
          onCancel={() => setCropDraft(null)}
        />
      )}
    </div>
  );
}
