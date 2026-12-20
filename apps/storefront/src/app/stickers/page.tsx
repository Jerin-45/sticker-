import React, { Suspense } from "react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { ProductGridSkeleton } from "@/components/ui";

export default function StickersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14">
          <ProductGridSkeleton count={8} />
        </div>
      }
    >
      <CatalogBrowser
        eyebrow="Waterproof UV Vinyl"
        title="Shop Vinyl Stickers"
        subtitle="Explore 10 weatherproof die-cut and holographic vinyl sticker packs built for laptops, helmets, bottles, and phone cases."
        lockedType="sticker"
      />
    </Suspense>
  );
}
