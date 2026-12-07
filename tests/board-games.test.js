"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const TicTacToe = require("../tictactoe-game.js");
const FourInARow = require("../four-game.js");
const Checkers = require("../checkers-game.js");
const BoardLayout = require("../board-layout.js");
const BoardGames = require("../board-games.js");

// A random number source that gives these values in turn, then repeats.
const values = (...list) => {
  let index = 0;
  return () => list[index++ % list.length];
};
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const playAll = (rules, moves) => moves.reduce((state, move) => {
  const next = Array.isArray(move) ? rules.play(state, move[0], move[1]) : rules.play(state, move);
  assert.ok(next, `${JSON.stringify(move)} is a move`);
  return next;
}, rules.fresh());

// ---------- Tic-Tac-Toe ----------

test("tic-tac-toe: X goes first, turns take turns, and a filled square cannot be played", () => {
  let state = TicTacToe.fresh();
  assert.equal(state.turn, "x");
  state = TicTacToe.play(state, 4);
  assert.equal(state.board[4], "x");
  assert.equal(state.turn, "o");
  assert.equal(TicTacToe.play(state, 4), null);
  for (const bad of [-1, 9, 1.5, "3", null]) assert.equal(TicTacToe.play(state, bad), null, String(bad));
  assert.deepEqual(TicTacToe.moves(state), [0, 1, 2, 3, 5, 6, 7, 8]);
});

test("tic-tac-toe: every line of three wins, and a full board with none is a tie", () => {
  for (const line of TicTacToe.LINES) {
    const others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((cell) => !line.includes(cell));
    // X plays the line, O plays squares that make no line of its own.
    const moves = [];
    const spare = others.slice();
    for (const cell of line) {
      moves.push(cell);
      if (moves.length < 5) moves.push(spare.shift());
    }
    let state = TicTacToe.fresh();
    for (const move of moves.slice(0, 5)) state = TicTacToe.play(state, move);
    assert.deepEqual(state.over, { winner: "x", line }, `line ${line}`);
    assert.deepEqual(TicTacToe.moves(state), []);
    assert.equal(TicTacToe.play(state, spare[0]), null, "no moves after a win");
  }
  const tie = playAll(TicTacToe, [0, 1, 2, 4, 3, 5, 7, 6, 8]);
  assert.deepEqual(tie.over, { winner: null, line: null });
});

test("tic-tac-toe: playing leaves the game it was given alone", () => {
  const state = TicTacToe.fresh();
  const copy = JSON.parse(JSON.stringify(state));
  TicTacToe.play(state, 0);
  assert.deepEqual(state, copy);
});

test("tic-tac-toe: the computer is kind: it mostly wins and blocks, but not always", () => {
  // O to play with a win at 2 (O on 0 and 1) and X threatening only 5.
  const state = playAll(TicTacToe, [4, 0, 3, 1, 8]);
  assert.equal(state.turn, "o");
  assert.equal(TicTacToe.cpu(state, values(0.1, 0)), 2, "takes the win");
  // Missing the win, it blocks X's line 3-4-5.
  assert.equal(TicTacToe.cpu(state, values(0.95, 0.1, 0)), 5, "blocks");
  // Missing both, it plays anywhere free.
  const anywhere = TicTacToe.cpu(state, values(0.95, 0.95, 0.99));
  assert.ok(TicTacToe.moves(state).includes(anywhere));
  // Over many games against a random player, it wins some and loses some.
  const tally = { x: 0, o: 0, tie: 0 };
  const random = seeded(11);
  for (let game = 0; game < 400; game += 1) {
    let s = TicTacToe.fresh();
    while (!s.over) {
      const move = s.turn === "o" ? TicTacToe.cpu(s, random) : TicTacToe.moves(s)[Math.floor(random() * TicTacToe.moves(s).length)];
      assert.ok(TicTacToe.moves(s).includes(move));
      s = TicTacToe.play(s, move);
    }
    tally[s.over.winner || "tie"] += 1;
  }
  assert.ok(tally.x > 20 && tally.o > 100, `the child can win, and so can the computer ${JSON.stringify(tally)}`);
});

