import React from "react";
import Link from "next/link";

export function BrandMark({ dark = false }: { dark?: boolean }) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <span
        className={`relative flex h-9 w-9 items-center justify-center rounded-xl font-display font-bold text-sm tracking-tight transition-colors duration-200 ${
          dark
            ? "bg-surface text-primary"
            : "bg-primary text-background group-hover:bg-accent group-hover:text-primary"
        }`}
      >
        GZ
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-background" />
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
