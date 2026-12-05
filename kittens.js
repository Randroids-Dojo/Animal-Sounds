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
const Kittens = (() => {
  const { INK, TAU, MOTION_GAP, clamp, lerp, approach, q, seeded, ellipse, ink, insideEllipse } = PetKit;
  const SHADOW = "rgba(59, 53, 96, 0.16)";
  const NOSE = "#F2899A";
  const MOUTH = "#7A3B4E";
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

  // The mother lying on her side, head to the left and her belly toward
  // the front. One unit is her length. Origin: the middle of her body.
  function drawMother(ctx, m, line) {
    const c = MOTHER;
    const breath = 1 + m.breath * 0.025;
    // Tail, curled up behind her.
    ctx.beginPath();
    ctx.moveTo(0.36, -0.04);
    ctx.bezierCurveTo(0.56, -0.02, 0.62, -0.14, 0.56, -0.24 + m.tail * 0.03);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.075 + line * 2;
    ctx.stroke();
    ctx.strokeStyle = c.fur;
    ctx.lineWidth = 0.075;
    ctx.stroke();
    ctx.save();
    ctx.translate(0.56, -0.24 + m.tail * 0.03);
    ctx.rotate(m.tail * 0.4);
    ellipse(ctx, 0, 0, 0.04, 0.05);
    ink(ctx, c.stripe, line);
    ctx.restore();

    // Body and chest as one shape.
    const shapes = (fill) => {
      ellipse(ctx, 0.02, 0, 0.42, 0.17 * breath);
      if (fill) ctx.fill(); else ctx.stroke();
      ellipse(ctx, -0.25, -0.01, 0.16, 0.16 * breath);
      if (fill) ctx.fill(); else ctx.stroke();
      ellipse(ctx, 0.28, 0.03, 0.17, 0.13 * breath);
      if (fill) ctx.fill(); else ctx.stroke();
    };
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    shapes(false);
    ctx.fillStyle = c.fur;
    shapes(true);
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
    }
    ctx.save();
    ellipse(ctx, 0.02, 0, 0.42, 0.17 * breath);
    ctx.clip();
    // Pale belly where the kittens drink, stripes over her back.
    ellipse(ctx, 0.02, 0.12 * breath, 0.36, 0.09);
    ctx.fillStyle = c.light;
    ctx.fill();
    ctx.strokeStyle = c.stripe;
    ctx.lineWidth = 0.035;
    for (const x of [-0.12, 0.0, 0.12, 0.24]) {
      ctx.beginPath();
      ctx.moveTo(x - 0.03, -0.18);
      ctx.quadraticCurveTo(x + 0.03, -0.1, x - 0.01, -0.03);
      ctx.stroke();
    }
    ctx.restore();
    // Hind leg, stretched toward the front.
    ellipse(ctx, 0.29, 0.04, 0.15, 0.11 * breath, -0.2);
    ink(ctx, c.fur, line);
    capsule(ctx, [0.34, 0.1, 0.46, 0.2], 0.07, c.fur, line);
    ellipse(ctx, 0.48, 0.215, 0.05, 0.03);
    ink(ctx, c.light, line);
    // Front legs.
    capsule(ctx, [-0.3, 0.06, -0.44, 0.16], 0.07, c.fur, line);
    ellipse(ctx, -0.46, 0.17, 0.05, 0.03);
    ink(ctx, c.light, line);
    capsule(ctx, [-0.22, 0.08, -0.33, 0.2], 0.07, c.fur, line);
    ellipse(ctx, -0.35, 0.21, 0.05, 0.03);
    ink(ctx, c.light, line);

    // Head: chin up when purring, down when dozing.
    ctx.save();
    ctx.translate(-0.4, -0.1 + m.headDrop * 0.07);
    ctx.rotate(m.headTurn);
    ear(ctx, -0.085, -0.1, 0.085, -0.35 + m.earFlick, c.fur, line);
    ear(ctx, 0.075, -0.11, 0.085, 0.3, c.fur, line);
    ellipse(ctx, 0, 0, 0.155, 0.135);
    ink(ctx, c.fur, line);
    ctx.strokeStyle = c.stripe;
    ctx.lineWidth = 0.022;
    ctx.beginPath();
    for (const x of [-0.035, 0, 0.035]) {
      ctx.moveTo(x, -0.13);
      ctx.lineTo(x * 1.2, -0.08);
    }
    ctx.stroke();
    ellipse(ctx, 0, 0.055, 0.085, 0.06);
    ctx.fillStyle = c.light;
    ctx.fill();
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
    // Tail, curled up along its back and wiggling.
    ctx.beginPath();
    ctx.moveTo(-0.76, -0.04);
    ctx.quadraticCurveTo(-0.94, -0.24 + k.tail * 0.05, -0.7 + k.tail * 0.06, -0.38);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.08 + line * 2;
    ctx.stroke();
    ctx.strokeStyle = c.fur;
    ctx.lineWidth = 0.08;
    ctx.stroke();
    // Far legs.
    capsule(ctx, [-0.64, 0.16, -0.7, 0.3], 0.085, c.stripe || c.fur, line);
    // Body.
    ellipse(ctx, -0.48, 0.07, 0.32, 0.18);
    ink(ctx, c.fur, line);
    ctx.save();
    ellipse(ctx, -0.48, 0.07, 0.32, 0.18);
    ctx.clip();
    ellipse(ctx, -0.45, 0.2, 0.26, 0.08);
    ctx.fillStyle = c.light;
    ctx.fill();
    if (c.stripe) {
      ctx.strokeStyle = c.stripe;
      ctx.lineWidth = 0.04;
      for (const x of [-0.66, -0.52, -0.38]) {
        ctx.beginPath();
        ctx.moveTo(x, -0.13);
        ctx.quadraticCurveTo(x + 0.05, -0.05, x, 0.02);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Hind leg and kneading front paws.
    capsule(ctx, [-0.62, 0.16, -0.62, 0.32], 0.09, c.fur, line);
    ellipse(ctx, -0.6, 0.33, 0.055, 0.035);
    ink(ctx, c.light, line);
    const knead = k.knead;
    for (const [side, push] of [[0, knead], [1, 1 - knead]]) {
      const reach = -0.16 + push * 0.06;
      capsule(ctx, [-0.32 + side * 0.04, 0.17, reach + side * 0.03, 0.2 - side * 0.04], 0.08, side ? (c.stripe || c.fur) : c.fur, line);
      ellipse(ctx, reach + side * 0.03 + 0.02, 0.2 - side * 0.04, 0.045, 0.038);
      ink(ctx, c.light, line);
    }
    // Head, pressed in.
    ear(ctx, -0.22, -0.11, 0.08, -0.5, c.fur, line);
    ellipse(ctx, -0.15, 0.0, 0.155, 0.135);
    ink(ctx, c.fur, line);
    ear(ctx, -0.12, -0.12, 0.08, -0.1, c.fur, line);
    ellipse(ctx, -0.04, 0.04, 0.07, 0.05);
    ctx.fillStyle = c.light;
    ctx.fill();
    eye(ctx, -0.1, -0.02, 0.03, "asleep", c.eye, line);
    ellipse(ctx, -0.005, 0.0, 0.022, 0.016);
    ctx.fillStyle = NOSE;
    ctx.fill();
    ellipse(ctx, -0.12, 0.05, 0.03, 0.018);
    ctx.fillStyle = "rgba(242, 137, 154, 0.4)";
    ctx.fill();
    ctx.restore();
  }

  // Sitting back and looking out: mewing, or yawning when it wakes.
  // Origin: where it sits.
  function drawSitting(ctx, k, c, line) {
    const yawn = k.pose === "yawn";
    // Tail round to the side.
    ctx.beginPath();
    ctx.moveTo(0.14, 0.02);
    ctx.quadraticCurveTo(0.42, 0.0, 0.36, -0.22 + k.tail * 0.05);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.08 + line * 2;
    ctx.stroke();
    ctx.strokeStyle = c.fur;
    ctx.lineWidth = 0.08;
    ctx.stroke();
    // Body.
    ctx.beginPath();
    ctx.moveTo(-0.2, 0.04);
    ctx.bezierCurveTo(-0.24, -0.16, -0.14, -0.3, 0, -0.3);
    ctx.bezierCurveTo(0.14, -0.3, 0.24, -0.16, 0.2, 0.04);
    ctx.closePath();
    ink(ctx, c.fur, line);
    ellipse(ctx, 0, -0.1, 0.09, 0.12);
    ctx.fillStyle = c.light;
    ctx.fill();
    for (const x of [-0.08, 0.08]) {
      ellipse(ctx, x, 0.03, 0.06, 0.04);
      ink(ctx, c.light, line);
    }
    // Head, facing out.
    const hy = -0.42 - (yawn ? 0.03 : 0);
    ear(ctx, -0.12, hy - 0.08, 0.09, -0.3, c.fur, line);
    ear(ctx, 0.12, hy - 0.08, 0.09, 0.3, c.fur, line);
    ellipse(ctx, 0, hy, 0.19, 0.16);
    ink(ctx, c.fur, line);
    if (c.stripe) {
      ctx.strokeStyle = c.stripe;
      ctx.lineWidth = 0.025;
      ctx.beginPath();
      for (const x of [-0.04, 0, 0.04]) {
        ctx.moveTo(x, hy - 0.155);
        ctx.lineTo(x * 1.2, hy - 0.1);
      }
      ctx.stroke();
    }
    ellipse(ctx, 0, hy + 0.06, 0.09, 0.065);
    ctx.fillStyle = c.light;
    ctx.fill();
    const look = yawn ? "asleep" : "open";
    eye(ctx, -0.075, hy - 0.025, 0.042, look, c.eye, line);
    eye(ctx, 0.075, hy - 0.025, 0.042, look, c.eye, line);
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
    // A paw up, batting at the yarn.
    if (k.bat > 0.05) {
      const side = k.batSide || 1;
      capsule(ctx, [side * 0.08, -0.12, side * (0.12 + 0.1 * k.bat), -0.12 - 0.2 * k.bat], 0.075, c.fur, line);
      ellipse(ctx, side * (0.12 + 0.1 * k.bat), -0.12 - 0.2 * k.bat, 0.05, 0.045);
      ink(ctx, c.light, line);
    }
  }

  // A ball of yarn of radius r, rolled round by spin.
  function drawYarn(ctx, r, spin, line) {
    ellipse(ctx, 0, r * 0.85, r * 1.1, r * 0.25);
    ctx.fillStyle = SHADOW;
    ctx.fill();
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
    ctx.beginPath();
    ctx.moveTo(r * 0.7, r * 0.6);
    ctx.bezierCurveTo(r * 1.6, r * 1.4, r * 2.2, r * 0.4, r * 2.8, r * 1.1);
    ctx.strokeStyle = "#E8879B";
    ctx.lineWidth = line;
    ctx.stroke();
  }

  // The mother's bowl of cat food (food 0 to 1), w wide, its foot at y = 0.
  function drawBowl(ctx, w, food, line) {
    const h = w * 0.32;
    for (let k = 0; k < Math.ceil(food * 5); k += 1) {
      ellipse(ctx, (-0.24 + k * 0.12) * w, -h * 0.95 - (k % 2) * h * 0.12, w * 0.08, w * 0.06);
      ink(ctx, k % 2 ? "#C9705A" : "#E0896B", line);
    }
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.75);
    ctx.lineTo(w * 0.5, -h * 0.75);
    ctx.lineTo(w * 0.42, -h * 0.08);
    ctx.quadraticCurveTo(w * 0.4, 0, w * 0.32, 0);
    ctx.lineTo(-w * 0.32, 0);
    ctx.quadraticCurveTo(-w * 0.4, 0, -w * 0.42, -h * 0.08);
    ctx.closePath();
    ink(ctx, "#F48FB6", line);
    ellipse(ctx, 0, -h * 0.75, w * 0.5, w * 0.1);
    ink(ctx, "#F7B5CF", line);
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
    ellipse(ctx, 0, 0, 0.27 * breath, 0.17 * breath);
    ink(ctx, c.fur, line);
    if (c.stripe) {
      ctx.save();
      ellipse(ctx, 0, 0, 0.27 * breath, 0.17 * breath);
      ctx.clip();
      ctx.strokeStyle = c.stripe;
      ctx.lineWidth = 0.035;
      for (const x of [-0.02, 0.1, 0.2]) {
        ctx.beginPath();
        ctx.moveTo(x, -0.18);
        ctx.quadraticCurveTo(x + 0.04, -0.1, x, -0.04);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Tail wrapped round the front.
    ctx.beginPath();
    ctx.moveTo(0.24, 0.06);
    ctx.quadraticCurveTo(0.12, 0.2, -0.12, 0.17);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.075 + line * 2;
    ctx.stroke();
    ctx.strokeStyle = c.fur;
    ctx.lineWidth = 0.075;
    ctx.stroke();
    // Head resting on its paws.
    ellipse(ctx, -0.17, 0.1, 0.05, 0.035);
    ink(ctx, c.light, line);
    ear(ctx, -0.26, -0.05, 0.075, -0.6, c.fur, line);
    ear(ctx, -0.12, -0.1, 0.075, 0.1, c.fur, line);
    ellipse(ctx, -0.17, 0.0, 0.14, 0.12);
    ink(ctx, c.fur, line);
    ellipse(ctx, -0.17, 0.05, 0.07, 0.045);
    ctx.fillStyle = c.light;
    ctx.fill();
    eye(ctx, -0.22, -0.01, 0.027, "asleep", c.eye, line);
    eye(ctx, -0.12, -0.01, 0.027, "asleep", c.eye, line);
    ellipse(ctx, -0.17, 0.035, 0.016, 0.011);
    ctx.fillStyle = NOSE;
    ctx.fill();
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
    ctx.strokeStyle = "#FFF6DA";
    ctx.lineWidth = Math.max(5, win.w * 0.05);
    ctx.beginPath();
    ctx.moveTo(win.x, win.y - win.h / 2);
    ctx.lineTo(win.x, win.y + win.h / 2);
    ctx.moveTo(win.x - win.w / 2, win.y);
    ctx.lineTo(win.x + win.w / 2, win.y);
    ctx.stroke();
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
    // The mother's bowl, and the ball of yarn (resting in its corner, or out
    // in front of the bed to play).
    const bowl = { shown: false, food: 0, x: 0, y: 0 };
    const yarn = { x: 0, y: 0, spin: 0, mode: "rest", since: 0, goal: 0, placed: false };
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
    }));

    function anchor(index) {
      const { bed, unit: M } = geo;
      return { x: bed.x + [-0.17, 0.02, 0.2][index] * M, y: bed.y + 0.05 * M };
    }

    function sitSpot(index) {
      const a = anchor(index);
      return { x: a.x, y: a.y + geo.kitten * 0.62 };
    }

    function sleepSpot(index) {
      const { bed, unit: M } = geo;
      return { x: bed.x + [-0.25, 0.0, 0.26][index] * M, y: bed.y + 0.17 * M };
    }

    // In front of the bed, at the rim, to play with the yarn.
    function playSpot(index) {
      const { bed, unit: M } = geo;
      return { x: bed.x + [-0.34, 0, 0.34][index] * Math.min(M, geo.width * 0.9), y: geo.playY - geo.kitten * 0.2 };
    }

    function spotFor(kitten) {
      if (kitten.state === "play") return playSpot(kitten.index);
      if (kitten.state === "peek") return geo.baskets[kitten.index];
      if (kitten.state === "nurse") return anchor(kitten.index);
      if (kitten.state === "sleep") return sleepSpot(kitten.index);
      if (kitten.state === "yawn" || kitten.state === "wake") return { ...sleepSpot(kitten.index), y: sleepSpot(kitten.index).y + geo.kitten * 0.12 };
      return sitSpot(kitten.index);
    }

    function setKitten(kitten, state) {
      kitten.state = state;
      kitten.since = kit.clock;
      kit.note(`kitten ${kitten.index} ${state}`);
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
      const busy = game || mother.eatUntil > kit.clock || yarn.mode === "in" || yarn.mode === "play";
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

    // The yarn rolls out, and the kittens come to bat it about.
    function startPlay() {
      tend();
      if (game || yarn.mode !== "rest" || !look.shows.play) return;
      Object.assign(yarn, { mode: "in", since: kit.clock, goal: geo.width / 2 });
      play("roll");
      kittens.forEach((kitten) => {
        if (kitten.state === "sleep" || kitten.state === "yawn") play("yawn", kitten.index, kitten.colors.pitch);
        setKitten(kitten, "play");
        kitten.nextBat = kit.clock + 0.4 + random();
      });
      wakeMother();
      showNeeds();
    }

    function endPlay() {
      yarn.mode = "out";
      yarn.since = kit.clock;
      play("roll");
      kittens.forEach((kitten) => {
        if (kitten.state === "play") {
          kitten.bat = 0;
          kitten.hop = 0;
          setKitten(kitten, "nurse");
        }
      });
      tend(true);
    }

    // ---------- Peekaboo ----------

    function startGame() {
      if (game || !geo) return;
      if (yarn.mode !== "rest") endPlay();
      resultsUntil = 0;
      kit.gameDone();
      game = { score: 0, up: null, last: -1, nextAt: kit.clock + 0.7, first: true, hint: -1 };
      // Into the baskets they go.
      kittens.forEach((kitten) => {
        setKitten(kitten, "peek");
        kitten.pop = 0;
        kitten.placed = false;
      });
      wakeMother();
      kit.gameOn(0);
      kit.say(PetTalk.game("kittens").start);
      kit.note("game start");
      showNeeds();
    }

    function popUp() {
      const choices = [0, 1, 2].filter((index) => index !== game.last);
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
      // Back to their mother.
      kittens.forEach((kitten) => {
        kitten.pop = 0;
        setKitten(kitten, "nurse");
      });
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

    function updateYarn(dt, clock) {
      const rest = geo.yarn;
      if (!yarn.placed) {
        yarn.placed = true;
        yarn.x = rest.x;
        yarn.y = rest.y;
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
          case "peek":
            break;
          default:
            setKitten(kitten, "nurse");
        }
        if (kitten.state === "nurse") {
          kitten.knead = (Math.sin(kitten.kneadPhase) + 1) / 2;
          kitten.suck = (Math.sin(kitten.kneadPhase * 2.2) + 1) / 2;
        }
        kitten.tailPhase += dt * (kitten.state === "nurse" ? 3 : 1.5);
        kitten.tail = Math.sin(kitten.tailPhase);
        kitten.breathPhase += dt * 2.4;
        kitten.breath = Math.sin(kitten.breathPhase);
        kitten.lean = [0.42, 0.05, -0.38][kitten.index];
        const spot = spotFor(kitten);
        if (!kitten.placed) {
          kitten.placed = true;
          kitten.x = spot.x;
          kitten.y = spot.y;
        }
        kitten.x = approach(kitten.x, spot.x, 9, dt);
        kitten.y = approach(kitten.y, spot.y, 9, dt);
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
      const z0 = 10;
      motherSprite.place(bed.x + 0.06 * M + m.jitter, bed.y - 0.1 * M, z0);
      rimSprite.draw(`${q(M)}`, (ctx) => drawRim(ctx, bed, clamp(M * 0.008, 1.5, 2.6)));
      rimSprite.place(bed.x, bed.y, z0 + 20);
      const K = geo.kitten;
      const line = clamp(K * 0.016, 1.4, 2.6);
      // Rolling is a steady motion: drawn about twenty times a second.
      yarnSprite.draw(`${q(geo.yarn.r, 2)}:${q(yarn.spin % TAU, 6)}`, (ctx) => drawYarn(ctx, geo.yarn.r, yarn.spin, line), MOTION_GAP);
      yarnSprite.place(yarn.x, yarn.y, yarn.mode === "rest" ? z0 - 1 : z0 + 40);
      bowlSprite.show(bowl.shown);
      if (bowl.shown) {
        bowlSprite.draw(`${q(geo.bowl.w, 2)}:${Math.ceil(bowl.food * 5)}`, (ctx) => drawBowl(ctx, geo.bowl.w, bowl.food, line));
        bowlSprite.place(bowl.x, bowl.y, z0 + 25);
      }
      geo.baskets.forEach((basket, index) => {
        basketBacks[index].show(Boolean(game));
        basketFronts[index].show(Boolean(game));
        if (!game) return;
        basketBacks[index].draw(String(q(basket.w, 2)), (ctx) => drawBasket(ctx, basket.w, false, line));
        basketBacks[index].place(basket.x, basket.y, z0 + 30 + index * 3);
        basketFronts[index].draw(String(q(basket.w, 2)), (ctx) => drawBasket(ctx, basket.w, true, line));
        basketFronts[index].place(basket.x, basket.y, z0 + 32 + index * 3);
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
        // In a basket, only the one that is up shows.
        one.show(kitten.state !== "peek" || kitten.pop > 0.01);
        let key2;
        let paint;
        // Drinking and sleeping are drawn about eight times a second; a mew
        // or a yawn smoothly.
        let gap = RESTING_GAP;
        if (kitten.state === "nurse") {
          key2 = `n:${q(kitten.knead, 6)}:${q(kitten.suck, 4)}:${q(kitten.tail, 6)}`;
          paint = (ctx) => drawNursing(ctx, kitten, c, line);
        } else if (kitten.state === "sleep") {
          key2 = `s:${q(kitten.breath, 5)}`;
          paint = (ctx) => drawAsleep(ctx, kitten, c, line);
        } else {
          kitten.pose = kitten.state === "yawn" || kitten.state === "wake" ? "yawn" : "mew";
          key2 = `${kitten.pose}:${q(kitten.mouth, 8)}:${q(kitten.tail, 5)}:${q(kitten.bat, 6)}:${kitten.batSide}`;
          gap = 0;
          paint = (ctx) => drawSitting(ctx, kitten, c, line);
        }
        // A new pose is drawn at once.
        one.draw(key2, (ctx) => {
          ctx.scale(K, K);
          paint(ctx);
        }, gap, key2.split(":")[0]);
        // Nursing kittens in front of their mother; sitting ones over the
        // rim's back edge but under its front.
        if (kitten.state === "peek") {
          // Up out of its basket: between the basket's inside and its front.
          const basket = geo.baskets[index];
          const hurry = game?.up?.index === index && game.up.hurry ? Math.sin(kit.clock * 30) * K * 0.02 : 0;
          one.place(basket.x + hurry, basket.y - basket.w * 0.35 + (1 - kitten.pop) * K * 0.75, z0 + 31 + index * 3);
        } else if (kitten.state === "play") one.place(kitten.x, kitten.y - kitten.hop, z0 + 35 + index);
        else one.place(kitten.x, kitten.y, z0 + 2 + index);
      });
    }

    function kittenRect(kitten) {
      const K = geo.kitten;
      if (kitten.state === "peek") {
        const basket = geo.baskets[kitten.index];
        return { x: basket.x, y: basket.y - basket.w * 0.35 - K * 0.35, r: Math.max(K * 0.42, 40) };
      }
      if (kitten.state === "play") return { x: kitten.x, y: kitten.y - K * 0.3, r: Math.max(K * 0.36, 30) };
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
      if (kitten.state === "play") {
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
      // Where the yarn rolls to play: just in front of the bed.
      geo.playY = Math.min(H - geo.yarn.r * 1.4, bed.y + bed.ry * 1.02);
      // The mother's bowl, by her head and on the stage.
      const bowlW = Math.max(56, unit * 0.26);
      geo.bowl = { w: bowlW, x: clamp(bed.x - unit * 0.62, bowlW * 0.6, W - bowlW * 0.6), y: Math.min(H - 6, bed.y + unit * 0.2) };
      // Peekaboo's baskets, in a row in front of the bed.
      const basketW = Math.min(unit * 0.42, W * 0.27);
      geo.baskets = [0.2, 0.5, 0.8].map((share) => ({ x: W * share, y: H - Math.max(8, basketW * 0.08), w: basketW }));
      geo.kittenScale = 0;
      motherSprite.size(unit * 1.26, unit * 0.72, unit * 0.62, unit * 0.4);
      rimSprite.size(bed.rx * 2 + 8, bed.ry + 8, bed.rx + 4, 4);
      sizeKittens(look ? 0.85 + 0.27 * look.grown : 0.85);
      kittens.forEach((kitten) => { kitten.placed = false; });
      yarn.placed = false;
      if (bowl.shown) Object.assign(bowl, { x: geo.bowl.x, y: geo.bowl.y });
      const r = geo.yarn.r;
      yarnSprite.size(r * 5, r * 3, r * 1.5, r * 1.3);
      bowlSprite.size(bowlW * 1.2, bowlW * 0.6, bowlW * 0.6, bowlW * 0.5);
      geo.baskets.forEach((basket, index) => {
        basketBacks[index].size(basket.w * 1.1, basket.w * 0.8, basket.w * 0.55, basket.w * 0.7);
        basketFronts[index].size(basket.w * 1.1, basket.w * 0.8, basket.w * 0.55, basket.w * 0.7);
      });
    }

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
      update,
      render,
      hit,
      tap,
      stroke,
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
        if (yarn.mode === "in" || yarn.mode === "play") endPlay();
        yarn.mode = "rest";
        yarn.placed = false;
        kittens.forEach((kitten) => {
          if (kitten.state === "play" || kitten.state === "peek") setKitten(kitten, "nurse");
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
      },
      check(name, index, value) {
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
        kittens: kittens.map((kitten) => ({ state: kitten.state, full: kitten.full, x: kitten.x, y: kitten.y, hit: kittenRect(kitten), sleepFor: kitten.sleepFor, since: kitten.since, pop: kitten.pop })),
        care: care && { needs: { ...care.needs }, best: care.best, goodMs: care.goodMs, bornAt: care.bornAt },
        look: look && { need: look.need, stage: look.stage, size: look.size, shows: { ...look.shows } },
        bowl: { ...bowl },
        yarn: { x: yarn.x, y: yarn.y, mode: yarn.mode },
        game: game && { score: game.score, up: game.up && { index: game.up.index, tapped: game.up.tapped, missed: Boolean(game.up.missed), hurry: game.up.hurry } },
        rects: motherRects(),
        geo: { ...geo, bed: { ...geo.bed } },
      } : {}),
    });
  }

  return { create, FULL_AFTER, START_FULL, SLEEP_LEAST, SLEEP_MOST, MEW_FOR, YAWN_FOR };
})();
if (typeof module !== "undefined") module.exports = Kittens;
