# GENZ POSTERS — Single-App Next.js E-Commerce Platform

A full-stack e-commerce platform for **GENZ POSTERS** (`@_genz_posters_`), selling 300 GSM matte wall posters, waterproof die-cut vinyl stickers, curated wall setup packs, and custom-uploaded posters & stickers.

## Architecture

Single Next.js App Router application at the repository root using **Route Groups**:

```
genz-posters/
├── src/
│   ├── app/
│   │   ├── (storefront)/        # Customer storefront at / (/posters, /stickers, /customize/*, /cart, /checkout)
│   │   ├── (admin)/admin/       # Protected Admin Portal at /admin (/admin/login, /admin/products, /admin/settings)
│   │   └── api/                 # Storefront APIs (/api/orders, /api/settings/public) & Admin APIs (/api/admin/*)
│   ├── components/              # Storefront UI components & components/admin/* for Admin UI
│   ├── lib/
│   │   ├── shared/              # Types, Zod schemas, pricing/DPI utils, demo seed
│   │   ├── firebase/            # Swappable Mock / Firestore services & Cloudinary helpers
│   │   ├── admin/               # Admin auth guard & path helpers
│   │   └── server/              # Server-only session cookie & settingsStore
│   └── middleware.ts            # Protects /admin/* and /api/admin/*
├── public/                      # Static SVG/image assets
└── package.json                 # Single root package.json
```

## Quick Start (Zero External Credentials)

Runs out of the box in **Demo Mode** (`NEXT_PUBLIC_USE_MOCK_DATA=true`) using the shared mock service layer (`src/lib/firebase`) and local file-backed settings persistence (`.data/store-settings.json` in local dev).

```bash
npm install
npm run dev
```

- **Storefront:** `http://localhost:3000/`
- **Admin Portal:** `http://localhost:3000/admin/login`

### Commands

- `npm run dev` — Start development server on port `3000`
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run build` — Standard Next.js production build
- `npm run start` — Start production server on port `3000`

### Demo Credentials & Promo Codes

- **Local Admin Portal (`/admin/login`)**: One-click Demo Admin login (`admin@genzposters.in`) is available in local development only and is automatically disabled in production builds.
- **Promo Codes**: `GENZ10` (10% off ₹299+), `DROP20` (20% off ₹699+), `FIRST100` (₹100 off ₹599+).
- **Auto Bundle Offers**: 3+ posters = 12% off · 4+ posters = 20% off · 6+ posters = 25% off.

## Vercel Deployment

Deploy directly as a **standard Next.js project** on Vercel with a single public domain. See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for environment variables and demo mode limitations.
