// Run against a local development server in mock-data mode only.
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const base = new URL(process.env.AUDIT_BASE_URL || "http://127.0.0.1:3000");
if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)) {
  throw new Error("Admin mobile audit requires a local mock-data server.");
}
const widths = [320, 360, 375, 390, 412, 430, 768, 1024, 1440];
const pages = [
  ["/admin", "Store Dashboard"], ["/admin/products", /Products/],
  ["/admin/products/new", "Add New Product"], ["/admin/categories", /Categories/],
  ["/admin/orders", /Orders/i], ["/admin/custom-requests", /Custom Poster & Sticker Requests/],
  ["/admin/customers", /Customers/i], ["/admin/inventory", /Inventory/i],
  ["/admin/payments", "Payments"], ["/admin/reports", "Business Reports"],
  ["/admin/offers", /Coupons/i], ["/admin/settings", /Business Settings/i],
];
const out = resolve(process.env.AUDIT_OUTPUT_DIR || "admin-mobile-audit");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
  headless: true,
});
const results = [];
const assert = (ok, message) => { if (!ok) throw new Error(message); };

try {
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: { width, height: width <= 430 ? 740 : 900 },
      isMobile: width <= 430, hasTouch: width <= 768,
    });
    const page = await context.newPage();
    const runtimeErrors = [];
    page.on("pageerror", e => runtimeErrors.push(e.message));
    try {
      await page.goto(new URL("/admin/login", base).href);
      const demo = page.getByRole("button", { name: "Continue with Demo Admin" });
      await demo.waitFor({ state: "visible", timeout: 15000 });
      await demo.click();
      await page.getByRole("heading", { name: "Store Dashboard" }).waitFor({ timeout: 20000 });

      for (const [route, heading] of pages) {
        const start = runtimeErrors.length;
        try {
          await page.goto(new URL(route, base).href);
          await page.getByRole("heading", { name: heading }).first().waitFor({ timeout: 20000 });
          assert(new URL(page.url()).pathname === route, "Unexpected redirect, page not tested");
          await page.waitForLoadState("networkidle");
          const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
          assert(overflow <= 1, `Horizontal overflow: ${overflow}px`);
          if (route === "/admin" && width < 1024) {
            const menu = page.getByRole("button", { name: "Open menu" });
            await menu.click();
            const dialog = page.getByRole("dialog", { name: "Admin navigation" });
            await dialog.waitFor({ state: "visible" });
            assert(await dialog.getByRole("link", { name: "Custom Requests" }).isVisible(), "Navigation missing");
            await dialog.getByRole("button", { name: "Close navigation" }).click();
            await dialog.waitFor({ state: "hidden" });
            assert(await menu.evaluate(el => document.activeElement === el), "Focus did not return to menu");
          }
          // Wait for the known demo records, not merely the page heading.
          if (route === "/admin/custom-requests" || route === "/admin/orders") {
            const custom = route === "/admin/custom-requests";
            const opener = custom
              ? page.getByRole("button", { name: /Inspect/ }).first()
              : page.getByRole(width < 768 ? "button" : "row", { name: /GZ26-48120/ }).first();
            await opener.waitFor({ state: "visible", timeout: 15000 });
            await opener.click();
            const dialog = page.getByRole("dialog", { name: custom ? "Custom request details" : "Order details" });
            await dialog.waitFor({ state: "visible" });
            const box = await dialog.boundingBox();
            assert(box && box.x >= -1 && box.x + box.width <= width + 1, "Drawer wider than viewport");
            const viewport = page.viewportSize();
            assert(box.y >= -1 && box.y + box.height <= viewport.height + 1, "Drawer extends beyond viewport vertically");
            const drawerOverflow = await dialog.evaluate(el => el.scrollWidth - el.clientWidth);
            assert(drawerOverflow <= 1, `Drawer horizontal overflow: ${drawerOverflow}px`);
            if ([320, 390, 768, 1440].includes(width)) {
              await page.screenshot({ path: resolve(out, `${custom ? "custom-request" : "order"}-detail-${width}.png`) });
            }
            await page.keyboard.press("Escape");
            await dialog.waitFor({ state: "hidden" });
          }
          assert(runtimeErrors.length === start, "Uncaught page runtime error");
          if ([320, 390, 768, 1440].includes(width)) {
            await page.screenshot({ path: resolve(out, `${route.slice(1).replaceAll("/", "-")}-${width}.png`) });
          }
          results.push({ width, route, status: "PASS", overflow });
        } catch (error) {
          results.push({ width, route, status: "FAIL", error: String(error) });
        }
      }
    } catch (error) {
      results.push({ width, route: "/admin/login", status: "FAIL", error: String(error) });
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
const failures = results.filter(r => r.status === "FAIL");
const skipped = results.filter(r => r.status === "SKIP");
console.log(`Admin checks: ${results.length - failures.length - skipped.length} passed; ${failures.length} failed; ${skipped.length} skipped.`);
if (failures.length) process.exitCode = 1;
