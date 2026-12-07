"use strict";

// Run against the local static server (or pass a deployed URL). Checks the
// Board Games tab with real CDP touches:
// - layout: on every screen the three boards all show, nothing scrolls,
//   nothing overlaps, every square, column and button is clear of the grip
//   band, big enough and the thing a finger at its middle touches.
// - play: Tic-Tac-Toe, Four in a Row and Checkers each played by taps to a
//   win, said aloud, with "Play again"; a full column, a taken square and a
//   checker that cannot move play nothing; a checker's double jump; the
//   games never touch each other.
// - cpu: each game's computer switch, on its own: the computer plays the
//   second side after a pause, taps on its turn do nothing, "I win!" and
//   "You win!".
// - reset: held for a second, one game starts again (the others and the
//   switch kept); a quick tap, a slide off or a palm does nothing; keys
//   press twice.
// - fingers: a palm, a slide or a long press on a square plays nothing; a
//   thumb resting on the grip band does not stop a tap.
// - leave: leaving the tab or dimming stops the computer's turn, and it
//   moves on return.
// - save: every game, and its switch, survive a reload; one broken game in
//   a save starts afresh alone; a save that is not one starts all afresh.
// - motion: with reduced motion nothing animates and the games still play.
// - paint: moves animate only transform and opacity, and nothing runs
//   between moves.
// ONLY=layout,play,cpu,reset,fingers,leave,save,motion,paint runs some parts.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const Checkers = require("../checkers-game.js");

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
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const runs = (part) => !ONLY.length || ONLY.includes(part);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const overlap = (a, b, slack = 0) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > slack
  && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > slack;
const STORE = "animal-sounds-boards-v1";
// How soon after the computer's move a tap is let go (board-games.js).
const BoardGamesSettle = require("../board-games.js").SETTLE_MS;

async function openBoards(browser, viewport = KIOSK, { setup = null, reduced = false } = {}) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: true, reducedMotion: reduced ? "reduce" : "no-preference" });
  await setup?.(context);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(BASE);
  await page.locator(".tile").first().waitFor();
  await page.waitForFunction(() => typeof boardGames === "object" && boardGames);
  // Every sound the tab makes, by name.
  const logSounds = () => page.evaluate(() => {
    window.boardSoundLog = [];
    Object.keys(boardSounds).forEach((name) => {
      const play = boardSounds[name];
      boardSounds[name] = (...args) => {
        window.boardSoundLog.push({ name, args, at: performance.now() });
        return play(...args);
      };
    });
  });
  await logSounds();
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
  const card = (game) => `.bg-card[data-game="${game}"]`;
  const cell = (index) => tapAt(`${card("ttt")} .bg-cell[data-cell="${index}"]`);
  const column = (index) => tapAt(`${card("four")} .bg-column[data-col="${index}"]`);
  const square = (index) => tapAt(`${card("checkers")} .bg-square[data-square="${index}"]`);
  const toggle = (game) => tapAt(`${card(game)} .bg-cpu`);
  const again = (game) => tapAt(`${card(game)} .bg-again`);
  const debug = () => page.evaluate(() => boardGames.debug());
  const until = async (label, test, timeout = 8000) => {
    const started = Date.now();
    for (;;) {
      const value = await debug();
      if (test(value)) return value;
      if (Date.now() - started > timeout) throw new Error(`${label}: ${JSON.stringify({ games: Object.fromEntries(Object.entries(value.games).map(([game, state]) => [game, { ...state, boxes: undefined, board: undefined }])), log: value.log.slice(-8) })}`);
      await wait(30);
    }
  };
  const sounds = () => page.evaluate(() => window.boardSoundLog.map((entry) => entry.name + (entry.name === "line" ? ` ${entry.args[0]}` : "")));
  const clearSounds = () => page.evaluate(() => { window.boardSoundLog.length = 0; });
  const current = () => page.evaluate(() => document.body.dataset.page);
  // Opens a page through its group, as a child would.
  const open = async (name) => {
    if (await current() === name) return;
    const group = await page.locator(`[data-page-target="${name}"]`).evaluate((tab) => tab.closest(".page-tab-row").dataset.group);
    if (await page.locator(`[data-group-target="${group}"]`).getAttribute("aria-pressed") !== "true") await tapAt(`[data-group-target="${group}"]`);
    if (await current() !== name) await tapAt(`[data-page-target="${name}"]`);
    assert.equal(await current(), name, `${name} opens`);
  };
  const wake = async () => {
    await tap({ x: viewport.width / 2, y: viewport.height / 2 });
    await page.waitForFunction(() => document.getElementById("idle-dim").hidden);
  };
  await wake();
  await open("boards");
  await page.waitForFunction(() => boardGames.active && boardGames.debug().layout);
  return { context, page, errors, press, shift, lift, tap, tapAt, middleOf, cell, column, square, toggle, again, debug, until, sounds, clearSounds, open, logSounds, wake, card };
}

// A seeded random, for the checkers games played out below.
function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

