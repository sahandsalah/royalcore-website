import { defineConfig } from "vitest/config";

export default defineConfig({
  define: { __BUILD__: JSON.stringify("b1") },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
