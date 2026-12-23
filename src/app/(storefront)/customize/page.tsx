import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { UnifiedPosterEditor } from "@/components/custom/UnifiedPosterEditor";

export default async function CustomizePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const params = await searchParams;
  if (params?.type === "sticker") {
    redirect("/customize/sticker");
  }

  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl p-8 text-sm text-muted">Loading studio...</div>}>
      <UnifiedPosterEditor />
    </Suspense>
  );
}
