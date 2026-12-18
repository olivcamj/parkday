import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Understand the "@/..." import shortcut from tsconfig.json, the same way Next.js does.
    tsconfigPaths: true,
  },
});
