# GENZ POSTERS — Project Structure & Workspace Guide

## Folder Structure

```
d:\sticker\
├── apps/
│   ├── admin/                      # @genz/admin — Private Admin Portal (basePath: /admin)
│   │   ├── public/                 # Static assets for admin
│   │   ├── src/
│   │   │   ├── app/                # App Router pages & API routes (/login, /settings, /products, /api/*)
│   │   │   ├── components/         # AdminShell, ProductEditorForm, settings/* tabs
│   │   │   ├── lib/                # authGuard, session (HMAC cookie), paths, settingsStore
│   │   │   └── middleware.ts       # Protects /admin* pages and /admin/api/* routes
│   │   ├── next.config.ts          # basePath: "/admin", transpilePackages
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── storefront/                 # @genz/storefront — Customer Website (/)
│       ├── public/                 # SVG/image assets, poster & sticker art
│       ├── src/
│       │   ├── app/                # App Router pages (/posters, /stickers, /customize/*, /cart, /checkout, /policies, /api/*)
│       │   ├── components/         # Navbar, Footer, CartProvider, SettingsProvider, ProductCard, custom/*, ui/*
│       │   └── lib/                # settingsStore (reads public settings safely on server)
│       ├── next.config.ts          # transpilePackages, dev-only /admin* rewrite proxy
│       ├── package.json
│       └── tsconfig.json
│
├── packages/
│   ├── shared/                     # @genz/shared — Shared types, Zod schemas, pricing/DPI utils, seed data
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── types.ts
│   │   │   ├── validation.ts
│   │   │   ├── utils.ts
│   │   │   └── seed.ts
│   │   ├── package.json            # Exports ./src/index.ts directly for Next.js transpilation
│   │   └── tsconfig.json
│   │
│   └── firebase/                   # @genz/firebase — Service contracts, Mock DB, Firestore & Cloudinary helpers
│       ├── src/
│       │   ├── index.ts
│       │   ├── config.ts           # Client-safe NEXT_PUBLIC_* Firebase config
│       │   ├── contracts.ts        # Service interfaces
│       │   ├── mock.ts             # Demo Mode implementation
│       │   ├── firestore.ts        # Production Firestore implementation (ready for Step 12)
│       │   ├── cloudinary.ts       # Cloudinary upload & URL optimizer
│       │   └── notifications.ts    # WhatsApp Cloud API / wa.me deep-link hook
│       ├── package.json            # Exports ./src/index.ts directly for Next.js transpilation
│       └── tsconfig.json
│
├── scripts/
│   ├── dev.mjs                     # Concurrent dev launcher with port conflict detection
│   └── generate-assets.mjs         # SVG demo artwork generator
│
├── .env.example                    # Root environment variable template
├── .gitignore                      # Excludes node_modules, .next, dist, .data, .env*, *.tsbuildinfo
├── package.json                    # Root npm workspaces manifest
├── package-lock.json               # Authoritative monorepo lockfile
├── tsconfig.base.json              # Shared TypeScript compiler options
├── vercel.json                     # Vercel Services single-domain config
├── DEPLOYMENT.md                   # Vercel deployment & demo limitations guide
└── README.md
```

---

## Workspace Configuration

Root `package.json` defines:
```json
"workspaces": ["apps/*", "packages/*"]
```

Workspace packages:
- `@genz/storefront` (`apps/storefront`) — depends on `@genz/shared: "1.0.0"` and `@genz/firebase: "1.0.0"`
- `@genz/admin` (`apps/admin`) — depends on `@genz/shared: "1.0.0"` and `@genz/firebase: "1.0.0"`
- `@genz/firebase` (`packages/firebase`) — depends on `@genz/shared: "1.0.0"`
- `@genz/shared` (`packages/shared`) — depends on `zod`

Both `@genz/shared` and `@genz/firebase` expose `./src/index.ts` in `main`, `types`, and `exports["."]` and are listed in `transpilePackages: ["@genz/shared", "@genz/firebase"]` in both Next.js configs. This allows Vercel to build either service directly from source without requiring pre-built `dist/` artifacts.

---

## Development & Build Commands

```bash
# Install all workspace dependencies cleanly
npm ci

# Start both apps locally (Storefront :3000, Admin :3001/admin, also proxied at :3000/admin)
npm run dev

# Type-check all workspaces
npm run typecheck

# Build individual apps
npm run build --workspace=@genz/storefront
npm run build --workspace=@genz/admin

# Full monorepo build
npm run build
```

---

## Vercel Deployment

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for full single-domain Vercel Services deployment steps, environment variables, and demo mode limitations.
