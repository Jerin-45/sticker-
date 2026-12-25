import React from "react";
import Link from "next/link";

export function BrandMark({ dark = false }: { dark?: boolean }) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <span
        className={`relative flex h-9 w-9 items-center justify-center rounded-xl p-1 transition-transform duration-200 group-hover:scale-105 ${
          dark
            ? "bg-primary border border-surface/15"
            : "bg-primary"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/genz-logo.png"
          alt="GENZ POSTERS logo"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight text-sm sm:text-base uppercase whitespace-nowrap ${
            dark ? "text-surface" : "text-primary"
          }`}
        >
          GENZ POSTERS
        </span>
        <span
          className={`text-[9px] sm:text-[10px] tracking-wide mt-0.5 whitespace-nowrap ${
            dark ? "text-surface/65" : "text-muted"
          }`}
        >
          Your Space. Your Vibe.
        </span>
      </span>
    </Link>
  );
}