// A game of Checkers the computer plays against itself until `winner` is
// one step from winning: its steps, and that last step.
function checkersEnding(winner) {
  for (let seed = 1; seed < 400; seed += 1) {
    const random = seeded(seed);
    let state = Checkers.fresh();
    const steps = [];
    while (!state.over && steps.length < 600) {
      const step = Checkers.cpu(state, random);
      steps.push(step);
      state = Checkers.play(state, step[0], step[1]);
    }
    if (state.over?.winner === winner) return { moves: steps.slice(0, -1), last: steps[steps.length - 1] };
  }
  throw new Error(`no game that ${winner} wins`);
}

// A game of Checkers played out until the side to play has a jump that
// goes on to another: its steps.
function checkersDoubleJump(side = null) {
  for (let seed = 1; seed < 400; seed += 1) {
    const random = seeded(seed);
    let state = Checkers.fresh();
    const steps = [];
    while (!state.over && steps.length < 300) {
      if (state.chain === null && (!side || state.turn === side) && Checkers.steps(state).some((step) => step.over !== null && Checkers.play(state, step.from, step.to).chain !== null)) return steps;
      const step = Checkers.cpu(state, random);
      steps.push(step);
      state = Checkers.play(state, step[0], step[1]);
    }
  }
  throw new Error("no double jump");
}

