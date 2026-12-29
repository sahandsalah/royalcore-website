// Runs the browser tests against a real build with a new, empty database.
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";

const state = ".cloudflare/e2e-state";
rmSync(state, { recursive: true, force: true });

for (const step of [
  ["migrations", "apply", "DB"],
  ["execute", "DB", "--file", "tests/e2e/inquiries.sql"],
]) {
  const { status, stdout, stderr } = spawnSync(
    "pnpm",
    [
      ...["exec", "wrangler", "d1", ...step, "--local"],
      ...["--persist-to", state, "-c", "migrations/local.wrangler.json"],
    ],
    { encoding: "utf8", env: { ...process.env, CI: "true" } },
  );
  if (status !== 0) {
    console.error(stdout, stderr);
    process.exit(1);
  }
}

const result = spawnSync(
  "pnpm",
  ["exec", "playwright", "test", "--trace", "off", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: { ...process.env, RC_STATE_DIR: state },
  },
);
process.exit(result.status ?? 1);
