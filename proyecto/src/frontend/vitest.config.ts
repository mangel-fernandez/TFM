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
    // El runner compartido de GitHub Actions (2 vCPU, sin caché caliente) es
    // notablemente más lento para trabajo JS que una máquina de desarrollo
    // moderna: dashboard-portfolio-cards.test.tsx (R-008.5/.6) superó el
    // testTimeout por defecto de Vitest (5000ms) solo en CI, nunca en local
    // (detectado 2026-07-16 en la primera corrida real de ci.yml). No es un
    // test roto ni lento de por sí — es margen insuficiente para hardware
    // más lento.
    testTimeout: 15000,
    include: [
      "../../tests/frontend/**/*.{test,spec}.{ts,tsx}",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["app/**", "components/**", "lib/**"],
      exclude: ["**/*.d.ts", "**/node_modules/**", "**/.next/**"],
    },
    // La instrumentación v8 añade contención de CPU suficiente para que,
    // corriendo los 31 ficheros en paralelo, algún waitFor de
    // portfolio-workspace.test.tsx falle de forma intermitente (~1/3 de las
    // veces) aunque el mismo test aislado o sin --coverage pase siempre.
    // Solo bajo --coverage se limita a un fork único (secuencial): quita la
    // contención a cambio de una corrida más lenta, aceptable porque no es
    // el comando que gatea cada commit (ese sigue siendo `vitest run` sin
    // cobertura, en paralelo, ya verificado estable en 216/216 repetidas veces).
    fileParallelism: !process.argv.includes("--coverage"),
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
