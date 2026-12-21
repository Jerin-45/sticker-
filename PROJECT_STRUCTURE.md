# GENZ POSTERS — Project Structure

```
d:\sticker\
├── public/                             # Static SVG/image assets served at /images/*
├── scripts/
│   └── generate-assets.mjs             # SVG demo artwork generator
├── src/
│   ├── app/
│   │   ├── globals.css                 # Tailwind base + shared storefront/admin theme tokens
│   │   ├── layout.tsx                  # Root HTML/body shell + Google Fonts
│   │   ├── (storefront)/               # Customer Storefront Route Group (/)
│   │   │   ├── layout.tsx              # Storefront providers, Navbar, Footer, CartDrawer, WhatsAppButton
│   │   │   ├── page.tsx                # Homepage
│   │   │   ├── posters/                # Poster collection
│   │   │   ├── stickers/               # Sticker collection
│   │   │   ├── customize/              # Custom poster & sticker studio
│   │   │   ├── cart/                   # Shopping cart
│   │   │   ├── checkout/               # Checkout
│   │   │   ├── product/[slug]/         # Dynamic product details
│   │   │   ├── policies/               # Store policies
│   │   │   ├── contact/                # Contact & bulk inquiries
│   │   │   ├── track-order/            # Order tracking
│   │   │   ├── custom-pay/[id]/        # Custom request payment link
│   │   │   ├── account/                # Customer account
│   │   │   └── about/                  # About page
│   │   ├── (admin)/admin/              # Protected Admin Route Group (/admin)
│   │   │   ├── layout.tsx              # AdminShell layout
│   │   │   ├── page.tsx                # Admin dashboard overview
│   │   │   ├── login/                  # Admin login (/admin/login)
│   │   │   ├── products/               # Product list, /new, /[id]/edit
│   │   │   ├── settings/               # 11-tab Business Settings
│   │   │   ├── categories/             # Category management
│   │   │   ├── custom-requests/        # Custom print approval workflow
│   │   │   ├── orders/                 # Order management
│   │   │   ├── payments/               # Payment verification
│   │   │   ├── customers/              # Customer list
│   │   │   ├── coupons/ & offers/      # Discounts & coupons
│   │   │   ├── inventory/              # Stock management
│   │   │   └── reports/                # Revenue & profit reports
│   │   └── api/
│   │       ├── orders/                 # Storefront order validation & creation
│   │       ├── settings/public/        # Public-safe store settings endpoint
│   │       └── admin/                  # Protected admin APIs (/api/admin/auth/session, /settings, /settings/reset)
│   ├── components/
│   │   ├── admin/                      # AdminShell, ProductEditorForm, settings/* tabs
│   │   ├── custom/                     # Custom print upload/cropper controls
│   │   ├── ui/                         # Reusable design system primitives
│   │   └── ...                         # Navbar, Footer, CartProvider, SettingsProvider, ProductCard, etc.
│   ├── lib/
│   │   ├── shared/                     # Types, Zod validation, pricing/DPI utilities, demo seed
│   │   ├── firebase/                   # Swappable Mock / Firestore services & Cloudinary helpers
│   │   ├── admin/                      # authGuard & path helpers
│   │   └── server/                     # Server-only session cookie & settingsStore
│   └── middleware.ts                   # Enforces admin session cookie on /admin* and /api/admin/*
├── next.config.ts
├── package.json
├── package-lock.json
├── tailwind.config.ts
├── tsconfig.base.json
└── tsconfig.json
```
