"use strict";

// Run against the local static server (or pass a deployed URL). Plays the
// House tab ("Put it here") with real touches, keys and a mouse, and checks
// what a child would see.
// - layout: every room and the map fit phones (down to 320 px), the tablet
//   and both sideways, with everything to pick up and every home clear of
//   the grip band and the map button, big enough to touch, and nothing
//   scrolling. Nine tabs share one row.
// - first: the chunky block wiggles once on arrival; picking it up opens
//   the toy bin and shows where it goes; it floats above the finger with a
//   shadow where it would land; only the nearest home lights, and stays lit
//   until the finger clearly leaves; a near drop snaps it in, saved once.
// - miss: a drop on a wrong or full home or on the floor eases back in
//   about 180 ms, quietly; two misses bring a hint.
// - tap: tap a thing, then a lit home; tap it again or blank space to stop.
// - keys: focus and Enter pick a thing; Enter on a home puts it there.
// - fingers: several fingers carry several things at once, as on the
//   puzzle; a carried thing cannot be taken by another finger; a resting
//   finger and a palm move nothing; two toys let go on a home with room
//   for one leave one there and ease the other back; two things lifted
//   together over one home each click in; a touch that overlapped a carry
//   is no tap; the spare basket is no home while carried and cannot be
//   taken while it snaps into place.
// - band: the grip band picks up nothing.
// - cancel: a cancelled touch, turning the screen, hiding, dimming and
//   leaving the tab all put the thing back and save nothing.
// - basket: the mug and the sock go in the carry basket, travel on the map,
//   and come out in the kitchen and the laundry; the mug washes and dries;
//   the socks pair. The sponge wipes the crumbs.
// - house: the whole house by taps alone with the sound off, then again by
//   keys alone; the second mess; the spare toy basket moved to the rug.
// - save: reload mid-room with a full basket; a corrupt save; no storage.
// - hint: six seconds idle points at the next thing, not while a finger
//   rests on the room; a ready room points at the map button.
// - life: motion stops when nothing moves and when the tab is left; a long
//   carry keeps the screen awake.
// - reduced: reduced motion snaps and fades instead of travelling, and a
//   map hint's outline does not linger.
// - layers: the idle dim and the break screen cover the room.
// - reset: Hold needs a fingertip for three seconds and then a tap (or
//   Enter twice); a palm, two fingers or a short hold do nothing.
// - nest: bowls put away little, big, middle sink inside each other.
// - vary: each new mess scatters things anew, and a reload keeps the mess.
// - again: a second's hold on a room's again button brings its mess back
//   (strays into the carry basket, the crumbs too); a tap, a short hold or
//   a palm does nothing; keys need Enter twice; not in a finished house.
// - stars: the timer starts with the first thing put away, stops while
//   the tab is left, survives a reload, and the finished house gets 3, 2
//   or 1 stars by time, over the room and then in the hall.
// - art: nothing drawn (things, baskets, fronts, the map's pictures and
//   badges, the buttons' pictures) is cut off by its canvas.
// - old: a browser from before inert (as Test Lab's Pixel 6a WebView 95)
//   still shows and plays the tab.
// ONLY=layout,first,miss,tap,keys,fingers,band,cancel,basket,house,save,
// hint,life,reduced,layers,reset,old,art,nest,stars,vary,again runs some
// parts.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const BASE = process.argv[2] || "http://127.0.0.1:8642";
const BAND = 48;
const TABLET = { label: "tablet", width: 800, height: 1340 };
const PHONE = { label: "phone", width: 412, height: 800 };
const VIEWPORTS = [
  PHONE,
  { label: "small phone", width: 360, height: 740 },
  { label: "tiny phone", width: 320, height: 568 },
  TABLET,
  { label: "tablet sideways", width: 1340, height: 800 },
  { label: "phone sideways", width: 800, height: 412 },
  { label: "tiny phone sideways", width: 568, height: 320 },
];
const ROOMS = ["living", "kitchen", "laundry", "playroom"];
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const runs = (part) => !ONLY.length || ONLY.includes(part);
const evidence = fs.mkdtempSync(path.join(os.tmpdir(), "animal-house-"));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const KEY = "animal-sounds-house-v1";

async function openHouse(browser, viewport = TABLET, { saved, storage = true, reduced = false, noInert = false } = {}) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    hasTouch: true,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // A WebView from before inert (Chrome 101 and older; Test Lab's Pixel 6a
  // had 95): the property does not exist.
  if (noInert) await page.addInitScript(() => { delete HTMLElement.prototype.inert; });
  await page.addInitScript(([key, value, allowed]) => {
    const realNow = Date.now.bind(Date);
    let offset = 0;
    Date.now = () => realNow() + offset;
    window.advanceClock = (ms) => { offset += ms; };
    if (!allowed) {
      // No storage at all, as in some locked-down browsers.
      Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new Error("storage is off"); } });
    } else if (value !== undefined && !sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    }
  }, [KEY, saved === undefined ? null : saved, storage]);

  const down = new Map();
  const send = (type, points) => cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map((point) => ({ radiusX: 8, radiusY: 8, force: 1, ...point })),
  });
  const press = async (id, point, extra = {}) => {
    down.set(id, { ...point, id, ...extra });
    await send("touchStart", [...down.values()]);
  };
  const shift = async (id, point, extra = {}) => {
    down.set(id, { ...down.get(id), ...point, ...extra });
    await send("touchMove", [...down.values()]);
  };
  const lift = async (id) => {
    const point = down.get(id);
    down.delete(id);
    await send("touchEnd", [point]);
  };
  const cancel = async () => {
    down.clear();
    await send("touchCancel", []);
  };
  const line = (from, to, steps) => Array.from({ length: steps }, (_, i) => ({
    x: from.x + (to.x - from.x) * (i + 1) / steps,
    y: from.y + (to.y - from.y) * (i + 1) / steps,
  }));
  const glide = async (id, points, gap = 16) => {
    for (const point of points) {
      await shift(id, point);
      await wait(gap);
    }
  };
  const tap = async (point, id = 7) => {
    await press(id, point);
    await wait(50);
    await lift(id);
    await wait(60);
  };
  const debug = () => page.evaluate(() => houseBoard.debug());
  const until = async (label, test, timeout = 4000) => {
    const started = Date.now();
    for (;;) {
      const value = await debug();
      if (test(value)) return value;
      if (Date.now() - started > timeout) throw new Error(`${label}: ${JSON.stringify({ ...value, log: value.log.slice(-8), things: undefined })}`);
      await wait(30);
    }
  };
  const quiet = () => until("everything comes to rest", (value) => !value.running && !value.tweens && !value.drag, 5000);
  const screenOf = (state, x, y) => ({ x: state.origin.left + x, y: state.origin.top + y });
  const thing = (state, id) => state.things.find((entry) => entry.id === id);
  // The middle of what a finger can grab, on screen.
  const grabPoint = (state, id) => {
    const entry = thing(state, id);
    assert.ok(entry, `${id} is in the room`);
    return screenOf(state, (entry.grab.left + entry.grab.right) / 2, (entry.grab.top + entry.grab.bottom) / 2);
  };
  const homes = (id) => page.evaluate((which) => houseBoard.homesOf(which), id);
  const hitCenter = (state, hit) => screenOf(state, (hit.left + hit.right) / 2, (hit.top + hit.bottom) / 2);
  const homePoint = async (id, target) => {
    const state = await debug();
    const found = (await homes(id)).find((entry) => entry.id === target);
    assert.ok(found, `${target} takes the ${id}`);
    return hitCenter(state, found.hit);
  };
  // Carries a thing from its middle to a point, stopping before lifting.
  const carry = async (id, to, { finger = 1, steps = 12 } = {}) => {
    const state = await debug();
    const from = grabPoint(state, id);
    await press(finger, from);
    await glide(finger, line(from, to, steps));
    await wait(40);
    await lift(finger);
  };
  const putAway = async (id, target) => {
    await carry(id, await homePoint(id, target));
    await quiet();
  };
  const saves = async () => (await debug()).log.filter((entry) => entry.type === "save").length;
  // A spot on the floor clear of every thing and every home, by 24 px, as a
  // finger on empty floor (each mess puts things somewhere new).
  const emptyFloor = async () => {
    const state = await debug();
    const homes = await page.evaluate(() => houseBoard.targetsHere().map((target) => target.hit));
    const busy = [...state.things.map((entry) => entry.grab), ...homes];
    const { inner } = state.geometry;
    for (let y = inner.bottom - 20; y > (inner.top + inner.bottom) / 2; y -= 12) {
      for (let x = inner.left + 24; x < inner.right - 24; x += 12) {
        if (!busy.some((box) => x > box.left - 24 && x < box.right + 24 && y > box.top - 24 && y < box.bottom + 24)) return screenOf(state, x, y);
      }
    }
    throw new Error("no empty floor");
  };
  const logOf = async (type) => (await debug()).log.filter((entry) => entry.type === type);
  const tabCenter = (name) => page.locator(`[data-page-target="${name}"], [data-group-target="${name}"]`).evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  });
  const center = (selector) => page.locator(selector).evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  });
  // As a child would: the page's group button when its shelf is hidden,
  // which opens the page last shown in that group, then the page's own tab
  // if that was another page.
  const openTab = async (name) => {
    const group = await page.locator(`[data-page-target="${name}"]`).evaluate((tab) => {
      const row = tab.closest(".page-tab-row");
      return row.hidden ? row.dataset.group : null;
    });
    if (group) await tap(await center(`[data-group-target="${group}"]`));
    if (await page.evaluate(() => document.body.dataset.page) !== name) await tap(await tabCenter(name));
  };
  const goHome = async () => {
    await tap(await center(".house-home"));
    await until("the map shows", (value) => value.view === "map");
  };
  const goRoom = async (roomId) => {
    await tap(await center(`.house-tile[data-room="${roomId}"]`));
    await until(`the ${roomId} shows`, (value) => value.view === roomId);
    await quiet();
  };

  await page.goto(BASE);
  await page.locator(".tile").first().waitFor();
  await page.evaluate(() => {
    window.sounds = [];
    for (const [name, make] of Object.entries(houseSounds)) {
      houseSounds[name] = (...args) => {
        window.sounds.push({ name, t: performance.now() });
        return make(...args);
      };
    }
  });
  // Wake the app, then open the tab with a real tap.
  await tap({ x: viewport.width / 2, y: viewport.height / 2 });
  await wait(150);
  await openTab("house");
  await until("the house shows", (value) => value.view && (value.view === "map" || value.geometry));
  await quiet();
  return {
    context, page, cdp, errors, press, shift, lift, cancel, glide, line, tap, debug, until, quiet, screenOf, thing,
    grabPoint, homes, homePoint, hitCenter, carry, putAway, saves, logOf, tabCenter, openTab, center, goHome, goRoom, emptyFloor,
  };
}

