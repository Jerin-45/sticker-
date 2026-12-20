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
        canvas: "#F6F4EF",
        surface: "#FFFFFF",
        ink: "#0E0E0E",
        "ink-muted": "#5C5852",
        hairline: "#DCD8CE",
        vermilion: "#FF3B1D",
        lime: "#C8FF00",
        obsidian: "#0E0E0E",
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Helvetica Neue"', "Arial", "sans-serif"],
        sans: ['"Inter"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
