"use strict";

// Run against the local static server (or pass a deployed URL). Checks the
// Rock, Paper, Scissors tab with real CDP touches:
// - layout: on every screen nothing scrolls, the table and the three choices
//   are clear of the grip band and big enough to touch, every shape of both
//   hands stays on the table at rest, opened forward and pulled back, the
//   hands never touch, and no star, cup or round word covers a hand.
// - play: a tap plays a round: fists during the count, the shapes on
//   "Shoot!", the round's word and star, a tie that does not count, a match
//   won at two stars with the cup counted and saved, a match I win, and my
//   shape picked at random.
// - beat: the fists land on each beat and are up between, each word of the
//   count starts just before its beat and is over before the next, the
//   shapes change only when the hands open, and no line is cut off.
// - busy: taps during a round (and during the cheer) start nothing.
// - fingers: a palm, a slide or a long press on a choice chooses nothing; a
//   thumb resting on the grip band does not stop a tap.
// - leave: leaving the tab or dimming before the hands open calls the round
//   off, silently; after they open, the round counts; during the cheer, the
//   next match is ready on return.
// - save: the games won survive a reload; a broken save starts at nothing.
// - motion: with reduced motion the hands stay still and the round still
//   plays.
// - paint: the hands only move by translation, and nothing runs between
//   rounds.
// ONLY=layout,play,beat,busy,fingers,leave,save,motion,paint runs some parts.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");

const BASE = process.argv[2] || "http://127.0.0.1:8642";
const BAND = 48;
const KIOSK = { label: "kiosk", width: 602, height: 1007 };
const PHONE = { label: "phone", width: 412, height: 800 };
const VIEWPORTS = [
  KIOSK,
  PHONE,
  { label: "small phone", width: 360, height: 740 },
  { label: "tiny phone", width: 320, height: 568 },
  { label: "tablet", width: 800, height: 1340 },
  { label: "tablet sideways", width: 1340, height: 800 },
  { label: "phone sideways", width: 800, height: 412 },
  { label: "wide phone sideways", width: 740, height: 360 },
  { label: "tiny phone sideways", width: 568, height: 320 },
];
const SHAPES = ["rock", "paper", "scissors"];
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const runs = (part) => !ONLY.length || ONLY.includes(part);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const overlap = (a, b, slack = 0) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > slack
  && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > slack;
// How far a point is from a line [x1, y1, x2, y2].
function away([x, y], [x1, y1, x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const along = dx || dy ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(x - (x1 + along * dx), y - (y1 + along * dy));
}
// How far a line is from a box: 0 if it touches or crosses it.
function lineToBox(line, box) {
  const [x1, y1, x2, y2] = line;
  const inside = (x, y) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  if (inside(x1, y1) || inside(x2, y2)) return 0;
  const corners = [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
  const edges = corners.map((corner, index) => [...corner, ...corners[(index + 1) % 4]]);
  const side = (ax, ay, bx, by, cx, cy) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
  const crosses = (a, b) => side(a[0], a[1], a[2], a[3], b[0], b[1]) !== side(a[0], a[1], a[2], a[3], b[2], b[3])
    && side(b[0], b[1], b[2], b[3], a[0], a[1]) !== side(b[0], b[1], b[2], b[3], a[2], a[3]);
  if (edges.some((edge) => crosses(line, edge))) return 0;
  return Math.min(...corners.map((corner) => away(corner, line)), ...edges.flatMap((edge) => [away([x1, y1], edge), away([x2, y2], edge)]));
}
// Whether a hand, as the pieces it is drawn from (on screen), stays at
// least `margin` px clear of a box.
function handClear(hand, box, margin = 1) {
  return handGap(hand, box) > margin;
}
// How far a hand is from a box at its closest, in px (negative: it
// overlaps).
function handGap(hand, box) {
  const across = Math.max(box.left - hand.box.right, hand.box.left - box.right);
  const down = Math.max(box.top - hand.box.bottom, hand.box.top - box.bottom);
  const fromBox = across > 0 && down > 0 ? Math.hypot(across, down) : Math.max(across, down);
  return Math.min(fromBox, ...hand.capsules.map((capsule) => lineToBox(capsule.line, box) - capsule.reach));
}

async function openRps(browser, viewport = KIOSK, { setup = null, reduced = false } = {}) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: true, reducedMotion: reduced ? "reduce" : "no-preference" });
  await setup?.(context);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(BASE);
  await page.locator(".tile").first().waitFor();
  await page.waitForFunction(() => typeof rpsBoard === "object" && rpsBoard);
  // Every sound the game makes, by name and when (seconds from now).
  await page.evaluate(() => {
    window.rpsSoundLog = [];
    Object.keys(rpsSounds).forEach((name) => {
      const play = rpsSounds[name];
      rpsSounds[name] = (...args) => {
        window.rpsSoundLog.push({ name, args, at: performance.now() });
        return play(...args);
      };
    });
  });
  const down = new Map();
  const send = (type, points) => cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map((point) => ({ radiusX: 8, radiusY: 8, force: 1, ...point })),
  });
  const press = async (id, point, extra = {}) => {
    down.set(id, { ...point, id, ...extra });
    await send("touchStart", [...down.values()]);
  };
  const shift = async (id, point) => {
    down.set(id, { ...down.get(id), ...point });
    await send("touchMove", [...down.values()]);
  };
  const lift = async (id) => {
    const point = down.get(id);
    down.delete(id);
    await send("touchEnd", [point]);
  };
  const tap = async (point, id = 7, extra = {}, hold = 50) => {
    await press(id, point, extra);
    await wait(hold);
    await lift(id);
    // The app waits 90 ms to pick the best of several taps.
    await wait(140);
  };
  const middleOf = async (selector) => {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box, `${selector} is showing`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const tapAt = async (selector, id = 7) => tap(await middleOf(selector), id);
  const choose = async (shape, id = 9) => tapAt(`[data-rps-shape="${shape}"]`, id);
  const debug = () => page.evaluate(() => rpsBoard.debug());
  const until = async (label, test, timeout = 8000) => {
    const started = Date.now();
    for (;;) {
      const value = await debug();
      if (test(value)) return value;
      if (Date.now() - started > timeout) throw new Error(`${label}: ${JSON.stringify({ ...value, hands: undefined, log: value.log.slice(-8) })}`);
      await wait(30);
    }
  };
  const ready = (label = "ready") => until(label, (state) => !state.playing);
  const sounds = () => page.evaluate(() => window.rpsSoundLog.map((entry) => entry.name + (entry.name === "line" ? ` ${entry.args[0]}` : "")));
  const clearSounds = () => page.evaluate(() => { window.rpsSoundLog.length = 0; });
  const current = () => page.evaluate(() => document.body.dataset.page);
  // Opens a page through its group, as a child would.
  const open = async (name) => {
    if (await current() === name) return;
    const group = await page.locator(`[data-page-target="${name}"]`).evaluate((tab) => tab.closest(".page-tab-row").dataset.group);
    if (await page.locator(`[data-group-target="${group}"]`).getAttribute("aria-pressed") !== "true") await tapAt(`[data-group-target="${group}"]`);
    if (await current() !== name) await tapAt(`[data-page-target="${name}"]`);
    assert.equal(await current(), name, `${name} opens`);
  };
  // Wake the app.
  await tap({ x: viewport.width / 2, y: viewport.height / 2 });
  await page.waitForFunction(() => document.getElementById("idle-dim").hidden);
  await open("rps");
  await page.waitForFunction(() => rpsBoard.active && rpsBoard.debug().layout);
  return { context, page, errors, press, shift, lift, tap, tapAt, choose, debug, until, ready, sounds, clearSounds, open, middleOf };
}

