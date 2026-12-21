import { bindings, defineConfig, exports, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "baruch-portfolio",
    compatibilityDate: "2026-08-04",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./src/worker.ts",
    domains: ["baruch-cerna.dev", "www.baruch-cerna.dev"],
    // Workers Free plan: keep CPU limits and LOADER (sandboxed plugins) disabled.
    triggers: [
      triggers.scheduled({
        schedule: "* * * * *",
      }),
    ],
    env: {
      EMDASH_SITE_URL: bindings.text("https://baruch-cerna.dev"),
      TURNSTILE_HOSTNAMES: bindings.text("baruch-cerna.dev"),
      DB: bindings.d1({
        name: "baruch-portfolio-db",
      }),
      MEDIA: bindings.r2({
        name: "baruch-portfolio-media",
      }),
      EMDASH_ROOMS: bindings.durableObject({
        worker: "baruch-portfolio",
        exportName: "EmDashRoom",
      }),
      EMAIL: bindings.sendEmail({
        destinationAddress: "baruchalan3@gmail.com",
      }),
      // Sandboxed plugins require Worker Loader (Workers Paid). Uncomment only if upgrading:
      // LOADER: bindings.workerLoader(),
    },
    exports: {
      EmDashRoom: exports.durableObject({
        storage: "sqlite",
      }),
    },
  },
});
