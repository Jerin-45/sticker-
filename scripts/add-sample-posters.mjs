import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { v2 as cloudinary } from "cloudinary";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function normalizePrivateKey(raw) {
  return String(raw || "")
    .trim()
    .replace(/^['"]+|['"]+$/g, "")
    .replace(/\\\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n");
}

function buildPosterVariants(skuPrefix) {
  return [
    {
      id: `${skuPrefix}_a5`,
      label: 'A5 (5.8 × 8.3")',
      size: "A5",
      finish: "300 GSM Matte",
      price: 99,
      compareAtPrice: 179,
      sku: `GZ-${skuPrefix}-A5`,
      stock: 60,
    },
    {
      id: `${skuPrefix}_a4`,
      label: 'A4 (8.3 × 11.7")',
      size: "A4",
      finish: "300 GSM Matte",
      price: 149,
      compareAtPrice: 249,
      sku: `GZ-${skuPrefix}-A4`,
      stock: 50,
    },
    {
      id: `${skuPrefix}_a3`,
      label: 'A3 (11.7 × 16.5")',
      size: "A3",
      finish: "300 GSM Matte",
      price: 269,
      compareAtPrice: 419,
      sku: `GZ-${skuPrefix}-A3`,
      stock: 35,
    },
  ];
}

async function main() {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, ".env.local"));

  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const databaseId = process.env.FIREBASE_DATABASE_ID?.trim() || "";
  const targetDbName = databaseId || projectId;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Missing Firebase Admin credentials in .env.local.");
  }
  if (targetDbName !== "genz-posters-test") {
    throw new Error(
      `SAFETY STOP: Refusing to write to "${targetDbName}". Set FIREBASE_PROJECT_ID=genz-posters-test (or FIREBASE_DATABASE_ID=genz-posters-test) in .env.local first.`
    );
  }
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Missing Cloudinary credentials in .env.local.");
  }

  const sampleDir = path.join(rootDir, "sample-posters");
  if (!fs.existsSync(sampleDir)) {
    throw new Error(`Folder not found: ${sampleDir}`);
  }

  const imageFiles = fs
    .readdirSync(sampleDir)
    .filter((f) => /\.(jpe?g|png|webp|avif|svg)$/i.test(f))
    .sort((a, b) => a.localeCompare(b))
    .slice(0, 8);

  if (imageFiles.length < 8) {
    throw new Error(
      `Expected 8 image files in ${sampleDir}, found ${imageFiles.length}.`
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  if (getApps().length === 0) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    });
  }
  const db = databaseId ? getFirestore(databaseId) : getFirestore();
  const productsCol = db.collection("products");

  console.log(`Target Firestore project : ${projectId}`);
  console.log(`Target Firestore database: ${databaseId || "(default)"}`);
  console.log(`Target Cloudinary cloud  : ${cloudName} (folder: test-samples)`);

  let createdCount = 0;
  let skippedCount = 0;

  for (let idx = 0; idx < 8; idx++) {
    const num = String(idx + 1).padStart(2, "0");
    const title = `Test Poster ${num}`;
    const slug = `test-poster-${num}`;
    const docId = `sample-${slug}`;
    const publicId = `test-samples/${slug}`;
    const filePath = path.join(sampleDir, imageFiles[idx]);

    // Idempotency check: skip if docId or slug already exists
    const existingDoc = await productsCol.doc(docId).get();
    const existingBySlug = await productsCol
      .where("slug", "==", slug)
      .limit(1)
      .get();

    if (existingDoc.exists || !existingBySlug.empty) {
      console.log(`[SKIP] ${title} (${slug}) already exists.`);
      skippedCount += 1;
      continue;
    }

    const uploadRes = await cloudinary.uploader.upload(filePath, {
      public_id: slug,
      folder: "test-samples",
      overwrite: true,
      resource_type: "image",
    });

    const variants = buildPosterVariants(`TST${num}`);
    const now = new Date().toISOString();
    const productDoc = {
      title,
      slug,
      subtitle: `${title} — 300 GSM Matte`,
      description:
        "Printed on heavyweight 300 GSM archival matte art board with fade-resistant pigment inks.",
      type: "poster",
      category: "aesthetic",
      tags: ["sample"],
      images: [uploadRes.secure_url],
      availableSizes: variants.map((v) => v.size),
      variants,
      basePrice: Math.max(...variants.map((v) => v.compareAtPrice ?? v.price)),
      offerPrice: Math.min(...variants.map((v) => v.price)),
      productionCost: 40,
      inStock: true,
      rating: 4.9,
      reviewCount: 0,
      featured: false,
      trending: false,
      bestseller: false,
      isNewDrop: true,
      published: true,
      status: "active",
      materialSpec: "300 GSM Archival Matte Art Board",
      finish: "300 GSM Matte",
      dimensionsNote: "Ships flat-packed in rigid protective mailer",
      samplePublicId: uploadRes.public_id || publicId,
      createdAt: now,
      updatedAt: now,
    };

    await productsCol.doc(docId).set(productDoc);
    console.log(`[CREATED] ${title} -> products/${docId} (${uploadRes.public_id})`);
    createdCount += 1;
  }

  console.log(`Done. Created: ${createdCount}, Skipped: ${skippedCount}`);
}

main().catch((err) => {
  console.error("Failed:", err);
  process.exit(1);
});
