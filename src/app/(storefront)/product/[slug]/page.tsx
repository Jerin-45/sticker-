import type { Metadata } from "next";
import { readPublicProductBySlugPersistent } from "@/lib/server/productsStore";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await readPublicProductBySlugPersistent(slug);

  if (!product) {
    return {
      title: "Product Not Found | GENZ POSTERS",
      description: "Explore wall posters and waterproof vinyl stickers at GENZ POSTERS.",
    };
  }

  return {
    title: `${product.title} | GENZ POSTERS`,
    description: `${product.subtitle}. ${product.materialSpec}. Available in ${product.availableSizes.join(", ")}.`,
    openGraph: {
      title: `${product.title} — GENZ POSTERS`,
      description: product.subtitle,
      images: product.images[0] ? [{ url: product.images[0] }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailClient slug={slug} />;
}
