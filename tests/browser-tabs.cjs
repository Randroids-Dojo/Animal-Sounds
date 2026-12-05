"use strict";

// Run against the local static server (or pass a deployed URL). Checks the
// three groups, Learn, Games and Pets, and the shelf of pages under them: real CDP
// taps move between pages and groups, a group's button reopens the page
// last shown in it, and on every screen size each row fits without
// clipping and the header keeps its height whichever group shows.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");

const BASE = process.argv[2] || "http://127.0.0.1:8642";
const LEARN = ["animals", "dinosaurs", "foods", "alphabet", "words", "lessons"];
const GAMES = ["puzzle", "house"];
const PETS = ["fish", "turtle", "puppy", "kittens"];
const SHELVES = { learn: LEARN, games: GAMES, pets: PETS };
const groupOf = (page) => Object.keys(SHELVES).find((group) => SHELVES[group].includes(page));
// What each shelf shows: "beside" (label beside its picture), "under" or
// "pictures" (the label hidden). The tablet is the kiosk.
const VIEWPORTS = [
  { label: "phone", width: 412, height: 800, rows: "two", groups: "beside", learn: "pictures", games: "beside", pets: "pictures" },
  { label: "small phone", width: 360, height: 740, rows: "two", groups: "under", learn: "pictures", games: "beside", pets: "pictures", minTab: 36 },
  { label: "tiny phone", width: 320, height: 568, rows: "two", groups: "under", learn: "pictures", games: "under", pets: "pictures", minTab: 30 },
  { label: "tablet", width: 800, height: 1340, rows: "two", groups: "beside", learn: "under", games: "beside", pets: "beside" },
  { label: "tablet sideways", width: 1340, height: 800, rows: "two", groups: "beside", learn: "beside", games: "beside", pets: "beside" },
  { label: "phone sideways", width: 800, height: 412, rows: "one", groups: "beside", learn: "pictures", games: "beside", pets: "under" },
  // The smallest sideways phone keeps the groups to their pictures, so the
  // pages' tabs stay wide enough to touch. (On narrow phones held upright
  // Learn's six tabs share a row: minTab is how narrow they get there.)
  { label: "tiny phone sideways", width: 568, height: 320, rows: "one", groups: "pictures", learn: "pictures", games: "beside", pets: "pictures", minTab: 44 },
];

async function open(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map((point) => ({ ...point, id: 1, radiusX: 10, radiusY: 8, force: 1 })),
  });
  const tap = async (selector) => {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box, `${selector} is showing`);
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await touch("touchStart", [point]);
    await touch("touchEnd", []);
    await page.waitForTimeout(200);
  };
  await page.goto(BASE);
  await page.locator(".tile").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // Wake the app.
  const middle = { x: viewport.width / 2, y: viewport.height / 2 };
  await touch("touchStart", [middle]);
  await touch("touchEnd", []);
  await page.waitForTimeout(200);
  return { context, page, errors, tap };
}

