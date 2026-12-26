"use strict";

// The Kittens tab: three kittens drinking milk from their mother in a round
// cat bed, drawn by pet-kit.js's rules.
// - Stroke the mother: she purrs with her eyes shut.
// - Tap the mother: a little "mrrp" and a slow blink.
// - Tap a kitten: it lets go, looks up and mews, then goes back to its milk.
// - Each kitten drinks until it is full, then curls up asleep, and wakes
//   later on its own for more. Tap a sleeping kitten to wake it.
// - With all three asleep, the mother dozes too.
// - They are cared for like the goldfish (pet-care.js, saved on the device):
//   the mother gets hungry twice a day (Feed: a bowl of cat food beside the
//   bed), the kittens want to play every few hours (Yarn: a ball rolls out
//   and they bat it about), and her fur gets fluffy in a day or two
//   (stroking her brushes it smooth). What they need shows in a bubble; a
//   tap on the mother says how they are (pet-talk.js); the kittens grow.
// - Peekaboo (the stage's corner): a kitten pops up from one of three
//   baskets; tap it before it ducks. Each one counts, and comes quicker.
// - The ball of yarn: drag it (or the end of its loose string) and it
//   dangles from the finger on its thread;
//   the kittens jump out of the bed, follow it about the floor and bat it
//   with their paws, jumping for it when it is high. Let go (or fling it)
//   and it drops and rolls; they chase it and one pounces and catches it,
//   then they go back to their mother. A tap rolls it out for a chase.
// - A kitten going between the bed, the floor and a basket leaps: up out of
//   where it is, across above every edge, and down into where it goes, so
//   it is never drawn through the bed's rim or a basket's side.
const Kittens = (() => {
  const { INK, TAU, MOTION_GAP, clamp, lerp, smooth, approach, q, seeded, ellipse, ink, insideEllipse } = PetKit;
  const { curve, smoothShape, blob, tube, furEdge, crease, blush, pads } = PetKit;
  // Where the scene's sprites start stacking.
  const Z0 = 10;
  const SHADOW = "rgba(59, 53, 96, 0.16)";
  const NOSE = "#F2899A";
  const MOUTH = "#7A3B4E";
  // The pink pads on a kitten's sole.
  const PAD = "#EE9AA8";
  const MOTHER = { fur: "#A3A9BE", stripe: "#7F859C", light: "#FFFFFF", eye: "#9BD17A" };
  const KITTENS = [
    { fur: "#F2A65A", stripe: "#D9823B", light: "#FFE6C9", eye: "#8FC7E8", pitch: 1.0 },
    { fur: "#B4BACB", stripe: "#9096AD", light: "#F6F6FA", eye: "#9BD17A", pitch: 1.12 },
    { fur: "#5D586F", stripe: null, light: "#FFFFFF", eye: "#F2C14E", pitch: 0.92 },
  ];
  // Seconds of milk from empty to full.
  const FULL_AFTER = 20;
  const START_FULL = [0.62, 0.3, 0.08];
  const SLEEP_LEAST = 22;
  const SLEEP_MOST = 38;
  const MEW_FOR = 1.3;
  const YAWN_FOR = 1.0;
  const PURR_AFTER_STROKE = 1.2;
  const DOZE_AFTER = 2.5;
  // Seconds between drawings of a resting cat.
  const RESTING_GAP = 0.12;
  // The mother eats her bowl in this long; the kittens play this long.
  const EAT_FOR = 3.2;
  const PLAY_FOR = 7;
  // A kitten pops out of its basket and ducks back in this long.
  const POP_FOR = 0.18;
  // What each need shows in the bubble over the cats.
  const NEED_ICONS = { hunger: "catfood", play: "yarn", fluff: "brush" };
  // Where a kitten is in each state, for what is drawn over it: in the bed
  // (under its front rim), on the floor in front of it (over the rim), or in
  // its Peekaboo basket (between the basket's inside and its front).
  const PLACES = { nurse: "bed", mew: "bed", yawn: "bed", sleep: "bed", wake: "bed", play: "floor", chase: "floor", peek: "basket" };
  // What a drawing's origin is: a drinking kitten's nose, a sleeping one's
  // middle, or the feet of one sitting up or leaping. A kitten changing
  // between these is put straight where the new one goes.
  const ORIGINS = { nurse: "nose", sleep: "curl" };
  // The lowest points of each drinking kitten's body, from its nose, in
  // kitten heights (as drawn, each leaning its own way).
  const NURSE_REACH = [[[-0.52, 0.77], [-0.03, 0.85]], [[-0.32, 0.93]], [[0.12, 0.97], [0.0, 0.97]]];
  // Seconds between kittens setting off together.
  const LEAP_STAGGER = 0.12;
  // A kitten on the floor runs at most this many of its heights a second.
  const RUN_SPEED = 2.6;
  // After a drop, the chase lasts at most this long before one pounces.
  const CHASE_MOST = 6;
  // A caught ball is held this long before they go back to their mother.
  const CAUGHT_FOR = 2.2;
  // Tufts along the mother's back when her fur is fluffy, in the order they come.
  const TUFTS = [[-0.08, -0.16], [0.14, -0.16], [0.3, -0.12], [-0.24, -0.15], [0.0, -0.17]];

  function capsule(ctx, points, width, fill, line) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let index = 2; index < points.length; index += 2) ctx.lineTo(points[index], points[index + 1]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + line * 2;
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function ear(ctx, x, y, size, lean, fur, line) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, 0);
    ctx.quadraticCurveTo(-size * 0.4, -size * 0.8, 0, -size * 1.05);
    ctx.quadraticCurveTo(size * 0.4, -size * 0.8, size * 0.55, 0);
    ctx.closePath();
    ink(ctx, fur, line);
    ctx.beginPath();
    ctx.moveTo(-size * 0.28, -size * 0.1);
    ctx.quadraticCurveTo(-size * 0.18, -size * 0.6, 0, -size * 0.78);
    ctx.quadraticCurveTo(size * 0.18, -size * 0.6, size * 0.28, -size * 0.1);
    ctx.closePath();
    ctx.fillStyle = "#F6C0C8";
    ctx.fill();
    ctx.restore();
  }

  // One eye: open (an almond with a pupil), half (a slow blink), happy (a
  // smile, as when purring) or asleep (a curve down).
  function eye(ctx, x, y, size, look, color, line) {
    ctx.lineWidth = line * 1.1;
    ctx.strokeStyle = INK;
    if (look === "happy") {
      ctx.beginPath();
      ctx.moveTo(x - size, y + size * 0.2);
      ctx.quadraticCurveTo(x, y - size * 0.9, x + size, y + size * 0.2);
      ctx.stroke();
      return;
    }
    if (look === "asleep") {
      ctx.beginPath();
      ctx.moveTo(x - size, y - size * 0.1);
      ctx.quadraticCurveTo(x, y + size * 0.8, x + size, y - size * 0.1);
      ctx.stroke();
      return;
    }
    const open = look === "half" ? 0.35 : 1;
    ellipse(ctx, x, y, size, size * 0.8 * open);
    ink(ctx, color, line);
    ellipse(ctx, x, y, size * 0.32, size * 0.72 * open);
    ctx.fillStyle = INK;
    ctx.fill();
    if (open > 0.5) {
      ellipse(ctx, x + size * 0.28, y - size * 0.3, size * 0.2, size * 0.2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    }
  }

  function whiskers(ctx, x, y, spread, line, side = 0) {
    ctx.lineWidth = line * 0.7;
    ctx.strokeStyle = "rgba(59, 53, 96, 0.55)";
    ctx.beginPath();
    for (const dir of side ? [side] : [-1, 1]) {
      for (const dy of [-0.25, 0.15]) {
        ctx.moveTo(x + dir * spread * 0.35, y + dy * spread * 0.3);
        ctx.lineTo(x + dir * spread * 1.15, y + dy * spread * 0.55);
      }
    }
    ctx.stroke();
  }

  // A leg: a tube through the points, `from` wide where it starts and `to`
  // at its paw. Its outline first (only outside `behind`, a path of the
  // body it grows from, when given), then its fill.
  function legInk(ctx, points, from, to, line, behind = null) {
    ctx.save();
    if (behind) outside(ctx, behind);
    tube(ctx, points, from, to);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    ctx.stroke();
    ctx.restore();
  }

  // Its fur (only outside `behind`, when given), a paw of `paw` colour
  // from a ragged line `mitten` back from its tip, and two toes. Returns
  // the paw's middle and which way the leg points there.
  function legFill(ctx, points, from, to, fur, paw, line, { mitten = 0.07, behind = null, toes = true } = {}) {
    ctx.save();
    if (behind) outside(ctx, behind);
    tube(ctx, points, from, to);
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.restore();
    const [ax, ay] = points[points.length - 2];
    const [x, y] = points[points.length - 1];
    const along = Math.atan2(y - ay, x - ax);
    const h = to / 2;
    ctx.save();
    tube(ctx, points, from, to);
    ctx.clip();
    // Down the leg, toward the tip, is +y here.
    ctx.translate(x, y);
    ctx.rotate(along - Math.PI / 2);
    if (paw !== fur) {
      ctx.beginPath();
      ctx.moveTo(-h * 2, h * 2);
      furEdge([[-h * 1.3, -mitten + h * 0.2], [0, -mitten], [h * 1.3, -mitten + h * 0.2]], h * 0.28, 3).forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.lineTo(h * 2, h * 2);
      ctx.closePath();
      ctx.fillStyle = paw;
      ctx.fill();
    }
    if (toes) {
      ctx.beginPath();
      for (const side of [-0.32, 0.32]) {
        ctx.moveTo(side * h, h * 0.92);
        ctx.lineTo(side * h, h * 0.4);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = line * 0.8;
      ctx.stroke();
    }
    ctx.restore();
    return { x, y, along };
  }

  // Clips to all but the path `shape` draws.
  function outside(ctx, shape) {
    ctx.beginPath();
    ctx.rect(-4, -4, 8, 8);
    shape(false);
    ctx.clip("evenodd");
  }

  // A tail: a tube along a smooth curve, thick at its root; with stripes,
  // rings round it and a darker tip.
  function drawTail(ctx, points, from, to, fur, stripe, line) {
    tube(ctx, points, from, to);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    ctx.stroke();
    ctx.fillStyle = fur;
    ctx.fill();
    if (!stripe) return;
    const middle = curve(points, 8);
    const n = middle.length;
    ctx.save();
    tube(ctx, points, from, to);
    ctx.clip();
    [0.42, 0.66].forEach((t) => {
      const k = Math.round(t * (n - 1));
      const [x, y] = middle[k];
      const [bx, by] = middle[Math.min(n - 1, k + 1)];
      const a = Math.atan2(by - y, bx - x) + Math.PI / 2;
      const w = lerp(from, to, t) * 0.75;
      crease(ctx, [[x - Math.cos(a) * w, y - Math.sin(a) * w], [x + 0.012, y + 0.006], [x + Math.cos(a) * w, y + Math.sin(a) * w]], w * 0.5, stripe, 0.35);
    });
    const [tx, ty] = middle[n - 1];
    const [px, py] = middle[n - 4];
    // A dark tip, its edge soft and uneven like fur.
    blob(ctx, tx + (tx - px) * 0.4, ty + (ty - py) * 0.4, to * 1.05, to * 1.05, 0, 13, 0.2, 7);
    ctx.fillStyle = stripe;
    ctx.fill();
    ctx.restore();
  }

  // Tabby stripes down from the top of a head: an M over the brow.
  function brow(ctx, top, spread, width, stripe) {
    for (const x of [-1, 0, 1]) {
      crease(ctx, [[x * spread * 1.25, top - width * 1.6], [x * spread * 1.1, top + width * 0.6], [x * spread, top + width * 2.4]], width, stripe, 0.55);
    }
  }

  // A pale muzzle and chin, with the two round pads the whiskers grow
  // from, running off the bottom of the head (clipped to it). (x, y) is
  // under the nose; `size` is the head's half width.
  function muzzle(ctx, x, y, size, light) {
    const k = size;
    ctx.beginPath();
    smoothShape(ctx, [
      [x - k * 0.72, y + k * 1.3], [x - k * 0.62, y + k * 0.32], [x - k * 0.42, y - k * 0.05], [x - k * 0.14, y - k * 0.12],
      [x, y - k * 0.02], [x + k * 0.14, y - k * 0.12], [x + k * 0.42, y - k * 0.05], [x + k * 0.62, y + k * 0.32], [x + k * 0.72, y + k * 1.3],
    ]);
    ctx.fillStyle = light;
    ctx.fill();
  }

  // The mother lying on her side, head to the left and her belly toward
  // the front. One unit is her length. Origin: the middle of her body.
  // Her outline lying down, from the front of her chest round over her
  // shoulders, back, haunch and rump and along her belly (y as she breathes).
  const MOTHER_BODY = [
    [-0.37, 0.135], [-0.425, 0.03], [-0.39, -0.09], [-0.27, -0.163], [-0.1, -0.158], [0.07, -0.152], [0.22, -0.172],
    [0.35, -0.148], [0.44, -0.06], [0.455, 0.05], [0.395, 0.135], [0.26, 0.168], [0.08, 0.17], [-0.1, 0.172], [-0.26, 0.165],
  ];

  function drawMother(ctx, m, line) {
    const c = MOTHER;
    const breath = 1 + m.breath * 0.025;
    // Tail, curled up behind her: ringed, its tip dark.
    const end = [0.56, -0.24 + m.tail * 0.03];
    drawTail(ctx, [[0.34, -0.03], [0.5, -0.04], [0.565, -0.125], end], 0.085, 0.062, c.fur, c.stripe, line);

    const body = (fresh = true) => smoothShape(ctx, MOTHER_BODY.map(([x, y]) => [x, y * breath]), fresh);
    // Her hind leg stretched toward the front from under her haunch, and
    // her far foreleg, are one shape with her body: outlines first, then
    // fills. The near foreleg lies over them, its own outline showing.
    const hind = [[0.3, 0.06], [0.4, 0.15], [0.49, 0.205]];
    const farFore = [[-0.3, 0.06], [-0.38, 0.12], [-0.46, 0.165]];
    const nearFore = [[-0.2, 0.08], [-0.27, 0.15], [-0.35, 0.205]];
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    body();
    ctx.stroke();
    legInk(ctx, hind, 0.085, 0.066, line);
    legInk(ctx, farFore, 0.078, 0.066, line);
    ctx.fillStyle = c.fur;
    body();
    ctx.fill();
    // Fluffy fur: tufts sticking up along her back, a few at a time.
    if (m.fluff > 0.05) {
      const shown = Math.ceil(m.fluff * TUFTS.length);
      TUFTS.slice(0, shown).forEach(([x, y], index) => {
        const grow = index === shown - 1 ? clamp(m.fluff * TUFTS.length - index, 0.4, 1) : 1;
        const h = 0.07 * grow;
        ctx.beginPath();
        ctx.moveTo(x - 0.05, y + 0.02);
        ctx.lineTo(x - 0.03, y - h);
        ctx.lineTo(x - 0.005, y - h * 0.3);
        ctx.lineTo(x + 0.015, y - h * 1.15);
        ctx.lineTo(x + 0.03, y - h * 0.3);
        ctx.lineTo(x + 0.05, y - h * 0.85);
        ctx.lineTo(x + 0.06, y + 0.02);
        ctx.closePath();
        ink(ctx, c.fur, line);
      });
      // Their roots, in her fur.
      ctx.fillStyle = c.fur;
      body();
      ctx.fill();
    }
    legFill(ctx, hind, 0.085, 0.066, c.fur, c.light, line);
    legFill(ctx, farFore, 0.078, 0.066, c.fur, c.light, line);
    ctx.save();
    body();
    ctx.clip();
    // Her pale belly, where the kittens drink, its edge ragged fur, curving
    // down in front of her thigh.
    ctx.beginPath();
    furEdge([[-0.47, 0.0], [-0.33, 0.055], [-0.12, 0.08], [0.06, 0.085], [0.17, 0.1], [0.23, 0.2]], 0.014, 11)
      .forEach(([x, y], index) => (index ? ctx.lineTo(x, y * breath) : ctx.moveTo(x, y * breath)));
    ctx.lineTo(-0.47, 0.3);
    ctx.closePath();
    ctx.fillStyle = c.light;
    ctx.fill();
    // Tabby stripes down from her back, tapering down her side, and round
    // her haunch.
    for (const x of [-0.19, -0.06, 0.07]) {
      crease(ctx, [[x - 0.035, -0.26], [x + 0.015, -0.15], [x + 0.03, -0.08], [x - 0.0, -0.02]].map(([sx, sy]) => [sx, sy * breath]), 0.042, c.stripe, 0.5);
    }
    for (const x of [0.29, 0.385]) {
      crease(ctx, [[x - 0.07, -0.27], [x - 0.01, -0.15], [x + 0.025, -0.06], [x + 0.01, 0.03]].map(([sx, sy]) => [sx, sy * breath]), 0.038, c.stripe, 0.5);
    }
    ctx.restore();
    // Her haunch: the round of the thigh in front.
    const thigh = (a, scale = 1) => {
      const ex = Math.cos(a) * 0.15 * scale;
      const ey = Math.sin(a) * 0.11 * breath * scale;
      return [0.29 + ex * Math.cos(-0.2) - ey * Math.sin(-0.2), 0.04 + ex * Math.sin(-0.2) + ey * Math.cos(-0.2)];
    };
    crease(ctx, [3.95, 3.55, 3.15, 2.75, 2.35].map((a) => thigh(a, 0.97)), line * 1.9, INK, 0.3);
    // The near foreleg, over the other: its outline only where it is clear
    // of her, a crease along its top where it comes out of her chest.
    legInk(ctx, nearFore, 0.08, 0.068, line, body);
    legFill(ctx, nearFore, 0.08, 0.068, c.fur, c.light, line);
    crease(ctx, [[-0.222, 0.05], [-0.262, 0.088], [-0.3, 0.126]], line * 1.6, INK, 0.45);

    // Head: chin up when purring, down when dozing.
    ctx.save();
    ctx.translate(-0.4, -0.1 + m.headDrop * 0.07);
    ctx.rotate(m.headTurn);
    ear(ctx, -0.085, -0.1, 0.085, -0.35 + m.earFlick, c.fur, line);
    ear(ctx, 0.075, -0.11, 0.085, 0.3, c.fur, line);
    ellipse(ctx, 0, 0, 0.155, 0.135);
    ink(ctx, c.fur, line);
    ctx.save();
    ellipse(ctx, 0, 0, 0.155, 0.135);
    ctx.clip();
    brow(ctx, -0.135, 0.032, 0.022, c.stripe);
    muzzle(ctx, 0, 0.04, 0.12, c.light);
    ctx.restore();
    ellipse(ctx, 0, 0, 0.155, 0.135);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
    Festive.hat(ctx, -0.005, -0.118, 0.155, 0, 1, line);
    eye(ctx, -0.06, -0.02, 0.032, m.eyes, c.eye, line);
    eye(ctx, 0.06, -0.02, 0.032, m.eyes, c.eye, line);
    ctx.beginPath();
    ctx.moveTo(-0.018, 0.03);
    ctx.lineTo(0.018, 0.03);
    ctx.lineTo(0, 0.05);
    ctx.closePath();
    ink(ctx, NOSE, line * 0.8);
    if (m.mouth > 0.1) {
      ellipse(ctx, 0, 0.078, 0.025, 0.02 * m.mouth + 0.006);
      ink(ctx, MOUTH, line * 0.8);
    } else {
      ctx.beginPath();
      ctx.moveTo(-0.03, 0.07);
      ctx.quadraticCurveTo(-0.012, 0.08, 0, 0.065);
      ctx.quadraticCurveTo(0.012, 0.08, 0.03, 0.07);
      ctx.lineWidth = line * 0.9;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    whiskers(ctx, 0, 0.055, 0.13, line);
    ctx.restore();
  }

  // A kitten drinking: seen from the side, nose up against the mother, its
  // body hanging down from there. Origin: its nose.
  function drawNursing(ctx, k, c, line) {
    ctx.save();
    ctx.rotate(-Math.PI / 2 + k.lean);
    const suck = k.suck * 0.025;
    ctx.translate(-suck, 0);
    const fur = c.fur;
    const far = c.stripe || c.fur;
    // Tail, curled up along its back and wiggling.
    drawTail(ctx, [[-0.74, -0.04], [-0.83, -0.21 + k.tail * 0.04], [-0.7 + k.tail * 0.06, -0.38]], 0.09, 0.07, fur, c.stripe, line);
    // The far hind leg, behind.
    legInk(ctx, [[-0.64, 0.14], [-0.7, 0.3]], 0.085, 0.075, line);
    legFill(ctx, [[-0.64, 0.14], [-0.7, 0.3]], 0.085, 0.075, far, far, line, { toes: false });
    // Body, near hind leg and head as one shape: outlines first, then fills.
    const body = (fresh = true) => {
      if (fresh) ctx.beginPath();
      ctx.moveTo(-0.16, 0.07);
      ctx.ellipse(-0.48, 0.07, 0.32, 0.18, 0, 0, TAU);
    };
    const hind = [[-0.6, 0.1], [-0.6, 0.22], [-0.6, 0.33]];
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    body();
    ctx.stroke();
    legInk(ctx, hind, 0.1, 0.08, line);
    ctx.fillStyle = fur;
    body();
    ctx.fill();
    legFill(ctx, hind, 0.1, 0.08, fur, c.light, line, { mitten: 0.06 });
    ctx.save();
    body();
    ctx.clip();
    // Pale belly along its underside; stripes down from its back.
    ctx.beginPath();
    furEdge([[-0.82, 0.14], [-0.66, 0.15], [-0.5, 0.15], [-0.32, 0.13], [-0.16, 0.1]], 0.016, 7).forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineTo(-0.1, 0.4);
    ctx.lineTo(-0.85, 0.4);
    ctx.closePath();
    ctx.fillStyle = c.light;
    ctx.fill();
    if (c.stripe) {
      for (const x of [-0.68, -0.54, -0.4]) crease(ctx, [[x - 0.02, -0.17], [x + 0.03, -0.08], [x + 0.03, -0.01], [x, 0.04]], 0.045, c.stripe, 0.5);
    }
    ctx.restore();
    // Kneading front paws.
    const knead = k.knead;
    for (const [side, push] of [[1, 1 - knead], [0, knead]]) {
      const reach = -0.16 + push * 0.06;
      const points = [[-0.33 + side * 0.04, 0.15 - side * 0.03], [reach + side * 0.03, 0.2 - side * 0.04]];
      const color = side ? far : fur;
      legInk(ctx, points, 0.085, 0.075, line, side ? null : body);
      legFill(ctx, points, 0.085, 0.075, color, side ? far : c.light, line, { mitten: 0.055, behind: side ? null : body });
    }
    // Head, pressed in.
    ear(ctx, -0.22, -0.11, 0.08, -0.5, fur, line);
    ellipse(ctx, -0.15, 0.0, 0.155, 0.135);
    ink(ctx, fur, line);
    ear(ctx, -0.12, -0.12, 0.08, -0.1, fur, line);
    ctx.save();
    ellipse(ctx, -0.15, 0.0, 0.155, 0.135);
    ctx.clip();
    ctx.translate(-0.02, 0.03);
    ctx.rotate(-Math.PI / 2 + 0.35);
    muzzle(ctx, 0, 0, 0.075, c.light);
    ctx.restore();
    ellipse(ctx, -0.15, 0.0, 0.155, 0.135);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
    eye(ctx, -0.1, -0.02, 0.03, "asleep", c.eye, line);
    ellipse(ctx, -0.005, 0.0, 0.022, 0.016);
    ctx.fillStyle = NOSE;
    ctx.fill();
    blush(ctx, -0.115, 0.05, 0.04, 0.025, "242, 137, 154", 0.5);
    ctx.restore();
  }

  // Sitting back and looking out: mewing, or yawning when it wakes.
  // Origin: where it sits.
  function drawSitting(ctx, k, c, line) {
    const yawn = k.face === "yawn";
    const fur = c.fur;
    // Tail round to the side.
    drawTail(ctx, [[0.12, 0.02], [0.34, -0.01], [0.37, -0.22 + k.tail * 0.05]], 0.085, 0.07, fur, c.stripe, line);
    // Body and haunches as one shape: outlines first, then fills.
    const body = (fresh = true) => {
      if (fresh) ctx.beginPath();
      ctx.moveTo(-0.2, 0.04);
      ctx.bezierCurveTo(-0.24, -0.16, -0.14, -0.3, 0, -0.3);
      ctx.bezierCurveTo(0.14, -0.3, 0.24, -0.16, 0.2, 0.04);
      ctx.closePath();
      for (const side of [-1, 1]) {
        ctx.moveTo(side * 0.14 + 0.1, -0.02);
        ctx.ellipse(side * 0.14, -0.02, 0.1, 0.075, side * 0.35, 0, TAU);
      }
    };
    const feet = [-1, 1].map((side) => [[side * 0.17, 0.0], [side * 0.215, 0.025]]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    body();
    ctx.stroke();
    feet.forEach((foot) => legInk(ctx, foot, 0.08, 0.07, line));
    ctx.fillStyle = fur;
    body();
    ctx.fill();
    feet.forEach((foot) => legFill(ctx, foot, 0.08, 0.07, fur, c.light, line, { mitten: 0.05 }));
    ctx.save();
    body();
    ctx.clip();
    // Stripes over its shoulders; a pale bib from under its chin.
    if (c.stripe) {
      for (const side of [-1, 1]) crease(ctx, [[side * 0.11, -0.33], [side * 0.16, -0.23], [side * 0.18, -0.15]], 0.04, c.stripe, 0.5);
    }
    ctx.beginPath();
    furEdge([[-0.1, -0.31], [-0.08, -0.2], [-0.035, -0.135], [0, -0.115], [0.035, -0.135], [0.08, -0.2], [0.1, -0.31]], 0.012, 6).forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = c.light;
    ctx.fill();
    ctx.restore();
    // Front legs, down in front of its chest (the one batting is up): no
    // outline where they come out of it.
    const bat = k.bat > 0.05 ? k.batSide || 1 : 0;
    [-1, 1].forEach((side) => {
      if (side === bat) return;
      const points = [[side * 0.07, -0.1], [side * 0.075, -0.04], [side * 0.08, 0.02]];
      const root = (fresh = true) => {
        if (fresh) ctx.beginPath();
        ctx.moveTo(side * 0.07 + 0.075, -0.115);
        ctx.ellipse(side * 0.07, -0.115, 0.075, 0.06, 0, 0, TAU);
      };
      legInk(ctx, points, 0.08, 0.072, line, root);
      legFill(ctx, points, 0.08, 0.072, fur, c.light, line, { mitten: 0.055 });
    });
    // Head, facing out.
    const hy = -0.42 - (yawn ? 0.03 : 0);
    ear(ctx, -0.12, hy - 0.08, 0.09, -0.3, fur, line);
    ear(ctx, 0.12, hy - 0.08, 0.09, 0.3, fur, line);
    ellipse(ctx, 0, hy, 0.19, 0.16);
    ink(ctx, fur, line);
    ctx.save();
    ellipse(ctx, 0, hy, 0.19, 0.16);
    ctx.clip();
    if (c.stripe) brow(ctx, hy - 0.16, 0.04, 0.026, c.stripe);
    muzzle(ctx, 0, hy + 0.045, 0.13, c.light);
    ctx.restore();
    ellipse(ctx, 0, hy, 0.19, 0.16);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
    const look = yawn ? "asleep" : "open";
    eye(ctx, -0.075, hy - 0.025, 0.042, look, c.eye, line);
    eye(ctx, 0.075, hy - 0.025, 0.042, look, c.eye, line);
    blush(ctx, -0.115, hy + 0.04, 0.035, 0.022, "242, 137, 154", 0.45);
    blush(ctx, 0.115, hy + 0.04, 0.035, 0.022, "242, 137, 154", 0.45);
    ctx.beginPath();
    ctx.moveTo(-0.02, hy + 0.035);
    ctx.lineTo(0.02, hy + 0.035);
    ctx.lineTo(0, hy + 0.055);
    ctx.closePath();
    ink(ctx, NOSE, line * 0.8);
    const open = yawn ? 0.9 : k.mouth;
    ellipse(ctx, 0, hy + 0.095, 0.035 + open * 0.015, 0.012 + open * 0.035);
    ink(ctx, MOUTH, line * 0.8);
    if (open > 0.3) {
      ellipse(ctx, 0, hy + 0.11 + open * 0.015, 0.022, 0.012);
      ctx.fillStyle = NOSE;
      ctx.fill();
    }
    whiskers(ctx, 0, hy + 0.055, 0.15, line);
    // A paw up, batting at the yarn, its pink pads showing.
    if (bat) {
      const side = bat;
      const tip = [side * (0.12 + 0.1 * k.bat), -0.12 - 0.2 * k.bat];
      const points = [[side * 0.07, -0.15], [side * (0.1 + 0.04 * k.bat), -0.15 - 0.08 * k.bat], tip];
      const root = (fresh = true) => {
        if (fresh) ctx.beginPath();
        ctx.moveTo(side * 0.07 + 0.065, -0.15);
        ctx.arc(side * 0.07, -0.15, 0.065, 0, TAU);
      };
      legInk(ctx, points, 0.08, 0.075, line, root);
      const paw = legFill(ctx, points, 0.08, 0.075, fur, c.light, line, { mitten: 0.065, toes: false });
      pads(ctx, paw.x - Math.cos(paw.along) * 0.004, paw.y - Math.sin(paw.along) * 0.004, 0.075, paw.along + Math.PI / 2, PAD);
    }
  }

  // The ball of yarn's loose string on the floor, a curve in ball radii
  // from its middle.
  const YARN_STRING = [[0.7, 0.6], [1.6, 1.4], [2.2, 0.4], [2.8, 1.1]];

  // A ball of yarn of radius r, rolled round by spin; its loose end trails
  // on the floor unless it dangles.
  // Its shadow is on the floor z below it (none when it is high or held).
  function drawYarn(ctx, r, spin, line, trail = true, z = 0) {
    if (trail && z < r * 0.8) {
      ellipse(ctx, 0, r * 0.85 + z, r * 1.1 * (1 - z / (r * 2)), r * 0.25);
      ctx.fillStyle = SHADOW;
      ctx.fill();
    }
    ellipse(ctx, 0, 0, r, r);
    ink(ctx, "#F7A8B8", line);
    ctx.save();
    ellipse(ctx, 0, 0, r, r);
    ctx.clip();
    ctx.rotate(spin);
    ctx.strokeStyle = "rgba(200, 90, 120, 0.55)";
    ctx.lineWidth = line;
    for (let k = -3; k <= 3; k += 1) {
      ctx.beginPath();
      ctx.ellipse(k * r * 0.28, 0, r * 0.4, r * 1.1, 0.5, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    if (!trail) return;
    const [a, b, c, d] = YARN_STRING;
    ctx.beginPath();
    ctx.moveTo(a[0] * r, a[1] * r);
    ctx.bezierCurveTo(b[0] * r, b[1] * r, c[0] * r, c[1] * r, d[0] * r, d[1] * r);
    ctx.strokeStyle = "#E8879B";
    ctx.lineWidth = line;
    ctx.stroke();
  }

  // The mother's bowl of cat food (food 0 to 1), w wide, its foot at y = 0.
  function drawBowl(ctx, w, food, line) {
    const h = w * 0.32;
    const top = -h * 0.75;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, top);
    ctx.lineTo(w * 0.5, top);
    ctx.lineTo(w * 0.42, -h * 0.08);
    ctx.quadraticCurveTo(w * 0.4, 0, w * 0.32, 0);
    ctx.lineTo(-w * 0.32, 0);
    ctx.quadraticCurveTo(-w * 0.4, 0, -w * 0.42, -h * 0.08);
    ctx.closePath();
    ink(ctx, "#F48FB6", line);
    ellipse(ctx, 0, top, w * 0.5, w * 0.135);
    ink(ctx, "#FFC7DB", line);

    // Keep both rows of kibble inside the opening, behind the front lip.
    const opening = () => ellipse(ctx, 0, top, w * 0.425, w * 0.09);
    opening();
    ctx.fillStyle = "#993F63";
    ctx.fill();
    ctx.save();
    ctx.clip();
    const bites = Math.ceil(food * 5);
    for (const [x, y, bite] of [[-2, -1, 2], [0, -1, 1], [2, -1, 4], [-1, 1, 3], [1, 1, 5]]) {
      if (bite > bites) continue;
      ellipse(ctx, x * w * 0.123, top + y * w * 0.032, w * 0.099, w * 0.063);
      ink(ctx, bite % 2 ? "#FFB35F" : "#E58744", line * 0.75);
    }
    ctx.restore();
    opening();
    ink(ctx, null, line * 0.75);
  }

  // A wicker basket w wide, its foot at y = 0: the inside (back) or the
  // side and rim (front).
  function drawBasket(ctx, w, front, line) {
    const h = w * 0.48;
    const rim = { y: -h, rx: w * 0.5, ry: w * 0.13 };
    if (!front) {
      ellipse(ctx, 0, rim.y, rim.rx, rim.ry);
      ink(ctx, "#9C6236", line);
      ellipse(ctx, 0, rim.y + rim.ry * 0.15, rim.rx * 0.86, rim.ry * 0.7);
      ctx.fillStyle = "#6E4325";
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-rim.rx, rim.y);
    ctx.lineTo(-rim.rx * 0.8, -h * 0.05);
    ctx.quadraticCurveTo(-rim.rx * 0.76, 0, -rim.rx * 0.6, 0);
    ctx.lineTo(rim.rx * 0.6, 0);
    ctx.quadraticCurveTo(rim.rx * 0.76, 0, rim.rx * 0.8, -h * 0.05);
    ctx.lineTo(rim.rx, rim.y);
    ctx.ellipse(0, rim.y, rim.rx, rim.ry, 0, 0, Math.PI);
    ctx.closePath();
    ink(ctx, "#D8A15B", line);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "#9C6236";
    ctx.lineWidth = line * 0.8;
    for (let k = 1; k <= 3; k += 1) {
      ctx.beginPath();
      ctx.ellipse(0, rim.y + (k / 4) * h * 1.05, rim.rx, rim.ry, 0, 0, Math.PI);
      ctx.stroke();
    }
    for (let k = -3; k <= 3; k += 1) {
      ctx.beginPath();
      ctx.moveTo(k * rim.rx * 0.28, rim.y + rim.ry);
      ctx.lineTo(k * rim.rx * 0.24, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, rim.y, rim.rx, rim.ry, 0, 0, Math.PI);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
  }

  // Curled up asleep. Origin: the middle of the curl.
  function drawAsleep(ctx, k, c, line) {
    const breath = 1 + k.breath * 0.035;
    const body = (fresh = true) => {
      if (fresh) ctx.beginPath();
      ctx.moveTo(0.27 * breath, 0);
      ctx.ellipse(0, 0, 0.27 * breath, 0.17 * breath, 0, 0, TAU);
    };
    body();
    ink(ctx, c.fur, line);
    if (c.stripe) {
      ctx.save();
      body();
      ctx.clip();
      for (const x of [-0.02, 0.1, 0.2]) crease(ctx, [[x - 0.02, -0.22], [x + 0.03, -0.12], [x + 0.03, -0.05], [x, 0.0]], 0.04, c.stripe, 0.5);
      ctx.restore();
    }
    // Tail wrapped round the front.
    drawTail(ctx, [[0.25, 0.05], [0.14, 0.17], [-0.12, 0.17]], 0.08, 0.065, c.fur, c.stripe, line);
    // A front paw tucked under its chin.
    const paw = [[-0.06, 0.1], [-0.17, 0.125], [-0.27, 0.125]];
    legInk(ctx, paw, 0.072, 0.066, line, body);
    legFill(ctx, paw, 0.072, 0.066, c.fur, c.light, line, { mitten: 0.05 });
    // Head resting on it.
    ear(ctx, -0.26, -0.05, 0.075, -0.6, c.fur, line);
    ear(ctx, -0.12, -0.1, 0.075, 0.1, c.fur, line);
    ellipse(ctx, -0.17, 0.0, 0.14, 0.12);
    ink(ctx, c.fur, line);
    ctx.save();
    ellipse(ctx, -0.17, 0.0, 0.14, 0.12);
    ctx.clip();
    if (c.stripe) brow(ctx, -0.12, 0.03, 0.02, c.stripe);
    muzzle(ctx, -0.17, 0.035, 0.09, c.light);
    ctx.restore();
    ellipse(ctx, -0.17, 0.0, 0.14, 0.12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
    eye(ctx, -0.22, -0.01, 0.027, "asleep", c.eye, line);
    eye(ctx, -0.12, -0.01, 0.027, "asleep", c.eye, line);
    ellipse(ctx, -0.17, 0.035, 0.016, 0.011);
    ctx.fillStyle = NOSE;
    ctx.fill();
  }

  // The window's crossbars: drawn again over the snow falling outside.
  function drawCrossbars(ctx, win) {
    ctx.strokeStyle = "#FFF6DA";
    ctx.lineWidth = Math.max(5, win.w * 0.05);
    ctx.beginPath();
    ctx.moveTo(win.x, win.y - win.h / 2);
    ctx.lineTo(win.x, win.y + win.h / 2);
    ctx.moveTo(win.x - win.w / 2, win.y);
    ctx.lineTo(win.x + win.w / 2, win.y);
    ctx.stroke();
  }

  function paintRoom(ctx, W, H, geo) {
    const { floor, unit: M, bed } = geo;
    const rng = seeded(23);
    const line = clamp(M * 0.008, 1.5, 2.6);
    // Wallpaper with little hearts.
    ctx.fillStyle = "#EDE7FB";
    ctx.fillRect(0, 0, W, floor);
    ctx.fillStyle = "rgba(201, 180, 240, 0.5)";
    const step = Math.max(34, M * 0.16);
    for (let y = step * 0.5, row = 0; y < floor - 10; y += step, row += 1) {
      for (let x = (row % 2) * step * 0.5 + step * 0.25; x < W; x += step) {
        const r = step * 0.08;
        ctx.beginPath();
        ctx.moveTo(x, y + r * 1.2);
        ctx.bezierCurveTo(x - r * 2, y - r * 0.2, x - r, y - r * 1.6, x, y - r * 0.5);
        ctx.bezierCurveTo(x + r, y - r * 1.6, x + r * 2, y - r * 0.2, x, y + r * 1.2);
        ctx.fill();
      }
    }
    // A window with the sky and curtains.
    const win = geo.window;
    ctx.beginPath();
    ctx.rect(win.x - win.w / 2, win.y - win.h / 2, win.w, win.h);
    const sky = ctx.createLinearGradient(0, win.y - win.h / 2, 0, win.y + win.h / 2);
    sky.addColorStop(0, "#BDE6F6");
    sky.addColorStop(1, "#E6F6FB");
    ink(ctx, sky, line);
    ctx.fillStyle = "#FFFFFF";
    for (const [dx, dy, r] of [[-0.18, -0.12, 0.13], [-0.05, -0.16, 0.11], [0.06, -0.1, 0.1]]) {
      ellipse(ctx, win.x + dx * win.w, win.y + dy * win.h, r * win.w, r * win.w * 0.7);
      ctx.fill();
    }
    if (Festive.SNOW) {
      // Snowy hills outside.
      ctx.save();
      ctx.beginPath();
      ctx.rect(win.x - win.w / 2, win.y - win.h / 2, win.w, win.h);
      ctx.clip();
      for (const [dx, dy, rx, color] of [[0.3, 0.55, 0.5, "#D5E6F5"], [-0.25, 0.6, 0.55, "#F4F9FF"]]) {
        ellipse(ctx, win.x + dx * win.w, win.y + dy * win.h, rx * win.w, win.h * 0.32);
        ink(ctx, color, line * 0.6);
      }
      ctx.restore();
    }
    drawCrossbars(ctx, win);
    ctx.beginPath();
    ctx.rect(win.x - win.w / 2, win.y - win.h / 2, win.w, win.h);
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(win.x - win.w * 0.62, win.y + win.h / 2, win.w * 1.24, Math.max(6, win.h * 0.06));
    ink(ctx, "#FFF6DA", line);
    for (const side of [-1, 1]) {
      const x = win.x + side * win.w * 0.5;
      ctx.beginPath();
      ctx.moveTo(x - side * win.w * 0.02, win.y - win.h * 0.58);
      ctx.lineTo(x + side * win.w * 0.16, win.y - win.h * 0.58);
      ctx.quadraticCurveTo(x + side * win.w * 0.12, win.y, x + side * win.w * 0.2, win.y + win.h * 0.5);
      ctx.lineTo(x + side * win.w * 0.02, win.y + win.h * 0.5);
      ctx.quadraticCurveTo(x - side * win.w * 0.04, win.y, x - side * win.w * 0.02, win.y - win.h * 0.58);
      ctx.closePath();
      ink(ctx, "#FFD7DB", line);
    }
    ctx.beginPath();
    ctx.rect(win.x - win.w * 0.75, win.y - win.h * 0.62, win.w * 1.5, Math.max(4, win.h * 0.04));
    ink(ctx, "#C9A27A", line);
    // Snow on the sill, lights along the wall, and a rail for the stockings
    // if they don't hang from the sill (festive.js hangs them).
    if (Festive.SNOW) Festive.cap(ctx, [[win.x - win.w * 0.36, win.y + win.h / 2], [win.x + win.w * 0.36, win.y + win.h / 2]], Math.max(4, win.h * 0.05), line * 0.7);
    if (Festive.CHRISTMAS) {
      const end = win.x - win.w * 0.8;
      const swags = Math.max(2, Math.round(end / 170));
      for (let k = 0; k < swags; k += 1) {
        Festive.lights(ctx, (end * k) / swags, 7, (end * (k + 1)) / swags, 7, Math.min(26, floor * 0.09), Math.max(18, floor * 0.09), clamp(floor * 0.022, 3.5, 7), k * 2);
      }
      const { stockings } = geo;
      if (stockings.rail) {
        ctx.beginPath();
        ctx.rect(stockings.x - stockings.size * 1.4, stockings.y - stockings.size * 0.06, stockings.size * 2.8, stockings.size * 0.12);
        ink(ctx, "#C9A27A", line);
      }
    }
    // Floorboards and the skirting board.
    const wood = ctx.createLinearGradient(0, floor, 0, H);
    wood.addColorStop(0, "#E9C79F");
    wood.addColorStop(1, "#DDB487");
    ctx.fillStyle = wood;
    ctx.fillRect(0, floor, W, H - floor);
    ctx.strokeStyle = "rgba(120, 80, 50, 0.22)";
    ctx.lineWidth = line * 0.8;
    const board = Math.max(22, (H - floor) / 7);
    for (let y = floor + board, row = 0; y < H; y += board, row += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      for (let x = (row % 2 ? 0.3 : 0.75) * W * 0.5; x < W; x += W * 0.5) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - board);
      }
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.rect(-4, floor - Math.max(8, M * 0.035), W + 8, Math.max(8, M * 0.035));
    ink(ctx, "#FFF6DA", line);
    // A round rug under the bed.
    ellipse(ctx, bed.x, bed.y + bed.ry * 0.25, bed.rx * 1.25, bed.ry * 1.3);
    ink(ctx, "#C9EDD3", line);
    ellipse(ctx, bed.x, bed.y + bed.ry * 0.25, bed.rx * 1.08, bed.ry * 1.1);
    ctx.lineWidth = line * 1.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.setLineDash([line * 4, line * 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    Festive.tree(ctx, geo.tree.x, geo.tree.y, geo.tree.h, { indoors: true });
    // The ball of yarn is a sprite (it rolls out to play).
    // The bed: its rim all round, and the cushion inside. The near rim is
    // drawn again over the cats.
    ellipse(ctx, bed.x, bed.y + bed.ry * 0.18, bed.rx * 1.02, bed.ry * 0.95);
    ctx.fillStyle = SHADOW;
    ctx.fill();
    ellipse(ctx, bed.x, bed.y, bed.rx, bed.ry);
    ink(ctx, "#C7B6F0", line);
    const cushion = ctx.createRadialGradient(bed.x, bed.y + bed.ry * 0.1, bed.rx * 0.1, bed.x, bed.y + bed.ry * 0.1, bed.rx * 0.8);
    cushion.addColorStop(0, "#FFF8EC");
    cushion.addColorStop(1, "#F5E2CC");
    ellipse(ctx, bed.x, bed.y + bed.inset, bed.rx * bed.inner, bed.ry * bed.innerY);
    ink(ctx, cushion, line);
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    for (let k = 0; k < 10; k += 1) {
      const a = rng() * TAU;
      ellipse(ctx, bed.x + Math.cos(a) * bed.rx * 0.88, bed.y - bed.ry * 0.45 + Math.sin(a) * bed.ry * 0.25, 4, 3);
      ctx.fill();
    }
  }

  // The near half of the bed's rim, drawn over the cats so they sit in it.
  function drawRim(ctx, bed, line) {
    ctx.beginPath();
    ctx.ellipse(0, 0, bed.rx, bed.ry, 0, 0, Math.PI);
    ctx.ellipse(0, bed.inset, bed.rx * bed.inner, bed.ry * bed.innerY, 0, Math.PI, 0, true);
    ctx.closePath();
    ink(ctx, "#C7B6F0", line);
    // Stitching along the rim.
    ctx.save();
    ctx.setLineDash([line * 3, line * 3]);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.ellipse(0, bed.inset * 0.5, (bed.rx + bed.rx * bed.inner) / 2, (bed.ry + bed.ry * bed.innerY) / 2 + bed.inset * 0.3, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.restore();
  }

  // options as for PetKit.board, plus sound: { mew(index, pitch), yawn(index,
  // pitch), purr(on), kittenPurr(), trill(), bowl(), munch(), roll(), bat(),
  // shiny(), point(score), miss(), best() }.
  function create(options) {
    const sound = options.sound || {};
    const play = (name, ...args) => sound[name]?.(...args);
    const random = Math.random;
    let geo = null;
    let kit = null;
    let motherSprite;
    let rimSprite;
    let yarnSprite;
    let bowlSprite;
    const kittenSprites = [];
    const basketBacks = [];
    const basketFronts = [];
    // Their care (pet-care.js) and how they look because of it.
    let care = null;
    let look = null;
    let tendedAt = -Infinity;
    let savedAt = -Infinity;
    const talker = PetTalk.createTalker(random);
    // The mother's bowl, and the ball of yarn: resting in its corner, out in
    // front of the bed to play (Yarn), going back, dangling from a finger
    // (held), loose on the floor after a drop or a tap, or caught by a
    // kitten. (x, y) is where it touches the floor, z its height above it;
    // a dangling ball's (x, y) is where it is, fx, fy the finger.
    const bowl = { shown: false, food: 0, x: 0, y: 0 };
    const yarn = {
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, mode: "rest", since: 0, goal: 0, placed: false,
      held: null, fx: 0, fy: 0, catcher: null,
    };
    let thread = null;
    // Floor things' drawing order, nearest last (floorOrder).
    let floorRanks = new Map();
    // The Peekaboo game: its baskets and which kitten is up.
    let game = null;
    let resultsUntil = 0;

    const mother = {
      breathPhase: 0, breath: 0, tail: 0, tailPhase: 0, eyes: "open", mouth: 0, headTurn: 0, headDrop: 0, earFlick: 0,
      blinkUntil: 0, nextBlink: 3, slowBlink: 0, lastStroke: -10, purring: false, trillUntil: 0, nextHeart: 0,
      asleep: false, allAsleepSince: null, nextFlick: 4, jitter: 0, fluff: 0, eatUntil: 0, nextMunch: 0,
    };
    const kittens = KITTENS.map((colors, index) => ({
      index, colors, state: "nurse", since: 0, full: START_FULL[index], sleepFor: 0,
      x: 0, y: 0, knead: 0, kneadPhase: random() * TAU, suck: 0, tail: 0, tailPhase: random() * TAU,
      breath: 0, breathPhase: random() * TAU, lean: 0, mouth: 0, nextZ: 0, lastStroke: -10, nextHeart: 0,
      placed: false, bat: 0, batSide: 1, nextBat: 0, hop: 0, pop: 0,
      // A leap under way, the drawing's origin last drawn, and on the floor
      // a jump for the yarn, a run and a mew up at it.
      leap: null, origin: null, reach: 0, hitAt: 0, runPhase: 0, nextMew: 0, mewAt: -10,
    }));

    // A drinking kitten's nose, at its mother's tummy: high enough that its
    // body (bigger as it grows) stays behind the bed's front rim.
    function anchor(index) {
      const { bed, unit: M } = geo;
      const K = geo.kitten;
      const x = bed.x + [-0.17, 0.02, 0.2][index] * M;
      let y = bed.y + 0.05 * M;
      NURSE_REACH[index].forEach(([dx, dy]) => { y = Math.min(y, bedFront(x + dx * K) - (dy + 0.05) * K); });
      return { x, y };
    }

    function sitSpot(index) {
      const a = anchor(index);
      return { x: a.x, y: a.y + geo.kitten * 0.62 };
    }

    function sleepSpot(index) {
      const { bed, unit: M } = geo;
      return { x: bed.x + [-0.25, 0.0, 0.26][index] * M, y: bed.y + 0.17 * M };
    }

    // Sitting up where it naps, yawning.
    function yawnSpot(index) {
      const spot = sleepSpot(index);
      return { x: spot.x, y: spot.y + geo.kitten * 0.12 };
    }

    // In front of the bed, at the rim, to play with the yarn.
    function playSpot(index) {
      const { bed, unit: M } = geo;
      const x = bed.x + [-0.34, 0, 0.34][index] * Math.min(M, geo.width * 0.9);
      return { x, y: clamp(geo.playY - geo.kitten * 0.2, floorTop(x), Math.max(floorTop(x), floorBottom())) };
    }

    // In its basket, up by pop (0 is down out of sight).
    function peekSpot(index, pop) {
      const basket = geo.baskets[index];
      return { x: basket.x, y: basket.y - basket.w * 0.35 + (1 - pop) * geo.kitten * 0.75 };
    }

    // ---------- Edges ----------

    // The bottom of the bed's front rim at x (its widest line past its ends).
    function bedFront(x) {
      const { bed } = geo;
      const dx = (x - bed.x) / bed.rx;
      return Math.abs(dx) < 1 ? bed.y + bed.ry * Math.sqrt(1 - dx * dx) : bed.y;
    }

    // The top of the bed's front rim at x: the cushion's near edge, or the
    // rim's widest line past the cushion's ends.
    function bedLip(x) {
      const { bed } = geo;
      const dx = (x - bed.x) / (bed.rx * bed.inner);
      return Math.abs(dx) < 1 ? bed.y + bed.inset + bed.ry * bed.innerY * Math.sqrt(1 - dx * dx) : bed.y;
    }

    // The top of basket index's rim over x, or Infinity beside it. (Its
    // front dips below this, but a kitten going over the rim's end must
    // clear the line it ends on.)
    function basketLip(index, x) {
      const basket = geo.baskets[index];
      return Math.abs(x - basket.x) < basket.w * 0.5 ? basket.y - basket.w * 0.48 : Infinity;
    }

    // The highest edge of place under a kitten's width at x (the edges are
    // curves, so the highest is at an end or the middle).
    function edgeUnder(place, index, x) {
      const half = geo.kitten * 0.4;
      const edge = place === "bed" ? bedLip : place === "basket" ? (at) => basketLip(index, at) : () => Infinity;
      return Math.min(edge(x - half), edge(x), edge(x + half));
    }

    // Where a kitten's feet may be on the floor at x: in front of the bed's
    // rim, and on the stage.
    function floorTop(x) {
      return bedFront(x) - geo.kitten * 0.12;
    }

    function floorBottom() {
      return geo.height - geo.kitten * 0.1;
    }

    // Where the loose ball may roll at x (its middle).
    function groundTop(x) {
      return bedFront(x) + geo.yarn.r * 0.4;
    }

    function groundBottom() {
      return geo.height - geo.yarn.r - 3;
    }

    // ---------- Where they go ----------

    // Chasing the yarn: under it, the three side by side in their order;
    // the one going for a slowing ball goes right to it.
    function chaseSpot(kitten) {
      const K = geo.kitten;
      const r = geo.yarn.r;
      const catcher = yarn.catcher;
      // A caught ball is in its catcher's paws: it stays put, and the
      // others crowd round it.
      if (yarn.mode === "caught" && kittens[catcher]) {
        const holder = kittens[catcher];
        if (kitten === holder) return { x: kitten.x, y: kitten.y };
        const x = clamp(holder.x + (kitten.index - catcher) * K * 0.75, K * 0.4, geo.width - K * 0.4);
        return { x, y: clamp(holder.y, floorTop(x), Math.max(floorTop(x), floorBottom())) };
      }
      let offset = (kitten.index - 1) * K * 0.62;
      if (catcher !== null) offset = (kitten.index - catcher) * K * 0.75;
      const x = clamp(yarn.x + offset, K * 0.4, geo.width - K * 0.4);
      // A dangling ball is at a kitten's head height when it can reach it;
      // a loose one is on the floor beside its feet.
      const level = yarn.mode === "held" ? yarn.y + K * 0.6 : yarn.y + r * 0.3;
      return { x, y: clamp(level, floorTop(x), Math.max(floorTop(x), floorBottom())) };
    }

    // Where its drawing's origin goes in its state.
    function spotFor(kitten) {
      if (kitten.state === "play") return playSpot(kitten.index);
      if (kitten.state === "chase") return chaseSpot(kitten);
      if (kitten.state === "peek") return peekSpot(kitten.index, kitten.pop);
      if (kitten.state === "nurse") return anchor(kitten.index);
      if (kitten.state === "sleep") return sleepSpot(kitten.index);
      if (kitten.state === "yawn" || kitten.state === "wake") return yawnSpot(kitten.index);
      return sitSpot(kitten.index);
    }

    // Where its feet are, sitting up, in its state (where a leap starts
    // and ends).
    function feetFor(kitten) {
      if (kitten.state === "nurse" || kitten.state === "mew") return sitSpot(kitten.index);
      if (kitten.state === "sleep" || kitten.state === "yawn" || kitten.state === "wake") return yawnSpot(kitten.index);
      if (kitten.state === "peek") return peekSpot(kitten.index, kitten.pop);
      return spotFor(kitten);
    }

    function setKitten(kitten, state) {
      kitten.state = state;
      kitten.since = kit.clock;
      kit.note(`kitten ${kitten.index} ${state}`);
    }

    // To a new place (the floor, a basket, back to the bed): it sits up, and
    // after delay leaps up out of where it is, across above every edge
    // between, and down into where it goes. It changes layer at the top,
    // where it is clear of both places' edges, so nothing is drawn wrongly
    // over or under it.
    function leap(kitten, state, delay = 0) {
      const from = kitten.leap ? { x: kitten.x, y: kitten.y } : feetFor(kitten);
      const fromPlace = kitten.leap ? placeNow(kitten) : PLACES[kitten.state];
      kitten.mouth = 0;
      kitten.bat = 0;
      kitten.hop = 0;
      kitten.batUntil = 0;
      kitten.hitAt = 0;
      if (state === "peek") kitten.pop = 0;
      setKitten(kitten, state);
      const to = feetFor(kitten);
      const toPlace = PLACES[state];
      const K = geo.kitten;
      // Clear of both places' edges all the way across, with room for its
      // paws, and a hop at least.
      let edge = Infinity;
      for (let step = 0; step <= 6; step += 1) {
        const x = lerp(from.x, to.x, step / 6);
        edge = Math.min(edge, edgeUnder(fromPlace, kitten.index, x), edgeUnder(toPlace, kitten.index, x));
      }
      const top = Math.min(edge - K * 0.18, Math.min(from.y, to.y) - K * 0.3);
      const travel = Math.abs(to.x - from.x) + (from.y - top) + (to.y - top);
      kitten.leap = {
        from, to, fromPlace, toPlace, top,
        at: kit.clock + delay,
        for: clamp(0.45 + travel / (K * 7), 0.55, 1.0),
        dir: Math.abs(to.x - from.x) < K * 0.1 ? 0 : Math.sign(to.x - from.x),
        t: 0,
      };
      kit.note(`kitten ${kitten.index} leaps ${fromPlace} to ${toPlace}`);
    }

    // Up, across and down: the feet at time t (0 to 1) of a leap.
    function leapPoint(l, t) {
      const across = smooth((t - 0.25) / 0.55);
      const x = lerp(l.from.x, l.to.x, across);
      let y;
      if (t < 0.4) {
        const u = t / 0.4;
        y = lerp(l.from.y, l.top, 1 - (1 - u) * (1 - u));
      } else if (t > 0.6) {
        const u = (t - 0.6) / 0.4;
        y = lerp(l.top, l.to.y, u * u);
      } else y = l.top - Math.sin(((t - 0.4) / 0.2) * Math.PI) * geo.kitten * 0.05;
      return { x, y };
    }

    // The place it is drawn in now: a leap's start until its top, then its end.
    function placeNow(kitten) {
      const l = kitten.leap;
      if (!l) return PLACES[kitten.state] || "bed";
      return l.t < 0.5 ? l.fromPlace : l.toPlace;
    }

    // On the floor, nearer (lower) things are drawn over farther ones: the
    // kittens and a loose ball, by where each touches the floor. A ball in
    // a kitten's paws is just in front of it.
    function floorOrder() {
      const items = [];
      kittens.forEach((kitten) => {
        if (placeNow(kitten) !== "floor") return;
        const l = kitten.leap;
        items.push({ thing: kitten, y: l ? (l.t < 0.5 ? l.from.y : l.to.y) : kitten.y });
      });
      if (yarn.mode !== "rest" && yarn.mode !== "held") {
        const holder = yarn.mode === "caught" ? kittens[yarn.catcher] : null;
        items.push({ thing: yarn, y: holder ? holder.y + 1 : yarn.y + geo.yarn.r * 0.6 });
      }
      items.sort((a, b) => a.y - b.y);
      floorRanks = new Map(items.map((item, rank) => [item.thing, rank]));
    }

    function layerOf(thing) {
      if (thing === yarn) return yarn.mode === "rest" ? Z0 - 1 : yarn.mode === "held" ? Z0 + 60 : Z0 + 50 + (floorRanks.get(yarn) ?? 3);
      const kitten = thing;
      const place = placeNow(kitten);
      if (place === "floor") return Z0 + 50 + (floorRanks.get(kitten) ?? kitten.index);
      if (place === "basket") return Z0 + 31 + kitten.index * 3;
      return Z0 + 2 + kitten.index;
    }

    function fallAsleep(kitten) {
      setKitten(kitten, "sleep");
      kitten.sleepFor = SLEEP_LEAST + random() * (SLEEP_MOST - SLEEP_LEAST);
      kitten.nextZ = kit.clock + 0.8;
    }

    function wakeMother() {
      if (!mother.asleep) return;
      mother.asleep = false;
      mother.allAsleepSince = null;
    }

    // ---------- Care ----------

    function tend(save = false) {
      const now = kit.now();
      PetCare.advance(care, now);
      look = PetCare.looks(care, now);
      mother.fluff = look.levels.fluff;
      // The kittens grow into young cats.
      const scale = 0.85 + 0.27 * look.grown;
      if (geo && Math.abs(scale - geo.kittenScale) > 0.01) sizeKittens(scale);
      tendedAt = kit.clock;
      if (save) {
        kit.save(care);
        savedAt = kit.clock;
      }
    }

    function showNeeds() {
      if (!look) return;
      const name = look.need;
      const busy = game || mother.eatUntil > kit.clock || yarnOut();
      kit.think(name && !busy ? NEED_ICONS[name] : null);
      const help = name && !game ? PetCare.help("kittens", name) : null;
      kit.want(help === "feed" || help === "yarn" ? help : null);
      kit.showButton("yarn", look.shows.play && yarn.mode === "rest");
    }

    function talk() {
      if (!look || kit.talking()) return;
      tend();
      kit.say(PetTalk.next(talker, PetTalk.facts("kittens", look, PetCare.KINDS.kittens.order)));
    }

    function sizeKittens(scale) {
      geo.kittenScale = scale;
      geo.kitten = geo.unit * 0.34 * scale;
      const K = geo.kitten;
      // The dangling ball's thread, long enough to swing.
      geo.rope = Math.max(geo.yarn.r * 4, K * 0.8);
      // A few pixels spare: on a small screen the outline's least width is
      // wide for a little kitten.
      kittenSprites.forEach((one) => one.size(K * 1.5 + 6, K * 1.9 + 6, K * 0.75 + 3, K * 0.78 + 3));
    }

    // Dinner: a bowl beside the bed, and the mother leans down to eat.
    function feed() {
      if (game || mother.eatUntil > kit.clock) return;
      wakeMother();
      Object.assign(bowl, { shown: true, food: 1, ...geo.bowl });
      mother.eatUntil = kit.clock + EAT_FOR;
      mother.nextMunch = kit.clock + 0.5;
      play("bowl");
      kit.note("mother eat");
    }

    // The yarn is out of its corner: played with, dangled, loose or caught.
    function yarnOut() {
      return yarn.mode !== "rest" && yarn.mode !== "out";
    }

    // All three come out onto the floor to state (play or chase), sleepy
    // ones with a squeak, one just after another.
    function kittensOut(state) {
      kittens.forEach((kitten, turn) => {
        if (PLACES[kitten.state] === "floor") {
          if (kitten.state !== state) setKitten(kitten, state);
          return;
        }
        if (kitten.state === "sleep" || kitten.state === "yawn") play("yawn", kitten.index, kitten.colors.pitch);
        leap(kitten, state, turn * LEAP_STAGGER);
        kitten.nextBat = kit.clock + 0.9 + random() * 0.6;
      });
      wakeMother();
    }

    // Back over the rim to their mother.
    function kittensHome() {
      kittens.filter((kitten) => PLACES[kitten.state] !== "bed").forEach((kitten, turn) => leap(kitten, "nurse", turn * LEAP_STAGGER));
    }

    // The yarn rolls out, and the kittens come to bat it about.
    function startPlay() {
      tend();
      if (game || yarn.mode !== "rest" || !look.shows.play) return;
      Object.assign(yarn, { mode: "in", since: kit.clock, goal: geo.width / 2, z: 0 });
      play("roll");
      kittensOut("play");
      showNeeds();
    }

    // The yarn rolls home to its corner (and lets go of any finger).
    function yarnHome() {
      yarn.mode = "out";
      yarn.held = null;
      yarn.catcher = null;
      yarn.z = 0;
      yarn.vx = yarn.vy = yarn.vz = 0;
      yarn.since = kit.clock;
      yarn.y = clamp(yarn.y, groundTop(yarn.x), groundBottom());
      play("roll");
    }

    function endPlay() {
      yarnHome();
      kittensHome();
      tend(true);
    }

    // ---------- The yarn in a finger ----------

    // Out for a chase: from a tap, a drop, or a fling.
    function loose(vx, vy, vz) {
      const K = geo.kitten;
      const most = K * 8;
      const speed = Math.hypot(vx, vy);
      const scale = speed > most ? most / speed : 1;
      Object.assign(yarn, { mode: "loose", held: null, catcher: null, since: kit.clock, vx: vx * scale, vy: vy * scale, vz });
      if (!kittens.every((kitten) => kitten.state === "chase")) kittensOut("chase");
    }

    function grabYarn(id, x, y) {
      if (game || !geo) return false;
      // Picked up from the floor (or from a kitten's paws).
      if (yarn.mode !== "held") {
        yarn.y -= yarn.z;
        yarn.z = 0;
      }
      Object.assign(yarn, { mode: "held", held: id, catcher: null, since: kit.clock, vx: 0, vy: 0, vz: 0 });
      carryYarn(id, x, y);
      kittensOut("chase");
      play("roll");
      showNeeds();
      return true;
    }

    function carryYarn(id, x, y) {
      if (yarn.held !== id) return;
      yarn.fx = clamp(x, 0, geo.width);
      yarn.fy = clamp(y, 0, geo.height);
    }

    // Let go: it drops to the floor below, swinging on, or flies with a fling.
    function dropYarn(id, x, y, vx, vy) {
      if (yarn.held !== id) return;
      const K = geo.kitten;
      const ground = clamp(yarn.y + K * 0.35, groundTop(yarn.x), groundBottom());
      yarn.z = Math.max(0, ground - yarn.y);
      yarn.y = ground;
      const flung = Math.hypot(vx, vy) > 160;
      const swingX = yarn.vx * 0.5;
      loose(
        flung ? vx * 0.8 + swingX : swingX,
        flung ? vy * 0.35 : 0,
        flung ? clamp(-vy * 0.3, 0, K * 4) : 0,
      );
      play("roll");
      showNeeds();
    }

    // A tap sends it rolling out a little way, for a chase.
    function nudgeYarn() {
      if (game || yarn.mode === "held") return;
      const K = geo.kitten;
      const toward = Math.abs(geo.width / 2 - yarn.x) < K * 0.5 ? (random() < 0.5 ? -1 : 1) : Math.sign(geo.width / 2 - yarn.x);
      yarn.y = clamp(yarn.y, groundTop(yarn.x), groundBottom());
      loose(toward * K * 2.6, -K * 0.4, K * 1.4);
      play("roll");
      showNeeds();
    }

    // One pounces on the slowing ball and holds it.
    function caught(kitten) {
      Object.assign(yarn, { mode: "caught", catcher: kitten.index, since: kit.clock, vx: 0, vy: 0, vz: 0, z: 0 });
      kitten.batUntil = kit.clock + 0.4;
      kitten.batSide = yarn.x >= kitten.x ? 1 : -1;
      kitten.reach = geo.kitten * 0.18;
      play("bat");
      play("mew", kitten.index, kitten.colors.pitch);
      kit.float("pet-heart", kitten.x, kitten.y - geo.kitten * 0.8, { drift: 0, rise: 60, size: 24 });
      PetCare.relieve(care, "play", 0.15, kit.now());
      kit.note(`kitten ${kitten.index} catches the yarn`);
    }

    // The game is over: the yarn goes home and they go back to their mother.
    function endChase() {
      yarnHome();
      kittensHome();
      tend(true);
      showNeeds();
    }

    // ---------- Peekaboo ----------

    function startGame() {
      if (game || !geo) return;
      if (yarnOut()) yarnHome();
      resultsUntil = 0;
      kit.gameDone();
      game = { score: 0, up: null, last: -1, nextAt: kit.clock + 0.7, first: true, hint: -1 };
      // Into the baskets they leap, one after another; the first pops up
      // once all three are in.
      kittens.forEach((kitten, turn) => {
        if (kitten.state === "sleep" || kitten.state === "yawn") play("yawn", kitten.index, kitten.colors.pitch);
        leap(kitten, "peek", turn * LEAP_STAGGER);
      });
      game.nextAt = Math.max(...kittens.map((kitten) => kitten.leap.at + kitten.leap.for)) + 0.4;
      wakeMother();
      kit.gameOn(0);
      kit.say(PetTalk.game("kittens").start);
      kit.note("game start");
      showNeeds();
    }

    function popUp() {
      const choices = [0, 1, 2].filter((index) => index !== game.last && !kittens[index].leap);
      if (!choices.length) return;
      const index = choices[Math.floor(random() * choices.length)];
      game.up = { index, at: kit.clock, limit: POP_FOR + PetKit.gameTime(0, game.score), tapped: false, hurry: false };
      game.last = index;
      play("pop");
    }

    function found() {
      const up = game.up;
      up.tapped = true;
      up.downAt = kit.clock;
      game.score += 1;
      game.first = false;
      game.nextAt = kit.clock + POP_FOR + 0.35;
      const kitten = kittens[up.index];
      play("mew", kitten.index, kitten.colors.pitch);
      kit.gameScore(game.score);
      play("point", game.score);
      const counted = PetTalk.game("kittens").count[game.score - 1];
      if (counted) kit.say(counted);
      kit.float("pet-heart", kitten.x, kitten.y - geo.kitten * 0.7, { drift: 0, rise: 60, size: 24 });
      PetCare.relieve(care, "play", 0.12, kit.now());
      kit.played();
      kit.note(`peek ${game.score}`);
    }

    function endGame(celebrate) {
      const { score } = game;
      game = null;
      const isBest = score > care.best;
      if (isBest) care.best = score;
      if (score > 0) PetCare.relieve(care, "play", 0.5, kit.now());
      tend(true);
      kit.showBest(care.best);
      kit.gameOver({ score, best: care.best, isBest, celebrate });
      kit.note(`game over ${score}`);
      if (celebrate) {
        resultsUntil = kit.clock + 2.8;
        play("miss");
        if (isBest && score > 0) {
          play("best");
          kit.say(PetTalk.game("kittens").best);
        } else kit.say(PetTalk.game("kittens").end);
      }
      // Out of their baskets and back to their mother.
      kittensHome();
      showNeeds();
    }

    function playGame(clock) {
      const up = game.up;
      if (!up) {
        if (clock >= game.nextAt) popUp();
        return;
      }
      const kitten = kittens[up.index];
      const t = clock - up.at;
      if (up.tapped || up.missed) {
        kitten.pop = clamp(1 - (clock - up.downAt) / POP_FOR, 0, 1);
        if (kitten.pop === 0) {
          game.up = null;
          if (up.missed) endGame(true);
        }
        return;
      }
      kitten.pop = clamp(t / POP_FOR, 0, 1);
      // The first one shows where to tap until it is found.
      if (game.first && Math.floor(t / 1.1) !== game.hint) {
        game.hint = Math.floor(t / 1.1);
        kit.float("pet-ring", kitten.x, kitten.y - geo.kitten * 0.45, { rise: 0, ms: 900, size: geo.kitten * 1.1 });
      }
      if (!up.hurry && up.limit - t < 1) up.hurry = true;
      if (t >= up.limit) {
        up.missed = true;
        up.downAt = clock;
      }
    }

    // Dangling from the finger on its thread: it falls, swings and is
    // pulled along by the thread, and stays on the stage.
    function swingYarn(dt) {
      const { width: W, height: H, rope } = geo;
      const r = geo.yarn.r;
      const ox = yarn.x;
      const oy = yarn.y;
      const damp = Math.exp(-1.4 * dt);
      yarn.vy = (yarn.vy + geo.unit * 5 * dt) * damp;
      yarn.vx *= damp;
      yarn.x += yarn.vx * dt;
      yarn.y += yarn.vy * dt;
      const dx = yarn.x - yarn.fx;
      const dy = yarn.y - yarn.fy;
      const d = Math.hypot(dx, dy);
      if (d > rope) {
        yarn.x = yarn.fx + (dx / d) * rope;
        yarn.y = yarn.fy + (dy / d) * rope;
      }
      yarn.x = clamp(yarn.x, r, W - r);
      yarn.y = clamp(yarn.y, r, H - r);
      // Its speed is how far it went (the thread's pull included).
      if (dt > 0) {
        const most = geo.kitten * 9;
        yarn.vx = clamp((yarn.x - ox) / dt, -most, most);
        yarn.vy = clamp((yarn.y - oy) / dt, -most, most);
      }
      yarn.spin += (yarn.x - ox) / Math.max(1, r);
    }

    // Loose on the floor: it falls, bounces, rolls and slows, off the
    // stage's sides and the bed's front.
    function rollYarn(dt) {
      const K = geo.kitten;
      const r = geo.yarn.r;
      yarn.vz -= geo.unit * 6 * dt;
      yarn.z += yarn.vz * dt;
      if (yarn.z <= 0) {
        yarn.z = 0;
        yarn.vz = yarn.vz < -K * 1.2 ? -yarn.vz * 0.42 : 0;
      }
      const before = yarn.x;
      yarn.x += yarn.vx * dt;
      yarn.y += yarn.vy * dt;
      const drag = Math.exp((yarn.z > 0 ? -0.25 : -1.5) * dt);
      yarn.vx *= drag;
      yarn.vy *= drag;
      if (yarn.x < r) { yarn.x = r; yarn.vx = Math.abs(yarn.vx) * 0.6; }
      if (yarn.x > geo.width - r) { yarn.x = geo.width - r; yarn.vx = -Math.abs(yarn.vx) * 0.6; }
      const top = groundTop(yarn.x);
      const bottom = Math.max(top, groundBottom());
      if (yarn.y < top) { yarn.y = top; yarn.vy = Math.abs(yarn.vy) * 0.5; }
      if (yarn.y > bottom) { yarn.y = bottom; yarn.vy = -Math.abs(yarn.vy) * 0.5; }
      yarn.spin += (yarn.x - before) / Math.max(1, r);
    }

    function updateYarn(dt, clock) {
      const rest = geo.yarn;
      if (!yarn.placed) {
        yarn.placed = true;
        yarn.x = rest.x;
        yarn.y = rest.y;
      }
      if (yarn.mode === "held" || yarn.mode === "loose" || yarn.mode === "caught") {
        if (yarn.mode === "held") swingYarn(dt);
        else if (yarn.mode === "loose") {
          rollYarn(dt);
          // Slowing, or chased long enough: the nearest goes for it.
          const slow = yarn.z < geo.kitten * 0.2 && Math.hypot(yarn.vx, yarn.vy) < geo.kitten * 0.8;
          if (yarn.catcher === null && (slow || clock - yarn.since > CHASE_MOST)) {
            const chasers = kittens.filter((kitten) => kitten.state === "chase" && !kitten.leap);
            if (chasers.length) {
              const nearest = chasers.reduce((best, kitten) => (Math.abs(kitten.x - yarn.x) < Math.abs(best.x - yarn.x) ? kitten : best));
              yarn.catcher = nearest.index;
            }
          }
        } else {
          // Held in its catcher's paws, then they go home.
          const catcher = kittens[yarn.catcher];
          if (catcher) {
            yarn.x = catcher.x + catcher.batSide * geo.kitten * 0.08;
            yarn.y = catcher.y - geo.yarn.r * 0.4;
          }
          if (clock - yarn.since >= CAUGHT_FOR) endChase();
        }
        if (yarn.mode !== "rest" && yarn.mode !== "out") PetCare.relieve(care, "play", (dt / PLAY_FOR) * 0.8, kit.now());
        return;
      }
      let goalX = rest.x;
      let goalY = rest.y;
      if (yarn.mode === "in" || yarn.mode === "play") {
        goalY = geo.playY;
        if (yarn.mode === "in" && Math.abs(yarn.x - yarn.goal) < geo.kitten * 0.3) {
          yarn.mode = "play";
          yarn.since = clock;
        }
        if (yarn.mode === "play") {
          // Batted from kitten to kitten.
          if (Math.abs(yarn.x - yarn.goal) < geo.kitten * 0.15 || clock >= (yarn.nextGoal || 0)) {
            const choices = kittens.filter((kitten) => kitten.state === "play").map((kitten) => playSpot(kitten.index).x);
            yarn.goal = choices[Math.floor(random() * choices.length)] ?? geo.width / 2;
            yarn.nextGoal = clock + 1.2;
          }
          PetCare.relieve(care, "play", dt / PLAY_FOR, kit.now());
          if (clock - yarn.since >= PLAY_FOR) endPlay();
        }
        goalX = yarn.goal;
      }
      const before = yarn.x;
      yarn.x = approach(yarn.x, goalX, yarn.mode === "play" ? 3 : 2.2, dt);
      yarn.y = approach(yarn.y, goalY, 2.2, dt);
      yarn.spin += (yarn.x - before) / Math.max(1, rest.r);
      if (yarn.mode === "out" && Math.hypot(yarn.x - rest.x, yarn.y - rest.y) < 2) {
        yarn.mode = "rest";
        yarn.x = rest.x;
        yarn.y = rest.y;
      }
    }

    function update(dt, clock) {
      if (!geo) return;
      if (clock - tendedAt >= 1) tend(clock - savedAt >= 30);
      if (game) playGame(clock);
      if (resultsUntil && clock >= resultsUntil) {
        resultsUntil = 0;
        kit.gameDone();
      }
      updateYarn(dt, clock);
      // The mother at her bowl.
      if (bowl.shown) {
        const left = mother.eatUntil - clock;
        bowl.food = clamp(left / EAT_FOR, 0, 1);
        if (left > 0 && clock >= mother.nextMunch) {
          mother.nextMunch = clock + 0.6;
          play("munch");
          PetCare.relieve(care, "hunger", 0.6 / EAT_FOR, kit.now());
        }
        if (left <= 0) {
          bowl.shown = false;
          PetCare.relieve(care, "hunger", 1, kit.now());
          tend(true);
          play("trill");
          kit.float("pet-heart", geo.bed.x - geo.unit * 0.34, geo.bed.y - geo.unit * 0.4, { drift: 0, rise: 70 });
        }
      }
      const K = geo.kitten;
      // The kittens.
      let sleeping = 0;
      for (const kitten of kittens) {
        const t = clock - kitten.since;
        kitten.tailPhase += dt * (kitten.state === "nurse" ? 3 : 1.5);
        kitten.tail = Math.sin(kitten.tailPhase);
        kitten.breathPhase += dt * 2.4;
        kitten.breath = Math.sin(kitten.breathPhase);
        kitten.lean = [0.42, 0.05, -0.38][kitten.index];
        // Leaping: nothing else until it lands, and on landing it is put
        // straight into its new pose.
        if (kitten.leap) {
          const l = kitten.leap;
          l.t = clamp((clock - l.at) / l.for, 0, 1);
          const at = clock < l.at ? l.from : leapPoint(l, l.t);
          kitten.x = at.x;
          kitten.y = at.y;
          kitten.origin = "feet";
          if (l.t < 1) continue;
          kitten.leap = null;
          kitten.since = clock;
          kit.note(`kitten ${kitten.index} lands`);
        }
        switch (kitten.state) {
          case "nurse":
            kitten.full += dt / FULL_AFTER;
            kitten.kneadPhase += dt * (clock - kitten.lastStroke < 0.4 ? 9 : 4.5);
            if (kitten.full >= 1) {
              kitten.full = 1;
              setKitten(kitten, "yawn");
              play("yawn", kitten.index, kitten.colors.pitch);
            }
            break;
          case "mew":
            kitten.mouth = t < 0.7 ? Math.sin((t / 0.7) * Math.PI) : 0;
            if (t >= MEW_FOR) setKitten(kitten, "nurse");
            break;
          case "yawn":
            if (t >= YAWN_FOR) fallAsleep(kitten);
            break;
          case "sleep":
            sleeping += 1;
            if (clock >= kitten.nextZ) {
              kitten.nextZ = clock + 1.7 + random() * 0.6;
              kit.float("pet-z", kitten.x - K * 0.1, kitten.y - K * 0.3, { drift: 26, rise: 55, ms: 1800, size: Math.max(20, K * 0.16) });
            }
            if (t >= kitten.sleepFor) wakeKitten(kitten);
            break;
          case "wake":
            if (t >= YAWN_FOR) {
              kitten.full = 0;
              setKitten(kitten, "nurse");
            }
            break;
          case "play": {
            // A pounce and a paw at the yarn when it comes by.
            const near = Math.abs(yarn.x - kitten.x) < K * 0.9;
            if (clock >= kitten.nextBat && yarn.mode === "play") {
              kitten.nextBat = clock + 0.7 + random() * 0.9;
              kitten.batUntil = clock + 0.35;
              kitten.batSide = yarn.x >= kitten.x ? 1 : -1;
              if (near) {
                yarn.goal = playSpot((kitten.index + (kitten.batSide > 0 ? 1 : 2)) % 3).x;
                yarn.nextGoal = clock + 1.2;
                play("bat");
              }
              if (random() < 0.25) play("mew", kitten.index, kitten.colors.pitch);
            }
            const batting = clock < (kitten.batUntil || 0);
            kitten.bat = approach(kitten.bat, batting ? 1 : 0, 18, dt);
            kitten.hop = batting ? Math.sin(((kitten.batUntil - clock) / 0.35) * Math.PI) * K * 0.12 : 0;
            break;
          }
          case "chase":
            chase(kitten, dt, clock);
            break;
          case "peek":
            break;
          default:
            setKitten(kitten, "nurse");
        }
        if (kitten.state === "nurse") {
          kitten.knead = (Math.sin(kitten.kneadPhase) + 1) / 2;
          kitten.suck = (Math.sin(kitten.kneadPhase * 2.2) + 1) / 2;
        }
        const spot = spotFor(kitten);
        // A new kind of pose is drawn from a new origin: put it straight
        // there, rather than slide a drinking kitten's body out of the bed.
        const origin = ORIGINS[kitten.state] || "feet";
        if (!kitten.placed || origin !== kitten.origin) {
          kitten.placed = true;
          kitten.origin = origin;
          kitten.x = spot.x;
          kitten.y = spot.y;
        } else if (kitten.state === "chase") {
          // Running after the yarn, at a kitten's pace, with a bob.
          const most = K * RUN_SPEED * dt;
          const dx = clamp(spot.x - kitten.x, -most, most);
          const dy = clamp(spot.y - kitten.y, -most, most);
          kitten.x += dx;
          kitten.y += dy;
          const running = Math.hypot(dx, dy) > most * 0.3;
          kitten.runPhase = running ? kitten.runPhase + dt * 14 : 0;
          if (running && clock >= kitten.batUntil) kitten.hop = Math.abs(Math.sin(kitten.runPhase)) * K * 0.06;
        } else if (kitten.state === "peek") {
          kitten.x = spot.x;
          kitten.y = spot.y;
        } else {
          kitten.x = approach(kitten.x, spot.x, 9, dt);
          kitten.y = approach(kitten.y, spot.y, 9, dt);
        }
        // On the floor it keeps in front of the bed's curved rim.
        if (PLACES[kitten.state] === "floor") kitten.y = clamp(kitten.y, floorTop(kitten.x), Math.max(floorTop(kitten.x), floorBottom()));
      }
      if (game) sleeping = 0;

      // The mother.
      const stroked = clock - mother.lastStroke < PURR_AFTER_STROKE;
      if (stroked !== mother.purring) {
        mother.purring = stroked;
        play("purr", stroked);
      }
      if (sleeping === kittens.length) {
        mother.allAsleepSince ??= clock;
        if (!mother.asleep && !stroked && clock - mother.allAsleepSince > DOZE_AFTER) mother.asleep = true;
      } else {
        mother.allAsleepSince = null;
        mother.asleep = false;
      }
      mother.breathPhase += dt * (mother.asleep ? 1.6 : 2.1);
      mother.breath = Math.sin(mother.breathPhase);
      mother.tailPhase += dt * (mother.asleep ? 0.6 : 1.4);
      mother.tail = Math.sin(mother.tailPhase) * (mother.purring ? 0.4 : 1);
      if (clock >= mother.nextFlick) {
        mother.nextFlick = clock + 3 + random() * 5;
        mother.flickUntil = clock + 0.25;
      }
      mother.earFlick = approach(mother.earFlick, clock < (mother.flickUntil || 0) ? -0.35 : 0, 14, dt);
      const trilling = clock < mother.trillUntil;
      const eating = clock < mother.eatUntil;
      mother.mouth = trilling ? Math.sin(((mother.trillUntil - clock) / 0.5) * Math.PI) : eating ? Math.abs(Math.sin(clock * 9)) * 0.6 : 0;
      if (mother.purring) mother.eyes = "happy";
      else if (mother.asleep) mother.eyes = "asleep";
      else if (clock < mother.blinkUntil) mother.eyes = clock < mother.blinkUntil - mother.slowBlink * 0.5 ? "half" : "asleep";
      else mother.eyes = "open";
      if (clock >= mother.nextBlink) {
        mother.slowBlink = random() < 0.4 ? 1 : 0;
        mother.blinkUntil = clock + (mother.slowBlink ? 0.9 : 0.18);
        mother.nextBlink = clock + 3 + random() * 3.5;
      }
      // Chin up when purring, down when dozing, a look at a mewing kitten.
      const mewing = kittens.find((kitten) => kitten.state === "mew");
      const turnGoal = mother.purring ? -0.22 : mewing ? 0.12 : trilling ? -0.12 : 0;
      mother.headTurn = approach(mother.headTurn, turnGoal, 5, dt);
      mother.headDrop = approach(mother.headDrop, mother.asleep ? 1 : eating ? 0.6 : 0, eating ? 5 : 2, dt);
      mother.jitter = mother.purring ? Math.sin(clock * 160) * 0.6 : 0;
      if (mother.purring && clock - mother.lastStroke < 0.3 && clock >= mother.nextHeart) {
        mother.nextHeart = clock + 0.7;
        const { bed, unit: M } = geo;
        kit.float("pet-heart", bed.x - 0.3 * M + random() * 0.5 * M, bed.y - 0.32 * M, { drift: (random() - 0.5) * 40, rise: 70 });
      }
    }

    // After the yarn: a paw (and a jump for a high one) at a dangling ball
    // in reach, a mew up at one out of reach; a loose ball is batted along
    // while it rolls, and the one going for it pounces when it slows.
    function chase(kitten, dt, clock) {
      const K = geo.kitten;
      const dx = yarn.x - kitten.x;
      if (yarn.mode === "held") {
        const above = kitten.y - yarn.y;
        const reach = Math.abs(dx) < K * 0.8 && above > K * 0.1 && above < K * 1.5;
        if (reach && clock >= kitten.nextBat) {
          kitten.nextBat = clock + 0.55 + random() * 0.7;
          kitten.batUntil = clock + 0.38;
          kitten.batSide = dx >= 0 ? 1 : -1;
          kitten.reach = clamp(above - K * 0.7, 0, K * 0.6);
          kitten.hitAt = clock + 0.14;
        }
        if (!reach && above >= K * 1.5 && clock >= kitten.nextMew) {
          kitten.nextMew = clock + 2.2 + random() * 2.5;
          kitten.mewAt = clock;
          if (random() < 0.6) play("mew", kitten.index, kitten.colors.pitch);
        }
      } else if (yarn.mode === "loose") {
        const level = Math.abs(kitten.y - (yarn.y + geo.yarn.r * 0.3)) < K * 0.45 && yarn.z < K * 0.3;
        if (Math.abs(dx) < K * 0.55 && level && clock >= kitten.nextBat) {
          if (yarn.catcher === kitten.index) caught(kitten);
          else {
            // Batted on along the floor.
            kitten.nextBat = clock + 0.7 + random() * 0.6;
            kitten.batUntil = clock + 0.35;
            kitten.batSide = dx >= 0 ? 1 : -1;
            kitten.reach = 0;
            yarn.vx = kitten.batSide * Math.max(Math.abs(yarn.vx), K * 1.6) * (0.8 + random() * 0.4);
            yarn.vy += (random() - 0.5) * K;
            play("bat");
          }
        }
      }
      // The paw meets a dangling ball: it swings away.
      if (kitten.hitAt && clock >= kitten.hitAt) {
        kitten.hitAt = 0;
        if (yarn.mode === "held" && Math.abs(yarn.x - kitten.x) < K * 0.9) {
          yarn.vx += kitten.batSide * K * 3;
          yarn.vy -= K * 1.4;
          play("bat");
          if (random() < 0.3) play("mew", kitten.index, kitten.colors.pitch);
          PetCare.relieve(care, "play", 0.02, kit.now());
        }
      }
      const batting = clock < (kitten.batUntil || 0);
      kitten.bat = approach(kitten.bat, batting ? 1 : 0, 18, dt);
      kitten.hop = batting ? Math.max(0, Math.sin(((kitten.batUntil - clock) / 0.38) * Math.PI)) * (K * 0.1 + kitten.reach) : 0;
      const mew = clock - kitten.mewAt;
      kitten.mouth = mew < 0.7 ? Math.sin((mew / 0.7) * Math.PI) : 0;
    }

    function wakeKitten(kitten) {
      setKitten(kitten, "wake");
      play("yawn", kitten.index, kitten.colors.pitch);
      wakeMother();
    }

    function render() {
      if (!geo) return;
      const { bed, unit: M } = geo;
      const m = mother;
      // Breathing and a swaying tail are slow: drawn about eight times a
      // second. A blink, a trill, an ear flick or a turn of the head is
      // drawn at once.
      const quick = [m.eyes, q(m.mouth, 6), q(m.headTurn, 30), q(m.headDrop, 12), q(m.earFlick, 12)].join();
      motherSprite.draw(`${q(m.breath, 8)},${q(m.tail, 10)},${q(m.fluff, 10)},${quick}`, (ctx) => {
        ctx.scale(M, M);
        drawMother(ctx, m, clamp(M * 0.008, 1.6, 3) / M);
      }, RESTING_GAP, quick);
      motherSprite.place(bed.x + 0.06 * M + m.jitter, bed.y - 0.1 * M, Z0);
      rimSprite.draw(`${q(M)}`, (ctx) => drawRim(ctx, bed, clamp(M * 0.008, 1.5, 2.6)));
      rimSprite.place(bed.x, bed.y, Z0 + 20);
      const K = geo.kitten;
      const line = clamp(K * 0.016, 1.4, 2.6);
      // Rolling is a steady motion: drawn about twenty times a second. A
      // dangling ball's loose end is its thread, up to the finger.
      const dangling = yarn.mode === "held";
      const lift = yarn.z < geo.yarn.r * 0.8 ? q(yarn.z, 1) : "up";
      yarnSprite.draw(`${q(geo.yarn.r, 2)}:${q(yarn.spin % TAU, 6)}:${dangling}:${lift}`, (ctx) => drawYarn(ctx, geo.yarn.r, yarn.spin, line, !dangling, yarn.z), MOTION_GAP, String(dangling));
      floorOrder();
      yarnSprite.place(yarn.x, yarn.y - yarn.z, layerOf(yarn));
      thread.hidden = !dangling;
      if (dangling) {
        const top = { x: yarn.x, y: yarn.y - geo.yarn.r * 0.85 };
        const length = Math.max(1, Math.hypot(top.x - yarn.fx, top.y - yarn.fy));
        const angle = Math.atan2(top.y - yarn.fy, top.x - yarn.fx);
        thread.style.transform = `translate3d(${yarn.fx.toFixed(1)}px, ${(yarn.fy - 1.5).toFixed(1)}px, 0) rotate(${angle.toFixed(3)}rad) scaleX(${(length / 100).toFixed(3)})`;
      }
      bowlSprite.show(bowl.shown);
      if (bowl.shown) {
        bowlSprite.draw(`${q(geo.bowl.w, 2)}:${Math.ceil(bowl.food * 5)}`, (ctx) => drawBowl(ctx, geo.bowl.w, bowl.food, line));
        bowlSprite.place(bowl.x, bowl.y, Z0 + 25);
      }
      // The baskets stay until the last kitten has leapt out.
      const baskets = Boolean(game) || kittens.some((kitten) => kitten.leap && (kitten.leap.fromPlace === "basket" || kitten.leap.toPlace === "basket"));
      geo.baskets.forEach((basket, index) => {
        basketBacks[index].show(baskets);
        basketFronts[index].show(baskets);
        if (!baskets) return;
        basketBacks[index].draw(String(q(basket.w, 2)), (ctx) => drawBasket(ctx, basket.w, false, line));
        basketBacks[index].place(basket.x, basket.y, Z0 + 30 + index * 3);
        basketFronts[index].draw(String(q(basket.w, 2)), (ctx) => drawBasket(ctx, basket.w, true, line));
        basketFronts[index].place(basket.x, basket.y, Z0 + 32 + index * 3);
      });
      showNeeds();
      if (look?.need) {
        const bubble = clamp(M * 0.2, 46, 66);
        kit.thinkAt(clamp(bed.x - 0.3 * M, bubble / 2 + 4, geo.width - bubble / 2 - 4), Math.max(bubble + 10, bed.y - 0.42 * M), bubble);
      }
      kittens.forEach((kitten, index) => {
        const one = kittenSprites[index];
        const c = kitten.colors;
        const line = clamp(K * 0.016, 1.4, 2.6) / K;
        const l = kitten.leap;
        // In a basket, only the one that is up (or leaping) shows.
        one.show(kitten.state !== "peek" || Boolean(l) || kitten.pop > 0.01);
        let key2;
        let paint;
        // Drinking and sleeping are drawn about eight times a second; a mew,
        // a yawn or a leap smoothly.
        let gap = RESTING_GAP;
        if (l) {
          // Leaning into the leap, stretched out in the air, a paw reaching.
          const t = kit.clock < l.at ? 0 : l.t;
          const air = Math.sin(t * Math.PI);
          const tilt = l.dir * 0.3 * Math.cos(t * Math.PI) * (t > 0 ? 1 : 0);
          kitten.face = "mew";
          kitten.mouth = 0;
          kitten.bat = air * 0.7;
          kitten.batSide = l.dir || 1;
          key2 = `l:${q(tilt, 12)}:${q(air, 8)}:${q(kitten.tail, 5)}:${kitten.batSide}`;
          gap = 0;
          paint = (ctx) => {
            ctx.translate(0, -0.3);
            ctx.rotate(tilt);
            ctx.scale(1 - 0.05 * air, 1 + 0.08 * air);
            ctx.translate(0, 0.3);
            drawSitting(ctx, kitten, c, line);
          };
        } else if (kitten.state === "nurse") {
          key2 = `n:${q(kitten.knead, 6)}:${q(kitten.suck, 4)}:${q(kitten.tail, 6)}`;
          paint = (ctx) => drawNursing(ctx, kitten, c, line);
        } else if (kitten.state === "sleep") {
          key2 = `s:${q(kitten.breath, 5)}`;
          paint = (ctx) => drawAsleep(ctx, kitten, c, line);
        } else {
          kitten.face = kitten.state === "yawn" || kitten.state === "wake" ? "yawn" : "mew";
          key2 = `${kitten.face}:${q(kitten.mouth, 8)}:${q(kitten.tail, 5)}:${q(kitten.bat, 6)}:${kitten.batSide}`;
          gap = 0;
          paint = (ctx) => drawSitting(ctx, kitten, c, line);
        }
        const x = kitten.x;
        const y = kitten.y - kitten.hop;
        // In a basket, only what is over its front shows: it is down inside.
        const inBasket = placeNow(kitten) === "basket";
        if (inBasket) key2 += `:b${q(x, 1)},${q(y, 1)}`;
        // A new pose is drawn at once.
        // (The clip must not outlast this drawing: the next one clears the
        // whole canvas.)
        one.draw(key2, (ctx) => {
          ctx.save();
          if (inBasket) clipToBasket(ctx, index, x, y);
          ctx.scale(K, K);
          paint(ctx);
          ctx.restore();
        }, gap, key2.split(":")[0]);
        const hurry = kitten.state === "peek" && game?.up?.index === index && game.up.hurry ? Math.sin(kit.clock * 30) * K * 0.02 : 0;
        one.place(x + hurry, y, layerOf(kitten));
      });
    }

    // Draws only what shows over basket index's front (and beside it), for
    // a kitten whose origin is at (x, y) on the stage.
    function clipToBasket(ctx, index, x, y) {
      const basket = geo.baskets[index];
      const rx = basket.w * 0.5;
      const ry = basket.w * 0.13;
      const rimY = basket.y - basket.w * 0.48;
      const far = geo.width + geo.height;
      ctx.translate(-x, -y);
      ctx.beginPath();
      ctx.moveTo(-far, -far);
      ctx.lineTo(far * 2, -far);
      ctx.lineTo(far * 2, far * 2);
      ctx.lineTo(basket.x + rx, far * 2);
      ctx.lineTo(basket.x + rx, rimY);
      ctx.ellipse(basket.x, rimY, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(basket.x - rx, far * 2);
      ctx.lineTo(-far, far * 2);
      ctx.closePath();
      ctx.clip();
      ctx.translate(x, y);
    }

    function kittenRect(kitten) {
      const K = geo.kitten;
      if (kitten.leap) return { x: kitten.x, y: kitten.y - K * 0.3, r: Math.max(K * 0.36, 30) };
      if (kitten.state === "peek") {
        const basket = geo.baskets[kitten.index];
        return { x: basket.x, y: basket.y - basket.w * 0.35 - K * 0.35, r: Math.max(K * 0.42, 40) };
      }
      if (kitten.state === "play" || kitten.state === "chase") return { x: kitten.x, y: kitten.y - kitten.hop - K * 0.3, r: Math.max(K * 0.36, 30) };
      if (kitten.state === "nurse") {
        const lean = kitten.lean;
        return { x: kitten.x - Math.sin(lean) * K * 0.42, y: kitten.y + Math.cos(lean) * K * 0.42, r: Math.max(K * 0.36, 30) };
      }
      if (kitten.state === "sleep") return { x: kitten.x - K * 0.05, y: kitten.y, r: Math.max(K * 0.32, 30) };
      return { x: kitten.x, y: kitten.y - K * 0.28, r: Math.max(K * 0.36, 30) };
    }

    function motherRects() {
      const { bed, unit: M } = geo;
      return {
        body: { x: bed.x + 0.08 * M, y: bed.y - 0.1 * M, rx: 0.48 * M, ry: Math.max(0.2 * M, 34) },
        head: { x: bed.x - 0.34 * M, y: bed.y - 0.21 * M, r: Math.max(0.19 * M, 34) },
      };
    }

    // Points along the ball's loose string as drawYarn draws it, from the
    // ball out to its end.
    function stringPoints() {
      const r = geo.yarn.r;
      const [a, b, c, d] = YARN_STRING;
      const points = [];
      for (let k = 0; k <= 8; k += 1) {
        const t = k / 8;
        const u = 1 - t;
        const along = (axis) => u * u * u * a[axis] + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t * t * t * d[axis];
        points.push({ x: yarn.x + along(0) * r, y: yarn.y - yarn.z + along(1) * r });
      }
      return points;
    }

    function hit(x, y) {
      if (!geo) return null;
      if (game) {
        const up = game.up;
        if (up && !up.tapped && !up.missed) {
          const r = kittenRect(kittens[up.index]);
          if (Math.hypot(x - r.x, y - r.y) <= r.r) return { id: "peek", kitten: up.index };
        }
        return null;
      }
      // The ball of yarn, on top: carried by its thread, or tapped away. Its
      // loose string takes a finger too, all the way to its end.
      if (Math.hypot(x - yarn.x, y - (yarn.y - yarn.z)) <= Math.max(geo.yarn.r * 1.7, 30)) return { id: "yarn", carry: true };
      if (yarn.mode !== "held") {
        const reach = Math.max(geo.yarn.r * 0.7, 24);
        if (stringPoints().some((point) => Math.hypot(x - point.x, y - point.y) <= reach)) return { id: "yarn", carry: true };
      }
      let best = null;
      let bestDistance = Infinity;
      for (const kitten of kittens) {
        const r = kittenRect(kitten);
        const distance = Math.hypot(x - r.x, y - r.y);
        if (distance <= r.r && distance < bestDistance) {
          best = kitten;
          bestDistance = distance;
        }
      }
      if (best) return { id: `kitten-${best.index}`, kitten: best.index, stroke: true };
      const { body, head } = motherRects();
      if (insideEllipse(x, y, body.x, body.y, body.rx, body.ry) || Math.hypot(x - head.x, y - head.y) <= head.r) return { id: "mother", stroke: true };
      return null;
    }

    function tap(x, y, where) {
      if (game) {
        if (where?.id === "peek" && game.up && !game.up.tapped && !game.up.missed) found();
        return;
      }
      if (!where) return;
      if (where.id === "yarn") {
        nudgeYarn();
        return;
      }
      if (where.id === "mother") {
        talk();
        wakeMother();
        mother.trillUntil = kit.clock + 0.5;
        mother.blinkUntil = kit.clock + 0.9;
        mother.slowBlink = 1;
        mother.nextBlink = kit.clock + 3;
        play("trill");
        return;
      }
      const kitten = kittens[where.kitten];
      if (!kitten) return;
      if (kitten.state === "sleep") {
        wakeKitten(kitten);
        return;
      }
      if (kitten.state === "yawn" || kitten.state === "wake") return;
      if (kitten.leap) return;
      if (kitten.state === "play" || kitten.state === "chase") {
        kitten.mewAt = kit.clock;
        play("mew", kitten.index, kitten.colors.pitch);
        return;
      }
      setKitten(kitten, "mew");
      play("mew", kitten.index, kitten.colors.pitch);
    }

    function stroke(x, y, where, moved) {
      if (!where || moved < 0.5 || game) return;
      if (where.id === "mother") {
        mother.lastStroke = kit.clock;
        wakeMother();
        // A stroke brushes her fluffy fur smooth.
        if (care.needs.fluff > 0) {
          const before = care.needs.fluff;
          PetCare.relieve(care, "fluff", moved / (geo.unit * 2.5), kit.now());
          mother.fluff = care.needs.fluff;
          if (random() < moved / 50) kit.float("pet-fluff", x + (random() - 0.5) * 20, y - 10, { drift: (random() - 0.5) * 60, rise: 40, ms: 900, size: 14 });
          if (care.needs.fluff === 0 && before > 0) {
            play("shiny");
            tend(true);
          }
        }
        return;
      }
      const kitten = kittens[where.kitten];
      if (!kitten) return;
      const first = kit.clock - kitten.lastStroke > 1.5;
      kitten.lastStroke = kit.clock;
      if (first) play("kittenPurr", kitten.index);
      if (kit.clock >= kitten.nextHeart) {
        kitten.nextHeart = kit.clock + 0.8;
        kit.float("pet-heart", kitten.x, kitten.y - geo.kitten * 0.4, { drift: (random() - 0.5) * 30, rise: 50, size: 22 });
      }
    }

    // Leaving, or a new stage size: whatever is going from place to place
    // gets there at once. Leaps land, and a dangled, loose or caught ball
    // is back in its corner with the kittens back with their mother.
    function settle() {
      if (yarn.mode === "held" || yarn.mode === "loose" || yarn.mode === "caught") {
        Object.assign(yarn, { mode: "rest", held: null, catcher: null, z: 0, vx: 0, vy: 0, vz: 0 });
        kittens.forEach((kitten) => { if (kitten.state === "chase") setKitten(kitten, "nurse"); });
      }
      // Put straight where they go: coming back (or a new size) is drawn
      // before anything moves.
      kittens.forEach((kitten) => {
        kitten.leap = null;
        kitten.hop = 0;
        kitten.reach = 0;
        kitten.hitAt = 0;
        kitten.batUntil = 0;
        const spot = spotFor(kitten);
        Object.assign(kitten, { x: spot.x, y: spot.y, origin: ORIGINS[kitten.state] || "feet", placed: true });
      });
      Object.assign(yarn, { x: geo.yarn.x, y: geo.yarn.y, placed: true });
      if (thread) thread.hidden = true;
    }

    function layout(W, H) {
      const floor = Math.round(H * (W > H ? 0.3 : 0.4));
      // On a narrow screen the bed's rim runs off the sides, so the cats
      // stay big enough to touch one at a time.
      const unit = clamp(Math.min(W * 0.74, H * (W > H ? 0.72 : 0.62), (H - floor * 0.5) * 0.95), 140, 430);
      const bed = {
        x: W / 2,
        y: clamp(Math.max(floor + unit * 0.32, H * 0.64), unit * 0.4, H - unit * 0.42),
        rx: unit * 0.74,
        ry: unit * 0.36,
        inset: unit * 0.04,
        inner: 0.8,
        innerY: 0.7,
      };
      const winW = Math.min(W * 0.32, unit * 0.5, floor * 0.9);
      geo = {
        width: W,
        height: H,
        floor,
        unit,
        kitten: unit * 0.34,
        bed,
        window: { x: W * 0.74, y: Math.max(floor * 0.45, winW * 0.5 + 12), w: winW, h: Math.min(winW * 0.85, floor * 0.7) },
        yarn: { x: Math.max(W * 0.12, unit * 0.12), y: H - Math.max(unit * 0.1, 24), r: Math.max(12, unit * 0.06) },
      };
      // The Christmas tree on the left: down on the floor beside the rug
      // where there is room, or else back against the wall.
      const beside = bed.x - bed.rx * 1.25;
      const roomy = beside > 110;
      const foot = roomy ? Math.min(H * 0.62, floor + unit * 0.42) : Math.max(floor + unit * 0.03, H * 0.36);
      const treeH = Math.min(foot - Math.min(24, foot * 0.2), roomy ? beside * 1.35 : W * 0.5, 430);
      // (Beside the bed's near end, the mother's head hides its right side.)
      geo.tree = { stacked: !roomy, x: roomy ? Math.max(treeH * 0.4, beside * 0.5) : Math.max(treeH * 0.36, W * 0.17), y: foot, h: treeH };
      // The kittens' stockings, as big as fits: hanging from the window sill
      // down to the mother's back, or on a rail between her hat and the window.
      const { window: win } = geo;
      const { body, head } = motherRects();
      const sill = win.y + win.h / 2 + Math.max(6, win.h * 0.06) * 0.6;
      const low = clamp(Math.min((Math.max(floor, body.y - body.ry) - sill) / 1.08, win.w * 0.47), 14, 90);
      const from = head.x + unit * 0.26;
      const gap = win.x - win.w * 0.8 - from;
      const high = clamp(Math.min(gap / 2.75, floor * 0.55), 14, 90);
      geo.stockings = low >= high ? { x: win.x, y: sill, size: low } : { x: from + gap / 2, y: floor * 0.2 + high * 0.38, size: high, rail: true };
      // Where the yarn rolls to play: just in front of the bed.
      geo.playY = Math.min(H - geo.yarn.r * 1.4, bed.y + bed.ry * 1.02);
      // The mother's bowl, by her head and on the stage.
      const bowlW = Math.max(56, unit * 0.26);
      geo.bowl = { w: bowlW, x: clamp(bed.x - unit * 0.62, bowlW * 0.6, W - bowlW * 0.6), y: Math.min(H - 6, bed.y + unit * 0.2) };
      // Peekaboo's baskets, in a row in front of the bed.
      const basketW = Math.min(unit * 0.42, W * 0.27);
      geo.baskets = [0.2, 0.5, 0.8].map((share) => ({ x: W * share, y: H - Math.max(8, basketW * 0.08), w: basketW }));
      geo.kittenScale = 0;
      motherSprite.size(unit * 1.26, unit * 0.8, unit * 0.62, unit * 0.48);
      rimSprite.size(bed.rx * 2 + 8, bed.ry + 8, bed.rx + 4, 4);
      sizeKittens(look ? 0.85 + 0.27 * look.grown : 0.85);
      settle();
      if (bowl.shown) Object.assign(bowl, { x: geo.bowl.x, y: geo.bowl.y });
      const r = geo.yarn.r;
      yarnSprite.size(r * 5, r * 3.6, r * 1.5, r * 1.3);
      bowlSprite.size(bowlW * 1.2, bowlW * 0.6, bowlW * 0.6, bowlW * 0.5);
      geo.baskets.forEach((basket, index) => {
        basketBacks[index].size(basket.w * 1.1, basket.w * 0.8, basket.w * 0.55, basket.w * 0.7);
        basketFronts[index].size(basket.w * 1.1, basket.w * 0.8, basket.w * 0.55, basket.w * 0.7);
      });
    }

    // A stocking for each kitten.
    const hung = () => KITTENS.map(({ fur, stripe, eye }, i) => {
      const { x, y, size } = geo.stockings;
      return { x: x + ((i - 1) * 0.9 - 0.125) * size, y, size, fur, eye: stripe ? undefined : eye, color: ["#E2433F", "#3E9B5F", "#6CAAFD"][i] };
    });

    return PetKit.board(options, {
      build(theKit) {
        kit = theKit;
        yarnSprite = kit.sprite("yarn");
        motherSprite = kit.sprite("mother-cat");
        kittens.forEach((kitten) => kittenSprites.push(kit.sprite(`kitten kitten-${kitten.index}`)));
        rimSprite = kit.sprite("bed-rim");
        bowlSprite = kit.sprite("cat-bowl");
        bowlSprite.show(false);
        kittens.forEach((kitten) => {
          basketBacks.push(kit.sprite(`basket-back basket-${kitten.index}`));
          basketFronts.push(kit.sprite(`basket-front basket-${kitten.index}`));
        });
        [...basketBacks, ...basketFronts].forEach((one) => one.show(false));
        // The thread a dangling ball hangs on, from the finger.
        thread = document.createElement("span");
        thread.className = "pet-thread";
        thread.hidden = true;
        thread.style.zIndex = String(Z0 + 59);
        kit.layer.append(thread);
        care = PetCare.restore("kittens", kit.load(), kit.now());
        kit.showBest(care.best);
      },
      action(name) {
        if (!geo) return;
        if (name === "game") startGame();
        else if (game) return;
        else if (name === "feed") feed();
        else if (name === "yarn") startPlay();
      },
      wake() {
        if (!geo) return;
        tend(true);
        showNeeds();
      },
      layout,
      paint: (ctx, W, H) => paintRoom(ctx, W, H, geo),
      // It snows outside the window, between its frame and the crossbars.
      festive: () => {
        const { x, y, w, h } = geo.window;
        return { snow: { x: x - w / 2, y: y - h / 2, w, h, scale: 0.7, slow: 1.3, over: (c) => drawCrossbars(c, geo.window) }, trees: [geo.tree], stockings: hung() };
      },
      update,
      render,
      hit,
      tap,
      stroke,
      grab: (id, x, y) => grabYarn(id, x, y),
      carry: carryYarn,
      drop: dropYarn,
      sleep() {
        // Dinner, play and a game finish at once.
        if (game) endGame(false);
        resultsUntil = 0;
        kit.gameDone();
        if (bowl.shown) {
          bowl.shown = false;
          mother.eatUntil = 0;
          PetCare.relieve(care, "hunger", 1, kit.now());
        }
        if (yarnOut()) tend(true);
        settle();
        yarn.mode = "rest";
        kittens.forEach((kitten) => {
          if (PLACES[kitten.state] !== "bed") setKitten(kitten, "nurse");
        });
        if (care) kit.save(care);
        if (mother.purring) {
          mother.purring = false;
          play("purr", false);
        }
        mother.lastStroke = -10;
        mother.trillUntil = 0;
        // Halfway poses finish: a yawning kitten is asleep for its full
        // nap, a waking one hungry again.
        kittens.forEach((kitten) => {
          if (kitten.state === "mew") setKitten(kitten, "nurse");
          if (kitten.state === "yawn") fallAsleep(kitten);
          if (kitten.state === "wake") {
            kitten.full = 0;
            setKitten(kitten, "nurse");
          }
          kitten.mouth = 0;
        });
        // Each in its new pose's place.
        settle();
      },
      check(name, index, value) {
        // The mother or a kitten (index "mother", or "nurse", "sit" or
        // "sleep" and a kitten's number, as "sit:2") in a pose, zoom times
        // bigger: a canvas.
        if (name === "portrait") {
          const [what, number] = String(index).split(":");
          const { pose = {}, zoom = 3 } = value || {};
          if (what === "mother") {
            const M = geo.unit;
            const m = { breath: 0, tail: 0, fluff: 0, headDrop: 0, headTurn: 0, earFlick: 0, eyes: "open", mouth: 0, ...pose };
            return PetKit.portrait({ left: -M * 0.68, top: -M * 0.42, right: M * 0.72, bottom: M * 0.34 }, zoom, (ctx) => {
              ctx.scale(M, M);
              drawMother(ctx, m, clamp(M * 0.008, 1.6, 3) / M);
            });
          }
          const K = geo.kitten;
          const c = KITTENS[Number(number) || 0];
          const k = { knead: 0, suck: 0, tail: 0, lean: 0, mouth: 0, face: "mew", bat: 0, batSide: 1, breath: 0, ...pose };
          const box = {
            nurse: { left: -K * 0.55, top: -K * 0.35, right: K * 0.55, bottom: K * 1.1 },
            sit: { left: -K * 0.5, top: -K * 0.72, right: K * 0.55, bottom: K * 0.12 },
            sleep: { left: -K * 0.42, top: -K * 0.3, right: K * 0.36, bottom: K * 0.26 },
          }[what];
          const paint = { nurse: drawNursing, sit: drawSitting, sleep: drawAsleep }[what];
          if (!box) return null;
          return PetKit.portrait(box, zoom, (ctx) => {
            ctx.scale(K, K);
            paint(ctx, k, c, clamp(K * 0.016, 1.4, 2.6) / K);
          });
        }
        const kitten = kittens[index];
        if (name === "full" && kitten) kitten.full = value ?? 1;
        if (name === "wakeIn" && kitten?.state === "sleep") kitten.sleepFor = kit.clock - kitten.since + value;
        // Sets their care as checks need it ({ needs, goodMs, bornAt, best }).
        if (name === "care") {
          const values = index;
          Object.assign(care.needs, values.needs || {});
          ["goodMs", "bornAt", "best"].forEach((key) => { if (key in values) care[key] = values[key]; });
          care.updatedAt = kit.now();
          tend(true);
          kit.showBest(care.best);
          return { ...care };
        }
        return null;
      },
      debug: () => (geo ? {
        mother: { eyes: mother.eyes, purring: mother.purring, asleep: mother.asleep },
        kittens: kittens.map((kitten) => ({
          state: kitten.state, full: kitten.full, x: kitten.x, y: kitten.y, hop: kitten.hop, hit: kittenRect(kitten), sleepFor: kitten.sleepFor, since: kitten.since, pop: kitten.pop,
          place: placeNow(kitten), z: layerOf(kitten), origin: kitten.origin, bat: kitten.bat,
          leap: kitten.leap && { t: kitten.leap.t, at: kitten.leap.at, for: kitten.leap.for, fromPlace: kitten.leap.fromPlace, toPlace: kitten.leap.toPlace, top: kitten.leap.top },
        })),
        care: care && { needs: { ...care.needs }, best: care.best, goodMs: care.goodMs, bornAt: care.bornAt },
        look: look && { need: look.need, stage: look.stage, size: look.size, shows: { ...look.shows } },
        bowl: { ...bowl },
        yarn: { x: yarn.x, y: yarn.y, z: yarn.z, vx: yarn.vx, vy: yarn.vy, mode: yarn.mode, held: yarn.held, catcher: yarn.catcher, fx: yarn.fx, fy: yarn.fy, thread: !thread.hidden },
        game: game && { score: game.score, up: game.up && { index: game.up.index, tapped: game.up.tapped, missed: Boolean(game.up.missed), hurry: game.up.hurry } },
        rects: motherRects(),
        geo: { ...geo, bed: { ...geo.bed }, baskets: geo.baskets.map((basket) => ({ ...basket })) },
      } : {}),
    });
  }

  return { create, FULL_AFTER, START_FULL, SLEEP_LEAST, SLEEP_MOST, MEW_FOR, YAWN_FOR };
})();
if (typeof module !== "undefined") module.exports = Kittens;