test("tic-tac-toe: a save is its moves, and only a game the rules allow comes back", () => {
  const state = playAll(TicTacToe, [4, 0, 8]);
  const saved = JSON.parse(JSON.stringify(TicTacToe.serialize(state)));
  assert.deepEqual(saved, { version: 1, moves: [4, 0, 8] });
  assert.deepEqual(TicTacToe.load(saved), state);
  for (const bad of [null, 3, "x", [], { version: 2, moves: [4] }, { version: 1, moves: [4, 4] }, { version: 1, moves: [4, "0"] }, { version: 1, moves: [9] }, { version: 1, moves: Array(10).fill(0) }, { version: 1, moves: [0, 3, 1, 4, 2, 5] }]) {
    assert.deepEqual(TicTacToe.load(bad), TicTacToe.fresh(), JSON.stringify(bad));
  }
});

// ---------- Four in a Row ----------

test("four in a row: discs fall to the lowest empty hole and a full column takes no more", () => {
  let state = FourInARow.fresh();
  assert.equal(state.turn, "blue");
  state = FourInARow.play(state, 3);
  assert.deepEqual(state.last, { row: 0, col: 3, side: "blue" });
  state = FourInARow.play(state, 3);
  assert.deepEqual(state.last, { row: 1, col: 3, side: "orange" });
  for (let disc = 0; disc < 4; disc += 1) state = FourInARow.play(state, 3);
  assert.equal(FourInARow.landing(state.board, 3), -1);
  assert.equal(FourInARow.play(state, 3), null);
  assert.ok(!FourInARow.moves(state).includes(3));
  for (const bad of [-1, 7, 2.5, "1"]) assert.equal(FourInARow.play(state, bad), null);
});

test("four in a row: four across, up, and both slants win, with the line", () => {
  const hole = FourInARow.hole;
  // Across, on the bottom row.
  let state = playAll(FourInARow, [0, 0, 1, 1, 2, 2, 3]);
  assert.deepEqual(state.over, { winner: "blue", line: [hole(0, 0), hole(0, 1), hole(0, 2), hole(0, 3)] });
  // Up.
  state = playAll(FourInARow, [5, 6, 5, 6, 5, 6, 5]);
  assert.deepEqual(state.over.line, [hole(0, 5), hole(1, 5), hole(2, 5), hole(3, 5)]);
  // Slanting up to the right: blue on (0,0) (1,1) (2,2) (3,3).
  state = playAll(FourInARow, [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]);
  assert.equal(state.over.winner, "blue");
  assert.deepEqual(state.over.line, [hole(0, 0), hole(1, 1), hole(2, 2), hole(3, 3)]);
  // Slanting up to the left: orange on (0,6) (1,5) (2,4) (3,3).
  state = playAll(FourInARow, [0, 6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3]);
  assert.equal(state.over.winner, "orange");
  assert.deepEqual(state.over.line, [hole(0, 6), hole(1, 5), hole(2, 4), hole(3, 3)].sort((a, b) => a - b));
  // A disc filling the gap between three makes a line of all of them.
  state = playAll(FourInARow, [0, 0, 1, 1, 3, 3, 4, 4, 2]);
  assert.equal(state.over.line.length, 5);
});

test("four in a row: a full frame with no line is a tie", () => {
  const moves = [6, 0, 1, 3, 3, 2, 1, 6, 0, 2, 2, 4, 6, 3, 1, 2, 2, 2, 4, 1, 4, 4, 1, 6, 3, 6, 5, 4, 4, 3, 6, 5, 3, 1, 0, 0, 0, 0, 5, 5, 5, 5];
  const state = playAll(FourInARow, moves);
  assert.deepEqual(state.over, { winner: null, line: null });
  assert.deepEqual(FourInARow.moves(state), []);
});