async function checkLayout(browser) {
  for (const viewport of VIEWPORTS) {
    const t = await openBoards(browser, viewport);
    const label = viewport.label;
    const { width: W, height: H } = viewport;
    const facts = await t.page.evaluate(() => {
      const r = (element) => {
        const box = element.getBoundingClientRect();
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height };
      };
      // Whether a finger at an element's middle touches it.
      const hits = (element) => {
        const box = element.getBoundingClientRect();
        const found = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return found === element || element.contains(found);
      };
      const games = Object.fromEntries([...document.querySelectorAll(".bg-card")].map((card) => [card.dataset.game, {
        card: r(card),
        board: r(card.querySelector(".bg-board")),
        buttons: [...card.querySelectorAll(".bg-strip button")].map((button) => ({ ...r(button), hit: hits(button) })),
        targets: [...card.querySelectorAll(".bg-cell, .bg-column, .bg-square")].map((button) => ({ ...r(button), hit: hits(button) })),
        shown: getComputedStyle(card).display !== "none" && getComputedStyle(card).visibility !== "hidden",
        radius: parseFloat(getComputedStyle(card.querySelector(".bg-board")).borderTopLeftRadius),
        feet: [...card.querySelectorAll(".bg-foot")].map(r),
      }]));
      return {
        games,
        scroll: document.scrollingElement.scrollHeight - innerHeight,
        sideways: document.documentElement.scrollWidth - innerWidth,
        header: document.querySelector(".topbar").getBoundingClientRect().bottom,
        layout: boardGames.debug().layout,
      };
    });
    assert.ok(facts.scroll <= 0 && facts.sideways <= 0, `${label}: nothing scrolls (${facts.scroll}, ${facts.sideways})`);
    const names = Object.keys(facts.games);
    assert.deepEqual(names.sort(), ["checkers", "four", "ttt"], `${label}: three boards`);
    names.forEach((game, index) => {
      const spot = facts.games[game];
      const where = `${label} ${game}`;
      assert.ok(spot.shown && spot.board.width > 20 && spot.board.height > 20, `${where}: showing`);
      // Every board on the screen, under the tabs and clear of the grip band.
      const inside = (box) => box.left >= BAND - 0.5 && box.right <= W - BAND + 0.5 && box.top >= facts.header - 0.5 && box.bottom <= H - BAND + 0.5;
      assert.ok(inside(spot.board), `${where}: the board is on the play area ${JSON.stringify(spot.board)}`);
      spot.buttons.forEach((button, at) => {
        assert.ok(inside(button), `${where}: button ${at} on the play area`);
        assert.ok(button.width >= 43.5 && button.height >= 43.5, `${where}: button ${at} big enough`);
        assert.ok(button.hit, `${where}: button ${at} is what a finger touches`);
        assert.ok(!overlap(button, spot.board), `${where}: button ${at} off the board`);
      });
      spot.targets.forEach((target, at) => assert.ok(target.hit, `${where}: square ${at} is what a finger touches`));
      // The outline round each board (4 px) is clear of the grip band, which
      // is painted over everything, and clears the other boards' cards.
      const ringed = { left: spot.board.left - 4, top: spot.board.top - 4, right: spot.board.right + 4, bottom: spot.board.bottom + 4 };
      assert.ok(inside(ringed), `${where}: the outline round the board is clear of the grip band ${JSON.stringify(ringed)}`);
      names.slice(index + 1).forEach((other) => {
        assert.ok(!overlap(spot.card, facts.games[other].card), `${label}: ${game} and ${other} do not overlap`);
        assert.ok(!overlap(ringed, facts.games[other].card), `${label}: ${game}'s outline clears ${other}`);
      });
    });
    // The shapes: Tic-Tac-Toe and Checkers square, Four in a Row's frame
    // 7.6 cells by 7, its holes the size of the checkers' squares.
    const { ttt, four, checkers } = facts.games;
    assert.ok(Math.abs(ttt.board.width - ttt.board.height) < 1, `${label}: tic-tac-toe square`);
    assert.ok(Math.abs(checkers.board.width - checkers.board.height) < 1, `${label}: checkers square`);
    assert.ok(Math.abs(four.board.width / four.board.height - 7.6 / 7) < 0.01, `${label}: four in a row's frame`);
    assert.ok(Math.abs(four.board.width / 7.6 - checkers.board.width / 8.4) < 0.5, `${label}: same-size cells`);
    assert.ok(ttt.board.width / 3 >= checkers.board.width / 8.4 - 0.5, `${label}: tic-tac-toe's squares no smaller`);
    // Four in a Row's feet stand on its mat: their drawing, stroke and all,
    // is inside the mat's rounded corners and up from its edge, so the
    // outline does not cut them.
    assert.equal(four.feet.length, 2, `${label}: four in a row has two feet`);
    const stroke = (0.06 / 2) * (four.board.width / 7.6);
    const onMat = (x, y) => {
      const { left, top, right, bottom } = four.board;
      const r = four.radius;
      if (x < left + 0.5 || x > right - 0.5 || y < top + 0.5 || y > bottom - 0.5) return false;
      const cx = Math.min(Math.max(x, left + r), right - r);
      const cy = Math.min(Math.max(y, top + r), bottom - r);
      return Math.hypot(x - cx, y - cy) <= r - 0.5;
    };
    four.feet.forEach((foot, at) => {
      const corners = [[foot.left - stroke, foot.top - stroke], [foot.right + stroke, foot.top - stroke], [foot.left - stroke, foot.bottom + stroke], [foot.right + stroke, foot.bottom + stroke]];
      assert.ok(corners.every(([x, y]) => onMat(x, y)), `${label}: four in a row's foot ${at} stands on its mat ${JSON.stringify(foot)} ${JSON.stringify(four.board)} r ${four.radius}`);
    });
    // As drawn: 2 px out from each side of every board is the outline's
    // colour (as 2 px over the middle of its top, which nothing covers),
    // not the grip band's or the table's.
    const sides = names.map((game) => {
      const { board, buttons } = facts.games[game];
      const along = [0.25, 0.5, 0.75];
      const points = [
        ...along.map((f) => ["top", board.left + f * board.width, board.top - 2]),
        ...along.map((f) => ["bottom", board.left + f * board.width, board.bottom + 2]),
        ...along.map((f) => ["left", board.left - 2, board.top + f * board.height]),
        ...along.map((f) => ["right", board.right + 2, board.top + f * board.height]),
      ].filter(([, x, y]) => !buttons.some((b) => x >= b.left - 1 && x <= b.right + 1 && y >= b.top - 1 && y <= b.bottom + 1));
      return { game, reference: [board.left + board.width / 2, board.top - 2], points };
    });
    const colours = await t.page.evaluate(async ({ shot, sides, band }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${shot}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      const ratio = image.width / innerWidth;
      const at = (x, y) => [...ctx.getImageData(Math.floor(x * ratio), Math.floor(y * ratio), 1, 1).data].slice(0, 3);
      return { band: at(innerWidth / 2, innerHeight - band / 2), sides: sides.map(({ game, reference, points }) => ({ game, reference: at(...reference), points: points.map(([side, x, y]) => [side, at(x, y)]) })) };
    }, { shot: (await t.page.screenshot()).toString("base64"), sides, band: BAND });
    const apartBy = (a, b) => a.reduce((sum, value, at) => sum + Math.abs(value - b[at]), 0);
    colours.sides.forEach(({ game, reference, points }) => {
      assert.ok(apartBy(reference, colours.band) > 60, `${label} ${game}: the outline stands out from the band (${reference} vs ${colours.band})`);
      for (const side of ["top", "bottom", "left", "right"]) {
        const seen = points.filter(([name]) => name === side);
        assert.ok(seen.length > 0 && seen.every(([, colour]) => apartBy(colour, reference) <= 40), `${label} ${game}: the outline shows along its ${side} ${JSON.stringify(seen)} (outline ${reference})`);
      }
    });
    console.log(`  ${label}: ${facts.layout.plan}, buttons ${facts.layout.strip}, cell ${facts.layout.cell}px, tic-tac-toe ${facts.layout.ttt}px`);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  // Turning the screen: the boards are placed again.
  const t = await openBoards(browser, PHONE);
  const upright = (await t.debug()).layout;
  await t.page.setViewportSize({ width: 800, height: 412 });
  await t.until("placed again sideways", (state) => state.layout.width > state.layout.height);
  const sideways = (await t.debug()).layout;
  assert.ok(sideways.width > upright.width && sideways.height < upright.height, "the boards are placed for the new size");
  const box = await t.page.locator(`${t.card("checkers")} .bg-board`).boundingBox();
  assert.ok(box.y + box.height <= 412 - BAND + 0.5, "and fit it");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("layout: on every screen the three boards show, apart, clear of the band, every square and button touchable");
}

