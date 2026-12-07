"use strict";

// The Rock, Paper, Scissors tab's hands, drawn as SVG: a right hand seen
// from above (the back of the hand), fingers pointing up and the arm in its
// sleeve running down past the bottom. rps-board.js turns the other side's
// hand round to face it. Shapes are capsules (round-capped lines) and one
// path for the back of the hand; every shape is drawn twice, once wide in
// ink and once in its colour, so the outlines merge into one silhouette.
// Units: the hand is about 140 wide and 210 from fingertip to wrist; x = 100
// is its middle and the sleeve starts at y = 258.
const RpsArt = (() => {
  const INK = "#3B3560";
  const OUTLINE = 4.5;
  const WIDTH = 200;
  // The drawing's height: the sleeve runs on well past the wrist, so the arm
  // still reaches the stage's edge on the widest screens.
  const HEIGHT = 1000;
  // Where the cuff starts, and the furthest any fingertip reaches (paper's
  // middle finger) and the fist's front, measured from the top.
  const CUFF = 258;
  const REACH = 46;
  const FIST_FRONT = 116;

  const SIDES = {
    you: { skin: "#F3C7A1", nail: "#FBE7D8", crease: "#D99F79", sleeve: "#6FAEE0", cuff: "#A9D2F2" },
    me: { skin: "#B5754C", nail: "#D8A784", crease: "#8E5634", sleeve: "#EF8A6A", cuff: "#F7BCA6" },
  };

  // The back of the hand, from the knuckles to the wrist.
  const BACK = "M 60 270 C 54 236 46 198 50 174 C 54 153 74 147 100 147 C 128 147 148 153 151 175 C 154 200 146 236 140 270 Z";

  // Fingers: [from x, from y, to x, to y, width], and for a finger bent at
  // its middle joint a third point [..., then x, then y] it bends on to; the
  // ones folded into the palm show only their first joint, as a row of
  // knuckles.
  const FOLDED = {
    index: [66, 172, 65, 142, 28],
    middle: [91, 166, 90, 134, 28],
    ring: [115, 167, 116, 137, 27],
    pinky: [136, 173, 138, 151, 23],
  };
  const SHAPES = {
    rock: {
      fingers: [FOLDED.index, FOLDED.middle, FOLDED.ring, FOLDED.pinky],
      // Between the knuckles.
      creases: [[78.5, 136, 78.5, 154], [103, 133, 103, 151], [126.5, 140, 127, 157]],
      // Wrapped across the front of the fingers.
      thumb: [[70, 242], [50, 202], [56, 170], [84, 160]],
      thumbOver: true,
      nails: [],
    },
    paper: {
      fingers: [
        [64, 172, 49, 86, 25],
        [89, 162, 86, 64, 26],
        [113, 164, 123, 79, 25],
        [137, 174, 155, 114, 21],
      ],
      creases: [],
      thumb: [[72, 238], [46, 206], [27, 181]],
      nails: [0, 1, 2, 3],
    },
    scissors: {
      fingers: [
        [68, 170, 46, 83, 25],
        [91, 162, 111, 64, 26],
        FOLDED.ring,
        FOLDED.pinky,
      ],
      creases: [[126.5, 140, 127, 157]],
      thumb: [[70, 242], [50, 202], [56, 172], [84, 164]],
      thumbOver: true,
      nails: [0, 1],
    },
  };
  // How a winning hand wins, and how the loser looks after (rps-board.js
  // shows one of these in place of the hand's shape for a moment): scissors
  // snap shut on paper, the rock bends the scissors' two fingers over, and
  // paper closes its fingers round the rock.
  const LOOKS = {
    ...SHAPES,
    "scissors-shut": {
      ...SHAPES.scissors,
      fingers: [
        [68, 170, 80, 76, 25],
        [91, 162, 95, 66, 26],
        FOLDED.ring,
        FOLDED.pinky,
      ],
    },
    "scissors-bent": {
      ...SHAPES.scissors,
      fingers: [
        [68, 170, 60, 134, 25, 40, 142],
        [91, 162, 100, 130, 26, 122, 140],
        FOLDED.ring,
        FOLDED.pinky,
      ],
      nails: [],
    },
    "paper-wrap": {
      ...SHAPES.paper,
      fingers: [
        [64, 172, 58, 94, 25],
        [89, 162, 87, 78, 26],
        [113, 164, 117, 86, 25],
        [137, 174, 143, 116, 21],
      ],
      creases: [],
      // Each fingertip curled down over the fist: a fold across the finger
      // a little way down from its tip.
      curls: [0, 1, 2, 3],
      thumb: [[72, 238], [52, 212], [44, 188]],
      nails: [],
    },
  };

  const f = (value) => Number(value.toFixed(2));
  const line = ([x1, y1, x2, y2], width, colour) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${colour}" stroke-width="${f(width)}" stroke-linecap="round"/>`;
  const polyline = (points, width, colour) => `<polyline points="${points.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="none" stroke="${colour}" stroke-width="${f(width)}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // A finger: a straight one is a capsule; a bent one runs on to its third
  // point.
  const digit = (finger, width, colour) => (finger.length > 5
    ? polyline([[finger[0], finger[1]], [finger[2], finger[3]], [finger[5], finger[6]]], width, colour)
    : line(finger, width, colour));
  // A finger's segments, as lines [x1, y1, x2, y2].
  const segments = (finger) => (finger.length > 5 ? [finger.slice(0, 4), [finger[2], finger[3], finger[5], finger[6]]] : [finger.slice(0, 4)]);

  // A nail near a straight finger's tip, turned along the finger.
  function nail([x1, y1, x2, y2, width], colour) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const along = 13;
    const cx = x2 - Math.cos(angle) * along * 0.75;
    const cy = y2 - Math.sin(angle) * along * 0.75;
    const degrees = (angle * 180) / Math.PI + 90;
    const w = width * 0.56;
    return `<rect x="${f(cx - w / 2)}" y="${f(cy - along / 2)}" width="${f(w)}" height="${along}" rx="${f(w / 2.2)}" fill="${colour}" transform="rotate(${f(degrees)} ${f(cx)} ${f(cy)})"/>`;
  }

  // The hand alone (no sleeve): its outline, then its colour, then nails
  // and creases.
  function handParts(shape, colours) {
    const look = LOOKS[shape];
    const thumb = [polyline(look.thumb, 27 + OUTLINE * 2, INK), polyline(look.thumb, 27, colours.skin)];
    const outline = [
      `<path d="${BACK}" fill="${INK}" stroke="${INK}" stroke-width="${OUTLINE * 2}" stroke-linejoin="round"/>`,
      ...(look.thumbOver ? [] : [thumb[0]]),
      ...look.fingers.map((finger) => digit(finger, finger[4] + OUTLINE * 2, INK)),
    ];
    const fill = [
      `<path d="${BACK}" fill="${colours.skin}"/>`,
      ...(look.thumbOver ? [] : [thumb[1]]),
      ...look.fingers.map((finger) => digit(finger, finger[4], colours.skin)),
    ];
    // An open thumb's edge where it joins the back of the hand.
    const [[tx, ty], [mx, my]] = look.thumb;
    const thumbEdge = look.thumbOver ? "" : `<path d="M ${f(tx + 14)} ${f(ty - 2)} Q ${f(mx + 16)} ${f(my + 4)} ${f(mx + 15)} ${f(my - 14)}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    const nails = look.nails.map((index) => nail(look.fingers[index], colours.nail));
    const creases = look.creases.map((crease) => line(crease, 3, INK));
    // A curled fingertip's fold: an arc across the finger, bowed toward
    // the tip.
    const curls = (look.curls || []).map((index) => {
      const [x1, y1, x2, y2, width] = look.fingers[index];
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const cx = x2 - Math.cos(angle) * width * 0.55;
      const cy = y2 - Math.sin(angle) * width * 0.55;
      const across = [-Math.sin(angle) * width * 0.36, Math.cos(angle) * width * 0.36];
      const bow = [Math.cos(angle) * width * 0.3, Math.sin(angle) * width * 0.3];
      return `<path d="M ${f(cx - across[0])} ${f(cy - across[1])} Q ${f(cx + bow[0])} ${f(cy + bow[1])} ${f(cx + across[0])} ${f(cy + across[1])}" fill="none" stroke="${colours.crease}" stroke-width="3" stroke-linecap="round"/>`;
    });
    // Knuckle dimples on the back of the hand.
    const dimples = [[78, 180], [102, 176], [126, 180]].map(([x, y]) => `<path d="M ${x - 6} ${y} Q ${x} ${y + 4} ${x + 6} ${y}" fill="none" stroke="${colours.crease}" stroke-width="3" stroke-linecap="round"/>`);
    // A thumb folded over the fingers is drawn last, with its own outline,
    // and its nail.
    const over = look.thumbOver ? [...thumb, nail([...look.thumb.at(-2), ...look.thumb.at(-1), 27], colours.nail)] : [];
    return [...outline, ...fill, ...dimples, thumbEdge, ...nails, ...creases, ...curls, ...over].join("");
  }

  function sleeve(colours) {
    const top = CUFF;
    const left = 52;
    const right = 148;
    const round = 12;
    const body = `M ${left} ${HEIGHT + 20} L ${left} ${top + round} Q ${left} ${top} ${left + round} ${top} L ${right - round} ${top} Q ${right} ${top} ${right} ${top + round} L ${right} ${HEIGHT + 20} Z`;
    return [
      `<path d="${body}" fill="${colours.sleeve}" stroke="${INK}" stroke-width="${OUTLINE * 2}" stroke-linejoin="round"/>`,
      `<path d="${body}" fill="${colours.sleeve}"/>`,
      `<rect x="${left + OUTLINE}" y="${top + OUTLINE}" width="${right - left - OUTLINE * 2}" height="22" rx="7" fill="${colours.cuff}"/>`,
      `<line x1="${left}" y1="${top + 30}" x2="${right}" y2="${top + 30}" stroke="${INK}" stroke-width="3.5"/>`,
    ].join("");
  }

  // The pieces a shape is drawn from, outlines included, in drawing units:
  // the back of the hand as a box [left, top, right, bottom] (around its
  // curves' control points, so a few units generous), and each finger and
  // each bend of the thumb as a capsule, a line [x1, y1, x2, y2] with round
  // ends `reach` from it.
  const BACK_POINTS = BACK.match(/-?\d+(\.\d+)?/g).map(Number).reduce((points, value, index, all) => (index % 2 ? points : [...points, [value, all[index + 1]]]), []);
  function pieces(shape) {
    const look = LOOKS[shape];
    const xs = BACK_POINTS.map(([x]) => x);
    const ys = BACK_POINTS.map(([, y]) => y);
    return {
      box: [Math.min(...xs) - OUTLINE, Math.min(...ys) - OUTLINE, Math.max(...xs) + OUTLINE, Math.max(...ys) + OUTLINE],
      capsules: [
        ...look.fingers.flatMap((finger) => segments(finger).map((segment) => ({ line: segment, reach: finger[4] / 2 + OUTLINE }))),
        ...look.thumb.slice(1).map((point, index) => ({ line: [...look.thumb[index], ...point], reach: 27 / 2 + OUTLINE })),
      ],
    };
  }
  // The box around all of them.
  function bounds(shape) {
    const { box, capsules } = pieces(shape);
    const boxes = [box, ...capsules.map(({ line: [x1, y1, x2, y2], reach }) => [Math.min(x1, x2) - reach, Math.min(y1, y2) - reach, Math.max(x1, x2) + reach, Math.max(y1, y2) + reach])];
    return [0, 1, 2, 3].map((index) => (index < 2 ? Math.min : Math.max)(...boxes.map((one) => one[index])));
  }

  // How close a shape comes to a box at its closest, in px (negative: they
  // overlap). `at` takes a point in drawing units to the box's px, and
  // `scale` is px to the unit.
  function clearance(shape, at, scale, box) {
    const { box: back, capsules } = pieces(shape);
    const inside = ([x, y]) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    // How far a point is from a line.
    const away = ([x, y], [x1, y1], [x2, y2]) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const along = dx || dy ? clampUnit(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)) : 0;
      return Math.hypot(x - (x1 + along * dx), y - (y1 + along * dy));
    };
    const corners = [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
    const edges = corners.map((corner, index) => [corner, corners[(index + 1) % 4]]);
    const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    const crosses = ([a, b], [c, d]) => turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b);
    // How far a line is from the box: 0 if it touches or crosses it.
    const fromLine = (a, b) => {
      if (inside(a) || inside(b) || edges.some((edge) => crosses([a, b], edge))) return 0;
      return Math.min(...corners.map((corner) => away(corner, a, b)), ...edges.flatMap(([c, d]) => [away(a, c, d), away(b, c, d)]));
    };
    // The back of the hand, as the box around its corners.
    const ends = [at(back[0], back[1]), at(back[2], back[3])];
    const hand = { left: Math.min(ends[0][0], ends[1][0]), top: Math.min(ends[0][1], ends[1][1]), right: Math.max(ends[0][0], ends[1][0]), bottom: Math.max(ends[0][1], ends[1][1]) };
    const across = Math.max(box.left - hand.right, hand.left - box.right);
    const down = Math.max(box.top - hand.bottom, hand.top - box.bottom);
    const fromBack = across > 0 && down > 0 ? Math.hypot(across, down) : Math.max(across, down);
    return Math.min(fromBack, ...capsules.map(({ line: [x1, y1, x2, y2], reach }) => fromLine(at(x1, y1), at(x2, y2)) - reach * scale));
  }
  const clampUnit = (value) => Math.max(0, Math.min(1, value));

  // A whole arm for the stage: every shape is in it, and the board shows
  // one at a time (data-shape on the svg), so changing shape draws nothing
  // new. Each shape carries an unpainted box of its bounds, which the checks
  // measure (the browser's own boxes leave out the outlines).
  function arm(side) {
    const colours = SIDES[side];
    const groups = Object.keys(LOOKS).map((shape) => {
      const [left, top, right, bottom] = bounds(shape);
      const box = `<rect class="rps-bounds" x="${f(left)}" y="${f(top)}" width="${f(right - left)}" height="${f(bottom - top)}" fill="none"/>`;
      return `<g class="rps-shape" data-shape="${shape}">${handParts(shape, colours)}${box}</g>`;
    }).join("");
    return `<svg class="rps-arm-art" viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">${groups}${sleeve(colours)}</svg>`;
  }

  // A shape's picture for its button: the hand with a stub of cuff.
  function icon(shape) {
    const colours = SIDES.you;
    return `<svg class="rps-icon" viewBox="14 44 172 240" aria-hidden="true">${handParts(shape, colours)}<rect x="56" y="${CUFF}" width="88" height="40" rx="10" fill="${colours.sleeve}" stroke="${INK}" stroke-width="${OUTLINE * 2 - 2}"/></svg>`;
  }

  return { arm, icon, bounds, pieces, clearance, WIDTH, HEIGHT, CUFF, REACH, FIST_FRONT, SIDES, SHAPES: Object.keys(SHAPES), LOOKS: Object.keys(LOOKS) };
})();
if (typeof module !== "undefined") module.exports = RpsArt;
