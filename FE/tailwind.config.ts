import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          violet: {
            950: "#150B24",
            900: "#1E1035",
            800: "#4C1D95",
            700: "#5B21B6",
            DEFAULT: "#6D28D9", // Primary Electric Violet
            500: "#7C3AED",
            400: "#8B5CF6",
            300: "#A78BFA",
            200: "#C084FC",
            100: "#DDD6FE",
            50: "#F5F3FF",
          },
          cyan: {
            DEFAULT: "#2DD4BF", // Secondary Cyber Mint/Cyan Accent
            500: "#06B6D4",
            400: "#22D3EE",
            300: "#67E8F9",
            100: "#CCFBF1",
            50: "#F0FDFA",
          },
          dark: "#0F172A",
        },
        // Explicit design-system aliases
        "brand-violet-dark": "#1E1035",
        "brand-violet": "#6D28D9",
        "brand-purple-light": "#8B5CF6",
        "brand-purple-lilac": "#A78BFA",
        "brand-purple-glow": "#C084FC",
        "brand-purple-neon": "#E879F9",
        "brand-cyan": "#06B6D4",
        "brand-cyan-mint": "#2DD4BF",
        "brand-cyan-glow": "#99F6E4",
        "brand-cyan-ice": "#E0F2FE",
        "bg-canvas": "#F8FAFC",
        "bg-card": "#FFFFFF",
        "bg-dark-slate": "#0F172A",
        "bg-violet-soft": "#F5F3FF",
        "text-main": "#0F172A",
        "text-muted": "#526075",
        "border-light": "#E2E8F0",
        "border-violet": "#DDD6FE",
        "status-success": "#10B981",
        "status-warning": "#F59E0B",
        "status-danger": "#EF4444",
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        "glow-purple": "0 0 25px -5px rgba(124, 58, 237, 0.25)",
        "glow-cyan": "0 0 25px -5px rgba(45, 212, 191, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
