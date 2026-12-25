export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  accessMode?: "public" | "authenticated";
  provider: "cloudinary" | "local_demo";
}

const ALLOWED_ARTWORK_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export function isCloudinaryConfigured(): boolean {
  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "";
  return Boolean(
    cloudName &&
      preset &&
      !cloudName.startsWith("your_") &&
      !preset.startsWith("your_")
  );
}

/**
 * Builds an optimized Cloudinary delivery URL when a Cloudinary URL is provided;
 * returns non-Cloudinary URLs untouched (safe for demo mode).
 */
export function optimizeCloudinaryUrl(
  src: string,
  options?: { width?: number; height?: number; quality?: string; format?: string }
): string {
  if (!src || !src.includes("res.cloudinary.com")) return src;
  const parts: string[] = [];
  if (options?.width) parts.push(`w_${options.width}`);
  if (options?.height) parts.push(`h_${options.height}`);
  parts.push(`q_${options?.quality ?? "auto"}`);
  parts.push(`f_${options?.format ?? "auto"}`);
  const transform = parts.join(",");
  return src.replace("/upload/", `/upload/${transform}/`);
}

async function readAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read selected image file"));
    reader.readAsDataURL(file);
  });
}

async function uploadWithSignature(
  file: File,
  scope: "admin" | "custom_artwork",
  folder: string,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult | null> {
  const signRes = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scope, folder }),
  });

  if (signRes.status === 503) {
    return null;
  }
  if (!signRes.ok) {
    const err = (await signRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Failed to sign upload (${signRes.status})`);
  }

  const {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder: signedFolder,
    upload_preset: uploadPreset,
    type,
  } = (await signRes.json()) as {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    signature: string;
    folder: string;
    upload_preset?: string;
    type?: "upload" | "authenticated";
  };

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);
  formData.append("folder", signedFolder);
  if (uploadPreset) {
    formData.append("upload_preset", uploadPreset);
  }
  if (type) {
    formData.append("type", type);
  }

  const json = await new Promise<{
    secure_url: string;
    public_id: string;
    width?: number;
    height?: number;
  }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          onProgress?.(100);
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error("Invalid Cloudinary upload response"));
        }
      } else {
        let details = "";
        try {
          const errBody = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          if (errBody.error?.message) details = `: ${errBody.error.message}`;
        } catch {}
        reject(new Error(`Cloudinary upload failed (${xhr.status})${details}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during Cloudinary upload"));
    xhr.send(formData);
  });

  return {
    url: json.secure_url,
    publicId: json.public_id,
    width: json.width,
    height: json.height,
    accessMode: type === "authenticated" ? "authenticated" : "public",
    provider: "cloudinary",
  };
}

/**
 * Uploads an admin media asset (poster, sticker, logo, gallery image) using
 * signed Cloudinary uploads when configured, with local preview fallback in demo mode.
 */
export async function uploadMediaAsset(
  file: File,
  folder = "genz-posters/admin"
): Promise<CloudinaryUploadResult> {
  const signedResult = await uploadWithSignature(file, "admin", folder);
  if (signedResult) return signedResult;

  if (isCloudinaryConfigured()) {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);
    formData.append("folder", folder);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      throw new Error(`Cloudinary upload failed (${res.status})`);
    }
    const json = (await res.json()) as {
      secure_url: string;
      public_id: string;
      width?: number;
      height?: number;
    };
    return {
      url: json.secure_url,
      publicId: json.public_id,
      width: json.width,
      height: json.height,
      accessMode: "public",
      provider: "cloudinary",
    };
  }

  const dataUrl = await readAsDataUrl(file);
  return {
    url: dataUrl,
    publicId: `demo_${Date.now()}_${file.name.replace(/\s+/g, "_")}`,
    provider: "local_demo",
  };
}

/**
 * Private upload helper for custom customer print originals (up to 10 MB).
 * Uses signed Cloudinary uploads with `type: "authenticated"` so original customer
 * photos remain private; falls back to local data URL in Demo Mode.
 */
export async function uploadPrivatePrintAsset(
  file: File,
  folder = "genz-posters/custom-artwork",
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  if (!ALLOWED_ARTWORK_TYPES.has(file.type)) {
    throw new Error("Unsupported file format. Please upload JPG, PNG, or WebP.");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error("File exceeds the 25 MB maximum upload limit.");
  }

  const signedResult = await uploadWithSignature(file, "custom_artwork", folder, onProgress);
  if (signedResult) return signedResult;

  onProgress?.(50);
  const dataUrl = await readAsDataUrl(file);
  onProgress?.(100);
  return {
    url: dataUrl,
    publicId: `demo_private_${Date.now()}_${file.name.replace(/\s+/g, "_")}`,
    accessMode: "authenticated",
    provider: "local_demo",
  };
}
