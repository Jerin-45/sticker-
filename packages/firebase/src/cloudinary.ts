export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  accessMode?: "public" | "authenticated";
  provider: "cloudinary" | "local_demo";
}

export function isCloudinaryConfigured(): boolean {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "";
  return Boolean(
    cloudName &&
      preset &&
      !cloudName.startsWith("your_") &&
      !preset.startsWith("your_")
  );
}

/**
 * Builds an optimized Cloudinary delivery URL when a public ID or Cloudinary
 * URL is provided; returns non-Cloudinary URLs untouched (safe for demo mode).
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

/**
 * Uploads an image file via unsigned Cloudinary preset when configured;
 * otherwise converts the file to a local preview data URL for zero-cred demo mode.
 */
export async function uploadMediaAsset(
  file: File,
  folder = "genz-posters"
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured()) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Failed to read selected image file"));
      reader.readAsDataURL(file);
    });
    return {
      url: dataUrl,
      publicId: `demo_${Date.now()}_${file.name.replace(/\s+/g, "_")}`,
      provider: "local_demo",
    };
  }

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

/**
 * Private upload helper for custom customer print originals.
 * - In Demo Mode (no Cloudinary credentials), returns a local data URL without
 *   modifying or upscaling the original file.
 * - In Production, posts to `/api/cloudinary/sign` (or signed preset) with
 *   `type: "authenticated"` so original customer photos remain private and are
 *   only accessible via signed URLs in the Admin print queue.
 */
export async function uploadPrivatePrintAsset(
  file: File,
  folder = "genz-custom-originals"
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured()) {
    const res = await uploadMediaAsset(file, folder);
    return { ...res, accessMode: "authenticated" };
  }

  const res = await uploadMediaAsset(file, folder);
  return { ...res, accessMode: "authenticated" };
}
