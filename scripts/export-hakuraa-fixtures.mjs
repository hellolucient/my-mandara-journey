/**
 * Pull Dinda + Putri production stories from preview and write fixture JSON + photo files.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const baseUrl = (
  process.env.PREVIEW_BASE_URL ??
  "https://my-mandara-journey-git-cursor-owner-im-62d3c2-lucients-projects.vercel.app"
).replace(/\/$/, "");
const share = process.env.PREVIEW_SHARE_QUERY ?? "_vercel_share=1a1rqyutEBbYGNGJ7eQ0FioA4wtac84G";
const q = share ? `?${share}` : "";

const IDS = {
  dinda: "080a0f06-1685-4084-9974-9980623a66e5",
  putri: "9699b92c-9e0a-4c05-ade7-6eff82ff8c6c",
};

const outJson = path.join("src", "fixtures", "hakuraa-manager-card-text.json");
const photoDir = path.join("public", "fixtures", "hakuraa");

async function extractStory(page, id, slug) {
  const root = page.locator(`#real-B-${id}`);
  await root.waitFor({ state: "visible", timeout: 60_000 });
  const sheet = root.locator(".a5-sheet");
  const quote =
    (await sheet
      .locator("blockquote")
      .first()
      .textContent({ timeout: 5000 })
      .catch(() => null)) ?? "";
  const goal =
    (await sheet
      .locator("[data-card-identity] p.text-\\[12px\\]")
      .filter({ hasText: /./ })
      .last()
      .textContent({ timeout: 3000 })
      .catch(() => "")) ?? "";
  const narrative = await sheet.locator("[data-card-narrative]").innerText();
  const name = await sheet.locator("[data-card-identity] h2").textContent();
  await page.waitForTimeout(1500);
  const imgs = await sheet.locator("[data-b-left-col] img[src^='data:image']").all();
  const photoSrcs = [];
  for (let i = 0; i < imgs.length; i++) {
    const src = await imgs[i].getAttribute("src");
    if (src?.startsWith("data:image")) photoSrcs.push(src);
  }
  const paths = [];
  let n = 0;
  for (const src of photoSrcs.slice(0, 2)) {
    const m = /^data:image\/(\w+);base64,(.+)$/.exec(src);
    if (!m) continue;
    const ext = m[1] === "jpeg" ? "jpg" : m[1];
    const rel = `fixtures/hakuraa/${slug}-${++n}.${ext}`;
    await writeFile(path.join("public", rel), Buffer.from(m[2], "base64"));
    paths.push(`/${rel}`);
  }
  return {
    name: (name ?? "").trim(),
    quote: (quote ?? "").replace(/^[“"]|[”"]$/g, "").trim(),
    goal: (goal ?? "").trim(),
    narrative: (narrative ?? "").trim(),
    photos: paths,
  };
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${baseUrl}/card-layout-preview/real?layout=B&ids=${IDS.dinda},${IDS.putri}${q ? `&${share}` : ""}`, {
  waitUntil: "networkidle",
  timeout: 120_000,
});
await page.evaluate(() => document.fonts?.ready);
await mkdir(photoDir, { recursive: true });
await mkdir(path.dirname(outJson), { recursive: true });

const dinda = await extractStory(page, IDS.dinda, "dinda");
const putri = await extractStory(page, IDS.putri, "putri");

const goalDinda =
  "Built my 1-bedroom Bali villa with rooftop pool — now listed on Airbnb.";
const goalPutri = "Own a boarding house with laundry and a minimarket nearby.";

dinda.goal = goalDinda.slice(0, 88);
dinda.narrative = dinda.narrative.replace(/\n\nKeep…$/, "").trim();
if (dinda.narrative.length > 1131) dinda.narrative = dinda.narrative.slice(0, 1131).trim();

const putriQuote =
  "Joining Mandara Spa was something I never thought I'd ever do, but now it's one of my goals.";
putri.quote = putriQuote.slice(0, 132);
putri.goal = goalPutri.slice(0, 88);
if (putri.narrative.length > 1131) putri.narrative = putri.narrative.slice(0, 1131).trim();

const payload = { dinda, putri };

await writeFile(outJson, JSON.stringify(payload, null, 2), "utf8");
console.log("Wrote", outJson, {
  dindaPhotos: dinda.photos.length,
  putriPhotos: putri.photos.length,
  dindaQuoteLen: dinda.quote.length,
  dindaStoryLen: dinda.narrative.length,
});
await browser.close();