function bandFree(rect, width, height, label) {
  assert.ok(rect.left >= BAND - 0.5 && rect.right <= width - BAND + 0.5 && rect.bottom <= height - BAND + 0.5 && rect.top >= BAND - 0.5,
    `${label} is clear of the grip band: ${JSON.stringify(rect)}`);
}

function overlaps(a, b) {
  return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
}

// ---------- layout ----------

async function checkLayout(browser) {
  const sizes = [];
  for (const viewport of VIEWPORTS) {
    const house = await openHouse(browser, viewport);
    const { page } = house;
    const label = `${viewport.label} ${viewport.width}x${viewport.height}`;
    // The group buttons, then the Games shelf.
    const rows = await page.evaluate(() => [".group-tabs button", ".page-tab-row:not([hidden]) button"]
      .map((selector) => [...document.querySelectorAll(selector)].map((tab) => {
        const rect = tab.getBoundingClientRect();
        return { middle: rect.top + rect.height / 2, clipped: tab.scrollWidth > tab.clientWidth + 1 || tab.scrollHeight > tab.clientHeight + 1, text: tab.textContent.trim() };
      })));
    assert.deepEqual(rows.map((row) => row.length), [3, 3], `${label}: three groups, and three games on the shelf`);
    // The chosen group's tab is taller, so a row shares a middle line.
    for (const row of rows) assert.ok(row.every((tab) => Math.abs(tab.middle - row[0].middle) < 1.5), `${label}: ${row.map((tab) => tab.text).join(", ")} share a row`);
    assert.deepEqual(rows.flat().filter((tab) => tab.clipped).map((tab) => tab.text), [], `${label}: every tab fits`);
    for (const roomId of ROOMS) {
      await page.evaluate((id) => houseBoard.showRoom(id), roomId);
      await house.quiet();
      // With the carry basket showing too, and one thing put away so the
      // again button shows.
      await page.evaluate((id) => {
        let next = HouseGame.fresh(0, { seed: 21 });
        if (id !== "living" && id !== "playroom") {
          next = HouseGame.place(HouseGame.place(next, "mug", HouseGame.CARRY, "living").state, "sock-striped", HouseGame.CARRY, "living").state;
        }
        const first = HouseGame.ITEM_IDS.find((thing) => HouseGame.ITEMS[thing].room === id && !HouseGame.ITEMS[thing].to);
        next = HouseGame.place(next, first, HouseGame.homesFor(next, first, id)[0], id).state;
        houseBoard.setState({ ...next, view: id });
      }, roomId);
      await house.quiet();
      const state = await house.debug();
      const { origin } = state;
      const toScreen = (rect) => ({ left: rect.left + origin.left, right: rect.right + origin.left, top: rect.top + origin.top, bottom: rect.bottom + origin.top });
      const homeRect = { left: state.home.left, top: state.home.top, right: state.home.left + state.home.width, bottom: state.home.top + state.home.height };
      bandFree(homeRect, viewport.width, viewport.height, `${label} ${roomId}: the map button`);
      const againRect = await page.evaluate(() => {
        const button = document.querySelector(".house-again");
        const rect = button.getBoundingClientRect();
        return button.hidden ? null : { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
      });
      assert.ok(againRect, `${label} ${roomId}: the again button shows once something is put away`);
      bandFree(againRect, viewport.width, viewport.height, `${label} ${roomId}: the again button`);
      const movable = state.things.filter((entry) => entry.movable);
      assert.ok(movable.length > 0, `${label} ${roomId}: things to put away`);
      for (const entry of movable) {
        const grab = toScreen(entry.grab);
        assert.ok(grab.right - grab.left >= 48 - 0.01 && grab.bottom - grab.top >= 48 - 0.01, `${label} ${roomId}: ${entry.id} has a 48 px grab area`);
        bandFree({ ...grab, left: Math.max(grab.left, BAND), right: Math.min(grab.right, viewport.width - BAND) }, viewport.width, viewport.height, `${label} ${roomId}: ${entry.id}`);
        // The thing's own middle is well inside the playable area.
        const mid = { x: (grab.left + grab.right) / 2, y: (grab.top + grab.bottom) / 2 };
        assert.ok(mid.x > BAND && mid.x < viewport.width - BAND && mid.y < viewport.height - BAND, `${label} ${roomId}: ${entry.id}'s middle is touchable`);
        assert.ok(!overlaps(grab, homeRect), `${label} ${roomId}: ${entry.id} is clear of the map button`);
        assert.ok(!overlaps(grab, againRect), `${label} ${roomId}: ${entry.id} is clear of the again button`);
        for (const home of await house.homes(entry.id)) {
          const hit = toScreen(home.hit);
          const midX = (hit.left + hit.right) / 2;
          const midY = (hit.top + hit.bottom) / 2;
          assert.ok(midX > BAND && midX < viewport.width - BAND && midY > BAND && midY < viewport.height - BAND, `${label} ${roomId}: ${home.id} is touchable`);
          assert.ok(!(midX > againRect.left && midX < againRect.right && midY > againRect.top && midY < againRect.bottom), `${label} ${roomId}: ${home.id} is not under the again button`);
        }
      }
      const scroll = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth, innerHeight, innerWidth }));
      assert.ok(scroll.height <= scroll.innerHeight + 1 && scroll.width <= scroll.innerWidth + 1, `${label} ${roomId}: nothing scrolls`);
      const smallest = Math.min(...movable.map((entry) => Math.min(entry.grab.right - entry.grab.left, entry.grab.bottom - entry.grab.top)));
      sizes.push({ label, roomId, scale: Number(state.geometry.scale.toFixed(3)), stage: state.stage, smallest: Math.round(smallest) });
      await page.screenshot({ path: path.join(evidence, `layout-${viewport.label.replace(/ /g, "-")}-${roomId}.png`) });
    }
    await page.evaluate(() => houseBoard.showMap());
    await wait(100);
    const tiles = await page.evaluate(() => [...document.querySelectorAll(".house-tile")].map((tile) => {
      const rect = tile.getBoundingClientRect();
      return { room: tile.dataset.room, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    }));
    tiles.forEach((tile) => {
      bandFree(tile, viewport.width, viewport.height, `${label}: the ${tile.room} tile`);
      // At least the design's 48 px touch size; on most screens far more.
      assert.ok(tile.right - tile.left >= 48 && tile.bottom - tile.top >= 48, `${label}: the ${tile.room} tile is big enough to touch`);
    });
    const reset = await page.evaluate(() => {
      const button = document.querySelector(".house-reset");
      const rect = button.getBoundingClientRect();
      return { shown: !button.hidden, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    });
    assert.ok(reset.shown, `${label}: the Hold button shows while there is a mess to bring back`);
    tiles.forEach((tile) => assert.ok(!overlaps(reset, tile), `${label}: the Hold button is clear of the ${tile.room} tile`));
    await page.screenshot({ path: path.join(evidence, `layout-${viewport.label.replace(/ /g, "-")}-map.png`) });
    assert.deepEqual(house.errors, [], `${label}: no page errors`);
    await house.context.close();
  }
  console.table(sizes);
  console.log("layout: every room and the map fit every screen");
}

// ---------- first move ----------

async function checkFirst(browser) {
  const house = await openHouse(browser, PHONE);
  const { page } = house;
  let state = await house.debug();
  assert.equal(state.view, "living", "a new house opens in the living room");
  await house.until("the block wiggles once on arrival", (value) => value.log.some((entry) => entry.type === "wiggle" && entry.id === "block"), 2000);
  const from = house.grabPoint(state, "block");
  const savesBefore = await house.saves();
  await house.press(1, from);
  await house.shift(1, { x: from.x + 2, y: from.y - 2 });
  await wait(40);
  assert.equal((await house.debug()).drag, null, "a few pixels is not yet a carry");
  await house.shift(1, { x: from.x + 10, y: from.y - 10 });
  await wait(150);
  state = await house.debug();
  assert.equal(state.drag?.id, "block", "moving picks the block up at once");
  assert.ok(state.spots.includes("living.bin"), "the toy bin shows where it goes");
  // Each outline is really drawn: most of its canvas is the block's shape.
  const ghosts = await page.evaluate(() => [...document.querySelectorAll(".house-spot-ghost canvas")].map((canvas) => {
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 20) painted += 1;
    return painted / (canvas.width * canvas.height);
  }));
  assert.ok(ghosts.length >= 2 && ghosts.every((share) => share > 0.25), `the block's outline is drawn at each home: ${ghosts.map((share) => share.toFixed(2))}`);
  assert.equal(state.lid, true, "and the bin's lid opens a little");
  const held = house.thing(state, "block");
  assert.ok(Math.abs(held.x - state.drag.x) < 1 && Math.abs(held.y - (state.drag.y + 0) + 20) < 1, `the block floats 20 px above the finger: ${JSON.stringify({ held, drag: state.drag })}`);
  const shadow = await page.locator(".house-drop-shadow").evaluate((element) => element.style.transform.match(/-?[\d.]+/g).map(Number));
  assert.ok(Math.abs(shadow[1] - state.drag.x) < 1 && Math.abs(shadow[2] - state.drag.y) < 1, `with its shadow where it would land: ${shadow}`);
  // Near the bin, not on it: the padding still takes it.
  const bin = (await house.homes("block")).find((home) => home.id === "living.bin").hit;
  const near = house.screenOf(state, bin.left - 8, (bin.top + bin.bottom) / 2);
  await house.glide(1, house.line({ x: from.x + 10, y: from.y - 10 }, near, 10));
  await wait(60);
  state = await house.debug();
  assert.deepEqual(state.lit, ["living.bin"], "only the nearest home lights");
  // A little further out it stays lit, until the finger clearly leaves.
  await house.shift(1, house.screenOf(state, bin.left - 24, (bin.top + bin.bottom) / 2));
  await wait(60);
  assert.deepEqual((await house.debug()).lit, ["living.bin"], "and stays lit as the finger wavers");
  await house.shift(1, house.screenOf(state, bin.left - 90, (bin.top + bin.bottom) / 2 - 140));
  await wait(60);
  assert.deepEqual((await house.debug()).lit, [], "until the finger clearly leaves");
  await house.glide(1, house.line(house.screenOf(state, bin.left - 90, (bin.top + bin.bottom) / 2 - 140), near, 6));
  await wait(60);
  assert.deepEqual((await house.debug()).lit, ["living.bin"]);
  const released = Date.now();
  await house.lift(1);
  state = await house.quiet();
  const snapMs = Date.now() - released;
  assert.deepEqual(state.state.place.block, { at: "living.bin", slot: 0 }, "a near drop snaps it into the bin");
  assert.ok(snapMs < 600, `quickly: ${snapMs} ms`);
  assert.equal(await house.saves(), savesBefore + 1, "saved once");
  const sounds = await page.evaluate(() => window.sounds.map((sound) => sound.name));
  assert.ok(sounds.includes("pickup") && sounds.includes("snap"), `a pick-up sound and a click: ${sounds}`);
  assert.equal(state.lid, false, "the lid settles");
  const block = house.thing(state, "block");
  assert.equal(block.movable, false, "a thing put away stays put");
  // The next thing is already in view.
  assert.ok(state.things.some((entry) => entry.movable), "the next thing is already in view");
  await page.screenshot({ path: path.join(evidence, "first-move.png") });
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log(`first: the block picked up, shown home, snapped in (${snapMs} ms to rest) and saved once`);
}

