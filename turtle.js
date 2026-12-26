"use strict";

// The Turtle tab: a turtle in a garden by a pond, drawn by pet-kit.js's
// rules.
// - Tap the turtle: it pulls into its shell, then peeks out again.
// - Stroke its shell: it stretches its neck up, eyes shut, happy.
// - Tap the grass or rest a finger on it: it walks there, slowly.
// - Feed: a lettuce leaf drops down and the turtle munches it, bite by bite.
// - A little frog sits on the lily pads. Tap it: it puffs its throat with a
//   "ribbit", then hops to another pad. Left alone, it hops now and then.
// - It is cared for like the goldfish (pet-care.js, saved on the device):
//   hungry once a day (Feed), chilly when the sun goes behind a cloud (Sun:
//   the cloud moves off and it basks on the warm stone), and mossy over a
//   few days (stroking its shell scrubs the moss off). What it needs shows
//   in a bubble over it; a tap on it says how it is (pet-talk.js); it grows
//   over months while cared for.
// - Flies (the stage's corner): a fly buzzes over the pond; tap it and the
//   frog's tongue snaps it up. Each one counts, and comes quicker.
const Turtle = (() => {
  const { INK, TAU, MOTION_GAP, clamp, lerp, smooth, approach, toward, q, seeded, ellipse, ink, insideEllipse } = PetKit;
  const { smoothShape, blob, tube, crease, blush } = PetKit;
  const SHELL = "#7DB55A";
  const SCUTE = "#A7D37A";
  const RIM = "#5E9A45";
  const SKIN = "#C3DD84";
  const SKIN_FAR = "#A5C46B";
  const SPOTS = "rgba(94, 140, 60, 0.45)";
  const PLASTRON = "#F2D98A";
  const LEAF = "#8FD16A";
  const LEAF_LIGHT = "#C6EBA0";
  const SHADOW = "rgba(59, 53, 96, 0.16)";

  // In the shell this long after a tap, then out again.
  const HIDE_FOR = 1.6;
  // However much it is tapped, out after this long.
  const HIDE_AT_MOST = 3.5;
  const PEEK_FOR = 1.3;
  const BITES = 5;
  const BITE_EVERY = 0.75;
  const UNHAPPY_AFTER = 0.8;
  const WANDER_AFTER = 9;
  // A swim in the pond. How far down it sits when right under, and how
  // much of that paddling at the top (shares of its size); how long going
  // under and coming up take; how long it stays down; how long it paddles
  // before and after; and how often a wander ends in the pond.
  const UNDER_DEEP = 0.78;
  const PADDLE_SINK = 0.35;
  const DIVE_FOR = 1;
  const UNDER_FOR = [4, 7];
  const PADDLE_FOR = 0.9;
  const SWIM_CHANCE = 0.35;
  const SWIMMING = ["toPond", "paddle", "dive", "under", "surface"];
  // Under the water's top, seen from the bank, it looks this much
  // shallower (squashed up toward the top), so a turtle right under still
  // shows inside the flat pond rather than behind its front bank.
  const SHALLOW = 0.45;
  // The pond's water, over whatever is under it.
  const WATER = "70, 150, 170";
  const FROG = "#6CC04A";
  const FROG_FAR = "#56A23C";
  const FROG_BELLY = "#E3F2B0";
  const FROG_SPOTS = "rgba(62, 120, 44, 0.55)";
  const FROG_SAC = "#F6EDB8";
  // A croak: the throat swells with "rib", then "bit", in time with the
  // recording (frog-ribbit.mp3), then the frog hops.
  const CROAK_FOR = 0.6;
  // A hop: crouch, fly, land and settle.
  const HOP_FOR = 0.62;
  const HOP_UP = 0.12;
  const HOP_DOWN = 0.5;
  // Left alone, it hops to another pad about this often.
  const FROG_IDLE = [12, 20];
  // Basking on the warm stone after Sun takes the chill away in this long.
  const BASK_FOR = 5;
  const MOSS = "#6E9F3E";
  const MOSS_DARK = "#5A8833";
  const MOSS_LIGHT = "#8DBE57";
  // Moss patches on the shell, in the order they grow.
  const MOSS_SPOTS = [[-0.24, -0.44, 0.1], [0.12, -0.56, 0.085], [0.3, -0.34, 0.08], [-0.06, -0.33, 0.07], [-0.38, -0.27, 0.07], [0.2, -0.44, 0.06]];
  // What each need shows in the bubble over the turtle.
  const NEED_ICONS = { hunger: "lettuce", chill: "sun", moss: "brush" };

  // The lily pads, as shares of the pond's half-width and half-height, and
  // a radius as a share of its half-width. The first has the flower.
  const PADS = [[0.3, 0.1, 0.16], [-0.15, 0.25, 0.12], [-0.5, -0.05, 0.1]];

  function lilyPads(pond) {
    return PADS.map(([dx, dy, r]) => ({ x: pond.x + dx * pond.rx, y: pond.y + dy * pond.ry, r: r * pond.rx }));
  }

  // The frog's throat in a croak, t seconds in: "rib", a breath, "bit".
  function croakSac(t) {
    if (t < 0.22) return Math.sin((Math.PI * t) / 0.22);
    if (t >= 0.27 && t < 0.39) return 0.85 * Math.sin((Math.PI * (t - 0.27)) / 0.12);
    return 0;
  }

  // A plate on its shell: a hexagon with softly rounded corners.
  function hexagon(ctx, x, y, r, squash = 0.75) {
    const corners = Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * TAU + Math.PI / 6;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r * squash];
    });
    ctx.beginPath();
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const start = mid(corners[5], corners[0]);
    ctx.moveTo(start[0], start[1]);
    corners.forEach((corner, k) => {
      const next = mid(corner, corners[(k + 1) % 6]);
      ctx.arcTo(corner[0], corner[1], next[0], next[1], r * 0.28);
    });
    ctx.closePath();
  }

  // A leg: a stout column, a little wider at the top, on a rounded foot
  // with three claws at its front when it is out (bottom well below top).
  // seeds: the shapes of its two scale flecks, the same at every step.
  function drawLeg(ctx, x, top, bottom, color, line, seeds) {
    const w = 0.075;
    const out = bottom - top > 0.06;
    ctx.beginPath();
    ctx.moveTo(x - w * 1.05, top);
    ctx.quadraticCurveTo(x - w * 0.82, (top + bottom) / 2, x - w * 0.95, bottom - 0.03);
    ctx.quadraticCurveTo(x - w * 1.02, bottom, x - w * 0.55, bottom);
    ctx.lineTo(x + w * 1.15, bottom);
    ctx.quadraticCurveTo(x + w * 1.42, bottom - 0.005, x + w * 1.12, bottom - 0.04);
    ctx.quadraticCurveTo(x + w * 0.9, (top + bottom) / 2, x + w * 1.05, top);
    ctx.closePath();
    ink(ctx, color, line);
    if (!out) return;
    // Scales: a few darker flecks.
    ctx.save();
    ctx.clip();
    ctx.fillStyle = SPOTS;
    blob(ctx, x - w * 0.3, top + (bottom - top) * 0.35, 0.022, 0.016, 0.3, seeds[0], 0.3, 6);
    ctx.fill();
    blob(ctx, x + w * 0.45, top + (bottom - top) * 0.6, 0.016, 0.012, -0.2, seeds[1], 0.3, 6);
    ctx.fill();
    ctx.restore();
    // Claws, curving forward and down.
    ctx.fillStyle = "#FFF6DA";
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 0.6;
    for (const dx of [0.025, 0.06, 0.095]) {
      const cx = x - w * 0.2 + dx;
      ctx.beginPath();
      ctx.moveTo(cx - 0.012, bottom - 0.016);
      ctx.quadraticCurveTo(cx + 0.012, bottom - 0.02, cx + 0.02, bottom);
      ctx.quadraticCurveTo(cx + 0.0, bottom - 0.004, cx - 0.012, bottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Facing right, standing on y = 0. One unit is the shell's length.
  function drawTurtle(ctx, t, line) {
    const out = t.out;
    const lift = lerp(0.1, 0, out);
    const bob = -Math.abs(Math.sin(t.phase)) * 0.012 * t.stride;
    const sy = lift + bob;
    const legTop = -0.15 + sy;
    const step = (offset) => Math.max(0, Math.sin(t.phase + offset)) * 0.05 * t.stride;
    const swing = (offset) => Math.cos(t.phase + offset) * 0.035 * t.stride;
    const foot = (offset) => lerp(-0.1 + sy, -step(offset), out);

    // Far legs, tail.
    if (out > 0.02) {
      drawLeg(ctx, 0.31 + swing(Math.PI), legTop, foot(Math.PI), SKIN_FAR, line, [38, 46]);
      drawLeg(ctx, -0.24 + swing(0), legTop, foot(0), SKIN_FAR, line, [43, 58]);
      const tip = [-0.44 - 0.13 * out, -0.1 + sy + Math.sin(t.phase * 2) * 0.01];
      ctx.beginPath();
      ctx.moveTo(-0.42, -0.19 + sy);
      ctx.quadraticCurveTo(-0.5, -0.15 + sy, tip[0], tip[1]);
      ctx.quadraticCurveTo(-0.47, -0.1 + sy, -0.39, -0.115 + sy);
      ctx.closePath();
      ink(ctx, SKIN, line);
    }

    // Neck and head, behind the shell's front edge.
    const neckOut = out;
    const stretch = t.neck;
    const head = {
      x: lerp(0.36, lerp(0.7, 0.78, stretch), neckOut) + t.lunge * 0.08,
      y: lerp(-0.24, lerp(-0.3, -0.5, stretch), neckOut) + sy * (1 - neckOut) + t.lunge * 0.06 + t.nod,
    };
    if (neckOut > 0.02) {
      // The neck: a tube through the middle of the curve it bends round,
      // thinner toward the head, spotted.
      const bend = [lerp(0.4, 0.62, neckOut), lerp(-0.22, -0.2, neckOut) + sy];
      const neck = [[0.38, -0.22 + sy], [(0.38 + head.x) / 4 + bend[0] / 2, (-0.22 + sy + head.y) / 4 + bend[1] / 2], [head.x, head.y]];
      tube(ctx, neck, 0.155, 0.135);
      ctx.strokeStyle = INK;
      ctx.lineWidth = line * 2;
      ctx.stroke();
      ctx.fillStyle = SKIN;
      ctx.fill();
      ctx.save();
      tube(ctx, neck, 0.155, 0.135);
      ctx.clip();
      ctx.fillStyle = SPOTS;
      blob(ctx, lerp(neck[0][0], head.x, 0.55), lerp(neck[0][1], head.y, 0.55) - 0.035, 0.02, 0.015, 0.2, 21, 0.3, 6);
      ctx.fill();
      blob(ctx, lerp(neck[0][0], head.x, 0.35), lerp(neck[0][1], head.y, 0.35) - 0.02, 0.015, 0.012, -0.3, 22, 0.3, 6);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(t.tilt);
      ellipse(ctx, 0, 0, 0.135, 0.11);
      ink(ctx, SKIN, line);
      ctx.save();
      ellipse(ctx, 0, 0, 0.135, 0.11);
      ctx.clip();
      ctx.fillStyle = SPOTS;
      for (const [x, y, r, seed] of [[-0.055, -0.06, 0.024, 23], [-0.1, -0.005, 0.017, 19], [-0.015, -0.088, 0.015, 10], [-0.11, -0.06, 0.012, 24], [-0.06, 0.035, 0.012, 27]]) {
        blob(ctx, x, y, r, r * 0.8, 0.4, seed, 0.3, 6);
        ctx.fill();
      }
      ctx.restore();
      ellipse(ctx, 0, 0, 0.135, 0.11);
      ctx.strokeStyle = INK;
      ctx.lineWidth = line;
      ctx.stroke();
      // Eye.
      ctx.lineWidth = line * 1.2;
      ctx.strokeStyle = INK;
      if (t.eyes === "happy") {
        ctx.beginPath();
        ctx.moveTo(0.015, -0.025);
        ctx.quadraticCurveTo(0.045, -0.07, 0.075, -0.025);
        ctx.stroke();
      } else if (t.eyes === "shut") {
        ctx.beginPath();
        ctx.moveTo(0.02, -0.03);
        ctx.lineTo(0.075, -0.03);
        ctx.stroke();
      } else {
        ellipse(ctx, 0.045, -0.035, 0.03, 0.034);
        ctx.fillStyle = INK;
        ctx.fill();
        ellipse(ctx, 0.055, -0.048, 0.011, 0.011);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
      }
      // Nostril and mouth.
      ellipse(ctx, 0.122, -0.022, 0.008, 0.006);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.lineWidth = line;
      if (t.munch > 0.1) {
        ctx.beginPath();
        ctx.moveTo(0.132, 0.01);
        ctx.lineTo(0.03, 0.035 + 0.02 * t.munch);
        ctx.lineTo(0.12, 0.03 + 0.05 * t.munch);
        ctx.closePath();
        ink(ctx, "#7A3B4E", line);
      } else {
        ctx.beginPath();
        ctx.moveTo(0.13, 0.015);
        ctx.quadraticCurveTo(0.08, 0.05, 0.03, 0.03);
        ctx.stroke();
      }
      blush(ctx, 0.025, 0.035, 0.03, 0.018, "242, 137, 154", 0.45);
      Festive.hat(ctx, -0.015, -0.092, 0.165 * smooth(neckOut), -0.06, -1, line);
      ctx.restore();
    }

    // The shell: belly plate, dome, plates on top and the rim.
    ellipse(ctx, 0, -0.12 + sy, 0.45, 0.055);
    ink(ctx, PLASTRON, line);
    ctx.beginPath();
    ctx.moveTo(-0.52, -0.15 + sy);
    ctx.bezierCurveTo(-0.5, -0.56 + sy, -0.22, -0.68 + sy, 0, -0.68 + sy);
    ctx.bezierCurveTo(0.22, -0.68 + sy, 0.5, -0.56 + sy, 0.52, -0.15 + sy);
    ctx.quadraticCurveTo(0, -0.1 + sy, -0.52, -0.15 + sy);
    ctx.closePath();
    ink(ctx, SHELL, line);
    ctx.save();
    ctx.clip();
    ctx.lineWidth = line * 0.9;
    for (const [x, y, r] of [[0, -0.5, 0.15], [-0.27, -0.38, 0.13], [0.27, -0.38, 0.13], [-0.13, -0.27, 0.1], [0.13, -0.27, 0.1]]) {
      hexagon(ctx, x, y + sy, r);
      ink(ctx, SCUTE);
    }
    // Moss, a patch at a time; the newest one still growing.
    if (t.moss > 0.02) {
      const shown = Math.ceil(t.moss * MOSS_SPOTS.length);
      ctx.fillStyle = MOSS;
      MOSS_SPOTS.slice(0, shown).forEach(([x, y, r], index) => {
        const grow = index === shown - 1 ? clamp(t.moss * MOSS_SPOTS.length - index, 0.4, 1) : 1;
        // A soft patch of moss, tufts all over it, darker and lighter.
        ctx.fillStyle = MOSS;
        blob(ctx, x, y + sy, r * 1.05 * grow, r * 0.82 * grow, index * 0.7, 30 + index, 0.22, 8);
        ctx.fill();
        const random = seeded(60 + index);
        for (let tuft = 0; tuft < 11; tuft += 1) {
          const a = random() * TAU;
          const d = Math.sqrt(random()) * r * 1.05 * grow;
          const size = r * (0.16 + random() * 0.14) * grow;
          ctx.fillStyle = tuft % 3 ? MOSS_DARK : MOSS_LIGHT;
          blob(ctx, x + Math.cos(a) * d, y + sy + Math.sin(a) * d * 0.8, size, size * 0.85, a, 70 + index * 11 + tuft, 0.25, 5);
          ctx.fill();
        }
      });
    }
    // A shine.
    ctx.beginPath();
    ctx.ellipse(-0.18, -0.55 + sy, 0.12, 0.035, -0.35, 0, TAU);
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fill();
    ctx.restore();
    // Rim band.
    const band = () => {
      ctx.beginPath();
      ctx.moveTo(-0.54, -0.14 + sy);
      ctx.quadraticCurveTo(0, -0.09 + sy, 0.54, -0.14 + sy);
      ctx.lineTo(0.52, -0.21 + sy);
      ctx.quadraticCurveTo(0, -0.17 + sy, -0.52, -0.21 + sy);
      ctx.closePath();
    };
    band();
    ctx.fillStyle = RIM;
    ctx.fill();
    // The edge plates' seams, inside the band.
    ctx.save();
    band();
    ctx.clip();
    ctx.lineWidth = line * 0.8;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    for (let k = -4; k <= 4; k += 1) {
      const x = k * 0.115;
      ctx.moveTo(x, -0.22 + sy);
      ctx.lineTo(x, -0.08 + sy);
    }
    ctx.stroke();
    ctx.restore();
    band();
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();

    // Near legs.
    if (out > 0.02) {
      drawLeg(ctx, 0.25 + swing(0), legTop, foot(0), SKIN, line, [51, 54]);
      drawLeg(ctx, -0.32 + swing(Math.PI), legTop, foot(Math.PI), SKIN, line, [48, 40]);
    }
    // In its shell: a dark doorway at the front, with eyes when it peeks.
    if (out < 0.98) {
      const a = 1 - out;
      ellipse(ctx, 0.47, -0.25 + sy, 0.05, 0.075);
      ctx.globalAlpha = a;
      ctx.fillStyle = "#3B3560";
      ctx.fill();
      ctx.globalAlpha = 1;
      if (t.peek > 0.05 && out < 0.3) {
        ctx.globalAlpha = t.peek;
        ctx.fillStyle = "#FFFFFF";
        ellipse(ctx, 0.465, -0.275 + sy, 0.014, 0.016);
        ctx.fill();
        ellipse(ctx, 0.49, -0.27 + sy, 0.012, 0.014);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  // A lettuce leaf, lying flat, with bites out of the side nearest the
  // turtle (to the left when side is 1).
  function drawLeaf(ctx, size, bites, side) {
    const line = clamp(size * 0.03, 1.4, 2.4);
    const w = size * 0.5;
    const h = size * 0.3;
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    const points = 14;
    for (let k = 0; k <= points; k += 1) {
      const a = (k / points) * TAU;
      const wave = 1 + Math.sin(a * 5) * 0.07;
      const x = Math.cos(a) * w * wave;
      const y = Math.sin(a) * h * wave - h;
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ink(ctx, LEAF, line);
    ctx.strokeStyle = LEAF_LIGHT;
    ctx.lineWidth = line * 1.2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.85, -h);
    ctx.lineTo(w * 0.85, -h);
    for (const k of [-0.5, -0.1, 0.3]) {
      ctx.moveTo(k * w, -h);
      ctx.lineTo(k * w + w * 0.2, -h - h * 0.6);
      ctx.moveTo(k * w, -h);
      ctx.lineTo(k * w + w * 0.2, -h + h * 0.6);
    }
    ctx.stroke();
    // Bites, from the near edge in.
    ctx.globalCompositeOperation = "destination-out";
    for (let k = 0; k < bites; k += 1) {
      const x = -w + (k + 0.4) * (w * 2 / BITES) * 0.95;
      for (const dy of [-0.4, 0.35]) {
        ellipse(ctx, x, -h + dy * h * 1.4, w * 0.3, h * 0.55);
        ctx.fill();
      }
      ellipse(ctx, x, -h, w * 0.24, h * 0.5);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
  }

  function frogEye(ctx, x, y, r, eyes, line, far) {
    ellipse(ctx, x, y, r, r * 0.92);
    ink(ctx, far ? FROG_FAR : FROG, line);
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    if (eyes === "happy") {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.55, y + r * 0.1);
      ctx.quadraticCurveTo(x, y - r * 0.6, x + r * 0.55, y + r * 0.1);
      ctx.stroke();
    } else if (eyes === "shut") {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.6, y);
      ctx.lineTo(x + r * 0.6, y);
      ctx.stroke();
    } else {
      ellipse(ctx, x + r * 0.08, y - r * 0.05, r * 0.66, r * 0.62);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ellipse(ctx, x + r * 0.18, y - r * 0.02, r * 0.42, r * 0.34);
      ctx.fillStyle = INK;
      ctx.fill();
      ellipse(ctx, x + r * 0.3, y - r * 0.16, r * 0.13, r * 0.13);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    }
  }

  // A little frog facing right, its feet on y = 0; one unit is its length.
  // pose: "sit" (crouch 0 to 1 lowers it, ready to hop or just landed; sac
  // 0 to 1 swells its throat) or "leap" (stretched out in the air).
  // A webbed foot, `length` long from the ankle at (x, y), pointing along
  // `angle`: three round toes joined by webbing, squashed across by `flat`.
  function webFoot(ctx, x, y, length, angle, flat = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(length, length * flat);
    smoothShape(ctx, [[0, -0.22], [0.55, -0.38], [0.86, -0.36], [0.78, -0.15], [1.0, -0.02], [0.78, 0.13], [0.86, 0.34], [0.55, 0.37], [0, 0.22]]);
    ctx.restore();
  }

  // A part of the frog drawn as one with the rest: its outline first,
  // later its fill (draw(path) makes the path).
  function both(ctx, shapes, fill, line) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    shapes.forEach((shape) => {
      shape();
      ctx.stroke();
    });
    ctx.fillStyle = fill;
    shapes.forEach((shape) => {
      shape();
      ctx.fill();
    });
  }

  // A little frog facing right, its feet on y = 0; one unit is its length.
  // pose: "sit" (crouch 0 to 1 lowers it, ready to hop or just landed; sac
  // 0 to 1 swells its throat) or "leap" (stretched out in the air).
  function drawFrog(ctx, f, line) {
    if (f.pose === "leap") {
      // Back legs stretched out behind, front legs reaching ahead.
      for (const [color, dy] of [[FROG_FAR, -0.05], [FROG, 0]]) {
        const leg = [[-0.22, -0.32 + dy], [-0.5, -0.27 + dy], [-0.72, -0.3 + dy]];
        both(ctx, [() => tube(ctx, leg, 0.12, 0.1), () => webFoot(ctx, -0.72, -0.3 + dy, 0.14, Math.PI + 0.12, 0.75)], color, line);
      }
      both(ctx, [() => tube(ctx, [[0.3, -0.28], [0.5, -0.14]], 0.08, 0.07), () => webFoot(ctx, 0.5, -0.14, 0.1, 0.6, 0.7)], FROG, line);
      const body = () => ellipse(ctx, 0, -0.33, 0.44, 0.18, -0.08);
      const head = () => ellipse(ctx, 0.4, -0.4, 0.2, 0.14, -0.1);
      both(ctx, [body, head], FROG, line);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -0.33, 0.44, 0.18, -0.08, 0, TAU);
      ctx.moveTo(0.6, -0.4);
      ctx.ellipse(0.4, -0.4, 0.2, 0.14, -0.1, 0, TAU);
      ctx.clip();
      // A pale belly and throat along its underside.
      ctx.beginPath();
      ctx.moveTo(-0.5, -0.18);
      PetKit.curve([[-0.36, -0.22], [-0.05, -0.27], [0.3, -0.3], [0.62, -0.35]], 8).forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(0.7, 0.0);
      ctx.lineTo(-0.5, 0.0);
      ctx.closePath();
      ctx.fillStyle = FROG_BELLY;
      ctx.fill();
      ctx.fillStyle = FROG_SPOTS;
      [[-0.18, -0.41, 0.048, 17], [-0.01, -0.45, 0.04, 23], [-0.31, -0.33, 0.036, 10], [0.14, -0.43, 0.026, 19]].forEach(([x, y, r, seed]) => {
        blob(ctx, x, y, r, r * 0.75, -0.1, seed, 0.28, 6);
        ctx.fill();
      });
      ctx.restore();
      frogEye(ctx, 0.3, -0.52, 0.075, f.eyes, line, true);
      frogEye(ctx, 0.44, -0.53, 0.085, f.eyes, line, false);
      ctx.beginPath();
      ctx.moveTo(0.58, -0.38);
      ctx.quadraticCurveTo(0.48, -0.33, 0.3, -0.36);
      ctx.strokeStyle = INK;
      ctx.lineWidth = line;
      ctx.stroke();
      return;
    }
    const low = 0.08 * f.crouch;
    const squash = 1 - 0.14 * f.crouch;
    const wide = 1 + 0.08 * f.crouch;
    // Far legs, darker, half hidden.
    both(ctx, [() => ellipse(ctx, -0.2, -0.2 * squash, 0.23 * wide, 0.15 * squash, -0.25)], FROG_FAR, line);
    both(ctx, [() => tube(ctx, [[0.2, -0.3 + low], [0.26, -0.05]], 0.07, 0.065), () => webFoot(ctx, 0.25, -0.03, 0.08, -0.1, 0.45)], FROG_FAR, line);
    // The body leaning up toward the head, the near back leg folded with its
    // long foot forward on the pad, and the head: one shape.
    const hy = -0.5 + low;
    const body = () => ellipse(ctx, -0.02, -0.3 * squash, 0.4 * wide, 0.26 * squash, -0.32);
    const thigh = () => ellipse(ctx, -0.16, -0.17 * squash, 0.26 * wide, 0.16 * squash, -0.2);
    const foot = () => webFoot(ctx, -0.1, -0.04, 0.37, 0, 0.4);
    const head = () => ellipse(ctx, 0.3, hy, 0.25, 0.16);
    both(ctx, [body, thigh, foot, head], FROG, line);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-0.02, -0.3 * squash, 0.4 * wide, 0.26 * squash, -0.32, 0, TAU);
    ctx.moveTo(0.55, hy);
    ctx.ellipse(0.3, hy, 0.25, 0.16, 0, 0, TAU);
    ctx.clip();
    // A pale throat and belly down its front; spots over its back.
    ctx.beginPath();
    ctx.moveTo(0.6, hy + 0.06);
    PetKit.curve([[0.5, hy + 0.08], [0.34, hy + 0.13], [0.25, -0.26 + low], [0.17, -0.12], [0.15, 0.02]], 8).forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(0.7, 0.05);
    ctx.closePath();
    ctx.fillStyle = FROG_BELLY;
    ctx.fill();
    ctx.fillStyle = FROG_SPOTS;
    [[-0.16, -0.43, 0.048, 17], [-0.32, -0.29, 0.04, 23], [0.0, -0.5, 0.036, 10], [0.1, -0.4, 0.024, 19]].forEach(([x, y, r, seed]) => {
      blob(ctx, x, y * squash, r, r * 0.78, -0.3, seed, 0.28, 6);
      ctx.fill();
    });
    ctx.restore();
    // Spots on the thigh too, and the line along its top.
    ctx.save();
    thigh();
    ctx.clip();
    ctx.fillStyle = FROG_SPOTS;
    [[-0.25, -0.2, 0.038, 24], [-0.07, -0.2, 0.028, 11]].forEach(([x, y, r, seed]) => {
      blob(ctx, x, y * squash, r, r * 0.75, -0.2, seed, 0.28, 6);
      ctx.fill();
    });
    ctx.restore();
    crease(ctx, [-2.5, -1.95, -1.4, -0.85, -0.35].map((a) => {
      const ex = Math.cos(a) * 0.26 * wide * 0.96;
      const ey = Math.sin(a) * 0.16 * squash * 0.96;
      return [-0.16 + ex * Math.cos(-0.2) - ey * Math.sin(-0.2), -0.17 * squash + ex * Math.sin(-0.2) + ey * Math.cos(-0.2)];
    }), line * 0.9, INK, 0.3);
    // The throat, swelling under the chin.
    if (f.sac > 0.02) {
      const r = 0.05 + 0.2 * f.sac;
      ellipse(ctx, 0.36, -0.36 + low + r * 0.55, r * 1.05, r);
      ink(ctx, FROG_SAC, line);
      ellipse(ctx, 0.36 - r * 0.35, -0.36 + low + r * 0.25, r * 0.3, r * 0.2, -0.4);
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.fill();
    }
    // Two eyes on top and a long smile.
    frogEye(ctx, 0.2, hy - 0.13, 0.08, f.eyes, line, true);
    frogEye(ctx, 0.36, hy - 0.14, 0.095, f.eyes, line, false);
    ctx.beginPath();
    ctx.moveTo(0.53, hy + 0.03);
    ctx.quadraticCurveTo(0.42, hy + 0.1, 0.2, hy + 0.05);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
    ellipse(ctx, 0.49, hy - 0.05, 0.01, 0.008);
    ctx.fillStyle = INK;
    ctx.fill();
    blush(ctx, 0.33, hy + 0.06, 0.05, 0.028, "242, 137, 154", 0.55);
    // The near front leg: no outline where it comes out of its chest.
    const arm = [[0.24, -0.28 + low], [0.29, -0.14 + low * 0.5], [0.31, -0.04]];
    ctx.save();
    ctx.beginPath();
    ctx.rect(-4, -4, 8, 8);
    // (Wide enough for the outline's width round the end of the leg.)
    const rootR = 0.0375 + line + 0.01;
    ctx.moveTo(0.24 + rootR, -0.29 + low);
    ctx.ellipse(0.24, -0.29 + low, rootR, rootR, 0, 0, TAU);
    ctx.clip("evenodd");
    tube(ctx, arm, 0.075, 0.068);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    ctx.stroke();
    ctx.restore();
    tube(ctx, arm, 0.075, 0.068);
    ctx.fillStyle = FROG;
    ctx.fill();
    webFoot(ctx, 0.29, -0.025, 0.1, -0.05, 0.4);
    ink(ctx, FROG, line);
  }

  function drawSun(ctx, r, line) {
    ctx.strokeStyle = "#E7A72A";
    ctx.lineWidth = Math.max(2, r * 0.16);
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 1.28, Math.sin(a) * r * 1.28);
      ctx.lineTo(Math.cos(a) * r * 1.62, Math.sin(a) * r * 1.62);
      ctx.stroke();
    }
    ellipse(ctx, 0, 0, r, r);
    ink(ctx, "#FFD24D", line);
    ctx.fillStyle = INK;
    for (const x of [-0.33, 0.33]) {
      ellipse(ctx, x * r, -0.15 * r, r * 0.1, r * 0.12);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-0.38 * r, 0.18 * r);
    ctx.quadraticCurveTo(0, 0.52 * r, 0.38 * r, 0.18 * r);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
  }

  // A puffy cloud w wide, centred on the origin.
  function drawCloud(ctx, w, line) {
    const puffs = [[-0.3, 0.04, 0.2], [-0.08, -0.1, 0.27], [0.2, -0.04, 0.24], [0.36, 0.08, 0.16]];
    const outline = (grow, color) => {
      ctx.fillStyle = color;
      puffs.forEach(([x, y, r]) => {
        ellipse(ctx, x * w, y * w, r * w + grow, r * w + grow);
        ctx.fill();
      });
      ctx.fillRect(-0.32 * w - grow, 0.04 * w, 0.68 * w + grow * 2, 0.14 * w + grow);
    };
    outline(line, INK);
    outline(0, "#FFFFFF");
  }

  // A little fly, its wings up or down (flap 0 or 1), facing right.
  function drawFly(ctx, size, flap, line) {
    const r = size * 0.22;
    ctx.save();
    ctx.globalAlpha = 0.85;
    for (const side of [-1, 1]) {
      ellipse(ctx, side * r * 0.75, -r * (flap ? 0.9 : 0.5), r * 0.75, r * 0.45, side * (flap ? 0.9 : 0.4));
      ink(ctx, "#DDF3FF", line);
    }
    ctx.restore();
    ellipse(ctx, 0, 0, r * 0.95, r * 0.8);
    ink(ctx, "#5C6B7A", line);
    for (const side of [-1, 1]) {
      ellipse(ctx, r * 0.55 + side * r * 0.22, -r * 0.25, r * 0.22, r * 0.22);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ellipse(ctx, r * 0.6 + side * r * 0.22, -r * 0.25, r * 0.11, r * 0.11);
      ctx.fillStyle = INK;
      ctx.fill();
    }
  }

  function paintGarden(ctx, W, H, geo) {
    const { horizon: hz, unit: S, pond } = geo;
    const rng = seeded(17);
    const line = clamp(S * 0.012, 1.5, 2.6);
    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, "#C8EAF7");
    sky.addColorStop(1, "#EEF9F4");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, hz);
    // Hills and bushes on the horizon.
    ctx.fillStyle = Festive.SNOW ? "#E3EEF8" : "#B9E0A0";
    ctx.beginPath();
    ctx.moveTo(0, hz);
    for (let x = 0; x <= W + 40; x += 40) ctx.quadraticCurveTo(x + 20, hz - 18 - rng() * 22, x + 40, hz);
    ctx.lineTo(W, hz);
    ctx.closePath();
    ctx.fill();
    for (let k = 0; k < 5; k += 1) {
      const x = (k + 0.2 + rng() * 0.6) * (W / 5);
      const r = Math.min(hz * 0.35, S * 0.3) * (0.7 + rng() * 0.4);
      ctx.beginPath();
      ctx.arc(x - r * 0.5, hz, r * 0.7, Math.PI, 0);
      ctx.arc(x + r * 0.3, hz, r, Math.PI, 0);
      ctx.closePath();
      ink(ctx, "#8CCB6E", line);
      {
        // Snow on the bush, and at Christmas lights strung across it.
        const arc = (cx, radius, from, to) => Array.from({ length: 7 }, (_, i) => {
          const a = lerp(from, to, i / 6);
          return [cx + Math.cos(a) * radius, hz + Math.sin(a) * radius];
        });
        Festive.lights(ctx, x - r * 0.9, hz - r * 0.35, x + r * 1.05, hz - r * 0.45, r * 0.12, Math.max(15, r * 0.4), clamp(r * 0.09, 3, 6), k);
        if (Festive.SNOW) Festive.cap(ctx, arc(x - r * 0.5, r * 0.68, Math.PI * 1.1, Math.PI * 1.45), r * 0.17, line * 0.7);
        if (Festive.SNOW) Festive.cap(ctx, arc(x + r * 0.3, r * 0.98, Math.PI * 1.15, Math.PI * 1.85), r * 0.2, line * 0.7);
      }
    }
    const grass = ctx.createLinearGradient(0, hz, 0, H);
    const [far, near] = Festive.ground(["#B5E094", "#97CF77"]);
    grass.addColorStop(0, far);
    grass.addColorStop(1, near);
    ctx.fillStyle = grass;
    ctx.fillRect(0, hz, W, H - hz);
    ctx.beginPath();
    ctx.moveTo(0, hz);
    ctx.lineTo(W, hz);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
    if (Festive.SNOW) Festive.drifts(ctx, W, hz, H);
    // The pond, its stones and lily pads.
    ellipse(ctx, pond.x, pond.y, pond.rx + line * 4, pond.ry + line * 3);
    ctx.fillStyle = "#E6DED2";
    ctx.fill();
    for (let k = 0; k < 16; k += 1) {
      const a = (k / 16) * TAU + rng() * 0.2;
      const r = Math.max(5, pond.ry * 0.18) * (0.8 + rng() * 0.5);
      ellipse(ctx, pond.x + Math.cos(a) * (pond.rx + r * 0.3), pond.y + Math.sin(a) * (pond.ry + r * 0.25), r * 1.3, r * 0.8);
      ink(ctx, ["#E6DED2", "#C9BFB2", "#F7F3EA"][k % 3], line * 0.8);
    }
    const water = ctx.createLinearGradient(0, pond.y - pond.ry, 0, pond.y + pond.ry);
    water.addColorStop(0, "#9ED8E4");
    water.addColorStop(1, "#5BB0C0");
    ellipse(ctx, pond.x, pond.y, pond.rx, pond.ry);
    ink(ctx, water, line);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = line;
    for (const [dx, dy, r] of [[-0.35, -0.2, 0.2], [0.2, 0.15, 0.14], [0.45, -0.25, 0.1]]) {
      ctx.beginPath();
      ctx.ellipse(pond.x + dx * pond.rx, pond.y + dy * pond.ry, r * pond.rx, r * pond.ry * 0.5, 0, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    for (const { x, y, r: radius } of lilyPads(pond)) {
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * 0.45, 0, 0.35, TAU - 0.35);
      ctx.lineTo(x, y);
      ctx.closePath();
      ink(ctx, "#6FB25A", line * 0.8);
    }
    {
      const x = lilyPads(pond)[0].x;
      const y = lilyPads(pond)[0].y - pond.ry * 0.12;
      const r = Math.max(4, pond.rx * 0.045);
      ctx.fillStyle = "#FFD7DB";
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * TAU;
        ellipse(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5, r, r * 0.55, a);
        ink(ctx, "#FFD7DB", line * 0.6);
      }
      ellipse(ctx, x, y, r * 0.6, r * 0.4);
      ctx.fillStyle = "#F2C14E";
      ctx.fill();
    }
    // Reeds by the pond.
    ctx.lineWidth = line;
    for (let k = 0; k < 5; k += 1) {
      const x = pond.x + pond.rx * (0.75 + k * 0.08);
      const base = pond.y - pond.ry * (0.15 - k * 0.08);
      const tall = Math.max(30, pond.ry * 1.4) * (0.8 + rng() * 0.4);
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x - 4, base - tall * 0.6, x + 3, base - tall);
      ctx.strokeStyle = "#5E9A45";
      ctx.stroke();
      if (k % 2 === 0) {
        ellipse(ctx, x + 3, base - tall + 6, 3.5, 9);
        ink(ctx, "#9C6236", line * 0.7);
      }
    }
    Festive.tree(ctx, geo.tree.x, geo.tree.y, geo.tree.h);
    if (Festive.SNOW) Festive.snowman(ctx, geo.snowman.x, geo.snowman.y, geo.snowman.h);
    // The warm stone, for basking when the sun comes out.
    {
      const { stone } = geo;
      const thick = stone.ry * 0.7;
      ellipse(ctx, stone.x, stone.y + thick + stone.ry * 0.2, stone.rx * 1.06, stone.ry * 0.8);
      ctx.fillStyle = SHADOW;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(stone.x, stone.y + thick, stone.rx, stone.ry, 0, 0, Math.PI);
      ctx.lineTo(stone.x - stone.rx, stone.y);
      ctx.ellipse(stone.x, stone.y, stone.rx, stone.ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ink(ctx, "#B3A797", line);
      ellipse(ctx, stone.x, stone.y, stone.rx, stone.ry);
      ink(ctx, "#D9CFC2", line);
      ellipse(ctx, stone.x - stone.rx * 0.25, stone.y - stone.ry * 0.2, stone.rx * 0.45, stone.ry * 0.38);
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.fill();
    }
    const offStone = (x, y) => !insideEllipse(x, y, geo.stone.x, geo.stone.y, geo.stone.rx * 1.25, geo.stone.ry * 2.6);
    // Clover, daisies and tufts on the grass.
    ctx.strokeStyle = "rgba(59, 110, 60, 0.45)";
    ctx.lineWidth = line * 0.8;
    for (let k = 0; k < 24; k += 1) {
      const x = rng() * W;
      const y = hz + 12 + rng() * (H - hz - 16);
      if (insideEllipse(x, y, pond.x, pond.y, pond.rx * 1.2, pond.ry * 1.4) || !offStone(x, y)) continue;
      const size = 4 + rng() * 5;
      ctx.beginPath();
      ctx.moveTo(x - size, y - size);
      ctx.lineTo(x, y);
      ctx.lineTo(x + size * 0.2, y - size * 1.4);
      ctx.moveTo(x, y);
      ctx.lineTo(x + size, y - size * 0.9);
      ctx.stroke();
    }
    for (let k = 0; k < 7 && !Festive.SNOW; k += 1) {
      const x = rng() * W;
      const y = hz + 16 + rng() * (H - hz - 24);
      if (insideEllipse(x, y, pond.x, pond.y, pond.rx * 1.25, pond.ry * 1.5) || !offStone(x, y)) continue;
      const r = Math.max(3.5, S * 0.025);
      ctx.fillStyle = "#FFFFFF";
      for (let p = 0; p < 6; p += 1) {
        const a = (p / 6) * TAU;
        ellipse(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, r * 0.75, r * 0.5, a);
        ctx.fill();
      }
      ellipse(ctx, x, y, r * 0.55, r * 0.45);
      ctx.fillStyle = "#F2C14E";
      ctx.fill();
    }
  }

  // options as for PetKit.board, plus sound: { hide, peek, knock, munch,
  // drop, happy, step, rustle, ribbit, plip, sun, buzz, snap, shiny, point,
  // miss, best }.
  function create(options) {
    const sound = options.sound || {};
    const play = (name, ...args) => sound[name]?.(...args);
    let geo = null;
    let kit = null;
    let turtleSprite;
    let shadowSprite;
    let leafSprite;
    let leafShadowSprite;
    let frogSprite;
    let sunSprite;
    let cloudSprite;
    let flySprite;
    const random = Math.random;
    // Its care (pet-care.js) and how it looks because of it.
    let care = null;
    let look = null;
    let tendedAt = -Infinity;
    let savedAt = -Infinity;
    const talker = PetTalk.createTalker(random);
    // The cloud over the sun: 1 covers it, 0 has moved off. The sun stays
    // out from a Sun until the turtle is warm again.
    const sky = { cover: 0 };
    let sunOut = false;
    // The Flies game, and its fly.
    let game = null;
    let resultsUntil = 0;
    const fly = { shown: false, x: 0, y: 0, baseX: 0, baseY: 0, born: 0, limit: 0, hurry: false, phase: 0, leaving: 0 };

    const turtle = {
      x: 0, y: 0, face: 1, out: 1, neck: 0, phase: 0, stride: 0, eyes: "open", tilt: 0, nod: 0,
      lunge: 0, munch: 0, peek: 0, wobble: 0,
      state: "idle", since: 0, target: null, hiddenAt: 0, hideUntil: 0,
      blinkUntil: 0, nextBlink: 2, lastStroke: -10, nextHeart: 0, quietSince: 0,
      biteAt: 0, lead: null, nextStep: 0, placed: false,
      moss: 0, chilly: false, grow: 1, nextShiver: 0,
      dive: 0, dived: false, underUntil: 0, nextBubble: 0, nextRing: 0, wet: 0, drawnBelow: 0, wanderTo: null,
    };
    // The leaf: falling (y above ground), lying or gone.
    const leaf = { shown: false, x: 0, y: 0, drop: 0, sway: 0, bites: 0, side: 1 };
    // The frog: sitting on a pad, croaking, or hopping from one pad to
    // another (from and to are pad numbers).
    const frog = {
      pad: 1, x: 0, y: 0, face: -1, state: "sit", since: 0, from: 1, to: 1,
      pose: "sit", crouch: 0, sac: 0, eyes: "open", blinkUntil: 0, nextBlink: 1.5, nextHop: 10, quietSince: 0,
    };

    function setState(state, target = null) {
      turtle.state = state;
      turtle.since = kit.clock;
      turtle.target = target;
      kit.note(`turtle ${state}`);
    }

    function clampGround(x, y) {
      return { x: clamp(x, geo.left, geo.right), y: clamp(y, geo.top, geo.bottom) };
    }

    // Smaller the farther back it is: on the grass, and on into the pond.
    function depth(y) {
      if (y < geo.top) return lerp(0.86, 0.72, clamp((geo.top - y) / Math.max(1, geo.top - geo.pond.y), 0, 1));
      return lerp(0.86, 1, clamp((y - geo.top) / Math.max(1, geo.bottom - geo.top), 0, 1));
    }

    // How far into the pond it has waded: 0 on the bank, 1 out where it
    // swims.
    function wading() {
      const { pond } = geo;
      return clamp((1 - Math.hypot((turtle.x - pond.x) / pond.rx, (turtle.y - pond.y) / pond.ry)) / 0.35, 0, 1);
    }

    // How far under the water's top it sits, in pixels.
    function sunk() {
      return wading() * lerp(PADDLE_SINK, 1, turtle.dive) * UNDER_DEEP * size();
    }

    // Where it swims: out on the pond's right, clear of the lily pads.
    function swimSpot() {
      const { pond } = geo;
      return { x: pond.x + pond.rx * 0.5, y: pond.y + pond.ry * 0.3 };
    }

    // Where it climbs out to: the grass below the pond.
    function bankSpot() {
      const { pond } = geo;
      return clampGround(pond.x + pond.rx * 0.6, lerp(geo.top, geo.bottom, 0.15));
    }

    // Its legs going in the water, without a step to hear.
    function paddle(dt, speed) {
      turtle.stride = approach(turtle.stride, 1, 6, dt);
      turtle.phase += dt * 5 * speed;
    }

    // A splash as it goes in, under, up or out: a ring on the water.
    function splash() {
      play("plip");
      ripple(turtle.x, turtle.y, false, size() * 1.3);
      turtle.nextRing = kit.clock + 1.3;
    }

    function size() {
      return geo.unit * depth(turtle.y) * turtle.grow;
    }

    function headPoint() {
      const S = size();
      const stretch = turtle.neck;
      const hx = lerp(0.36, lerp(0.7, 0.78, stretch), turtle.out);
      const hy = lerp(-0.24, lerp(-0.3, -0.5, stretch), turtle.out);
      return { x: turtle.x + turtle.face * hx * S, y: turtle.y + hy * S };
    }

    function walkTo(tx, ty, speed, dt) {
      const dx = tx - turtle.x;
      const dy = ty - turtle.y;
      const distance = Math.hypot(dx, dy);
      if (Math.abs(dx) > geo.unit * 0.05) turtle.face = dx > 0 ? 1 : -1;
      const step = speed * dt;
      turtle.stride = approach(turtle.stride, 1, 8, dt);
      turtle.phase += (step / geo.unit) * 14;
      if (kit.clock >= turtle.nextStep) {
        turtle.nextStep = kit.clock + 0.45;
        if (wading() < 0.2) play("step");
      }
      if (distance <= step) {
        turtle.x = tx;
        turtle.y = ty;
        return true;
      }
      turtle.x += (dx / distance) * step;
      turtle.y += (dy / distance) * step;
      return false;
    }

    function rest(dt) {
      turtle.stride = approach(turtle.stride, 0, 10, dt);
      if (turtle.stride < 0.02) turtle.stride = 0;
    }

    function hide() {
      if (turtle.state !== "hide") {
        turtle.hiddenAt = kit.clock;
        play("hide");
      } else play("knock");
      turtle.hideUntil = Math.min(turtle.hiddenAt + HIDE_AT_MOST, Math.max(turtle.hideUntil, kit.clock + (turtle.state === "hide" ? 0.8 : HIDE_FOR)));
      turtle.wobble = 1;
      turtle.lead = null;
      setState("hide");
    }

    // Where the turtle stands to bite the leaf.
    function eatingSpot() {
      const S = geo.unit * depth(leaf.y) * turtle.grow;
      const side = turtle.x <= leaf.x ? -1 : 1;
      let spot = clampGround(leaf.x + side * S * 0.88, leaf.y - S * 0.02);
      if (Math.abs(spot.x - leaf.x) < S * 0.6) spot = clampGround(leaf.x - side * S * 0.88, leaf.y - S * 0.02);
      return spot;
    }

    // Where the frog sits on a pad: beside the flower on the first one.
    function seat(pad) {
      const one = geo.pads[pad];
      return { x: one.x - (pad === 0 ? one.r * 0.85 : 0), y: one.y + one.r * 0.1 };
    }

    function setFrog(state) {
      frog.state = state;
      frog.since = kit.clock;
      kit.note(`frog ${state}`);
    }

    function hopFrog() {
      const others = [0, 1, 2].filter((pad) => pad !== frog.pad);
      frog.from = frog.pad;
      frog.to = others[Math.floor(random() * others.length)];
      frog.face = seat(frog.to).x >= frog.x ? 1 : -1;
      setFrog("hop");
    }

    // Rings spreading on the water where the frog lands, where a finger
    // touches it, and round the turtle swimming (round: a ring in the air,
    // showing where to tap).
    function ripple(x, y, round = false, width = geo.frog * 1.6) {
      if (kit.reducedMotion()) return;
      const height = round ? width : width * 0.34;
      const ring = document.createElement("span");
      ring.className = "pet-ripple";
      Object.assign(ring.style, {
        left: `${(x - width / 2).toFixed(1)}px`,
        top: `${(y - height / 2).toFixed(1)}px`,
        width: `${width.toFixed(1)}px`,
        height: `${height.toFixed(1)}px`,
        zIndex: String(Math.round(y)),
      });
      kit.layer.append(ring);
      const animation = ring.animate([
        { opacity: 0.9, transform: "scale(0.4)" },
        { opacity: 0, transform: "scale(1.3)" },
      ], { duration: 700, easing: "ease-out" });
      animation.onfinish = () => ring.remove();
      animation.oncancel = () => ring.remove();
    }

    function updateFrog(dt, clock) {
      const t = clock - frog.since;
      if (frog.state === "croak") {
        frog.sac = croakSac(t);
        frog.crouch = approach(frog.crouch, 0, 10, dt);
        if (t >= CROAK_FOR) hopFrog();
      } else if (frog.state === "hop") {
        const from = seat(frog.from);
        const to = seat(frog.to);
        frog.sac = 0;
        if (t < HOP_UP) {
          frog.pose = "sit";
          frog.crouch = t / HOP_UP;
          frog.x = from.x;
          frog.y = from.y;
        } else if (t < HOP_DOWN) {
          const u = (t - HOP_UP) / (HOP_DOWN - HOP_UP);
          const high = geo.frog * 1.1 + Math.hypot(to.x - from.x, to.y - from.y) * 0.25;
          frog.pose = u > 0.08 && u < 0.92 ? "leap" : "sit";
          frog.crouch = 1;
          frog.x = lerp(from.x, to.x, u);
          frog.y = lerp(from.y, to.y, u) - high * 4 * u * (1 - u);
        } else {
          if (frog.pose === "leap" || frog.pad !== frog.to) {
            frog.pad = frog.to;
            play("plip");
            ripple(to.x, to.y);
            // On the flower's pad it turns its back to the flower.
            if (frog.pad === 0) frog.face = -1;
          }
          frog.pose = "sit";
          frog.x = to.x;
          frog.y = to.y;
          frog.crouch = clamp(1 - (t - HOP_DOWN) / (HOP_FOR - HOP_DOWN), 0, 1);
          if (t >= HOP_FOR) {
            frog.crouch = 0;
            frog.nextHop = clock + FROG_IDLE[0] + random() * (FROG_IDLE[1] - FROG_IDLE[0]);
            setFrog("sit");
          }
        }
      } else {
        // Sitting, it breathes: the throat rises and falls a little.
        frog.pose = "sit";
        frog.crouch = approach(frog.crouch, 0, 10, dt);
        frog.sac = 0.12 * (0.5 + 0.5 * Math.sin(clock * 3.2));
        if (clock >= frog.nextHop && clock - frog.quietSince > FROG_IDLE[0] / 2) hopFrog();
      }
      if (frog.state === "croak") frog.eyes = "happy";
      else if (clock < frog.blinkUntil) frog.eyes = "shut";
      else frog.eyes = "open";
      if (clock >= frog.nextBlink) {
        frog.blinkUntil = clock + 0.15;
        frog.nextBlink = clock + 2.5 + random() * 3.5;
      }
    }

    // ---------- Care ----------

    // Real time catches up, and its looks follow.
    function tend(save = false) {
      const now = kit.now();
      PetCare.advance(care, now);
      look = PetCare.looks(care, now);
      turtle.moss = look.levels.moss;
      turtle.grow = look.size;
      // Warm again: the sun can go back behind a cloud one day.
      if (sunOut && care.needs.chill === 0) sunOut = false;
      turtle.chilly = look.shows.chill && !sunOut;
      tendedAt = kit.clock;
      if (save) {
        kit.save(care);
        savedAt = kit.clock;
      }
    }

    // What it needs, over its head and on the button that helps.
    function showNeeds() {
      if (!look) return;
      const name = look.need;
      const busy = game || ["hide", "peek", "toStone", "bask", "eat"].includes(turtle.state);
      kit.think(name && !busy ? NEED_ICONS[name] : null);
      const help = name && !game ? PetCare.help("turtle", name) : null;
      kit.want(help === "feed" || (help === "sun" && !sunOut) ? help : null);
      kit.showButton("sun", look.shows.chill && !sunOut);
    }

    // A tap on the turtle: Randy says how it is, unless still talking.
    function talk() {
      if (!look || kit.talking()) return;
      tend();
      kit.say(PetTalk.next(talker, PetTalk.facts("turtle", look, PetCare.KINDS.turtle.order)));
    }

    // Where it lies on the warm stone.
    function stoneSpot() {
      return { x: geo.stone.x, y: geo.stone.y + geo.stone.ry * 0.25 };
    }

    // ---------- Flies ----------

    function startGame() {
      if (game || !geo) return;
      resultsUntil = 0;
      kit.gameDone();
      game = { score: 0, nextAt: kit.clock + 0.6, first: true, hint: -1 };
      kit.gameOn(0);
      kit.say(PetTalk.game("turtle").start);
      kit.note("game start");
      showNeeds();
    }

    function spawnFly() {
      const { pond } = geo;
      const F = geo.frog;
      const area = {
        left: pond.x - pond.rx * 0.85,
        right: pond.x + pond.rx * 0.85,
        top: Math.max(F * 1.4, pond.y - pond.ry - F * 2.4),
        bottom: pond.y + pond.ry * 0.3,
      };
      const spot = PetKit.spotIn(random, area, frog.x, frog.y - F * 0.5, F * 1.4, geo.width);
      Object.assign(fly, {
        shown: true, baseX: spot.x, baseY: spot.y, x: spot.x, y: spot.y, born: kit.clock,
        limit: PetKit.gameTime(0.3, game.score), hurry: false, phase: random() * TAU, leaving: 0,
      });
      play("buzz");
    }

    // The frog's tongue, out to the fly and back.
    function tongue(x, y) {
      const F = geo.frog;
      const from = { x: frog.x + frog.face * F * 0.5, y: frog.y - F * 0.46 };
      if (kit.reducedMotion()) return;
      const length = Math.hypot(x - from.x, y - from.y);
      const angle = Math.atan2(y - from.y, x - from.x);
      const element = document.createElement("span");
      element.className = "pet-tongue";
      Object.assign(element.style, { left: `${from.x.toFixed(1)}px`, top: `${(from.y - 4).toFixed(1)}px`, width: `${length.toFixed(1)}px`, zIndex: "955" });
      kit.layer.append(element);
      const turn = `rotate(${angle.toFixed(3)}rad)`;
      const animation = element.animate([
        { transform: `${turn} scaleX(0.05)` },
        { transform: `${turn} scaleX(1)`, offset: 0.45 },
        { transform: `${turn} scaleX(0.05)` },
      ], { duration: 280, easing: "ease-out" });
      animation.onfinish = () => element.remove();
      animation.oncancel = () => element.remove();
    }

    function catchFly() {
      game.score += 1;
      game.first = false;
      frog.face = fly.x >= frog.x ? 1 : -1;
      tongue(fly.x, fly.y);
      fly.shown = false;
      game.nextAt = kit.clock + 0.45;
      kit.gameScore(game.score);
      play("snap");
      play("point", game.score);
      const counted = PetTalk.game("turtle").count[game.score - 1];
      if (counted) kit.say(counted);
      kit.played();
      kit.note(`fly ${game.score}`);
    }

    // celebrate is false when the game is cut short by leaving the tab.
    function endGame(celebrate) {
      const { score } = game;
      game = null;
      fly.shown = false;
      const isBest = score > care.best;
      if (isBest) care.best = score;
      kit.save(care);
      kit.showBest(care.best);
      kit.gameOver({ score, best: care.best, isBest, celebrate });
      kit.note(`game over ${score}`);
      if (celebrate) {
        resultsUntil = kit.clock + 2.8;
        play("miss");
        if (isBest && score > 0) {
          play("best");
          kit.say(PetTalk.game("turtle").best);
        } else kit.say(PetTalk.game("turtle").end);
      }
      frog.nextHop = Math.max(frog.nextHop, kit.clock + 6);
      showNeeds();
    }

    function playGame(clock) {
      if (!fly.shown) {
        if (clock >= game.nextAt) spawnFly();
        return;
      }
      const F = geo.frog;
      const age = clock - fly.born;
      if (fly.leaving) {
        // Off it buzzes, up and away.
        const t = clock - fly.leaving;
        fly.y -= F * 6 * (1 / 60);
        fly.x += Math.sin(clock * 9) * F * 0.08;
        if (t > 0.6) endGame(true);
        return;
      }
      const wobble = F * (fly.hurry ? 0.75 : 0.5);
      fly.x = fly.baseX + Math.sin(clock * (fly.hurry ? 8 : 5) + fly.phase) * wobble;
      fly.y = fly.baseY + Math.sin(clock * (fly.hurry ? 13 : 8.3) + fly.phase) * wobble * 0.5;
      // The first fly shows where to tap until it is caught.
      if (game.first && Math.floor(age / 1.1) !== game.hint) {
        game.hint = Math.floor(age / 1.1);
        ripple(fly.x, fly.y, true);
      }
      if (!fly.hurry && fly.limit - age < 1) fly.hurry = true;
      if (age >= fly.limit) {
        fly.leaving = clock;
        play("buzz");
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
      // The cloud drifts over the sun, or off it.
      const coverGoal = turtle.chilly ? 1 : 0;
      sky.cover = toward(sky.cover, coverGoal, dt * 0.7);
      if (game) frog.nextHop = Math.max(frog.nextHop, clock + 4);
      updateFrog(dt, clock);
      const S = geo.unit;
      const stroking = clock - turtle.lastStroke < 0.3;
      // The leaf falls with a sway, then lies still.
      if (leaf.shown && leaf.drop > 0) {
        leaf.drop = Math.max(0, leaf.drop - dt * S * 2.4);
        leaf.sway = Math.sin(clock * 6) * Math.min(1, leaf.drop / S) * S * 0.12;
        if (leaf.drop === 0) {
          play("drop");
          if (!["hide", "peek"].includes(turtle.state)) setState("toLeaf", eatingSpot());
        }
      }

      switch (turtle.state) {
        case "idle": {
          // Left in the water (after a fright or a stroke): out it climbs.
          if (wading() > 0) {
            setState("walk", bankSpot());
            break;
          }
          rest(dt);
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, Math.max(0, Math.sin(clock * 0.7)) * 0.25, 2, dt);
          // The sun is out and it is still chilly: back to the stone.
          if (sunOut && care.needs.chill > 0.02 && !leaf.shown) {
            setState("toStone", stoneSpot());
            break;
          }
          // Chilly, it shivers now and then.
          if (turtle.chilly && clock >= turtle.nextShiver) {
            turtle.nextShiver = clock + 3 + random() * 2;
            turtle.wobble = 0.6;
          }
          if (clock - turtle.quietSince > WANDER_AFTER && clock - turtle.since > WANDER_AFTER * 0.6) {
            turtle.quietSince = clock;
            // Now and then off for a swim (not when cold, or in a game).
            const swim = turtle.wanderTo ? turtle.wanderTo === "swim" : !game && !turtle.chilly && random() < SWIM_CHANCE;
            turtle.wanderTo = null;
            if (swim) {
              setState("toPond", swimSpot());
              break;
            }
            const angle = random() * TAU;
            const distance = S * (0.5 + random() * 0.7);
            setState("walk", clampGround(turtle.x + Math.cos(angle) * distance, turtle.y + Math.sin(angle) * distance * 0.5));
          }
          break;
        }
        case "walk": {
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, 0, 4, dt);
          if (walkTo(turtle.target.x, turtle.target.y, S * 0.6, dt)) setState("idle");
          break;
        }
        case "follow": {
          const lead = turtle.lead;
          if (!lead) {
            setState("idle");
            break;
          }
          turtle.out = toward(turtle.out, 1, dt * 3);
          const side = lead.x >= turtle.x ? 1 : -1;
          const goal = besideLead(lead);
          if (Math.hypot(goal.x - turtle.x, goal.y - turtle.y) > S * 0.08) {
            walkTo(goal.x, goal.y, S * 0.7, dt);
            turtle.neck = approach(turtle.neck, 0.2, 4, dt);
          } else {
            rest(dt);
            turtle.face = side;
            // Looks up at the finger.
            turtle.neck = approach(turtle.neck, 0.8, 4, dt);
          }
          break;
        }
        case "toLeaf": {
          if (!leaf.shown) {
            setState("idle");
            break;
          }
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, 0.1, 4, dt);
          if (walkTo(turtle.target.x, turtle.target.y, S * 0.75, dt)) {
            turtle.face = leaf.x >= turtle.x ? 1 : -1;
            // Bites come out of the side it eats from.
            leaf.side = turtle.face;
            turtle.biteAt = clock + 0.3;
            setState("eat");
          }
          break;
        }
        case "eat": {
          rest(dt);
          turtle.face = leaf.x >= turtle.x ? 1 : -1;
          turtle.neck = approach(turtle.neck, 0, 6, dt);
          // Each bite: reach forward with the mouth open, snap, then pull
          // back chewing.
          const u = clamp(1 - (turtle.biteAt - clock) / BITE_EVERY, 0, 1);
          turtle.lunge = u < 0.4 ? 1 - smooth(u / 0.4) : u < 0.55 ? 0 : smooth((u - 0.55) / 0.45);
          turtle.munch = u < 0.45 ? Math.abs(Math.sin(u * 28)) * 0.6 : u > 0.75 ? ((u - 0.75) / 0.25) * 0.8 : 0;
          if (clock >= turtle.biteAt) {
            leaf.bites += 1;
            PetCare.relieve(care, "hunger", 1 / BITES, kit.now());
            play("munch");
            turtle.biteAt = clock + BITE_EVERY;
            if (leaf.bites >= BITES) {
              leaf.shown = false;
              turtle.munch = 0;
              turtle.lunge = 0;
              play("happy");
              const head = headPoint();
              kit.float("pet-heart", head.x, head.y - size() * 0.2, { drift: 12, rise: 60 });
              tend(true);
              setState("happy");
            }
          }
          break;
        }
        case "happy": {
          rest(dt);
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, 1, 5, dt);
          turtle.nod = Math.sin(clock * 5) * 0.015;
          if (stroking && clock >= turtle.nextHeart) {
            turtle.nextHeart = clock + 0.6;
            const head = headPoint();
            kit.float("pet-heart", head.x, head.y - size() * 0.2, { drift: (random() - 0.5) * 40, rise: 60 });
          }
          const fed = clock - turtle.since < 1.6;
          if (!stroking && !fed && clock - turtle.lastStroke > UNHAPPY_AFTER) {
            turtle.nod = 0;
            setState(leaf.shown && leaf.drop === 0 ? "toLeaf" : "idle", leaf.shown ? eatingSpot() : null);
          }
          break;
        }
        case "toStone": {
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, 0.2, 4, dt);
          if (walkTo(turtle.target.x, turtle.target.y, S * 0.75, dt)) {
            turtle.face = turtle.x > geo.width / 2 ? -1 : 1;
            setState("bask");
          }
          break;
        }
        case "bask": {
          // On the warm stone in the sun: eyes shut, neck up, warming.
          rest(dt);
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, 1, 3, dt);
          PetCare.relieve(care, "chill", dt / BASK_FOR, kit.now());
          if (clock >= turtle.nextHeart) {
            turtle.nextHeart = clock + 1.4;
            const head = headPoint();
            kit.float("pet-heart", head.x, head.y - size() * 0.2, { drift: (random() - 0.5) * 30, rise: 50 });
          }
          if (care.needs.chill === 0) {
            // Warm: the sunny spell is over until it is chilly again.
            sunOut = false;
            play("happy");
            tend(true);
            setState(leaf.shown && leaf.drop === 0 ? "toLeaf" : "idle", leaf.shown ? eatingSpot() : null);
          }
          break;
        }
        case "toPond": {
          // Down to the water and in, its head up as it wades.
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, wading() > 0 ? 0.6 : 0.1, 4, dt);
          if (walkTo(turtle.target.x, turtle.target.y, S * 0.6, dt)) {
            turtle.face = turtle.x > geo.pond.x ? -1 : 1;
            turtle.dived = false;
            setState("paddle");
          }
          break;
        }
        case "paddle": {
          // Afloat with its head up, paddling: then under it goes or, back
          // up, out it climbs.
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, 0.6, 4, dt);
          paddle(dt, 0.6);
          if (clock - turtle.since >= PADDLE_FOR) {
            if (turtle.dived) setState("walk", bankSpot());
            else {
              turtle.underUntil = clock + DIVE_FOR + lerp(UNDER_FOR[0], UNDER_FOR[1], random());
              splash();
              setState("dive");
            }
          }
          break;
        }
        case "dive": {
          turtle.neck = approach(turtle.neck, 0.2, 3, dt);
          turtle.dive = Math.min(1, turtle.dive + dt / DIVE_FOR);
          paddle(dt, 1);
          if (turtle.dive === 1) {
            turtle.nextBubble = clock + 0.3;
            setState("under");
          }
          break;
        }
        case "under": {
          // Down in the water a while, drifting and paddling slowly, its
          // breath bubbling up.
          turtle.dive = 1;
          turtle.neck = approach(turtle.neck, 0.2, 3, dt);
          paddle(dt, 0.5);
          turtle.x = swimSpot().x + Math.sin((clock - turtle.since) * 0.6) * geo.pond.rx * 0.05;
          if (clock >= turtle.nextBubble) {
            turtle.nextBubble = clock + 0.45 + random() * 0.45;
            const head = headPoint();
            const y = shownAt(head.y - turtle.y, sunk());
            kit.float("pet-bubble", head.x + (random() - 0.5) * size() * 0.1, y, {
              drift: (random() - 0.5) * 16, rise: Math.max(14, y - turtle.y + 10), ms: 900, size: 7 + random() * 6,
            });
          }
          if (clock >= turtle.underUntil) setState("surface");
          break;
        }
        case "surface": {
          turtle.neck = approach(turtle.neck, 0.6, 3, dt);
          turtle.dive = Math.max(0, turtle.dive - dt / DIVE_FOR);
          paddle(dt, 1);
          if (turtle.dive === 0) {
            turtle.dived = true;
            splash();
            setState("paddle");
          }
          break;
        }
        case "hide": {
          rest(dt);
          turtle.out = toward(turtle.out, 0, dt * 7);
          turtle.neck = 0;
          turtle.peek = 0;
          if (clock >= turtle.hideUntil) {
            setState("peek");
          }
          break;
        }
        case "peek": {
          // Eyes in the doorway, then the head, then the legs.
          const t = clock - turtle.since;
          turtle.peek = clamp(t / 0.35, 0, 1);
          if (t > 0.45 && !turtle.peeked) {
            turtle.peeked = true;
            play("peek");
          }
          turtle.out = clamp((t - 0.45) / (PEEK_FOR - 0.45), 0, 1);
          if (t >= PEEK_FOR) {
            turtle.peeked = false;
            turtle.out = 1;
            turtle.quietSince = clock;
            if (leaf.shown && leaf.drop === 0) setState("toLeaf", eatingSpot());
            else setState("idle");
          }
          break;
        }
        default:
          setState("idle");
      }
      // Anything else (a leaf, a finger, the sun) brings it up.
      if (!["dive", "under", "surface"].includes(turtle.state)) turtle.dive = Math.max(0, turtle.dive - dt * 1.5);
      // A splash as it goes in or climbs out, and rings now and then as
      // it paddles.
      const wet = wading();
      if ((wet >= 0.3) !== (turtle.wet >= 0.3)) splash();
      else if (wet >= 0.3 && turtle.dive < 0.5 && clock >= turtle.nextRing) {
        turtle.nextRing = clock + 1.3;
        ripple(turtle.x, turtle.y, false, size() * 1.3);
      }
      turtle.wet = wet;
      if (turtle.state !== "eat") {
        turtle.lunge = approach(turtle.lunge, 0, 8, dt);
        turtle.munch = approach(turtle.munch, 0, 10, dt);
      }
      if (turtle.state !== "happy") turtle.nod = approach(turtle.nod, 0, 6, dt);
      turtle.wobble = approach(turtle.wobble, 0, 5, dt);
      if (turtle.state === "happy" || turtle.state === "bask") turtle.eyes = "happy";
      else if (clock < turtle.blinkUntil) turtle.eyes = "shut";
      else turtle.eyes = "open";
      if (clock >= turtle.nextBlink) {
        turtle.blinkUntil = clock + 0.16;
        turtle.nextBlink = clock + 2.8 + random() * 3;
      }
      const tiltGoal = turtle.state === "idle" ? Math.sin(clock * 0.5) * 0.12 : turtle.state === "eat" ? 0.25 : 0;
      turtle.tilt = approach(turtle.tilt, tiltGoal, 4, dt);
    }

    function render() {
      if (!geo) return;
      const s = depth(turtle.y) * turtle.grow;
      const S = geo.unit * s;
      const t = turtle;
      // The sun, and the cloud that covers it when the turtle is chilly.
      const { sun } = geo;
      sunSprite.draw(String(q(sun.r, 2)), (ctx) => drawSun(ctx, sun.r, clamp(sun.r * 0.06, 1.5, 2.6)));
      sunSprite.place(sun.x, sun.y, 1);
      cloudSprite.draw(String(q(sun.r, 2)), (ctx) => drawCloud(ctx, sun.r * 3.4, clamp(sun.r * 0.06, 1.5, 2.6)));
      cloudSprite.place(sun.x + (1 - sky.cover) * Math.max(geo.width * 0.4, sun.r * 4), sun.y + sun.r * 0.15, 2);
      flySprite.show(fly.shown);
      if (fly.shown) {
        const flap = Math.floor(kit.clock * 20) % 2;
        flySprite.draw(`${flap},${q(geo.frog, 2)}`, (ctx) => drawFly(ctx, geo.frog * 1.1, flap, clamp(geo.frog * 0.045, 1.2, 2)));
        flySprite.place(fly.x, fly.y, 960);
      }
      showNeeds();
      if (look?.need) {
        const bubble = clamp(geo.unit * 0.3, 46, 66);
        kit.thinkAt(clamp(t.x + t.face * S * 0.15, bubble / 2 + 4, geo.width - bubble / 2 - 4), Math.max(bubble + 10, t.y - S * 0.82), bubble);
      }
      const moving = t.stride > 0.02;
      // A turn or a blink is drawn at once; walking, munching and the head
      // going in and out about twenty times a second.
      const quick = `${t.face},${t.eyes}`;
      // In the pond: how far under it is, and where it is on the stage
      // (for the pond's edge round it).
      const below = sunk();
      const wet = below > 0.5;
      const ax = t.x;
      const ay = t.y + below;
      const key = [
        quick, q(s, 40), q(t.out, 24), q(t.neck, 20), moving ? q(t.phase % TAU, 4) : 0, q(t.stride, 8),
        q(t.tilt, 30), q(t.nod, 200), q(t.lunge, 16), q(t.munch, 10), q(t.peek, 8), q(t.moss, 12),
        wet ? `${Math.round(below)},${Math.round(ax)},${Math.round(ay)}` : 0,
      ].join();
      const drew = turtleSprite.draw(key, (ctx) => {
        const paint = () => {
          ctx.save();
          ctx.scale(S * t.face, S);
          drawTurtle(ctx, t, clamp(S * 0.012, 1.6, 3) / S);
          ctx.restore();
        };
        if (wet) underWater(ctx, S, below, ax, ay, paint);
        else paint();
      }, MOTION_GAP, quick);
      // Placed as deep as it was drawn, so the water's top stays put
      // between drawings.
      if (drew) t.drawnBelow = wet ? below : 0;
      const F = geo.frog;
      // Its breathing a few times a second; a croak, a hop or a blink as
      // they come.
      const frogQuick = `${frog.pose},${frog.face},${frog.eyes}`;
      frogSprite.draw(`${frogQuick},${q(frog.crouch, 6)},${q(frog.sac, frog.state === "croak" ? 12 : 30)}`, (ctx) => {
        ctx.scale(F * frog.face, F);
        drawFrog(ctx, frog, clamp(F * 0.045, 1.2, 2.2) / F);
      }, MOTION_GAP, frogQuick);
      frogSprite.place(frog.x, frog.y, Math.round(geo.pond.y + geo.pond.ry) + 1);
      const wobble = Math.sin(kit.clock * 40) * t.wobble * S * 0.025;
      const z = Math.round(t.y);
      // In the pond, in front of the frog when nearer than it.
      const front = t.drawnBelow > 0 && t.y > frog.y ? Math.round(geo.pond.y + geo.pond.ry) + 2 : z + 2;
      turtleSprite.place(t.x + wobble, t.y + t.drawnBelow, front);
      shadowSprite.show(t.state !== "bask" && wading() < 0.05);
      shadowSprite.draw(String(q(s, 40)), (ctx) => {
        ellipse(ctx, 0, 0, S * 0.6, S * 0.08);
        ctx.fillStyle = SHADOW;
        ctx.fill();
      });
      shadowSprite.place(t.x, t.y - S * 0.02, z);
      leafSprite.show(leaf.shown);
      leafShadowSprite.show(leaf.shown);
      if (leaf.shown) {
        const ls = geo.unit * depth(leaf.y) * 0.55 * Math.max(0.8, turtle.grow);
        leafSprite.draw(`${q(ls, 2)}:${leaf.bites}:${leaf.side}`, (ctx) => drawLeaf(ctx, ls, leaf.bites, leaf.side));
        leafSprite.place(leaf.x + leaf.sway, leaf.y - leaf.drop, leaf.drop > 0 ? 960 : Math.round(leaf.y) + 1);
        const shrink = clamp(1 - leaf.drop / (geo.unit * 3), 0.3, 1);
        leafShadowSprite.draw(String(q(ls * shrink, 2)), (ctx) => {
          ellipse(ctx, 0, 0, ls * 0.5 * shrink, ls * 0.1 * shrink);
          ctx.fillStyle = SHADOW;
          ctx.fill();
        });
        leafShadowSprite.place(leaf.x, leaf.y, Math.round(leaf.y));
      }
    }

    // The turtle in the water. Above the water's top it is drawn as it is;
    // under it, squashed up toward the top (SHALLOW) and tinted, the deeper
    // the more, with nothing of it showing past the pond's edge. Then a
    // ring of water round it where it goes in, the ring's back half behind
    // it. In the sprite: the origin is (ax, ay) on the stage, `below`
    // pixels under the water's top; paint draws the turtle there.
    function underWater(ctx, S, below, ax, ay, paint) {
      const { pond, unit } = geo;
      const top = -below;
      const reach = unit * 3;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-reach, -reach, reach * 2, reach + top);
      ctx.clip();
      paint();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(-reach, top, reach * 2, reach);
      ctx.clip();
      ctx.save();
      ctx.translate(0, top);
      ctx.scale(1, SHALLOW);
      ctx.translate(0, -top);
      paint();
      ctx.restore();
      ctx.globalCompositeOperation = "source-atop";
      const shade = ctx.createLinearGradient(0, top, 0, top + S * 0.3);
      shade.addColorStop(0, `rgba(${WATER}, 0.5)`);
      shade.addColorStop(1, `rgba(${WATER}, 0.82)`);
      ctx.fillStyle = shade;
      ctx.fillRect(-reach, top, reach * 2, reach);
      // Erased right out: an opaque fill (the tint would erase only half).
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.rect(-reach, top, reach * 2, reach);
      ctx.ellipse(pond.x - ax, pond.y - ay, pond.rx, pond.ry, 0, 0, TAU);
      ctx.fill("evenodd");
      ctx.restore();
      // The ring, while the water's top crosses it.
      const show = clamp((S * 0.66 - below) / (S * 0.12), 0, 1);
      if (show <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(pond.x - ax, pond.y - ay, pond.rx, pond.ry, 0, 0, TAU);
      ctx.clip();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.8 * show).toFixed(2)})`;
      ctx.lineWidth = clamp(S * 0.014, 1.5, 3);
      ctx.beginPath();
      ctx.ellipse(0, top, S * 0.6, S * 0.07, 0, 0, Math.PI);
      ctx.stroke();
      ctx.globalCompositeOperation = "destination-over";
      ctx.beginPath();
      ctx.ellipse(0, top, S * 0.6, S * 0.07, 0, Math.PI, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Where a point of the turtle (yl pixels from its feet) shows on the
    // stage, sunk `below` into the water: under the water's top, squashed
    // up toward it.
    function shownAt(yl, below = turtle.drawnBelow) {
      const y = below + yl;
      return turtle.y + (y > 0 ? y * SHALLOW : y);
    }

    function turtleRect() {
      const S = size();
      return { x: turtle.x + turtle.face * S * 0.12, y: shownAt(-S * 0.34), rx: Math.max(S * 0.72, 46), ry: Math.max(S * 0.42, 40) };
    }

    function leafRect() {
      const ls = geo.unit * depth(leaf.y) * 0.55;
      return { x: leaf.x, y: leaf.y - leaf.drop - ls * 0.3, rx: Math.max(ls * 0.6, 36), ry: Math.max(ls * 0.4, 30) };
    }

    function frogRect() {
      const F = geo.frog;
      return { x: frog.x, y: frog.y - F * 0.4, rx: Math.max(F * 0.6, 40), ry: Math.max(F * 0.5, 36) };
    }

    // How far inside an ellipse a point is: under 1 inside.
    const within = (x, y, r) => ((x - r.x) / r.rx) ** 2 + ((y - r.y) / r.ry) ** 2;

    function flyRect() {
      const reach = Math.max(geo.frog * 0.9, 42);
      return { x: fly.x, y: fly.y, rx: reach, ry: reach };
    }

    function hit(x, y) {
      if (!geo) return null;
      if (game && fly.shown && !fly.leaving && within(x, y, flyRect()) < 1) return { id: "fly" };
      const r = turtleRect();
      const f = frogRect();
      // Where the frog's and the turtle's reach meet, the nearer one.
      if (within(x, y, f) < 1 && within(x, y, f) <= within(x, y, r)) return { id: "frog" };
      if (insideEllipse(x, y, r.x, r.y, r.rx, r.ry)) return { id: "turtle", stroke: true };
      if (leaf.shown) {
        const l = leafRect();
        if (insideEllipse(x, y, l.x, l.y, l.rx, l.ry)) return { id: "leaf" };
      }
      return null;
    }

    function tap(x, y, where) {
      if (game) {
        // In the game, only the fly counts.
        if (where?.id === "fly" && fly.shown && !fly.leaving) catchFly();
        return;
      }
      if (where?.id === "frog") {
        frog.quietSince = kit.clock;
        // In the air or mid-croak, it carries on.
        if (frog.state === "sit") {
          frog.face = frog.x >= geo.pond.x ? -1 : 1;
          play("ribbit");
          setFrog("croak");
        }
        return;
      }
      turtle.quietSince = kit.clock;
      if (where?.id === "turtle") {
        // Under the water: up it comes.
        if (turtle.state === "dive" || turtle.state === "under") setState("surface");
        else if (turtle.state === "peek" || turtle.state === "hide" || turtle.out > 0.4) hide();
        talk();
        return;
      }
      if (turtle.state === "hide" || turtle.state === "peek") return;
      if (where?.id === "leaf" || (leaf.shown && turtle.state === "eat")) {
        if (leaf.shown && leaf.drop === 0 && turtle.state !== "eat") setState("toLeaf", eatingSpot());
        return;
      }
      // The pond: in it goes for a swim (a ring where the finger touched).
      const { pond } = geo;
      if (insideEllipse(x, y, pond.x, pond.y, pond.rx, pond.ry)) {
        ripple(x, y);
        if (!SWIMMING.includes(turtle.state)) setState("toPond", swimSpot());
        return;
      }
      const S = size();
      const target = clampGround(x - (x >= turtle.x ? 1 : -1) * S * 0.75, y + S * 0.15);
      setState("walk", target);
    }

    function stroke(x, y, where, moved) {
      if (where?.id !== "turtle" || moved < 0.5) return;
      turtle.lastStroke = kit.clock;
      turtle.quietSince = kit.clock;
      // A stroke scrubs the moss off its shell.
      if (care.needs.moss > 0) {
        const before = care.needs.moss;
        PetCare.relieve(care, "moss", moved / (geo.unit * 3), kit.now());
        turtle.moss = care.needs.moss;
        if (random() < moved / 60) kit.float("pet-moss", x + (random() - 0.5) * 20, y, { drift: (random() - 0.5) * 50, rise: 30, ms: 700, size: 12 });
        if (care.needs.moss === 0 && before > 0) {
          play("shiny");
          kit.float("pet-heart", x, y - 20, { drift: 0, rise: 70 });
          tend(true);
        }
      }
      if (turtle.state === "hide") {
        // A gentle stroke brings it out sooner.
        turtle.hideUntil = Math.min(turtle.hideUntil, kit.clock + 0.4);
        return;
      }
      if (["peek", "eat", "toLeaf"].includes(turtle.state)) return;
      if (turtle.state !== "happy") {
        play("happy");
        setState("happy");
      }
    }

    function lead(id, x, y) {
      if (["hide", "peek", "eat", "toLeaf"].includes(turtle.state)) return;
      turtle.lead = { id, x, y };
      turtle.quietSince = kit.clock;
      if (turtle.state !== "follow") setState("follow");
    }

    // Where a lead takes the turtle: beside the finger, looking up at it.
    function besideLead(lead) {
      const S = size();
      const side = lead.x >= turtle.x ? 1 : -1;
      return clampGround(lead.x - side * S * 0.95, lead.y + S * 0.2);
    }

    function leadEnd(id) {
      if (turtle.lead?.id !== id) return;
      const last = turtle.lead;
      turtle.lead = null;
      if (turtle.state !== "follow") return;
      // A finger lifted before the turtle got there (a slow tap, or a short
      // rest): it carries on to where the finger was.
      const goal = besideLead(last);
      if (Math.hypot(goal.x - turtle.x, goal.y - turtle.y) > size() * 0.08) setState("walk", goal);
      else setState("idle");
    }

    function action(name) {
      if (!geo) return;
      if (name === "game") {
        startGame();
        return;
      }
      if (game) return;
      if (name === "sun") {
        tend();
        if (!look.shows.chill || sunOut) return;
        sunOut = true;
        turtle.chilly = false;
        turtle.quietSince = kit.clock;
        play("sun");
        if (!["hide", "peek", "eat", "toLeaf"].includes(turtle.state)) setState("toStone", stoneSpot());
        showNeeds();
        return;
      }
      if (name !== "feed") return;
      turtle.quietSince = kit.clock;
      if (leaf.shown) return;
      const S = size();
      let x = turtle.x + turtle.face * S * 1.5;
      if (x > geo.right + S * 0.4 || x < geo.left - S * 0.4) x = turtle.x - turtle.face * S * 1.5;
      x = clamp(x, geo.unit * 0.4, geo.width - geo.unit * 0.4);
      const y = clamp(turtle.y + S * 0.12, geo.top, geo.bottom);
      Object.assign(leaf, { shown: true, x, y, drop: Math.min(geo.height * 0.6, y), sway: 0, bites: 0, side: x >= turtle.x ? 1 : -1 });
      play("rustle");
    }

    function layout(W, H) {
      const horizon = Math.round(H * (W > H ? 0.26 : 0.3));
      const ground = H - horizon;
      const unit = clamp(Math.min(W * 0.36, ground * 0.55), 80, 250);
      const pond = {
        x: W * 0.32,
        y: horizon + ground * 0.13,
        rx: Math.min(W * 0.27, unit * 1.3),
        ry: Math.min(ground * 0.09, unit * 0.32),
      };
      geo = {
        width: W,
        height: H,
        horizon,
        unit,
        pond,
        pads: lilyPads(pond),
        // The frog's length.
        frog: clamp(pond.rx * 0.24, 24, 50),
        // The sun, clear of the game button on the stage's other corner.
        sun: { x: Math.max(W * 0.14, 50), y: horizon * 0.42, r: clamp(Math.min(horizon * 0.17, unit * 0.2), 16, 44) },
        top: Math.min(pond.y + pond.ry + unit * 0.5, H - unit * 0.3),
        bottom: H - unit * 0.12,
        left: unit * 0.95,
        right: W - unit * 0.95,
      };
      if (geo.right < geo.left) geo.left = geo.right = W / 2;
      if (geo.top > geo.bottom) geo.top = geo.bottom;
      // The warm stone, on the grass to the right.
      geo.stone = { x: geo.right - unit * 0.1, y: lerp(geo.top, geo.bottom, 0.22), rx: unit * 0.55, ry: unit * 0.14 };
      // The Christmas tree and a snowman, back by the bushes on the right,
      // the tree clear of the game's button over it (further down the
      // garden where the sky is low).
      const wide = W > H;
      const over = wide ? 12 : 84;
      const foot = Math.max(horizon + ground * (wide ? 0.08 : 0.07), over + unit * 0.7);
      geo.tree = { x: W * (wide ? 0.7 : 0.83), y: foot, h: Math.min(foot - over, unit * 1.25, W * 0.44) };
      geo.snowman = wide && foot - 84 > unit * 0.45
        ? { x: W * 0.9, y: foot + ground * 0.03, h: Math.min(unit * 0.75, foot - 84) }
        : { x: W * 0.64, y: foot - ground * 0.01, h: unit * 0.5 };
      if (!turtle.placed) {
        turtle.placed = true;
        turtle.x = W * 0.5;
        turtle.y = lerp(geo.top, geo.bottom, 0.6);
      } else {
        const at = clampGround(turtle.x, turtle.y);
        turtle.x = at.x;
        turtle.y = at.y;
        // A new size mid-swim: back on the grass.
        if (SWIMMING.includes(turtle.state)) turtle.state = "idle";
        turtle.dive = 0;
        turtle.drawnBelow = 0;
        if (leaf.shown) {
          leaf.x = clamp(leaf.x, unit * 0.4, W - unit * 0.4);
          leaf.y = clamp(leaf.y, geo.top, geo.bottom);
        }
      }
      // The frog stays on its pad (or lands on the one it was hopping to).
      if (frog.state === "hop") {
        frog.pad = frog.to;
        frog.state = "sit";
      }
      Object.assign(frog, seat(frog.pad), { pose: "sit", crouch: 0 });
      if (!frog.placed) {
        // Looking into the pond.
        frog.placed = true;
        frog.face = frog.x >= pond.x ? -1 : 1;
      }
      frogSprite.size(geo.frog * 1.95, geo.frog * 1.05, geo.frog * 0.975, geo.frog * 0.88);
      // The rays reach 1.62 radii, plus their width and a margin.
      sunSprite.size(geo.sun.r * 3.5 + 10, geo.sun.r * 3.5 + 10);
      // drawCloud reaches about half its width each side, 0.37 up and 0.25 down.
      const cloud = geo.sun.r * 3.4;
      cloudSprite.size(cloud * 1.12 + 10, cloud * 0.74 + 8, cloud * 0.56 + 5, cloud * 0.42 + 4);
      flySprite.size(geo.frog * 1.1, geo.frog * 1.1);
      turtleSprite.size(unit * 2.1, unit * 1.02, unit * 1.05, unit * 0.9);
      shadowSprite.size(unit * 1.3, unit * 0.22);
      leafSprite.size(unit * 0.62, unit * 0.42, unit * 0.31, unit * 0.36);
      leafShadowSprite.size(unit * 0.6, unit * 0.14);
    }

    // For checks: every look of the frog, drawn in its canvas, and any that
    // reach the canvas's edge.
    function frogPosesCutOff() {
      const { width, height, ox, oy, density } = frogSprite;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const F = geo.frog;
      const poses = [];
      for (const face of [-1, 1]) {
        for (const eyes of ["open", "shut", "happy"]) {
          poses.push({ face, eyes, pose: "leap", crouch: 1, sac: 0 });
          for (const crouch of [0, 0.5, 1]) for (const sac of [0, 0.12, 0.5, 1]) poses.push({ face, eyes, pose: "sit", crouch, sac });
        }
      }
      const cut = [];
      for (const pose of poses) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(density, 0, 0, density, ox * density, oy * density);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.scale(F * pose.face, F);
        drawFrog(ctx, pose, clamp(F * 0.045, 1.2, 2.2) / F);
        const edges = [
          ctx.getImageData(0, 0, canvas.width, 1), ctx.getImageData(0, canvas.height - 1, canvas.width, 1),
          ctx.getImageData(0, 0, 1, canvas.height), ctx.getImageData(canvas.width - 1, 0, 1, canvas.height),
        ];
        const sides = ["top", "bottom", "left", "right"].filter((side, index) => edges[index].data.some((value, at) => at % 4 === 3 && value > 24));
        if (sides.length) cut.push({ sides: sides.join(" "), ...pose });
      }
      return { poses: poses.length, cut };
    }

    return PetKit.board(options, {
      build(theKit) {
        kit = theKit;
        shadowSprite = kit.sprite("turtle-shadow");
        leafShadowSprite = kit.sprite("leaf-shadow");
        leafSprite = kit.sprite("leaf");
        sunSprite = kit.sprite("sun");
        cloudSprite = kit.sprite("cloud");
        turtleSprite = kit.sprite("turtle");
        frogSprite = kit.sprite("frog");
        flySprite = kit.sprite("fly");
        flySprite.show(false);
        care = PetCare.restore("turtle", kit.load(), kit.now());
        kit.showBest(care.best);
        leafSprite.show(false);
        leafShadowSprite.show(false);
      },
      layout,
      paint: (ctx, W, H) => paintGarden(ctx, W, H, geo),
      festive: () => ({ trees: [geo.tree] }),
      update,
      render,
      hit,
      tap,
      stroke,
      lead,
      leadEnd,
      action,
      wake() {
        // It was resting in its shell, and peeks out to say hello.
        if (!geo) return;
        turtle.out = 0;
        turtle.peek = 0;
        turtle.quietSince = kit.clock;
        turtle.hiddenAt = kit.clock;
        turtle.hideUntil = kit.clock + 0.5;
        setState("hide");
        frog.nextHop = Math.max(frog.nextHop, kit.clock + 8 + random() * 6);
        tend(true);
        // The sky as it is, not drifting into place.
        sky.cover = turtle.chilly ? 1 : 0;
        showNeeds();
      },
      sleep() {
        turtle.lead = null;
        turtle.stride = 0;
        turtle.lunge = 0;
        turtle.munch = 0;
        turtle.neck = 0;
        turtle.peeked = false;
        if (leaf.shown && leaf.drop > 0) leaf.drop = 0;
        // Out of the pond, onto the grass.
        if (geo) Object.assign(turtle, clampGround(turtle.x, turtle.y));
        turtle.dive = 0;
        turtle.drawnBelow = 0;
        turtle.wet = 0;
        turtle.state = "idle";
        if (game) endGame(false);
        resultsUntil = 0;
        kit.gameDone();
        if (care) kit.save(care);
        // A frog in the air lands; a croak ends.
        if (geo) {
          if (frog.state === "hop") frog.pad = frog.to;
          Object.assign(frog, seat(frog.pad), { state: "sit", pose: "sit", crouch: 0, sac: 0 });
        }
      },
      check(name, ...args) {
        // As if left alone long enough to wander: off for a walk or (given
        // "swim") a swim.
        if (name === "bored") {
          turtle.quietSince = turtle.since = kit.clock - WANDER_AFTER - 1;
          turtle.wanderTo = args[0] === "swim" ? "swim" : "walk";
        }
        // As if the frog were left alone long enough to hop.
        if (name === "frog bored") frog.nextHop = frog.quietSince = kit.clock - FROG_IDLE[1];
        if (name === "frog poses") return frogPosesCutOff();
        // The turtle or the frog in a pose, zoom times bigger: a canvas.
        if (name === "portrait") {
          const [what, pose = {}, zoom = 3] = args;
          if (what === "frog") {
            const F = geo.frog;
            const f = { pose: "sit", crouch: 0, sac: 0, eyes: "open", ...pose };
            return PetKit.portrait({ left: -F * 0.98, top: -F * 0.75, right: F * 0.66, bottom: F * 0.06 }, zoom, (ctx) => {
              ctx.scale(F, F);
              drawFrog(ctx, f, clamp(F * 0.045, 1.2, 2.2) / F);
            });
          }
          const S = geo.unit;
          const t = { out: 1, phase: 0, stride: 0, neck: 0, lunge: 0, nod: 0, tilt: 0, eyes: "open", munch: 0, peek: 0, moss: 0, ...pose };
          return PetKit.portrait({ left: -S * 0.66, top: -S * 0.78, right: S * 0.95, bottom: S * 0.06 }, zoom, (ctx) => {
            ctx.scale(S, S);
            drawTurtle(ctx, t, clamp(S * 0.012, 1.6, 3) / S);
          });
        }
        // Sets its care as checks need it ({ needs, goodMs, bornAt, best }).
        if (name === "care") {
          const [values] = args;
          Object.assign(care.needs, values.needs || {});
          ["goodMs", "bornAt", "best"].forEach((key) => { if (key in values) care[key] = values[key]; });
          care.updatedAt = kit.now();
          tend(true);
          kit.showBest(care.best);
          sky.cover = turtle.chilly ? 1 : 0;
          return { ...care };
        }
        return null;
      },
      debug: () => (geo ? {
        state: turtle.state,
        turtle: { x: turtle.x, y: turtle.y, face: turtle.face, out: turtle.out, neck: turtle.neck, eyes: turtle.eyes },
        head: headPoint(),
        leaf: { ...leaf },
        frog: { state: frog.state, pad: frog.pad, to: frog.to, x: frog.x, y: frog.y, face: frog.face, pose: frog.pose, sac: frog.sac, eyes: frog.eyes },
        seats: [0, 1, 2].map(seat),
        care: care && { needs: { ...care.needs }, best: care.best, goodMs: care.goodMs, bornAt: care.bornAt },
        look: look && { need: look.need, stage: look.stage, size: look.size, shows: { ...look.shows } },
        sky: { cover: sky.cover, sunOut },
        game: game && { score: game.score, fly: fly.shown ? { x: fly.x, y: fly.y, hurry: fly.hurry, leaving: Boolean(fly.leaving) } : null },
        swim: { wading: wading(), dive: turtle.dive, below: sunk(), drawn: turtle.drawnBelow, spot: swimSpot(), clock: kit.clock },
        rects: { turtle: turtleRect(), leaf: leaf.shown ? leafRect() : null, frog: frogRect(), fly: game && fly.shown ? flyRect() : null },
        geo: { ...geo, pond: { ...geo.pond } },
      } : {}),
    });
  }

  return { create, HIDE_FOR, HIDE_AT_MOST, PEEK_FOR, BITES, BITE_EVERY, CROAK_FOR, HOP_FOR, FROG_IDLE, UNDER_FOR };
})();
if (typeof module !== "undefined") module.exports = Turtle;
