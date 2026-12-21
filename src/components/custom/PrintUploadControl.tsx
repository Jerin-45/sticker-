"use client";

import React, { useRef, useState } from "react";
import { AlertCircle, ImagePlus } from "lucide-react";
import { uploadPrivatePrintAsset } from "@/lib/firebase";
import { DEFAULT_MAX_UPLOAD_MB } from "@/lib/shared";
import { Button } from "@/components/ui";

export const ACCEPTED_PRINT_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PRINT_UPLOAD_MB =
  Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB) || DEFAULT_MAX_UPLOAD_MB;

export interface UploadedPrintAsset {
  url: string;
  fileName: string;
  fileSizeMb: number;
  width: number;
  height: number;
  mimeType: string;
  provider: "cloudinary" | "local_demo";
}

export function detectImagePixels(
  src: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 1200,
        height: img.naturalHeight || 1200,
      });
    img.onerror = () => reject(new Error("Could not read image dimensions"));
    img.src = src;
  });
}

export function PrintUploadControl({
  hasImage,
  folder,
  onUploaded,
  onLoadSample,
  sampleLabel = "Load Sample",
  helperText,
}: {
  hasImage: boolean;
  folder: string;
  onUploaded: (asset: UploadedPrintAsset) => void;
  onLoadSample?: () => void;
  sampleLabel?: string;
  helperText?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = async (file?: File) => {
    if (!file) return;
    setError(null);

    if (!ACCEPTED_PRINT_MIME_TYPES.includes(file.type)) {
      setError("Unsupported format. Please upload a JPG, PNG, or WebP image.");
      return;
    }

    const sizeMb = file.size / (1024 * 1024);
    if (sizeMb > MAX_PRINT_UPLOAD_MB) {
      setError(
        `File size (${sizeMb.toFixed(1)} MB) exceeds the ${MAX_PRINT_UPLOAD_MB} MB limit.`
      );
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadPrivatePrintAsset(file, folder);
      const pixels = await detectImagePixels(uploaded.url);
      onUploaded({
        url: uploaded.url,
        fileName: file.name,
        fileSizeMb: Number(sizeMb.toFixed(2)),
        width: pixels.width,
        height: pixels.height,
        mimeType: file.type,
        provider: uploaded.provider,
      });
    } catch {
      setError("Failed to read the selected image. Please try another file.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => processFile(e.target.files?.[0])}
      />

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          leftIcon={<ImagePlus className="w-4 h-4" />}
        >
          {hasImage ? "Change Image" : "Select Image"}
        </Button>
        {onLoadSample && (
          <Button variant="ghost" size="sm" onClick={onLoadSample}>
            {sampleLabel}
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-accent bg-accent/10 p-3 text-xs font-medium text-accent flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!hasImage && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            processFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
          }}
          className="w-full max-w-full rounded-2xl border-2 border-dashed border-secondary hover:border-primary bg-background p-5 sm:p-10 text-center cursor-pointer transition-colors space-y-2.5 flex flex-col items-center justify-center"
        >
          <ImagePlus className="w-9 h-9 text-accent mx-auto shrink-0" />
          <p className="font-display font-bold text-base sm:text-lg text-primary break-words max-w-full">
            {uploading ? "Reading image..." : "Drag & drop your design or tap to browse"}
          </p>
          <p className="text-xs text-muted max-w-sm mx-auto break-words">
            {helperText ??
              `Supports JPG, transparent PNG & WebP up to ${MAX_PRINT_UPLOAD_MB} MB. Original resolution is preserved without upscaling.`}
          </p>
        </div>
      )}
    </div>
  );
}