async function checkPlay(browser) {
  const t = await openBoards(browser, KIOSK);
  await t.page.evaluate(() => boardGames.check("pace", 4));
  await t.page.waitForFunction(() => BoardGames.LINES.every((line) => boardClipBuffers.get(line.id)), null, { timeout: 8000 });
  // Tic-Tac-Toe, two players: X takes the top row.
  for (const index of [0, 3, 1, 4]) await t.cell(index);
  let state = await t.debug();
  assert.deepEqual(state.games.ttt.board, ["x", "x", null, "o", "o", null, null, null, null]);
  assert.equal(await t.page.locator(t.card("ttt")).getAttribute("data-turn"), "x", "the outline says X");
  // A taken square plays nothing.
  await t.clearSounds();
  await t.cell(0);
  state = await t.debug();
  assert.equal(state.games.ttt.moves.length, 4, "a taken square plays nothing");
  assert.deepEqual(await t.sounds(), ["nope"]);
  // At full pace, so the robot can be tapped before "Play again" comes up.
  await t.page.evaluate(() => boardGames.check("pace", 1));
  await t.cell(2);
  // The robot tapped before "Play again" comes up: it still comes up, and
  // X still won (the computer did not play this game).
  await t.toggle("ttt");
  state = await t.debug();
  assert.equal(state.games.ttt.again, false, "the robot was tapped before Play again came up");
  assert.match(await t.page.locator(`${t.card("ttt")} .bg-board`).getAttribute("aria-label"), /X wins!/, "the board still says X won");
  state = await t.until("x wins", (value) => value.games.ttt.over);
  assert.deepEqual(state.games.ttt.over, { winner: "x", line: [0, 1, 2] });
  assert.equal(await t.page.locator(t.card("ttt")).getAttribute("data-turn"), "over");
  assert.ok((await t.sounds()).includes("line x-wins"), "X wins is said");
  assert.ok(await t.page.locator(`${t.card("ttt")} .bg-ttt-line.on path`).count() > 0, "the line is drawn");
  await t.cell(5);
  assert.equal((await t.debug()).games.ttt.moves.length, 5, "a finished game takes no more marks");
  state = await t.until("play again", (value) => value.games.ttt.again, 3000);
  assert.equal(await t.page.locator(`${t.card("ttt")} .bg-again-text`).textContent(), "X wins!");
  await t.toggle("ttt");
  assert.equal((await t.debug()).games.ttt.cpu, false);
  await t.page.evaluate(() => boardGames.check("pace", 4));
  await t.again("ttt");
  state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, [], "play again starts afresh");
  assert.equal(state.games.ttt.again, false);
  assert.equal(await t.page.locator(`${t.card("ttt")} .bg-mark`).count(), 0, "the marks are gone");
  // Four in a Row: blue stacks four in column 0.
  for (const col of [0, 1, 0, 1, 0, 1]) await t.column(col);
  assert.equal(await t.page.locator(`${t.card("four")} .bg-disc`).count(), 6, "six discs in the frame");
  assert.equal(await t.page.locator(t.card("four")).getAttribute("data-turn"), "blue");
  await t.clearSounds();
  await t.column(0);
  state = await t.until("blue wins", (value) => value.games.four.over);
  assert.equal(state.games.four.over.winner, "blue");
  assert.deepEqual(state.games.four.over.line, [0, 7, 14, 21]);
  assert.equal(await t.page.locator(`${t.card("four")} .bg-disc.won`).count(), 4, "the four discs glow");
  const said = await t.sounds();
  assert.ok(said.includes("drop") && said.includes("win") && said.includes("line blue-wins"), `blue wins is said ${said}`);
  await t.until("play again", (value) => value.games.four.again);
  await t.again("four");
  // A full column plays nothing.
  for (let index = 0; index < 6; index += 1) await t.column(6);
  await t.clearSounds();
  await t.column(6);
  const shaking = await t.page.evaluate(() => [...document.querySelectorAll('.bg-card[data-game="four"] .bg-disc')].filter((disc) => Number(disc.dataset.hole) % 7 === 6 && disc.getAnimations().length).length);
  state = await t.debug();
  assert.equal(state.games.four.moves.length, 6, "a full column takes no disc");
  assert.deepEqual(await t.sounds(), ["nope"]);
  assert.equal(shaking, 6, "the full column's discs shake");
  // Checkers: blue picks up a piece, sees where it may go and goes.
  const opening = Checkers.steps(Checkers.fresh());
  const first = opening[0];
  await t.square(first.from);
  state = await t.debug();
  assert.equal(state.games.checkers.selected, first.from, "a tapped piece is picked up");
  assert.deepEqual(state.games.checkers.dots.sort((a, b) => a - b), opening.filter((step) => step.from === first.from).map((step) => step.to).sort((a, b) => a - b), "dots where it may go");
  await t.square(first.to);
  state = await t.debug();
  assert.deepEqual(state.games.checkers.moves, [[first.from, first.to]]);
  assert.equal(state.games.checkers.selected, null);
  assert.equal(await t.page.locator(t.card("checkers")).getAttribute("data-turn"), "orange", "orange's turn");
  // A piece that cannot move: nothing picked up.
  const stuck = [...Array(64).keys()].find((index) => state.games.checkers.board[index] === "o" && !Checkers.steps(Checkers.load({ version: 1, moves: state.games.checkers.moves })).some((step) => step.from === index));
  await t.clearSounds();
  await t.square(stuck);
  state = await t.debug();
  assert.equal(state.games.checkers.selected, null, "a piece that cannot move is not picked up");
  assert.deepEqual(await t.sounds(), ["nope"]);
  // A double jump: blue jumps twice in one turn, the piece staying up.
  const double = checkersDoubleJump();
  const game = Checkers.load({ version: Checkers.VERSION, moves: double });
  const jumps = Checkers.steps(game).filter((step) => step.over !== null);
  assert.ok(jumps.length, "the setup leaves a jump");
  await t.page.evaluate((moves) => boardGames.check("set", { game: "checkers", moves, cpu: false }), double);
  // Find a jump that goes on.
  const chainStart = jumps.find((step) => {
    const after = Checkers.play(game, step.from, step.to);
    return after.chain !== null;
  });
  assert.ok(chainStart, "a jump that goes on");
  await t.square(chainStart.from);
  await t.square(chainStart.to);
  state = await t.debug();
  assert.equal(state.games.checkers.chain, chainStart.to, "the piece must jump again");
  assert.equal(state.games.checkers.selected, chainStart.to, "and stays picked up");
  assert.equal(state.games.checkers.turn, game.turn, "the same side's turn");
  const next = Checkers.steps(Checkers.play(game, chainStart.from, chainStart.to))[0];
  await t.square(next.to);
  state = await t.debug();
  assert.equal(state.games.checkers.chain, null, "the double jump is done");
  assert.notEqual(state.games.checkers.turn, game.turn);
  // A win by tap: the last step of a game blue wins.
  const ending = checkersEnding("blue");
  await t.page.evaluate((moves) => boardGames.check("set", { game: "checkers", moves, cpu: false }), ending.moves);
  state = await t.debug();
  if (state.games.checkers.chain === null) await t.square(ending.last[0]);
  await t.clearSounds();
  await t.square(ending.last[1]);
  state = await t.until("blue wins at checkers", (value) => value.games.checkers.over);
  assert.equal(state.games.checkers.over.winner, "blue");
  assert.ok((await t.sounds()).includes("line blue-wins"));
  assert.ok(await t.page.locator(`${t.card("checkers")} .bg-piece.won`).count() > 0, "the winner's pieces glow");
  await t.until("play again", (value) => value.games.checkers.again);
  // The games kept to themselves throughout.
  state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, [], "tic-tac-toe untouched by the others");
  assert.equal(state.games.four.moves.length, 6, "four in a row untouched by the others");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("play: each game played by taps to a win and said; bad taps play nothing; a double jump; games kept apart");
}