// ---------- misses ----------

async function checkMiss(browser) {
  const house = await openHouse(browser, TABLET);
  const { page } = house;
  let state = await house.debug();
  const start = house.thing(state, "ball");
  const savesBefore = await house.saves();
  // A wrong home: the bookshelf's book row.
  const shelf = (await page.evaluate(() => houseBoard.targetsHere())).find((target) => target.id === "living.shelf");
  for (let round = 1; round <= 2; round += 1) {
    await house.carry("ball", house.hitCenter(state, shelf.hit));
    const released = Date.now();
    state = await house.until("the ball eases back", (value) => !value.tweens && !value.drag);
    const back = Date.now() - released;
    const ball = house.thing(state, "ball");
    assert.ok(Math.abs(ball.x - start.x) < 0.5 && Math.abs(ball.y - start.y) < 0.5, "back where it was");
    assert.ok(back < 500, `in about 180 ms (${back} ms to rest)`);
    assert.equal(state.state.place.ball, undefined, "nothing lost or moved");
    const misses = await house.logOf("miss");
    assert.equal(misses.at(-1).on, "living.shelf");
    assert.equal(misses.at(-1).count, round);
  }
  assert.equal(await house.saves(), savesBefore, "a miss saves nothing");
  await house.until("two misses bring a hint", (value) => value.log.some((entry) => entry.type === "hint" && entry.item === "ball")
    && value.log.filter((entry) => entry.type === "wiggle" && entry.id === "ball").length >= 1, 1500);
  const sounds = await page.evaluate(() => window.sounds.map((sound) => sound.name));
  assert.equal(sounds.filter((name) => name === "miss").length, 2, "a soft sound each time");
  // A full home: the top of the shelf holds one toy.
  await house.putAway("car", "living.shelf-top");
  state = await house.debug();
  const top = (await page.evaluate(() => houseBoard.targetsHere())).find((target) => target.id === "living.shelf-top");
  await house.carry("block", house.hitCenter(state, top.hit));
  state = await house.quiet();
  assert.equal(state.state.place.block, undefined, "a full home takes nothing more");
  assert.equal((await house.logOf("miss")).at(-1).on, "living.shelf-top");
  // Let go on the floor, far from any home: back again. Empty floor, not a
  // spot beside the block: each mess starts the block near the toy bin.
  const blockStart = house.thing(state, "block");
  await house.carry("block", await house.emptyFloor());
  state = await house.quiet();
  assert.equal(state.state.place.block, undefined);
  assert.ok(Math.abs(house.thing(state, "block").x - blockStart.x) < 0.5);
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("miss: wrong, full and floor drops ease back quietly; two misses bring a hint");
}

// ---------- tap instead ----------

async function checkTap(browser) {
  const house = await openHouse(browser, PHONE);
  const { page } = house;
  let state = await house.debug();
  await house.tap(house.grabPoint(state, "car"));
  state = await house.debug();
  assert.equal(state.selected, "car", "a tap picks the car");
  assert.deepEqual([...state.lit].sort(), ["living.bin", "living.shelf-top"], "and lights every home it can go to");
  // Blank floor stops.
  const blank = await house.emptyFloor();
  await house.tap(blank);
  assert.equal((await house.debug()).selected, null, "a tap on blank space stops");
  await house.tap(house.grabPoint(state, "car"));
  await house.tap(house.grabPoint(state, "car"));
  assert.equal((await house.debug()).selected, null, "a second tap on the thing stops");
  await house.tap(house.grabPoint(state, "car"));
  await house.tap(house.grabPoint(state, "ball"));
  assert.equal((await house.debug()).selected, "ball", "a tap on another thing picks that instead");
  const bin = await house.homePoint("ball", "living.bin");
  await house.tap(bin);
  state = await house.quiet();
  assert.equal(state.state.place.ball?.at, "living.bin", "a tap on a lit home puts it there");
  assert.equal(state.selected, null);
  // Taps drift; up to 12 px is still a tap, on a thing, a home or the floor.
  const drift = async (point) => {
    await house.press(5, point);
    await house.glide(5, house.line(point, { x: point.x + 7, y: point.y + 3 }, 3), 12);
    await house.lift(5);
    await wait(250);
  };
  state = await house.debug();
  await drift(house.grabPoint(state, "car"));
  assert.equal((await house.debug()).selected, "car", "a drifting tap picks the car");
  await drift(await house.emptyFloor());
  assert.equal((await house.debug()).selected, null, "a drifting tap on the floor stops");
  await drift(house.grabPoint(state, "car"));
  await drift(await house.homePoint("car", "living.bin"));
  state = await house.quiet();
  assert.equal(state.state.place.car?.at, "living.bin", "a drifting tap on a lit home puts it there");
  // A long press is not a tap.
  const from = house.grabPoint(state, "book-red");
  await house.press(1, from);
  await wait(900);
  await house.lift(1);
  await wait(60);
  assert.equal((await house.debug()).selected, null, "a long still press picks nothing");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("tap: tap a thing, then a lit home; blank space or the thing again stops");
}

// ---------- keys ----------

async function checkKeys(browser) {
  const house = await openHouse(browser, TABLET);
  const { page } = house;
  await page.evaluate(() => document.querySelector('.house-thing[data-id="book-red"]').focus());
  await page.keyboard.press("Enter");
  let state = await house.debug();
  assert.equal(state.selected, "book-red", "Enter picks the focused thing");
  let focused = await page.evaluate(() => document.activeElement.dataset.target);
  assert.ok(["living.shelf", "living.table"].includes(focused), `focus moves to a home: ${focused}`);
  await page.keyboard.press("Escape");
  state = await house.debug();
  assert.equal(state.selected, null, "Escape stops");
  assert.equal(await page.evaluate(() => document.activeElement.dataset.id), "book-red", "and focus goes back to the thing");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  focused = await page.evaluate(() => document.activeElement.dataset.target);
  await page.keyboard.press("Enter");
  state = await house.quiet();
  assert.equal(state.state.place["book-red"]?.at, focused, `Enter on a home puts it there (${focused})`);
  await wait(400);
  const next = await page.evaluate(() => document.activeElement.dataset.id || document.activeElement.className);
  assert.ok(next && next !== "book-red", `focus moves on to the next thing: ${next}`);
  // A quick player picks the next thing before focus would move on: the
  // move must not pull focus off the home they are about to choose.
  await house.quiet();
  await page.evaluate(() => document.querySelector('.house-thing[data-id="car"]').focus());
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await house.quiet();
  await page.evaluate(() => document.querySelector('.house-thing[data-id="ball"]').focus());
  await page.keyboard.press("Enter");
  assert.equal((await house.debug()).selected, "ball");
  await wait(500);
  assert.ok(await page.evaluate(() => Boolean(document.activeElement.dataset.target)), "focus stays on the ball's home");
  await page.keyboard.press("Enter");
  state = await house.quiet();
  assert.ok(state.state.place.ball, "and Enter puts the ball there");
  await page.evaluate(() => document.querySelector(".house-home").focus());
  await page.keyboard.press("Enter");
  await house.until("the map", (value) => value.view === "map");
  const tile = await page.evaluate(() => document.activeElement.dataset.room);
  assert.equal(tile, "living", "Enter on the map button focuses the next room to tidy");
  await page.keyboard.press("Enter");
  await house.until("the living room", (value) => value.view === "living");
  const thing = await page.evaluate(() => document.activeElement.dataset.id);
  assert.ok(thing, `and Enter on a room focuses a thing to put away there: ${thing}`);
  // Turning the screen and the dim keep focus on the same thing.
  await page.evaluate(() => document.querySelector('.house-thing[data-id="book-blue"]').focus());
  await page.setViewportSize({ width: TABLET.height, height: TABLET.width });
  await house.until("laid out sideways", (value) => value.stage === "landscape");
  await wait(100);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.id), "book-blue", "focus stays on the book when the screen turns");
  await page.evaluate(() => showIdleDim());
  await wait(80);
  await page.evaluate(() => wakeIdleScreen());
  await house.quiet();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.id), "book-blue", "and through the dim");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("keys: focus and Enter pick a thing and put it in a home; Escape stops");
}

// ---------- fingers ----------

