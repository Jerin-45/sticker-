"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { formatPhoneForWaMe } from "@/lib/shared";
import { useStoreSettings } from "./SettingsProvider";

export function WhatsAppButton() {
  const pathname = usePathname();
  const settings = useStoreSettings();

  if (!settings.storefront.whatsappButtonEnabled || !settings.contact.whatsappNumber.trim()) {
    return null;
  }

  // On product detail pages and /build-pack, raise the floating WhatsApp button above
  // the sticky bottom bar so it never overlaps price or Add to Cart controls.
  const isProductPage = pathname.startsWith("/product/");
  const isBuildPackPage = pathname.startsWith("/build-pack");
  const waPhone = formatPhoneForWaMe(settings.contact.whatsappNumber);

  const message = encodeURIComponent(
    `Hey ${settings.general.storeName}! I'd love some help with a poster/sticker order.`
  );

  return (
    <a
      href={`https://wa.me/${waPhone}?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label={`Chat with ${settings.general.storeName} on WhatsApp`}
      style={
        isBuildPackPage
          ? { bottom: "calc(var(--pack-sticky-bar-h, 112px) + 12px)" }
          : undefined
      }
      className={`fixed left-3 sm:left-5 z-40 group inline-flex items-center gap-2 rounded-full bg-primary text-background border border-primary px-3 sm:px-4 py-2.5 sm:py-3 min-h-[44px] min-w-[44px] shadow-elevated hover:bg-accent hover:text-primary hover:border-accent active:scale-[0.98] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        isBuildPackPage
          ? ""
          : isProductPage
            ? "bottom-[84px] md:bottom-6"
            : "bottom-[max(1rem,env(safe-area-inset-bottom))]"
      }`}
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="text-xs font-semibold tracking-tight hidden sm:inline">
        Chat on WhatsApp
      </span>
    </a>
  );
}