async function checkCpu(browser) {
  const t = await openBoards(browser, KIOSK);
  // The switch is each game's own.
  await t.toggle("ttt");
  let state = await t.debug();
  assert.deepEqual([state.games.ttt.cpu, state.games.four.cpu, state.games.checkers.cpu], [true, false, false], "one switch, one game");
  assert.equal(await t.page.locator(`${t.card("ttt")} .bg-cpu`).getAttribute("aria-pressed"), "true");
  // Tic-Tac-Toe: X, then the computer's O after its pause.
  await t.page.evaluate(() => boardGames.check("rig", { game: "ttt", moves: [0, 1] }));
  await t.cell(4);
  state = await t.debug();
  assert.equal(state.games.ttt.thinking, true, "the computer thinks");
  assert.equal(state.games.ttt.moves.length, 1);
  // A tap on the computer's turn plays nothing.
  await t.cell(8);
  assert.equal((await t.debug()).games.ttt.moves.length, 1, "no tap on the computer's turn");
  state = await t.until("the computer plays O", (value) => value.games.ttt.moves.length === 2, 3000);
  assert.deepEqual(state.games.ttt.moves, [4, 0]);
  assert.equal(state.games.ttt.thinking, false);
  // The computer wins: "I win!". X on 4 and 8, O on 0 and 1; X plays 6
  // and the computer takes 2.
  await t.page.evaluate(() => boardGames.check("pace", 4));
  await t.page.evaluate(() => boardGames.check("set", { game: "ttt", moves: [4, 0, 8, 1], cpu: true }));
  await t.page.evaluate(() => boardGames.check("rig", { game: "ttt", moves: [2] }));
  await t.clearSounds();
  await t.cell(6);
  state = await t.until("the computer wins", (value) => value.games.ttt.over, 4000);
  assert.deepEqual(state.games.ttt.over, { winner: "o", line: [0, 1, 2] });
  const said = await t.sounds();
  assert.ok(said.includes("line i-win"), "I win is said");
  assert.ok(said.includes("lose") && !said.includes("win"), `the computer's win is soft, not the child's fanfare ${said}`);
  await t.until("play again", (value) => value.games.ttt.again);
  assert.equal(await t.page.locator(`${t.card("ttt")} .bg-again-text`).textContent(), "I win!");
  // A tap lifted just before the computer moved is not played on the board
  // it changed; a moment later taps play.
  await t.page.evaluate(() => boardGames.check("set", { game: "ttt", moves: [], cpu: true }));
  await t.cell(4);
  const early = await t.page.evaluate(() => new Promise((resolve) => {
    const look = () => {
      const game = boardGames.debug().games.ttt;
      if (game.moves.length < 2) return setTimeout(look, 2);
      resolve(boardGames.tap("ttt", game.board.findIndex((mark) => !mark)));
    };
    look();
  }));
  assert.equal(early, false, "a tap the moment the computer moves is let go");
  await wait(BoardGamesSettle + 50);
  await t.cell((await t.debug()).games.ttt.board.findIndex((mark) => !mark));
  assert.equal((await t.debug()).games.ttt.moves.length, 3, "a moment later the tap plays");
  // Four in a Row and Checkers: the computer plays orange.
  await t.toggle("four");
  await t.page.evaluate(() => boardGames.check("rig", { game: "four", moves: [3] }));
  await t.column(3);
  state = await t.until("the computer drops", (value) => value.games.four.moves.length === 2);
  assert.deepEqual(state.games.four.moves, [3, 3]);
  await t.toggle("checkers");
  const first = Checkers.steps(Checkers.fresh())[2];
  await t.square(first.from);
  await t.square(first.to);
  state = await t.until("the computer steps", (value) => value.games.checkers.moves.length >= 2);
  assert.equal(state.games.checkers.turn, "blue", "back to blue");
  // The computer's double jump: its piece is not picked up for the child,
  // and no dots invite a tap.
  await t.page.evaluate(() => boardGames.check("pace", 1));
  const orangeJump = checkersDoubleJump("orange");
  await t.page.evaluate((moves) => boardGames.check("set", { game: "checkers", moves, cpu: true }), orangeJump);
  state = await t.until("the computer's jump goes on", (value) => value.games.checkers.chain !== null, 4000);
  assert.equal(state.games.checkers.turn, "orange");
  assert.deepEqual(state.games.checkers.dots, [], "no dots for the computer's jump");
  assert.equal(state.games.checkers.selected, null);
  await t.until("the computer's jump ends", (value) => value.games.checkers.chain === null && value.games.checkers.turn === "blue", 4000);
  await t.page.evaluate(() => boardGames.check("pace", 4));
  // The child wins against the computer: "You win!".
  await t.page.evaluate(() => boardGames.check("set", { game: "ttt", moves: [0, 3, 1, 4], cpu: true }));
  await t.clearSounds();
  await t.cell(2);
  state = await t.until("you win", (value) => value.games.ttt.over);
  assert.equal(state.games.ttt.over.winner, "x");
  assert.ok((await t.sounds()).includes("line you-win"), "You win is said");
  // Off again: the second side is the child's to play.
  await t.toggle("four");
  await t.column(0);
  await wait(500);
  state = await t.debug();
  assert.equal(state.games.four.cpu, false);
  assert.equal(state.games.four.turn, "orange", "with the computer off, orange waits for a tap");
  await t.column(0);
  assert.equal((await t.debug()).games.four.moves.length, 4, "and the tap plays orange");
  // Switched on during its turn, the computer moves.
  await t.toggle("four");
  await t.until("on mid-game", (value) => value.games.four.moves.length === 5 || value.games.four.turn === "blue");
  await wait(BoardGamesSettle);
  await t.column(5);
  await t.until("the computer answers", (value) => value.games.four.turn === "blue" && value.games.four.moves.length === 6);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("cpu: each game's switch is its own; the computer plays the second side after a pause; taps on its turn do nothing");
}

