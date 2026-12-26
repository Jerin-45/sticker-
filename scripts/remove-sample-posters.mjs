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
      `SAFETY STOP: Refusing to delete from "${targetDbName}". Set FIREBASE_PROJECT_ID=genz-posters-test (or FIREBASE_DATABASE_ID=genz-posters-test) in .env.local first.`
    );
  }
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Missing Cloudinary credentials in .env.local.");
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

  const snap = await productsCol.where("tags", "array-contains", "sample").get();
  let deletedProducts = 0;
  let deletedImages = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    const slug = String(data.slug || "");
    const isScriptProduct =
      docSnap.id.startsWith("sample-test-poster-") &&
      /^test-poster-0[1-8]$/.test(slug);

    if (!isScriptProduct) {
      continue;
    }

    const publicId =
      data.samplePublicId || `test-samples/${slug}`;

    try {
      const res = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
      });
      if (res?.result === "ok") deletedImages += 1;
      console.log(`[CLOUDINARY] ${publicId} -> ${res?.result || "done"}`);
    } catch (err) {
      console.warn(`[CLOUDINARY WARN] Failed to delete ${publicId}:`, err);
    }

    await docSnap.ref.delete();
    console.log(`[FIRESTORE] Deleted products/${docSnap.id} (${data.title})`);
    deletedProducts += 1;
  }

  console.log(
    `Cleanup complete. Deleted products: ${deletedProducts}, Deleted images: ${deletedImages}`
  );
}

main().catch((err) => {
  console.error("Failed:", err);
  process.exit(1);
});
