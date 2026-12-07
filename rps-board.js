"use strict";

// The Rock, Paper, Scissors tab. Two hands face each other across a table:
// the child's coming up from the bottom (blue sleeve) and mine coming down
// from the top (orange sleeve). On a wide stage they come from the sides,
// the child's from the right, beside the buttons on a sideways phone. The child taps Rock, Paper or Scissors; my hand's shape is picked
// at random at the same moment. Both fists shake to "Rock! Paper!
// Scissors!" and on "Shoot!" each hand opens into its shape. Then the
// winner shows how it wins: the scissors reach over and snip the paper's
// fingers (scraps of paper fall), the rock winds up and bonks the
// scissors' fingers flat, or the paper reaches over the rock and wraps it
// up. Then the round's winner gets a star; two stars win the match (two
// out of three; a round
// where both show the same shape is played again), and each side's matches
// won are counted beside its arm and saved on this device.
//
// rps-game.js has the rules and rps-art.js draws the hands. The hands are
// SVG drawn once; each is its own layer and only ever moves by translation,
// so the shaking costs no drawing. Everything a round does is decided when
// the shape is tapped, and its sounds are all scheduled then, so the words
// stay on the beat even if the page is busy.
const RpsBoard = (() => {
  // In the page these are the other scripts' globals; node's tests load
  // them.
  const Art = typeof RpsArt !== "undefined" ? RpsArt : require("./rps-art.js");
  const Game = typeof RpsGame !== "undefined" ? RpsGame : require("./rps-game.js");
  const SIDES = ["you", "me"];
  // A shake of the fists to each word of the count, a beat apart (100 a
  // minute, an easy pace for a small child); the hands open on the fourth
  // word. A word that runs past its beat fades out as the next one starts.
  const BEAT_MS = 600;
  // Each word starts a little before its beat, so its loudest part (about
  // 0.1 to 0.2 s in) lands on it.
  const VOICE_LEAD_MS = 100;
  // After the hands open: who won the round, then a new round may start
  // (NEXT_MS after the round's last line starts: "Same! Go again!", 1.03 s,
  // the longest). A round someone won shows how first: a moment to see both
  // shapes, then the winner's action, then the result.
  const RESULT_MS = 450;
  const SEE_MS = 400;
  const ACT_MS = 1300;
  const NEXT_MS = 1100;
  // A round someone won is said in two lines: how, with the result ("Rock
  // beats scissors!", at most 1.25 s), then who won, this long after it
  // ("You win!" or "I win!", or the game's line when the round wins it).
  const SAY_WHO_MS = 1450;
  // A round that wins the match: the cheer (after a moment to see the
  // hands, the star and the winner's hop, and to hear how), and how long it
  // stays (after its line, "You won the game!", 1.19 s).
  const CHEER_MS = SAY_WHO_MS;
  const CHEER_FOR_MS = 2200;
  // How far a hand pulls back on each shake, in hand lengths.
  const LIFT = 0.24;
  // How far the hands push forward as they open, the round's winner hops
  // forward and its loser draws back, in shakes; and how far (drawing units)
  // both shake side to side for the same shape.
  const PUSH = 0.14;
  const HOP = 0.2;
  const DRAW_BACK = 0.32;
  const WOBBLE = 9;
  // From the fingertips' furthest reach to the cuff, in drawing units.
  const HAND = Art.CUFF - Art.REACH;
  // How wide the widest hand (paper, with its thumb) is.
  const HAND_WIDE = 162;

  // The winner's action, in drawing units (rps-art.js) past the gap between
  // the hands at rest. Scissors: in until their tips are 30 units past the
  // paper's fingertips, so its ring finger is between the blades, then
  // three snips. Rock: back for a wind-up, then onto the scissors'
  // fingertips, which bend flat, and on onto the bent fingers. Paper: over
  // the rock until its palm is on the rock's knuckles and its fingers,
  // curled round, reach the rock's cuff. Times are ms into the action.
  const SNIP_REACH = 74;
  const SNIP_IN_MS = 300;
  const SNIPS = [300, 540, 780];
  const SNIP_SHUT_MS = 120;
  const FLINCH = 6;
  const FLINCH_MS = 150;
  const WIND_UP = 40;
  const WIND_MS = 300;
  const BONK_AT = 480;
  // How far a look reaches forward of the furthest fingertip's place, in
  // drawing units: the rock's knuckles land 2 units into the scissors'
  // fingertips, then 2 into the bent fingers.
  const front = (look) => Art.bounds(look)[1] - Art.REACH;
  const BONK_REACH = front("rock") + front("scissors") + 2;
  const PRESS_REACH = front("rock") + front("scissors-bent") + 2;
  const PRESS_MS = 110;
  const WRAP_REACH = 230;
  const WRAP_IN_MS = 450;
  const WRAP_LOOK_AT = 330;
  const WRAP_SOUND_AT = 400;
  const WIGGLE = 4;
  // Each action lets go at this point and is back at rest a moment before
  // its end, so the star and the word come to a still table.
  const LET_GO = 1000;
  const BACK_BY = 1200;
  // The moments of each action that make a sound and leave a mark.
  const ACTION_EVENTS = {
    scissors: SNIPS.map((at) => [at, "snip"]),
    rock: [[BONK_AT, "bonk"]],
    paper: [[WRAP_SOUND_AT, "wrap"]],
  };

  // Every pose a round puts a hand in, as [shape, back, sideways]: fists
  // from rest to the top of a shake, then each shape pushed forward as it
  // opens, hopping, at rest, drawn back, and shaking side to side.
  const POSES = [
    ["rock", 0.5, 0],
    ["rock", 1, 0],
    ...Game.SHAPES.flatMap((shape) => [
      [shape, -HOP, 0],
      [shape, -PUSH, 0],
      [shape, 0, 0],
      [shape, DRAW_BACK, 0],
      [shape, 0, -WOBBLE],
      [shape, 0, WOBBLE],
    ]),
  ];
  // How clear of the stars and cups a hand stays, in px.
  const CORNER_CLEAR = 2;

  const easeOut = (a) => 1 - (1 - a) ** 2;
  const easeInOut = (a) => (a < 0.5 ? 2 * a * a : 1 - ((2 - 2 * a) ** 2) / 2);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const lerp = (a, b, u) => a + (b - a) * u;

  // The winner's action `since` ms in, with the hands `gap` drawing units
  // apart at rest: how far each hand is ahead of its rest (drawing units;
  // negative is back), how far it is moved sideways (drawing units), and
  // the look it shows (null: its shape). `kind` is the winner's shape.
  // After the action the loser keeps its look (bent scissors stay bent).
  function actionPose(kind, since, gap) {
    const winner = { ahead: 0, sideways: 0, look: null };
    const loser = { ahead: 0, sideways: 0, look: null };
    const after = since >= ACT_MS;
    // Out to `full` by `inMs`, held, and back by the end.
    const reach = (full, inMs, ease) => {
      if (since <= 0 || after) return 0;
      if (since < inMs) return full * ease(since / inMs);
      if (since < LET_GO) return full;
      return full * (1 - easeInOut(Math.min(1, (since - LET_GO) / (BACK_BY - LET_GO))));
    };
    if (kind === "scissors") {
      winner.ahead = reach(gap + SNIP_REACH, SNIP_IN_MS, easeOut);
      if (!after && SNIPS.some((at) => since >= at && since < at + SNIP_SHUT_MS)) winner.look = "scissors-shut";
      // The paper flinches back at each snip.
      const snipped = SNIPS.filter((at) => since >= at).at(-1);
      if (!after && snipped !== undefined && since - snipped < FLINCH_MS) loser.ahead = -FLINCH * (1 - (since - snipped) / FLINCH_MS);
    } else if (kind === "rock") {
      const hit = gap + BONK_REACH;
      const press = gap + PRESS_REACH;
      if (since <= 0 || after) winner.ahead = 0;
      else if (since < WIND_MS) winner.ahead = -WIND_UP * easeOut(since / WIND_MS);
      else if (since < BONK_AT) winner.ahead = lerp(-WIND_UP, hit, ((since - WIND_MS) / (BONK_AT - WIND_MS)) ** 2);
      else if (since < BONK_AT + PRESS_MS) winner.ahead = lerp(hit, press, easeOut((since - BONK_AT) / PRESS_MS));
      else if (since < LET_GO) winner.ahead = press;
      else winner.ahead = press * (1 - easeInOut(Math.min(1, (since - LET_GO) / (BACK_BY - LET_GO))));
      if (since >= BONK_AT) {
        loser.look = "scissors-bent";
        // A shudder as the rock lands.
        const shake = since - BONK_AT;
        if (shake < 200) loser.sideways = 3 * Math.sin((2 * Math.PI * shake) / 66) * (1 - shake / 200);
      }
    } else if (kind === "paper") {
      winner.ahead = reach(gap + WRAP_REACH, WRAP_IN_MS, easeInOut);
      if (since >= WRAP_LOOK_AT && since < LET_GO) winner.look = "paper-wrap";
      // The rock wriggles underneath.
      if (since >= WRAP_IN_MS && since < LET_GO) loser.sideways = WIGGLE * Math.sin((2 * Math.PI * 5 * (since - WRAP_IN_MS)) / 1000);
    }
    return { winner, loser };
  }

  // Poses the actions put a hand in, sampled, as POSES are, for hands `gap`
  // drawing units apart at rest.
  function actionPoses(gap) {
    const out = [];
    for (const kind of Game.SHAPES) {
      for (let since = 0; since <= ACT_MS; since += 50) {
        const { winner, loser } = actionPose(kind, since, gap);
        out.push([winner.look || kind, -winner.ahead / (LIFT * HAND), winner.sideways]);
        out.push([loser.look || Game.BEATS[kind], -loser.ahead / (LIFT * HAND), loser.sideways]);
      }
    }
    return out;
  }

  // How far back a fist is during the count, 0 (down, at rest) to 1 (up).
  // Each shake rises for the first 55% of its beat and falls onto the beat.
  function lift(t, beat) {
    const reveal = beat * 4;
    if (t <= 0 || t >= reveal) return 0;
    const shake = Math.floor(t / beat);
    const u = (t - shake * beat) / beat;
    if (u < 0.55) return easeOut(u / 0.55);
    const a = (u - 0.55) / 0.45;
    return 1 - a * a;
  }

  function create({ screen, sound, load, save, reducedMotion = () => false, random = Math.random }) {
    const stage = screen.querySelector(".rps-stage");
    const choices = [...screen.querySelectorAll("[data-rps-shape]")];
    choices.forEach((button) => { button.querySelector(".rps-choice-art").innerHTML = Art.icon(button.dataset.rpsShape); });
    const hands = {};
    const scores = {};
    const stars = {};
    const totals = {};
    SIDES.forEach((side) => {
      const hand = document.createElement("div");
      hand.className = "rps-hand";
      hand.dataset.side = side;
      hand.dataset.shape = "rock";
      hand.dataset.look = "rock";
      hand.innerHTML = `<div class="rps-turn">${Art.arm(side)}</div>`;
      stage.prepend(hand);
      hands[side] = hand;
      scores[side] = stage.querySelector(`.rps-score[data-side="${side}"]`);
      stars[side] = [...scores[side].querySelectorAll(".rps-star")];
      totals[side] = stage.querySelector(`.rps-total[data-side="${side}"]`);
    });
    const word = stage.querySelector(".rps-word");
    const cheer = stage.querySelector(".rps-cheer");
    const cheerText = cheer.querySelector(".rps-cheer-text");

    let state = Game.fresh();
    try { state = Game.load(load?.()); } catch (_) { /* A bad save starts fresh. */ }
    let active = false;
    let frame = 0;
    let frames = 0;
    // The round being played: its shapes, its result and its moments.
    let round = null;
    let rounds = 0;
    // Stars as shown, which catch up with the state when a round's result
    // is shown.
    let shown = { ...state.match };
    let playedThisVisit = false;
    let geo = null;
    // Test hooks: the next shape my hand shows, and how fast time runs.
    let rigged = null;
    let pace = 1;
    // The round time the hands were last placed for, for the checks.
    let drawn = null;
    const log = [];
    const note = (what) => {
      log.push({ at: round ? Math.round(performance.now() - round.t0) : null, what });
      if (log.length > 60) log.shift();
    };

    // ---------- Layout ----------

    // Upright, the hands come from the top and the bottom; on a wide stage,
    // from the sides. Each hand's fingertips at their furthest stop a little
    // short of the middle, leaving a gap for the round's word.
    function layout() {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      const across = width > height * 1.15;
      const along = across ? width : height;
      const cross = across ? height : width;
      // The hand and some sleeve fit in its half; it is no wider than the
      // stage lets it be.
      const fit = (gap) => clamp(Math.min(((along - gap) / 2) / (HAND + 60), (cross * 0.78) / HAND_WIDE), 0.3, 1.35);
      let gap = clamp(along * 0.09, 40, 90);
      let scale = fit(gap);
      if (!across) {
        // Upright, the round's word fits in the gap, even while the winner
        // hops toward it. Its height follows its font size in the
        // stylesheet: clamp(1.15rem, 6.5cqmin, 2.2rem), line height 1.1,
        // and 7 px of padding and border above and below.
        const wordHeight = clamp(Math.min(width, height) * 0.065, 18.4, 35.2) * 1.1 + 14;
        const hop = HOP * LIFT * HAND * scale;
        gap = Math.max(gap, wordHeight + 2 * (hop + 6));
        scale = fit(gap);
      }
      const middle = { x: width / 2, y: height / 2 };
      const anchors = across
        ? { you: { x: middle.x + gap / 2, y: middle.y, turn: -90, back: { x: 1, y: 0 } }, me: { x: middle.x - gap / 2, y: middle.y, turn: 90, back: { x: -1, y: 0 } } }
        : { you: { x: middle.x, y: middle.y + gap / 2, turn: 0, back: { x: 0, y: 1 } }, me: { x: middle.x, y: middle.y - gap / 2, turn: 180, back: { x: 0, y: -1 } } };
      stage.dataset.layout = across ? "across" : "upright";
      // The stars and cups sit in the corners. On a small table a hand can
      // reach one, so there it is made just small enough to stay clear of
      // them in every pose a round puts it in.
      const corners = [...stage.querySelectorAll(".rps-score, .rps-total")].map(laidOut);
      const clear = (size) => {
        const poses = [...POSES, ...actionPoses(gap / size)];
        return SIDES.every((side) => poses.every(([shape, back, sideways]) => {
          const at = drawingToTable(anchors[side], size, back, sideways);
          return corners.every((corner) => Art.clearance(shape, at, size, corner) > CORNER_CLEAR);
        }));
      };
      if (!clear(scale)) {
        let low = 0.3;
        let high = scale;
        for (let step = 0; step < 10; step += 1) {
          const size = (low + high) / 2;
          if (clear(size)) low = size;
          else high = size;
        }
        scale = low;
      }
      geo = { width, height, across, gap, scale, anchors, lift: LIFT * HAND * scale, middle };
      SIDES.forEach((side) => {
        const hand = hands[side];
        const anchor = anchors[side];
        hand.style.width = `${Art.WIDTH * scale}px`;
        hand.style.height = `${Art.HEIGHT * scale}px`;
        const turn = hand.firstElementChild;
        turn.style.transformOrigin = `${100 * scale}px ${Art.REACH * scale}px`;
        turn.style.transform = anchor.turn ? `rotate(${anchor.turn}deg)` : "";
      });
      // The round's word sits in the gap between the hands upright. Across,
      // the gap is too narrow, so it goes along the top edge between the
      // stars, clear of the fingers.
      word.style.left = `${middle.x}px`;
      placeWord();
      render(round ? (performance.now() - round.t0) * pace : null);
    }

    // An element's box on the table, in the px the hands are placed in.
    function inTable(element) {
      const box = element.getBoundingClientRect();
      const origin = stage.getBoundingClientRect();
      const left = box.left - origin.left - stage.clientLeft;
      const top = box.top - origin.top - stage.clientTop;
      return { left, top, right: left + box.width, bottom: top + box.height };
    }

    // An element's box on the table as laid out, leaving out any pop it is
    // in the middle of.
    function laidOut(element) {
      const left = element.offsetLeft;
      const top = element.offsetTop;
      return { left, top, right: left + element.offsetWidth, bottom: top + element.offsetHeight };
    }

    // Where a point of the drawing lands on the table, for a hand at this
    // anchor and scale, `back` shakes back and `sideways` drawing units
    // across (as place() puts it).
    function drawingToTable(anchor, scale, back, sideways) {
      const along = back * LIFT * HAND * scale;
      const x0 = anchor.x + anchor.back.x * along + anchor.back.y * sideways * scale;
      const y0 = anchor.y + anchor.back.y * along + anchor.back.x * sideways * scale;
      const angle = (anchor.turn * Math.PI) / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return (u, v) => {
        const x = (u - 100) * scale;
        const y = (v - Art.REACH) * scale;
        return [x0 + x * cos - y * sin, y0 + x * sin + y * cos];
      };
    }

    // ---------- Drawing ----------

    function placeWord() {
      if (!geo) return;
      const top = geo.across ? 8 + (word.offsetHeight || 40) / 2 : geo.middle.y;
      word.style.top = `${top}px`;
    }

    // Where a hand is: its anchor, moved back along its arm by `back` hand
    // lengths (negative is forward), and sideways by `side` pixels.
    function place(side, back, sideways = 0) {
      const anchor = geo.anchors[side];
      const s = geo.scale;
      const along = back * geo.lift;
      const x = anchor.x - 100 * s + anchor.back.x * along + anchor.back.y * sideways;
      const y = anchor.y - Art.REACH * s + anchor.back.y * along + anchor.back.x * sideways;
      hands[side].style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    }

    function showShape(side, shape) {
      if (hands[side].dataset.shape !== shape) hands[side].dataset.shape = shape;
      showLook(side, null);
    }

    // A look in place of the hand's shape for a moment (null: its shape).
    function showLook(side, look) {
      const want = look || hands[side].dataset.shape;
      if (hands[side].dataset.look !== want) hands[side].dataset.look = want;
    }

    // The winner's hand goes over the loser's for its action.
    function stack(winner) {
      SIDES.forEach((side) => hands[side].classList.toggle("acting", side === winner));
    }

    // ---------- How the round was won ----------

    const SCRAP = '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M2 2 L18 5 L8 14 Z" fill="#FFFDF7" stroke="#3B3560" stroke-width="2" stroke-linejoin="round"/></svg>';
    const BURST = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0 -46 L11 -16 L42 -22 L20 2 L38 30 L6 20 L-8 46 L-14 16 L-44 22 L-22 -2 L-36 -32 L-6 -18 Z" fill="#FFD54A" stroke="#3B3560" stroke-width="5" stroke-linejoin="round"/></svg>';

    // A mark on the table at [x, y] px that plays its animation once and
    // goes.
    function effect(kind, [x, y], html, vars) {
      const element = document.createElement("span");
      element.className = `rps-fx ${kind}`;
      element.innerHTML = html;
      element.style.left = `${x.toFixed(1)}px`;
      element.style.top = `${y.toFixed(1)}px`;
      Object.entries(vars).forEach(([name, value]) => element.style.setProperty(name, value));
      element.addEventListener("animationend", () => element.remove());
      stage.append(element);
    }

    function clearEffects() {
      stage.querySelectorAll(".rps-fx").forEach((element) => element.remove());
    }

    // Where a point of a hand's drawing is on the table, `ms` into the
    // round's action.
    function actionPoint(ms, x, y) {
      const { kind, winner } = round.action;
      const pose = actionPose(kind, ms, geo.gap / geo.scale).winner;
      return drawingToTable(geo.anchors[winner], geo.scale, -pose.ahead / (LIFT * HAND), pose.sideways)(x, y);
    }

    // A snip drops scraps of paper from between the blades; the rock's bonk
    // shows a star where it lands.
    function mark(what, ms) {
      const s = geo.scale;
      if (what === "snip") {
        const at = actionPoint(ms, 88, 74);
        for (let index = 0; index < 3; index += 1) {
          const way = index - 1 + (random() - 0.5) * 0.6;
          effect("rps-scrap", at, SCRAP, {
            "--size": `${Math.max(10, 17 * s).toFixed(1)}px`,
            "--dx": `${(way * 34 * s).toFixed(1)}px`,
            "--dy": `${((50 + random() * 40) * s).toFixed(1)}px`,
            "--spin": `${Math.round((random() - 0.5) * 420)}deg`,
          });
        }
      } else if (what === "bonk") {
        // Where the rock's knuckles come to rest on the bent fingers.
        effect("rps-bonk", actionPoint(ms + PRESS_MS, 100, 112), BURST, { "--size": `${Math.max(36, 74 * s).toFixed(1)}px` });
      }
    }

    function showStars() {
      SIDES.forEach((side) => {
        stars[side].forEach((star, index) => star.classList.toggle("on", index < shown[side]));
        scores[side].setAttribute("aria-label", `${side === "you" ? "Your" : "My"} stars: ${shown[side]} of ${Game.TO_WIN}`);
      });
    }

    function showTotals() {
      SIDES.forEach((side) => {
        totals[side].querySelector("output").textContent = String(state.totals[side]);
      });
    }

    // Each hand's pose at time t of the round (null: at rest).
    function render(t) {
      if (!geo) return;
      drawn = t;
      const still = reducedMotion();
      if (t === null || !round) {
        SIDES.forEach((side) => place(side, 0));
        return;
      }
      const { times, result, action } = round;
      SIDES.forEach((side) => {
        let back = still ? 0 : lift(t, times.beat);
        let sideways = 0;
        let look = null;
        if (!still && t >= times.reveal) {
          // The hands open with a little push forward.
          const opened = t - times.reveal;
          back = opened < 180 ? -PUSH * Math.sin((Math.PI * opened) / 180) : 0;
          // Then the winner shows how it wins.
          if (action && t >= times.act) {
            const pose = actionPose(action.kind, t - times.act, geo.gap / geo.scale)[side === action.winner ? "winner" : "loser"];
            back = -pose.ahead / (LIFT * HAND);
            sideways = pose.sideways * geo.scale;
            look = pose.look;
          }
          const since = t - times.result;
          if (since >= 0) {
            if (result.round === "same") {
              // Both shake their heads: a side to side wobble.
              if (since < 600) sideways = WOBBLE * geo.scale * Math.sin((2 * Math.PI * 3 * since) / 600) * (1 - since / 600);
            } else if (result.round === side) {
              // The winner hops twice.
              if (since < 600) back = -HOP * Math.abs(Math.sin((2 * Math.PI * since) / 600));
            } else {
              // The loser draws back a little.
              back = DRAW_BACK * easeOut(Math.min(1, since / 300));
            }
          }
        }
        place(side, back, sideways);
        if (t >= times.reveal) showLook(side, look);
      });
    }

    function frameLoop(now) {
      frame = 0;
      if (!active) return;
      frames += 1;
      const t = round ? (now - round.t0) * pace : null;
      if (round) advance(t);
      render(round ? t : null);
      if (round) frame = requestAnimationFrame(frameLoop);
    }

    function wake() {
      if (active && !frame) frame = requestAnimationFrame(frameLoop);
    }

    // ---------- A round ----------

    function setReady(ready) {
      choices.forEach((button) => {
        button.setAttribute("aria-disabled", String(!ready));
        button.classList.toggle("waiting", !ready && button.dataset.rpsShape !== round?.you);
        button.classList.toggle("chosen", !ready && button.dataset.rpsShape === round?.you);
        // Before the first go of a visit, the buttons breathe.
        button.classList.toggle("wanted", ready && !playedThisVisit);
      });
      screen.classList.toggle("rps-playing", !ready);
    }

    // Starts a round with this shape; false if one is still being played.
    function choose(you) {
      if (!active || round || !geo || !Game.SHAPES.includes(you)) return false;
      const me = rigged || Game.pick(random);
      rigged = null;
      const result = Game.play(state, you, me);
      const beat = BEAT_MS;
      const reveal = beat * 4;
      // The winner's action (none for a tie, or with reduced motion).
      const winner = result.round === "same" ? null : result.round;
      const action = winner && !reducedMotion() ? { kind: winner === "you" ? you : me, winner, loser: winner === "you" ? "me" : "you" } : null;
      const act = action ? reveal + SEE_MS : null;
      const resultAt = action ? act + ACT_MS : reveal + RESULT_MS;
      const won = result.winner;
      // Who won is said after how (none for a tie: "Same! Go again!").
      const whoAt = winner ? resultAt + SAY_WHO_MS : null;
      const cheerAt = won ? resultAt + CHEER_MS : null;
      const readyAt = won ? cheerAt + CHEER_FOR_MS : (whoAt ?? resultAt) + NEXT_MS;
      round = { t0: performance.now(), you, me, result, action, times: { beat, reveal, act, result: resultAt, who: whoAt, cheer: cheerAt, ready: readyAt }, applied: false, resulted: false, cheered: false, fired: 0 };
      rounds += 1;
      playedThisVisit = true;
      SIDES.forEach((side) => showShape(side, "rock"));
      word.hidden = true;
      cheer.hidden = true;
      setReady(false);
      note(`choose ${you} against ${me}`);
      // Every sound of the round, on the audio clock.
      const at = (ms) => ms / 1000 / pace;
      Game.COUNT.forEach((id, index) => {
        const down = beat * (index + 1);
        sound.line(id, at(down - VOICE_LEAD_MS), at(beat));
        sound.thump(at(down));
      });
      sound.open(at(reveal));
      if (action) ACTION_EVENTS[action.kind].forEach(([ms, what]) => sound[what](at(act + ms)));
      // How the round was won ("Paper covers rock!"), then who won it.
      if (winner) sound.line(Game.HOW[winner === "you" ? you : me], at(resultAt));
      if (won === "you") {
        sound.star(result.score.you, at(resultAt));
        sound.cheer(at(cheerAt));
        sound.line("you-won", at(cheerAt));
      } else if (won === "me") {
        sound.lose(at(resultAt));
        sound.line("i-won", at(cheerAt));
      } else if (result.round === "you") {
        sound.star(result.score.you, at(resultAt));
        sound.line("you-win", at(whoAt));
      } else if (result.round === "me") {
        sound.lose(at(resultAt));
        sound.line("i-win", at(whoAt));
      } else {
        sound.same(at(resultAt));
        sound.line("same", at(resultAt));
      }
      wake();
      return true;
    }

    const WORDS = { you: "You win!", me: "I win!", same: "Same!" };

    // Moves the round on to time t: the hands open, the result shows, the
    // match's winner is cheered, and the next round may start.
    function advance(t) {
      const { times, result } = round;
      if (!round.applied && t >= times.reveal) {
        round.applied = true;
        state = result.state;
        showShape("you", round.you);
        showShape("me", round.me);
        if (result.winner) {
          try { save?.(Game.serialize(state)); } catch (_) { /* Without storage it lasts the visit. */ }
        }
        note(`open ${round.you} ${round.me}: ${result.round}`);
      }
      // The winner's action: its hand over the loser's, and each snip or
      // bonk marked on the table as it comes (not if it is long past, as
      // when the page was away).
      if (round.action && t >= times.act) {
        if (!round.stacked) {
          round.stacked = true;
          stack(round.action.winner);
          note(`act ${round.action.kind}`);
        }
        const events = ACTION_EVENTS[round.action.kind];
        while (round.fired < events.length && t >= times.act + events[round.fired][0]) {
          const [ms, what] = events[round.fired];
          round.fired += 1;
          if (t - (times.act + ms) < 250) mark(what, ms);
          note(what);
        }
      }
      if (!round.resulted && t >= times.result) {
        round.resulted = true;
        shown = { ...result.score };
        showStars();
        if (result.round !== "same") stars[result.round][result.score[result.round] - 1]?.classList.add("new");
        if (!result.winner) {
          word.textContent = WORDS[result.round];
          word.dataset.side = result.round;
          word.hidden = false;
          placeWord();
        }
        note(`result ${result.round}`);
      }
      if (result.winner && !round.cheered && t >= times.cheer) {
        round.cheered = true;
        cheerText.textContent = result.winner === "you" ? "You won the game!" : "I won the game!";
        cheer.dataset.side = result.winner;
        cheer.hidden = false;
        showTotals();
        totals[result.winner].classList.remove("new");
        void totals[result.winner].offsetWidth;
        totals[result.winner].classList.add("new");
        note(`match ${result.winner}`);
      }
      if (t >= times.ready) finish();
    }

    // The round is over: a won match starts afresh, and a new round may
    // start.
    function finish() {
      if (!round) return;
      if (round.result.winner) {
        state = Game.newMatch(state);
        shown = { ...state.match };
        showStars();
        cheer.hidden = true;
      }
      word.hidden = true;
      stack(null);
      clearEffects();
      // Done popping, so a pop does not play again when the tab is shown.
      SIDES.forEach((side) => {
        stars[side].forEach((star) => star.classList.remove("new"));
        totals[side].classList.remove("new");
      });
      note("ready");
      round = null;
      setReady(true);
    }

    // Leaving the tab, dimming or a break: a round whose hands had not
    // opened yet never happened; one that had is finished at once. Either
    // way it falls silent and the hands rest.
    function settle() {
      if (!round) return;
      if (round.applied) {
        shown = { ...round.result.score };
        showStars();
        showTotals();
        finish();
      } else {
        note("called off");
        round = null;
        setReady(true);
      }
      SIDES.forEach((side) => showShape(side, "rock"));
      stack(null);
      clearEffects();
    }

    // ---------- Life ----------

    function activate() {
      if (active) return;
      active = true;
      playedThisVisit = false;
      layout();
      setReady(!round);
      wake();
    }

    function deactivate() {
      if (!active) return;
      active = false;
      cancelAnimationFrame(frame);
      frame = 0;
      // Silent at once, a line still sounding after its round included.
      sound.stop();
      settle();
      render(null);
    }

    function resize() {
      if (active) layout();
    }

    showStars();
    showTotals();
    setReady(true);


    function debug() {
      // Each hand's shape as drawn, outlines included.
      const visible = (side) => hands[side].querySelector(`.rps-shape[data-shape="${hands[side].dataset.look}"] .rps-bounds`);
      return {
        active,
        playing: Boolean(round),
        t: round ? Math.round((performance.now() - round.t0) * pace) : null,
        drawn,
        times: round ? { ...round.times } : null,
        round: round ? { you: round.you, me: round.me, result: round.result.round, winner: round.result.winner, action: round.action && { ...round.action } } : null,
        rounds,
        shapes: { you: hands.you.dataset.shape, me: hands.me.dataset.shape },
        looks: { you: hands.you.dataset.look, me: hands.me.dataset.look },
        acting: SIDES.find((side) => hands[side].classList.contains("acting")) || null,
        effects: [...stage.querySelectorAll(".rps-fx")].map((element) => element.classList[1]),
        match: { ...state.match },
        totals: { ...state.totals },
        shown: { ...shown },
        stars: Object.fromEntries(SIDES.map((side) => [side, stars[side].filter((star) => star.classList.contains("on")).length])),
        shownTotals: Object.fromEntries(SIDES.map((side) => [side, Number(totals[side].querySelector("output").textContent)])),
        word: word.hidden ? null : word.textContent,
        cheer: cheer.hidden ? null : cheerText.textContent,
        layout: geo && { across: geo.across, scale: geo.scale, gap: geo.gap, width: geo.width, height: geo.height, lift: geo.lift },
        hands: geo ? Object.fromEntries(SIDES.map((side) => [side, inTable(visible(side))])) : null,
        frames,
        log: log.slice(),
      };
    }

    // Test hooks: "rig" sets my hand's next shape, "pace" how fast a round
    // runs (2 is twice as fast), "pose" puts the hands in given shapes at a
    // given shake (or, with `act`, where the winner's action has them that
    // many ms in), and "word" shows a round's word (or hides it).
    function check(name, value) {
      if (name === "rig") rigged = value;
      else if (name === "pace") pace = value;
      else if (name === "pose" && !round && geo) {
        // Both hands in these shapes, `back` shakes back (negative is
        // forward) and `sideways` drawing units across, as a round would
        // place them.
        const winner = value.act === undefined ? "same" : Game.outcome(value.you || "rock", value.me || "rock");
        SIDES.forEach((side) => {
          showShape(side, value[side] || "rock");
          if (winner === "same") place(side, value.back ?? 0, (value.sideways ?? 0) * geo.scale);
          else {
            const pose = actionPose(value[winner], value.act, geo.gap / geo.scale)[side === winner ? "winner" : "loser"];
            place(side, -pose.ahead / (LIFT * HAND), pose.sideways * geo.scale);
            showLook(side, pose.look);
          }
        });
        stack(winner === "same" ? null : winner);
      } else if (name === "word" && !round) {
        word.hidden = !value;
        if (value) {
          word.textContent = value;
          placeWord();
        }
      }
      return debug();
    }

    return { activate, deactivate, resize, choose, debug, check, get active() { return active; } };
  }

  return { create, BEAT_MS, RESULT_MS, SEE_MS, ACT_MS, NEXT_MS, SAY_WHO_MS, CHEER_MS, CHEER_FOR_MS, VOICE_LEAD_MS, PUSH, HOP, DRAW_BACK, WOBBLE, LIFT, HAND, SNIPS, SNIP_SHUT_MS, BONK_AT, WRAP_IN_MS, LET_GO, BACK_BY, ACTION_EVENTS, lift, actionPose };
})();
if (typeof module !== "undefined") module.exports = RpsBoard;