async function checkReset(browser) {
  const t = await openBoards(browser, PHONE);
  for (const index of [4, 0]) await t.cell(index);
  for (const col of [3, 3]) await t.column(col);
  await t.toggle("ttt");
  await t.page.evaluate(() => boardGames.check("pace", 1000));
  const before = await t.debug();
  const reset = await t.middleOf(`${t.card("ttt")} .bg-reset`);
  // A quick tap does nothing.
  await t.tap(reset, 11, {}, 120);
  await wait(1200);
  let state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, before.games.ttt.moves, "a quick tap does not reset");
  // A hold slid off does nothing.
  await t.press(12, reset);
  await wait(400);
  await t.shift(12, { x: reset.x + 80, y: reset.y });
  await wait(900);
  await t.lift(12);
  state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, before.games.ttt.moves, "a hold slid off does not reset");
  // A palm held does nothing.
  await t.press(13, reset, { radiusX: 45, radiusY: 40 });
  await wait(1300);
  await t.lift(13);
  state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, before.games.ttt.moves, "a palm does not reset");
  // A palm that grows from a fingertip mid-hold lets go.
  await t.press(16, reset);
  await wait(300);
  await t.shift(16, { x: reset.x + 1, y: reset.y, radiusX: 45, radiusY: 40 });
  await wait(1000);
  await t.lift(16);
  state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, before.games.ttt.moves, "a palm grown mid-hold does not reset");
  // A fingertip that flattens as it is held still resets.
  await t.press(17, reset);
  await wait(300);
  await t.shift(17, { x: reset.x + 1, y: reset.y, radiusX: 30, radiusY: 28 });
  await wait(900);
  await t.lift(17);
  state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, [], "a fingertip flattening mid-hold still resets");
  for (const index of [4, 0]) await t.cell(index);
  // Held for a second: Tic-Tac-Toe starts again, the rest kept.
  await t.press(14, reset);
  await wait(500);
  const filling = await t.page.locator(`${t.card("ttt")} .bg-reset`).evaluate((button) => button.classList.contains("holding"));
  assert.ok(filling, "the ring fills while held");
  await wait(700);
  await t.lift(14);
  state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, [], "held for a second, it resets");
  assert.equal(state.games.ttt.cpu, true, "the switch is kept");
  assert.deepEqual(state.games.four.moves, [3, 3], "the other games are kept");
  assert.equal(await t.page.locator(`${t.card("ttt")} .bg-mark`).count(), 0);
  // Keys: Enter asks, Enter again does it.
  for (const index of [4]) await t.cell(index);
  await t.page.evaluate(() => boardGames.check("pace", 1));
  await t.page.locator(`${t.card("four")} .bg-reset`).focus();
  await t.page.keyboard.press("Enter");
  state = await t.debug();
  assert.deepEqual(state.games.four.moves, [3, 3], "one press only asks");
  assert.match(await t.page.locator(`${t.card("four")} .bg-reset`).getAttribute("aria-label"), /again/i);
  await t.page.keyboard.press("Enter");
  state = await t.debug();
  assert.deepEqual(state.games.four.moves, [], "the second press resets");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("reset: a second's hold resets one game, keeping its switch and the others; a tap, a slide off or a palm does nothing");
}