// Several fingers carry several things at once, as on the puzzle: each
// thing follows its own finger and goes to its own home. A finger cannot
// take a thing another one carries; a resting finger and a palm move
// nothing; two things let go on a home with room for one leave one there
// and ease the other back, nothing stuck in the air.
async function checkFingers(browser) {
  const house = await openHouse(browser, TABLET);
  let state = await house.debug();
  const book = house.grabPoint(state, "book-blue");
  const car = house.grabPoint(state, "car");
  const shelf = await house.homePoint("book-blue", "living.shelf");
  const bin = await house.homePoint("car", "living.bin");
  await house.press(1, book);
  await house.press(2, car);
  for (let i = 1; i <= 14; i += 1) {
    await house.shift(1, { x: book.x + (shelf.x - book.x) * i / 14, y: book.y + (shelf.y - book.y) * i / 14 });
    await house.shift(2, { x: car.x + (bin.x - car.x) * i / 14, y: car.y + (bin.y - car.y) * i / 14 });
    await wait(16);
  }
  await wait(60);
  state = await house.debug();
  assert.deepEqual(state.drags.map((drag) => drag.id).sort(), ["book-blue", "car"], "two fingers carry two things");
  assert.deepEqual(state.drags.map((drag) => drag.target).sort(), ["living.bin", "living.shelf"], "each over its own home");
  const book1 = house.thing(state, "book-blue");
  const car1 = house.thing(state, "car");
  assert.ok(Math.abs(book1.x - (shelf.x - state.origin.left)) < 2 && Math.abs(car1.x - (bin.x - state.origin.left)) < 2, "each following its own finger");
  await house.lift(1);
  await house.lift(2);
  state = await house.quiet();
  assert.equal(state.state.place["book-blue"]?.at, "living.shelf");
  assert.equal(state.state.place.car?.at, "living.bin", "both put away");
  // A finger cannot take a thing another finger carries.
  const ball = house.grabPoint(state, "ball");
  await house.press(1, ball);
  await house.glide(1, house.line(ball, { x: ball.x + 40, y: ball.y + 30 }, 5));
  await wait(120);
  state = await house.debug();
  const lifted = house.thing(state, "ball");
  const onBall = house.screenOf(state, (lifted.grab.left + lifted.grab.right) / 2, (lifted.grab.top + lifted.grab.bottom) / 2);
  await house.press(2, onBall);
  await house.glide(2, house.line(onBall, { x: onBall.x - 80, y: onBall.y + 60 }, 6));
  state = await house.debug();
  assert.deepEqual(state.drags.map((drag) => drag.id), ["ball"], "a second finger cannot take the ball");
  await house.lift(2);
  await house.lift(1);
  await house.quiet();
  // A finger resting on the block does not stop another from carrying.
  state = await house.debug();
  const block = house.grabPoint(state, "block");
  await house.press(3, block);
  const ball2 = house.grabPoint(state, "ball");
  await house.press(1, ball2);
  await house.glide(1, house.line(ball2, { x: ball2.x + 50, y: ball2.y + 20 }, 6));
  state = await house.debug();
  assert.deepEqual(state.drags.map((drag) => drag.id), ["ball"], "a resting finger blocks nothing and carries nothing");
  await house.lift(1);
  await house.lift(3);
  await house.quiet();
  // A palm moves nothing.
  state = await house.debug();
  const block2 = house.grabPoint(state, "block");
  await house.press(4, block2, { radiusX: 45, radiusY: 45 });
  await house.glide(4, house.line(block2, { x: block2.x + 60, y: block2.y }, 6).map((point) => ({ ...point, radiusX: 45, radiusY: 45 })));
  assert.equal((await house.debug()).drag, null, "a palm picks nothing up");
  await house.lift(4);
  // Two toys let go together on the top of the shelf, which holds one.
  state = await house.debug();
  const starts = { block: house.thing(state, "block"), ball: house.thing(state, "ball") };
  const top = (await house.page.evaluate(() => houseBoard.targetsHere())).find((target) => target.id === "living.shelf-top");
  const topMiddle = house.hitCenter(state, top.hit);
  const fromBlock = house.grabPoint(state, "block");
  const fromBall = house.grabPoint(state, "ball");
  await house.press(1, fromBlock);
  await house.press(2, fromBall);
  for (let i = 1; i <= 12; i += 1) {
    await house.shift(1, { x: fromBlock.x + (topMiddle.x - 12 - fromBlock.x) * i / 12, y: fromBlock.y + (topMiddle.y - fromBlock.y) * i / 12 });
    await house.shift(2, { x: fromBall.x + (topMiddle.x + 12 - fromBall.x) * i / 12, y: fromBall.y + (topMiddle.y - fromBall.y) * i / 12 });
    await wait(16);
  }
  await wait(60);
  await house.lift(1);
  await house.lift(2);
  state = await house.quiet();
  const onTop = ["block", "ball"].filter((id) => state.state.place[id]?.at === "living.shelf-top");
  assert.equal(onTop.length, 1, `one toy fits on the top of the shelf: ${onTop}`);
  const other = onTop[0] === "block" ? "ball" : "block";
  assert.equal(state.state.place[other], undefined, "the other is not put away");
  const back = house.thing(state, other);
  assert.ok(Math.abs(back.x - starts[other].x) < 0.5 && Math.abs(back.y - starts[other].y) < 0.5, "and eases back where it was, not stuck in the air");
  assert.equal(state.drags.length, 0);
  const { page } = house;
  // Two fingers lifting together over one home: each thing clicks in.
  const together = async (first, second, target) => {
    const now = await house.debug();
    const a = house.grabPoint(now, first);
    const b = house.grabPoint(now, second);
    const home = house.hitCenter(now, (await house.homes(first)).find((entry) => entry.id === target).hit);
    await page.evaluate(() => { window.sounds.length = 0; });
    await house.press(1, a);
    await house.press(2, b);
    for (let i = 1; i <= 12; i += 1) {
      await house.shift(1, { x: a.x + (home.x - 10 - a.x) * i / 12, y: a.y + (home.y - a.y) * i / 12 });
      await house.shift(2, { x: b.x + (home.x + 10 - b.x) * i / 12, y: b.y + (home.y - b.y) * i / 12 });
      await wait(16);
    }
    await wait(60);
    await house.lift(1);
    await house.lift(2);
    const after = await house.quiet();
    await wait(200);
    const snaps = await page.evaluate(() => window.sounds.filter((sound) => sound.name === "snap").length);
    return { after, snaps };
  };
  await page.evaluate(() => houseBoard.setState({ ...HouseGame.fresh(0, { seed: 77 }), view: "living" }));
  await house.quiet();
  let both = await together("car", "ball", "living.bin");
  assert.ok(both.after.state.place.car && both.after.state.place.ball, "both toys in the bin");
  assert.equal(both.snaps, 2, "each toy clicks in");
  await page.evaluate(() => houseBoard.showRoom("kitchen"));
  await house.quiet();
  both = await together("bowl-small", "bowl-big", "kitchen.bowls");
  assert.equal(both.snaps, 2, "each bowl clicks in");
  const bowls = Object.fromEntries(both.after.things.filter((entry) => entry.id.startsWith("bowl-")).map((entry) => [entry.id, entry.look]));
  assert.equal(bowls["bowl-big"], "rest");
  assert.equal(bowls["bowl-small"], "nested", "and the little one ends up inside the big one");
  // A tap made while another finger carries is not a tap, whichever lifts
  // first.
  await page.evaluate(() => houseBoard.setState({ ...HouseGame.fresh(0, { seed: 78 }), view: "living" }));
  state = await house.quiet();
  const carFrom = house.grabPoint(state, "car");
  await house.press(1, carFrom);
  await house.glide(1, house.line(carFrom, { x: carFrom.x + 40, y: carFrom.y + 40 }, 5));
  await house.press(2, house.grabPoint(state, "ball"));
  await wait(60);
  await house.lift(1);
  await wait(30);
  await house.lift(2);
  await house.quiet();
  assert.equal((await house.debug()).selected, null, "a touch that overlapped a carry picks nothing");
  // The spare basket: a toy's outline leaves it while another finger
  // carries it, and a finger cannot take it while it snaps into place.
  await page.evaluate(() => {
    let next = HouseGame.fresh(0, { seed: 79, tidies: 1, spare: "wall" });
    next = HouseGame.place(next, "car", HouseGame.SPARE, "living").state;
    houseBoard.setState({ ...next, view: "living" });
  });
  state = await house.quiet();
  const ballFrom = house.grabPoint(state, "ball");
  await house.press(1, ballFrom);
  await house.glide(1, house.line(ballFrom, { x: ballFrom.x + 30, y: ballFrom.y - 30 }, 5));
  await wait(60);
  assert.ok((await house.debug()).spots.includes("living.spare"), "the ball could go in the spare basket");
  const spareFrom = house.grabPoint(state, "spare");
  const rug = house.hitCenter(state, (await house.homes("spare"))[0].hit);
  await house.press(2, spareFrom);
  await house.glide(2, house.line(spareFrom, { x: spareFrom.x - 60, y: spareFrom.y + 40 }, 6));
  await wait(60);
  state = await house.debug();
  assert.ok(!state.spots.includes("living.spare"), "but not while another finger carries the basket");
  await house.glide(2, house.line({ x: spareFrom.x - 60, y: spareFrom.y + 40 }, rug, 8));
  await wait(40);
  await house.lift(1);
  // A third finger lands on the basket as it is let go, then slides off.
  const floating = house.thing(await house.debug(), "spare");
  const onSpare = house.screenOf(state, (floating.grab.left + floating.grab.right) / 2, (floating.grab.top + floating.grab.bottom) / 2);
  await house.press(3, onSpare);
  await house.lift(2);
  await house.glide(3, house.line(onSpare, { x: onSpare.x + 70, y: onSpare.y + 50 }, 4), 8);
  await house.lift(3);
  state = await house.quiet();
  assert.equal(state.state.spare, "rug", "the basket went to the rug");
  const drawn = { spare: house.thing(state, "spare").z, back: state.spareBack, car: house.thing(state, "car").z };
  await house.goHome();
  await house.goRoom("living");
  state = await house.debug();
  assert.deepEqual(drawn, { spare: house.thing(state, "spare").z, back: state.spareBack, car: house.thing(state, "car").z }, "and is drawn in the right order, as when the room is drawn afresh");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("fingers: two fingers carry two things at once; a carried thing cannot be taken; resting fingers and palms move nothing; one spot for two toys leaves one and sends the other back");
}

// ---------- grip band ----------

async function checkBand(browser) {
  const house = await openHouse(browser, PHONE);
  let state = await house.debug();
  const block = house.grabPoint(state, "block");
  for (const from of [{ x: 20, y: block.y }, { x: PHONE.width - 20, y: block.y }, { x: block.x, y: PHONE.height - 20 }]) {
    await house.press(1, from);
    await house.glide(1, house.line(from, block, 8));
    await house.lift(1);
    await wait(60);
    state = await house.debug();
    assert.equal(state.drag, null);
    assert.equal(state.selected, null, "the grip band picks nothing");
  }
  assert.deepEqual(state.state.place, {});
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("band: touches from the grip band pick nothing up");
}

// ---------- cancels ----------

