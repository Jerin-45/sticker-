# GENZ POSTERS — Monorepo E-Commerce Platform

A full-stack e-commerce platform for **GENZ POSTERS** (`@_genz_posters_`), selling 300 GSM matte wall posters, waterproof die-cut vinyl stickers, curated wall setup packs, and custom-uploaded posters & stickers.

## Monorepo Architecture

```
genz-posters/
├── apps/
│   ├── storefront/        # Customer website (Next.js App Router, / route, port 3000)
│   └── admin/             # Private Admin Portal (Next.js App Router, /admin basePath, port 3001)
├── packages/
│   ├── shared/            # @genz/shared — Types, Zod schemas, pricing/cart utils, demo seed
│   └── firebase/          # @genz/firebase — Swappable Mock / Firebase services & Cloudinary helpers
├── scripts/
│   ├── dev.mjs            # Root dev runner with port checks & --kill-stale / --auto-port
│   └── generate-assets.mjs
├── vercel.json            # Single-domain Vercel Services config (/ -> storefront, /admin* -> admin)
├── DEPLOYMENT.md          # Vercel deployment & demo limitations guide
├── PROJECT_STRUCTURE.md   # Detailed directory & workspace documentation
└── package.json           # npm workspaces ("apps/*", "packages/*")
```

## Quick Start (Zero External Credentials)

Both applications run out of the box in **Demo Mode** (`NEXT_PUBLIC_USE_MOCK_DATA=true`) using the shared mock service layer (`@genz/firebase`) and local file-backed settings persistence (`.data/store-settings.json` in local dev).

```bash
# 1. Install all workspace dependencies
npm install

# 2. Run both Storefront (http://localhost:3000) & Admin (http://localhost:3000/admin & http://localhost:3001/admin)
npm run dev
```

### Individual Commands

- `npm run dev:storefront` — Storefront only on port `3000`
- `npm run dev:admin` — Admin portal only on port `3001` (`/admin`)
- `npm run typecheck` — TypeScript check across all 4 workspaces
- `npm run build` — Production build for packages, storefront, and admin
- `npm run build --workspace=@genz/storefront` — Build storefront independently
- `npm run build --workspace=@genz/admin` — Build admin portal independently

### Demo Credentials & Promo Codes

- **Local Admin Portal (`http://localhost:3000/admin/login` or `http://localhost:3001/admin/login`)**: Local development includes a Demo Admin login (`admin@genzposters.in`). Demo login is disabled in production builds.
- **Promo Codes**: `GENZ10` (10% off ₹299+), `DROP20` (20% off ₹699+), `FIRST100` (₹100 off ₹599+).
- **Auto Bundle Offers**: 3+ posters = 12% off · 4+ posters = 20% off · 6+ posters = 25% off.

## Single-Domain Vercel Deployment

This monorepo deploys **both** apps under **one Vercel project** and **one public domain** via root [`vercel.json`](./vercel.json). See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for environment variables, demo mode limitations, and production setup instructions.