async function checkFingers(browser) {
  const t = await openBoards(browser, KIOSK);
  const middle = await t.middleOf(`${t.card("ttt")} .bg-cell[data-cell="4"]`);
  // A palm.
  await t.tap(middle, 3, { radiusX: 45, radiusY: 40 });
  // A slide.
  await t.press(4, middle);
  for (let step = 1; step <= 6; step += 1) {
    await t.shift(4, { x: middle.x + step * 6, y: middle.y });
    await wait(16);
  }
  await t.lift(4);
  await wait(150);
  // A long press.
  await t.tap(middle, 5, {}, 1200);
  let state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, [], "a palm, a slide and a long press play nothing");
  // A thumb on the grip band while the other hand taps.
  await t.press(6, { x: 20, y: 600 });
  await t.tap(middle, 8);
  state = await t.debug();
  assert.deepEqual(state.games.ttt.moves, [4], "a thumb on the band does not stop the tap");
  await t.lift(6);
  // Two boards tapped at once: the better tap wins, one move in all.
  const col = await t.middleOf(`${t.card("four")} .bg-column[data-col="3"]`);
  const corner = await t.middleOf(`${t.card("ttt")} .bg-cell[data-cell="0"]`);
  await t.press(9, corner);
  await t.press(10, col);
  await wait(40);
  await t.lift(9);
  await t.lift(10);
  await wait(200);
  state = await t.debug();
  assert.equal(state.games.ttt.moves.length + state.games.four.moves.length, 2, "two fingers at once make one move");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("fingers: palms, slides and long presses play nothing; a resting thumb does not block a tap");
}

async function checkLeave(browser) {
  const t = await openBoards(browser, KIOSK);
  await t.toggle("ttt");
  await t.cell(4);
  assert.equal((await t.debug()).games.ttt.thinking, true);
  await t.open("house");
  await wait(1500);
  let state = await t.debug();
  assert.equal(state.active, false);
  assert.equal(state.games.ttt.thinking, false, "the computer stops thinking away from the tab");
  assert.equal(state.games.ttt.moves.length, 1, "and does not move");
  await t.open("boards");
  state = await t.until("the computer moves on return", (value) => value.games.ttt.moves.length === 2, 3000);
  // A tap right after the computer's move is let go, so wait a moment.
  await wait(BoardGamesSettle);
  // Dimmed mid-thought: the same.
  await t.cell(state.games.ttt.board.findIndex((mark) => !mark));
  await t.page.evaluate(() => showIdleDim());
  await wait(1200);
  state = await t.debug();
  assert.equal(state.games.ttt.moves.length, 3, "no move behind the dim");
  await t.wake();
  await t.until("the computer moves after the dim", (value) => value.games.ttt.moves.length === 4, 3000);
  // A held reset let go by leaving does nothing.
  const reset = await t.middleOf(`${t.card("ttt")} .bg-reset`);
  await t.press(15, reset);
  await wait(300);
  await t.page.evaluate(() => showIdleDim());
  await wait(1000);
  await t.lift(15);
  await t.wake();
  state = await t.debug();
  assert.equal(state.games.ttt.moves.length, 4, "a reset held into a dim does nothing");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("leave: the computer stops away from the tab and behind the dim, and moves on return");
}

