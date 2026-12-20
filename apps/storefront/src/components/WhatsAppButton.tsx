"use client";

import React from "react";
import { MessageCircle } from "lucide-react";

export function WhatsAppButton() {
  const message = encodeURIComponent(
    "Hey GENZ POSTERS! I'd love some help with a poster/sticker order."
  );

  return (
    <a
      href={`https://wa.me/919000012345?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with GENZ POSTERS on WhatsApp"
      className="fixed bottom-5 left-5 z-40 group inline-flex items-center gap-2.5 rounded-full bg-[#25D366] text-white px-4 py-3 shadow-elevated hover:bg-[#1EBE5D] active:scale-[0.98] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <MessageCircle className="w-5 h-5 fill-current shrink-0" />
      <span className="text-xs font-semibold tracking-tight hidden sm:inline">
        Chat on WhatsApp
      </span>
    </a>
  );
}