// The tabs as shown: rows, pressed buttons, label layout, and fit.
function shownTabs(page) {
  return page.evaluate(() => {
    const showing = (element) => element.getClientRects().length > 0;
    const rect = (element) => element.getBoundingClientRect();
    const groups = [...document.querySelectorAll(".group-tabs button")];
    const shelves = [...document.querySelectorAll(".page-tab-row")].filter(showing);
    const shelf = shelves[0] ? [...shelves[0].querySelectorAll("button")] : [];
    const sameRow = (row) => row.every((tab) => Math.abs(rect(tab).top - rect(row[0]).top) < 1);
    const layoutOf = (tab) => {
      const label = tab.querySelector(".tab-label");
      if (getComputedStyle(label).position === "absolute") return "pictures";
      return getComputedStyle(label.parentElement).flexDirection === "column" ? "under" : "beside";
    };
    // What is drawn must sit inside its button: the picture, and the label
    // unless it is hidden for screen readers only.
    const spills = [...groups, ...shelf].filter((tab) => {
      const box = rect(tab);
      const face = tab.querySelector(".tab-face") || tab;
      const label = tab.querySelector(".tab-label");
      const parts = [face.firstChild, ...(getComputedStyle(label).position === "absolute" ? [] : [label])];
      return parts.some((part) => {
        const range = document.createRange();
        range.selectNodeContents(part);
        const inner = range.getBoundingClientRect();
        return inner.left < box.left + 1 || inner.right > box.right - 1 || inner.top < box.top + 1 || inner.bottom > box.bottom - 1;
      });
    }).map((tab) => tab.textContent.trim());
    // Each group's picture and word sit in the middle of its button.
    const offCentre = groups.filter((tab) => {
      const box = rect(tab);
      const range = document.createRange();
      // Only what shows: the picture alone when the word is hidden.
      const label = tab.querySelector(".tab-label");
      if (getComputedStyle(label).position === "absolute") range.selectNodeContents(tab.querySelector(".tab-face").firstChild);
      else range.selectNodeContents(tab);
      const inner = range.getBoundingClientRect();
      return Math.abs((inner.left - box.left) - (box.right - inner.right)) > 2;
    }).map((tab) => tab.textContent.trim());
    // A label beside its picture must not wrap under it.
    const wrapped = shelf.filter((tab) => layoutOf(tab) === "beside" && tab.querySelector(".tab-label").getClientRects().length > 1)
      .map((tab) => tab.textContent.trim());
    return {
      page: document.body.dataset.page,
      group: document.body.dataset.group,
      rows: document.body.dataset.tabRows,
      shelves: shelves.map((row) => row.dataset.group),
      shelf: shelf.map((tab) => tab.dataset.pageTarget),
      pressedGroups: groups.filter((tab) => tab.getAttribute("aria-pressed") === "true").map((tab) => tab.dataset.groupTarget),
      pressedPages: [...document.querySelectorAll("[data-page-target]")].filter((tab) => tab.getAttribute("aria-pressed") === "true").map((tab) => tab.dataset.pageTarget),
      layouts: [...new Set(shelf.map(layoutOf))],
      groupsInRow: groups.length === 3 && sameRow(groups),
      groupLayouts: [...new Set(groups.map(layoutOf))],
      shelfInRow: shelf.length > 0 && sameRow(shelf),
      groupsAboveShelf: shelf.length > 0 && rect(groups[0]).bottom <= rect(shelf[0]).top,
      // One row: the groups and the shelf share a middle line.
      oneLine: shelf.length > 0 && Math.abs((rect(groups[0]).top + rect(groups[0]).bottom) / 2 - (rect(shelf[0]).top + rect(shelf[0]).bottom) / 2) < 1.5,
      offCentre,
      clipped: [...groups, ...shelf].filter((tab) => tab.scrollWidth > tab.clientWidth + 1 || tab.scrollHeight > tab.clientHeight + 1)
        .map((tab) => tab.textContent.trim()),
      spills,
      wrapped,
      header: document.querySelector(".topbar").offsetHeight,
      narrowest: Math.round(Math.min(...[...groups, ...shelf].map((tab) => rect(tab).width))),
      scrollsSideways: document.scrollingElement.scrollWidth > innerWidth + 1,
    };
  });
}

function expectPage(shown, page, group, label) {
  assert.equal(shown.page, page, `${label}: ${page} shows`);
  assert.equal(shown.group, group, `${label}: in ${group}`);
  assert.deepEqual(shown.pressedGroups, [group], `${label}: only ${group} is pressed`);
  assert.deepEqual(shown.pressedPages, [page], `${label}: only ${page}'s tab is pressed`);
  assert.deepEqual(shown.shelves, [group], `${label}: only ${group}'s shelf shows`);
  assert.deepEqual(shown.shelf, SHELVES[group], `${label}: the shelf holds ${group}'s pages`);
}

