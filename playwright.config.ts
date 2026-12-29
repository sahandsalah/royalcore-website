import { defineConfig, devices } from "@playwright/test";

const PORT = 4410;

export default defineConfig({
  testDir: "tests/e2e",
  // The tests share one website and build on each other's content.
  workers: 1,
  timeout: 30_000,
  use: { baseURL: `http://localhost:${PORT}`, actionTimeout: 8_000 },
  projects: [{ name: "website", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec astro preview --mode test --ignore-lock --allowed-hosts test.example.com --port ${PORT}`,
    url: `http://localhost:${PORT}/en/`,
    timeout: 60_000,
  },
});