test("four in a row: the computer is kind: it mostly wins, blocks and stays safe, and likes the middle", () => {
  // Orange to play; orange has three up in column 6, blue three across.
  const state = playAll(FourInARow, [0, 6, 1, 6, 2, 6]);
  assert.equal(state.turn, "blue");
  const orangeTurn = FourInARow.play(state, 5);
  assert.equal(FourInARow.cpu(orangeTurn, values(0.1, 0)), 6, "takes the win");
  assert.equal(FourInARow.cpu(orangeTurn, values(0.99, 0.1, 0)), 3, "blocks blue's line");
  // No threats: always a legal column, mostly the middle ones.
  const random = seeded(5);
  const counts = Array(7).fill(0);
  for (let index = 0; index < 2000; index += 1) counts[FourInARow.cpu(FourInARow.fresh(), random)] += 1;
  assert.ok(counts[3] > counts[0] * 2 && counts[3] > counts[6] * 2, `the middle most ${counts}`);
  assert.ok(counts.every((count) => count > 0), "every column sometimes");
  // It sees a drop that hands blue a win on top of it (most of the time).
  // Blue has three across on row 1 (columns 0 to 2), so an orange disc in
  // column 3's empty bottom hole would give blue the hole above it.
  const trap = playAll(FourInARow, [1, 0, 0, 2, 2, 6, 1]);
  assert.equal(trap.turn, "orange");
  assert.deepEqual([0, 1, 2].map((col) => trap.board[FourInARow.hole(1, col)]), ["blue", "blue", "blue"]);
  assert.equal(FourInARow.landing(trap.board, 3), 0);
  assert.equal(FourInARow.cpu(trap, values(0.99, 0.99, 0.1, 0.5)) === 3, false, "seeing the danger, never column 3");
  let dropped = 0;
  for (let index = 0; index < 400; index += 1) if (FourInARow.cpu(trap, random) === 3) dropped += 1;
  // Blind to it 30% of the time, and then column 3 is a quarter of the pick.
  assert.ok(dropped < 60, `it mostly keeps out of column 3 (${dropped} of 400)`);
});

test("four in a row: a save is its columns, and only a game the rules allow comes back", () => {
  const state = playAll(FourInARow, [3, 3, 4]);
  const saved = JSON.parse(JSON.stringify(FourInARow.serialize(state)));
  assert.deepEqual(FourInARow.load(saved), state);
  const full = Array(7).fill(0);
  for (const bad of [null, { version: 1, moves: full }, { version: 1, moves: [7] }, { version: 1, moves: [1.5] }, { version: 0, moves: [1] }, { version: 1, moves: Array(43).fill(0) }]) {
    assert.deepEqual(FourInARow.load(bad), FourInARow.fresh(), JSON.stringify(bad));
  }
});

// ---------- Checkers ----------

const square = (row, col) => row * 8 + col;

test("checkers: twelve pieces each on the dark squares, and blue's seven opening steps", () => {
  const state = Checkers.fresh();
  const blue = state.board.filter((piece) => piece?.side === "blue");
  const orange = state.board.filter((piece) => piece?.side === "orange");
  assert.equal(blue.length, 12);
  assert.equal(orange.length, 12);
  state.board.forEach((piece, index) => { if (piece) assert.ok(Checkers.dark(index)); });
  assert.equal(state.turn, "blue");
  const steps = Checkers.steps(state);
  assert.equal(steps.length, 7);
  steps.forEach((step) => {
    assert.equal(Checkers.rowOf(step.from), 5);
    assert.equal(Checkers.rowOf(step.to), 4);
  });
  assert.equal(Checkers.play(state, square(5, 0), square(5, 0)), null);
  assert.equal(Checkers.play(state, square(6, 1), square(5, 0)), null, "not onto a piece");
  assert.equal(Checkers.play(state, square(2, 1), square(3, 0)), null, "not orange's turn");
});

test("checkers: a jump must be taken, takes the piece, and keeps going while it can", () => {
  // Blue to (4,1); orange to (3,2); blue must now jump it.
  let state = playAll(Checkers, [[square(5, 0), square(4, 1)], [square(2, 3), square(3, 2)]]);
  const steps = Checkers.steps(state);
  assert.deepEqual(steps.map((step) => [step.from, step.to, step.over]), [[square(4, 1), square(2, 3), square(3, 2)]], "only the jump");
  assert.equal(Checkers.play(state, square(5, 2), square(4, 3)), null, "a plain step is not allowed");
  state = Checkers.play(state, square(4, 1), square(2, 3));
  assert.equal(state.board[square(3, 2)], null, "the jumped piece is taken");
  assert.equal(state.board.filter((piece) => piece?.side === "orange").length, 11);
  // A double jump: set up by hand.
  const board = Array(64).fill(null);
  board[square(6, 1)] = { side: "blue", king: false };
  board[square(5, 2)] = { side: "orange", king: false };
  board[square(3, 4)] = { side: "orange", king: false };
  board[square(0, 7)] = { side: "orange", king: false };
  let game = { ...Checkers.fresh(), board };
  game = Checkers.play(game, square(6, 1), square(4, 3));
  assert.ok(game, "the first jump");
  assert.equal(game.turn, "blue", "blue keeps the turn");
  assert.equal(game.chain, square(4, 3));
  assert.deepEqual(Checkers.steps(game).map((step) => step.to), [square(2, 5)], "only that piece's next jump");
  game = Checkers.play(game, square(4, 3), square(2, 5));
  assert.equal(game.turn, "orange");
  assert.equal(game.chain, null);
});

