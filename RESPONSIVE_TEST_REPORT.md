# GENZ POSTERS — Responsive Design & QA Test Report

**Date:** 2026-12-21  
**Browser Engine:** Google Chrome (Headless via `playwright-core`)  
**Applications Tested:**
- **Storefront (`@genz/storefront`)** on `http://localhost:3000`
- **Admin Portal (`@genz/admin`)** on `http://localhost:3001`

---

## 1. Tested Screen Sizes (15 Breakpoints)

All 15 requested viewports were tested in headless Chrome against production Next.js builds (`next start`):

| Breakpoint | Category | Storefront Result | Admin Result |
|---|---|---|---|
| `320 × 568` | Small mobile | Pass (`0` overflows) | Pass (`0` overflows) |
| `360 × 800` | Android mobile | Pass (`0` overflows) | Pass (`0` overflows) |
| `375 × 667` | Standard mobile | Pass (`0` overflows) | Pass (`0` overflows) |
| `390 × 844` | Modern smartphone | Pass (`0` overflows) | Pass (`0` overflows) |
| `414 × 896` | Large mobile | Pass (`0` overflows) | Pass (`0` overflows) |
| `430 × 932` | Large smartphone | Pass (`0` overflows) | Pass (`0` overflows) |
| `600 × 960` | Small tablet | Pass (`0` overflows) | Pass (`0` overflows) |
| `768 × 1024` | Tablet portrait | Pass (`0` overflows) | Pass (`0` overflows) |
| `820 × 1180` | Tablet portrait | Pass (`0` overflows) | Pass (`0` overflows) |
| `1024 × 768` | Tablet landscape / Small laptop | Pass (`0` overflows) | Pass (`0` overflows) |
| `1280 × 800` | Laptop | Pass (`0` overflows) | Pass (`0` overflows) |
| `1366 × 768` | Standard laptop | Pass (`0` overflows) | Pass (`0` overflows) |
| `1440 × 900` | Large laptop | Pass (`0` overflows) | Pass (`0` overflows) |
| `1920 × 1080` | Desktop monitor | Pass (`0` overflows) | Pass (`0` overflows) |
| `2560 × 1440` | Large desktop monitor | Pass (`0` overflows) | Pass (`0` overflows) |

**Total Automated Viewport Checks:** `210` (`100` Storefront + `110` Admin), `0` horizontal overflow issues (`document.documentElement.scrollWidth <= window.innerWidth`), `0` uncaught runtime page errors.

---

## 2. Tested Pages

### Storefront (`http://localhost:3000`)
- `/` (Homepage — hero, categories, carousels, customizer callouts, combo offers, demo reviews, Instagram, FAQ)
- `/posters` (Shop Posters with category/price filters, search, sort, pagination)
- `/stickers` (Shop Stickers)
- `/shop` (Unified catalog)
- `/product/crimson-sun-ronin` (Dynamic product detail, zoom, swipe gallery, variants, sticky mobile bar)
- `/customize/poster` (Poster customizer, `react-easy-crop`, DPI & aspect-ratio validation)
- `/customize/sticker` (Sticker customizer, circle/square/rectangle crop, bleed/safe-area guides, transparent PNG preview)
- `/cart` (Shopping bag)
- `/checkout` (Guest checkout form, Demo UPI QR, optional payment screenshot upload)
- `/track-order` (Order lookup)

### Admin Portal (`http://localhost:3001`)
- `/` (Dashboard Overview — 8 KPI cards, Daily/Monthly charts, Recent Activity, Recent Orders)
- `/products` (Product list, mobile card view, filters, duplicate, bulk upload, delete dialog)
- `/products/new` (Add Product form with multi-image upload/reorder & variant pricing)
- `/categories` (Category list & creation)
- `/custom-requests` (Custom requests queue, mobile cards, inspection drawer)
- `/orders` (Order list, mobile cards, detail drawer)
- `/payments` (Payment ledger & verification)
- `/customers` (Customer directory)
- `/offers` (Promo codes)
- `/inventory` (Per-variant stock & quick-adjust)
- `/reports` (Financial breakdown & CSV export)
- `/settings` (Store config & demo reset)

