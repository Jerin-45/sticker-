import React from "react";

export type BadgeVariant = "default" | "accent" | "dark" | "outline" | "success" | "muted";

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  default: "bg-surface-subtle text-primary border border-secondary",
  accent: "bg-accent text-primary font-semibold",
  dark: "bg-primary text-background",
  outline: "bg-surface border border-secondary text-primary",
  success: "bg-accent text-primary font-semibold",
  muted: "bg-surface-subtle text-muted border border-secondary",
};

export function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${VARIANT_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
