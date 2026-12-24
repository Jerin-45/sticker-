import fs from "node:fs";
import path from "node:path";
import { COLLECTIONS } from "@/lib/firebase/config";
import {
  DEMO_SETTINGS,
  syncTopLevelStoreSettings,
  toPublicStoreSettings,
  type PublicStoreSettings,
  type StoreSettings,
} from "@/lib/shared";
import { getAdminFirestore } from "./firebaseAdmin";

function resolveSharedSettingsFile(): string {
  // On Vercel serverless, the deployment bundle filesystem is read-only.
  // /tmp is writable only for ephemeral per-instance demo previews and will NOT persist.
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") {
    return "/tmp/.data/store-settings.json";
  }
  return path.join(process.cwd(), ".data", "store-settings.json");
}

function mergeWithDefaults(partial?: Partial<StoreSettings> | null): StoreSettings {
  const base = structuredClone(DEMO_SETTINGS);
  if (!partial) return base;
  return syncTopLevelStoreSettings({
    ...base,
    ...partial,
    general: { ...base.general, ...(partial.general ?? {}) },
    contact: { ...base.contact, ...(partial.contact ?? {}) },
    social: {
      instagram: { ...base.social.instagram, ...(partial.social?.instagram ?? {}) },
      facebook: { ...base.social.facebook, ...(partial.social?.facebook ?? {}) },
      youtube: { ...base.social.youtube, ...(partial.social?.youtube ?? {}) },
      otherLinks: partial.social?.otherLinks ?? base.social.otherLinks,
    },
    shipping: { ...base.shipping, ...(partial.shipping ?? {}) },
    payment: { ...base.payment, ...(partial.payment ?? {}) },
    storefront: { ...base.storefront, ...(partial.storefront ?? {}) },
    customPrinting: {
      ...base.customPrinting,
      ...(partial.customPrinting ?? {}),
    },
    notifications: {
      ...base.notifications,
      ...(partial.notifications ?? {}),
      events: {
        ...base.notifications.events,
        ...(partial.notifications?.events ?? {}),
      },
    },
    policies: { ...base.policies, ...(partial.policies ?? {}) },
    security: { ...base.security, ...(partial.security ?? {}) },
  });
}

export function readSharedStoreSettings(): StoreSettings {
  const filePath = resolveSharedSettingsFile();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<StoreSettings>;
      return mergeWithDefaults(parsed);
    }
  } catch {
    // fallback to defaults
  }
  return mergeWithDefaults(null);
}

export function writeSharedStoreSettings(settings: StoreSettings): StoreSettings {
  const filePath = resolveSharedSettingsFile();
  const normalized = mergeWithDefaults({
    ...settings,
    updatedAt: new Date().toISOString(),
  });
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(normalized, null, 2), "utf8");
  } catch {
    // Read-only filesystem fallback in serverless environments without Firestore
  }
  return normalized;
}

export function resetSharedStoreSettings(): StoreSettings {
  return writeSharedStoreSettings(structuredClone(DEMO_SETTINGS));
}

export function readSharedStoreSettingsServer(): StoreSettings {
  return readSharedStoreSettings();
}

export function readPublicStoreSettingsServer(): PublicStoreSettings {
  return toPublicStoreSettings(readSharedStoreSettings());
}

export async function readPersistentStoreSettings(): Promise<StoreSettings> {
  const db = getAdminFirestore();
  if (db) {
    try {
      const snap = await db.collection(COLLECTIONS.settings).doc("store").get();
      if (snap.exists) {
        return mergeWithDefaults(snap.data() as Partial<StoreSettings>);
      }
    } catch {
      // Fallback to local file if Firestore read fails
    }
  }
  return readSharedStoreSettings();
}

export async function readPublicStoreSettingsPersistent(): Promise<PublicStoreSettings> {
  const full = await readPersistentStoreSettings();
  return toPublicStoreSettings(full);
}

export async function writePersistentStoreSettings(
  settings: StoreSettings
): Promise<StoreSettings> {
  const normalized = writeSharedStoreSettings(settings);
  const db = getAdminFirestore();
  if (db) {
    await db
      .collection(COLLECTIONS.settings)
      .doc("store")
      .set(normalized, { merge: true });
  }
  return normalized;
}

export async function resetPersistentStoreSettings(): Promise<StoreSettings> {
  return writePersistentStoreSettings(structuredClone(DEMO_SETTINGS));
}
