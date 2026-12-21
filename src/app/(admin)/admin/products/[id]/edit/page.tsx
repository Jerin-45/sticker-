"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getServices } from "@/lib/firebase";
import type { Product } from "@/lib/shared";
import { ProductEditorForm } from "@/components/admin/ProductEditorForm";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getServices()
      .products.getProductById(id)
      .then(setProduct)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="py-20 text-center text-xs font-medium text-[#6B6B6B]">
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="py-20 text-center space-y-3">
        <h1 className="font-display font-bold text-2xl">Product not found</h1>
        <Link href="/admin/products" className="text-xs font-semibold text-[#FF5722] underline">
          Back to Products
        </Link>
      </div>
    );
  }

  return <ProductEditorForm existing={product} />;
}