// Real taps through the groups. Each group's button reopens the page last
// shown in it; at first, its first page.
async function checkNavigation(browser) {
  const { context, page, errors, tap } = await open(browser, VIEWPORTS[3]);
  try {
    expectPage(await shownTabs(page), "animals", "learn", "on load");
    await tap('[data-group-target="games"]');
    expectPage(await shownTabs(page), "puzzle", "games", "Games at first");
    await tap('[data-page-target="house"]');
    expectPage(await shownTabs(page), "house", "games", "the House tab");
    await tap('[data-group-target="games"]');
    expectPage(await shownTabs(page), "house", "games", "Games again stays put");
    await tap('[data-group-target="pets"]');
    expectPage(await shownTabs(page), "fish", "pets", "Pets at first");
    await tap('[data-page-target="puppy"]');
    expectPage(await shownTabs(page), "puppy", "pets", "the Puppy tab");
    await tap('[data-group-target="learn"]');
    expectPage(await shownTabs(page), "animals", "learn", "Learn at first");
    await tap('[data-page-target="words"]');
    expectPage(await shownTabs(page), "words", "learn", "the Words tab");
    await tap('[data-group-target="pets"]');
    expectPage(await shownTabs(page), "puppy", "pets", "Pets reopens the puppy");
    await tap('[data-page-target="kittens"]');
    await tap('[data-group-target="games"]');
    expectPage(await shownTabs(page), "house", "games", "Games reopens the house");
    await tap('[data-group-target="learn"]');
    expectPage(await shownTabs(page), "words", "learn", "Learn reopens Words");
    await tap('[data-group-target="pets"]');
    expectPage(await shownTabs(page), "kittens", "pets", "Pets reopens the kittens");
    // A page shown another way (as the tests do) takes its group along.
    await page.evaluate(() => showPage("dinosaurs"));
    expectPage(await shownTabs(page), "dinosaurs", "learn", "showPage");
    // Every page's tab opens it.
    for (const target of [...LEARN, ...GAMES, ...PETS]) {
      const group = groupOf(target);
      if ((await shownTabs(page)).group !== group) await tap(`[data-group-target="${group}"]`);
      await tap(`[data-page-target="${target}"]`);
      expectPage(await shownTabs(page), target, group, `${target}'s tab`);
    }
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

// Games or Puzzle tapped on the puzzle itself while it celebrates: the
// celebration and its name carry on, and the new puzzle comes when it ends.
async function checkCelebration(browser) {
  const { context, page, errors, tap } = await open(browser, VIEWPORTS[0]);
  try {
    await tap('[data-group-target="games"]');
    await page.evaluate(() => {
      window.spoken = [];
      speakAfter = (delay, name) => window.spoken.push(name);
      window.finished = currentPuzzle.name;
      completePuzzle();
    });
    await page.waitForTimeout(300);
    for (const selector of ['[data-group-target="games"]', '[data-page-target="puzzle"]']) {
      await tap(selector);
      const now = await page.evaluate(() => ({ name: currentPuzzle.name, celebrating: !puzzleSuccess.hidden, finished: window.finished }));
      assert.equal(now.name, now.finished, `${selector} keeps the finished puzzle`);
      assert.ok(now.celebrating, `${selector} leaves the celebration showing`);
    }
    await page.waitForFunction(() => currentPuzzle.name !== window.finished || !puzzleCompleting, null, { timeout: 6000 });
    const after = await page.evaluate(() => ({ completing: puzzleCompleting, celebrating: !puzzleSuccess.hidden, spoken: window.spoken }));
    assert.equal(after.completing, false, "a new puzzle comes when the celebration ends");
    assert.equal(after.celebrating, false);
    assert.equal(after.spoken.length, 1, "the finished puzzle's name is said once");
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

// A sideways phone has its one row before the pictures load.
async function checkEarlyRows(browser) {
  const context = await browser.newContext({ viewport: { width: 800, height: 412 }, hasTouch: true });
  const page = await context.newPage();
  try {
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    await page.route("**/animals.json", async (route) => { await held; await route.continue(); });
    await page.goto(BASE, { waitUntil: "load" });
    const early = await page.evaluate(() => ({ rows: document.body.dataset.tabRows, tiles: document.querySelectorAll(".tile").length }));
    release();
    assert.equal(early.tiles, 0, "the pictures are still loading");
    assert.equal(early.rows, "one", "the tabs are already one row");
  } finally {
    await context.close();
  }
}

// Every screen: both rows fit, labels as expected, and the header keeps its
// height whichever group shows (the puzzle and the boards size from it).
async function checkLayout(browser) {
  const results = [];
  for (const viewport of VIEWPORTS) {
    const { context, page, errors } = await open(browser, viewport);
    const label = `${viewport.label} ${viewport.width}x${viewport.height}`;
    try {
      const heights = {};
      for (const [group, target] of [["learn", "dinosaurs"], ["games", "house"], ["pets", "fish"]]) {
        await page.evaluate((name) => showPage(name), target);
        await page.waitForTimeout(100);
        const shown = await shownTabs(page);
        const where = `${label} ${group}`;
        expectPage(shown, target, group, where);
        assert.equal(shown.rows, viewport.rows, `${where}: ${viewport.rows} row(s) of tabs`);
        assert.ok(shown.groupsInRow, `${where}: Learn, Games and Pets share a row`);
        assert.deepEqual(shown.groupLayouts, [viewport.groups], `${where}: group labels ${viewport.groups}`);
        assert.ok(shown.shelfInRow, `${where}: the shelf's tabs share a row`);
        if (viewport.rows === "two") assert.ok(shown.groupsAboveShelf, `${where}: the shelf sits under the groups`);
        else assert.ok(shown.oneLine, `${where}: the groups and the shelf share one line`);
        assert.deepEqual(shown.offCentre, [], `${where}: each group's word sits in the middle of its button`);
        assert.deepEqual(shown.layouts, [viewport[group]], `${where}: labels ${viewport[group]}`);
        assert.deepEqual(shown.clipped, [], `${where}: no tab is clipped`);
        assert.ok(shown.narrowest >= (viewport.minTab || 44), `${where}: every tab is wide enough to touch (${shown.narrowest}px)`);
        assert.deepEqual(shown.spills, [], `${where}: every picture and label sits inside its tab`);
        assert.deepEqual(shown.wrapped, [], `${where}: no label wraps`);
        assert.equal(shown.scrollsSideways, false, `${where}: the page does not scroll sideways`);
        heights[group] = shown.header;
      }
      assert.ok(heights.learn === heights.games && heights.games === heights.pets, `${label}: the header keeps its height: ${JSON.stringify(heights)}`);
      // A sideways phone has little height to spare: its one row is no
      // taller than the nine tabs' single row was (the House map's tiles
      // are at their 48 px minimum on a 568x320 phone).
      if (viewport.rows === "one") assert.ok(heights.learn <= 106, `${label}: the one row is no taller than before: ${heights.learn}px`);
      // The puzzle turns a sideways screen into a tall one, so it gets two rows.
      if (viewport.width > viewport.height) {
        await page.evaluate(() => showPage("puzzle"));
        await page.waitForTimeout(100);
        const shown = await shownTabs(page);
        assert.equal(shown.rows, "two", `${label} puzzle: two rows on the turned page`);
        assert.deepEqual(shown.clipped, [], `${label} puzzle: no tab is clipped`);
      }
      assert.deepEqual(errors, []);
      results.push(`${label}: header ${heights.learn}px`);
    } finally {
      await context.close();
    }
  }
  return results;
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    await checkNavigation(browser);
    console.log("navigation: ok");
    await checkCelebration(browser);
    console.log("celebration: ok");
    await checkEarlyRows(browser);
    console.log("early rows: ok");
    for (const line of await checkLayout(browser)) console.log(line);
    console.log("tabs: all checks passed");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
