# GENZ POSTERS — Client Requirements & Quality Audit Report

**Audit Date:** 2026-12-23  
**Build Verified:** `npm run lint` (0 errors), `npm run typecheck` (`tsc --noEmit`, 0 errors), `npm run build` (`next build`, 31 static pages + API routes compiled)

---

## 1. Responsive Viewport Audit (Headless Chrome)

Tested across **9 viewport widths** (`320`, `360`, `390`, `430`, `768`, `1024`, `1366`, `1440`, `1920` px) on **8 routes** (`/`, `/posters`, `/stickers`, `/customize/poster`, `/customize/sticker`, `/cart`, `/checkout`, `/admin/login`) — **72 checks total**.

| Viewport Width | Routes Tested | Horizontal Overflow (`scrollWidth <= clientWidth`) | Broken Images (`naturalWidth === 0`) | Result |
| --- | --- | --- | --- | --- |
| 320 px | 8 | 0 px overflow | 0 | Pass |
| 360 px | 8 | 0 px overflow | 0 | Pass |
| 390 px | 8 | 0 px overflow | 0 | Pass |
| 430 px | 8 | 0 px overflow | 0 | Pass |
| 768 px | 8 | 0 px overflow | 0 | Pass |
| 1024 px | 8 | 0 px overflow | 0 | Pass |
| 1366 px | 8 | 0 px overflow | 0 | Pass |
| 1440 px | 8 | 0 px overflow | 0 | Pass |
| 1920 px | 8 | 0 px overflow | 0 | Pass |

**Issue Found & Fixed During Audit:**
- `src/components/AnimatedHeroLogo.tsx` previously attempted to fetch `/images/genz-logo.gif` when no logo URL was saved in Admin Settings, causing a 404 broken-image detection on `/` before falling back to the sequential letter animation. Fixed so the sequential animation renders directly until the owner uploads or sets a GIF logo in Admin Settings.

---

## 2. Client Requirements Verification Matrix

