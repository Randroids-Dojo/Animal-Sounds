"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const RpsGame = require("../rps-game.js");
const RpsArt = require("../rps-art.js");
const RpsBoard = require("../rps-board.js");

const { SHAPES, TO_WIN } = RpsGame;

test("each shape beats one other, loses to one and ties with itself", () => {
  const expected = {
    rock: { rock: "same", paper: "me", scissors: "you" },
    paper: { rock: "you", paper: "same", scissors: "me" },
    scissors: { rock: "me", paper: "you", scissors: "same" },
  };
  for (const you of SHAPES) {
    for (const me of SHAPES) assert.equal(RpsGame.outcome(you, me), expected[you][me], `${you} against ${me}`);
  }
  assert.throws(() => RpsGame.outcome("lizard", "rock"));
});

test("my hand's shape is one of the three, evenly, whatever the random number", () => {
  assert.equal(RpsGame.pick(() => 0), "rock");
  assert.equal(RpsGame.pick(() => 0.34), "paper");
  assert.equal(RpsGame.pick(() => 0.999999), "scissors");
  // Out of range or broken numbers still give a shape.
  for (const value of [1, -0.5, 7, Number.NaN, Infinity]) assert.ok(SHAPES.includes(RpsGame.pick(() => value)), String(value));
  const counts = { rock: 0, paper: 0, scissors: 0 };
  for (let index = 0; index < 3000; index += 1) counts[RpsGame.pick(() => index / 3000)] += 1;
  assert.deepEqual(counts, { rock: 1000, paper: 1000, scissors: 1000 });
});

test("a match is two out of three: the first to win two rounds wins it", () => {
  let state = RpsGame.fresh();
  let step = RpsGame.play(state, "rock", "scissors");
  assert.equal(step.round, "you");
  assert.equal(step.winner, null);
  assert.deepEqual(step.score, { you: 1, me: 0 });
  state = step.state;
  step = RpsGame.play(state, "rock", "paper");
  assert.equal(step.round, "me");
  assert.deepEqual(step.score, { you: 1, me: 1 });
  assert.equal(step.winner, null);
  state = step.state;
  step = RpsGame.play(state, "paper", "rock");
  assert.equal(step.winner, "you");
  assert.deepEqual(step.score, { you: 2, me: 1 });
  assert.deepEqual(step.state.totals, { you: 1, me: 0 });
  // The next match starts with no stars and keeps the games won.
  const next = RpsGame.newMatch(step.state);
  assert.deepEqual(next.match, { you: 0, me: 0 });
  assert.deepEqual(next.totals, { you: 1, me: 0 });
  assert.equal(TO_WIN, 2);
});

test("a round with the same shape on both hands does not count", () => {
  let state = RpsGame.fresh();
  for (const shape of SHAPES) {
    const step = RpsGame.play(state, shape, shape);
    assert.equal(step.round, "same");
    assert.equal(step.winner, null);
    assert.deepEqual(step.state.match, { you: 0, me: 0 });
    state = step.state;
  }
  // Ties in between do not stop a match being won in two.
  state = RpsGame.play(state, "scissors", "paper").state;
  state = RpsGame.play(state, "rock", "rock").state;
  const step = RpsGame.play(state, "scissors", "paper");
  assert.equal(step.winner, "you");
});

test("my two wins take the match and count for me", () => {
  let state = RpsGame.fresh();
  state = RpsGame.play(state, "rock", "paper").state;
  const step = RpsGame.play(state, "scissors", "rock");
  assert.equal(step.winner, "me");
  assert.deepEqual(step.state.totals, { you: 0, me: 1 });
});

test("playing leaves the state it was given alone", () => {
  const state = RpsGame.fresh();
  const copy = JSON.parse(JSON.stringify(state));
  RpsGame.play(state, "rock", "scissors");
  RpsGame.play(RpsGame.play(state, "rock", "scissors").state, "rock", "scissors");
  assert.deepEqual(state, copy);
});

test("games won add up over many matches", () => {
  let state = RpsGame.fresh();
  for (let match = 0; match < 5; match += 1) {
    for (let round = 0; round < 2; round += 1) {
      const step = RpsGame.play(state, "paper", "rock");
      state = step.winner ? RpsGame.newMatch(step.state) : step.state;
    }
  }
  assert.deepEqual(state.totals, { you: 5, me: 0 });
});

