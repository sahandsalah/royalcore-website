import { bindings, defineConfig, exports, triggers } from "cf/config";

/** "production" is the live website. Every other mode is the locked test website. */
export default defineConfig(({ mode }) => {
  const live = mode === "production";
  const name = live ? "royalcore-website" : "royalcore-website-test";

  return {
    worker: {
      name,
      compatibilityDate: "2026-02-24",
      compatibilityFlags: ["nodejs_compat"],
      entrypoint: "./src/worker.ts",
      triggers: [triggers.scheduled({ schedule: "* * * * *" })],
      env: {
        SITE_MODE: bindings.text(live ? "live" : "test"),
        DB: bindings.d1({ name }),
        MEDIA: bindings.r2({ name: `${name}-media` }),
        EMDASH_ROOMS: bindings.durableObject({
          worker: name,
          exportName: "EmDashRoom",
        }),
      },
      exports: { EmDashRoom: exports.durableObject({ storage: "sqlite" }) },
    },
  };
});
