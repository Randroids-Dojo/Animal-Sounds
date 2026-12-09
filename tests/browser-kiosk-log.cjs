"use strict";

// The kiosk black box (kiosk-log.js): what it records about taps, what it
// sends to api/diag and when, and that it never gets in the way. The
// endpoint is stubbed here; tests/diag-api.test.js covers it.
// Run: node tests/browser-kiosk-log.cjs [BASE]

const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");

const BASE = process.argv[2] || "http://127.0.0.1:8642";
const PLANTED = /kiosk log test/;

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  const reports = [];
  let failing = false;
  const context = await browser.newContext({ viewport: { width: 800, height: 1340 }, hasTouch: true });
  // Automated browsers only send when asked to, and as a test device.
  await context.addInitScript(() => {
    localStorage.setItem("animal-sounds-kiosk-log-send", "1");
    if (!localStorage.getItem("animal-sounds-device-v1")) localStorage.setItem("animal-sounds-device-v1", "test-kiosk-log");
  });
  await context.route("**/api/diag", async (route) => {
    const body = route.request().postData() || "";
    reports.push({ length: body.length, report: JSON.parse(body) });
    if (failing) return route.abort();
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, sha: "feedfacecafe0000" }) });
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  page.on("pageerror", (error) => errors.push(error.message));
  const center = async (locator) => {
    const rect = await locator.boundingBox();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  };
  const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map((point) => ({ ...point, radiusX: 10, radiusY: 8, force: 1 })),
  });
  const tap = async (point, id) => {
    await touch("touchStart", [{ ...point, id }]);
    await touch("touchEnd", []);
  };
  const report = async (label, match, timeout = 3000) => {
    const end = Date.now() + timeout;
    for (;;) {
      const found = reports.find((one) => match(one.report));
      if (found) return found.report;
      assert.ok(Date.now() < end, `no ${label} report`);
      await page.waitForTimeout(50);
    }
  };
  // The leave-page report goes by beacon, which can get past the stub and
  // reach a real endpoint; the reload test does not need it.
  const muteBeacons = () => page.evaluate(() => { navigator.sendBeacon = () => true; }).catch(() => {});
  const events = () => page.evaluate(() => kioskLog.events.map((entry) => ({ ...entry })));
  const since = async (mark) => (await events()).filter((entry) => entry.t >= mark);
  const now = () => page.evaluate(() => kioskLog.events.at(-1).t);
  // Touches made in the page, which bring no pointer events.
  const synthetic = (type, tile, changed, held = changed) => page.evaluate(({ type, changed, held }) => {
    const target = document.querySelector("#dinosaur-screen .tile");
    const rect = target.getBoundingClientRect();
    const make = (identifier) => new Touch({ identifier, target, clientX: rect.x + 20, clientY: rect.y + 20, radiusX: 10, radiusY: 8 });
    const on = type === "touchstart" ? held.map(make) : [];
    target.dispatchEvent(new TouchEvent(type, {
      touches: on, targetTouches: on, changedTouches: changed.map(make), bubbles: true, cancelable: true,
    }));
  }, { type, changed, held });

  try {
    await page.goto(BASE);
    await page.locator(".tile").first().waitFor();

    // The boot report: the device, the app's state and the fix's marker.
    const boot = await report("boot", (one) => one.reason === "boot", 7000);
    assert.equal(boot.device, "test-kiosk-log");
    assert.equal(boot.v, 1);
    assert.match(boot.session, /^[a-z0-9]{8}$/);
    assert.equal(boot.markers.lostTouchFix, true, "the lost-touch fix is seen as loaded");
    assert.equal(boot.state.page, "animals");
    assert.equal(boot.state.dim, true, "the app starts dimmed");
    assert.equal(boot.state.waking, false);
    assert.deepEqual(boot.state.down, []);
    assert.equal(boot.events[0].k, "boot");
    assert.equal(boot.prev, undefined, "a first visit has no session before it");
    await page.waitForFunction(() => kioskLog.events.some((entry) => entry.k === "served" && entry.sha === "feedfacecafe"));

    // An ordinary tap: arrival, delivery and what app.js made of it.
    await page.evaluate(() => {
      wakeIdleScreen();
      showPage("dinosaurs");
    });
    // Taps swallowed just after a wake are the waking gesture's own.
    await page.waitForTimeout(1600);
    const tile = page.locator("#dinosaur-screen .tile").first();
    const tilePoint = await center(tile);
    let mark = await now();
    await tap(tilePoint, 1);
    await page.waitForFunction(() => kioskLog.events.some((entry) => entry.k === "play"));
    let seen = await since(mark);
    const kinds = seen.map((entry) => entry.k).filter((k) => ["pd", "ts", "pu", "te", "commit", "play"].includes(k));
    assert.deepEqual(kinds.slice(0, 6), ["pd", "ts", "pu", "te", "commit", "play"], `tap order: ${kinds}`);
    assert.ok(seen.some((entry) => entry.k === "ck"), "the tap's click is recorded too");
    const down = seen.find((entry) => entry.k === "pd");
    assert.equal(down.ok, 1, "the pointerdown got through");
    assert.equal(down.pt, "t");
    assert.equal(down.tc, 1, "app.js followed the tap");
    assert.equal(down.w, 0);
    assert.equal(down.dn, 0, "the guard's state is read as the event arrives, before the guard counts it");
    assert.ok(down.cw > 0 && down.ch > 0, "contact size recorded");
    assert.match(down.tg, /^dinosaur>button\.tile/);
    const start = seen.find((entry) => entry.k === "ts");
    assert.equal(start.pd, 1, "one pointerdown came with the touch");
    assert.equal(start.n, 1);
    assert.equal(start.ok, 1);
    const up = seen.find((entry) => entry.k === "pu");
    assert.equal(up.ok, 1);
    assert.equal(up.pq, 1, "the tap waits to be played");
    assert.ok(up.du >= 0, "time down recorded");
    assert.equal(seen.find((entry) => entry.k === "commit").n, 1);
    assert.match(seen.find((entry) => entry.k === "play").what, /^dinosaur:/);

    // A lock of the old kind (a pointer the guard thinks is still down while
    // waking): every lone tap is swallowed with the screen awake.
    const played = async () => (await events()).filter((entry) => entry.k === "play").length;
    const playedBefore = await played();
    await page.evaluate(() => {
      downPointers.set(424242, "mouse");
      wakingGesture = true;
    });
    mark = await now();
    for (let n = 0; n < 3; n += 1) await tap(tilePoint, 10 + n);
    const swallowed = await report("swallowed", (one) => one.reason === "suspect" && one.extra?.detector === "swallowed");
    assert.equal(swallowed.state.waking, true);
    const starts = swallowed.events.filter((entry) => entry.k === "ts");
    assert.ok(starts.length >= 4 && starts.every((entry) => entry.ok === 1), "the touch that raised the alert is recorded whole");
    assert.ok(swallowed.state.down.includes(424242));
    seen = await since(mark);
    const downs = seen.filter((entry) => entry.k === "pd");
    assert.equal(downs.length, 3);
    downs.forEach((entry) => {
      assert.equal(entry.ok, undefined, "a swallowed pointerdown never reached the window again");
      assert.equal(entry.w, 1);
    });
    assert.equal(await played(), playedBefore, "nothing played while locked");
    // A second streak is noted but not sent again so soon.
    for (let n = 0; n < 3; n += 1) await tap(tilePoint, 20 + n);
    await page.waitForTimeout(300);
    assert.equal((await since(mark)).filter((entry) => entry.k === "suspect").length, 2);
    assert.equal(reports.filter((one) => one.report.extra?.detector === "swallowed").length, 1);
    await page.evaluate(() => {
      downPointers.delete(424242);
      wakingGesture = false;
    });
    await tap(tilePoint, 30);
    await page.waitForFunction((count) => kioskLog.events.filter((entry) => entry.k === "play").length > count, playedBefore);

    // A lock where the browser stops sending pointer events: lone touches
    // with no pointerdown before them.
    for (let n = 0; n < 3; n += 1) {
      await synthetic("touchstart", tile, [40 + n]);
      await synthetic("touchend", tile, [40 + n]);
    }
    const missing = await report("missing pointer events", (one) => one.reason === "suspect" && one.extra?.detector === "missing");
    const lone = missing.events.filter((entry) => entry.k === "ts" && entry.pd === 0);
    assert.ok(lone.length >= 3, "the lone touches show no pointerdown");

    // A touch held for over a minute.
    await synthetic("touchstart", tile, [50]);
    await page.evaluate(() => {
      const realNow = Date.now;
      const later = realNow() + 61000;
      Date.now = () => later;
      try {
        const target = document.querySelector("#dinosaur-screen .tile");
        const rect = target.getBoundingClientRect();
        const make = (identifier) => new Touch({ identifier, target, clientX: rect.x + 20, clientY: rect.y + 20 });
        target.dispatchEvent(new TouchEvent("touchstart", { touches: [make(50), make(51)], changedTouches: [make(51)], bubbles: true }));
      } finally {
        Date.now = realNow;
      }
    });
    await synthetic("touchend", tile, [50, 51], []);
    const held = await report("held", (one) => one.reason === "suspect" && one.extra?.detector === "held");
    assert.match(held.extra.why, /^touch 50 has been down 6\d s$/);

    // Another site's script error has no details and is only noted.
    await page.evaluate(() => window.dispatchEvent(new ErrorEvent("error", { message: "Script error." })));
    await page.waitForTimeout(300);
    assert.equal(reports.filter((one) => one.report.reason === "error").length, 0, "an opaque error is not sent");
    assert.ok((await events()).some((entry) => entry.k === "error" && entry.opaque === 1));

    // Errors are sent; a second one so soon is only noted.
    await page.evaluate(() => setTimeout(() => { throw new Error("kiosk log test error"); }));
    const error = await report("error", (one) => one.reason === "error");
    assert.equal(error.extra.message, "Uncaught Error: kiosk log test error");
    assert.match(error.extra.at, /^:\d+:\d+$|\.js:\d+:\d+$/);
    await page.evaluate(() => { Promise.reject(new Error("kiosk log test rejection")); });
    await page.waitForFunction(() => kioskLog.events.filter((entry) => entry.k === "error" && !entry.opaque).length === 2);
    assert.equal(reports.filter((one) => one.report.reason === "error").length, 1);

    // The dim sends a routine report, but only when something was touched
    // since the last report.
    await page.evaluate(() => showIdleDim());
    await page.waitForTimeout(300);
    assert.equal(reports.filter((one) => one.report.reason === "dim").length, 0, "nothing touched since the error report");
    await page.evaluate(() => wakeIdleScreen());
    await tap(tilePoint, 55);
    await page.evaluate(() => showIdleDim());
    const dim = await report("dim", (one) => one.reason === "dim");
    assert.equal(dim.state.dim, true);
    assert.ok(dim.events.some((entry) => entry.k === "dim" && entry.on === 1));
    await page.evaluate(() => {
      wakeIdleScreen();
      showIdleDim();
    });
    await page.waitForTimeout(500);
    assert.equal(reports.filter((one) => one.report.reason === "dim").length, 1, "no input, no second dim report");
    await page.evaluate(() => wakeIdleScreen());
    await page.waitForFunction(() => kioskLog.events.filter((entry) => entry.k === "dim" && entry.on === 0).length >= 2);

    // A failing endpoint costs nothing: no errors, taps still play.
    failing = true;
    const errorsBefore = errors.length;
    await page.evaluate(() => kioskLog.send("manual"));
    const before = await played();
    await tap(tilePoint, 60);
    await page.waitForFunction((count) => kioskLog.events.filter((entry) => entry.k === "play").length > count, before);
    await page.waitForTimeout(300);
    assert.equal(errors.length, errorsBefore, "a failed send raises nothing");
    failing = false;

    // The session before a reload comes home with the next boot.
    const session = await page.evaluate(() => kioskLog.session);
    reports.length = 0;
    await muteBeacons();
    await page.reload();
    await page.locator(".tile").first().waitFor();
    const reboot = await report("boot after reload", (one) => one.reason === "boot", 7000);
    assert.notEqual(reboot.session, session);
    assert.equal(reboot.prev.session, session);
    const previous = reboot.prev.events.map((entry) => entry.k);
    ["suspect", "error", "dim", "play", "pagehide"].forEach((k) => assert.ok(previous.includes(k), `the last session's ${k} came home`));
    assert.equal((await page.evaluate(() => kioskLog.events[0])).prevSession, session);
    // A new session sends its own errors, rejections too.
    await page.evaluate(() => { Promise.reject(new Error("kiosk log test rejection")); });
    const rejection = await report("rejection", (one) => one.reason === "error");
    assert.equal(rejection.extra.message, "kiosk log test rejection");
    assert.equal(rejection.extra.rejection, 1);

    // Reports stay small however busy the page was.
    await page.evaluate(() => {
      for (let n = 0; n < 900; n += 1) document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      kioskLog.send("manual");
    });
    const busy = await report("busy", (one) => one.reason === "manual");
    const sent = reports.find((one) => one.report === busy);
    assert.ok(sent.length <= 90 * 1024, `report is ${sent.length} bytes`);
    assert.ok(busy.events.length <= 300);
    assert.ok(await page.evaluate(() => kioskLog.events.length <= 500), "the ring stays bounded");
    // Over the limit, the oldest events go first.
    const trimmed = await page.evaluate(() => {
      const text = kioskLog.payload("manual", null, 8000);
      const parsed = JSON.parse(text);
      return { bytes: text.length, count: parsed.events.length, last: parsed.events.at(-1).t, newest: kioskLog.events.at(-1).t };
    });
    assert.ok(trimmed.bytes <= 8000, `trimmed to ${trimmed.bytes} bytes`);
    assert.ok(trimmed.count >= 20 && trimmed.count < 300, `${trimmed.count} events kept`);
    assert.equal(trimmed.last, trimmed.newest, "the newest event is kept");
    await page.evaluate(() => kioskLog.save());
    const savedBytes = await page.evaluate(() => localStorage.getItem("animal-sounds-kiosk-log-v1").length);
    assert.ok(savedBytes < 64 * 1024, `the saved ring is ${savedBytes} bytes`);

    // Unasked, an automated browser records but sends nothing, and a real
    // device gets its own random ID.
    const quiet = await browser.newContext({ viewport: { width: 800, height: 1340 }, hasTouch: true });
    let quietSends = 0;
    await quiet.route("**/api/diag", (route) => {
      quietSends += 1;
      return route.fulfill({ status: 200, body: "{}" });
    });
    const quietPage = await quiet.newPage();
    quietPage.on("pageerror", (error) => errors.push(error.message));
    await quietPage.goto(BASE);
    await quietPage.locator(".tile").first().waitFor();
    await quietPage.waitForTimeout(5000);
    assert.equal(quietSends, 0);
    const quietLog = await quietPage.evaluate(() => ({ device: kioskLog.device, first: kioskLog.events[0] }));
    assert.match(quietLog.device, /^k-[a-z0-9]{10}$/);
    assert.equal(quietLog.first.sending, 0);
    await quiet.close();

    const unexpected = errors.filter((message) => !PLANTED.test(message));
    assert.deepEqual(unexpected, [], "no page errors");
    console.log("Kiosk log passed: taps recorded with the guard's state, swallowed taps, missing pointer events and long holds reported, errors and the dim sent, the last session sent after a reload, sends bounded and silent when they fail, nothing sent from automated browsers unless asked.");
  } finally {
    await muteBeacons();
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