test("a save is trusted only as far as it checks out", () => {
  const saved = RpsGame.serialize({ match: { you: 1, me: 1 }, totals: { you: 3, me: 2 } });
  assert.deepEqual(saved, { version: 1, totals: { you: 3, me: 2 } });
  // A half-played match is not kept.
  assert.deepEqual(RpsGame.load(saved), { version: 1, match: { you: 0, me: 0 }, totals: { you: 3, me: 2 } });
  assert.deepEqual(RpsGame.load(JSON.parse(JSON.stringify(saved))).totals, { you: 3, me: 2 });
  for (const bad of [null, undefined, 4, "x", [], { version: 2, totals: { you: 3, me: 3 } }, { totals: { you: 3 } }]) {
    assert.deepEqual(RpsGame.load(bad).totals, { you: 0, me: 0 }, JSON.stringify(bad));
  }
  const odd = RpsGame.load({ version: 1, totals: { you: -1, me: 2.5 } });
  assert.deepEqual(odd.totals, { you: 0, me: 0 });
  assert.deepEqual(RpsGame.load({ version: 1, totals: { you: "4", me: 1e9 } }).totals, { you: 0, me: 0 });
  assert.deepEqual(RpsGame.load({ version: 1, totals: null }).totals, { you: 0, me: 0 });
  assert.deepEqual(RpsGame.load(JSON.parse('{"version":1,"totals":{"__proto__":{"you":5},"me":1}}')).totals, { you: 0, me: 1 });
});

