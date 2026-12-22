export type ButtonVariant = "primary" | "dark" | "secondary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-primary font-semibold hover:bg-accent-hover active:scale-[0.99] shadow-subtle",
  dark: "bg-primary text-background hover:bg-primary/90 active:scale-[0.99] shadow-subtle",
  secondary:
    "bg-secondary text-primary hover:bg-secondary/80 active:scale-[0.99]",
  outline:
    "border border-primary/20 bg-surface text-primary hover:border-primary hover:bg-surface-subtle active:scale-[0.99]",
  ghost: "bg-transparent text-primary hover:bg-secondary/50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs gap-1.5 rounded-lg",
  md: "h-11 px-5 text-sm gap-2 rounded-xl",
  lg: "h-12 px-7 text-sm gap-2.5 rounded-xl",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}) {
  return [
    "inline-flex items-center justify-center font-medium tracking-tight transition-all duration-200 select-none disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}