// Plays one round with my shape rigged; returns the state once it is over.
async function round(t, you, me) {
  await t.page.evaluate((shape) => rpsBoard.check("rig", shape), me);
  const before = (await t.debug()).rounds;
  await t.choose(you);
  await t.until(`a round of ${you} against ${me} starts`, (state) => state.rounds === before + 1);
  return t.ready(`the round of ${you} against ${me} ends`);
}

async function checkLayout(browser) {
  for (const viewport of VIEWPORTS) {
    const t = await openRps(browser, viewport);
    const label = viewport.label;
    const { width: W, height: H } = viewport;
    const facts = await t.page.evaluate(() => {
      const r = (element) => {
        const box = element.getBoundingClientRect();
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height };
      };
      const screen = document.getElementById("rps-screen");
      return {
        stage: r(screen.querySelector(".rps-stage")),
        buttons: [...screen.querySelectorAll(".rps-choice")].map((button) => ({
          ...r(button),
          label: r(button.querySelector("span:last-child")),
          art: r(button.querySelector(".rps-choice-art")),
          hit: document.elementFromPoint(r(button).left + r(button).width / 2, r(button).top + r(button).height / 2)?.closest(".rps-choice") === button,
        })),
        scroll: document.scrollingElement.scrollHeight - innerHeight,
        sideways: document.documentElement.scrollWidth - innerWidth,
        header: document.querySelector(".topbar").getBoundingClientRect().bottom,
      };
    });
    assert.ok(facts.scroll <= 1 && facts.sideways <= 1, `${label}: nothing scrolls (${facts.scroll}, ${facts.sideways})`);
    const stage = facts.stage;
    assert.ok(stage.left >= BAND - 1 && stage.right <= W - BAND + 1 && stage.bottom <= H - BAND + 1, `${label}: the table is clear of the grip band ${JSON.stringify(stage)}`);
    assert.ok(stage.top >= facts.header - 1, `${label}: the table is under the header`);
    assert.ok(stage.height >= 140 && stage.width >= 180, `${label}: the table is big enough ${JSON.stringify(stage)}`);
    facts.buttons.forEach((button, index) => {
      const name = `${label} ${SHAPES[index]}`;
      assert.ok(button.left >= BAND - 1 && button.right <= W - BAND + 1 && button.bottom <= H - BAND + 1 && button.top >= facts.header, `${name}: clear of the band ${JSON.stringify(button)}`);
      assert.ok(button.height >= 48 && button.width >= 64, `${name}: big enough to touch ${JSON.stringify(button)}`);
      for (const part of ["label", "art"]) {
        const inner = button[part];
        assert.ok(inner.left >= button.left - 0.5 && inner.right <= button.right + 0.5 && inner.top >= button.top - 0.5 && inner.bottom <= button.bottom + 0.5, `${name}: its ${part} is inside it ${JSON.stringify(inner)} ${JSON.stringify(button)}`);
      }
      assert.ok(button.hit, `${name}: a touch on its middle lands on it`);
      facts.buttons.slice(index + 1).forEach((other) => assert.ok(!overlap(button, other), `${name}: the choices do not overlap`));
    });
    // A cup mid-pop does not change how big the hands are.
    const popped = await t.page.evaluate(() => {
      const before = rpsBoard.debug().layout.scale;
      document.querySelectorAll(".rps-total, .rps-star").forEach((element) => element.classList.add("new"));
      rpsBoard.resize();
      const during = rpsBoard.debug().layout.scale;
      document.querySelectorAll(".rps-total, .rps-star").forEach((element) => element.classList.remove("new"));
      rpsBoard.resize();
      return { before, during, after: rpsBoard.debug().layout.scale };
    });
    assert.ok(popped.during === popped.before && popped.after === popped.before, `${label}: a pop does not change the hands' size ${JSON.stringify(popped)}`);
    const board = await t.page.evaluate(() => ({ HOP: RpsBoard.HOP, PUSH: RpsBoard.PUSH, DRAW_BACK: RpsBoard.DRAW_BACK, WOBBLE: RpsBoard.WOBBLE }));
    // Every pose a round puts the hands in: fists from rest to pulled back
    // as far as a shake goes; then every pair of shapes pushed forward as
    // they open, hopping forward, at rest, drawn back, and shaking side to
    // side for the same shape.
    const poses = await t.page.evaluate(({ shapes, board }) => {
      const stage = document.querySelector(".rps-stage");
      const box = stage.getBoundingClientRect();
      const left = box.left + stage.clientLeft;
      const top = box.top + stage.clientTop;
      const r = (element) => {
        const at = element.getBoundingClientRect();
        return { left: at.left - left, top: at.top - top, right: at.right - left, bottom: at.bottom - top };
      };
      const out = [];
      const wanted = [0, 0.5, 1].map((back) => ({ you: "rock", me: "rock", back, sideways: 0 }));
      for (const you of shapes) {
        for (const me of shapes) {
          for (const back of [-board.HOP, -board.PUSH, 0, board.DRAW_BACK]) wanted.push({ you, me, back, sideways: 0 });
          if (you === me) [-1, 1].forEach((way) => wanted.push({ you, me, back: 0, sideways: way * board.WOBBLE }));
        }
      }
      const group = (side, shape) => document.querySelector(`.rps-hand[data-side="${side}"] .rps-shape[data-shape="${shape}"]`);
      const bounds = (side, shape) => r(group(side, shape).querySelector(".rps-bounds"));
      // The pieces each hand is drawn from, as placed on the screen.
      const pieces = (side, shape) => {
        const matrix = group(side, shape).ownerSVGElement.getScreenCTM();
        const scale = Math.hypot(matrix.a, matrix.b);
        const at = (x, y) => {
          const point = new DOMPoint(x, y).matrixTransform(matrix);
          return [point.x - left, point.y - top];
        };
        const { box, capsules } = RpsArt.pieces(shape);
        const corners = [at(box[0], box[1]), at(box[2], box[3])];
        return {
          box: { left: Math.min(corners[0][0], corners[1][0]), top: Math.min(corners[0][1], corners[1][1]), right: Math.max(corners[0][0], corners[1][0]), bottom: Math.max(corners[0][1], corners[1][1]) },
          capsules: capsules.map(({ line: [x1, y1, x2, y2], reach }) => ({ line: [...at(x1, y1), ...at(x2, y2)], reach: reach * scale })),
          // The bounds worked out the same way, to check the mapping.
          bounds: (() => {
            const [l, t2, r2, b] = RpsArt.bounds(shape);
            const ends = [at(l, t2), at(r2, b)];
            return { left: Math.min(ends[0][0], ends[1][0]), top: Math.min(ends[0][1], ends[1][1]), right: Math.max(ends[0][0], ends[1][0]), bottom: Math.max(ends[0][1], ends[1][1]) };
          })(),
        };
      };
      for (const { you, me, back, sideways } of wanted) {
        rpsBoard.check("pose", { you, me, back, sideways });
        out.push({ you, me, back, sideways, hands: { you: bounds("you", you), me: bounds("me", me) }, pieces: { you: pieces("you", you), me: pieces("me", me) } });
      }
      rpsBoard.check("pose", {});
      const pills = [...stage.querySelectorAll(".rps-score, .rps-total")].map((pill) => ({ name: `${pill.className} ${pill.dataset.side}`, ...r(pill) }));
      const words = ["You win!", "I win!", "Same!"].map((text) => {
        rpsBoard.check("word", text);
        return { text, ...r(stage.querySelector(".rps-word")) };
      });
      rpsBoard.check("word", null);
      return { width: stage.clientWidth, height: stage.clientHeight, out, pills, words, layout: rpsBoard.debug().layout };
    }, { shapes: SHAPES, board });
    const across = poses.layout.across;
    // The side each arm comes in from, which the arm may run off.
    const armSide = across ? { you: "right", me: "left" } : { you: "bottom", me: "top" };
    for (const pose of poses.out) {
      const name = `${label} ${pose.you} against ${pose.me} at ${pose.back}${pose.sideways ? ` moved ${pose.sideways} across` : ""}`;
      for (const side of ["you", "me"]) {
        const hand = pose.hands[side];
        const inside = { left: hand.left >= -0.5, top: hand.top >= -0.5, right: hand.right <= poses.width + 0.5, bottom: hand.bottom <= poses.height + 0.5 };
        delete inside[armSide[side]];
        assert.ok(Object.values(inside).every(Boolean), `${name}: ${side}r hand is on the table ${JSON.stringify(hand)} (${poses.width}x${poses.height})`);
        // The stars and cups are clear of every part of the hand.
        // The drawing is placed where the browser says it is.
        const mapped = pose.pieces[side].bounds;
        assert.ok(["left", "top", "right", "bottom"].every((edge) => Math.abs(mapped[edge] - hand[edge]) <= 1), `${name}: the ${side} hand's pieces are mapped onto the screen ${JSON.stringify(mapped)} ${JSON.stringify(hand)}`);
        // The stars and cups are clear of the hand itself.
        poses.pills.forEach((pill) => assert.ok(handClear(pose.pieces[side], pill), `${name}: ${pill.name} is clear of the ${side} hand (${handGap(pose.pieces[side], pill).toFixed(1)} px; table ${poses.width}x${poses.height}, scale ${poses.layout.scale.toFixed(3)}) ${JSON.stringify(pill)}`));
      }
      const between = across ? pose.hands.you.left - pose.hands.me.right : pose.hands.you.top - pose.hands.me.bottom;
      assert.ok(between >= 4, `${name}: the hands do not touch (${between.toFixed(1)} px apart)`);
      // The round's word shows once the hands have opened: "Same!" while
      // both shake side to side, the others while the winner hops and the
      // loser draws back.
      const opened = !(pose.you === "rock" && pose.me === "rock" && pose.back > board.DRAW_BACK) && pose.back !== -board.PUSH;
      const showing = poses.words.filter((word) => opened && (pose.you === pose.me ? word.text === "Same!" && pose.back === 0 : word.text !== "Same!" && !pose.sideways));
      showing.forEach((word) => ["you", "me"].forEach((side) => assert.ok(handClear(pose.pieces[side], word), `${name}: "${word.text}" is clear of the ${side} hand (${handGap(pose.pieces[side], word).toFixed(1)} px) ${JSON.stringify(word)}`)));
    }
    poses.pills.forEach((pill, index) => {
      assert.ok(pill.left >= 0 && pill.top >= 0 && pill.right <= poses.width && pill.bottom <= poses.height, `${label}: ${pill.name} is on the table`);
      poses.pills.slice(index + 1).forEach((other) => assert.ok(!overlap(pill, other), `${label}: ${pill.name} and ${other.name} do not overlap`));
    });
    poses.words.forEach((word) => {
      assert.ok(word.left >= 0 && word.right <= poses.width && word.top >= 0, `${label}: "${word.text}" is on the table ${JSON.stringify(word)}`);
      poses.pills.forEach((pill) => assert.ok(!overlap(word, pill), `${label}: "${word.text}" is clear of ${pill.name}`));
    });
    // The pieces hold every inked pixel of each shape.
    if (viewport === KIOSK) {
      const spill = await t.page.evaluate(async () => {
        const out = [];
        for (const shape of RpsArt.SHAPES) {
          const { box, capsules } = RpsArt.pieces(shape);
          const away = (x, y, [x1, y1, x2, y2]) => {
            const dx = x2 - x1;
            const dy = y2 - y1;
            const along = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
            return Math.hypot(x - (x1 + along * dx), y - (y1 + along * dy));
          };
          const held = (x, y) => (x >= box[0] - 1 && x <= box[2] + 1 && y >= box[1] - 1 && y <= box[3] + 1)
            || capsules.some((capsule) => away(x, y, capsule.line) <= capsule.reach + 1);
          const art = RpsArt.arm("you").replace(/<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 1000" width="400" height="2000">');
          const only = art.replace(new RegExp(`<g class="rps-shape" data-shape="(?!${shape})[a-z]+">.*?</g>`, "g"), "").replace(/<path d="M 52 1020[^]*$/, "</svg>");
          const image = new Image();
          image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(only)}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = 400;
          canvas.height = 2000;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image, 0, 0);
          const data = ctx.getImageData(0, 0, 400, 2000).data;
          let inked = 0;
          let outside = 0;
          for (let y = 0; y < 2000; y += 1) {
            for (let x = 0; x < 400; x += 1) {
              if (data[(y * 400 + x) * 4 + 3] < 40) continue;
              inked += 1;
              const ux = x / 2;
              const uy = y / 2;
              if (!held(ux, uy)) outside += 1;
            }
          }
          out.push({ shape, inked, outside });
        }
        return out;
      });
      spill.forEach(({ shape, inked, outside }) => {
        assert.ok(inked > 20000, `${shape}: the bounds check drew the hand (${inked} px)`);
        assert.equal(outside, 0, `${shape}: every inked pixel is inside one of its pieces`);
      });
    }
    assert.deepEqual(t.errors, [], `${label}: no page errors`);
    await t.context.close();
  }
  console.log("layout: every shape of both hands fits every screen, clear of the stars, the cups, the word and the grip band");
}

