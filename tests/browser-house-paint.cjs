"use strict";

// Run against the local static server (or pass a deployed URL). Counts how
// much drawing the House tab asks of Chrome while a thing is carried, from
// a trace rather than by timing it: the carried thing's layer only
// translates and is drawn about once, the room and everything else are
// not redrawn while it moves, no canvas is painted during the carry, and
// the frame callbacks stay small with the CPU slowed six times. Before a
// clean result is trusted, each check is shown the fault it guards against
// and must flag it. GPU compositing stays on with a software backend so
// the layer tree is available. Counts describe this browser run, not the
// tablet's frame rate. Everything over the room's canvas gets a layer of
// its own anyway, so the faults are ones that really cost drawing.
// ONE_FAULT="room repaint" (or ONE_FAULT= for none) measures just one run.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");

const CATEGORIES = ["devtools.timeline", "disabled-by-default-devtools.timeline", "cc", "viz"];
const LIMITS = { carriedRasters: 2, otherRasters: 4, slowFrameMs: 4 };
const FAULTS = {
  // The carried thing redrawn on every frame of the carry: a patch inside
  // its layer changes each frame.
  "carried thing redrawn": { script: `
    let turn = 0;
    const redraw = () => {
      const shadow = document.querySelector(".house-thing.held .house-thing-shadow");
      if (shadow) {
        turn += 37;
        Object.assign(shadow.style, { display: "block", width: "60px", height: "60px", background: "linear-gradient(" + turn + "deg, #F0F, #0F0)" });
      }
      requestAnimationFrame(redraw);
    };
    redraw();` },
  // The carried thing scaled while it moves.
  "scaled carry": ".house-thing.held { scale: 1.06; }",
  // Part of the room redrawn on every frame.
  "room repaint": { script: `
    const patch = document.createElement("div");
    Object.assign(patch.style, { position: "absolute", left: "10%", top: "10%", width: "60%", height: "30%", pointerEvents: "none" });
    document.querySelector(".house-room").append(patch);
    let turn = 0;
    const redraw = () => {
      turn += 37;
      patch.style.background = "linear-gradient(" + turn + "deg, rgba(255, 0, 255, 0.2), rgba(0, 255, 0, 0.2))";
      requestAnimationFrame(redraw);
    };
    redraw();` },
  // Frame callbacks four milliseconds slower.
  "slow motion": { script: "const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (callback) => raf((time) => { const end = performance.now() + 4; while (performance.now() < end); callback(time); });" },
};

