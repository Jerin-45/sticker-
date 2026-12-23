import fs from "node:fs";
import path from "node:path";
import { DEMO_CATEGORIES, type Category } from "@/lib/shared";

function resolveCategoriesFile(): string {
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") {
    return "/tmp/.data/categories.json";
  }
  return path.join(process.cwd(), ".data", "categories.json");
}

function normalizeCategories(items: Category[]): Category[] {
  return [...items]
    .map((item, idx) => ({
      ...item,
      displayOrder: typeof item.displayOrder === "number" ? item.displayOrder : idx,
    }))
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map((item, idx) => ({
      ...item,
      displayOrder: idx,
    }));
}

export function readSharedCategories(): Category[] {
  const filePath = resolveCategoriesFile();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as Category[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return normalizeCategories(parsed);
      }
    }
  } catch {
    // fallback to defaults
  }
  return normalizeCategories(structuredClone(DEMO_CATEGORIES));
}

export function writeSharedCategories(categories: Category[]): Category[] {
  const normalized = categories.map((item, idx) => ({
    ...item,
    displayOrder: idx,
  }));
  const filePath = resolveCategoriesFile();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(normalized, null, 2), "utf8");
  } catch {
    // read-only fallback
  }
  return normalized;
}
