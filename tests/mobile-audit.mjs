import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.AUDIT_BASE_URL || "http://127.0.0.1:3057";
const SHOT_DIR =
  "C:/Users/USER/.gemini/antigravity/brain/807b6300-46e2-4680-b715-2374fe547da9/mobile-audit";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const VIEWPORTS = [320, 360, 375, 390, 412, 430, 768];

const PAGES = [
  { name: "home", path: "/" },
  { name: "posters", path: "/posters" },
  { name: "stickers", path: "/stickers" },
  { name: "build-pack", path: "/build-pack" },
  { name: "customize-poster", path: "/customize" },
  { name: "customize-sticker", path: "/customize/sticker" },
  { name: "cart", path: "/cart" },
  { name: "checkout", path: "/checkout" },
  { name: "contact", path: "/contact" },
  { name: "about", path: "/about" },
  { name: "admin-login", path: "/admin/login" },
  { name: "admin-dashboard", path: "/admin" },
  { name: "admin-products", path: "/admin/products" },
  { name: "admin-orders", path: "/admin/orders" },
  { name: "admin-custom-requests", path: "/admin/custom-requests" },
  { name: "admin-customers", path: "/admin/customers" },
  { name: "admin-inventory", path: "/admin/inventory" },
  { name: "admin-payments", path: "/admin/payments" },
  { name: "admin-settings", path: "/admin/settings" },
];

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const results = [];

  try {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp, height: 844 },
        hasTouch: vp < 768,
        isMobile: vp < 768,
      });
      const page = await context.newPage();

      for (const pg of PAGES) {
        const consoleErrors = [];
        const onConsole = (msg) => {
          if (msg.type() === "error") consoleErrors.push(msg.text());
        };
        page.on("console", onConsole);

        try {
          await page.goto(`${BASE_URL}${pg.path}`, {
            waitUntil: "domcontentloaded",
            timeout: 20000,
          });
          await page.waitForTimeout(500);

          const metrics = await page.evaluate(() => {
            const docEl = document.documentElement;
            const overflowPx = Math.max(0, docEl.scrollWidth - window.innerWidth);
            const reviewSection = document.querySelector(
              '[aria-roledescription="carousel"]'
            );
            let reviewInfo = null;
            if (reviewSection) {
              const track = reviewSection.querySelector('[tabindex="0"]');
              const dots = Array.from(
                reviewSection.querySelectorAll('[role="tab"]')
              );
              const dotMinSize = dots.reduce(
                (acc, d) => {
                  const r = d.getBoundingClientRect();
                  return {
                    w: Math.min(acc.w, Math.round(r.width)),
                    h: Math.min(acc.h, Math.round(r.height)),
                  };
                },
                { w: 999, h: 999 }
              );
              reviewInfo = {
                canSwipeX: track ? track.scrollWidth > track.clientWidth : false,
                dotCount: dots.length,
                dotMinW: dots.length ? dotMinSize.w : null,
                dotMinH: dots.length ? dotMinSize.h : null,
              };
            }
            return {
              innerWidth: window.innerWidth,
              scrollWidth: docEl.scrollWidth,
              overflowPx,
              reviewInfo,
            };
          });

          if (vp === 320 || vp === 375 || vp === 768) {
            if (
              [
                "home",
                "posters",
                "customize-poster",
                "cart",
                "checkout",
                "admin-login",
                "admin-customers",
              ].includes(pg.name)
            ) {
              await page.screenshot({
                path: path.join(SHOT_DIR, `${pg.name}-${vp}px.png`),
                fullPage: false,
              });
            }
          }

          results.push({
            page: pg.name,
            path: pg.path,
            viewport: vp,
            overflowPx: metrics.overflowPx,
            reviewInfo: metrics.reviewInfo,
            consoleErrorsCount: consoleErrors.length,
            status: metrics.overflowPx === 0 ? "PASS" : "FAIL",
          });
        } catch (err) {
          results.push({
            page: pg.name,
            path: pg.path,
            viewport: vp,
            overflowPx: -1,
            error: String(err),
            status: "ERROR",
          });
        } finally {
          page.off("console", onConsole);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const outJson = path.join(SHOT_DIR, "audit-results.json");
  fs.writeFileSync(outJson, JSON.stringify(results, null, 2), "utf8");

  const fails = results.filter((r) => r.status !== "PASS");
  console.log(`TOTAL_CHECKS=${results.length} PASS=${results.length - fails.length} FAIL_OR_ERR=${fails.length}`);
  for (const f of fails) {
    console.log("ISSUE:", JSON.stringify(f));
  }
  const homeChecks = results.filter((r) => r.page === "home");
  for (const h of homeChecks) {
    console.log("HOME:", h.viewport, "overflow=" + h.overflowPx, JSON.stringify(h.reviewInfo));
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
