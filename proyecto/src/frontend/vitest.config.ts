import { defineConfig } from "vitest/config"
import path from "path"

export default defineConfig({
  oxc: {
    jsx: {
      runtime: "automatic",
      importSource: "react",
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: true,
    include: [
      "../../tests/frontend/**/*.{test,spec}.{ts,tsx}",
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      // Tests viven en proyecto/tests/frontend/ (fuera de src/frontend/). Vite intenta
      // resolver bare imports desde la ubicación del test, donde no hay node_modules.
      // Apuntamos explícitamente al node_modules del frontend.
      "@testing-library/react": path.resolve(__dirname, "node_modules/@testing-library/react"),
      "@testing-library/jest-dom": path.resolve(__dirname, "node_modules/@testing-library/jest-dom"),
      "react/jsx-dev-runtime": path.resolve(__dirname, "node_modules/react/jsx-dev-runtime.js"),
      "react/jsx-runtime": path.resolve(__dirname, "node_modules/react/jsx-runtime.js"),
      react: path.resolve(__dirname, "node_modules/react"),
      "react-dom": path.resolve(__dirname, "node_modules/react-dom"),
      // Next.js — asegura que `next/navigation` y `next/link` resuelven a un identificador
      // estable (el CJS wrapper), para que `vi.mock("next/navigation")` intercepte.
      "next/navigation": path.resolve(__dirname, "node_modules/next/navigation.js"),
      "next/link": path.resolve(__dirname, "node_modules/next/link.js"),
    },
  },
  server: {
    fs: {
      // Allow access to files outside frontend/ (tests live in proyecto/tests/)
      allow: [path.resolve(__dirname, "../../..")],
    },
  },
})