async function checkPlay(browser) {
  for (const viewport of [KIOSK, PHONE]) {
    const t = await openRps(browser, viewport);
    const label = viewport.label;
    let state = await t.debug();
    assert.deepEqual(state.shapes, { you: "rock", me: "rock" }, `${label}: both hands start as fists`);
    assert.deepEqual(state.totals, { you: 0, me: 0 });
    // The choices breathe before the first go.
    assert.equal(await t.page.locator(".rps-choice.wanted").count(), 3, `${label}: the choices breathe at first`);

    // A tie: fists during the count, then both open the same.
    await t.page.evaluate(() => rpsBoard.check("rig", "paper"));
    await t.clearSounds();
    await t.choose("paper");
    state = await t.until("the count starts", (value) => value.playing);
    assert.equal(await t.page.locator(".rps-choice.wanted").count(), 0, `${label}: the breathing stops once played`);
    assert.equal(await t.page.locator('[data-rps-shape="paper"]').getAttribute("aria-disabled"), "true");
    assert.ok(await t.page.locator('[data-rps-shape="paper"]').evaluate((button) => button.classList.contains("chosen")), `${label}: the chosen shape stands out`);
    assert.ok(await t.page.locator('[data-rps-shape="rock"]').evaluate((button) => button.classList.contains("waiting")), `${label}: the others wait`);
    state = await t.until("mid count", (value) => value.t >= 900);
    assert.deepEqual(state.shapes, { you: "rock", me: "rock" }, `${label}: fists during the count`);
    state = await t.until("the hands open", (value) => value.t >= value.times.reveal + 40);
    assert.deepEqual(state.shapes, { you: "paper", me: "paper" }, `${label}: both open on Shoot`);
    state = await t.until("the result", (value) => value.word);
    assert.equal(state.word, "Same!");
    assert.deepEqual(state.match, { you: 0, me: 0 }, `${label}: a tie does not count`);
    state = await t.ready();
    let heard = await t.sounds();
    for (const line of ["line rock", "line paper", "line scissors", "line shoot", "line same", "thump", "open", "same"]) assert.ok(heard.includes(line), `${label}: ${line} in ${heard}`);
    assert.equal(heard.filter((name) => name === "thump").length, 4, `${label}: a thump to each word`);
    assert.equal(await t.page.locator('[data-rps-shape="paper"]').getAttribute("aria-disabled"), "false");

    // I win a round, then the child wins two.
    await t.clearSounds();
    state = await round(t, "rock", "paper");
    assert.deepEqual(state.match, { you: 0, me: 1 });
    assert.deepEqual(state.stars, { you: 0, me: 1 }, `${label}: my star`);
    heard = await t.sounds();
    assert.ok(heard.includes("line i-win") && heard.includes("lose"), `${label}: I win: ${heard}`);
    await t.clearSounds();
    state = await round(t, "rock", "scissors");
    assert.deepEqual(state.stars, { you: 1, me: 1 });
    heard = await t.sounds();
    assert.ok(heard.includes("line you-win") && heard.includes("star"), `${label}: you win: ${heard}`);
    await t.clearSounds();
    await t.page.evaluate(() => rpsBoard.check("rig", "paper"));
    await t.choose("scissors");
    state = await t.until("the match is won", (value) => value.cheer);
    assert.equal(state.cheer, "You won the game!");
    assert.deepEqual(state.stars, { you: 2, me: 1 }, `${label}: both stars show with the cheer`);
    assert.deepEqual(state.shownTotals, { you: 1, me: 0 }, `${label}: the cup counts the game`);
    assert.equal(state.word, null, `${label}: the cheer, not a round word`);
    const saved = await t.page.evaluate(() => JSON.parse(localStorage.getItem("animal-sounds-rps-v1")));
    assert.deepEqual(saved, { version: 1, totals: { you: 1, me: 0 } }, `${label}: the game won is saved`);
    state = await t.ready();
    assert.deepEqual(state.stars, { you: 0, me: 0 }, `${label}: a new match starts with no stars`);
    assert.deepEqual(state.shownTotals, { you: 1, me: 0 });
    heard = await t.sounds();
    assert.ok(heard.includes("line you-won") && heard.includes("cheer") && !heard.includes("line you-win"), `${label}: the game's line, not the round's: ${heard}`);

    // I win a match.
    await round(t, "paper", "scissors");
    await t.clearSounds();
    await t.page.evaluate(() => rpsBoard.check("rig", "rock"));
    await t.choose("scissors");
    state = await t.until("my match", (value) => value.cheer);
    assert.equal(state.cheer, "I won the game!");
    state = await t.ready();
    assert.deepEqual(state.totals, { you: 1, me: 1 });
    assert.ok((await t.sounds()).includes("line i-won"));

    // My shape is random: all three come up.
    const mine = await t.page.evaluate(async () => {
      rpsBoard.check("pace", 12);
      const seen = new Set();
      for (let index = 0; index < 24; index += 1) {
        rpsBoard.choose("rock");
        seen.add(rpsBoard.debug().round.me);
        await new Promise((resolve) => {
          const check = () => (rpsBoard.debug().playing ? setTimeout(check, 20) : resolve());
          check();
        });
      }
      rpsBoard.check("pace", 1);
      return [...seen].sort();
    });
    assert.deepEqual(mine, ["paper", "rock", "scissors"], `${label}: my hand shows every shape`);
    assert.deepEqual(t.errors, [], `${label}: no page errors`);
    await t.context.close();
  }
  console.log("play: fists, then shapes on Shoot, stars, ties replayed, two stars win, cups counted and saved, my shape random");
}

