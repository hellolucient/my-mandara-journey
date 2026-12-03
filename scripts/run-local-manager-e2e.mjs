/**
 * Orchestrate local manager E2E: stop Next, PGlite reset, start, capture, final reset.
 */
import { spawn, spawnSync } from "node:child_process";

function run(cmd, args, env = process.env, allowFail = false) {
  const r = spawnSync(cmd, args, { stdio: "inherit", env, cwd: process.cwd() });
  if (r.status !== 0 && !allowFail) throw new Error(`${cmd} ${args.join(" ")} exited ${r.status}`);
}

spawnSync("pkill", ["-f", "next-server"]);
await new Promise((r) => setTimeout(r, 2000));
spawnSync("rm", ["-rf", "data/local.db"], { cwd: process.cwd() });
run("node", ["scripts/reset-hakuraa-test-manager.mjs"], { ...process.env, MANDARA_USE_PGLITE_RESET: "1" });

const server = spawn("npm", ["run", "start"], {
  env: { ...process.env, MANDARA_OWNER_PASSWORD: process.env.MANDARA_OWNER_PASSWORD ?? "preview-owner-8" },
  stdio: "inherit",
  detached: true,
});
await new Promise((r) => setTimeout(r, 6000));

try {
  run("node", ["scripts/preview-manager-e2e.mjs"], {
    ...process.env,
    MANDARA_USE_PGLITE_RESET: "0",
    MANDARA_OWNER_PASSWORD: process.env.MANDARA_OWNER_PASSWORD ?? "preview-owner-8",
    SCREENSHOT_OUT_DIR: process.env.SCREENSHOT_OUT_DIR ?? "/cursor/stores/self/artifacts",
  });
} finally {
  process.kill(-server.pid, "SIGTERM");
  await new Promise((r) => setTimeout(r, 2000));
  try {
    run("node", ["scripts/reset-hakuraa-test-manager.mjs"], { ...process.env, MANDARA_USE_PGLITE_RESET: "1" });
  } catch {
    console.warn("Final PGlite reset skipped (stop Next.js and run reset-hakuraa manually if needed)");
  }
}