"use strict";

// The kiosk black box is off (kiosk-log.js): no browser gets an ID, keeps a
// log or sends a report, and what an earlier visit saved is cleared. The rest
// of the app's storage is left alone. The endpoint is stubbed here;
// tests/diag-api.test.js covers it.
// Run: node tests/browser-kiosk-log.cjs [BASE]

const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");

const BASE = process.argv[2] || "http://127.0.0.1:8642";
const WEBVIEW = "Mozilla/5.0 (Linux; Android 14; Tablet; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Safari/537.36";

(async () => {
  const executablePath = process.env.BROWSER_EXECUTABLE_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath, headless: true } : { channel: "chrome", headless: true });
  const errors = [];
  const visit = async ({ userAgent, returning = false }) => {
    const context = await browser.newContext({ hasTouch: true, ...(userAgent ? { userAgent } : {}) });
    const sent = [];
    await context.addInitScript((planted) => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      if (!planted || sessionStorage.getItem("planted")) return;
      sessionStorage.setItem("planted", "1");
      localStorage.setItem("animal-sounds-device-v1", "k-earlier001");
      localStorage.setItem("animal-sounds-kiosk-log-v1", JSON.stringify({ session: "old", events: [{ t: 1, k: "pd" }] }));
      localStorage.setItem("animal-sounds-kiosk-log-send", "1");
      localStorage.setItem("something-else", "kept");
    }, returning);
    await context.route("**/api/diag", (route) => {
      sent.push(route.request().method());
      return route.fulfill({ status: 410, contentType: "application/json", body: '{"error":"the log is off"}' });
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    // Reports used to go at 4 s, after an error, and as the page is left.
    await page.addInitScript(() => {
      const real = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = (url, body) => { sessionStorage.setItem("beacon", String(url)); return real(url, body); };
    });
    await page.goto(BASE);
    await page.locator(".tile").first().waitFor();
    await page.touchscreen.tap(400, 400);
    await page.waitForTimeout(5000);
    await page.reload();
    await page.locator(".tile").first().waitFor();
    const kept = await page.evaluate(() => ({
      log: typeof kioskLog,
      keys: Object.keys(localStorage).filter((key) => /device|kiosk-log/.test(key)),
      other: localStorage.getItem("something-else"),
      beacon: sessionStorage.getItem("beacon"),
    }));
    await context.close();
    return { sent, ...kept };
  };

  try {
    for (const [who, options] of [
      ["a first visit", {}],
      ["a visitor with an earlier ID and log", { returning: true }],
      ["the tablet's kind of browser, first visit", { userAgent: WEBVIEW }],
      ["the tablet's kind of browser with an earlier ID and log", { userAgent: WEBVIEW, returning: true }],
    ]) {
      const seen = await visit(options);
      assert.deepEqual(seen.sent, [], `${who} sends nothing`);
      assert.equal(seen.beacon, null, `${who} sends nothing on leaving`);
      assert.deepEqual(seen.keys, [], `${who} keeps no ID and no log`);
      assert.equal(seen.log, "undefined", `${who} is not logged`);
      assert.equal(seen.other, options.returning ? "kept" : null, `${who} keeps the app's other storage`);
    }
    assert.deepEqual(errors, [], "no page errors");
    console.log("Kiosk log off: no ID, no log and no report from a first visit, a returning one or the tablet's kind of browser, and earlier ones are cleared.");
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
