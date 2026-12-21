import fs from "node:fs";
import path from "node:path";
import {
  DEMO_SETTINGS,
  syncTopLevelStoreSettings,
  toPublicStoreSettings,
  type PublicStoreSettings,
  type StoreSettings,
} from "@genz/shared";

function resolveSharedSettingsFile(): string {
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") {
    return "/tmp/.data/store-settings.json";
  }
  const cwd = process.cwd();
  const rootDir = fs.existsSync(path.join(cwd, "packages", "shared"))
    ? cwd
    : path.resolve(cwd, "..", "..");
  return path.join(rootDir, ".data", "store-settings.json");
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

export function readSharedStoreSettingsServer(): StoreSettings {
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

export function readPublicStoreSettingsServer(): PublicStoreSettings {
  return toPublicStoreSettings(readSharedStoreSettingsServer());
}