test("every line has its recording, and the count is four of them", () => {
  const ids = RpsGame.LINES.map((line) => line.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(RpsGame.COUNT, ["rock", "paper", "scissors", "shoot"]);
  RpsGame.COUNT.forEach((id) => assert.ok(ids.includes(id), id));
  for (const line of RpsGame.LINES) {
    const file = path.join(__dirname, "..", line.audio);
    assert.ok(fs.existsSync(file) && fs.statSync(file).size > 2000, `${line.audio} is recorded`);
  }
});

test("how a round was won is said for each winning shape, naming both shapes", () => {
  assert.deepEqual(Object.keys(RpsGame.HOW).sort(), [...SHAPES].sort());
  for (const [shape, id] of Object.entries(RpsGame.HOW)) {
    const line = RpsGame.LINES.find((each) => each.id === id);
    assert.ok(line, `${id} is a line`);
    const text = line.text.toLowerCase();
    assert.ok(text.startsWith(shape) && text.includes(RpsGame.BEATS[shape]), `"${line.text}" says ${shape} beats ${RpsGame.BEATS[shape]}`);
    assert.ok(!/win/.test(text), `"${line.text}" leaves who won to the next line`);
  }
});

// The shapes, and the looks a hand shows for a moment as it wins or loses.
const LOOKS = [...SHAPES, "scissors-shut", "scissors-bent", "paper-wrap"];

test("every hand shape and look is drawn for both sides, and each button has a picture", () => {
  assert.deepEqual(RpsArt.LOOKS, LOOKS);
  for (const side of ["you", "me"]) {
    const arm = RpsArt.arm(side);
    for (const look of LOOKS) assert.match(arm, new RegExp(`data-shape="${look}"`));
    assert.ok(!/NaN|undefined/.test(arm), `${side}'s arm has no broken numbers`);
  }
  for (const shape of SHAPES) assert.ok(!/NaN|undefined/.test(RpsArt.icon(shape)), shape);
  assert.deepEqual(RpsArt.SHAPES, SHAPES);
});

test("the fists shake once to each word: up between beats and down on each beat", () => {
  const beat = RpsBoard.BEAT_MS;
  assert.equal(RpsBoard.lift(0, beat), 0);
  for (let word = 1; word <= 4; word += 1) {
    assert.equal(RpsBoard.lift(word * beat, beat), 0, `down on beat ${word}`);
    assert.ok(RpsBoard.lift(word * beat - beat * 0.45, beat) > 0.99, `up before beat ${word}`);
  }
  // Still once the hands have opened.
  assert.equal(RpsBoard.lift(beat * 4 + 100, beat), 0);
  // Every count word, each started a little before its beat, is done before
  // the next one starts.
  assert.ok(RpsBoard.VOICE_LEAD_MS < beat / 2);
});

test("each shape's bounds hold all it draws, and the constants match them", () => {
  const OUTLINE = 4.5;
  for (const shape of LOOKS) {
    const [left, top, right, bottom] = RpsArt.bounds(shape);
    const arm = RpsArt.arm("you");
    const group = arm.split(`data-shape="${shape}"`)[1].split("</g>")[0];
    // Every round-capped line and polyline point, with its half width.
    for (const match of group.matchAll(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"[^>]*stroke-width="([\d.]+)"/g)) {
      const [x1, y1, x2, y2, width] = match.slice(1).map(Number);
      for (const [x, y] of [[x1, y1], [x2, y2]]) {
        assert.ok(x - width / 2 >= left - 0.01 && x + width / 2 <= right + 0.01 && y - width / 2 >= top - 0.01 && y + width / 2 <= bottom + 0.01, `${shape}: a line at ${x},${y} is inside its bounds`);
      }
    }
    for (const match of group.matchAll(/<polyline points="([^"]+)"[^>]*stroke-width="([\d.]+)"/g)) {
      const width = Number(match[2]);
      for (const point of match[1].split(" ")) {
        const [x, y] = point.split(",").map(Number);
        assert.ok(x - width / 2 >= left - 0.01 && x + width / 2 <= right + 0.01 && y - width / 2 >= top - 0.01, `${shape}: a thumb or bent finger at ${x},${y} is inside its bounds`);
      }
    }
    assert.ok(top >= RpsArt.REACH - 1, `${shape} reaches no further than REACH (${top})`);
    assert.ok(bottom > RpsArt.CUFF + OUTLINE, `${shape}'s wrist goes under the cuff`);
  }
  assert.equal(Math.min(...SHAPES.map((shape) => RpsArt.bounds(shape)[1])), RpsArt.REACH + 0.5);
});

test("each shape's pieces hold every line it draws, and the bounds hold the pieces", () => {
  // How far a point is from a line.
  const away = ([x, y], [x1, y1, x2, y2]) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const along = dx || dy ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))) : 0;
    return Math.hypot(x - (x1 + along * dx), y - (y1 + along * dy));
  };
  for (const shape of LOOKS) {
    const { box, capsules } = RpsArt.pieces(shape);
    const [left, top, right, bottom] = RpsArt.bounds(shape);
    assert.ok(box[0] >= left && box[1] >= top && box[2] <= right && box[3] <= bottom, `${shape}: the back of the hand is inside the bounds`);
    const held = (point, reach) => (point[0] - reach >= box[0] - 0.01 && point[0] + reach <= box[2] + 0.01 && point[1] - reach >= box[1] - 0.01 && point[1] + reach <= box[3] + 0.01)
      || capsules.some((capsule) => away(point, capsule.line) + reach <= capsule.reach + 0.01);
    const group = RpsArt.arm("you").split(`data-shape="${shape}"`)[1].split("</g>")[0];
    let lines = 0;
    for (const match of group.matchAll(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"[^>]*stroke-width="([\d.]+)"/g)) {
      const [x1, y1, x2, y2, width] = match.slice(1).map(Number);
      assert.ok(held([x1, y1], width / 2) && held([x2, y2], width / 2), `${shape}: the line from ${x1},${y1} to ${x2},${y2} is inside a piece`);
      lines += 1;
    }
    // A bent finger and an open thumb are polylines: every point, and the
    // middle of every bend, inside a piece.
    for (const match of group.matchAll(/<polyline points="([^"]+)"[^>]*stroke-width="([\d.]+)"/g)) {
      const width = Number(match[2]);
      const points = match[1].split(" ").map((point) => point.split(",").map(Number));
      points.forEach((point, index) => {
        assert.ok(held(point, width / 2), `${shape}: a polyline point at ${point} is inside a piece`);
        if (index) assert.ok(held([(point[0] + points[index - 1][0]) / 2, (point[1] + points[index - 1][1]) / 2], width / 2), `${shape}: a polyline's middle near ${point} is inside a piece`);
      });
    }
    assert.ok(lines >= 4, `${shape}: its lines were found (${lines})`);
  }
});

