import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL("../public/mandara-cloud.jpg", import.meta.url));
const out = fileURLToPath(new URL("../public/mandara-cloud.png", import.meta.url));
const outFlip = fileURLToPath(new URL("../public/mandara-cloud-right.png", import.meta.url));

const { data, info } = await sharp(src)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

for (let i = 0; i < data.length; i += 4) {
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  const light = r > 232 && g > 226 && b > 210;
  const flat = Math.max(r, g, b) - Math.min(r, g, b) < 28;
  if (light && flat) data[i + 3] = 0;
}

const png = await sharp(data, {
  raw: { width: info.width, height: info.height, channels: 4 },
})
  .png()
  .toBuffer();

writeFileSync(out, png);
writeFileSync(outFlip, await sharp(png).flip(true).toBuffer());
console.log("wrote", out, outFlip);