test("checkers: reaching the far row crowns a piece and ends its turn; a king goes both ways", () => {
  const board = Array(64).fill(null);
  board[square(2, 1)] = { side: "blue", king: false };
  board[square(1, 2)] = { side: "orange", king: false };
  board[square(1, 4)] = { side: "orange", king: false };
  let game = { ...Checkers.fresh(), board };
  // Blue jumps (1,2) and lands on the far row: crowned, and the turn ends
  // even though the new king could jump (1,4) next.
  game = Checkers.play(game, square(2, 1), square(0, 3));
  assert.deepEqual(game.board[square(0, 3)], { side: "blue", king: true });
  assert.equal(game.last.crowned, true);
  assert.equal(game.turn, "orange");
  assert.equal(game.chain, null);
  assert.deepEqual(Checkers.stepsFrom(game.board, square(0, 3)).jumps.map((step) => step.to), [square(2, 5)], "the king could have jumped on");
  // A king steps both ways; a plain piece only forward.
  const open = Array(64).fill(null);
  open[square(4, 3)] = { side: "blue", king: true };
  assert.deepEqual(Checkers.stepsFrom(open, square(4, 3)).slides.map((step) => step.to).sort((a, b) => a - b), [square(3, 2), square(3, 4), square(5, 2), square(5, 4)]);
  open[square(4, 3)] = { side: "blue", king: false };
  assert.deepEqual(Checkers.stepsFrom(open, square(4, 3)).slides.map((step) => step.to).sort((a, b) => a - b), [square(3, 2), square(3, 4)]);
  open[square(4, 3)] = { side: "orange", king: false };
  assert.deepEqual(Checkers.stepsFrom(open, square(4, 3)).slides.map((step) => step.to).sort((a, b) => a - b), [square(5, 2), square(5, 4)]);
});

test("checkers: a side with no step loses, and forty quiet moves each is a tie", () => {
  const board = Array(64).fill(null);
  board[square(4, 3)] = { side: "blue", king: false };
  board[square(3, 2)] = { side: "orange", king: false };
  let game = { ...Checkers.fresh(), board };
  game = Checkers.play(game, square(4, 3), square(2, 1));
  assert.deepEqual(game.over, { winner: "blue" }, "no orange pieces left");
  // Blocked: orange's only piece cannot move.
  const stuck = Array(64).fill(null);
  stuck[square(6, 1)] = { side: "orange", king: false };
  stuck[square(7, 0)] = { side: "blue", king: false };
  stuck[square(7, 2)] = { side: "blue", king: false };
  // Blue's own pieces fill both holes behind orange's, so blue has no jump.
  stuck[square(5, 0)] = { side: "blue", king: false };
  stuck[square(5, 2)] = { side: "blue", king: false };
  stuck[square(4, 5)] = { side: "blue", king: false };
  let blocked = { ...Checkers.fresh(), board: stuck };
  blocked = Checkers.play(blocked, square(4, 5), square(3, 4));
  assert.deepEqual(blocked.over, { winner: "blue" }, "orange cannot move");
  // Two kings each, shuffling: a tie after QUIET_LIMIT steps.
  const kings = Array(64).fill(null);
  kings[square(0, 1)] = { side: "blue", king: true };
  kings[square(7, 6)] = { side: "orange", king: true };
  let quiet = { ...Checkers.fresh(), board: kings };
  const there = { blue: [square(0, 1), square(1, 0)], orange: [square(7, 6), square(6, 7)] };
  let steps = 0;
  while (!quiet.over) {
    const side = quiet.turn;
    const [a, b] = there[side];
    const from = quiet.board[a] ? a : b;
    quiet = Checkers.play(quiet, from, from === a ? b : a);
    steps += 1;
    assert.ok(steps <= Checkers.QUIET_LIMIT, "ends by the limit");
  }
  assert.equal(steps, Checkers.QUIET_LIMIT);
  assert.deepEqual(quiet.over, { winner: null });
});