async function checkCancel(browser) {
  const house = await openHouse(browser, TABLET);
  const { page } = house;
  // Held over a home it would snap into, so a cancel that counted as a
  // drop would show.
  const holdBook = async () => {
    const state = await house.debug();
    const from = house.grabPoint(state, "book-red");
    const shelf = await house.homePoint("book-red", "living.shelf");
    await house.press(1, from);
    await house.glide(1, house.line(from, shelf, 10));
    await wait(40);
    const held = await house.debug();
    assert.equal(held.drag?.id, "book-red");
    assert.equal(held.drag.target, "living.shelf", "the book is over its shelf");
    return house.thing(state, "book-red");
  };
  const expectBack = async (label, start, savesBefore) => {
    const state = await house.quiet();
    assert.equal(state.drag, null, `${label}: the book is put down`);
    assert.equal(state.state.place["book-red"], undefined, `${label}: nothing moved in the house`);
    const book = house.thing(state, "book-red");
    if (start) assert.ok(Math.abs(book.x - start.x) < 0.5 && Math.abs(book.y - start.y) < 0.5, `${label}: back where it was`);
    assert.equal(await house.saves(), savesBefore, `${label}: nothing saved`);
  };
  let savesBefore = await house.saves();
  let start = await holdBook();
  await house.cancel();
  await expectBack("a cancelled touch", start, savesBefore);
  // Turning the screen.
  start = await holdBook();
  await page.setViewportSize({ width: TABLET.height, height: TABLET.width });
  await wait(250);
  await house.lift(1);
  savesBefore = await house.saves();
  await expectBack("turning the screen", null, savesBefore);
  assert.equal((await house.debug()).stage, "landscape", "the room is laid out sideways");
  await page.setViewportSize({ width: TABLET.width, height: TABLET.height });
  await wait(250);
  await house.quiet();
  // Hiding, dimming, and leaving for another tab.
  for (const [label, stop, resume] of [
    ["hiding", () => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, () => {
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
      wakeIdleScreen();
    }],
    ["dimming", () => showIdleDim(), () => wakeIdleScreen()],
  ]) {
    savesBefore = await house.saves();
    start = await holdBook();
    await page.evaluate(stop);
    await wait(80);
    const state = await house.debug();
    assert.equal(state.drag, null, `${label}: puts the book down`);
    assert.equal(state.running, false, `${label}: stops all motion`);
    const book = house.thing(state, "book-red");
    assert.ok(Math.abs(book.x - start.x) < 0.5 && Math.abs(book.y - start.y) < 0.5, `${label}: the book is drawn where it rests at once, not frozen in the air`);
    await house.lift(1);
    await page.evaluate(resume);
    await expectBack(label, start, savesBefore);
  }
  savesBefore = await house.saves();
  start = await holdBook();
  // Chrome sends no click for a second finger's tap while another is
  // down, so the tab is changed as its click would.
  await page.evaluate(() => showPage("words"));
  await wait(100);
  await house.lift(1);
  assert.equal(await page.evaluate(() => document.body.dataset.page), "words");
  assert.equal((await house.debug()).running, false, "leaving stops all motion");
  await house.openTab("house");
  await expectBack("leaving the tab", start, savesBefore);
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("cancel: a cancelled touch, turning, hiding, dimming and leaving put the thing back and save nothing");
}

// ---------- the carry basket, the sink, the socks and the sponge ----------

async function checkBasket(browser) {
  const house = await openHouse(browser, PHONE);
  const { page } = house;
  let state = await house.debug();
  assert.equal(state.carryShown, true, "the carry basket stands at the door while strays lie about");
  await house.putAway("mug", "carry");
  await house.putAway("sock-striped", "carry");
  for (const [id, target] of [["block", "living.bin"], ["ball", "living.bin"], ["car", "living.bin"], ["book-red", "living.shelf"], ["book-blue", "living.table"]]) {
    await house.putAway(id, target);
  }
  state = await house.until("the living room is ready", (value) => value.ready.living && value.log.some((entry) => entry.type === "ready"));
  assert.ok(await page.locator(".house-home.ready").count(), "the map button shows a check");
  await house.until("the map button is pointed out", (value) => value.log.some((entry) => entry.type === "pulse" && entry.home), 3000);
  assert.deepEqual(state.state.place.mug, { at: "carry", slot: 0 });
  await house.goHome();
  const map = await page.evaluate(() => ({
    basket: !document.querySelector(".house-hall-basket").hidden,
    carried: document.querySelectorAll(".house-hall-basket .house-badge").length,
    kitchen: document.querySelectorAll('.house-tile[data-room="kitchen"] .house-badge').length,
    laundry: document.querySelectorAll('.house-tile[data-room="laundry"] .house-badge').length,
    livingCheck: !document.querySelector('.house-tile[data-room="living"] .house-tile-check').hidden,
  }));
  assert.deepEqual(map, { basket: true, carried: 2, kitchen: 1, laundry: 1, livingCheck: true }, "the basket travels on the map, and the rooms show what is coming");
  await page.evaluate(() => houseBoard.hintNow());
  assert.equal((await house.logOf("hint")).at(-1).map, "kitchen", "the map points at the kitchen first");
  await page.screenshot({ path: path.join(evidence, "map-basket.png") });
  await house.goRoom("kitchen");
  state = await house.debug();
  assert.equal(state.carryShown, true, "the basket waits at the kitchen door");
  assert.ok(house.thing(state, "mug")?.movable, "with the mug in it");
  assert.equal(house.thing(state, "sock-striped"), undefined, "and the sock tucked away");
  await house.putAway("mug", "kitchen.sink");
  state = await house.until("the mug washes and dries on the rack", (value) => {
    const mug = value.things.find((entry) => entry.id === "mug");
    return mug.look === "clean" && !value.tweens && value.state.place.mug.at === "kitchen.rack";
  }, 3000);
  const sounds = await page.evaluate(() => window.sounds.map((sound) => sound.name));
  assert.ok(sounds.includes("wash"));
  // The sponge, carried across the crumbs.
  const table = await page.evaluate(() => houseBoard.crumbRect());
  const crumbsY = (await house.debug()).crumbs.reduce((sum, crumb) => sum + crumb.y, 0) / 9;
  const sponge = house.grabPoint(state, "sponge");
  await house.press(1, sponge);
  await house.glide(1, house.line(sponge, { x: sponge.x + 10, y: sponge.y + 30 }, 4));
  await wait(150);
  // Where the sponge is drawn above the finger.
  const held = await house.debug();
  const drawn = house.thing(held, "sponge");
  const above = held.drag.y - (drawn.grab.top + drawn.grab.bottom) / 2;
  assert.equal((await house.debug()).crumbs.length, 9, "the crumbs wait for the sponge");
  const left = house.screenOf(state, table.left + 10, crumbsY + above);
  const right = house.screenOf(state, table.right - 10, crumbsY + above);
  await house.glide(1, house.line({ x: sponge.x + 10, y: sponge.y + 30 }, left, 8));
  await house.glide(1, house.line(left, right, 16));
  state = await house.debug();
  assert.equal(state.crumbs.length, 0, "one pass wipes every crumb");
  assert.equal(state.state.crumbs, true, "and the table is clean for good");
  await house.lift(1);
  state = await house.quiet();
  const dish = house.thing(state, "sponge");
  assert.equal(dish.movable, false, "the sponge goes back to its dish");
  await house.goHome();
  await house.goRoom("laundry");
  state = await house.debug();
  assert.ok(house.thing(state, "sock-striped")?.movable, "the sock comes out in the laundry");
  assert.equal(house.thing(state, "mug"), undefined);
  await house.putAway("sock-striped", "laundry.tray");
  await house.putAway("sock-match", "laundry.tray");
  await house.until("the socks pair", (value) => value.log.some((entry) => entry.type === "place" && entry.events.includes("paired")));
  assert.ok((await page.evaluate(() => window.sounds.map((sound) => sound.name))).includes("pair"));
  await page.screenshot({ path: path.join(evidence, "socks.png") });
  await house.goHome();
  assert.equal(await page.evaluate(() => document.querySelector(".house-hall-basket").hidden), true, "the basket is empty");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("basket: the mug and sock travel in the basket; the mug washes and dries, the socks pair, the sponge wipes");
}

// ---------- the whole house ----------

// Puts everything away using only taps (or only keys), walking the map.
async function tidyHouse(house, mode) {
  const { page } = house;
  const order = ["living", "kitchen", "laundry", "playroom", "kitchen", "laundry"];
  for (const roomId of order) {
    let state = await house.debug();
    if (state.view !== roomId) {
      if (state.view !== "map") {
        if (mode === "keys") {
          await page.evaluate(() => document.querySelector(".house-home").focus());
          await page.keyboard.press("Enter");
        } else await house.tap(await house.center(".house-home"));
        await house.until("the map", (value) => value.view === "map");
      }
      if (mode === "keys") {
        await page.evaluate((id) => document.querySelector(`.house-tile[data-room="${id}"]`).focus(), roomId);
        await page.keyboard.press("Enter");
      } else await house.tap(await house.center(`.house-tile[data-room="${roomId}"]`));
      await house.until(roomId, (value) => value.view === roomId);
      await house.quiet();
    }
    for (let guard = 0; guard < 20; guard += 1) {
      state = await house.debug();
      const next = state.things.find((entry) => entry.movable && entry.id !== "spare");
      if (!next) break;
      if (mode === "keys") {
        await page.evaluate((id) => document.querySelector(`.house-thing[data-id="${id}"]`).focus(), next.id);
        await page.keyboard.press("Enter");
        await page.keyboard.press("Enter");
      } else {
        await house.tap(house.grabPoint(state, next.id));
        if (next.id === "sponge") {
          const table = await page.evaluate(() => houseBoard.crumbRect());
          await house.tap(house.hitCenter(state, table));
        } else {
          const [home] = await house.homes(next.id);
          await house.tap(house.hitCenter(state, home.hit));
        }
      }
      await house.until(`${next.id} is put away`, (value) => !value.tweens && !value.selected
        && (next.id === "sponge" ? value.state.crumbs : Boolean(value.state.place[next.id])), 4000);
    }
  }
  return house.until("the house is ready", (value) => value.house && value.state.done, 4000);
}