---

## 3. Identified & Resolved Issues

1. **Floating WhatsApp Overlap on Mobile Product Detail Pages**
   - *Issue:* On mobile viewports (`< 768px`), the floating WhatsApp button at `bottom-5` could overlap the sticky Add to Cart bar on `/product/[slug]`.
   - *Fix:* Updated `WhatsAppButton.tsx` to detect `/product/` routes and position at `bottom-[84px] md:bottom-6`, with safe-area padding (`env(safe-area-inset-bottom)`) on other pages.
2. **Horizontal Overflow Risk & Sticky Header Compatibility**
   - *Issue:* `overflow-x: hidden` on `html/body` can interfere with sticky headers and narrow `320px` viewports.
   - *Fix:* Switched to `overflow-x: clip` in both apps' `globals.css`, added `viewportFit: "cover"` in `layout.tsx`, and refined `CatalogBrowser.tsx` grids to `grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5`.
3. **Cropper Height on Small Mobile (`320px`–`375px`)**
   - *Issue:* Fixed `380px` cropper container was tall on `320×568` screens.
   - *Fix:* Updated cropper containers in `/customize/poster` and `/customize/sticker` to `h-[280px] min-[375px]:h-[340px] sm:h-[420px]` with `touch-none`.
4. **Wide Admin Tables on Mobile (`< 768px`)**
   - *Issue:* Admin data tables (`products`, `orders`, `custom-requests`, `payments`, `inventory`) required horizontal scrolling on mobile phones.
   - *Fix:* Added dedicated `md:hidden` mobile card layouts alongside `hidden md:block` desktop tables and added a quick `Add Product` CTA in the Admin header.
5. **Demo UPI Payment Screenshot Upload on Checkout**
   - *Issue:* Checkout Demo UPI section lacked an optional payment screenshot attachment.
   - *Fix:* Added an accessible file upload with instant preview and remove control inside `/checkout`.
6. **Non-Interactive ESLint Configuration**
   - *Issue:* Running `npm run lint` prompted interactively due to missing `.eslintrc.json`.
   - *Fix:* Added `.eslintrc.json` to both `apps/storefront` and `apps/admin`.

---

## 4. Functional & Build Verification Results

| Check | Result |
|---|---|
| `npm run typecheck` (all 4 workspaces) | Pass (`0` errors) |
| `npm run lint` (`@genz/storefront` & `@genz/admin`) | Pass (`0` errors; non-blocking hook/font warnings) |
| `npm run build:storefront` (`18/18` routes) | Pass |
| `npm run build:admin` (`16/16` routes) | Pass |
| Mobile hamburger menu open/close (`375px`) | Pass |
| Product detail Add to Cart & Cart Drawer (`375px`) | Pass |
| Custom Poster sample load & DPI readout | Pass |
| Custom Sticker sample load & DPI readout | Pass |
| Admin Demo Login & Custom Request Inspect (`375px`) | Pass |

---

## 5. Remaining Limitations

- **Demo Mode Persistence:** In Demo Mode (`NEXT_PUBLIC_USE_MOCK_DATA=true`), data is stored per-origin in browser `localStorage`, so Storefront (`localhost:3000`) and Admin (`localhost:3001`) do not share live mutations across origins until connected to Firebase Firestore.
- **Physical Device Touch Gestures:** Pinch-to-zoom on mobile devices is provided via `react-easy-crop` and verified by configuration; physical multi-touch hardware gestures were not tested on a physical handset in headless Chrome.
- **SVG Sample Artworks:** Catalog and demo presets use lightweight inline/SVG artwork assets rather than photographic raster files.