function traceEvents(buffer) {
  const trace = JSON.parse(buffer.toString());
  const all = trace.traceEvents || trace;
  return all.filter((event) => event.ph === "X");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

  async function measure(fault) {
    const context = await browser.newContext({ viewport: { width: 800, height: 1340 }, hasTouch: true });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map((point) => ({ ...point, id: 1, radiusX: 8, radiusY: 8, force: 1 })),
    });
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const glide = async (points) => {
      for (const point of points) {
        await touch("touchMove", [point]);
        await wait(16);
      }
    };
    const line = (from, to, steps) => Array.from({ length: steps }, (_, i) => ({
      x: from.x + (to.x - from.x) * (i + 1) / steps,
      y: from.y + (to.y - from.y) * (i + 1) / steps,
    }));
    let layers = [];
    await cdp.send("DOM.enable");
    await cdp.send("LayerTree.enable");
    cdp.on("LayerTree.layerTreeDidChange", (event) => { if (event.layers) layers = event.layers; });
    const layerOf = async (expression) => {
      const { result } = await cdp.send("Runtime.evaluate", { expression });
      const { node } = await cdp.send("DOM.describeNode", { objectId: result.objectId, depth: -1 });
      const descendants = new Set();
      const collect = (child) => {
        descendants.add(child.backendNodeId);
        (child.children || []).forEach(collect);
      };
      collect(node);
      return layers.find((layer) => layer.backendNodeId === node.backendNodeId && layer.drawsContent)
        || layers.find((layer) => descendants.has(layer.backendNodeId) && layer.drawsContent);
    };
    const traced = async (run) => {
      await browser.startTracing(page, { categories: CATEGORIES });
      const extra = await run();
      return { events: traceEvents(await browser.stopTracing()), ...extra };
    };

    await page.goto(process.argv[2] || "http://127.0.0.1:8642");
    await page.locator(".tile").first().waitFor();
    await page.locator("#idle-dim").tap();
    await page.locator('[data-group-target="games"]').tap();
    await page.locator('[data-page-target="house"]').tap();
    await page.waitForFunction(() => houseBoard.debug().geometry && !houseBoard.debug().running);
    if (typeof FAULTS[fault] === "string") await page.addStyleTag({ content: FAULTS[fault] });
    else if (fault) await page.evaluate(FAULTS[fault].script);
    await wait(900);
    // Canvas painting from here on. The header's Today timer redraws its
    // strip once a second whatever the tab, so it is held still.
    await page.evaluate(() => {
      window.renderDailyTime = () => {};
      window.painted = 0;
      for (const name of ["fillText", "strokeText", "drawImage", "fillRect", "stroke", "fill"]) {
        const original = CanvasRenderingContext2D.prototype[name];
        CanvasRenderingContext2D.prototype[name] = function counted(...args) {
          window.painted += 1;
          return original.apply(this, args);
        };
      }
    });
    const state = await page.evaluate(() => houseBoard.debug());
    const screen = (x, y) => ({ x: state.origin.left + x, y: state.origin.top + y });
    // Carry the car in loops over the floor, away from every home.
    const car = state.things.find((entry) => entry.id === "car");
    const from = screen((car.grab.left + car.grab.right) / 2, (car.grab.top + car.grab.bottom) / 2);
    const middle = screen(state.geometry.inner.left + 150, state.geometry.inner.top + 0.62 * (state.geometry.inner.bottom - state.geometry.inner.top));
    await touch("touchStart", [from]);
    await glide(line(from, middle, 20));
    await wait(300);
    const paintedAtPickup = await page.evaluate(() => window.painted);
    await cdp.send("DOM.getDocument", { depth: -1 });
    await cdp.send("LayerTree.disable");
    await cdp.send("LayerTree.enable");
    await page.screenshot();
    const loops = Array.from({ length: 150 }, (_, i) => ({
      x: middle.x + 70 * Math.cos(i / 75 * 2 * Math.PI) - 70,
      y: middle.y + 50 * Math.sin(i / 75 * 2 * Math.PI),
    }));
    const carried = await traced(async () => {
      await glide(loops);
      const held = page.locator(".house-thing.held");
      const translates = await held.evaluate((element) => {
        const style = getComputedStyle(element);
        const { a, b, c, d } = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform);
        const art = getComputedStyle(element.querySelector(".house-thing-art"));
        return a === 1 && b === 0 && c === 0 && d === 1 && style.scale === "none" && style.rotate === "none"
          && art.transform === "none" && (art.rotate === "none" || art.rotate === "0deg");
      });
      return { translates, layer: await layerOf('document.querySelector(".house-thing.held")') };
    });
    const painted = await page.evaluate(() => window.painted) - paintedAtPickup;
    // Slowed six times, for the frame times.
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    const slowed = await traced(async () => {
      await glide(loops.slice(0, 90));
      await touch("touchEnd", []);
      await wait(800);
      return {};
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    // The detector must see painting: a room paints its canvases.
    const before = await page.evaluate(() => window.painted);
    await page.evaluate(() => houseBoard.showRoom("kitchen"));
    const paintedByRoom = await page.evaluate(() => window.painted) - before;
    const frames = carried.events.filter((event) => event.name === "Display::DrawAndSwap").length;
    assert.ok(frames > 60, `the compositor drew the carry: ${frames} frames`);
    const rasters = carried.events.filter((event) => event.name === "RasterTask");
    const callbacks = slowed.events.filter((event) => event.name === "FireAnimationFrame").map((event) => event.dur / 1000).sort((a, b) => a - b);
    const own = Number(carried.layer?.layerId ?? NaN);
    const result = {
      ownLayer: Boolean(carried.layer),
      translates: carried.translates,
      carriedRasters: new Set(rasters.filter((event) => event.args.tileData.layerId === own)
        .map((event) => event.args.tileData.sourceFrameNumber)).size,
      otherRasters: new Set(rasters.filter((event) => event.args.tileData.layerId !== own)
        .map((event) => event.args.tileData.sourceFrameNumber)).size,
      frameCallbacks: callbacks.length,
      slowFrameMs: Number((callbacks[Math.floor(callbacks.length * 0.95)] || 0).toFixed(2)),
      painted,
      paintedByRoom,
      allRasters: rasters.length,
      slowedRasters: slowed.events.filter((event) => event.name === "RasterTask").length,
    };
    assert.deepEqual(errors, []);
    await context.close();
    return result;
  }

  function broken(result) {
    const found = Object.keys(LIMITS).filter((key) => result[key] > LIMITS[key]);
    if (!result.translates) found.push("translates");
    if (result.painted) found.push("painted");
    return found;
  }

  try {
    if (process.env.ONE_FAULT !== undefined) {
      console.log(JSON.stringify(await measure(process.env.ONE_FAULT || null)));
      return;
    }
    const faults = {};
    for (const fault of Object.keys(FAULTS)) {
      const result = await measure(fault);
      faults[fault] = { ...result, flagged: broken(result) };
    }
    assert.ok(faults["carried thing redrawn"].flagged.includes("carriedRasters"), `sees the carried thing redrawn: ${JSON.stringify(faults["carried thing redrawn"])}`);
    assert.ok(faults["scaled carry"].flagged.includes("translates"), `sees a scaled carried thing: ${JSON.stringify(faults["scaled carry"])}`);
    assert.ok(faults["room repaint"].flagged.includes("otherRasters"), `sees the room redrawn: ${JSON.stringify(faults["room repaint"])}`);
    assert.ok(faults["slow motion"].flagged.includes("slowFrameMs"), `sees slow frame callbacks: ${JSON.stringify(faults["slow motion"])}`);

    const clean = await measure(null);
    assert.ok(clean.ownLayer, "the carried thing has its own layer");
    assert.ok(clean.translates, "the carried thing only translates");
    assert.ok(clean.carriedRasters <= LIMITS.carriedRasters, `the carried thing is drawn about once: ${clean.carriedRasters}`);
    assert.ok(clean.otherRasters <= LIMITS.otherRasters, `nothing else is redrawn while it moves: ${clean.otherRasters}`);
    assert.ok(clean.paintedByRoom > 0, "the canvas counter sees a room being painted");
    assert.equal(clean.painted, 0, "no canvas is painted during the carry");
    assert.ok(clean.frameCallbacks > 30, `the carry ran frame callbacks: ${clean.frameCallbacks}`);
    assert.ok(clean.slowFrameMs <= LIMITS.slowFrameMs, `frame callbacks stay small at 6x slower CPU: ${clean.slowFrameMs} ms (95th percentile)`);
    console.log(JSON.stringify({ passed: true, limits: LIMITS, clean, faults }, null, 2));
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
