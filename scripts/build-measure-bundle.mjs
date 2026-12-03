import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { transformSync } from "esbuild";
import { fileURLToPath } from "node:url";

const outDir = fileURLToPath(new URL("../dist-measure", import.meta.url));
mkdirSync(outDir, { recursive: true });

const entry = fileURLToPath(new URL("../src/lib/card-narrative.ts", import.meta.url));
const result = transformSync(readFileSync(entry, "utf8"), {
  loader: "ts",
  format: "cjs",
  target: "node18",
});

writeFileSync(`${outDir}/card-narrative.cjs`, result.code);