import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "demo",
    entrypoint: "./worker.ts",
    compatibilityDate: "2026-10-01",
  },
});
