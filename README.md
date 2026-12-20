# GENZ POSTERS — Monorepo E-Commerce Platform

A full-stack e-commerce platform for **GENZ POSTERS** (`@_genz_posters_`), selling 300 GSM matte wall posters, waterproof die-cut vinyl stickers, curated wall setup packs, and custom-uploaded posters & stickers.

## Monorepo Architecture

```
genz-posters/
├── apps/
│   ├── storefront/        # Customer website (Next.js App Router on port 3000)
│   └── admin/             # Private Admin Command Center (Next.js App Router on port 3001)
├── packages/
│   ├── shared/            # Shared TypeScript types, Zod validation, pricing/cart utils, demo seed
│   └── firebase/          # Swappable Firebase / Mock service layer + Cloudinary upload helper
├── scripts/
│   └── generate-assets.mjs
├── .env.example
└── package.json           # npm workspaces + root dev/build/typecheck scripts
```

## Quick Start (Zero External Credentials)

Both applications run out of the box in **Demo Mode** (`NEXT_PUBLIC_USE_MOCK_DATA=true`) using a localStorage-backed mock service that mirrors the exact Firestore/Auth interfaces.

```bash
# 1. Install all workspace dependencies
npm install

# 2. Build shared & firebase packages
npm run build:packages

# 3. Run both Storefront (http://localhost:3000) & Admin (http://localhost:3001)
npm run dev
```

### Individual Commands

- `npm run dev:storefront` — Storefront only on port `3000`
- `npm run dev:admin` — Admin portal only on port `3001`
- `npm run typecheck` — TypeScript check across all 4 workspaces
- `npm run build` — Production build for packages, storefront, and admin

### Demo Credentials & Promo Codes

- **Admin Portal (`http://localhost:3001`)**: Sign in with `admin@genzposters.in` (any 6+ char password in Demo Mode).
- **Promo Codes**: `GENZ10` (10% off ₹299+), `DROP20` (20% off ₹699+), `FIRST100` (₹100 off ₹599+).
- **Auto Bundle Offers**: 3+ posters = 12% off · 4+ posters = 20% off · 6+ posters = 25% off.

## Switching to Live Firebase, Cloudinary & Vercel

1. Copy `.env.example` to `apps/storefront/.env.local` and `apps/admin/.env.local`.
2. Fill in your `NEXT_PUBLIC_FIREBASE_*` and `NEXT_PUBLIC_CLOUDINARY_*` credentials.
3. Set `NEXT_PUBLIC_USE_MOCK_DATA=false`.
4. Deploy `apps/storefront` and `apps/admin` as separate Vercel projects pointing to the monorepo root (using the included `vercel.json` in each app).
