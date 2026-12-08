"use strict";

const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 800, height: 1340 }, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const center = async (locator) => {
    const rect = await locator.boundingBox();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  };
  const touch = async (type, points) => cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map((point) => ({ ...point, radiusX: 10, radiusY: 8, force: 1 })),
  });
  const checkAwake = async () => assert.equal(await page.locator("#idle-dim").isHidden(), true);
  try {
    await page.goto(process.argv[2] || "http://127.0.0.1:8642");
    await page.locator(".tile").first().waitFor();
    await page.evaluate(() => {
      window.playedAnimals = [];
      play = (animal) => window.playedAnimals.push(animal.name);
      window.lastTouchId = null;
      window.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "touch") window.lastTouchId = event.pointerId;
      }, { capture: true });
    });

    // A wake contact and every extra finger in that gesture must be ignored.
    const horse = page.locator(".tile").first();
    const rabbit = page.locator(".tile").nth(1);
    const first = { ...await center(horse), id: 1 };
    const second = { ...await center(rabbit), id: 2 };
    await touch("touchStart", [first]);
    await checkAwake();
    await touch("touchStart", [first, second]);
    await touch("touchEnd", [first]);
    await page.waitForTimeout(130); // The animal-tap arbitration window.
    assert.deepEqual(await page.evaluate(() => window.playedAnimals), [], "extra finger cannot play an animal during wake");
    await touch("touchEnd", []);
    await rabbit.tap();
    await page.waitForFunction(() => window.playedAnimals.length === 1);
    assert.deepEqual(await page.evaluate(() => window.playedAnimals), ["Rabbit"], "next fresh tap works immediately");

    // Games opens its first page, the puzzle.
    const puzzleTab = page.locator('[data-group-target="games"]');
    const tabPoint = await center(puzzleTab);
    await page.evaluate(() => showIdleDim());
    await page.touchscreen.tap(tabPoint.x, tabPoint.y);
    await checkAwake();
    assert.equal(await page.evaluate(() => document.body.dataset.page), "animals", "wake tap does not change tabs");
    // Some WebViews retarget a compatibility click after the dim layer hides.
    await page.evaluate(() => {
      document.querySelector('[data-group-target="games"]').dispatchEvent(new PointerEvent("click", {
        bubbles: true, cancelable: true, detail: 1, pointerType: "touch", pointerId: window.lastTouchId,
      }));
    });
    assert.equal(await page.evaluate(() => document.body.dataset.page), "animals", "retargeted wake click is swallowed");
    await puzzleTab.tap();
    assert.equal(await page.evaluate(() => document.body.dataset.page), "puzzle", "next tap changes tabs");

    const piece = page.locator("#puzzle-tray .puzzle-piece").first();
    const pieceIndex = await piece.getAttribute("data-index");
    const piecePoint = { ...await center(piece), id: 3 };
    const slotPoint = { ...await center(page.locator(`.puzzle-slot[data-index="${pieceIndex}"]`)), id: 3 };
    await page.evaluate(() => showIdleDim());
    await touch("touchStart", [piecePoint]);
    await checkAwake();
    await touch("touchMove", [slotPoint]);
    await touch("touchEnd", []);
    assert.equal(await page.locator(".puzzle-piece.dragging, .drag-source, .dropped, .puzzle-slot.filled").count(), 0, "wake swipe leaves puzzle untouched");
    await touch("touchStart", [piecePoint]);
    await touch("touchMove", [slotPoint]);
    await touch("touchEnd", []);
    assert.equal(await page.locator(`.puzzle-slot.filled[data-index="${pieceIndex}"]`).count(), 1, "next gesture places the piece");

    // Cancellation must release the guard without waiting for a timeout.
    await page.evaluate(() => showIdleDim());
    await touch("touchStart", [{ ...await center(puzzleTab), id: 4 }]);
    await touch("touchCancel", []);
    // Learn reopens Sounds, the last page shown in it.
    const learnTab = page.locator('[data-group-target="learn"]');
    await learnTab.tap();
    assert.equal(await page.evaluate(() => document.body.dataset.page), "animals");

    // Mouse and keyboard activation retain the same wake-then-use behavior.
    await page.evaluate(() => showIdleDim());
    await page.mouse.click(tabPoint.x, tabPoint.y);
    await checkAwake();
    assert.equal(await page.evaluate(() => document.body.dataset.page), "animals");
    await page.mouse.click(tabPoint.x, tabPoint.y);
    assert.equal(await page.evaluate(() => document.body.dataset.page), "puzzle");
    await learnTab.focus();
    await page.evaluate(() => showIdleDim());
    await page.keyboard.press("Enter");
    await checkAwake();
    assert.equal(await page.evaluate(() => document.body.dataset.page), "puzzle");
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(() => document.body.dataset.page), "animals");

    // A touch whose release never reaches the page (a WebView can lose one)
    // must not lock the page. It used to keep the wake gesture going after
    // the dim's waking tap, which then swallowed every later tap and press
    // on the pages (Feed, a board's reset) while the tabs, which read touch
    // events, still worked; another dim and wake did not help.
    const lost = (pointerId) => page.evaluate((id) => document.documentElement.dispatchEvent(new PointerEvent("pointerdown", {
      pointerId: id, pointerType: "touch", isPrimary: true, clientX: 400, clientY: 700, bubbles: true, cancelable: true,
    })), pointerId);
    const playedAfter = async (label, at, id) => {
      await page.evaluate(() => { window.playedAnimals = []; });
      await touch("touchStart", [{ ...await center(at), id }]);
      await touch("touchEnd", []);
      await page.waitForFunction(() => window.playedAnimals.length === 1, null, { timeout: 2000 }).catch(() => {});
      assert.deepEqual(await page.evaluate(() => window.playedAnimals), ["Rabbit"], label);
    };
    await page.evaluate(() => window.scrollTo(0, 0));
    // Lost before the dim.
    await lost(901);
    await page.evaluate(() => showIdleDim());
    await touch("touchStart", [{ ...await center(horse), id: 10 }]);
    await checkAwake();
    await touch("touchEnd", []);
    await playedAfter("a release lost before the dim: the tap after the waking tap works", rabbit, 11);
    // Lost while waking, from a second finger: lifting the last finger
    // clears it.
    await page.evaluate(() => showIdleDim());
    await touch("touchStart", [{ ...await center(horse), id: 12 }]);
    await checkAwake();
    await lost(902);
    await touch("touchEnd", []);
    assert.deepEqual(await page.evaluate(() => [downPointers.size, wakingGesture]), [0, false], "no finger left on the screen, none held");
    await playedAfter("a release lost while waking: the next tap works", rabbit, 13);
    // A finger even the browser still counts as down (no touchend says the
    // screen is clear) is let go when the dim comes. (A touchStart lists
    // every finger down; a touchEnd lists the fingers that lift.)
    const ghost = { x: 400, y: 1250, id: 14 };
    await touch("touchStart", [ghost]);
    await page.evaluate(() => showIdleDim());
    const waker = { ...await center(horse), id: 15 };
    await touch("touchStart", [ghost, waker]);
    await checkAwake();
    await touch("touchEnd", [waker]);
    await page.evaluate(() => { window.playedAnimals = []; });
    const next = { ...await center(rabbit), id: 16 };
    await touch("touchStart", [ghost, next]);
    await touch("touchEnd", [next]);
    await page.waitForFunction(() => window.playedAnimals.length === 1, null, { timeout: 2000 }).catch(() => {});
    assert.deepEqual(await page.evaluate(() => window.playedAnimals), ["Rabbit"], "a finger counted as down through the dim: the next tap works");
    await touch("touchEnd", []);
    // A mouse button still held is no lost touch: the gesture it woke the
    // screen with goes on until it is let go.
    await page.evaluate(() => showIdleDim());
    await page.mouse.move(400, 700);
    await page.mouse.down();
    await checkAwake();
    await touch("touchStart", [{ x: 400, y: 900, id: 17 }]);
    await touch("touchEnd", []);
    assert.equal(await page.evaluate(() => wakingGesture), true, "a held mouse button still holds the waking gesture");
    await page.mouse.up();
    assert.equal(await page.evaluate(() => wakingGesture), false, "let go, it ends");
    await page.waitForTimeout(130);
    assert.deepEqual(await page.evaluate(() => window.playedAnimals), ["Rabbit"], "nothing in that gesture played");

    // The waking swipe must not pan the grid; the next swipe can scroll it.
    await page.evaluate(() => { window.scrollTo(0, 0); showIdleDim(); });
    for (const waking of [true, false]) {
      await touch("touchStart", [{ x: 400, y: 1100, id: 5 }]);
      for (let y = 1000; y >= 500; y -= 100) {
        await touch("touchMove", [{ x: 400, y, id: 5 }]);
      }
      await touch("touchEnd", []);
      if (waking) assert.equal(await page.evaluate(() => window.scrollY), 0, "wake swipe cannot scroll the grid");
      else await page.waitForFunction(() => window.scrollY > 0);
    }
    assert.deepEqual(errors, []);
    console.log("Wake-only gesture checks passed: multi-touch, delayed click, puzzle drag, cancellation, mouse, keyboard, lost releases, and scrolling.");
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