test("checkers: the computer always makes a step it may, takes jumps, and mostly keeps its pieces safe", () => {
  const random = seeded(3);
  let state = Checkers.fresh();
  for (let ply = 0; ply < 200 && !state.over; ply += 1) {
    const move = Checkers.cpu(state, random);
    assert.ok(Checkers.steps(state).some((step) => step.from === move[0] && step.to === move[1]), `ply ${ply}`);
    state = Checkers.play(state, move[0], move[1]);
  }
  // Given a step that leaves a piece open to a jump and three that do not,
  // it mostly takes a safe one.
  const board = Array(64).fill(null);
  board[square(2, 3)] = { side: "orange", king: false };
  board[square(3, 6)] = { side: "orange", king: false };
  board[square(5, 2)] = { side: "blue", king: false };
  board[square(5, 4)] = { side: "blue", king: false };
  const game = { ...Checkers.fresh(), board, turn: "orange" };
  const open = (next) => Checkers.steps(next).some((step) => step.over !== null);
  const choices = Checkers.steps(game).map((step) => Checkers.play(game, step.from, step.to));
  assert.equal(choices.length, 4);
  assert.equal(choices.filter(open).length, 1, "one of the four steps is unsafe");
  let unsafe = 0;
  for (let index = 0; index < 400; index += 1) {
    const [from, to] = Checkers.cpu(game, random);
    if (open(Checkers.play(game, from, to))) unsafe += 1;
  }
  assert.ok(unsafe < 60, `it mostly keeps its pieces out of reach (${unsafe} of 400)`);
});

test("checkers: a save is its steps, and only a game the rules allow comes back", () => {
  const state = playAll(Checkers, [[square(5, 0), square(4, 1)], [square(2, 3), square(3, 2)], [square(4, 1), square(2, 3)]]);
  const saved = JSON.parse(JSON.stringify(Checkers.serialize(state)));
  assert.deepEqual(Checkers.load(saved), state);
  for (const bad of [null, { version: 1, moves: [[square(5, 0), square(3, 2)]] }, { version: 1, moves: [[1]] }, { version: 1, moves: ["40-33"] }, { version: 2, moves: [] }, { version: 1, moves: Array(Checkers.MOST_STEPS + 1).fill([40, 33]) }]) {
    assert.deepEqual(Checkers.load(bad), Checkers.fresh(), JSON.stringify(bad).slice(0, 80));
  }
  // A save may be as long as the longest game the rules allow: each of the
  // 24 pieces' seven plain steps and each of the 23 jumps can be followed by
  // QUIET_LIMIT - 1 king steps before the tie.
  assert.ok(Checkers.MOST_STEPS >= (24 * 7 + 23 + 1) * Checkers.QUIET_LIMIT, `room for the longest game (${Checkers.MOST_STEPS})`);
});

// ---------- Layout ----------

test("the three boards fit any play area, apart, with their buttons", () => {
  const inside = (inner, outer) => inner.x >= outer.x - 0.01 && inner.y >= outer.y - 0.01 && inner.x + inner.w <= outer.x + outer.w + 0.01 && inner.y + inner.h <= outer.y + outer.h + 0.01;
  const apart = (a, b) => a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01;
  let checked = 0;
  for (let width = 180; width <= 1500; width += 37) {
    for (let height = 140; height <= 1300; height += 41) {
      const arranged = BoardLayout.arrange(width, height);
      if (!arranged) continue;
      checked += 1;
      const area = { x: 0, y: 0, w: width, h: height };
      const cards = BoardGames.GAMES.map((game) => arranged.games[game]);
      const { OUTLINE, EDGE } = BoardLayout;
      cards.forEach((spot, index) => {
        const where = `${width}x${height} ${BoardGames.GAMES[index]}`;
        assert.ok(inside(spot.card, area), `${where}: on the screen`);
        // The outline round the board shows in full, a little in from the
        // edge (past it is the grip band).
        const ringed = { x: spot.board.x - OUTLINE, y: spot.board.y - OUTLINE, w: spot.board.w + 2 * OUTLINE, h: spot.board.h + 2 * OUTLINE };
        const room = EDGE - OUTLINE;
        assert.ok(room >= 1 && inside(ringed, { x: room, y: room, w: width - 2 * room, h: height - 2 * room }), `${where}: its outline in full`);
        assert.ok(inside(spot.board, spot.card) && inside(spot.strip, spot.card), `${where}: board and buttons in their card`);
        assert.ok(apart(spot.board, spot.strip), `${where}: the buttons are off the board`);
        assert.ok(Math.min(spot.strip.w, spot.strip.h) >= BoardLayout.BUTTON - 0.01 && Math.max(spot.strip.w, spot.strip.h) >= BoardLayout.STRIP - 0.01, `${where}: room for both buttons`);
        cards.slice(index + 1).forEach((other) => assert.ok(apart(spot.card, other.card), `${where}: the boards do not overlap`));
      });
      assert.ok(arranged.ttt / 3 >= arranged.cell - 0.01, `${width}x${height}: tic-tac-toe's squares are no smaller`);
      assert.ok(Math.abs(arranged.games.checkers.board.w - BoardLayout.CHECKERS * arranged.cell) < 0.01);
    }
  }
  assert.ok(checked > 600, `many screens checked (${checked})`);
  // The kiosk, held upright, has room for good-sized squares.
  const kiosk = BoardLayout.arrange(506, 790);
  assert.equal(kiosk.plan, "pair-over");
  assert.ok(kiosk.cell >= 40, `kiosk squares ${kiosk.cell}`);
});

