import fs from "node:fs";
import path from "node:path";
import { COLLECTIONS } from "@/lib/firebase/config";
import { DEMO_CUSTOM_REQUESTS, type CustomRequest } from "@/lib/shared";
import { getAdminFirestore } from "./firebaseAdmin";

function resolveLocalFile(): string {
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") {
    return "/tmp/.data/custom-requests.json";
  }
  return path.join(process.cwd(), ".data", "custom-requests.json");
}

function readLocalRequests(): CustomRequest[] {
  const filePath = resolveLocalFile();
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as CustomRequest[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return structuredClone(DEMO_CUSTOM_REQUESTS);
}

function writeLocalRequests(items: CustomRequest[]) {
  const filePath = resolveLocalFile();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(items, null, 2), "utf8");
  } catch {
    // read-only fallback
  }
}

export async function listPersistentCustomRequests(): Promise<CustomRequest[]> {
  const db = getAdminFirestore();
  if (db) {
    const snap = await db
      .collection(COLLECTIONS.customRequests)
      .orderBy("createdAt", "desc")
      .get();
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CustomRequest, "id">),
    }));
  }
  return readLocalRequests().sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function getPersistentCustomRequestById(
  id: string
): Promise<CustomRequest | null> {
  const db = getAdminFirestore();
  if (db) {
    const snap = await db.collection(COLLECTIONS.customRequests).doc(id).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...(snap.data() as Omit<CustomRequest, "id">) };
  }
  return readLocalRequests().find((r) => r.id === id) ?? null;
}

export async function savePersistentCustomRequest(
  request: CustomRequest
): Promise<CustomRequest> {
  const cleanRequest = JSON.parse(JSON.stringify(request)) as CustomRequest;
  const db = getAdminFirestore();
  if (db) {
    await db
      .collection(COLLECTIONS.customRequests)
      .doc(cleanRequest.id)
      .set(cleanRequest, { merge: true });
    return cleanRequest;
  }
  const existing = readLocalRequests();
  const idx = existing.findIndex((r) => r.id === request.id);
  if (idx === -1) {
    existing.unshift(request);
  } else {
    existing[idx] = request;
  }
  writeLocalRequests(existing);
  return request;
}