async function checkHouse(browser) {
  const house = await openHouse(browser, PHONE);
  const { page } = house;
  // The sound off: the house is finished by sight alone.
  await page.evaluate(() => { for (const name of Object.keys(houseSounds)) houseSounds[name] = () => {}; });
  let state = await tidyHouse(house, "taps");
  assert.equal(state.state.tidies, 1);
  assert.ok(state.log.some((entry) => entry.type === "house"), "the house celebrates");
  await house.goHome();
  assert.equal(await page.locator(".house-replay").isVisible(), true, "a replay button appears");
  assert.equal(await page.locator(".house-tile.cozy").count(), 4, "and the house is cozy");
  await page.screenshot({ path: path.join(evidence, "house-ready.png") });
  // The cozy house can be visited freely.
  await house.goRoom("living");
  state = await house.debug();
  assert.ok(house.thing(state, "spare")?.movable, "the spare toy basket can be moved");
  await house.until("the spare basket is pointed out once", (value) => value.log.some((entry) => entry.type === "wiggle" && entry.id === "spare"), 2000);
  const rug = state.things.find((entry) => entry.id === "spare");
  const spot = (await house.homes("spare"))[0];
  assert.equal(spot.id, "spot:rug");
  await house.carry("spare", house.hitCenter(state, spot.hit));
  state = await house.quiet();
  assert.equal(state.state.spare, "rug", "it snaps to the rug");
  assert.notEqual(house.thing(state, "spare").y, rug.y);
  await page.screenshot({ path: path.join(evidence, "cozy-living.png") });
  // Finished in the living room itself: the spare basket appears there.
  await page.evaluate(() => {
    let next = HouseGame.fresh();
    for (const roomId of ["living", "kitchen", "laundry", "playroom", "kitchen", "laundry"]) {
      for (const id of HouseGame.ITEM_IDS) {
        if (id === "car") continue;
        const [home] = HouseGame.homesFor(next, id, roomId);
        if (home) next = HouseGame.place(next, id, home, roomId).state;
      }
    }
    next = HouseGame.wipe(next).state;
    houseBoard.setState({ ...next, view: "living" });
  });
  await house.quiet();
  await house.putAway("car", "living.bin");
  await house.until("the spare basket appears with the cozy house", (value) => value.state.done && value.things.some((entry) => entry.id === "spare"), 2500);
  await page.evaluate(() => houseBoard.hintNow());
  await house.until("and is pointed out", (value) => value.log.filter((entry) => entry.type === "wiggle" && entry.id === "spare").length >= 1, 1500);
  await page.evaluate(() => houseBoard.setState({ ...houseBoard.debug().state, spare: "rug", view: "map" }));
  await house.quiet();
  await house.tap(await house.center(".house-replay"));
  state = await house.until("a new mess", (value) => value.view === "living" && value.state.layout === 1 && !value.state.done);
  await house.quiet();
  state = await house.debug();
  assert.ok(HouseFromPage(state), "every thing is back out");
  assert.ok((await house.homes("car")).some((home) => home.id === "living.spare"), "toys may go in the spare basket");
  await house.putAway("car", "living.spare");
  // Reload: the spare basket stays by the rug with the car in it.
  await page.reload();
  await page.locator(".tile").first().waitFor();
  await house.tap({ x: PHONE.width / 2, y: PHONE.height / 2 });
  await house.openTab("house");
  state = await house.until("the house comes back", (value) => value.view === "living" && value.geometry);
  assert.equal(state.state.spare, "rug");
  assert.equal(state.state.place.car?.at, "living.spare");
  // Now the same again with keys alone.
  state = await tidyHouse(house, "keys");
  assert.equal(state.state.tidies, 2);
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("house: tidied by taps alone with the sound off, and again by keys; the cozy house, the spare basket and the second mess");
}

function HouseFromPage(state) {
  return Object.keys(state.state.place).length === 0 && state.things.filter((entry) => entry.movable).length >= 7;
}

// ---------- saves ----------

async function checkSave(browser) {
  let house = await openHouse(browser, TABLET);
  const { page } = house;
  await house.putAway("block", "living.bin");
  await house.putAway("mug", "carry");
  await house.putAway("sock-striped", "carry");
  await house.goHome();
  await house.goRoom("laundry");
  await page.reload();
  await page.locator(".tile").first().waitFor();
  await house.tap({ x: TABLET.width / 2, y: TABLET.height / 2 });
  await house.openTab("house");
  let state = await house.until("the laundry comes back", (value) => value.view === "laundry" && value.geometry);
  await house.quiet();
  state = await house.debug();
  assert.equal(state.state.place.block?.at, "living.bin");
  assert.equal(state.carryShown, true, "with the basket at the door");
  assert.ok(house.thing(state, "sock-striped")?.movable, "and the sock in it");
  await house.context.close();
  // A muddled save starts fresh, without errors.
  for (const saved of ["{not json", JSON.stringify({ version: 1, layout: 0, tidies: 0, spare: "wall", view: "living", place: { block: { at: "kitchen.sink", slot: 0 } }, crumbs: false, done: false })]) {
    house = await openHouse(browser, PHONE, { saved });
    state = await house.debug();
    assert.equal(state.view, "living");
    assert.deepEqual(state.state.place, {}, "a muddled save starts fresh");
    await house.putAway("block", "living.bin");
    assert.deepEqual(house.errors, []);
    await house.context.close();
  }
  // No storage at all: play goes on.
  house = await openHouse(browser, PHONE, { storage: false });
  await house.putAway("block", "living.bin");
  state = await house.debug();
  assert.equal(state.state.place.block?.at, "living.bin", "without storage, play goes on");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("save: resumes the room and a full basket; a muddled save or no storage starts fresh and plays");
}

// ---------- hints ----------

async function checkHint(browser) {
  const house = await openHouse(browser, TABLET);
  const { page } = house;
  // A finger resting on the room holds the hint back.
  let state = await house.debug();
  const blank = await house.emptyFloor();
  const before = (await house.logOf("hint")).length;
  await house.press(1, blank);
  await wait(7000);
  assert.equal((await house.logOf("hint")).length, before, "no hint while a finger rests on the room");
  await house.lift(1);
  const lifted = Date.now();
  await house.until("a hint after six quiet seconds", (value) => value.log.filter((entry) => entry.type === "hint").length > before, 8000);
  const after = Date.now() - lifted;
  assert.ok(after > 5000 && after < 7500, `about six seconds (${after} ms)`);
  const hint = (await house.logOf("hint")).at(-1);
  assert.equal(hint.item, "block", "pointing at the block");
  const pulses = await house.logOf("pulse");
  const bin = (await house.homes("block")).find((home) => home.id === hint.target);
  assert.ok(bin, `and one home for it (${hint.target})`);
  assert.ok(overlaps(pulses.at(-1).rect, bin.hit), "which glows once");
  await page.screenshot({ path: path.join(evidence, "hint.png") });
  // A swipe across blank floor, or a palm, brings the hints back too.
  const quietFloor = await house.emptyFloor();
  await house.press(2, quietFloor);
  await house.glide(2, house.line(quietFloor, { x: quietFloor.x + 120, y: quietFloor.y - 10 }, 8));
  await house.lift(2);
  const swiped = Date.now();
  const hintsBefore = (await house.logOf("hint")).length;
  await house.until("a hint after a swipe", (value) => value.log.filter((entry) => entry.type === "hint").length > hintsBefore, 8000);
  assert.ok(Date.now() - swiped < 7500, "about six seconds after the swipe");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log(`hint: six quiet seconds point at the block and its home (${after} ms), not while a finger rests`);
}

// ---------- life ----------

async function checkLife(browser) {
  const house = await openHouse(browser, TABLET);
  const { page } = house;
  let state = await house.debug();
  assert.equal(state.running, false, "nothing runs while nothing moves");
  // A long carry keeps the screen awake; a still finger does not.
  for (const moving of [true, false]) {
    state = await house.debug();
    const from = house.grabPoint(state, "ball");
    await house.press(1, from);
    await house.glide(1, house.line(from, { x: from.x + 20, y: from.y + 30 }, 4));
    for (let i = 1; i <= 60; i += 1) {
      if (moving) await house.shift(1, { x: from.x + 20 + 30 * Math.sin(i / 4), y: from.y + 30 + 15 * Math.cos(i / 4) });
      await wait(40);
      if (i === 20 || i === 45) await page.evaluate(() => window.advanceClock(30 * 1000));
    }
    await wait(1100);
    const dimmed = await page.evaluate(() => !idleDim.hidden);
    assert.equal(dimmed, !moving, moving ? "a long carry does not dim the screen" : "a still finger does");
    await house.lift(1);
    if (dimmed) await house.tap({ x: 400, y: 900 });
    await house.quiet();
  }
  state = await house.debug();
  assert.equal(state.running, false);
  await house.tap(await house.tabCenter("pets"));
  await wait(100);
  assert.equal((await house.debug()).running, false, "nothing runs once the tab is left");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("life: motion stops when still and when left; a long carry keeps the screen awake");
}

// ---------- again: one room's mess back ----------

