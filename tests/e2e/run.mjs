// Runs the browser tests against a real build, on two new databases at the
// same time: an empty one and one with the starter content.
// Usage: pnpm test:e2e [empty|website] [filter]
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";

const suites = ["empty", "website"];
const args = process.argv.slice(2);
const chosen = suites.includes(args[0]) ? [args.shift()] : suites;

const run = (command, commandArgs, env = {}) =>
  new Promise((resolve) => {
    const child = spawn(command, commandArgs, {
      env: { ...process.env, ...env },
    });
    let output = "";
    child.stdout.on("data", (data) => (output += data));
    child.stderr.on("data", (data) => (output += data));
    child.on("close", (status) => resolve({ status, output }));
  });

async function prepare(suite, state) {
  const load = ["scripts/load-content.mjs", state];
  if (suite === "website") return run("node", load);
  const local = ["--local", "--persist-to", state];
  const wrangler = (...step) =>
    run(
      "pnpm",
      [
        ...["exec", "wrangler", "d1", ...step, ...local],
        ...["-c", "migrations/local.wrangler.json"],
      ],
      { CI: "true" },
    );
  const migrated = await wrangler("migrations", "apply", "DB");
  return migrated.status === 0
    ? wrangler("execute", "DB", "--file", "tests/e2e/empty/inquiries.sql")
    : migrated;
}

const results = await Promise.all(
  chosen.map(async (suite) => {
    const state = `.cloudflare/e2e-${suite}`;
    rmSync(state, { recursive: true, force: true });
    const prepared = await prepare(suite, state);
    if (prepared.status !== 0) return prepared;
    return run(
      "pnpm",
      ["exec", "playwright", "test", "--trace", "off", ...args],
      { RC_STATE_DIR: state, RC_SUITE: suite },
    );
  }),
);
for (const { output } of results) console.log(output);
process.exit(results.every(({ status }) => status === 0) ? 0 : 1);
