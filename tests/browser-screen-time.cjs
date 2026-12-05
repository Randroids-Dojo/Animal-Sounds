"use strict";

// Close and relaunch the browser with the same on-disk profile to model
// FreeKiosk/device restarts, then reset saved limits the hidden way: one real
// finger held on the title and one on the Today clock for 30 seconds.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

(async () => {
  const profile = mkdtempSync(join(tmpdir(), "animal-sounds-screen-time-"));
  const options = {
    channel: process.env.BROWSER_EXECUTABLE_PATH ? undefined : "chrome",
    executablePath: process.env.BROWSER_EXECUTABLE_PATH,
    headless: true,
    viewport: { width: 800, height: 1340 },
    hasTouch: true,
  };
  let context;
  let page;
  let cdp;
  const errors = [];
  const url = process.argv[2] || "http://127.0.0.1:8642";
  const ready = async () => {
    await page.locator(".tile").first().waitFor();
    await page.waitForFunction(() => puzzleDeck !== null && dailyTimeValue.value !== "");
  };
  const openApp = async () => {
    context = await chromium.launchPersistentContext(profile, options);
    page = context.pages()[0];
    cdp = await context.newCDPSession(page);
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(url);
    await ready();
  };
  const restart = async () => {
    await context.close();
    await openApp();
  };
  const state = () => page.evaluate(() => ({ ...screenTime, locked: !timeLimit.hidden, display: dailyTimeValue.value }));
  // touchEnd lifts only the listed fingers; an empty list lifts them all.
  const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map((point) => ({ ...point, radiusX: 10, radiusY: 8, force: 1 })),
  });
  const settle = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  // Where a parent's two fingers go: the middle of the title and of the clock.
  const spots = () => page.evaluate(() => [appTitle, dailyTime].map((element, index) => {
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, id: index + 1 };
  }));
  const press = async (points) => { await touch("touchStart", points); await settle(); };
  const lift = async (points = []) => { await touch("touchEnd", points); await settle(); };
  const hold = () => page.evaluate(() => ({
    on: resetHold !== null,
    shown: !resetHoldNote.hidden,
    value: resetHoldValue.textContent,
  }));
  // Make a running hold this much older, rather than waiting it out each time.
  const age = (ms) => page.evaluate((by) => {
    if (!resetHold) throw new Error("no hold to age");
    resetHold.startedAt -= by;
  }, ms);
  const unlocked = (timeout = 3000) => page.waitForFunction(() => timeLimit.hidden && screenTime.dailyMs === 0, null, { timeout });
  // Hold both spots and skip all but the last moments of the 30 seconds.
  const holdToReset = async () => {
    const [title, clock] = await spots();
    await press([title, clock]);
    assert.equal((await hold()).on, true, "two fingers on the title and the clock start the hold");
    await age(29600);
    await unlocked();
    await lift();
  };
  const checkReset = async (checkSaved = true) => {
    const reset = await state();
    assert.equal(reset.dailyMs, 0, "admin reset clears total usage");
    assert.equal(reset.sessionMs, 0, "admin reset clears session usage");
    assert.equal(reset.breakCount, 0, "admin reset clears the break count");
    assert.equal(reset.lockedUntil, 0, "admin reset clears the saved lock");
    assert.equal(reset.locked, false, "admin reset unlocks the app");
    assert.equal(reset.display, "0:00:00", "the visible timer resets immediately");
    if (checkSaved) {
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(SCREEN_TIME_KEY)).dailyMs), 0,
        "the reset is saved to permanent storage");
    }
  };
  try {
    await openApp();
    const browserVersion = context.browser().version();
    await checkReset(false);

    await page.evaluate(() => {
      localStorage.setItem("screen-time-test-preference", "preserve-me");
      wakeIdleScreen();
      recordInteraction(Date.now() - 65000);
      stopCounting();
      renderDailyTime();
    });
    const used = await state();
    assert.ok(used.dailyMs >= 65000, "active time is counted");
    await page.reload();
    await ready();
    const reloaded = await state();
    assert.equal(reloaded.dailyMs, used.dailyMs, "a page reload preserves accumulated usage");
    assert.equal(reloaded.sessionMs, used.sessionMs, "a page reload preserves the current session limit");
    assert.equal(reloaded.display, used.display, "the visible timer survives reload");
    await restart();
    assert.deepEqual(await state(), reloaded, "a browser restart preserves usage and the visible timer");

    await page.evaluate(() => {
      screenTime.sessionMs = SESSION_LIMIT_MS;
      wakeIdleScreen();
      updateScreenTime();
      renderDailyTime();
    });
    const breakLock = await state();
    assert.equal(breakLock.locked, true, "the session limit still creates a break");
    await page.reload();
    await ready();
    assert.deepEqual(await state(), breakLock, "a reload preserves the break lock");
    await restart();
    assert.deepEqual(await state(), breakLock, "a browser restart preserves the break lock");

    // The break screen keeps the title and the clock in sight above it.
    const lockBreak = () => page.evaluate(() => {
      screenTime.dailyMs = 20 * 60 * 1000;
      screenTime.sessionMs = SESSION_LIMIT_MS;
      saveScreenTime();
      wakeIdleScreen();
      updateScreenTime();
      renderDailyTime();
    });
    const marks = await page.evaluate(() => [appTitle, dailyTime].map((element) => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return { z: Number(style.zIndex), color: style.color, top: box.top, bottom: box.bottom, left: box.left, right: box.right };
    }));
    const breakZ = await page.evaluate(() => Number(getComputedStyle(timeLimit).zIndex));
    const edge = await page.evaluate(() => safeEdge());
    for (const mark of marks) {
      assert.ok(mark.z > breakZ, "the title and the clock show above the break screen");
      assert.equal(mark.color, "rgb(255, 246, 218)", "in the break screen's light text");
      assert.ok(mark.top >= 0 && mark.bottom <= edge, "inside the top grip band");
    }
    assert.ok(marks[1].left - marks[0].right > 200, "the two spots are far apart on the tablet");
    if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, "break.png") });

    const [title, clock] = await spots();
    const third = { x: 400, y: 700, id: 3 };

    // Taps no longer do anything, however many: on the title, in any corner.
    for (const [x, y] of [[title.x, title.y], [780, 1320], [20, 1320], [780, 20], [20, 20], [clock.x, clock.y]]) {
      for (let i = 0; i < 17; i += 1) await page.touchscreen.tap(x, y);
    }
    assert.equal((await state()).locked, true, "17 taps on the title, the clock or a corner do not unlock");
    assert.equal((await hold()).on, false, "and start no hold");

    // One finger is not enough, on either spot.
    for (const spot of [title, clock]) {
      await press([spot]);
      assert.equal((await hold()).on, false, "one finger starts no hold");
      await lift();
    }
    // Nor are two fingers when one of them is somewhere else.
    const elsewhere = [
      [title, { ...title, x: title.x + 30, id: 2 }],
      [{ ...clock, x: clock.x - 30, id: 1 }, clock],
      [title, { x: 400, y: title.y, id: 2 }],
      [title, { x: clock.x, y: edge + 30, id: 2 }],
      [{ x: title.x, y: edge + 30, id: 1 }, clock],
      [{ x: 24, y: 1316, id: 1 }, { x: 776, y: 1316, id: 2 }],
      [{ x: 24, y: 670, id: 1 }, { x: 776, y: 670, id: 2 }],
      [title, { x: 776, y: 1316, id: 2 }],
    ];
    for (const pair of elsewhere) {
      await press(pair);
      assert.equal((await hold()).on, false, `no hold for fingers at ${JSON.stringify(pair.map((point) => [point.x, point.y]))}`);
      await lift();
    }

    // The real thing, in real time: both spots held for 30 seconds.
    const touchEnds = await page.evaluateHandle(() => {
      const seen = [];
      document.addEventListener("touchend", (event) => seen.push([...event.changedTouches].map((t) => [t.clientX, t.clientY])), true);
      return seen;
    });
    await press([title]);
    await press([title, clock]);
    const began = Date.now();
    const first = await hold();
    assert.deepEqual(first, { on: true, shown: true, value: "30" }, "the hold starts and its countdown shows 30");
    const note = await page.evaluate(() => {
      const box = resetHoldNote.getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, text: resetHoldNote.innerText.replace(/\s+/g, " ").trim() };
    });
    assert.equal(note.text, "Reset in 30");
    assert.ok(note.left > marks[0].right + 16 && note.right < marks[1].left - 16, "the countdown sits between the two fingers");
    assert.ok(note.top >= 0 && note.bottom <= edge, "and inside the grip band");
    if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, "holding.png") });
    await page.waitForTimeout(15000);
    const halfway = await hold();
    assert.equal((await state()).locked, true, "15 seconds are not enough");
    assert.ok(["15", "16"].includes(halfway.value), `the countdown follows the clock: ${halfway.value}`);
    await page.waitForTimeout(13500);
    assert.equal((await state()).locked, true, "28.5 seconds are not enough");
    await unlocked(4000);
    const took = Date.now() - began;
    assert.ok(took >= 29900 && took < 31500, `the reset comes at 30 seconds: ${took} ms`);
    await checkReset();
    assert.equal(await page.evaluate(() => idleDim.hidden), true, "the reset wakes the screen");
    assert.deepEqual(await hold(), { on: false, shown: false, value: "1" }, "the countdown goes away");
    // Play counts again from the reset on (the screen is awake, so the next
    // second's tick starts counting), never from during the hold.
    const counting = await page.evaluate(() => countingSince);
    assert.ok(counting === null || counting >= began + 29900, `the hold is not counted as play: counting since ${counting === null ? "nothing" : `${counting - began} ms into the hold`}`);

    // Fingers left where they are do not reset the next break; they must lift.
    await lockBreak();
    await page.waitForTimeout(1200);
    assert.equal((await hold()).on, false, "fingers still down after a reset start no new hold");
    await lift();
    // To a kiosk app counting taps, the whole reset was two taps, far apart.
    const ends = await touchEnds.jsonValue();
    assert.equal(ends.flat().length, 2, "the reset gesture ends as two touches");
    assert.ok(Math.abs(ends.flat()[0][0] - ends.flat()[1][0]) > 200, "too far apart to be one tapped spot");
    await restart();
    assert.equal((await state()).locked, true, "the new break survives a restart");

    // Lifting a finger just before the end loses the whole hold.
    await press([title, clock]);
    await age(29000);
    await lift([clock]);
    await page.waitForTimeout(1500);
    assert.equal((await state()).locked, true, "a finger lifted at 29 seconds cancels the reset");
    assert.equal((await hold()).shown, false, "and the countdown goes away");
    await press([title, clock]);
    assert.equal((await hold()).value, "30", "putting it back starts again from 30");
    await page.waitForTimeout(1200);
    assert.equal((await state()).locked, true, "the earlier 29 seconds do not count");

    // A third touch anywhere stops it; when it lifts, the count starts over.
    await age(20000);
    await press([title, clock, third]);
    assert.equal((await hold()).on, false, "a third finger stops the hold");
    await page.waitForTimeout(1200);
    await lift([third]);
    assert.equal((await hold()).value, "30", "the count starts over when the third finger lifts");
    await age(28000);
    await page.waitForTimeout(1000);
    assert.equal((await state()).locked, true, "29 seconds after the third finger left are not enough");
    await unlocked();
    await checkReset();
    await lift();

    // A finger that slides off its spot stops it, and sliding back is not enough.
    await lockBreak();
    await press([title, clock]);
    await age(20000);
    await touch("touchMove", [title, { ...clock, y: edge + 40 }]);
    await settle();
    assert.equal((await hold()).on, false, "a finger sliding off the clock stops the hold");
    await touch("touchMove", [title, clock]);
    await settle();
    await page.waitForTimeout(300);
    assert.equal((await hold()).on, false, "sliding back does not restart it");
    await lift();
    // Small drifts inside the spots are fine.
    await press([title, clock]);
    await touch("touchMove", [{ ...title, x: title.x + 20, y: title.y - 8 }, { ...clock, x: clock.x - 20, y: clock.y + 8 }]);
    await settle();
    assert.equal((await hold()).on, true, "a finger drifting within its spot keeps the hold");
    // Real fingers wander and drift apart. On the break screen that must not
    // become a browser pan or pinch, which would take the touches away.
    assert.equal(await page.evaluate(() => getComputedStyle(timeLimit).touchAction), "none", "the break screen allows no browser gestures");
    const prevented = await page.evaluateHandle(() => {
      const seen = { moves: 0, prevented: 0, canceled: 0 };
      document.addEventListener("touchmove", (event) => { seen.moves += 1; if (event.defaultPrevented) seen.prevented += 1; });
      document.addEventListener("touchcancel", () => { seen.canceled += 1; }, true);
      return seen;
    });
    for (let step = 1; step <= 30; step += 1) {
      const t = step / 30;
      await touch("touchMove", [
        { ...title, x: title.x - 10 * t + 2 * Math.sin(step), y: title.y + 12 * t },
        { ...clock, x: clock.x + 10 * t + 2 * Math.cos(step), y: clock.y + 12 * t },
      ]);
    }
    await settle();
    const drift = await prevented.jsonValue();
    assert.ok(drift.moves > 0 && drift.prevented === drift.moves && drift.canceled === 0,
      `every finger move on the break screen is kept from the browser: ${JSON.stringify(drift)}`);
    assert.equal((await hold()).on, true, "wandering fingers keep the hold");
    assert.equal(await page.evaluate(() => visualViewport.scale), 1, "and zoom nothing");
    // A kiosk window losing focus or re-fitting itself is not a reason to stop.
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    assert.equal((await hold()).on, true, "a lost focus keeps the hold");
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    assert.equal((await hold()).on, true, "a window re-fitted to the same size keeps the hold");
    // A turned tablet moves the spots out from under the fingers.
    await page.setViewportSize({ width: 1340, height: 800 });
    await settle();
    assert.equal((await hold()).on, false, "a turned screen stops the hold");
    await lift();
    await page.setViewportSize({ width: 800, height: 1340 });
    await settle();
    // A hidden app stops it too.
    await press([title, clock]);
    assert.equal((await hold()).on, true);
    const hide = (hidden) => page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
    await hide(true);
    assert.equal((await hold()).on, false, "a hidden app stops the hold");
    await hide(false);
    await page.evaluate(() => { delete document.hidden; });
    assert.equal((await hold()).on, false, "and showing it again does not bring the hold back");
    await lift();
    // A finger already resting elsewhere keeps a hold from starting at all.
    await press([third]);
    await press([third, title, clock]);
    assert.equal((await hold()).on, false, "no hold with a third finger already down");
    await lift();
    assert.equal((await state()).locked, true, "none of that unlocked the break");
    await holdToReset();
    await checkReset();
    await restart();
    await checkReset();

    await page.evaluate(() => {
      screenTime.dailyMs = DAILY_LIMIT_MS;
      screenTime.breakCount = 4;
      lockForBreak();
      renderDailyTime();
    });
    const locked = await state();
    assert.equal(locked.display, "1:00:00");
    assert.equal(locked.locked, true, "the daily limit still locks the app");
    assert.equal(await page.locator("#time-limit-title").textContent(), "All done for today!");

    await restart();
    assert.deepEqual(await state(), locked, "a browser restart preserves the daily lock");
    await holdToReset();
    await checkReset();

    // During play, with no break showing: the hold touches nothing else.
    await page.evaluate(() => {
      window.played = [];
      play = (animal) => window.played.push(animal.name);
    });
    await page.locator(".tile").first().tap();
    await page.waitForFunction(() => window.played.length === 1 && countingSince !== null);
    await page.evaluate(() => { stopCounting(Date.now() + 65000); renderDailyTime(); });
    assert.ok((await state()).dailyMs >= 65000, "normal play resumes and counts time after a reset");
    const scrolled = await page.evaluate(() => scrollY);
    await holdToReset();
    await checkReset();
    assert.deepEqual(await page.evaluate(() => [window.played.length, scrollY]), [1, scrolled],
      "the hold opens no animal and scrolls nothing");

    // While dimmed: the hold itself does not wake the screen, the reset does.
    await page.evaluate(() => {
      screenTime.dailyMs = 65000;
      screenTime.sessionMs = 65000;
      saveScreenTime();
      showIdleDim();
      renderDailyTime();
    });
    await press(await spots());
    assert.equal(await page.evaluate(() => idleDim.hidden), false, "fingers in the grip band leave the screen dimmed");
    assert.equal((await hold()).on, true, "the hold runs over the dim layer");
    await age(29600);
    await unlocked();
    await checkReset();
    assert.equal(await page.evaluate(() => idleDim.hidden), true, "the reset wakes the dimmed screen");
    await lift();
    await restart();
    await checkReset();

    // A sideways tablet, phones, and the Puzzle tab that turns the whole page
    // on a sideways tablet: the hold works, and only on the two spots.
    const layouts = [
      { width: 1340, height: 800 }, { width: 412, height: 800 }, { width: 800, height: 360 },
      { width: 360, height: 740 }, { width: 320, height: 640 },
      { width: 1340, height: 800, tab: "puzzle", turned: true },
      { width: 800, height: 1340, tab: "puzzle" },
    ];
    for (const { width, height, tab = "animals", turned = false } of layouts) {
      const where = `${width}x${height} ${tab}`;
      await page.setViewportSize({ width, height });
      await page.evaluate((name) => showPage(name), tab);
      await lockBreak();
      await settle();
      assert.equal(await page.evaluate(() => document.body.dataset.portraitRotation !== "0"), turned, `page turned at ${where}`);
      const [a, b] = await spots();
      const boxes = await page.evaluate(() => [appTitle, dailyTime].map((element) => {
        const r = element.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }));
      // Two fingers side by side on one spot, or both in the gap, are not the gesture.
      const along = turned ? "y" : "x";
      const gapMiddle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const gapAt = turned ? (boxes[0].bottom + boxes[1].top) / 2 : (boxes[0].right + boxes[1].left) / 2;
      const wrong = [
        [a, { ...a, [along]: a[along] + 30, id: 2 }],
        [{ ...b, [along]: b[along] - 30, id: 1 }, b],
        [{ ...gapMiddle, [along]: gapAt - 3, id: 1 }, { ...gapMiddle, [along]: gapAt - 9, id: 2 }],
        [{ ...gapMiddle, [along]: gapAt + 3, id: 1 }, { ...gapMiddle, [along]: gapAt + 9, id: 2 }],
      ];
      for (const pair of wrong) {
        await press(pair);
        assert.equal((await hold()).on, false, `no hold at ${where} for ${JSON.stringify(pair.map((point) => [point.x, point.y]))}`);
        await lift();
      }
      await press([a, b]);
      assert.equal((await hold()).on, true, `the hold starts at ${where}`);
      const note = await page.evaluate(() => {
        const r = resetHoldNote.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, text: resetHoldNote.innerText.replace(/\s+/g, " ").trim() };
      });
      const fit = JSON.stringify({ boxes, note });
      assert.ok(note.left >= 0 && note.top >= 0 && note.right <= width && note.bottom <= height, `the countdown is on the screen at ${where}: ${fit}`);
      const low = turned ? "top" : "left";
      const high = turned ? "bottom" : "right";
      const room = boxes[1][low] - boxes[0][high];
      if (room >= 60) {
        assert.ok(note[low] >= boxes[0][high] && note[high] <= boxes[1][low], `the countdown fits between the title and the clock at ${where}: ${fit}`);
      }
      const middle = (note[low] + note[high]) / 2;
      assert.ok(Math.abs(middle - (boxes[0][high] + boxes[1][low]) / 2) < 1.5, `the countdown is centered in the gap at ${where}: ${fit}`);
      assert.equal(note.text, room >= 140 ? "Reset in 30" : "30", `countdown words at ${where}`);
      if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `holding-${width}x${height}-${tab}.png`) });
      await age(29600);
      await unlocked();
      await checkReset();
      await lift();
    }
    await page.evaluate(() => showPage("animals"));
    await page.setViewportSize({ width: 800, height: 1340 });

    assert.equal(await page.evaluate(() => localStorage.getItem("screen-time-test-preference")), "preserve-me",
      "admin reset preserves unrelated saved preferences");
    await page.evaluate(() => {
      screenTime = { ...freshScreenTime(), day: "2000-1-1", dailyMs: DAILY_LIMIT_MS, breakCount: 4, lockedUntil: startOfTomorrow() };
      saveScreenTime();
    });
    await restart();
    await checkReset(false);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ passed: true, browser: browserVersion, reloadPreservesUsageAndLocks: true,
      browserRestartPreservesUsageAndLocks: true, thirtySecondHoldResetsBreakAndDailyLocks: true,
      tapsResetNothing: true, liftSlideOrThirdFingerCancels: true, resetWorksWhileDimmed: true,
      resetPersistsAcrossRestart: true, normalPlayResumes: true, unrelatedPreferencesPreserved: true,
      newCalendarDayResetsUsage: true }, null, 2));
  } finally {
    await context?.close();
    rmSync(profile, { recursive: true, force: true });
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
