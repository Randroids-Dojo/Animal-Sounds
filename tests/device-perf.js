// Frame-rate survey for a real device. Load the app, then run this file in
// the page (a WebView harness's evaluateJavascript, DevTools, or Playwright's
// addScriptTag). It wakes the app, then visits the pages that animate, idle
// and then busy, and measures every requestAnimationFrame interval. The
// result is a JSON line on the console starting "DEVICE_PERF " and is also
// left in window.devicePerf. Nothing is saved; reload the app afterwards.
// It takes about four minutes.
(() => {
  "use strict";
  const IDLE_MS = 5000;
  const BUSY_MS = 6000;
  const SETTLE_MS = 1500;
  // [group, page, what to do for the busy part, or null]
  const PLAN = [
    ["learn", "animals", null],
    ["learn", "words", null],
    ["games", "puzzle", null],
    ["games", "house", null],
    // A round: the fists shake to the count and open.
    ["games", "rps", () => rpsBoard.choose("rock")],
    ["games", "boards", () => boardGames.tap("ttt", 4)],
    ["pets", "fish", () => { fishTank.feed(); setTimeout(() => fishTank.feed(), 1500); }],
    ["pets", "turtle", () => petBoards.turtle.action("feed")],
    ["pets", "puppy", () => petBoards.puppy.action("feed")],
    ["pets", "horse", () => petBoards.horse.action("game")],
    // All three kittens full: yawns, curling up, drifting "z"s.
    ["pets", "kittens", () => [0, 1, 2].forEach((index) => petBoards.kittens.check("full", index))],
  ];
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const round = (value, places = 1) => Math.round(value * 10 ** places) / 10 ** places;
  const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0);

  // Keeps the screen awake, as touches would.
  const keepAwake = setInterval(() => { try { recordInteraction(); } catch (_) { /* not ready */ } }, 1000);

  async function frames(ms) {
    const intervals = [];
    const board = petBoards[document.body.dataset.page];
    const before = board ? board.debug().redraws : null;
    let last = await frame();
    const end = last + ms;
    while (last < end) {
      const now = await frame();
      intervals.push(now - last);
      last = now;
    }
    const sorted = [...intervals].sort((a, b) => a - b);
    const total = intervals.reduce((sum, value) => sum + value, 0);
    const result = {
      fps: round((intervals.length / total) * 1000),
      p50: round(pct(sorted, 0.5)),
      p95: round(pct(sorted, 0.95)),
      p99: round(pct(sorted, 0.99)),
      max: round(sorted[sorted.length - 1] || 0),
      // Frames that took longer than about one and two 60 Hz frames.
      over25: intervals.filter((value) => value > 25).length,
      over50: intervals.filter((value) => value > 50).length,
      frames: intervals.length,
    };
    if (board) {
      const after = board.debug().redraws;
      result.redrawsPerS = Object.fromEntries(Object.keys(after).map((name) => [name, round(((after[name] - before[name]) / total) * 1000)]));
    }
    return result;
  }

  async function open(group, page) {
    const started = performance.now();
    const groupButton = document.querySelector(`[data-group-target="${group}"]`);
    if (groupButton.getAttribute("aria-pressed") !== "true") groupButton.click();
    if (document.body.dataset.page !== page) document.querySelector(`[data-page-target="${page}"]`).click();
    const handled = performance.now() - started;
    await frame();
    await frame();
    return { handledMs: round(handled), toSecondFrameMs: round(performance.now() - started) };
  }

  function gpu() {
    try {
      const gl = document.createElement("canvas").getContext("webgl");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch (_) {
      return null;
    }
  }

  async function run() {
    const out = {
      userAgent: navigator.userAgent,
      gpu: gpu(),
      screen: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      cores: navigator.hardwareConcurrency,
      memoryGb: navigator.deviceMemory,
      pages: {},
    };
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav) out.startup = { domContentLoadedMs: round(nav.domContentLoadedEventEnd), loadMs: round(nav.loadEventEnd) };
    const paint = performance.getEntriesByName("first-contentful-paint")[0];
    if (paint && out.startup) out.startup.firstContentfulPaintMs = round(paint.startTime);
    try { recordInteraction(); } catch (_) { /* not ready */ }
    // How long one puppy drawing takes in software, from the pose sweep.
    try {
      await open("pets", "puppy");
      await wait(SETTLE_MS);
      const started = performance.now();
      const sweep = petBoards.puppy.check("poses");
      out.puppyPoseSoftwareMs = round((performance.now() - started) / sweep.poses, 2);
    } catch (error) {
      out.puppyPoseSoftwareMs = String(error);
    }
    for (const [group, page, busy] of PLAN) {
      const entry = {};
      entry.switch = await open(group, page);
      await wait(page === "turtle" ? 2600 : SETTLE_MS);
      entry.idle = await frames(IDLE_MS);
      if (busy) {
        busy();
        entry.busy = await frames(BUSY_MS);
      }
      out.pages[page] = entry;
    }
    clearInterval(keepAwake);
    window.devicePerf = out;
    console.log(`DEVICE_PERF ${JSON.stringify(out)}`);
    return out;
  }

  window.devicePerfDone = run().catch((error) => {
    clearInterval(keepAwake);
    console.log(`DEVICE_PERF ${JSON.stringify({ error: String(error && error.stack || error) })}`);
  });
})();