// ---------- The tab ----------

test("the tab: one bad game in a save starts afresh alone, and the computer switch is kept", () => {
  const games = BoardGames.loadAll({
    version: 1,
    games: {
      ttt: { version: 1, moves: [4, 0], cpu: true },
      four: { version: 1, moves: [3, 3, 3, 3, 3, 3, 3] },
      checkers: { version: 1, moves: [[square(5, 0), square(4, 1)]], cpu: "yes" },
    },
  });
  assert.deepEqual(games.ttt.state.moves, [4, 0]);
  assert.equal(games.ttt.cpu, true);
  assert.deepEqual(games.four.state.moves, [], "an overfull column starts afresh");
  assert.equal(games.checkers.cpu, false, "only true turns the computer on");
  assert.equal(games.checkers.state.moves.length, 1);
  const again = BoardGames.loadAll(JSON.parse(JSON.stringify(BoardGames.serializeAll(games))));
  BoardGames.GAMES.forEach((game) => assert.deepEqual(again[game], games[game], game));
  // A finished game keeps who it was played against, whatever the switch
  // says now; an older save without it takes the switch.
  const won = BoardGames.loadAll({ version: 1, games: { ttt: { version: 1, moves: [0, 3, 1, 4, 2], cpu: true, ended: false }, four: { version: 1, moves: [0, 1, 0, 1, 0, 1, 0], cpu: true } } });
  assert.equal(won.ttt.cpu, true);
  assert.equal(won.ttt.ended, false, "X won a game of two players");
  assert.equal(won.four.ended, true, "an older save: the switch");
  assert.equal(won.checkers.ended, null, "a game being played has not ended");
  const saved = BoardGames.serializeAll(won);
  assert.equal(saved.games.ttt.ended, false);
  assert.equal("ended" in saved.games.checkers, false);
  assert.deepEqual(BoardGames.loadAll(JSON.parse(JSON.stringify(saved))).ttt, won.ttt);
  for (const bad of [null, "x", { version: 2, games: {} }, { version: 1, games: null }, { version: 1 }]) {
    const fresh = BoardGames.loadAll(bad);
    BoardGames.GAMES.forEach((game) => assert.deepEqual(fresh[game].state.moves, [], `${JSON.stringify(bad)} ${game}`));
  }
});

test("the tab: who won is said as the child hears it", () => {
  const line = (game, over, cpu) => BoardGames.outcome(game, over, cpu).text;
  assert.equal(line("ttt", { winner: "x" }, false), "X wins!");
  assert.equal(line("ttt", { winner: "o" }, false), "O wins!");
  assert.equal(line("ttt", { winner: "x" }, true), "You win!");
  assert.equal(line("ttt", { winner: "o" }, true), "I win!");
  assert.equal(line("four", { winner: "orange" }, false), "Orange wins!");
  assert.equal(line("checkers", { winner: "blue" }, true), "You win!");
  assert.equal(line("checkers", { winner: null }, true), "It's a tie!");
  assert.equal(BoardGames.outcome("ttt", null, false), null);
  for (const entry of BoardGames.LINES) {
    const file = path.join(__dirname, "..", entry.audio);
    assert.ok(fs.existsSync(file) && fs.statSync(file).size > 2000, `${entry.audio} is recorded`);
  }
});