async function checkSave(browser) {
  const t = await openBoards(browser, PHONE);
  for (const index of [4, 0, 8]) await t.cell(index);
  for (const col of [3, 2]) await t.column(col);
  const first = Checkers.steps(Checkers.fresh())[1];
  await t.square(first.from);
  await t.square(first.to);
  await t.toggle("four");
  await wait(1500);
  const before = await t.debug();
  await t.page.reload();
  await t.page.waitForFunction(() => typeof boardGames === "object" && boardGames);
  let state = await t.debug();
  for (const game of ["ttt", "four", "checkers"]) {
    assert.deepEqual(state.games[game].moves, before.games[game].moves, `${game} survives a reload`);
    assert.equal(state.games[game].cpu, before.games[game].cpu, `${game}'s switch survives a reload`);
  }
  assert.equal(await t.page.locator(`${t.card("ttt")} .bg-mark`).count(), 3, "the marks are drawn");
  assert.equal(await t.page.locator(`${t.card("checkers")} .bg-piece`).count(), 24);
  await t.context.close();
  // One broken game starts afresh alone; a save that is not one starts all
  // afresh.
  const broken = JSON.stringify({ version: 1, games: { ttt: { version: 1, moves: [4, 4], cpu: true }, four: { version: 1, moves: [3, 3, 3], cpu: true }, checkers: { version: 1, moves: [[0, 0]] } } });
  let b = await openBoards(browser, PHONE, { setup: (context) => context.addInitScript((text) => localStorage.setItem("animal-sounds-boards-v1", text), broken) });
  state = await b.debug();
  assert.deepEqual(state.games.ttt.moves, [], "a broken game starts afresh");
  assert.equal(state.games.ttt.cpu, true, "keeping its switch");
  assert.deepEqual(state.games.four.moves, [3, 3, 3], "the good game is kept");
  assert.deepEqual(state.games.checkers.moves, []);
  assert.deepEqual(b.errors, []);
  await b.context.close();
  b = await openBoards(browser, PHONE, { setup: (context) => context.addInitScript((key) => localStorage.setItem(key, '{"version":1,"games":{"ttt":'), STORE) });
  state = await b.debug();
  assert.ok(["ttt", "four", "checkers"].every((game) => state.games[game].moves.length === 0 && !state.games[game].cpu), "not a save: all afresh");
  await b.cell(4);
  assert.deepEqual((await b.debug()).games.ttt.moves, [4], "and playable");
  assert.deepEqual(b.errors, []);
  await b.context.close();
  console.log("save: every game and its switch survive a reload; a broken game starts afresh alone");
}

async function checkMotion(browser) {
  const t = await openBoards(browser, KIOSK, { reduced: true });
  const moving = () => t.page.evaluate(() => document.getAnimations().map((animation) => animation.effect?.target?.className?.baseVal ?? animation.effect?.target?.className ?? "?"));
  await t.cell(4);
  assert.deepEqual(await moving(), [], "a mark does not pop");
  await t.column(3);
  assert.deepEqual(await moving(), [], "a disc does not fall");
  const first = Checkers.steps(Checkers.fresh())[0];
  await t.square(first.from);
  await t.square(first.to);
  assert.deepEqual(await moving(), [], "a checker does not slide");
  // Switched on on O's turn, the computer plays O.
  await t.toggle("ttt");
  await t.until("the computer plays O", (value) => value.games.ttt.moves.length === 2);
  await wait(BoardGamesSettle);
  const free = (await t.debug()).games.ttt.board.findIndex((mark) => !mark);
  await t.cell(free);
  assert.equal((await t.debug()).games.ttt.thinking, true);
  const thinking = await t.page.locator(`${t.card("ttt")} .bg-cpu-face`).evaluate((face) => getComputedStyle(face).animationName);
  assert.equal(thinking, "none", "the computer's face keeps still");
  await t.until("the computer still plays", (value) => value.games.ttt.moves.length === 4);
  const state = await t.debug();
  assert.equal(state.games.four.moves.length, 1);
  assert.equal(state.games.checkers.moves.length, 1);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("motion: with reduced motion nothing animates and the games still play");
}

async function checkPaint(browser) {
  const t = await openBoards(browser, KIOSK);
  // Every animation of a move, as it starts: only transform and opacity.
  await t.page.evaluate(() => {
    window.boardAnimated = new Set();
    const element = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      (Array.isArray(keyframes) ? keyframes : [keyframes]).forEach((frame) => Object.keys(frame).forEach((key) => window.boardAnimated.add(key)));
      return element.call(this, keyframes, options);
    };
  });
  await t.toggle("checkers");
  await t.cell(4);
  await t.column(3);
  await t.column(3);
  const first = Checkers.steps(Checkers.fresh())[3];
  await t.square(first.from);
  await t.square(first.to);
  await t.until("the computer steps", (value) => value.games.checkers.moves.length === 2);
  // A filled square shakes.
  await t.cell(4);
  await wait(800);
  const keys = await t.page.evaluate(() => [...window.boardAnimated]);
  assert.ok(keys.length && keys.every((key) => ["transform", "opacity", "offset", "easing"].includes(key)), `only transform and opacity animate ${keys}`);
  // Between moves nothing runs.
  const running = await t.page.evaluate(() => document.getAnimations().length);
  assert.equal(running, 0, "no animation between moves");
  assert.ok(Object.values((await t.debug()).games).every((game) => !game.thinking), "no computer turn waiting");
  // And no frame is asked for: nothing on the page calls for one.
  const asked = await t.page.evaluate(() => new Promise((resolve) => {
    let count = 0;
    const ask = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) => {
      count += 1;
      return ask.call(window, callback);
    };
    setTimeout(() => {
      window.requestAnimationFrame = ask;
      resolve(count);
    }, 1500);
  }));
  assert.ok(asked <= 1, `no frames asked for between moves (${asked})`);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("paint: moves animate only transform and opacity; nothing runs between moves");
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  try {
    if (runs("layout")) await checkLayout(browser);
    if (runs("play")) await checkPlay(browser);
    if (runs("cpu")) await checkCpu(browser);
    if (runs("reset")) await checkReset(browser);
    if (runs("fingers")) await checkFingers(browser);
    if (runs("leave")) await checkLeave(browser);
    if (runs("save")) await checkSave(browser);
    if (runs("motion")) await checkMotion(browser);
    if (runs("paint")) await checkPaint(browser);
    console.log("boards: all checks passed");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
