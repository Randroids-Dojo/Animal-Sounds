"use strict";

// Checkers' rules (American checkers), for the Board Games tab
// (board-games.js draws it). Squares are numbered 0 to 63 across from the
// top left, and pieces stand on the dark squares, where row + column is odd.
// Orange starts on the top three rows and blue on the bottom three; blue
// moves first, up the board. A plain piece steps diagonally forward to an
// empty square; a king steps either way. A piece next to an opponent's with
// an empty square behind it jumps it and takes it, and a jump must be made
// when one can be: then only pieces that can jump may move, and a piece
// that jumped keeps jumping while it can (each jump is its own step, so the
// board shows each). A plain piece reaching the far row is crowned king,
// which ends its turn. A side with no step to make has lost. Forty moves
// each with no jump and no plain piece moving is a tie.
//
// A game is its list of steps, [from, to] pairs; the board, whose turn it
// is, a jump still under way and the result follow from them, so a save is
// only the steps, replayed through the rules before it is trusted. The
// computer, when it plays, plays orange and plays kindly: it likes jumps and
// crowns and usually sees a piece left open to a jump, so a child can win.
const Checkers = (() => {
  const VERSION = 1;
  const SIDES = ["blue", "orange"];
  const SIZE = 8;
  // Steps by both sides with no jump and no plain piece moving: a tie.
  const QUIET_LIMIT = 80;
  // The longest game the rules allow: every plain-piece step (24 pieces,
  // seven rows each) and every jump (23 at most) starts the quiet count
  // again, and between them at most QUIET_LIMIT quiet steps. A save may be
  // that long.
  const MOST_STEPS = (24 * 7 + 23 + 1) * (QUIET_LIMIT + 1);
  // How often the computer notices a piece it would leave open.
  const SEES_DANGER = 0.75;

  const other = (side) => (side === "blue" ? "orange" : "blue");
  const rowOf = (square) => Math.floor(square / SIZE);
  const colOf = (square) => square % SIZE;
  const at = (row, col) => (row >= 0 && row < SIZE && col >= 0 && col < SIZE ? row * SIZE + col : -1);
  const dark = (square) => (rowOf(square) + colOf(square)) % 2 === 1;
  // Which way a side's plain pieces go: blue up, orange down.
  const ahead = (side) => (side === "blue" ? -1 : 1);

  function startBoard() {
    const board = Array(SIZE * SIZE).fill(null);
    for (let square = 0; square < SIZE * SIZE; square += 1) {
      if (!dark(square)) continue;
      if (rowOf(square) < 3) board[square] = { side: "orange", king: false };
      else if (rowOf(square) > 4) board[square] = { side: "blue", king: false };
    }
    return board;
  }

  function fresh() {
    const state = { version: VERSION, moves: [], board: startBoard(), turn: "blue", chain: null, quiet: 0, over: null };
    return state;
  }

  // The rows a piece may head for: forward only, or both ways for a king.
  const headings = (piece) => (piece.king ? [-1, 1] : [ahead(piece.side)]);

  // A piece's plain steps and jumps from its square.
  function stepsFrom(board, square) {
    const piece = board[square];
    if (!piece) return { slides: [], jumps: [] };
    const slides = [];
    const jumps = [];
    const row = rowOf(square);
    const col = colOf(square);
    for (const dr of headings(piece)) {
      for (const dc of [-1, 1]) {
        const next = at(row + dr, col + dc);
        if (next < 0) continue;
        if (!board[next]) slides.push({ from: square, to: next, over: null });
        else if (board[next].side !== piece.side) {
          const land = at(row + 2 * dr, col + 2 * dc);
          if (land >= 0 && !board[land]) jumps.push({ from: square, to: land, over: next });
        }
      }
    }
    return { slides, jumps };
  }

  // Every step the side to play may make now.
  function steps(state) {
    if (state.over) return [];
    if (state.chain !== null) return stepsFrom(state.board, state.chain).jumps;
    const slides = [];
    const jumps = [];
    state.board.forEach((piece, square) => {
      if (!piece || piece.side !== state.turn) return;
      const found = stepsFrom(state.board, square);
      slides.push(...found.slides);
      jumps.push(...found.jumps);
    });
    return jumps.length ? jumps : slides;
  }

  // The squares whose pieces may move now.
  function movable(state) {
    return [...new Set(steps(state).map((step) => step.from))];
  }

  function sideHasStep(board, side) {
    return board.some((piece, square) => {
      if (!piece || piece.side !== side) return false;
      const found = stepsFrom(board, square);
      return found.slides.length > 0 || found.jumps.length > 0;
    });
  }

  // The game after the step from `from` to `to`; null if it is not a step
  // the side to play may make.
  function play(state, from, to) {
    const step = steps(state).find((one) => one.from === from && one.to === to);
    if (!step) return null;
    const board = state.board.slice();
    const piece = board[from];
    board[from] = null;
    if (step.over !== null) board[step.over] = null;
    const farRow = piece.side === "blue" ? 0 : SIZE - 1;
    const crowned = !piece.king && rowOf(to) === farRow;
    board[to] = { side: piece.side, king: piece.king || crowned };
    const quiet = step.over !== null || !piece.king ? 0 : state.quiet + 1;
    // A piece that jumped keeps jumping while it can, unless it was just
    // crowned.
    const more = step.over !== null && !crowned && stepsFrom(board, to).jumps.length > 0;
    const next = {
      version: VERSION,
      moves: [...state.moves, [from, to]],
      board,
      turn: more ? state.turn : other(state.turn),
      chain: more ? to : null,
      quiet,
      over: null,
      last: { from, to, over: step.over, crowned, side: piece.side },
    };
    if (!more) {
      if (!sideHasStep(board, next.turn)) next.over = { winner: state.turn };
      else if (quiet >= QUIET_LIMIT) next.over = { winner: null };
    }
    return next;
  }

  const pick = (list, random) => list[Math.min(list.length - 1, Math.max(0, Math.floor((Number(random()) || 0) * list.length)))];

  // The most pieces the side to play could take with one step now.
  const jumpsOpen = (state) => steps(state).filter((step) => step.over !== null).length;

  // The computer's step for the side to play: each step is scored (jumps,
  // crowns, moving up the board, keeping the back row, not leaving a piece
  // open), with a little chance in it.
  function cpu(state, random = Math.random) {
    const choices = steps(state);
    if (!choices.length) return null;
    const me = state.turn;
    const careful = random() < SEES_DANGER;
    const scored = choices.map((step) => {
      const next = play(state, step.from, step.to);
      let score = random() * 2;
      if (step.over !== null) score += 10;
      if (next.chain !== null) score += 6;
      if (next.last.crowned) score += 7;
      if (next.over && next.over.winner === me) score += 100;
      const piece = state.board[step.from];
      if (!piece.king) {
        score += 0.5;
        const homeRow = me === "blue" ? SIZE - 1 : 0;
        if (rowOf(step.from) === homeRow) score -= 1;
      }
      if (careful && next.chain === null && !next.over) score -= 8 * jumpsOpen(next);
      return { step, score };
    });
    const best = Math.max(...scored.map((entry) => entry.score));
    const step = pick(scored.filter((entry) => entry.score === best), random).step;
    return [step.from, step.to];
  }

  function serialize(state) {
    return { version: VERSION, moves: state.moves.map((move) => move.slice()) };
  }

  // A saved game, replayed step by step; anything that does not check out
  // starts a fresh game.
  function load(saved) {
    let state = fresh();
    if (!saved || typeof saved !== "object" || saved.version !== VERSION || !Array.isArray(saved.moves) || saved.moves.length > MOST_STEPS) return state;
    for (const move of saved.moves) {
      if (!Array.isArray(move) || move.length !== 2) return fresh();
      state = play(state, move[0], move[1]);
      if (!state) return fresh();
    }
    return state;
  }

  return { SIDES, SIZE, VERSION, QUIET_LIMIT, MOST_STEPS, fresh, steps, movable, play, cpu, serialize, load, other, rowOf, colOf, dark, stepsFrom };
})();
if (typeof module !== "undefined") module.exports = Checkers;
