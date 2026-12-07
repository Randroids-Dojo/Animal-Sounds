"use strict";

// The Board Games tab: Tic-Tac-Toe, Four in a Row and Checkers, all on the
// screen at once (board-layout.js places them), each always ready to play
// and kept on this device move by move. Each board has a computer switch
// (the computer then plays its second side: O, or orange) and a button held
// for a second to start that game again. Whose turn it is shows as the
// board's outline colour. When a game ends its line glows, the winner is
// said, and a "Play again" button comes up on the board.
//
// The rules are in tictactoe-game.js, four-game.js and checkers-game.js.
// Every square, column and button is made once and only moved and sized,
// so app.js binds the app's tile taps to them once (a palm, a slide or a
// long press plays nothing). Pieces are placed in fractions of their board,
// so a new size moves nothing, and a move animates only by translation.
// Nothing runs between moves.
const BoardGames = (() => {
  const Layout = typeof BoardLayout !== "undefined" ? BoardLayout : require("./board-layout.js");
  const RULES = {
    ttt: typeof TicTacToe !== "undefined" ? TicTacToe : require("./tictactoe-game.js"),
    four: typeof FourInARow !== "undefined" ? FourInARow : require("./four-game.js"),
    checkers: typeof Checkers !== "undefined" ? Checkers : require("./checkers-game.js"),
  };
  const GAMES = ["ttt", "four", "checkers"];
  const NAMES = { ttt: "Tic-Tac-Toe", four: "Four in a Row", checkers: "Checkers" };
  const SIDE_NAMES = { x: "X", o: "O", blue: "Blue", orange: "Orange" };
  // The computer plays each game's second side.
  const CPU_SIDE = { ttt: "o", four: "orange", checkers: "orange" };
  const VERSION = 1;
  // The lines said when a game ends.
  const LINES = [
    { id: "x-wins", text: "X wins!", audio: "audio/boards/x-wins.mp3" },
    { id: "o-wins", text: "O wins!", audio: "audio/boards/o-wins.mp3" },
    { id: "blue-wins", text: "Blue wins!", audio: "audio/boards/blue-wins.mp3" },
    { id: "orange-wins", text: "Orange wins!", audio: "audio/boards/orange-wins.mp3" },
    { id: "tie", text: "It's a tie!", audio: "audio/boards/tie.mp3" },
    { id: "you-win", text: "You win!", audio: "audio/rps/you-win.mp3" },
    { id: "i-win", text: "I win!", audio: "audio/rps/i-win.mp3" },
  ];
  // How long the computer thinks before a move, and between the jumps of
  // one move; how long after a game ends "Play again" comes up.
  const THINK_MS = 700;
  const CHAIN_MS = 450;
  const AGAIN_AFTER_MS = 1100;
  // How long the reset button is held.
  const RESET_HOLD_MS = 1000;
  // A tap is let go this soon after the computer's move: the finger was
  // lifted before the child could have seen it.
  const SETTLE_MS = 300;
  // A disc falling the height of the frame, and a piece sliding a square.
  const DROP_MS = 420;
  const SLIDE_MS = 220;
  // Four in a Row's frame and Checkers' board, in cells (as board-layout.js
  // sizes them): the rim round the holes and squares.
  const FOUR_RIM = 0.3;
  const CHECKERS_RIM = 0.2;
  // Where Four in a Row's feet end, in cells down from the top of its board
  // (7 tall): a little short of the bottom, on the mat.
  const FOUR_FEET_DOWN = 6.9;

  // The line said, and shown, when a game ends.
  function outcome(game, over, cpu) {
    if (!over) return null;
    if (!over.winner) return LINES.find((line) => line.id === "tie");
    if (cpu) return LINES.find((line) => line.id === (over.winner === CPU_SIDE[game] ? "i-win" : "you-win"));
    return LINES.find((line) => line.id === `${over.winner}-wins`);
  }

  // A save: { version, games: { ttt: { version, moves, cpu, ended }, ... } }.
  // Each game is replayed by its rules, and one that does not check out
  // starts afresh on its own. `ended` is whether the computer was on when
  // the game ended, so a finished game goes on saying who won ("I win!" or
  // "Orange wins!") whatever the switch is turned to after.
  function loadAll(saved) {
    const ok = saved && typeof saved === "object" && saved.version === VERSION && saved.games && typeof saved.games === "object";
    return Object.fromEntries(GAMES.map((game) => {
      const entry = ok && Object.prototype.hasOwnProperty.call(saved.games, game) ? saved.games[game] : null;
      const state = RULES[game].load(entry);
      const cpu = Boolean(entry && entry.cpu === true);
      const ended = state.over ? (typeof entry?.ended === "boolean" ? entry.ended : cpu) : null;
      return [game, { state, cpu, ended }];
    }));
  }

  function serializeAll(games) {
    return {
      version: VERSION,
      games: Object.fromEntries(GAMES.map((game) => {
        const { state, cpu, ended } = games[game];
        return [game, { ...RULES[game].serialize(state), cpu, ...(state.over ? { ended: Boolean(ended) } : {}) }];
      })),
    };
  }

  const percent = (value) => `${(value * 100).toFixed(4)}%`;
  const svg = (viewBox, body, className = "") => `<svg class="${className}" viewBox="${viewBox}" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;

  // ---------- Drawings, made once ----------

  const MARKS = {
    x: '<svg class="bg-mark" viewBox="0 0 100 100" aria-hidden="true"><path d="M 24 24 L 76 76 M 76 24 L 24 76" fill="none" stroke="#3B3560" stroke-width="22" stroke-linecap="round"/><path d="M 24 24 L 76 76 M 76 24 L 24 76" fill="none" stroke="#4E8EDB" stroke-width="13" stroke-linecap="round"/></svg>',
    o: '<svg class="bg-mark" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="27" fill="none" stroke="#3B3560" stroke-width="22"/><circle cx="50" cy="50" r="27" fill="none" stroke="#F08A4B" stroke-width="13"/></svg>',
  };

  function fourFrame() {
    const { COLS, ROWS } = RULES.four;
    const width = COLS + 2 * FOUR_RIM;
    const tall = ROWS + 2 * FOUR_RIM;
    let holes = "";
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const x = FOUR_RIM + col + 0.5;
        const y = FOUR_RIM + (ROWS - 1 - row) + 0.5;
        holes += ` M ${x + 0.4} ${y} A 0.4 0.4 0 1 0 ${x - 0.4} ${y} A 0.4 0.4 0 1 0 ${x + 0.4} ${y} Z`;
      }
    }
    const frame = `M 0.15 0 H ${width - 0.15} Q ${width} 0 ${width} 0.15 V ${tall - 0.15} Q ${width} ${tall} ${width - 0.15} ${tall} H 0.15 Q 0 ${tall} 0 ${tall - 0.15} V 0.15 Q 0 0 0.15 0 Z`;
    // Two feet standing on the mat, in from its rounded corners and up from
    // its edge, so the outline round the mat never cuts them.
    const feet = [0.5, width - 1.5].map((x) => `<path class="bg-foot" d="M ${x} ${tall - 0.05} H ${x + 1} L ${x + 1.15} ${FOUR_FEET_DOWN} H ${x - 0.15} Z" fill="#B97A45" stroke="#3B3560" stroke-width="0.06"/>`).join("");
    return svg(`0 0 ${width} 7`, `${feet}<path d="${frame}${holes}" fill="#E2A766" fill-rule="evenodd" stroke="#3B3560" stroke-width="0.06"/><path d="${holes}" fill="none" stroke="#9C6232" stroke-width="0.05"/>`, "bg-four-frame");
  }

  function checkersBoard() {
    const size = RULES.checkers.SIZE;
    const whole = size + 2 * CHECKERS_RIM;
    let squares = "";
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        const dark = (row + col) % 2 === 1;
        squares += `<rect x="${CHECKERS_RIM + col}" y="${CHECKERS_RIM + row}" width="1.02" height="1.02" fill="${dark ? "#7FA57A" : "#F6EBCB"}"/>`;
      }
    }
    return svg(`0 0 ${whole} ${whole}`, `<rect x="0" y="0" width="${whole}" height="${whole}" rx="0.18" fill="#C98E55" stroke="#3B3560" stroke-width="0.06"/>${squares}<rect x="${CHECKERS_RIM}" y="${CHECKERS_RIM}" width="${size}" height="${size}" fill="none" stroke="#3B3560" stroke-width="0.04"/>`, "bg-checkers-board");
  }

  const CROWN = '<svg class="bg-crown" viewBox="0 0 100 100" aria-hidden="true"><path d="M 20 70 L 14 32 L 36 50 L 50 24 L 64 50 L 86 32 L 80 70 Z" fill="#FFD75E" stroke="#3B3560" stroke-width="7" stroke-linejoin="round"/></svg>';
  const RESET_ICON = '<svg class="bg-reset-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M 34 14 A 14 14 0 1 0 38 26" fill="none" stroke="#3B3560" stroke-width="5" stroke-linecap="round"/><path d="M 27 9 L 37 12 L 34 22" fill="none" stroke="#3B3560" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="bg-reset-ring" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="21"/></svg>';

  function create({ screen, sound, load, save, bindTap, touchLimits, reducedMotion = () => false, random = Math.random }) {
    const table = screen.querySelector(".boards-table");
    let games = loadAll(safely(load));
    let active = false;
    let geo = null;
    // Test hooks: how fast the computer's pauses go, and its next moves.
    let pace = 1;
    const rigged = { ttt: [], four: [], checkers: [] };
    const thinking = {};
    const againTimers = {};
    // When the computer last moved in each game.
    const movedAt = {};
    // The Checkers piece picked up, if any.
    let selected = null;
    const views = {};
    const log = [];
    const note = (what) => {
      log.push({ at: Math.round(performance.now()), what });
      if (log.length > 80) log.shift();
    };

    function safely(read) {
      try { return read?.(); } catch (_) { return null; }
    }

    function persist() {
      try { save?.(serializeAll(games)); } catch (_) { /* Without storage the games last the visit. */ }
    }

    // ---------- Building ----------

    GAMES.forEach((game) => {
      const card = document.createElement("div");
      card.className = "bg-card";
      card.dataset.game = game;
      const board = document.createElement("div");
      board.className = "bg-board";
      board.dataset.game = game;
      board.setAttribute("role", "group");
      board.setAttribute("aria-label", NAMES[game]);
      const strip = document.createElement("div");
      strip.className = "bg-strip";
      const cpu = document.createElement("button");
      cpu.type = "button";
      cpu.className = "bg-cpu";
      cpu.innerHTML = `<span class="bg-cpu-face" aria-hidden="true">🤖</span><span class="bg-cpu-side" data-side="${CPU_SIDE[game]}" aria-hidden="true"></span>`;
      const reset = document.createElement("button");
      reset.type = "button";
      reset.className = "bg-reset";
      reset.innerHTML = RESET_ICON;
      reset.setAttribute("aria-label", `Hold to start ${NAMES[game]} again`);
      strip.append(cpu, reset);
      const again = document.createElement("button");
      again.type = "button";
      again.className = "bg-again";
      again.hidden = true;
      again.innerHTML = '<span class="bg-again-text"></span><span class="bg-again-play">Play again</span>';
      card.append(board, strip);
      board.append(again);
      table.append(card);
      views[game] = { card, board, strip, cpu, reset, again };
      bindTap(cpu, { game, target: "cpu" });
      bindTap(again, { game, target: "again" });
      bindReset(game, reset);
    });

    // Tic-Tac-Toe: nine squares, the grid's lines and the winning line.
    {
      const view = views.ttt;
      view.board.insertAdjacentHTML("afterbegin", svg("0 0 3 3", '<path d="M 1 0.12 V 2.88 M 2 0.12 V 2.88 M 0.12 1 H 2.88 M 0.12 2 H 2.88" stroke="#3B3560" stroke-width="0.07" stroke-linecap="round"/>', "bg-ttt-grid"));
      view.cells = [...Array(9).keys()].map((cell) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "bg-cell";
        button.dataset.cell = String(cell);
        button.style.left = percent((cell % 3) / 3);
        button.style.top = percent(Math.floor(cell / 3) / 3);
        view.board.insertBefore(button, view.again);
        bindTap(button, { game: "ttt", target: cell });
        return button;
      });
      view.line = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      view.line.setAttribute("class", "bg-ttt-line");
      view.line.setAttribute("viewBox", "0 0 3 3");
      view.line.setAttribute("aria-hidden", "true");
      view.board.insertBefore(view.line, view.again);
    }

    // Four in a Row: the discs behind the frame, and a tall button over each
    // column.
    {
      const view = views.four;
      const { COLS } = RULES.four;
      view.discs = document.createElement("div");
      view.discs.className = "bg-discs";
      view.board.insertBefore(view.discs, view.again);
      view.board.insertAdjacentHTML("beforeend", fourFrame());
      view.board.append(view.again);
      view.columns = [...Array(COLS).keys()].map((col) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "bg-column";
        button.dataset.col = String(col);
        button.style.left = percent((FOUR_RIM + col) / (COLS + 2 * FOUR_RIM));
        button.style.width = percent(1 / (COLS + 2 * FOUR_RIM));
        button.style.height = percent((RULES.four.ROWS + 2 * FOUR_RIM) / 7);
        view.board.insertBefore(button, view.again);
        bindTap(button, { game: "four", target: col });
        return button;
      });
    }

    // Checkers: the board drawn once, a button on each dark square, the
    // pieces and the dots for where a picked-up piece may go.
    {
      const view = views.checkers;
      const { SIZE } = RULES.checkers;
      const whole = SIZE + 2 * CHECKERS_RIM;
      view.board.insertAdjacentHTML("afterbegin", checkersBoard());
      view.squares = new Map();
      for (let square = 0; square < SIZE * SIZE; square += 1) {
        if (!RULES.checkers.dark(square)) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "bg-square";
        button.dataset.square = String(square);
        button.style.left = percent((CHECKERS_RIM + RULES.checkers.colOf(square)) / whole);
        button.style.top = percent((CHECKERS_RIM + RULES.checkers.rowOf(square)) / whole);
        button.style.width = percent(1 / whole);
        button.style.height = percent(1 / whole);
        view.board.insertBefore(button, view.again);
        bindTap(button, { game: "checkers", target: square });
        view.squares.set(square, button);
      }
      view.pieces = document.createElement("div");
      view.pieces.className = "bg-pieces";
      view.board.insertBefore(view.pieces, view.again);
      view.dots = document.createElement("div");
      view.dots.className = "bg-dots";
      view.board.insertBefore(view.dots, view.again);
      view.byPlace = new Map();
    }

    // ---------- Layout ----------

    function layout() {
      const width = table.clientWidth;
      const height = table.clientHeight;
      if (!width || !height) return;
      const arranged = Layout.arrange(width, height);
      if (!arranged) return;
      geo = { width, height, ...arranged };
      table.dataset.plan = arranged.plan;
      table.dataset.strip = arranged.strip;
      GAMES.forEach((game) => {
        const spot = arranged.games[game];
        const view = views[game];
        const at = (element, box, from) => {
          element.style.left = `${box.x - from.x}px`;
          element.style.top = `${box.y - from.y}px`;
          element.style.width = `${box.w}px`;
          element.style.height = `${box.h}px`;
        };
        at(view.card, spot.card, { x: 0, y: 0 });
        at(view.board, spot.board, spot.card);
        at(view.strip, spot.strip, spot.card);
        view.strip.dataset.dir = spot.strip.dir;
        const cell = game === "ttt" ? spot.board.w / 3 : arranged.cell;
        view.card.style.setProperty("--cell", `${cell}px`);
      });
    }

    // ---------- Showing ----------

    function cpuTurn(game) {
      const { state, cpu } = games[game];
      return cpu && !state.over && state.turn === CPU_SIDE[game];
    }

    // Who a finished game was played against (see loadAll).
    const against = (game) => games[game].ended ?? games[game].cpu;

    // The checker that must jump on, picked up for the child; the computer's
    // is not, so no dots invite a tap it would ignore.
    function chainPick() {
      const { chain } = games.checkers.state;
      return chain !== null && !cpuTurn("checkers") ? chain : null;
    }

    // The card's outline, the computer switch and the end of the game.
    function showStatus(game) {
      const { state, cpu } = games[game];
      const view = views[game];
      view.card.dataset.turn = state.over ? "over" : state.turn;
      view.cpu.setAttribute("aria-pressed", String(cpu));
      view.cpu.setAttribute("aria-label", `Computer plays ${SIDE_NAMES[CPU_SIDE[game]]}`);
      view.cpu.classList.toggle("thinking", Boolean(thinking[game]));
      view.board.setAttribute("aria-label", `${NAMES[game]}: ${state.over ? outcome(game, state.over, against(game)).text : `${cpu && state.turn !== CPU_SIDE[game] ? "your" : `${SIDE_NAMES[state.turn]}'s`} turn`}`);
    }

    function showTtt() {
      const { state } = games.ttt;
      const view = views.ttt;
      state.board.forEach((mark, cell) => {
        const button = view.cells[cell];
        if ((button.dataset.mark || "") !== (mark || "")) {
          button.innerHTML = mark ? MARKS[mark] : "";
          if (mark) button.dataset.mark = mark;
          else delete button.dataset.mark;
        }
        button.setAttribute("aria-label", `Row ${Math.floor(cell / 3) + 1}, column ${(cell % 3) + 1}: ${mark ? SIDE_NAMES[mark] : "empty"}`);
      });
      const line = state.over?.line;
      if (line) {
        const [a, , c] = line.map((cell) => ({ x: (cell % 3) + 0.5, y: Math.floor(cell / 3) + 0.5 }));
        const dx = (c.x - a.x) * 0.16;
        const dy = (c.y - a.y) * 0.16;
        view.line.innerHTML = `<path d="M ${a.x - dx} ${a.y - dy} L ${c.x + dx} ${c.y + dy}" fill="none" stroke="#3B3560" stroke-width="0.2" stroke-linecap="round"/><path d="M ${a.x - dx} ${a.y - dy} L ${c.x + dx} ${c.y + dy}" fill="none" stroke="#FFD75E" stroke-width="0.11" stroke-linecap="round"/>`;
      } else view.line.innerHTML = "";
      view.line.classList.toggle("on", Boolean(line));
    }

    // Where a disc sits in its frame, as fractions of the board.
    function discPlace(row, col) {
      const { COLS, ROWS } = RULES.four;
      return {
        left: (FOUR_RIM + col + 0.08) / (COLS + 2 * FOUR_RIM),
        top: (FOUR_RIM + (ROWS - 1 - row) + 0.08) / 7,
      };
    }

    function makeDisc(side, row, col) {
      const disc = document.createElement("div");
      disc.className = "bg-disc";
      disc.dataset.side = side;
      const place = discPlace(row, col);
      disc.style.left = percent(place.left);
      disc.style.top = percent(place.top);
      disc.dataset.hole = String(RULES.four.hole(row, col));
      return disc;
    }

    function showFour() {
      const { state } = games.four;
      const view = views.four;
      view.discs.replaceChildren(...state.board.flatMap((side, index) => (side ? [makeDisc(side, Math.floor(index / RULES.four.COLS), index % RULES.four.COLS)] : [])));
      markFourLine();
      labelColumns();
    }

    function markFourLine() {
      const line = new Set(games.four.state.over?.line || []);
      views.four.discs.querySelectorAll(".bg-disc").forEach((disc) => disc.classList.toggle("won", line.has(Number(disc.dataset.hole))));
    }

    function labelColumns() {
      const { state } = games.four;
      views.four.columns.forEach((button, col) => {
        const full = RULES.four.landing(state.board, col) < 0;
        button.setAttribute("aria-label", `Column ${col + 1}${full ? ", full" : ""}`);
      });
    }

    function placePiece(element, square) {
      const whole = RULES.checkers.SIZE + 2 * CHECKERS_RIM;
      element.style.left = percent((CHECKERS_RIM + RULES.checkers.colOf(square) + 0.09) / whole);
      element.style.top = percent((CHECKERS_RIM + RULES.checkers.rowOf(square) + 0.09) / whole);
      element.dataset.square = String(square);
    }

    function makePiece(piece, square) {
      const element = document.createElement("div");
      element.className = "bg-piece";
      element.dataset.side = piece.side;
      element.innerHTML = CROWN;
      element.classList.toggle("king", piece.king);
      placePiece(element, square);
      return element;
    }

    function showCheckers() {
      const { state } = games.checkers;
      const view = views.checkers;
      view.byPlace = new Map();
      const elements = [];
      state.board.forEach((piece, square) => {
        if (!piece) return;
        const element = makePiece(piece, square);
        view.byPlace.set(square, element);
        elements.push(element);
      });
      view.pieces.replaceChildren(...elements);
      if (state.chain !== null) selected = chainPick();
      else if (selected !== null && !RULES.checkers.steps(state).some((step) => step.from === selected)) selected = null;
      showSelection();
      markCheckersWinner();
    }

    function markCheckersWinner() {
      const winner = games.checkers.state.over?.winner;
      views.checkers.byPlace.forEach((element) => element.classList.toggle("won", Boolean(winner) && element.dataset.side === winner));
    }

    // The piece picked up, and dots where it may go.
    function showSelection() {
      const view = views.checkers;
      const { state } = games.checkers;
      view.byPlace.forEach((element, square) => element.classList.toggle("lifted", square === selected));
      const targets = selected === null ? [] : RULES.checkers.steps(state).filter((step) => step.from === selected).map((step) => step.to);
      const whole = RULES.checkers.SIZE + 2 * CHECKERS_RIM;
      view.dots.replaceChildren(...targets.map((square) => {
        const dot = document.createElement("div");
        dot.className = "bg-dot";
        dot.style.left = percent((CHECKERS_RIM + RULES.checkers.colOf(square) + 0.5) / whole);
        dot.style.top = percent((CHECKERS_RIM + RULES.checkers.rowOf(square) + 0.5) / whole);
        dot.dataset.square = String(square);
        return dot;
      }));
      view.squares.forEach((button, square) => {
        const piece = state.board[square];
        button.setAttribute("aria-label", `Row ${RULES.checkers.rowOf(square) + 1}, column ${RULES.checkers.colOf(square) + 1}: ${piece ? `${SIDE_NAMES[piece.side]} ${piece.king ? "king" : "piece"}` : "empty"}${targets.includes(square) ? ", move here" : ""}`);
        button.setAttribute("aria-pressed", String(square === selected));
      });
    }

    function showAll(game) {
      if (game === "ttt") showTtt();
      else if (game === "four") showFour();
      else showCheckers();
      showStatus(game);
      showAgain(game, Boolean(games[game].state.over));
    }

    function showAgain(game, shown) {
      clearTimeout(againTimers[game]);
      againTimers[game] = null;
      const view = views[game];
      if (shown) {
        const line = outcome(game, games[game].state.over, against(game));
        view.again.querySelector(".bg-again-text").textContent = line.text;
        view.again.dataset.side = games[game].state.over.winner || "tie";
        view.again.setAttribute("aria-label", `${line.text} Play again`);
      }
      view.again.hidden = !shown;
    }

    // ---------- Moves ----------

    const still = () => reducedMotion();

    // A move made, by the child or the computer: the new game, shown with
    // its move animated, saved, and the computer's turn set going.
    function apply(game, next) {
      const before = games[game].state;
      games[game] = { ...games[game], state: next, ended: next.over ? games[game].cpu : null };
      persist();
      note(`${game} ${JSON.stringify(next.moves[next.moves.length - 1])}`);
      if (game === "ttt") {
        showTtt();
        const cell = next.moves[next.moves.length - 1];
        const mark = views.ttt.cells[cell].firstElementChild;
        if (mark && !still()) mark.animate([{ transform: "scale(0.4)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: 0.7 }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
        sound.mark(before.turn);
      } else if (game === "four") {
        dropDisc(next.last);
        labelColumns();
      } else {
        slidePiece(before, next);
      }
      showStatus(game);
      if (next.over) ended(game);
      else think(game);
    }

    function dropDisc(last) {
      const view = views.four;
      const disc = makeDisc(last.side, last.row, last.col);
      view.discs.append(disc);
      const falls = (RULES.four.ROWS - last.row) / RULES.four.ROWS;
      const time = Math.round(DROP_MS * Math.sqrt(falls));
      sound.drop(time / 1000);
      if (still() || !geo) return;
      // From above the frame's top to its hole.
      const from = -(RULES.four.ROWS - last.row + 0.4) * geo.cell;
      disc.animate([
        { transform: `translateY(${from}px)`, easing: "cubic-bezier(0.55, 0, 1, 0.6)" },
        { transform: "translateY(0)", offset: 0.82, easing: "ease-out" },
        { transform: `translateY(${-0.12 * geo.cell}px)`, offset: 0.91, easing: "ease-in" },
        { transform: "translateY(0)" },
      ], { duration: Math.round(time / 0.82) });
    }

    function slidePiece(before, next) {
      const view = views.checkers;
      const { from, to, over, crowned } = next.last;
      const element = view.byPlace.get(from);
      const cell = geo?.cell;
      view.byPlace.delete(from);
      if (element) {
        placePiece(element, to);
        element.classList.toggle("king", next.board[to].king);
        view.byPlace.set(to, element);
        if (!still() && cell) {
          const dx = (RULES.checkers.colOf(from) - RULES.checkers.colOf(to)) * cell;
          const dy = (RULES.checkers.rowOf(from) - RULES.checkers.rowOf(to)) * cell;
          const time = over === null ? SLIDE_MS : SLIDE_MS * 1.5;
          element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], { duration: time, easing: "ease-in-out" });
        }
      }
      if (over !== null) {
        const taken = view.byPlace.get(over);
        view.byPlace.delete(over);
        if (taken) {
          if (still()) taken.remove();
          else {
            const fade = taken.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0.2)", opacity: 0 }], { duration: 260, delay: SLIDE_MS * 0.8, fill: "forwards" });
            fade.onfinish = () => taken.remove();
            fade.oncancel = () => taken.remove();
          }
        }
        sound.take();
      } else sound.slide();
      if (crowned) sound.crown();
      selected = chainPick();
      showSelection();
      markCheckersWinner();
    }

    // A game over: its line glows, the winner is said and, a moment later,
    // "Play again" comes up.
    function ended(game) {
      const { state } = games[game];
      if (game === "four") markFourLine();
      const line = outcome(game, state.over, against(game));
      // The computer's win is soft, not the child's fanfare.
      if (!state.over.winner) sound.tie();
      else if (against(game) && state.over.winner === CPU_SIDE[game]) sound.lose();
      else sound.win();
      sound.line(line.id, 0.25);
      note(`${game} over: ${line.id}`);
      clearTimeout(againTimers[game]);
      againTimers[game] = setTimeout(() => showAgain(game, true), AGAIN_AFTER_MS / pace);
    }

    // The computer's turn: it thinks, then moves.
    function think(game) {
      clearTimeout(thinking[game]);
      thinking[game] = null;
      if (active && cpuTurn(game)) {
        const chain = game === "checkers" && games.checkers.state.chain !== null;
        thinking[game] = setTimeout(() => {
          thinking[game] = null;
          cpuMove(game);
        }, (chain ? CHAIN_MS : THINK_MS) / pace);
      }
      showStatus(game);
    }

    function cpuMove(game) {
      if (!active || !cpuTurn(game)) return;
      const { state } = games[game];
      const rules = RULES[game];
      const tryMove = (move) => (move === undefined || move === null ? null : game === "checkers" ? rules.play(state, move[0], move[1]) : rules.play(state, move));
      const next = tryMove(rigged[game].shift()) || tryMove(rules.cpu(state, random));
      if (!next) return;
      movedAt[game] = performance.now();
      apply(game, next);
    }

    // ---------- Taps (from app.js's tile taps) ----------

    function tap(game, target) {
      if (!active || !games[game]) return false;
      if (target === "cpu") return toggleCpu(game);
      if (target === "again") return startOver(game, "again");
      const { state } = games[game];
      if (state.over || cpuTurn(game)) return false;
      if (performance.now() - (movedAt[game] ?? -Infinity) < SETTLE_MS) return false;
      if (game === "checkers") return tapSquare(target);
      const next = RULES[game].play(state, target);
      if (!next) {
        nope(game, target);
        return false;
      }
      apply(game, next);
      return true;
    }

    // A tap that cannot be played: the filled square's mark, or the full
    // column's discs, give a little shake.
    function nope(game, target) {
      const elements = game === "ttt"
        ? [views.ttt.cells[target]]
        : [...views.four.discs.children].filter((disc) => Number(disc.dataset.hole) % RULES.four.COLS === target);
      sound.nope();
      if (!still()) elements.forEach((element) => element.animate([{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }], { duration: 220 }));
    }

    function tapSquare(square) {
      const { state } = games.checkers;
      const steps = RULES.checkers.steps(state);
      if (selected !== null) {
        const step = steps.find((one) => one.from === selected && one.to === square);
        if (step) {
          apply("checkers", RULES.checkers.play(state, step.from, step.to));
          return true;
        }
      }
      const piece = state.board[square];
      if (piece && piece.side === state.turn) {
        if (steps.some((step) => step.from === square)) {
          selected = square;
          sound.pick();
          showSelection();
          return true;
        }
        // This piece cannot go now: the ones that can give a little hop.
        hint(RULES.checkers.movable(state));
        return false;
      }
      if (state.chain === null && selected !== null) {
        selected = null;
        showSelection();
      }
      return false;
    }

    function hint(squares) {
      sound.nope();
      if (still() || !geo) return;
      squares.forEach((square) => {
        views.checkers.byPlace.get(square)?.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-0.18 * geo.cell}px)` }, { transform: "translateY(0)" }], { duration: 360, easing: "ease-in-out" });
      });
    }

    function toggleCpu(game) {
      games[game] = { ...games[game], cpu: !games[game].cpu };
      persist();
      sound.toggle(games[game].cpu);
      note(`${game} computer ${games[game].cpu ? "on" : "off"}`);
      // A finished game keeps its "Play again" and who won.
      if (game === "checkers") {
        if (cpuTurn(game)) selected = null;
        else if (games.checkers.state.chain !== null) selected = chainPick();
        showSelection();
      }
      think(game);
      return true;
    }

    // A fresh game of the same kind, the computer switch kept.
    function startOver(game, how) {
      if (how === "again" && !games[game].state.over) return false;
      clearTimeout(thinking[game]);
      thinking[game] = null;
      games[game] = { ...games[game], state: RULES[game].fresh(), ended: null };
      delete movedAt[game];
      if (game === "checkers") selected = null;
      persist();
      sound.reset();
      note(`${game} ${how}`);
      showAll(game);
      if (!still()) views[game].board.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
      think(game);
      return true;
    }

    // ---------- Reset: held for a second ----------

    // A fingertip held on the reset button for a second starts that game
    // again; a quick tap, a palm or a slide off does nothing. Keys: Enter
    // asks, Enter again within four seconds does it.
    function bindReset(game, button) {
      // A fingertip held for a second flattens, so during the hold only a
      // palm-sized contact lets go.
      const holdLimits = touchLimits && { ...touchLimits, maxMajor: touchLimits.maxMajor * 1.5, maxArea: touchLimits.maxArea * 2 };
      let timer = null;
      let pointer = null;
      let askTimer = null;
      const stop = () => {
        clearTimeout(timer);
        clearTimeout(askTimer);
        timer = null;
        askTimer = null;
        pointer = null;
        button.classList.remove("holding", "confirming");
        button.setAttribute("aria-label", `Hold to start ${NAMES[game]} again`);
      };
      views[game].stopReset = stop;
      button.addEventListener("pointerdown", (event) => {
        if (!active) return;
        event.preventDefault();
        if (pointer !== null) {
          stop();
          return;
        }
        if (touchLimits && TouchIntent.looksLikeBroadContact(TouchIntent.beginCandidate(event), touchLimits)) return;
        pointer = event.pointerId;
        try { button.setPointerCapture(event.pointerId); } catch (_) { /* Released with the hold. */ }
        button.classList.add("holding");
        timer = setTimeout(() => {
          stop();
          startOver(game, "reset");
        }, RESET_HOLD_MS);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => button.addEventListener(type, (event) => {
        if (event.pointerId === pointer) stop();
      }));
      button.addEventListener("pointermove", (event) => {
        if (event.pointerId !== pointer) return;
        const box = button.getBoundingClientRect();
        const off = event.clientX < box.left - 12 || event.clientX > box.right + 12 || event.clientY < box.top - 12 || event.clientY > box.bottom + 12;
        if (off || (holdLimits && TouchIntent.looksLikeBroadContact(TouchIntent.beginCandidate(event), holdLimits))) stop();
      });
      button.addEventListener("click", (event) => {
        event.preventDefault();
        if (event.detail !== 0 || !active) return;
        if (button.classList.contains("confirming")) {
          stop();
          startOver(game, "reset");
          return;
        }
        button.classList.add("confirming");
        button.setAttribute("aria-label", `Press again to start ${NAMES[game]} again`);
        clearTimeout(askTimer);
        askTimer = setTimeout(stop, 4000);
      });
    }

    // ---------- Life ----------

    function activate() {
      if (active) return;
      active = true;
      layout();
      GAMES.forEach((game) => {
        showAll(game);
        think(game);
      });
    }

    // Leaving the tab, a dim or a break: the computer stops thinking (it
    // picks up again on return) and a held reset is let go.
    function deactivate() {
      if (!active) return;
      active = false;
      GAMES.forEach((game) => {
        clearTimeout(thinking[game]);
        thinking[game] = null;
        clearTimeout(againTimers[game]);
        againTimers[game] = null;
        views[game].stopReset?.();
        showStatus(game);
      });
      sound.stop();
    }

    function resize() {
      if (active) layout();
    }

    GAMES.forEach((game) => showAll(game));

    function box(element) {
      const at = element.getBoundingClientRect();
      const origin = table.getBoundingClientRect();
      return { left: at.left - origin.left, top: at.top - origin.top, right: at.right - origin.left, bottom: at.bottom - origin.top, width: at.width, height: at.height };
    }

    function debug() {
      return {
        active,
        layout: geo && { plan: geo.plan, strip: geo.strip, cell: geo.cell, ttt: geo.ttt, width: geo.width, height: geo.height },
        games: Object.fromEntries(GAMES.map((game) => {
          const { state, cpu } = games[game];
          return [game, {
            moves: JSON.parse(JSON.stringify(state.moves)),
            turn: state.turn,
            over: state.over ? { winner: state.over.winner, line: state.over.line || null } : null,
            cpu,
            thinking: Boolean(thinking[game]),
            again: !views[game].again.hidden,
            chain: game === "checkers" ? state.chain : null,
            selected: game === "checkers" ? selected : null,
            dots: game === "checkers" ? [...views.checkers.dots.children].map((dot) => Number(dot.dataset.square)) : null,
            board: game === "checkers" ? state.board.map((piece) => (piece ? `${piece.side[0]}${piece.king ? "K" : ""}` : "")) : state.board.slice(),
            boxes: { card: box(views[game].card), board: box(views[game].board), strip: box(views[game].strip), cpu: box(views[game].cpu), reset: box(views[game].reset) },
          }];
        })),
        log: log.slice(),
      };
    }

    // Test hooks: "pace" makes the computer's pauses that much shorter;
    // "rig" { game, moves } sets the computer's next moves; "set" { game,
    // moves, cpu } puts a game in the position those moves make.
    function check(name, value) {
      if (name === "pace") pace = value;
      else if (name === "rig") rigged[value.game] = value.moves.slice();
      else if (name === "set") {
        const { game } = value;
        clearTimeout(thinking[game]);
        thinking[game] = null;
        const state = RULES[game].load({ version: RULES[game].VERSION, moves: value.moves });
        const cpu = value.cpu ?? games[game].cpu;
        games[game] = { state, cpu, ended: state.over ? cpu : null };
        delete movedAt[game];
        if (game === "checkers") selected = null;
        persist();
        showAll(game);
        if (active) think(game);
      }
      return debug();
    }

    return { activate, deactivate, resize, tap, debug, check, get active() { return active; } };
  }

  return { create, outcome, loadAll, serializeAll, GAMES, LINES, CPU_SIDE, THINK_MS, CHAIN_MS, AGAIN_AFTER_MS, RESET_HOLD_MS, SETTLE_MS, VERSION };
})();
if (typeof module !== "undefined") module.exports = BoardGames;