async function checkAgain(browser) {
  const house = await openHouse(browser, PHONE);
  const { page } = house;
  await page.evaluate(() => houseBoard.setState({ ...HouseGame.fresh(0, { seed: 31 }), view: "living" }));
  let state = await house.quiet();
  const shown = () => page.evaluate(() => !document.querySelector(".house-again").hidden);
  assert.equal(await shown(), false, "no again button in an untouched room");
  const starts = Object.fromEntries(state.things.map((entry) => [entry.id, [entry.x, entry.y]]));
  await house.putAway("block", "living.bin");
  await house.putAway("mug", "carry");
  await house.putAway("book-red", "living.shelf");
  assert.equal(await shown(), true, "it shows once something is put away");
  const button = await house.center(".house-again");
  // A quick tap, a short hold and a palm do nothing.
  await house.tap(button);
  await house.press(1, button);
  await wait(500);
  await house.lift(1);
  await house.press(1, button, { radiusX: 45, radiusY: 45 });
  await wait(1300);
  await house.lift(1);
  await wait(100);
  state = await house.debug();
  assert.equal(state.state.place.block?.at, "living.bin", "a tap, a short hold or a palm brings nothing back");
  // A second's hold brings the room's mess back.
  await house.press(1, button);
  await wait(1250);
  await house.lift(1);
  state = await house.until("everything glides back", (value) => !value.tweens && value.log.some((entry) => entry.type === "again"), 3000);
  for (const id of ["block", "mug", "book-red"]) {
    assert.equal(state.state.place[id], undefined, `${id} is out again`);
    const entry = house.thing(state, id);
    assert.ok(Math.abs(entry.x - starts[id][0]) < 0.5 && Math.abs(entry.y - starts[id][1]) < 0.5, `${id} is back in its spot`);
  }
  assert.equal(await shown(), false, "and the button goes, with nothing left to bring back");
  assert.ok((await page.evaluate(() => window.sounds.map((sound) => sound.name))).includes("again"));
  // The kitchen: the crumbs come back and the mug waits in the basket.
  await page.evaluate(() => {
    let next = HouseGame.fresh(0, { seed: 32 });
    next = HouseGame.place(next, "mug", HouseGame.CARRY, "living").state;
    next = HouseGame.place(next, "mug", "kitchen.sink", "kitchen").state;
    next = HouseGame.place(next, "bowl-big", "kitchen.bowls", "kitchen").state;
    next = HouseGame.wipe(next).state;
    houseBoard.setState({ ...next, view: "kitchen" });
  });
  state = await house.quiet();
  assert.equal(state.crumbs.length, 0);
  await house.press(1, await house.center(".house-again"));
  await wait(1250);
  await house.lift(1);
  state = await house.until("the kitchen's mess is back", (value) => !value.tweens && value.crumbs.length === 9, 3000);
  assert.equal(state.state.place["bowl-big"], undefined);
  assert.equal(state.state.place.mug?.at, "carry");
  assert.ok(house.thing(state, "mug").movable, "the mug can go in the sink again");
  assert.equal(state.carryShown, true);
  await page.screenshot({ path: path.join(evidence, "again-kitchen.png") });
  // Keys: Enter asks, Enter again does it.
  await house.putAway("bowl-mid", "kitchen.bowls");
  await page.evaluate(() => document.querySelector(".house-again").focus());
  await page.keyboard.press("Enter");
  assert.ok((await house.debug()).state.place["bowl-mid"], "one Enter only asks");
  await page.keyboard.press("Enter");
  state = await house.quiet();
  assert.equal(state.state.place["bowl-mid"], undefined, "Enter twice brings the mess back");
  // Not in a finished house.
  await page.evaluate(() => {
    let next = HouseGame.fresh(0, { seed: 33 });
    for (const roomId of ["living", "kitchen", "laundry", "playroom", "kitchen", "laundry"]) {
      for (const id of HouseGame.ITEM_IDS) {
        const [home] = HouseGame.homesFor(next, id, roomId);
        if (home) next = HouseGame.place(next, id, home, roomId).state;
      }
    }
    next = HouseGame.wipe(next).state;
    houseBoard.setState({ ...next, view: "living" });
  });
  await house.quiet();
  assert.equal(await shown(), false, "no again button once the house is finished");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("again: a second's hold brings a room's mess back; a tap, a short hold or a palm does nothing; Enter twice; not in a finished house");
}

// ---------- a new mess every time ----------

async function checkVary(browser) {
  const spotsOf = (state) => Object.fromEntries(state.things.filter((entry) => entry.movable).map((entry) => [entry.id, [Math.round(entry.x), Math.round(entry.y)]]));
  const first = await openHouse(browser, PHONE);
  const second = await openHouse(browser, PHONE);
  const a = await first.debug();
  const b = await second.debug();
  assert.notEqual(a.state.seed, b.state.seed, "two new houses get different messes");
  const moved = Object.keys(spotsOf(a)).filter((id) => JSON.stringify(spotsOf(a)[id]) !== JSON.stringify(spotsOf(b)[id]));
  assert.ok(moved.length >= 5, `things start in different spots: ${moved.join(", ")}`);
  await second.context.close();
  // The same mess comes back after a reload.
  const { page } = first;
  await page.reload();
  await page.locator(".tile").first().waitFor();
  await first.tap({ x: PHONE.width / 2, y: PHONE.height / 2 });
  await first.openTab("house");
  const again = await first.until("the house comes back", (value) => value.view === "living" && value.geometry);
  assert.equal(again.state.seed, a.state.seed);
  assert.deepEqual(spotsOf(again), spotsOf(a), "the same mess after a reload");
  // A new mess after a finished house is somewhere new again.
  await page.evaluate(() => {
    let next = houseBoard.debug().state;
    next = { ...HouseGame.fresh(next.layout, { seed: next.seed }), view: "living" };
    for (const roomId of ["living", "kitchen", "laundry", "playroom", "kitchen", "laundry"]) {
      for (const id of HouseGame.ITEM_IDS) {
        const [home] = HouseGame.homesFor(next, id, roomId);
        if (home) next = HouseGame.place(next, id, home, roomId).state;
      }
    }
    next = HouseGame.wipe(next).state;
    houseBoard.setState({ ...next, view: "map" });
  });
  await first.quiet();
  await first.tap(await first.center(".house-replay"));
  const replayed = await first.until("a new mess", (value) => value.view === "living" && !value.state.done && value.geometry);
  assert.notEqual(replayed.state.seed, a.state.seed);
  const movedAgain = Object.keys(spotsOf(a)).filter((id) => JSON.stringify(spotsOf(a)[id]) !== JSON.stringify(spotsOf(replayed)[id]));
  assert.ok(movedAgain.length >= 5, `the next mess is different too: ${movedAgain.join(", ")}`);
  await page.screenshot({ path: path.join(evidence, "new-mess.png") });
  assert.deepEqual(first.errors, []);
  await first.context.close();
  console.log(`vary: each new mess scatters things anew (${moved.length} and ${movedAgain.length} of 7 moved), and a reload keeps the mess`);
}

// ---------- the timer and the stars ----------

async function checkStars(browser) {
  const house = await openHouse(browser, PHONE);
  const { page } = house;
  await wait(1500);
  let state = await house.debug();
  assert.equal(state.timing, false, "no timing before the first thing is put away");
  assert.equal(state.elapsed, 0);
  await house.putAway("block", "living.bin");
  state = await house.debug();
  assert.equal(state.timing, true, "the first thing put away starts the timer");
  await wait(1200);
  const running = (await house.debug()).elapsed;
  assert.ok(running > 900 && running < 4000, `it counts: ${Math.round(running)} ms`);
  // Away from the tab, it waits.
  await page.evaluate(() => showPage("words"));
  const away = (await house.debug()).elapsed;
  await wait(2000);
  assert.ok((await house.debug()).elapsed - away < 50, "it stops while the tab is left");
  await page.evaluate(() => showPage("house"));
  await wait(300);
  const back = (await house.debug()).elapsed;
  assert.ok(back - away < 600, `and goes on from where it was: ${Math.round(away)} -> ${Math.round(back)} ms`);
  // And through a reload.
  await wait(500);
  const saved = (await house.debug()).elapsed;
  await page.reload();
  await page.locator(".tile").first().waitFor();
  await house.tap({ x: PHONE.width / 2, y: PHONE.height / 2 });
  await house.openTab("house");
  await house.until("the house comes back", (value) => value.view === "living" && value.geometry);
  await page.evaluate(() => {
    window.sounds = [];
    for (const [name, make] of Object.entries(houseSounds)) {
      houseSounds[name] = (...args) => {
        window.sounds.push({ name, t: performance.now() });
        return make(...args);
      };
    }
  });
  state = await house.debug();
  assert.ok(state.timing && state.elapsed >= saved - 600 && state.elapsed < saved + 2500, `the time is kept through a reload: ${Math.round(saved)} -> ${Math.round(state.elapsed)} ms`);
  // Finishing the house at different times: the stars over the room, then
  // in the hall with the time.
  const minute = 60 * 1000;
  for (const [ms, stars] of [[5 * minute, 3], [8 * minute, 2], [12 * minute, 1]]) {
    await page.evaluate((elapsed) => {
      let next = HouseGame.fresh();
      for (const roomId of ["living", "kitchen", "laundry", "playroom", "kitchen", "laundry"]) {
        for (const id of HouseGame.ITEM_IDS) {
          if (id === "car") continue;
          const [home] = HouseGame.homesFor(next, id, roomId);
          if (home) next = HouseGame.place(next, id, home, roomId).state;
        }
      }
      next = HouseGame.wipe(next).state;
      houseBoard.setState({ ...next, view: "living", elapsed });
    }, ms);
    await house.quiet();
    await house.putAway("car", "living.bin");
    state = await house.until(`${stars} stars show`, (value) => value.stars !== null, 2500);
    assert.equal(state.stars, stars, `${ms / minute} minutes: ${stars} stars over the room`);
    assert.equal(state.timing, false, "the timer stops with the last thing");
    // Once all three have popped in.
    await wait(1900);
    await page.screenshot({ path: path.join(evidence, `stars-${stars}.png`) });
    await house.until("the stars fade on their own", (value) => value.stars === null, 7000);
    await house.goHome();
    state = await house.debug();
    assert.equal(state.hallStars?.earned, stars, `and ${stars} in the hall`);
    assert.match(state.hallStars.time, /^\d+:\d\d$/, "with the time");
    assert.equal(state.hallStars.time, `${Math.floor(Math.round(state.state.result.ms / 1000) / 60)}:${String(Math.round(state.state.result.ms / 1000) % 60).padStart(2, "0")}`);
    await page.screenshot({ path: path.join(evidence, `stars-hall-${stars}.png`) });
    await house.goRoom("living");
  }
  const sounds = await page.evaluate(() => window.sounds.filter((sound) => sound.name === "star").length);
  assert.equal(sounds, 3 + 2 + 1, "a chime for each star earned");
  // A new mess starts untimed, with no stars in the hall.
  await house.goHome();
  await house.tap(await house.center(".house-replay"));
  state = await house.until("a new mess", (value) => value.view === "living" && !value.state.done);
  assert.equal(state.timing, false);
  assert.equal(state.elapsed, 0);
  await house.goHome();
  assert.equal((await house.debug()).hallStars, null, "no stars until the new mess is tidied");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("stars: timed from the first thing to the last, paused away, kept through a reload; 3, 2 and 1 stars by time");
}

// ---------- nested bowls ----------

// Bowls dragged in the awkward order: the little one, then the big one
// around it, then the middle one. Each smaller bowl sinks inside the one
// around it, only its rim showing, drawn in front of that bowl.
async function checkNest(browser) {
  const house = await openHouse(browser, PHONE);
  const { page } = house;
  await page.evaluate(() => houseBoard.showRoom("kitchen"));
  await house.quiet();
  const looks = async () => {
    const state = await house.debug();
    return Object.fromEntries(["bowl-big", "bowl-mid", "bowl-small"].map((id) => [id, house.thing(state, id)]));
  };
  await house.putAway("bowl-small", "kitchen.bowls");
  let bowls = await looks();
  assert.equal(bowls["bowl-small"].look, "rest", "alone, the little bowl stands on the counter");
  await house.putAway("bowl-big", "kitchen.bowls");
  bowls = await looks();
  assert.equal(bowls["bowl-big"].look, "rest");
  assert.equal(bowls["bowl-small"].look, "nested", "the little bowl sinks into the big one");
  assert.ok(bowls["bowl-small"].z > bowls["bowl-big"].z, "and is drawn in front of it");
  assert.ok(bowls["bowl-small"].y < bowls["bowl-big"].y && bowls["bowl-small"].y > bowls["bowl-big"].grab.top, "its rim inside the big bowl's mouth");
  await house.putAway("bowl-mid", "kitchen.bowls");
  bowls = await looks();
  assert.deepEqual(["bowl-big", "bowl-mid", "bowl-small"].map((id) => bowls[id].look), ["rest", "nested", "nested"]);
  assert.ok(bowls["bowl-big"].z < bowls["bowl-mid"].z && bowls["bowl-mid"].z < bowls["bowl-small"].z, "each in front of the one around it");
  assert.ok(bowls["bowl-small"].y > bowls["bowl-mid"].y, "the little one inside the middle one");
  await page.screenshot({ path: path.join(evidence, "nested-bowls.png") });
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("nest: the bowls nest inside each other in any order");
}

