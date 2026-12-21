# GENZ POSTERS — Single-Domain Vercel Services Deployment Guide

## Architecture Overview

This monorepo deploys **both** Next.js applications under **one Vercel project** and **one public domain** using the current Vercel `services` configuration in [`vercel.json`](./vercel.json):

- **Storefront (`apps/storefront`)**: Served at `/` and all public routes (`/posters`, `/stickers`, `/customize/*`, `/cart`, `/checkout`, `/policies`, `/contact`, etc.).
- **Admin Portal (`apps/admin`)**: Configured with `basePath: "/admin"` in [`apps/admin/next.config.ts`](./apps/admin/next.config.ts) and mounted at `/admin` (`/admin/login`, `/admin/settings`, `/admin/products`, `/admin/api/*`).

### Top-Level Routing (`vercel.json`)
- `/admin` → `admin` service (`/admin`)
- `/admin/:path*` → `admin` service (`/admin/:path*`)
- `/(.*)` → `storefront` service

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

## Deployment Steps

### Option A: Git Integration (Recommended)
1. Push your repository to GitHub (`git push origin main`).
2. Open [Vercel Dashboard](https://vercel.com/new) and import the repository.
3. Keep the **Root Directory** at `.` (monorepo root) so Vercel reads `vercel.json` and npm workspaces (`apps/*`, `packages/*`).
4. Add the environment variables listed above.
5. Click **Deploy**.

### Option B: Vercel CLI
1. Install Vercel CLI: `npm i -g vercel`
2. Authenticate: `vercel login`
3. Link project from repo root: `vercel link`
4. Deploy preview: `vercel`
5. Deploy production: `vercel --prod`

---

## Remaining Production Blockers (Next Integration Phase)
1. **Firebase Firestore & Admin SDK**: Replace local mock/ephemeral `/tmp` storage with Firestore collections and server-side transactions for orders, products, custom requests, and `StoreSettings`.
2. **Firebase Authentication**: Replace `ADMIN_ACCESS_PASSWORD` with Firebase ID token verification + custom admin claims.
3. **Cloudinary**: Configure `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for persistent product and private custom print image uploads.
4. **WhatsApp Business Cloud API & Payment Gateway**: Connect `NEXT_PUBLIC_WHATSAPP_WEBHOOK_URL` and verified UPI/Razorpay webhooks.
