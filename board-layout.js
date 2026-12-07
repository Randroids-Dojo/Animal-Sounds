"use strict";

// Where the Board Games tab's three boards go: Tic-Tac-Toe, Four in a Row
// and Checkers all show at once. Each board comes with a strip of two
// buttons (the computer switch and the hold-to-reset button), above it or
// beside it. Several arrangements are tried (a pair over one, one row, one
// column, one beside a pair) and the one whose Checkers squares and Four in
// a Row holes come out biggest is kept (they share a size, `cell`); the
// Tic-Tac-Toe board then takes what room is left, its squares no smaller
// than the others'. Pure: board-games.js places the boards from it, and
// node's tests check it on many screens.
const BoardLayout = (() => {
  // A strip's button, the gap between its two buttons, and the gap between
  // a strip and its board.
  const BUTTON = 44;
  const STRIP_GAP = 6;
  const STRIP = 2 * BUTTON + STRIP_GAP;
  const STRIP_DEPTH = BUTTON + 8;
  // Between boards.
  const GAP = 12;
  // The outline round each board (style.css: the .bg-board box-shadow), and
  // how far the boards keep from the play area's edge so it shows in full:
  // past the edge is the grip band, painted over everything.
  const OUTLINE = 4;
  const EDGE = OUTLINE + 2;
  // Boards in cells: Four in a Row's upright frame (seven holes across, six
  // up, a rim and two feet) and Checkers' eight squares and rim.
  const FOUR_WIDE = 7.6;
  const FOUR_TALL = 7;
  const CHECKERS = 8.4;
  // The biggest cell and Tic-Tac-Toe board worth having.
  const CELL_MOST = 72;
  const TTT_MOST = 300;

  // The arrangements, as rows and columns of boards.
  const PLANS = [
    { name: "pair-over", tree: { dir: "col", items: [{ dir: "row", items: ["ttt", "four"] }, "checkers"] } },
    { name: "one-over-pair", tree: { dir: "col", items: ["checkers", { dir: "row", items: ["ttt", "four"] }] } },
    { name: "row", tree: { dir: "row", items: ["ttt", "checkers", "four"] } },
    { name: "column", tree: { dir: "col", items: ["ttt", "four", "checkers"] } },
    { name: "beside-pair", tree: { dir: "row", items: ["checkers", { dir: "col", items: ["ttt", "four"] }] } },
  ];
  const STRIPS = ["top", "side"];

  function boardSize(game, cell, ttt) {
    if (game === "ttt") return { w: ttt, h: ttt };
    if (game === "four") return { w: FOUR_WIDE * cell, h: FOUR_TALL * cell };
    return { w: CHECKERS * cell, h: CHECKERS * cell };
  }

  // A board with its strip above it or beside it.
  function cardSize(game, cell, ttt, strip) {
    const board = boardSize(game, cell, ttt);
    return strip === "top"
      ? { w: Math.max(board.w, STRIP), h: board.h + STRIP_DEPTH, board }
      : { w: board.w + STRIP_DEPTH, h: Math.max(board.h, STRIP), board };
  }

  function measure(node, cell, ttt, strip) {
    if (typeof node === "string") return cardSize(node, cell, ttt, strip);
    const sizes = node.items.map((item) => measure(item, cell, ttt, strip));
    const along = node.dir === "row" ? "w" : "h";
    const across = node.dir === "row" ? "h" : "w";
    return {
      [along]: sizes.reduce((sum, size) => sum + size[along], 0) + GAP * (sizes.length - 1),
      [across]: Math.max(...sizes.map((size) => size[across])),
    };
  }

  const fits = (plan, strip, width, height, cell, ttt) => {
    const size = measure(plan.tree, cell, ttt, strip);
    return size.w <= width + 0.01 && size.h <= height + 0.01;
  };

  // The largest value in [low, high] for which ok() holds (ok holding for
  // all smaller values), or null if it fails at low.
  function largest(low, high, ok) {
    if (!ok(low)) return null;
    if (ok(high)) return high;
    for (let step = 0; step < 30; step += 1) {
      const middle = (low + high) / 2;
      if (ok(middle)) low = middle;
      else high = middle;
    }
    return low;
  }

  // Places a measured tree's boards in the box at (x, y), each row or column
  // centred across, and the whole of it centred along.
  function place(node, x, y, w, h, cell, ttt, strip, out) {
    if (typeof node === "string") {
      const card = cardSize(node, cell, ttt, strip);
      const left = x + (w - card.w) / 2;
      const top = y + (h - card.h) / 2;
      const board = card.board;
      if (strip === "top") {
        const boardLeft = left + (card.w - board.w) / 2;
        const boardTop = top + STRIP_DEPTH;
        out[node] = {
          card: { x: left, y: top, w: card.w, h: card.h },
          board: { x: boardLeft, y: boardTop, w: board.w, h: board.h },
          // The strip's buttons sit over the board's right end, or start at
          // the card's left edge when the board is narrower than they are.
          strip: { x: Math.max(left, boardLeft + board.w - STRIP), y: top, w: STRIP, h: BUTTON, dir: "row" },
        };
      } else {
        const boardTop = top + (card.h - board.h) / 2;
        out[node] = {
          card: { x: left, y: top, w: card.w, h: card.h },
          board: { x: left, y: boardTop, w: board.w, h: board.h },
          strip: { x: left + board.w + (STRIP_DEPTH - BUTTON), y: top, w: BUTTON, h: STRIP, dir: "col" },
        };
      }
      return;
    }
    const sizes = node.items.map((item) => measure(item, cell, ttt, strip));
    const row = node.dir === "row";
    const total = sizes.reduce((sum, size) => sum + (row ? size.w : size.h), 0) + GAP * (sizes.length - 1);
    let at = row ? x + (w - total) / 2 : y + (h - total) / 2;
    node.items.forEach((item, index) => {
      const size = sizes[index];
      if (row) {
        place(item, at, y, size.w, h, cell, ttt, strip, out);
        at += size.w + GAP;
      } else {
        place(item, x, at, w, size.h, cell, ttt, strip, out);
        at += size.h + GAP;
      }
    });
  }

  // The best arrangement for a play area `width` by `height` px, EDGE in
  // from its sides.
  function arrange(areaWidth, areaHeight) {
    const width = areaWidth - 2 * EDGE;
    const height = areaHeight - 2 * EDGE;
    if (width <= 0 || height <= 0) return null;
    let best = null;
    for (const plan of PLANS) {
      for (const strip of STRIPS) {
        // Tic-Tac-Toe's squares are no smaller than the others'.
        const cell = largest(4, CELL_MOST, (value) => fits(plan, strip, width, height, value, 3 * value));
        if (cell === null) continue;
        const ttt = largest(3 * cell, Math.max(3 * cell, TTT_MOST), (value) => fits(plan, strip, width, height, cell, value));
        const better = !best || cell > best.cell + 0.25 || (Math.abs(cell - best.cell) <= 0.25 && ttt > best.ttt);
        if (better) best = { plan, strip, cell, ttt };
      }
    }
    if (!best) return null;
    const cell = Math.floor(best.cell * 4) / 4;
    // Rounded down, but never below three of the rounded cells (which still
    // fit, as the cell only shrank).
    const ttt = Math.max(Math.floor(best.ttt), 3 * cell);
    const games = {};
    place(best.plan.tree, EDGE, EDGE, width, height, cell, ttt, best.strip, games);
    return { plan: best.plan.name, strip: best.strip, cell, ttt, games };
  }

  return { arrange, BUTTON, STRIP, STRIP_DEPTH, GAP, OUTLINE, EDGE, FOUR_WIDE, FOUR_TALL, CHECKERS, CELL_MOST };
})();
if (typeof module !== "undefined") module.exports = BoardLayout;
