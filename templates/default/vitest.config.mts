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
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    server: { deps: { inline: [/convex/] } },
    env: {
      CONVEX_SITE_URL: "https://example.convex.site",
      BETTER_AUTH_SECRET: "nQ8vX2mK7pL4wZ9cR5tY1uB6hJ3fD0sA",
      EMAIL_FROM: "hi@example.com",
      REQUIRE_EMAIL_VERIFICATION: "true",
    },
  },
});
