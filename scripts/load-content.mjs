// Puts the content types, the starter texts and their pictures into the
// database of this computer. Usage: pnpm content:local [folder]
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const state = process.argv[2] ?? ".cloudflare/state";
const config = "migrations/local.wrangler.json";
const work = mkdtempSync(join(tmpdir(), "royalcore-"));

function run(...args) {
  const { status, stdout, stderr } = spawnSync("pnpm", ["exec", ...args], {
    encoding: "utf8",
    env: { ...process.env, CI: "true" },
  });
  if (status !== 0) {
    console.error(stdout, stderr);
    process.exit(1);
  }
}
const local = ["--local", "--persist-to", state, "-c", config];

try {
  run("wrangler", "d1", "migrations", "apply", "DB", ...local);
  const folder = join(state, "v3/d1/miniflare-D1DatabaseObject");
  const file = readdirSync(folder).find((name) =>
    /^\w{64}\.sqlite$/.test(name),
  );
  const pictures = join(work, "pictures");
  for (const seed of ["seed/seed.json", "seed/content.json"]) {
    run(
      ...["emdash", "seed", seed, "-d", join(folder, file)],
      ...["--on-conflict", "skip", "--uploads-dir", pictures],
    );
  }

  const files = readdirSync(pictures).map((key) => {
    const bytes = readFileSync(join(pictures, key));
    return {
      key,
      value: bytes.toString("base64"),
      base64: true,
      metadata: {
        contentType: "image/webp",
        size: bytes.length,
        uploaded: new Date().toISOString(),
      },
    };
  });
  if (files.length > 0) {
    const list = join(work, "pictures.json");
    writeFileSync(list, JSON.stringify(files));
    run("wrangler", "kv", "bulk", "put", list, "--binding", "MEDIA", ...local);
  }
  console.log(`Loaded the starter content and ${files.length} pictures.`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
