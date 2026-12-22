"use client";

import React, { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  ImagePlus,
  Send,
  ShoppingBag,
  Sparkles,
  Upload,
} from "lucide-react";
import { getServices, isCloudinaryConfigured, uploadMediaAsset } from "@/lib/firebase";
import {
  calculateCustomPosterPrice,
  calculateCustomStickerPackPrice,
  CUSTOM_POSTER_PRICING,
  CUSTOM_STICKER_PRICING,
  formatINR,
  type PosterBorder,
  type StickerShape,
} from "@/lib/shared";
import { useCart } from "@/components/CartProvider";
import { useToast } from "@/components/ToastProvider";
import { Badge, Button, Input, Skeleton, Textarea } from "@/components/ui";

const PRESET_ARTWORKS = [
  { label: "Tokyo Drift", url: "/images/poster-drift.svg" },
  { label: "Red Sun Ronin", url: "/images/poster-ronin.svg" },
  { label: "Apex Zero", url: "/images/poster-apex.svg" },
  { label: "Vinyl Freq", url: "/images/poster-vinyl.svg" },
  { label: "Cinema Noir", url: "/images/poster-cinema.svg" },
  { label: "Bauhaus 04", url: "/images/poster-minimal.svg" },
];

function StudioContent() {
  const params = useSearchParams();
  const initialKind = params.get("type") === "sticker" ? "sticker" : "poster";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [kind, setKind] = useState<"poster" | "sticker">(initialKind);
  const [imageUrl, setImageUrl] = useState<string>("/images/poster-drift.svg");
  const [fileName, setFileName] = useState<string>("tokyo-drift-sample.svg");
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("YOUR SPACE. YOUR VIBE.");
  const [previewBg, setPreviewBg] = useState<"light" | "dark">("light");

  const [posterSize, setPosterSize] = useState<string>("A4");
  const [posterFinish, setPosterFinish] = useState<string>("300gsm-matte");
  const [posterBorder, setPosterBorder] = useState<PosterBorder>("gallery-white");

  const [stickerSize, setStickerSize] = useState<string>("3in");
  const [stickerFinish, setStickerFinish] = useState<string>("matte");
  const [stickerShape, setStickerShape] = useState<StickerShape>("die-cut");
  const [stickerPackQty, setStickerPackQty] = useState<number>(10);

  const [showProofForm, setShowProofForm] = useState(false);
  const [reqName, setReqName] = useState("");
  const [reqEmail, setReqEmail] = useState("");
  const [reqPhone, setReqPhone] = useState("");
  const [reqNotes, setReqNotes] = useState("");
  const [submittedProofNo, setSubmittedProofNo] = useState<string | null>(null);

  const posterPrice = calculateCustomPosterPrice(posterSize, posterFinish);
  const stickerCalc = calculateCustomStickerPackPrice(
    stickerSize,
    stickerFinish,
    stickerPackQty
  );
  const activePrice = kind === "poster" ? posterPrice : stickerCalc.total;

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please upload a PNG, JPG, or WEBP image.", "error");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      showToast("Image must be under 12 MB.", "error");
      return;
    }
    setUploading(true);
    try {
      const result = await uploadMediaAsset(file, `genz-custom-${kind}s`);
      setImageUrl(result.url);
      setFileName(file.name);
      showToast(
        result.provider === "cloudinary"
          ? "Uploaded to Cloudinary!"
          : "Image loaded in local preview (Demo Mode)"
      );
    } catch {
      showToast("Upload failed. Please try another file.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleAddToBag = () => {
    const label =
      kind === "poster"
        ? `${posterSize} · ${
            CUSTOM_POSTER_PRICING.finishes.find((f) => f.id === posterFinish)?.label ??
            posterFinish
          } · ${posterBorder}`
        : `${stickerPackQty}× ${stickerSize} · ${stickerFinish} · ${stickerShape}`;

    addItem({
      key: `custom_${kind}_${Date.now()}`,
      productId: `custom_${kind}`,
      variantId: `${kind}_${Date.now()}`,
      slug: "customize",
      title: kind === "poster" ? "Custom Wall Poster" : `Custom Sticker Pack (${stickerPackQty} pcs)`,
      type: kind,
      variantLabel: label,
      selectedSize: kind === "poster" ? posterSize : stickerSize,
      selectedFinish: kind === "poster" ? posterFinish : stickerFinish,
      unitPrice: activePrice,
      quantity: 1,
      image: imageUrl,
      customDesign: {
        kind,
        imageUrl,
        fileName,
        caption: caption.trim() || undefined,
        size: kind === "poster" ? posterSize : stickerSize,
        finish: kind === "poster" ? posterFinish : stickerFinish,
        border: kind === "poster" ? posterBorder : undefined,
        shape: kind === "sticker" ? stickerShape : undefined,
        quantityPack: kind === "sticker" ? stickerPackQty : 1,
        notes: reqNotes.trim() || undefined,
      },
    });
    showToast(`Added custom ${kind} to bag!`);
  };

  const handleSubmitProofRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !reqEmail.includes("@")) {
      showToast("Enter your name and a valid email.", "error");
      return;
    }
    const created = await getServices().customRequests.createRequest({
      customerName: reqName.trim(),
      customerEmail: reqEmail.trim(),
      customerPhone: reqPhone.trim() || "+91 0000000000",
      kind,
      quantity: kind === "sticker" ? stickerPackQty : 1,
      estimatedPrice: activePrice,
      status: "new",
      spec: {
        kind,
        imageUrl,
        fileName,
        caption: caption.trim() || undefined,
        size: kind === "poster" ? posterSize : stickerSize,
        finish: kind === "poster" ? posterFinish : stickerFinish,
        border: kind === "poster" ? posterBorder : undefined,
        shape: kind === "sticker" ? stickerShape : undefined,
        quantityPack: kind === "sticker" ? stickerPackQty : 1,
        notes: reqNotes.trim() || undefined,
      },
    });
    setSubmittedProofNo(created.requestNumber);
    showToast(`Proof request ${created.requestNumber} sent to studio!`);
  };

  const stickerRadius =
    stickerShape === "circle"
      ? "rounded-full"
      : stickerShape === "retro-pill"
      ? "rounded-[48px]"
      : stickerShape === "rounded-square"
      ? "rounded-2xl"
      : "rounded-3xl";

  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-10 py-6 sm:py-10 lg:py-14 pb-24 sm:pb-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 border-b border-secondary pb-6 sm:pb-8 mb-6 sm:mb-10">
        <div>
          <Badge variant="accent" className="mb-2.5">
            <Sparkles className="w-3 h-3" /> Interactive Custom Studio
          </Badge>
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-primary">
            Build Your Own Drop
          </h1>
          <p className="text-sm text-muted mt-2 max-w-xl">
            Upload your artwork or test with a preset. Preview finishes, borders, and die-cut
            shapes in real time before adding to bag.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/customize/poster"
            className="rounded-xl bg-accent text-primary px-4 py-2.5 text-xs font-semibold hover:bg-accent-hover transition-colors"
          >
            Poster Studio →
          </Link>
          <Link
            href="/customize/sticker"
            className="rounded-xl bg-primary text-surface px-4 py-2.5 text-xs font-semibold hover:bg-primary/90 transition-colors"
          >
            Sticker Studio →
          </Link>
          <div className="inline-flex rounded-xl border border-secondary bg-surface p-1 shadow-subtle">
          <button
            type="button"
            onClick={() => setKind("poster")}
            className={`rounded-lg px-5 py-2.5 text-xs font-semibold transition-colors ${
              kind === "poster"
                ? "bg-primary text-surface"
                : "text-muted hover:text-primary"
            }`}
          >
            Custom Poster
          </button>
          <button
            type="button"
            onClick={() => setKind("sticker")}
            className={`rounded-lg px-5 py-2.5 text-xs font-semibold transition-colors ${
              kind === "sticker"
                ? "bg-primary text-surface"
                : "text-muted hover:text-primary"
            }`}
          >
            Custom Sticker
          </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
        {/* LIVE PREVIEW CANVAS */}
        <div className="lg:col-span-7 min-w-0 w-full max-w-full space-y-4">
          <div
            className={`relative rounded-2xl border border-secondary min-h-[380px] sm:min-h-[560px] flex flex-col items-center justify-center p-5 sm:p-12 pt-14 sm:pt-16 pb-12 overflow-hidden transition-colors ${
              previewBg === "dark" ? "bg-primary" : "bg-[#EFECE6]"
            }`}
          >
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span
                className={`text-xs font-medium ${
                  previewBg === "dark" ? "text-surface/65" : "text-muted"
                }`}
              >
                Live Print Preview ·{" "}
                {isCloudinaryConfigured() ? "Cloudinary Upload" : "Local Demo Upload"}
              </span>
              <div className="inline-flex rounded-lg border border-secondary bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewBg("light")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                    previewBg === "light" ? "bg-primary text-surface" : "text-primary"
                  }`}
                >
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewBg("dark")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                    previewBg === "dark" ? "bg-primary text-surface" : "text-primary"
                  }`}
                >
                  Dark
                </button>
              </div>
            </div>

            {kind === "poster" ? (
              <div
                className={`relative transition-all duration-300 shadow-elevated ${
                  posterFinish === "framed-matte-black"
                    ? "border-[14px] border-primary rounded-lg"
                    : "rounded-xl"
                } ${
                  posterBorder === "gallery-white"
                    ? "bg-white p-4 sm:p-6"
                    : posterBorder === "polaroid"
                    ? "bg-white p-4 pb-14 sm:p-5 sm:pb-16"
                    : "bg-white"
                }`}
              >
                <div className="w-full max-w-[240px] sm:max-w-[310px] aspect-[3/4] overflow-hidden rounded-sm bg-background">
                  <img
                    src={imageUrl}
                    alt="Custom poster preview"
                    className="h-full w-full object-cover"
                  />
                </div>
                {posterBorder === "polaroid" && caption && (
                  <p className="absolute bottom-4 inset-x-4 text-center font-mono text-xs uppercase tracking-[0.16em] text-primary truncate">
                    {caption}
                  </p>
                )}
              </div>
            ) : (
              <div className="relative flex flex-col items-center">
                <div
                  className={`relative p-3 bg-white shadow-elevated transition-all duration-300 ${stickerRadius}`}
                >
                  <div
                    className={`relative overflow-hidden ${stickerRadius} ${
                      stickerShape === "retro-pill"
                        ? "w-full max-w-[260px] sm:max-w-[350px] aspect-[16/9]"
                        : "w-full max-w-[210px] sm:max-w-[280px] aspect-square"
                    }`}
                  >
                    <img
                      src={imageUrl}
                      alt="Custom sticker preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                {caption && (
                  <span className="mt-5 rounded-full px-4 py-1.5 bg-primary text-surface text-xs font-medium tracking-wide">
                    {caption}
                  </span>
                )}
              </div>
            )}

            <p
              className={`absolute bottom-4 text-[11px] truncate max-w-[85%] ${
                previewBg === "dark" ? "text-surface/55" : "text-muted"
              }`}
            >
              File: {fileName}
            </p>
          </div>

          <div className="w-full max-w-full min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <span className="text-xs font-medium text-muted shrink-0 mr-1">
              Test Art:
            </span>
            {PRESET_ARTWORKS.map((art) => (
              <button
                type="button"
                key={art.url}
                onClick={() => {
                  setImageUrl(art.url);
                  setFileName(`${art.label.toLowerCase().replace(/\s+/g, "-")}.svg`);
                }}
                className={`shrink-0 flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition-colors ${
                  imageUrl === art.url
                    ? "border-primary bg-primary text-surface"
                    : "border-secondary bg-surface hover:border-primary/40"
                }`}
              >
                <img src={art.url} alt="" className="h-6 w-5 rounded object-cover" />
                <span className="font-medium">{art.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* CONTROLS PANEL */}
        <div className="lg:col-span-5 min-w-0 w-full max-w-full space-y-5 sm:space-y-6 rounded-2xl border border-secondary bg-surface p-4 sm:p-6 shadow-subtle h-fit">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary mb-2">
              1. Upload Artwork
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileChange(e.dataTransfer.files?.[0]);
              }}
              className="w-full rounded-xl border-2 border-dashed border-secondary hover:border-primary bg-background p-6 flex flex-col items-center justify-center gap-2 text-center transition-colors"
            >
              {uploading ? (
                <Upload className="w-6 h-6 text-accent animate-bounce" />
              ) : (
                <ImagePlus className="w-6 h-6 text-accent" />
              )}
              <span className="text-sm font-semibold text-primary">
                {uploading ? "Uploading artwork..." : "Click to upload or drag & drop"}
              </span>
              <span className="text-xs text-muted">
                PNG, JPG, WEBP · Max 12MB · High-res recommended
              </span>
            </button>
          </div>

          {kind === "poster" ? (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                  2. Choose Size
                </label>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
                  {CUSTOM_POSTER_PRICING.sizes.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => setPosterSize(s.id)}
                      className={`w-full min-w-0 rounded-xl p-3 border text-left transition-colors ${
                        posterSize === s.id
                          ? "border-primary bg-primary text-surface"
                          : "border-secondary bg-background hover:border-primary/40"
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold">{s.id}</span>
                        <span
                          className={`text-xs font-bold ${
                            posterSize === s.id ? "text-accent" : "text-primary"
                          }`}
                        >
                          {formatINR(s.price)}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          posterSize === s.id ? "text-surface/70" : "text-muted"
                        }`}
                      >
                        {s.note}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                  3. Paper &amp; Frame Finish
                </label>
                <div className="space-y-2">
                  {CUSTOM_POSTER_PRICING.finishes.map((f) => (
                    <button
                      type="button"
                      key={f.id}
                      onClick={() => setPosterFinish(f.id)}
                      className={`w-full rounded-xl flex items-center justify-between px-3.5 py-2.5 border text-sm transition-colors ${
                        posterFinish === f.id
                          ? "border-primary bg-primary text-surface"
                          : "border-secondary bg-background hover:border-primary/40"
                      }`}
                    >
                      <span>{f.label}</span>
                      <span className="text-xs font-semibold">
                        {f.surcharge === 0 ? "Included" : `+${formatINR(f.surcharge)}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                  4. Border Style
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {CUSTOM_POSTER_PRICING.borders.map((b) => (
                    <button
                      type="button"
                      key={b.id}
                      onClick={() => setPosterBorder(b.id)}
                      className={`rounded-xl px-2 py-2.5 border text-xs font-semibold transition-colors ${
                        posterBorder === b.id
                          ? "border-accent bg-accent text-primary"
                          : "border-secondary bg-background text-primary hover:border-primary/40"
                      }`}
                    >
                      {b.label.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                  2. Sticker Shape
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {CUSTOM_STICKER_PRICING.shapes.map((sh) => (
                    <button
                      type="button"
                      key={sh.id}
                      onClick={() => setStickerShape(sh.id)}
                      className={`rounded-xl px-3 py-2.5 border text-xs font-semibold transition-colors ${
                        stickerShape === sh.id
                          ? "border-primary bg-primary text-surface"
                          : "border-secondary bg-background hover:border-primary/40"
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                    3. Size
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CUSTOM_STICKER_PRICING.sizes.map((s) => (
                      <button
                        type="button"
                        key={s.id}
                        onClick={() => setStickerSize(s.id)}
                        className={`rounded-lg py-2 border text-xs font-semibold transition-colors ${
                          stickerSize === s.id
                            ? "border-primary bg-primary text-surface"
                            : "border-secondary bg-background hover:border-primary/40"
                        }`}
                      >
                        {s.id}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                    4. Vinyl Finish
                  </label>
                  <div className="space-y-1.5">
                    {CUSTOM_STICKER_PRICING.finishes.map((f) => (
                      <button
                        type="button"
                        key={f.id}
                        onClick={() => setStickerFinish(f.id)}
                        className={`w-full rounded-lg py-1.5 px-2.5 border text-xs font-medium text-left transition-colors ${
                          stickerFinish === f.id
                            ? "border-accent bg-accent text-primary"
                            : "border-secondary bg-background hover:border-primary/40"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                  5. Quantity Pack (Bulk Savings)
                </label>
                <div className="grid grid-cols-2 min-[360px]:grid-cols-4 gap-2">
                  {CUSTOM_STICKER_PRICING.packs.map((p) => (
                    <button
                      type="button"
                      key={p.qty}
                      onClick={() => setStickerPackQty(p.qty)}
                      className={`rounded-xl py-2.5 border text-center transition-colors ${
                        stickerPackQty === p.qty
                          ? "border-primary bg-primary text-surface"
                          : "border-secondary bg-background hover:border-primary/40"
                      }`}
                    >
                      <p className="text-sm font-bold">{p.qty}</p>
                      <p
                        className={`text-[10px] font-medium ${
                          p.discount > 0
                            ? stickerPackQty === p.qty
                              ? "text-accent"
                              : "text-accent"
                            : "text-muted"
                        }`}
                      >
                        {p.discount > 0 ? `-${Math.round(p.discount * 100)}%` : "Base"}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <Input
            label="Optional Caption / Label"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={48}
            placeholder="e.g. YOUR SPACE. YOUR VIBE."
          />

          <div className="pt-4 border-t border-secondary space-y-3">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-medium text-muted">Estimated Total</p>
                {kind === "sticker" && (
                  <p className="text-xs text-[#111111] font-medium">
                    {formatINR(stickerCalc.perSticker)}/sticker
                    {stickerCalc.savingsPercent > 0 && ` · Save ${stickerCalc.savingsPercent}%`}
                  </p>
                )}
              </div>
              <p className="font-display font-bold text-3xl text-primary">
                {formatINR(activePrice)}
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              leftIcon={<ShoppingBag className="w-4 h-4" />}
              onClick={handleAddToBag}
            >
              Add Custom {kind === "poster" ? "Poster" : "Stickers"} to Bag
            </Button>

            <Button
              variant="outline"
              size="md"
              fullWidth
              onClick={() => setShowProofForm((v) => !v)}
            >
              {showProofForm ? "Hide Designer Proof Request" : "Need Designer Proof Review First?"}
            </Button>

            {showProofForm &&
              (submittedProofNo ? (
                <div className="rounded-xl p-4 bg-[#FFD600]/25 border border-[#FFD600] text-xs text-[#111111] space-y-1">
                  <p className="font-bold inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4" /> Request {submittedProofNo} received!
                  </p>
                  <p>Our print studio can now review it directly in the Admin Portal queue.</p>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitProofRequest}
                  className="space-y-3 pt-3 border-t border-secondary"
                >
                  <Input
                    label="Your Name"
                    required
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    placeholder="Full name"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <Input
                      label="Email"
                      required
                      type="email"
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                    <Input
                      label="Phone"
                      value={reqPhone}
                      onChange={(e) => setReqPhone(e.target.value)}
                      placeholder="+91 98765..."
                    />
                  </div>
                  <Textarea
                    label="Print Notes"
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                    placeholder="Crop, color boost, die-cut edge..."
                    rows={2}
                  />
                  <Button
                    type="submit"
                    variant="dark"
                    fullWidth
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                  >
                    Submit to Studio Queue
                  </Button>
                </form>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomizePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14 grid lg:grid-cols-12 gap-10">
          <Skeleton className="lg:col-span-7 h-[560px] rounded-2xl" />
          <Skeleton className="lg:col-span-5 h-[560px] rounded-2xl" />
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}
