import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "inverse-primary": "#c9c6c4",
        "secondary-fixed-dim": "#ffb59e",
        "on-secondary-container": "#762c12",
        "on-secondary": "#ffffff",
        "on-surface-variant": "#464742",
        "on-secondary-fixed": "#390b00",
        "surface-container-low": "#f6f4ea",
        "surface-container": "#f0eee4",
        "on-background": "#1b1c16",
        "on-tertiary-fixed": "#291800",
        "surface-container-lowest": "#ffffff",
        "status-gold": "#EDA100",
        "secondary": "#99462a",
        "on-primary-container": "#858382",
        "accent-terra": "#D97757",
        "on-secondary-fixed-variant": "#7a2f15",
        "outline": "#767872",
        "primary-fixed-dim": "#c9c6c4",
        "primary-fixed": "#e5e2e0",
        "on-tertiary-container": "#b27800",
        "on-error": "#ffffff",
        "primary": "#000000",
        "tertiary-fixed": "#ffddb1",
        "error": "#ba1a1a",
        "tertiary": "#000000",
        "surface-variant": "#e5e3d9",
        "surface-bright": "#fcf9ef",
        "ink-primary": "#141413",
        "background": "#fcf9ef",
        "surface-dim": "#dcdad0",
        "secondary-fixed": "#ffdbd0",
        "tertiary-container": "#291800",
        "on-surface": "#1b1c16",
        "tertiary-fixed-dim": "#ffba4a",
        "inverse-on-surface": "#f3f1e7",
        "on-primary-fixed-variant": "#474745",
        "inverse-surface": "#30312a",
        "outline-variant": "#c7c7c0",
        "on-tertiary-fixed-variant": "#624000",
        "surface-container-highest": "#e5e3d9",
        "surface-tint": "#5f5e5d",
        "on-error-container": "#93000a",
        "border-subtle": "rgba(20, 20, 19, 0.1)",
        "surface-container-high": "#eae8de",
        "paper-base": "#E8E6DC",
        "surface": "#fcf9ef",
        "on-tertiary": "#ffffff",
        "error-container": "#ffdad6",
        "primary-container": "#1c1c1a",
        "on-primary-fixed": "#1c1c1a",
        "on-primary": "#ffffff",
        "surface-warm": "#F2F0E8",
        "secondary-container": "#fe9572"
      },
      borderRadius: {
        "DEFAULT": "0.125rem",
        "lg": "0.25rem",
        "xl": "0.5rem",
        "full": "0.75rem"
      },
      spacing: {
        "gutter": "32px",
        "stack-sm": "12px",
        "margin-page": "64px",
        "container-max": "1440px",
        "stack-lg": "48px",
        "stack-md": "24px",
        "unit": "8px"
      },
      fontFamily: {
        "headline-md": ["Hanken Grotesk"],
        "data-lg": ["JetBrains Mono"],
        "body-lg": ["Hanken Grotesk"],
        "display-lg": ["Hanken Grotesk"],
        "body-md": ["Hanken Grotesk"],
        "data-sm": ["JetBrains Mono"],
        "label-caps": ["Hanken Grotesk"]
      }
    }
  },
  plugins: [require("@tailwindcss/forms"), require("@tailwindcss/container-queries")]
};

export default config;