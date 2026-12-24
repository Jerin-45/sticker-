export function getCloudinaryServerConfig() {
  const cloudName = (
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    ""
  ).trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  return { cloudName, apiKey, apiSecret };
}

export function isCloudinarySignedConfigured(): boolean {
  const { cloudName, apiKey, apiSecret } = getCloudinaryServerConfig();
  return Boolean(
    cloudName &&
      apiKey &&
      apiSecret &&
      !cloudName.startsWith("your_") &&
      !apiKey.startsWith("your_") &&
      !apiKey.startsWith("YOUR_") &&
      !apiSecret.startsWith("your_") &&
      !apiSecret.startsWith("YOUR_")
  );
}
