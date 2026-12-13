import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/convex\//, replacement: at("./convex/") },
      { find: /^@\//, replacement: at("./src/") },
    ],
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
