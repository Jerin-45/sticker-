import React, { Suspense } from "react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { ProductGridSkeleton } from "@/components/ui";

export default function PostersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14">
          <ProductGridSkeleton count={8} />
        </div>
      }
    >
      <CatalogBrowser
        eyebrow="300 GSM Archival Matte"
        title="Shop Wall Posters"
        subtitle="Explore 20 curated demo wall posters across Anime, Cars and Bikes, Movies, Music, Sports, Motivation, Gaming, and Aesthetic collections."
        lockedType="poster"
      />
    </Suspense>
  );
}
