"use strict";

// Tic-Tac-Toe's rules, for the Board Games tab (board-games.js draws it).
// X goes first. A game is its list of moves (cells 0 to 8, read across from
// the top left); the board, whose turn it is and the result all follow from
// them, so a save is only the moves and is replayed through the rules
// before it is trusted. The computer, when it plays, plays O and plays
// kindly: it usually takes a win and usually blocks one, so a small child
// can beat it.
const TicTacToe = (() => {
  const VERSION = 1;
  const SIDES = ["x", "o"];
  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  // How often the computer takes a win it has, and blocks one it faces.
  const TAKES_WIN = 0.9;
  const BLOCKS = 0.7;

  const other = (side) => (side === "x" ? "o" : "x");

  function fresh() {
    return { version: VERSION, moves: [], board: Array(9).fill(null), turn: "x", over: null };
  }

  // Three in a row for a side, or null.
  function lineFor(board, side) {
    return LINES.find((line) => line.every((cell) => board[cell] === side)) || null;
  }

  // The result of a board: { winner, line } or { winner: null } for a full
  // board with no line, or null while it is being played.
  function result(board) {
    for (const side of SIDES) {
      const line = lineFor(board, side);
      if (line) return { winner: side, line };
    }
    return board.every(Boolean) ? { winner: null, line: null } : null;
  }

  function moves(state) {
    if (state.over) return [];
    return state.board.flatMap((cell, index) => (cell ? [] : [index]));
  }

  // The game after the side to play puts its mark in `cell`; null if it
  // cannot.
  function play(state, cell) {
    if (state.over || !Number.isInteger(cell) || cell < 0 || cell > 8 || state.board[cell]) return null;
    const board = state.board.slice();
    board[cell] = state.turn;
    return { version: VERSION, moves: [...state.moves, cell], board, turn: other(state.turn), over: result(board) };
  }

  const pick = (list, random) => list[Math.min(list.length - 1, Math.max(0, Math.floor((Number(random()) || 0) * list.length)))];

  // The computer's move for the side to play.
  function cpu(state, random = Math.random) {
    const free = moves(state);
    if (!free.length) return null;
    const me = state.turn;
    const makes = (side) => free.filter((cell) => {
      const board = state.board.slice();
      board[cell] = side;
      return Boolean(lineFor(board, side));
    });
    const wins = makes(me);
    if (wins.length && random() < TAKES_WIN) return pick(wins, random);
    const blocks = makes(other(me));
    if (blocks.length && random() < BLOCKS) return pick(blocks, random);
    if (free.includes(4) && random() < 0.5) return 4;
    return pick(free, random);
  }

  function serialize(state) {
    return { version: VERSION, moves: state.moves.slice() };
  }

  // A saved game, replayed move by move; anything that does not check out
  // starts a fresh game.
  function load(saved) {
    let state = fresh();
    if (!saved || typeof saved !== "object" || saved.version !== VERSION || !Array.isArray(saved.moves) || saved.moves.length > 9) return state;
    for (const move of saved.moves) {
      state = play(state, move);
      if (!state) return fresh();
    }
    return state;
  }

  return { SIDES, LINES, VERSION, fresh, play, moves, result, cpu, serialize, load, other };
})();
if (typeof module !== "undefined") module.exports = TicTacToe;
