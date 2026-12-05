#!/usr/bin/env node
"use strict";
// Bakes the pictures shown on the tile grids (Animals, Dinosaurs, Foods,
// Alphabet) and the Words board into small WebP bitmaps, two sizes each:
//   images/tiles/<path>.webp     longest side 288 px (the tablet, desktops)
//   images/tiles/<path>@2x.webp  longest side 640 px (phones)
// where <path> is the source's path under images/ without its extension.
//
// Why: Chrome draws an SVG picture from scratch every time its tab is shown
// again (on the tablet, the main cost of switching to a grid), while a bitmap
// it has once decoded is only copied. The SVGs stay the source of truth and
// are still used everywhere else (the puzzle, the video's loading card).
//
// Run after adding or changing a picture (the tests fail on a missing one):
//   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright node scripts/build-tile-pictures.cjs
// It renders with Chrome itself, so the bitmaps look as the SVGs did.
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SIZES = { "": 288, "@2x": 640 };
// Quality per size (1 is lossless). The tablet's small drawings stay exact;
// the phones' large ones, and the painted dinosaurs, are near enough.
const QUALITY = { svg: { "": 1, "@2x": 0.9 }, other: { "": 0.86, "@2x": 0.86 } };

function tileSources() {
  const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
  const sources = new Set();
  for (const file of ["animals.json", "dinosaurs.json", "foods.json", "robots.json"]) {
    read(file).forEach((entry) => sources.add(entry.image));
  }
  read("alphabet.json").forEach((group) => group.items.forEach((item) => sources.add(item.image)));
  return [...sources].sort();
}

// images/foods/tomato.svg -> images/tiles/foods/tomato
function tileBase(source) {
  return source.replace(/^images\//, "images/tiles/").replace(/\.[a-z0-9]+$/i, "");
}

function serve() {
  const types = { ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };
  const server = http.createServer((request, response) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(request.url, "http://x").pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

async function main() {
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
  const sources = tileSources();
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  const page = await browser.newPage();
  await page.goto(`${origin}/index.html`, { waitUntil: "domcontentloaded" });
  let bytes = 0;
  try {
    for (const source of sources) {
      for (const [suffix, longest] of Object.entries(SIZES)) {
        const quality = QUALITY[source.endsWith(".svg") ? "svg" : "other"][suffix];
        const encoded = await page.evaluate(async ({ url, longest, quality }) => {
          const image = new Image();
          image.src = url;
          await image.decode();
          let { naturalWidth: width, naturalHeight: height } = image;
          const scale = longest / Math.max(width, height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d");
          context.imageSmoothingQuality = "high";
          context.drawImage(image, 0, 0, width, height);
          const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
          if (!blob || blob.type !== "image/webp") throw new Error(`Chrome did not encode WebP for ${url}`);
          const data = new Uint8Array(await blob.arrayBuffer());
          let text = "";
          for (let index = 0; index < data.length; index += 0x8000) text += String.fromCharCode(...data.subarray(index, index + 0x8000));
          return { base64: btoa(text), width, height };
        }, { url: `${origin}/${source}`, longest, quality });
        const out = path.join(ROOT, `${tileBase(source)}${suffix}.webp`);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        const data = Buffer.from(encoded.base64, "base64");
        fs.writeFileSync(out, data);
        bytes += data.length;
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`${sources.length} pictures, ${Object.keys(SIZES).length} sizes each, ${Math.round(bytes / 1024)} KB in images/tiles/`);
}

module.exports = { tileSources, tileBase, SIZES };
if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
