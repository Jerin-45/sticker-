import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-xl ${className}`}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col space-y-3" aria-hidden="true">
      <Skeleton className="aspect-[3/4] w-full rounded-2xl" />
      <div className="space-y-2 px-0.5">
        <Skeleton className="h-3 w-20 rounded-md" />
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-4 w-3/5 rounded-md" />
          <Skeleton className="h-4 w-14 rounded-md" />
        </div>
        <Skeleton className="h-3 w-24 rounded-md" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7"
      role="status"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <ProductCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 grid lg:grid-cols-12 gap-10"
      role="status"
      aria-label="Loading product details"
    >
      <div className="lg:col-span-7">
        <Skeleton className="w-full h-[520px] rounded-2xl" />
      </div>
      <div className="lg:col-span-5 space-y-5">
        <Skeleton className="h-5 w-28 rounded-full" />
        <Skeleton className="h-10 w-4/5 rounded-xl" />
        <Skeleton className="h-4 w-3/5 rounded-md" />
        <Skeleton className="h-9 w-36 rounded-xl" />
        <div className="grid grid-cols-2 gap-3 pt-2">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}
