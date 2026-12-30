import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  accountId: "c6fd681ddc0ae260b7dfef5e14568796",
  worker: {
    name: "rollroll-umami-proxy",
    entrypoint,
    compatibilityDate: "2026-12-29",
    domains: ["pulse.rollroll.me"],
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true },
    },
  },
});
