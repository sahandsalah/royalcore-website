// Runs the browser tests against a real build with a new, empty database.
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";

rmSync(".cloudflare/e2e-state", { recursive: true, force: true });
const result = spawnSync(
  "pnpm",
  ["exec", "playwright", "test", "--trace", "off", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: { ...process.env, RC_STATE_DIR: ".cloudflare/e2e-state" },
  },
);
process.exit(result.status ?? 1);