test("the winner's action: out and back within its time, snips, a bonk that bends the scissors flat, a wrap", () => {
  const { ACT_MS, SNIPS, SNIP_SHUT_MS, BONK_AT, LET_GO, LIFT, HAND, actionPose } = RpsBoard;
  const gap = 60;
  const front = (look) => RpsArt.bounds(look)[1] - RpsArt.REACH;
  for (const kind of SHAPES) {
    const at = (since) => actionPose(kind, since, gap);
    // Starts and ends at rest, and goes over to the other hand between.
    assert.equal(at(0).winner.ahead, 0, `${kind}: starts at rest`);
    assert.equal(at(RpsBoard.BACK_BY).winner.ahead, 0, `${kind}: back at rest a moment before the end`);
    assert.ok(RpsBoard.BACK_BY <= ACT_MS - 100, `${kind}: and still for a moment before the result`);
    assert.equal(at(ACT_MS).winner.ahead, 0, `${kind}: back at rest at the end`);
    assert.equal(at(ACT_MS + 500).winner.ahead, 0, `${kind}: and stays there`);
    const most = Math.max(...Array.from({ length: ACT_MS / 10 }, (_, index) => at(index * 10).winner.ahead));
    assert.ok(most > gap, `${kind}: the winner crosses the gap (${most.toFixed(1)})`);
    // Never much past the other hand's cuff, a hand length past its
    // fingertips.
    assert.ok(most < gap + HAND + 30, `${kind}: but not much past the other hand's cuff (${most.toFixed(1)})`);
    assert.ok(LET_GO < ACT_MS && LIFT > 0, kind);
    for (let since = 0; since <= ACT_MS + 200; since += 10) {
      const pose = at(since);
      assert.ok(Number.isFinite(pose.winner.ahead) && Number.isFinite(pose.loser.ahead) && Number.isFinite(pose.winner.sideways) && Number.isFinite(pose.loser.sideways), `${kind} at ${since}: numbers`);
      for (const look of [pose.winner.look, pose.loser.look]) assert.ok(look === null || LOOKS.includes(look), `${kind} at ${since}: ${look} is a look`);
    }
  }
  // Scissors: shut during each snip, open between, tips past the paper's.
  for (let since = 0; since <= ACT_MS; since += 10) {
    const snipping = SNIPS.some((snip) => since >= snip && since < snip + SNIP_SHUT_MS);
    assert.equal(actionPose("scissors", since, gap).winner.look, snipping ? "scissors-shut" : null, `scissors at ${since}`);
  }
  assert.equal(SNIPS.length, 3, "three snips");
  const held = actionPose("scissors", 500, gap).winner.ahead;
  assert.ok(held - gap > front("scissors") + front("paper") + 20, `the scissors' tips go well past the paper's fingertips (${held - gap})`);
  // Rock: back first, lands on the scissors' fingertips just as they bend.
  assert.ok(actionPose("rock", 200, gap).winner.ahead < 0, "the rock winds up");
  assert.ok(actionPose("rock", BONK_AT - 20, gap).winner.ahead < gap + front("rock") + front("scissors"), "not on the scissors before the bonk");
  assert.equal(actionPose("rock", BONK_AT - 1, gap).loser.look, null, "the scissors are open until the bonk");
  const landed = actionPose("rock", BONK_AT, gap);
  assert.ok(Math.abs(landed.winner.ahead - (gap + front("rock") + front("scissors"))) <= 3, `the rock lands on the fingertips (${landed.winner.ahead - gap})`);
  assert.equal(landed.loser.look, "scissors-bent", "the scissors bend flat on the bonk");
  const pressed = actionPose("rock", 800, gap).winner.ahead;
  assert.ok(Math.abs(pressed - (gap + front("rock") + front("scissors-bent"))) <= 3, `then presses on the bent fingers (${pressed - gap})`);
  assert.equal(actionPose("rock", ACT_MS + 2000, gap).loser.look, "scissors-bent", "the scissors stay bent");
  // Paper: over the rock, its fingers closed round it, then lets go.
  assert.equal(actionPose("paper", 700, gap).winner.look, "paper-wrap");
  assert.equal(actionPose("paper", LET_GO + 10, gap).winner.look, null, "the paper lets go");
  assert.ok(actionPose("paper", 700, gap).winner.ahead > gap + front("rock") + front("paper-wrap"), "the paper's fingers reach past the rock's knuckles");
  assert.ok(actionPose("paper", 700, gap).loser.sideways !== 0 || actionPose("paper", 750, gap).loser.sideways !== 0, "the rock wriggles under it");
});