// ---------- nothing drawn is cut off ----------

// Every thing in every look, and every basket and front, drawn into its own
// canvas: nothing may touch the canvas's edge, or part of it is cut off
// (the carry basket's handle was, on the phone).
async function checkArt(browser) {
  const house = await openHouse(browser, PHONE);
  const clipped = await house.page.evaluate(() => {
    const touchesEdge = (canvas) => {
      const { width, height } = canvas;
      const data = canvas.getContext("2d").getImageData(0, 0, width, height).data;
      const alpha = (x, y) => data[(y * width + x) * 4 + 3];
      for (let x = 0; x < width; x += 1) if (alpha(x, 0) > 8 || alpha(x, height - 1) > 8) return true;
      for (let y = 0; y < height; y += 1) if (alpha(0, y) > 8 || alpha(width - 1, y) > 8) return true;
      return false;
    };
    const found = [];
    for (const scale of [0.4, 1, 1.6]) {
      for (const id of [...HouseGame.ITEM_IDS, "sponge"]) {
        const thing = HouseGame.item(id);
        for (const [look, size] of Object.entries(thing.size)) {
          if (touchesEdge(HouseArt.itemCanvas(id, look, size, scale, 2))) found.push(`${id} ${look} at ${scale}`);
          if (touchesEdge(HouseArt.silhouetteCanvas(id, look, size, scale, 2))) found.push(`${id} ${look} outline at ${scale}`);
        }
      }
      for (const name of ["carry-back", "carry-front", "spare-back", "spare-front", "bin-lid"]) {
        if (touchesEdge(HouseArt.partCanvas(name, null, scale, 2))) found.push(`${name} at ${scale}`);
      }
      for (const [name, size] of [["bin-front", [180, 150]], ["hamper-front", [168, 200]], ["sock-front", [150, 50]], ["blocks-front", [162, 170]], ["balls-front", [136, 170]], ["crumbs", null]]) {
        if (touchesEdge(HouseArt.partCanvas(name, size, scale, 2, 3))) found.push(`${name} at ${scale}`);
      }
    }
    // The map's room pictures and badges, and the buttons' pictures.
    for (const size of [24, 40, 64, 120]) {
      for (const name of ["living", "kitchen", "laundry", "playroom", "home", "replay", "check", "basket"]) {
        if (touchesEdge(HouseArt.iconCanvas(name, size, 2))) found.push(`${name} picture at ${size} px`);
      }
      for (const id of [...HouseGame.ITEM_IDS, "sponge"]) {
        if (touchesEdge(HouseArt.itemIcon(id, size, 2))) found.push(`${id} badge at ${size} px`);
      }
    }
    return found;
  });
  assert.deepEqual(clipped, [], "nothing drawn reaches the edge of its canvas");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("art: no thing, basket, front, map picture or badge is cut off at any size");
}

// ---------- an older WebView ----------

async function checkOld(browser) {
  const house = await openHouse(browser, PHONE, { noInert: true });
  const state = await house.debug();
  assert.ok(state.geometry && state.geometry.width > 300, `the room is laid out without inert: ${JSON.stringify(state.geometry)}`);
  await house.putAway("block", "living.bin");
  assert.equal((await house.debug()).state.place.block?.at, "living.bin", "and play works");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("old: the House tab lays out and plays in a browser without inert");
}

// ---------- the grown-ups' reset ----------

async function checkReset(browser) {
  const house = await openHouse(browser, TABLET);
  const { page } = house;
  await house.putAway("block", "living.bin");
  await house.goHome();
  const hold = async (extra, ms, fingers = [9]) => {
    const point = await house.center(".house-reset");
    for (const [index, id] of fingers.entries()) await house.press(id, { x: point.x + index * 6, y: point.y }, extra);
    await wait(ms);
    for (const id of fingers) await house.lift(id);
    await wait(60);
  };
  const placed = async () => Object.keys((await house.debug()).state.place).length;
  await hold({ radiusX: 45, radiusY: 45 }, 3400);
  assert.equal(await placed(), 1, "a palm on Hold does nothing");
  assert.equal(await page.locator(".house-reset.confirming").count(), 0);
  await hold({}, 3400, [9, 10]);
  assert.equal(await page.locator(".house-reset.confirming").count(), 0, "nor do two fingers");
  await hold({}, 1500);
  assert.equal(await page.locator(".house-reset.confirming").count(), 0, "nor a short hold");
  await hold({}, 3400);
  assert.equal(await page.locator(".house-reset.confirming").count(), 1, "a fingertip held three seconds asks");
  assert.equal(await placed(), 1, "and changes nothing yet");
  await wait(4300);
  assert.equal(await page.locator(".house-reset.confirming").count(), 0, "unanswered, it goes back to Hold");
  assert.equal(await placed(), 1);
  await hold({}, 3400);
  await house.tap(await house.center(".house-reset"));
  assert.equal(await placed(), 0, "answered with a tap, the mess comes back");
  // Keys: Enter asks, Enter again starts over.
  await house.goRoom("living");
  await house.putAway("block", "living.bin");
  await house.goHome();
  await page.evaluate(() => document.querySelector(".house-reset").focus());
  await page.keyboard.press("Enter");
  assert.equal(await placed(), 1);
  await page.keyboard.press("Enter");
  assert.equal(await placed(), 0, "Enter twice starts over");
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("reset: a fingertip's three-second hold, then a tap, starts over; a palm, two fingers or a short hold do nothing");
}

// ---------- the dim and the break screen ----------

async function checkLayers(browser) {
  const house = await openHouse(browser, PHONE);
  const { page } = house;
  const state = await house.debug();
  const ball = house.thing(state, "ball");
  const clip = { x: state.origin.left + ball.grab.left, y: state.origin.top + ball.grab.top, width: ball.grab.right - ball.grab.left, height: ball.grab.bottom - ball.grab.top };
  const shot = async () => {
    const buffer = await page.screenshot({ clip });
    return page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let sum = 0;
      for (let i = 0; i < pixels.length; i += 4) sum += pixels[i] + pixels[i + 1] + pixels[i + 2];
      return sum / (pixels.length / 4) / 3;
    }, buffer.toString("base64"));
  };
  const open = await shot();
  await page.evaluate(() => showIdleDim());
  await wait(150);
  const dimmed = await shot();
  assert.ok(dimmed < open * 0.45, `the idle dim covers the room's things: ${open.toFixed(0)} -> ${dimmed.toFixed(0)}`);
  await page.evaluate(() => { wakeIdleScreen(); showLimit(); });
  await wait(150);
  const limited = await shot();
  assert.ok(limited < open * 0.6, `the break screen covers them too: ${open.toFixed(0)} -> ${limited.toFixed(0)}`);
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log(`layers: the idle dim and the break screen cover the room (${open.toFixed(0)} -> ${dimmed.toFixed(0)}, ${limited.toFixed(0)})`);
}

// ---------- reduced motion ----------

async function checkReduced(browser) {
  const house = await openHouse(browser, TABLET, { reduced: true });
  const { page } = house;
  await house.until("the block is outlined, not wiggled", (value) => value.log.some((entry) => entry.type === "wiggle"), 2000);
  const outlined = await page.locator('.house-thing[data-id="block"].outlined').count();
  assert.equal(outlined, 1, "an outline instead of a wiggle");
  await house.carry("block", await house.homePoint("block", "living.bin"));
  await wait(30);
  const state = await house.debug();
  assert.equal(state.tweens, 0, "no travel");
  assert.equal(state.state.place.block?.at, "living.bin");
  await house.goHome();
  await page.evaluate(() => houseBoard.hintNow());
  assert.equal(await page.locator(".house-tile.outlined").count(), 1, "a map hint outlines a room");
  await house.goRoom("living");
  await house.goHome();
  assert.equal(await page.locator(".house-tile.outlined, .house-replay.outlined").count(), 0, "and the outline is gone after the visit");
  const shadows = await page.evaluate(() => [".house-tile", ".house-replay"].map((selector) => {
    const element = document.querySelector(selector);
    element.classList.add("outlined");
    const shadow = getComputedStyle(element).boxShadow;
    element.classList.remove("outlined");
    return shadow;
  }));
  assert.ok(shadows.every((shadow) => shadow.includes("255, 214, 90")), `an outline shows on a room and on the replay button: ${shadows}`);
  assert.deepEqual(house.errors, []);
  await house.context.close();
  console.log("reduced: snaps and outlines instead of travel and wiggles");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    if (runs("layout")) await checkLayout(browser);
    if (runs("first")) await checkFirst(browser);
    if (runs("miss")) await checkMiss(browser);
    if (runs("tap")) await checkTap(browser);
    if (runs("keys")) await checkKeys(browser);
    if (runs("fingers")) await checkFingers(browser);
    if (runs("band")) await checkBand(browser);
    if (runs("cancel")) await checkCancel(browser);
    if (runs("basket")) await checkBasket(browser);
    if (runs("house")) await checkHouse(browser);
    if (runs("save")) await checkSave(browser);
    if (runs("hint")) await checkHint(browser);
    if (runs("life")) await checkLife(browser);
    if (runs("reduced")) await checkReduced(browser);
    if (runs("layers")) await checkLayers(browser);
    if (runs("reset")) await checkReset(browser);
    if (runs("old")) await checkOld(browser);
    if (runs("art")) await checkArt(browser);
    if (runs("nest")) await checkNest(browser);
    if (runs("stars")) await checkStars(browser);
    if (runs("vary")) await checkVary(browser);
    if (runs("again")) await checkAgain(browser);
    console.log(`House checks passed. Screenshots: ${evidence}`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
