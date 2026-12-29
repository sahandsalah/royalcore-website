import { defineConfig, devices } from "@playwright/test";

/** "empty" starts without content, "website" with the starter content. */
const suite = process.env["RC_SUITE"] ?? "empty";
const port = suite === "empty" ? 4410 : 4420;

export default defineConfig({
  testDir: `tests/e2e/${suite}`,
  outputDir: `test-results/${suite}`,
  // The tests of the empty website build on each other's content.
  workers: suite === "empty" ? 1 : 2,
  fullyParallel: suite !== "empty",
  timeout: 30_000,
  use: { baseURL: `http://localhost:${port}`, actionTimeout: 8_000 },
  projects: [{ name: suite, use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec astro preview --mode test --ignore-lock --allowed-hosts test.example.com --port ${port}`,
    url: `http://localhost:${port}/en/`,
    timeout: 60_000,
  },
});
