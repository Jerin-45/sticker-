"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useStoreSettings } from "./SettingsProvider";

const LINE_ONE = ["G", "E", "N", "Z"];
const LINE_TWO = ["P", "O", "S", "T", "E", "R", "S"];

export function AnimatedHeroLogo() {
  const settings = useStoreSettings();
  const prefersReducedMotion = useReducedMotion();
  const configuredLogo = settings.general.logoUrl?.trim();
  const [gifError, setGifError] = useState(false);

  // Use owner-supplied GIF/image from Admin Settings or /images/genz-logo.gif if present
  const logoSrc = configuredLogo || (!gifError ? "/images/genz-logo.gif" : "");

  if (logoSrc) {
    return (
      <div className="flex flex-col items-center justify-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt={settings.general.storeName || "GENZ POSTERS"}
          onError={() => {
            if (!configuredLogo) setGifError(true);
          }}
          className="h-28 sm:h-36 md:h-44 w-auto max-w-full object-contain select-none"
        />
      </div>
    );
  }

  // Sequential letter-by-letter animation fallback matching the owner's brand animation
  return (
    <div
      className="flex flex-col items-center justify-center text-center select-none"
      aria-label={settings.general.storeName || "GENZ POSTERS"}
    >
      <div className="flex items-center justify-center gap-1.5 sm:gap-2.5">
        {LINE_ONE.map((letter, idx) => (
          <motion.span
            key={`l1-${idx}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 0.35,
              delay: prefersReducedMotion ? 0 : idx * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="inline-flex h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 items-center justify-center rounded-2xl bg-primary text-accent font-display font-extrabold text-2xl sm:text-4xl md:text-5xl tracking-tight shadow-card"
          >
            {letter}
          </motion.span>
        ))}
      </div>

      <div className="mt-3 sm:mt-4 flex items-center justify-center gap-1 sm:gap-1.5">
        {LINE_TWO.map((letter, idx) => (
          <motion.span
            key={`l2-${idx}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: prefersReducedMotion ? 0 : 0.34 + idx * 0.06,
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
        transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.78 }}
        className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-muted"
      >
        {settings.general.tagline || "Your Space. Your Vibe."}
      </motion.p>
    </div>
  );
}
