/**
 * Legacy entrypoint — delegates to preview-manager-e2e.mjs (auth-aware captures).
 */
import { spawnSync } from "node:child_process";

const baseUrl = process.env.SCREENSHOT_BASE_URL ?? process.env.PREVIEW_BASE_URL ?? "http://127.0.0.1:3000";
const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/cursor/stores/self/artifacts";

const env = {
  ...process.env,
  PREVIEW_BASE_URL: baseUrl,
  SCREENSHOT_OUT_DIR: outDir,
  ...(process.env.DATABASE_URL ? {} : { MANDARA_USE_PGLITE_RESET: process.env.MANDARA_USE_PGLITE_RESET ?? "1" }),
};

const r = spawnSync("node", ["scripts/preview-manager-e2e.mjs"], { env, stdio: "inherit" });
if (r.status === 0) console.log(`Screenshots in ${outDir}`);
process.exit(r.status ?? 1);