| Requirement | Status | Verification Notes |
| --- | --- | --- |
| Centered animated GIF logo | **Pass (Demo Fallback)** | `AnimatedHeroLogo` renders centered on `/` with sequential letter animation; Admin Settings (`General` tab) accepts the owner's animated GIF URL/upload. Owner's final `.gif` file is not yet uploaded. |
| Yellow (`#FFD600`), Black (`#111111`), White (`#FFFFFF`) UI | **Pass** | Audited `src/` for leftover `#FF5722`, `#C8FF00`, `#FF3B1D`, orange/purple classes; updated two leftover `#FF5722` category dots in `src/lib/shared/seed.ts` to `#FFD600`. |
| Two horizontal category rows | **Pass** | `CategoryTwoRowSlider` renders categories in two balanced horizontal rows with touch swipe, prev/next buttons, pause/play control, and `prefers-reduced-motion` support. |
| Alphabetical poster sorting | **Pass** | `CatalogBrowser` defaults to `alpha_asc` (A–Z by product name) on `/posters` and `/shop`. |
| Category dropdown | **Pass** | `CatalogBrowser` renders a single prominent `Category` dropdown (desktop) / bottom sheet (mobile) with admin-managed categories. |
| Accurate product prices | **Pass** | `ProductCard`, `ProductDetailClient`, `CartProvider`, and `orderValidation.ts` use variant-level pricing without fake review counts or mismatched prices. |
| 10 MB image validation | **Pass** | `UnifiedPosterEditor` enforces `maxUploadSizeMb` capped at 10 MB (`Math.min(10, cp.maxUploadSizeMb || 10)`) and validates JPG/PNG/WebP. |
| Fixed 3:2 cropping | **Pass** | `UnifiedPosterEditor` locks `cropAspect` to `3 / 2` (horizontal) / `2 / 3` (vertical) using `react-easy-crop` with zoom and reposition. |
| Stationary preview | **Pass** | `UnifiedPosterEditor` keeps the cropped preview sticky at the top (`sticky top-[96px] z-30 bg-surface`) with options scrolling beneath. |
| Poster size, paper type, GSM, orientation selection | **Pass** | `UnifiedPosterEditor` reads admin-configured sizes, `sheetTypes`, `gsmOptions`, and orientation (`Horizontal` / `Vertical`) from store settings. |
| Add to Cart and Buy Now | **Pass** | Both `ProductDetailClient` and `UnifiedPosterEditor` (added `Add to Cart` button alongside `Buy Now` during this audit) support adding to cart and direct checkout. |
| Minimum 5 posters | **Pass** | `calculateCartTotals` and `orderValidation.ts` enforce `minPosterOrderQty: 5` (configurable in Admin Settings → Shipping). |
| Minimum ₹199 order | **Pass** | `calculateCartTotals` and `orderValidation.ts` enforce `minOrderValue: 199`. |
| Free delivery at ₹299 | **Pass** | `calculateCartTotals` applies `shippingFee = 0` when order meets `freeShippingThreshold: 299`. |
| `GENZ10` discount (10%) | **Pass** | `GENZ10` applies 10% discount in cart, checkout, and server-side validation (`src/app/(admin)/admin/coupons/page.tsx` default `minSubtotal` also updated from `499` to `199`). |
| Razorpay test transactions | **Not Tested Live (Keys Not Set)** | `/api/razorpay/create-order` returns `503` when `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are unconfigured (does not fake payments). Requires test keys in `.env.local` to execute live test checkout. |
| WhatsApp confirmation configuration | **Pass (Fallback Mode)** | `POST /api/admin/notifications` verified with authenticated admin session: formats customer name, order ID, item size, GSM, quantity, total paid, and status; returns `pending_manual` with `wa.me` deep link when Meta Cloud API keys are not set. |
| Secure admin access | **Pass** | Unauthenticated `GET /api/admin/categories` and `GET /api/admin/settings` return `401`. Footer lock icon links to `/admin/login`. One-click demo login is blocked in `NODE_ENV=production`. |
| Persistent product and order data | **Demo Only (Local File / Ephemeral)** | Settings and categories persist locally in `.data/` (and `/tmp/.data/` on Vercel). Production `/api/orders` returns `503` until Firebase Firestore is connected so real customer orders are not stored in ephemeral demo memory. |

---

## 3. Issues Fixed in This Audit

1. **Broken Image (`404`) on Homepage (`/`):** Removed default fallback request to nonexistent `/images/genz-logo.gif` in `src/components/AnimatedHeroLogo.tsx` so the sequential letter animation renders cleanly without a console 404 until an owner GIF is configured.
2. **Custom Poster `Add to Cart` Button:** Added `Add to Cart` alongside `Buy Now` in `src/components/custom/UnifiedPosterEditor.tsx` so customers can add multiple custom posters to meet the 5-poster minimum.
3. **ESLint Non-Interactive Config:** Added `.eslintrc.json` (`next/core-web-vitals`) so `npm run lint` executes cleanly without interactive prompts.
4. **Theme & Threshold Consistency:** Updated two leftover `#FF5722` category accent colors in `src/lib/shared/seed.ts` to `#FFD600`, and updated default coupon minimum subtotal in `src/app/(admin)/admin/coupons/page.tsx` from `499` to `199`.

---

## 4. Pre-Production Launch Checklist (Required Before Going Live)

Before accepting real customer traffic or payments, complete the following:

1. **Remove Demo Data (`src/lib/shared/seed.ts`):** Replace `DEMO_PRODUCTS`, `DEMO_REVIEWS`, and placeholder business/contact details (`+91 90000 12345`, `hello@genzposters.in`, sample gallery tiles) with verified business data in Firebase Firestore and Admin Settings.
2. **Upload Owner GIF Logo:** Upload the client's actual animated `.gif` logo via **Admin → Settings → General**.
3. **Connect Persistent Database & Storage:** Configure Firebase (`NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_USE_MOCK_DATA=false`) and Cloudinary so products, custom uploads, orders, and settings persist across serverless deployments.
4. **Configure Razorpay Test & Live Keys:** Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`, and run end-to-end Razorpay test-mode transactions before switching to live keys.
5. **Configure Meta WhatsApp Business Cloud API:** Set `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` and verify approved templates in Meta Business Manager.
