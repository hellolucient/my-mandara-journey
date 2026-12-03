/**
 * Combined PDF of all desk export cards (production). Waits for every img decode/complete.
 */
import { chromium } from "playwright";
import { jsPDF } from "jspdf";
import { writeFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const base = process.env.CARD_CAPTURE_BASE ?? "https://my-mandara-journey.vercel.app";
const artifactPath = "/opt/cursor/artifacts/Hakuraa-Huraa-cards.pdf";
const storePath = "/cursor/stores/self/Hakuraa-Huraa-cards.pdf";

const SHEET_W = 210;
const SHEET_H = 148;

async function waitForCardImages(page, selector) {
  return page.evaluate(async (sel) => {
    const root = document.querySelector(sel);
    if (!root) return { error: "missing root", total: 0, images: [] };

    async function waitOne(img, timeoutMs) {
      img.loading = "eager";
      if (img.complete && img.naturalWidth > 0) {
        await img.decode?.().catch(() => undefined);
        return;
      }
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          cleanup();
          reject(new Error(`timeout ${img.src}`));
        }, timeoutMs);
        const cleanup = () => {
          clearTimeout(timer);
          img.removeEventListener("load", onLoad);
          img.removeEventListener("error", onErr);
        };
        const onLoad = () => {
          cleanup();
          resolve();
        };
        const onErr = () => {
          cleanup();
          reject(new Error(`failed ${img.src}`));
        };
        img.addEventListener("load", onLoad);
        img.addEventListener("error", onErr);
        const src = img.getAttribute("src");
        if (src && !img.complete) img.src = src;
      });
      await img.decode?.().catch(() => undefined);
    }

    const images = [...root.querySelectorAll("img")];
    const rows = [];
    for (const img of images) {
      let ok = true;
      let err = "";
      try {
        await waitOne(img, 120_000);
        if (img.naturalWidth === 0) throw new Error("zero width");
      } catch (e) {
        ok = false;
        err = e instanceof Error ? e.message : String(e);
      }
      rows.push({
        ok,
        err,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        src: img.src || "",
        isCloud: (img.src || "").includes("mandara-cloud"),
      });
    }
    await document.fonts?.ready;
    return { total: images.length, images: rows };
  }, selector);
}

async function main() {
  await mkdir(dirname(artifactPath), { recursive: true }).catch(() => undefined);
  await mkdir(dirname(storePath), { recursive: true }).catch(() => undefined);

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: Math.ceil((210 * 96) / 25.4) + 40, height: Math.ceil((148 * 96) / 25.4) + 40 },
  });

  const url = `${base}/card-layout-preview/export-all`;
  await page.goto(url, { waitUntil: "networkidle", timeout: 300_000 });
  await page.waitForSelector('[id^="card-export-"]', { state: "attached", timeout: 120_000 });

  const cards = await page.$$eval('[id^="card-export-"]', (nodes) =>
    nodes.map((el) => ({
      id: el.id.replace("card-export-", ""),
      name: el.getAttribute("data-card-capture-name") ?? el.id,
    })),
  );

  await page.evaluate(() => {
    const host =
      document.querySelector("[data-export-offscreen]") ??
      document.querySelector('[id^="card-export-"]')?.parentElement;
    if (host instanceof HTMLElement) {
      host.style.position = "fixed";
      host.style.left = "0";
      host.style.top = "0";
      host.style.opacity = "0.01";
      host.style.zIndex = "1";
      host.style.pointerEvents = "none";
    }
  });

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" });
  const pageReports = [];

  for (let i = 0; i < cards.length; i++) {
    const { id, name } = cards[i];
    const sel = `#card-export-${id}`;
    const imageReport = await waitForCardImages(page, sel);
    const clip = await page.locator(sel).screenshot({ type: "png" });
    if (i > 0) pdf.addPage("a5", "landscape");
    pdf.addImage(clip.toString("base64"), "PNG", 0, 0, SHEET_W, SHEET_H);

    const photoImgs = (imageReport.images ?? []).filter((row) => !row.isCloud);
    const clouds = (imageReport.images ?? []).filter((row) => row.isCloud);
    pageReports.push({
      page: i + 1,
      id,
      name,
      imageCount: imageReport.total,
      photos: photoImgs,
      clouds,
      allOk: (imageReport.images ?? []).every((row) => row.ok),
    });
  }

  const pdfBytes = Buffer.from(pdf.output("arraybuffer"));
  writeFileSync(artifactPath, pdfBytes);
  writeFileSync(storePath, pdfBytes);

  console.log(
    JSON.stringify({ pageCount: pageReports.length, path: artifactPath, storePath, pages: pageReports }, null, 2),
  );

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});