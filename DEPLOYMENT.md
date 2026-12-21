# GENZ POSTERS — Single-App Vercel Deployment Guide

## Architecture Overview

This project is a **standard single Next.js App Router application** deployed under **one Vercel project** and **one public domain**:

- **Customer Storefront (`src/app/(storefront)/...`)**: Served at `/`, `/posters`, `/stickers`, `/customize/*`, `/cart`, `/checkout`, `/policies`, `/contact`, `/track-order`.
- **Protected Admin Portal (`src/app/(admin)/admin/...`)**: Served at `/admin`, `/admin/login`, `/admin/products`, `/admin/settings`, etc., protected by [`src/middleware.ts`](./src/middleware.ts).
- **APIs (`src/app/api/...`)**:
  - Public/Storefront: `/api/orders`, `/api/settings/public`
  - Protected Admin: `/api/admin/auth/session`, `/api/admin/settings`, `/api/admin/settings/reset`

---

## Important: Demo Data & Serverless Limitations

Before connecting **Firebase Authentication**, **Firebase Firestore**, and **Cloudinary**:

1. **No Persistent Local Filesystem on Vercel**:
   - Vercel serverless functions run on a read-only bundle filesystem. Local `.data/store-settings.json` writes fall back to `/tmp/.data/store-settings.json` on Vercel (`VERCEL=1`), which is **ephemeral** per serverless instance and will **not** persist across deployments or cold starts.
   - Browser `localStorage` mock data (products, cart, orders, custom requests) is local to each visitor's browser.
2. **Real Customer Data Collection Disabled in Production Demo Mode**:
   - When `NODE_ENV === "production"` and `NEXT_PUBLIC_USE_MOCK_DATA !== "false"`, `/api/orders` returns `503` to prevent collecting real customer PII or orders without a persistent database.
3. **Production Admin Security**:
   - One-click Demo Login is **automatically disabled** in production builds (`NODE_ENV === "production"`).
   - Set `ADMIN_SESSION_SECRET` (random 32+ char string) and `ADMIN_ACCESS_PASSWORD` (until Firebase Auth is enabled) in Vercel Project Environment Variables.

---

## Required Environment Variables (Vercel Project Settings)

Set these in **Vercel Dashboard → Project → Settings → Environment Variables**:

| Variable | Value / Notes |
| --- | --- |
| `NEXT_PUBLIC_USE_MOCK_DATA` | `true` for Demo Preview; `false` once Firebase is connected |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain.vercel.app` (your production domain) |
| `NEXT_PUBLIC_ADMIN_URL` | `/admin/login` |
| `NEXT_PUBLIC_ADMIN_EMAILS` | Comma-separated admin emails (e.g. `owner@yourdomain.com`) |
| `ADMIN_SESSION_SECRET` | Long random secret for HMAC-signed `HttpOnly` admin session cookies |
| `ADMIN_ACCESS_PASSWORD` | Strong password required for `/admin/login` while in Demo Mode |

---

## Deployment Steps (Standard Next.js on Vercel)

1. Push your repository to GitHub (`git push origin main`).
2. Import the repository in [Vercel Dashboard](https://vercel.com/new).
3. Leave **Framework Preset** as `Next.js`, **Root Directory** as `.`, and **Build/Install Commands** at their defaults (`npm install` and `next build`).
4. Add the environment variables listed above.
5. Click **Deploy**.
