"use strict";

// Four in a Row's rules, for the Board Games tab (board-games.js draws the
// upright frame). Seven columns of six; a disc dropped in a column falls to
// the lowest empty hole. Blue drops first. Four of a side's discs in a line,
// across, up and down or slanting, win; a full frame with no line is a tie.
//
// Holes are numbered row * 7 + column, row 0 at the bottom. A game is its
// list of columns; the frame, whose turn it is and the result follow from
// them, so a save is only the columns, replayed through the rules before it
// is trusted. The computer, when it plays, plays orange and plays kindly: it
// usually takes a win, usually blocks one and usually sees a drop that
// would hand the child a win, and otherwise likes the middle.
const FourInARow = (() => {
  const VERSION = 1;
  const SIDES = ["blue", "orange"];
  const COLS = 7;
  const ROWS = 6;
  const TAKES_WIN = 0.95;
  const BLOCKS = 0.8;
  const SEES_DANGER = 0.7;

  const other = (side) => (side === "blue" ? "orange" : "blue");
  const hole = (row, col) => row * COLS + col;

  function fresh() {
    return { version: VERSION, moves: [], board: Array(COLS * ROWS).fill(null), turn: "blue", over: null, last: null };
  }

  // The row a disc dropped in this column lands in, or -1 if it is full.
  function landing(board, col) {
    for (let row = 0; row < ROWS; row += 1) {
      if (!board[hole(row, col)]) return row;
    }
    return -1;
  }

  function moves(state) {
    if (state.over) return [];
    return [...Array(COLS).keys()].filter((col) => landing(state.board, col) >= 0);
  }

  // The line of four or more through a hole for its disc's side, or null.
  function lineThrough(board, row, col) {
    const side = board[hole(row, col)];
    if (!side) return null;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const line = [hole(row, col)];
      for (const way of [1, -1]) {
        let r = row + dr * way;
        let c = col + dc * way;
        while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[hole(r, c)] === side) {
          line.push(hole(r, c));
          r += dr * way;
          c += dc * way;
        }
      }
      if (line.length >= 4) return line.sort((a, b) => a - b);
    }
    return null;
  }

  // The game after the side to play drops a disc in `col`; null if it
  // cannot.
  function play(state, col) {
    if (state.over || !Number.isInteger(col) || col < 0 || col >= COLS) return null;
    const row = landing(state.board, col);
    if (row < 0) return null;
    const board = state.board.slice();
    board[hole(row, col)] = state.turn;
    const line = lineThrough(board, row, col);
    let over = null;
    if (line) over = { winner: state.turn, line };
    else if (board.every(Boolean)) over = { winner: null, line: null };
    return { version: VERSION, moves: [...state.moves, col], board, turn: other(state.turn), over, last: { row, col, side: state.turn } };
  }

  const pick = (list, random) => list[Math.min(list.length - 1, Math.max(0, Math.floor((Number(random()) || 0) * list.length)))];

  // The columns where a side's disc would make four now.
  function winsFor(state, side) {
    return moves(state).filter((col) => {
      const board = state.board.slice();
      const row = landing(board, col);
      board[hole(row, col)] = side;
      return Boolean(lineThrough(board, row, col));
    });
  }

  // The computer's column for the side to play.
  function cpu(state, random = Math.random) {
    const free = moves(state);
    if (!free.length) return null;
    const me = state.turn;
    const wins = winsFor(state, me);
    if (wins.length && random() < TAKES_WIN) return pick(wins, random);
    const blocks = winsFor(state, other(me));
    if (blocks.length && random() < BLOCKS) return pick(blocks, random);
    let choices = free;
    if (random() < SEES_DANGER) {
      // Leave out drops that let the other side win on top of them.
      const safe = free.filter((col) => {
        const next = play(state, col);
        return next.over || winsFor(next, other(me)).length === 0;
      });
      if (safe.length) choices = safe;
    }
    // The middle columns, mostly.
    const weights = choices.map((col) => 4 - Math.abs(col - 3));
    let roll = random() * weights.reduce((sum, weight) => sum + weight, 0);
    for (let index = 0; index < choices.length; index += 1) {
      roll -= weights[index];
      if (roll < 0) return choices[index];
    }
    return choices[choices.length - 1];
  }

  function serialize(state) {
    return { version: VERSION, moves: state.moves.slice() };
  }

  // A saved game, replayed drop by drop; anything that does not check out
  // starts a fresh game.
  function load(saved) {
    let state = fresh();
    if (!saved || typeof saved !== "object" || saved.version !== VERSION || !Array.isArray(saved.moves) || saved.moves.length > COLS * ROWS) return state;
    for (const move of saved.moves) {
      state = play(state, move);
      if (!state) return fresh();
    }
    return state;
  }

  return { SIDES, COLS, ROWS, VERSION, fresh, moves, play, landing, cpu, serialize, load, other, hole };
})();
if (typeof module !== "undefined") module.exports = FourInARow;