async function checkBeat(browser) {
  const t = await openRps(browser, KIOSK);
  // Let the recordings load.
  await t.page.waitForFunction(() => RpsGame.LINES.every((line) => rpsClipBuffers.get(line.id)), null, { timeout: 8000 });
  const lead = await t.page.evaluate(() => RpsBoard.VOICE_LEAD_MS);
  // The last round is tapped with the audio asleep (as after another page or
  // a dim) and slow to wake: 300 ms, as a slow tablet might take.
  for (const [you, me, asleep] of [["rock", "scissors"], ["paper", "paper"], ["scissors", "rock"], ["rock", "scissors"], ["paper", "rock", true]]) {
    await t.page.evaluate((shape) => rpsBoard.check("rig", shape), me);
    await t.clearSounds();
    if (asleep) {
      await t.page.evaluate(async () => {
        await audioContext.suspend();
        const wake = audioContext.resume.bind(audioContext);
        audioContext.resume = () => new Promise((resolve) => setTimeout(() => wake().then(resolve), 300));
      });
    }
    // Each frame: the round's time, the child's hand's position and both
    // shapes, and the hands' transforms.
    await t.page.evaluate(() => {
      window.rpsFrames = [];
      window.rpsShapeChanges = [];
      const watch = new MutationObserver((changes) => changes.forEach((change) => window.rpsShapeChanges.push({ side: change.target.dataset.side, shape: change.target.dataset.shape, t: rpsBoard.debug().t })));
      document.querySelectorAll(".rps-hand").forEach((hand) => watch.observe(hand, { attributes: true, attributeFilter: ["data-shape"] }));
      window.rpsWatch = watch;
      // One sampler at a time: the last round's stops.
      const token = {};
      window.rpsSampler = token;
      const sample = () => {
        if (window.rpsSampler !== token) return;
        const state = rpsBoard.debug();
        if (state.playing) {
          const hand = document.querySelector('.rps-hand[data-side="you"]');
          window.rpsFrames.push({ t: state.drawn, y: new DOMMatrix(getComputedStyle(hand).transform).f, matrices: [...document.querySelectorAll(".rps-hand")].map((one) => getComputedStyle(one).transform) });
        }
        if (window.rpsFrames.length < 2000) requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
      window.rpsVoiceMark = rpsVoices.length;
    });
    const before = await t.debug();
    await t.choose(you);
    const state = await t.until("the round", (value) => value.playing);
    const times = state.times;
    await t.ready();
    const result = await t.page.evaluate(() => {
      window.rpsWatch.disconnect();
      return { frames: window.rpsFrames, changes: window.rpsShapeChanges, voices: rpsVoices.slice(window.rpsVoiceMark).map((voice) => ({ id: voice.id, startsAt: voice.startsAt, endsAt: voice.endsAt, endedAt: voice.endedAt, cut: voice.cut, length: voice.length, full: voice.full, lag: voice.lag })) };
    });
    if (asleep) await t.page.evaluate(() => { delete audioContext.resume; });
    const tapped = await t.page.evaluate(() => window.rpsSoundLog.find((entry) => entry.name === "line").at);
    const label = `${you} against ${me}${asleep ? " with the audio asleep" : ""}`;
    const rest = result.frames.find((frame) => frame.t >= times.reveal + 400)?.y ?? result.frames[0].y;
    const lift = before.layout.lift;
    // Down on each beat, up between.
    for (let word = 1; word <= 4; word += 1) {
      const beat = times.beat * word;
      const near = result.frames.filter((frame) => Math.abs(frame.t - beat) <= 20);
      assert.ok(near.length, `${label}: frames near beat ${word}`);
      assert.ok(near.some((frame) => Math.abs(frame.y - rest) <= lift * 0.12), `${label}: the fist lands on beat ${word} ${JSON.stringify(near.map((frame) => [frame.t, Math.round(frame.y - rest)]))}`);
      const up = result.frames.filter((frame) => Math.abs(frame.t - (beat - times.beat * 0.45)) <= 25);
      assert.ok(up.some((frame) => frame.y - rest >= lift * 0.85), `${label}: the fist is up before beat ${word} ${JSON.stringify(up.map((frame) => [frame.t, Math.round(frame.y - rest)]))}`);
    }
    // Shapes change only when the hands open.
    const opened = result.changes.filter((change) => change.shape !== "rock" || change.t >= times.reveal);
    opened.forEach((change) => assert.ok(change.t >= times.reveal && change.t <= times.reveal + 50, `${label}: ${change.side} turns ${change.shape} as the hands open (${change.t})`));
    // The hands only ever move.
    result.frames.forEach((frame) => frame.matrices.forEach((matrix) => assert.match(matrix, /^matrix\(1, 0, 0, 1, [-\d.e]+, [-\d.e]+\)$/, `${label}: a hand only moves (${matrix})`)));
    // The words of the count: heard one to a beat, the first a beat less
    // the lead after the tap; each recording fits its beat, so none is
    // trimmed; and each line really ends when it was set to (the audio
    // clock kept to the page's, even waking from sleep).
    const count = result.voices.filter((voice) => ["rock", "paper", "scissors", "shoot"].includes(voice.id));
    assert.deepEqual(count.map((voice) => voice.id), ["rock", "paper", "scissors", "shoot"], `${label}: the count is said`);
    const first = count[0].startsAt - tapped - (times.beat - lead);
    assert.ok(Math.abs(first) <= 25, `${label}: the first word is heard a beat less the lead after the tap (${first.toFixed(1)} ms off)`);
    count.forEach((voice, index) => {
      assert.ok(voice.full * 1000 <= times.beat - 30, `${label}: the recording of ${voice.id} fits its beat (${(voice.full * 1000).toFixed(0)} ms)`);
      assert.equal(voice.length, voice.full, `${label}: ${voice.id} is not trimmed`);
      if (index) {
        const step = voice.startsAt - count[index - 1].startsAt;
        assert.ok(Math.abs(step - times.beat) <= 15, `${label}: ${voice.id} comes a beat after the word before (${step.toFixed(1)} ms)`);
      }
    });
    result.voices.forEach((voice) => {
      assert.equal(voice.cut, false, `${label}: ${voice.id} is not cut off`);
      assert.ok(voice.endedAt, `${label}: ${voice.id} played to its end`);
      const late = voice.endedAt - (voice.endsAt - voice.lag * 1000);
      assert.ok(Math.abs(late) <= 60, `${label}: ${voice.id} ends when it was set to (${late.toFixed(0)} ms late)`);
    });
    const after = result.voices.filter((voice) => !count.includes(voice));
    assert.equal(after.length, 1, `${label}: one line for the result (${after.map((voice) => voice.id)})`);
    after.forEach((voice) => assert.ok(voice.length === voice.full, `${label}: ${voice.id} is said in full`));
  }
  assert.ok(lead > 0 && lead < 200);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("beat: fists land on each beat, one word to a beat, each fitting it and ending when set (waking audio too), shapes change only on Shoot, hands only move");
}

async function checkBusy(browser) {
  const t = await openRps(browser, KIOSK);
  await t.page.evaluate(() => rpsBoard.check("rig", "scissors"));
  await t.choose("rock");
  await t.until("the count", (state) => state.playing);
  await t.choose("paper");
  await t.choose("scissors");
  let state = await t.until("after the result", (value) => value.word);
  await t.choose("paper");
  state = await t.debug();
  assert.equal(state.rounds, 1, "taps during a round start nothing");
  assert.equal(state.round.you, "rock", "the round keeps its shape");
  await t.ready();
  // And during the cheer.
  await t.page.evaluate(() => rpsBoard.check("rig", "scissors"));
  await t.choose("rock");
  await t.until("the cheer", (value) => value.cheer);
  await t.choose("paper");
  await t.choose("rock");
  state = await t.debug();
  assert.equal(state.rounds, 2, "taps during the cheer start nothing");
  await t.ready();
  await t.choose("paper");
  state = await t.until("a new round", (value) => value.playing);
  assert.equal(state.rounds, 3, "a tap once it is over starts the next round");
  await t.ready();
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("busy: taps during a round or the cheer start nothing; the next tap after does");
}

async function checkFingers(browser) {
  const t = await openRps(browser, KIOSK);
  const paper = await t.middleOf('[data-rps-shape="paper"]');
  // A palm.
  await t.tap(paper, 3, { radiusX: 45, radiusY: 40 });
  // A slide.
  await t.press(4, paper);
  for (let step = 1; step <= 6; step += 1) {
    await t.shift(4, { x: paper.x + step * 6, y: paper.y });
    await wait(16);
  }
  await t.lift(4);
  await wait(150);
  // A long press.
  await t.tap(paper, 5, {}, 1200);
  let state = await t.debug();
  assert.equal(state.rounds, 0, "a palm, a slide and a long press choose nothing");
  // A thumb on the grip band while the other hand taps.
  await t.press(6, { x: 20, y: 600 });
  await t.tap(paper, 8);
  state = await t.until("a tap with a thumb down", (value) => value.playing);
  assert.equal(state.round.you, "paper", "a thumb on the band does not stop the tap");
  await t.lift(6);
  await t.ready();
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("fingers: palms, slides and long presses choose nothing; a resting thumb does not block a tap");
}

async function checkLeave(browser) {
  const t = await openRps(browser, KIOSK);
  await t.page.waitForFunction(() => RpsGame.LINES.every((line) => rpsClipBuffers.get(line.id)), null, { timeout: 8000 });
  // Leaving mid-count: the round never happened.
  await t.page.evaluate(() => rpsBoard.check("rig", "scissors"));
  await t.choose("rock");
  await t.until("mid count", (state) => state.t >= 1000);
  const mark = await t.page.evaluate(() => rpsVoices.length);
  await t.open("house");
  await wait(2500);
  const silent = await t.page.evaluate((from) => ({ voices: rpsVoices.slice(from).map((voice) => ({ id: voice.id, called: voice.called, cut: voice.cut, ended: voice.endedAt })), live: rpsNodes.size }), mark - 5);
  assert.equal(silent.live, 0, "nothing of the round is left to play");
  const later = silent.voices.filter((voice) => ["scissors", "shoot", "you-win"].includes(voice.id));
  assert.ok(later.length >= 2 && later.every((voice) => voice.called || voice.cut), `the rest of the count was called off ${JSON.stringify(silent.voices)}`);
  await t.open("rps");
  let state = await t.debug();
  assert.equal(state.playing, false, "back to the choices");
  assert.deepEqual(state.match, { you: 0, me: 0 }, "a round called off does not count");
  assert.deepEqual(state.shapes, { you: "rock", me: "rock" });
  assert.ok(state.log.some((entry) => entry.what === "called off"));
  assert.equal(await t.page.locator('[data-rps-shape="rock"]').getAttribute("aria-disabled"), "false");
  // Leaving once the hands have opened: it counts.
  await t.page.evaluate(() => rpsBoard.check("rig", "scissors"));
  await t.choose("rock");
  await t.until("opened", (value) => value.t >= value.times.reveal + 60);
  await t.open("puzzle");
  await t.open("rps");
  state = await t.debug();
  assert.equal(state.playing, false);
  assert.deepEqual(state.match, { you: 1, me: 0 }, "a round whose hands opened counts");
  assert.deepEqual(state.stars, { you: 1, me: 0 }, "and its star shows");
  // Dimming mid-count calls it off too.
  await t.page.evaluate(() => rpsBoard.check("rig", "scissors"));
  await t.choose("paper");
  await t.until("mid count", (value) => value.t >= 600);
  await t.page.evaluate(() => showIdleDim());
  await wait(300);
  await t.tap({ x: 300, y: 500 });
  await t.page.waitForFunction(() => document.getElementById("idle-dim").hidden);
  state = await t.debug();
  assert.equal(state.playing, false);
  assert.deepEqual(state.match, { you: 1, me: 0 }, "dimming before the hands open calls the round off");
  // Leaving during the cheer: the game is counted and the next one ready.
  await t.page.evaluate(() => rpsBoard.check("rig", "scissors"));
  await t.choose("rock");
  await t.until("the cheer", (value) => value.cheer);
  await t.open("house");
  await t.open("rps");
  state = await t.debug();
  assert.equal(state.cheer, null);
  assert.deepEqual(state.stars, { you: 0, me: 0 }, "a new match on return");
  assert.deepEqual(state.shownTotals, { you: 1, me: 0 }, "the game counted");
  await t.open("house");
  await t.open("rps");
  const popping = await t.page.evaluate(() => [...document.querySelectorAll(".rps-total, .rps-star")].filter((element) => element.getAnimations().length).length);
  assert.equal(popping, 0, "nothing pops again on a later visit");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("leave: before the hands open the round is called off and falls silent; after, it counts; the cheer ends on leaving");
}

async function checkSave(browser) {
  const t = await openRps(browser, PHONE);
  await t.page.evaluate(() => rpsBoard.check("pace", 4));
  await round(t, "paper", "rock");
  await round(t, "paper", "rock");
  await round(t, "rock", "paper");
  await round(t, "rock", "paper");
  await round(t, "rock", "rock");
  await round(t, "scissors", "paper");
  let state = await round(t, "rock", "paper");
  assert.deepEqual(state.totals, { you: 1, me: 1 });
  assert.deepEqual(state.match, { you: 1, me: 1 }, "a match half played");
  await t.page.reload();
  await t.page.waitForFunction(() => typeof rpsBoard === "object" && rpsBoard);
  state = await t.debug();
  assert.deepEqual(state.totals, { you: 1, me: 1 }, "the games won survive a reload");
  assert.deepEqual(state.shownTotals, { you: 1, me: 1 });
  assert.deepEqual(state.match, { you: 0, me: 0 }, "a half-played match starts over");
  await t.context.close();
  // Broken saves: bad numbers, and not a save at all.
  for (const saved of ['{"version":1,"totals":{"you":"lots","me":-3}}', '{"version":1,"totals":{"you":2']) {
    const broken = await openRps(browser, PHONE, { setup: (context) => context.addInitScript((text) => localStorage.setItem("animal-sounds-rps-v1", text), saved) });
    state = await broken.debug();
    assert.deepEqual(state.totals, { you: 0, me: 0 }, `a broken save starts at nothing: ${saved}`);
    assert.deepEqual(state.shownTotals, { you: 0, me: 0 });
    await round(broken, "rock", "scissors");
    assert.deepEqual(broken.errors, []);
    await broken.context.close();
  }
  console.log("save: games won survive a reload, a half-played match does not, a broken save starts fresh");
}

async function checkMotion(browser) {
  const t = await openRps(browser, KIOSK, { reduced: true });
  await t.page.evaluate(() => {
    window.rpsMoves = new Set();
    const sample = () => {
      if (rpsBoard.debug().playing) window.rpsMoves.add(getComputedStyle(document.querySelector('.rps-hand[data-side="you"]')).transform);
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  const breathing = await t.page.evaluate(() => [...document.querySelectorAll(".rps-choice.wanted")].map((button) => getComputedStyle(button).animationName));
  assert.ok(breathing.length === 3 && breathing.every((name) => name === "none"), `the choices do not breathe ${breathing}`);
  await t.page.evaluate(() => rpsBoard.check("rig", "scissors"));
  await t.choose("rock");
  await t.until("the word", (value) => value.word);
  const still = await t.page.evaluate(() => [...document.querySelectorAll(".rps-word, .rps-star.new")].map((element) => getComputedStyle(element).animationName));
  assert.ok(still.length === 2 && still.every((name) => name === "none"), `the word and the star do not pop ${still}`);
  const state = await t.ready();
  assert.deepEqual(state.match, { you: 1, me: 0 }, "the round plays");
  const moves = await t.page.evaluate(() => window.rpsMoves.size);
  assert.equal(moves, 1, "the hands stay still");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("motion: with reduced motion the hands stay still and the round still plays");
}

async function checkPaint(browser) {
  const t = await openRps(browser, KIOSK);
  await wait(400);
  let before = (await t.debug()).frames;
  await wait(1200);
  let after = (await t.debug()).frames;
  assert.ok(after - before <= 1, `no frames between rounds (${after - before})`);
  await round(t, "rock", "rock");
  before = (await t.debug()).frames;
  await wait(1200);
  after = (await t.debug()).frames;
  assert.ok(after - before <= 1, `and none after a round (${after - before})`);
  // The choices' breath is the only thing animating while it waits, on
  // their own layers.
  const layers = await t.page.evaluate(() => [...document.querySelectorAll(".rps-choice, .rps-hand")].map((element) => getComputedStyle(element).willChange));
  assert.ok(layers.every((value) => value === "transform"), `the choices and hands are their own layers ${layers}`);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("paint: no frames between rounds; hands and choices on their own layers");
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  try {
    if (runs("layout")) await checkLayout(browser);
    if (runs("play")) await checkPlay(browser);
    if (runs("beat")) await checkBeat(browser);
    if (runs("busy")) await checkBusy(browser);
    if (runs("fingers")) await checkFingers(browser);
    if (runs("leave")) await checkLeave(browser);
    if (runs("save")) await checkSave(browser);
    if (runs("motion")) await checkMotion(browser);
    if (runs("paint")) await checkPaint(browser);
    console.log("rps: all checks passed");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
