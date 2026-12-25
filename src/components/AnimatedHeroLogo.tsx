"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useStoreSettings } from "./SettingsProvider";

const LINE_TWO = ["P", "O", "S", "T", "E", "R", "S"];

export function AnimatedHeroLogo() {
  const settings = useStoreSettings();
  const prefersReducedMotion = useReducedMotion();
  const configuredLogo = settings.general.logoUrl?.trim();
  const [gifError, setGifError] = useState(false);

  // Use owner-supplied GIF/image from Admin Settings when configured
  const logoSrc = configuredLogo && !gifError ? configuredLogo : "";

  if (logoSrc) {
    return (
      <div className="flex flex-col items-center justify-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt={settings.general.storeName || "GENZ POSTERS"}
          onError={() => setGifError(true)}
          className="h-28 sm:h-36 md:h-44 w-auto max-w-full object-contain select-none"
        />
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center justify-center text-center select-none"
      aria-label={settings.general.storeName || "GENZ POSTERS"}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex justify-center"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/genz-logo.webp"
          alt="GENZ"
          width={1195}
          height={507}
          className="mx-auto block w-[280px] sm:w-[380px] lg:w-[480px] max-w-full h-auto object-contain"
        />
      </motion.div>

      <div className="mt-2 sm:mt-2.5 flex items-center justify-center gap-1 sm:gap-1.5">
        {LINE_TWO.map((letter, idx) => (
          <motion.span
            key={`l2-${idx}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: prefersReducedMotion ? 0 : 0.16 + idx * 0.05,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="font-display font-bold text-2xl sm:text-3xl md:text-4xl tracking-[0.18em] text-primary"
          >
            {letter}
          </motion.span>
        ))}
      </div>

      <motion.p
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.5 }}
        className="mt-2 text-xs sm:text-sm font-medium tracking-wide text-muted"
      >
        {settings.general.tagline || "Your Space. Your Vibe."}
      </motion.p>
    </div>
  );
}
