import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // Resolves the `@/*` alias from tsconfig.json so tests import the same way
  // the app does (e.g. `@/lib/buildPrompt`, `@/data/types`).
  plugins: [tsconfigPaths()],
  test: {
    environment: "node", // core logic is pure — no DOM needed
    include: ["tests/**/*.test.ts"],
    globals: true,
  },
});
