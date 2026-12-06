"use strict";

// Run against the local static server (or pass a deployed URL). The break
// screen ("Time for a break!") and the dim cover every page: nothing on a
// page is drawn over them, however high its own layers go (the pets' drawn
// animals once showed over the break screen on the tablet).
//
// Each page is shown under each cover and photographed twice, with the page
// there and with it hidden. Under the break screen, which is solid, the two
// must match. Under the dim, which is 82% dark, they may differ only as much
// as shows through it.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");

const BASE = process.argv[2] || "http://127.0.0.1:8642";
const VIEWPORTS = [
  { label: "tablet", width: 800, height: 1340 },
  { label: "phone sideways", width: 800, height: 412 },
];
// Under the dim at most this much of a change shows through (of 255 in a
// colour): its 18% and a little rounding. Drawn over it, a change shows in
// full.
const DIM_SHOWS = Math.round(0.18 * 255) + 6;
// Under the break screen, nothing at all, past rounding.
const BREAK_SHOWS = 3;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function open(page, name) {
  if (await page.evaluate(() => document.body.dataset.page) === name) return;
  const group = await page.locator(`[data-page-target="${name}"]`).evaluate((tab) => tab.closest(".page-tab-row")?.dataset.group || null);
  if (group && await page.locator(`[data-group-target="${group}"]`).getAttribute("aria-pressed") !== "true") {
    await page.locator(`[data-group-target="${group}"]`).click();
  }
  if (await page.evaluate(() => document.body.dataset.page) !== name) await page.locator(`[data-page-target="${name}"]`).click();
  await page.waitForFunction((target) => document.body.dataset.page === target, name);
}

// The most any colour changed between two pictures of the same place, and
// at how many pixels it changed visibly.
function compare(page, a, b) {
  return page.evaluate(async ([first, second]) => {
    const load = (data) => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = `data:image/png;base64,${data}`;
    });
    const read = (image) => {
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, image.width, image.height).data;
    };
    const [x, y] = (await Promise.all([load(first), load(second)])).map(read);
    let most = 0;
    let changed = 0;
    for (let at = 0; at < x.length; at += 4) {
      const change = Math.max(Math.abs(x[at] - y[at]), Math.abs(x[at + 1] - y[at + 1]), Math.abs(x[at + 2] - y[at + 2]));
      if (change > most) most = change;
      if (change > 12) changed += 1;
    }
    return { most, changed };
  }, [a, b]);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  const failures = [];
  try {
    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: false });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(BASE);
      await page.locator(".tile").first().waitFor();
      await page.waitForFunction(() => typeof petBoards === "object" && petBoards.puppy);
      if (await page.locator("#idle-dim").isVisible()) await page.locator("#idle-dim").click();
      const pages = await page.evaluate(() => [...document.querySelectorAll("[data-page-target]")].map((tab) => tab.dataset.pageTarget));
      const results = [];
      for (const name of pages) {
        // Each page gets its own minute, well clear of the dim.
        await page.evaluate(() => recordInteraction());
        await open(page, name);
        // Its things drawn and in place (the turtle peeks out first).
        await wait(name === "turtle" ? 2500 : 1200);
        const clip = await page.evaluate(() => {
          const screen = document.querySelector(".app-screen:not([hidden])");
          const box = screen.getBoundingClientRect();
          const left = Math.max(0, Math.floor(box.left));
          const top = Math.max(0, Math.floor(box.top));
          const right = Math.min(innerWidth, Math.ceil(box.right));
          const bottom = Math.min(innerHeight, Math.ceil(box.bottom));
          return { x: left, y: top, width: right - left, height: bottom - top };
        });
        assert.ok(clip.width > 100 && clip.height > 100, `${viewport.label} ${name}: the page is on the screen ${JSON.stringify(clip)}`);
        for (const cover of ["break", "dim"]) {
          // The real thing: a break the clock knows about (a bare break
          // screen is put away by the next tick), or the dim.
          await page.evaluate((which) => {
            if (which === "break") {
              screenTime.lockedUntil = Date.now() + 10 * 60 * 1000;
              showLimit();
            } else {
              showIdleDim();
            }
          }, cover);
          await wait(250);
          const shown = (await page.screenshot({ clip })).toString("base64");
          await page.evaluate(() => { document.querySelector(".app-screen:not([hidden])").style.visibility = "hidden"; });
          await wait(100);
          const gone = (await page.screenshot({ clip })).toString("base64");
          const still = await page.evaluate((which) => {
            const up = which === "break" ? !timeLimit.hidden && idleDim.hidden : timeLimit.hidden && !idleDim.hidden;
            document.querySelector(".app-screen:not([hidden])").style.visibility = "";
            if (which === "break") {
              // The break over, as the clock ends it: on to the dim, then woken.
              screenTime.lockedUntil = 0;
              updateScreenTime();
            }
            wakeIdleScreen();
            return up && timeLimit.hidden && idleDim.hidden;
          }, cover);
          assert.ok(still, `${viewport.label} ${name}: the ${cover} stayed up for both pictures, then went`);
          const { most, changed } = await compare(page, shown, gone);
          const limit = cover === "break" ? BREAK_SHOWS : DIM_SHOWS;
          results.push(`${name} ${cover} ${most}`);
          if (most > limit) failures.push(`${viewport.label}: ${name} shows over the ${cover === "break" ? "break screen" : "dim"} (a change of ${most} of 255 at ${changed} pixels, at most ${limit})`);
        }
      }
      assert.deepEqual(errors, [], `${viewport.label}: no page errors`);
      console.log(`${viewport.label}: ${results.join(", ")}`);
      await context.close();
    }
    assert.deepEqual(failures, [], "nothing shows over the break screen or the dim");
    console.log("covers: the break screen and the dim cover every page");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
