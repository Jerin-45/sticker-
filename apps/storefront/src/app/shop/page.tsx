import React, { Suspense } from "react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { ProductGridSkeleton } from "@/components/ui";

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14">
          <ProductGridSkeleton count={8} />
        </div>
      }
    >
      <CatalogBrowser
        eyebrow="Complete Archive"
        title="Shop All Drops"
        subtitle="Browse all published posters, waterproof vinyl stickers, and curated combo wall packs. Multi-buy poster discounts apply automatically in your bag."
        showTypeTabs
      />
    </Suspense>
  );
}
