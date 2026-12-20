import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "../../packages/shared/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#111111",
        background: "#FAF9F6",
        surface: "#FFFFFF",
        accent: "#FF5722",
        "accent-hover": "#E64A19",
        secondary: "#E5E5E5",
        muted: "#6B6B6B",
        // Semantic aliases for backward compatibility
        canvas: "#FAF9F6",
        ink: "#111111",
        "ink-muted": "#6B6B6B",
        hairline: "#E5E5E5",
        vermilion: "#FF5722",
        "vermilion-dark": "#E64A19",
        obsidian: "#111111",
        charcoal: "#1A1A1A",
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Helvetica Neue"', "Arial", "sans-serif"],
        sans: ['"Inter"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        sm: "0.375rem",
        md: "0.625rem",
        lg: "0.875rem",
        xl: "1.125rem",
        "2xl": "1.5rem",
      },
      boxShadow: {
        subtle: "0 1px 2px rgba(17, 17, 17, 0.04), 0 4px 12px rgba(17, 17, 17, 0.04)",
        card: "0 8px 24px -8px rgba(17, 17, 17, 0.08)",
        elevated: "0 18px 40px -12px rgba(17, 17, 17, 0.14)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        marquee: "marquee 32s linear infinite",
        shimmer: "shimmer 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
