"use strict";

// The Kittens tab: three kittens drinking milk from their mother in a round
// cat bed, drawn by pet-kit.js's rules.
// - Stroke the mother: she purrs with her eyes shut.
// - Tap the mother: a little "mrrp" and a slow blink.
// - Tap a kitten: it lets go, looks up and mews, then goes back to its milk.
// - Each kitten drinks until it is full, then curls up asleep, and wakes
//   later on its own for more. Tap a sleeping kitten to wake it.
// - With all three asleep, the mother dozes too.
const Kittens = (() => {
  const { INK, TAU, clamp, lerp, approach, q, seeded, ellipse, ink, insideEllipse } = PetKit;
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
    // A ball of yarn.
    const yarn = geo.yarn;
    ellipse(ctx, yarn.x, yarn.y + yarn.r * 0.85, yarn.r * 1.1, yarn.r * 0.25);
    ctx.fillStyle = SHADOW;
    ctx.fill();
    ellipse(ctx, yarn.x, yarn.y, yarn.r, yarn.r);
    ink(ctx, "#F7A8B8", line);
    ctx.save();
    ellipse(ctx, yarn.x, yarn.y, yarn.r, yarn.r);
    ctx.clip();
    ctx.strokeStyle = "rgba(200, 90, 120, 0.55)";
    ctx.lineWidth = line;
    for (let k = -3; k <= 3; k += 1) {
      ctx.beginPath();
      ctx.ellipse(yarn.x + k * yarn.r * 0.28, yarn.y, yarn.r * 0.4, yarn.r * 1.1, 0.5, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(yarn.x + yarn.r * 0.7, yarn.y + yarn.r * 0.6);
    ctx.bezierCurveTo(yarn.x + yarn.r * 1.6, yarn.y + yarn.r * 1.4, yarn.x + yarn.r * 2.2, yarn.y + yarn.r * 0.4, yarn.x + yarn.r * 2.8, yarn.y + yarn.r * 1.1);
    ctx.strokeStyle = "#E8879B";
    ctx.lineWidth = line;
    ctx.stroke();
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
  // pitch), purr(on), kittenPurr(), trill() }.
  function create(options) {
    const sound = options.sound || {};
    const play = (name, ...args) => sound[name]?.(...args);
    const random = Math.random;
    let geo = null;
    let kit = null;
    let motherSprite;
    // The quick parts of her last drawing.
    let motherQuick = "";
    let rimSprite;
    const kittenSprites = [];

    const mother = {
      breathPhase: 0, breath: 0, tail: 0, tailPhase: 0, eyes: "open", mouth: 0, headTurn: 0, headDrop: 0, earFlick: 0,
      blinkUntil: 0, nextBlink: 3, slowBlink: 0, lastStroke: -10, purring: false, trillUntil: 0, nextHeart: 0,
      asleep: false, allAsleepSince: null, nextFlick: 4, jitter: 0,
    };
    const kittens = KITTENS.map((colors, index) => ({
      index, colors, state: "nurse", since: 0, full: START_FULL[index], sleepFor: 0,
      x: 0, y: 0, knead: 0, kneadPhase: random() * TAU, suck: 0, tail: 0, tailPhase: random() * TAU,
      breath: 0, breathPhase: random() * TAU, lean: 0, mouth: 0, nextZ: 0, lastStroke: -10, nextHeart: 0,
      placed: false,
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

    function spotFor(kitten) {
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

    function update(dt, clock) {
      if (!geo) return;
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
      mother.mouth = trilling ? Math.sin(((mother.trillUntil - clock) / 0.5) * Math.PI) : 0;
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
      mother.headDrop = approach(mother.headDrop, mother.asleep ? 1 : 0, 2, dt);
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
      const drew = motherSprite.draw(`${q(m.breath, 8)},${q(m.tail, 10)},${quick}`, (ctx) => {
        ctx.scale(M, M);
        drawMother(ctx, m, clamp(M * 0.008, 1.6, 3) / M);
      }, quick === motherQuick ? RESTING_GAP : 0);
      if (drew) motherQuick = quick;
      const z0 = 10;
      motherSprite.place(bed.x + 0.06 * M + m.jitter, bed.y - 0.1 * M, z0);
      rimSprite.draw(`${q(M)}`, (ctx) => drawRim(ctx, bed, clamp(M * 0.008, 1.5, 2.6)));
      rimSprite.place(bed.x, bed.y, z0 + 20);
      const K = geo.kitten;
      kittens.forEach((kitten, index) => {
        const one = kittenSprites[index];
        const c = kitten.colors;
        const line = clamp(K * 0.016, 1.4, 2.6) / K;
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
          kitten.pose = kitten.state === "mew" ? "mew" : "yawn";
          key2 = `${kitten.pose}:${q(kitten.mouth, 8)}:${q(kitten.tail, 5)}`;
          gap = 0;
          paint = (ctx) => drawSitting(ctx, kitten, c, line);
        }
        // A new pose is drawn at once.
        if (one.key?.split(":")[0] !== key2.split(":")[0]) gap = 0;
        one.draw(key2, (ctx) => {
          ctx.scale(K, K);
          paint(ctx);
        }, gap);
        // Nursing kittens in front of their mother; sitting ones over the
        // rim's back edge but under its front.
        one.place(kitten.x, kitten.y, z0 + 2 + index);
      });
    }

    function kittenRect(kitten) {
      const K = geo.kitten;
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
      if (!where) return;
      if (where.id === "mother") {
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
      setKitten(kitten, "mew");
      play("mew", kitten.index, kitten.colors.pitch);
    }

    function stroke(x, y, where, moved) {
      if (!where || moved < 0.5) return;
      if (where.id === "mother") {
        mother.lastStroke = kit.clock;
        wakeMother();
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
      motherSprite.size(unit * 1.26, unit * 0.72, unit * 0.62, unit * 0.4);
      rimSprite.size(bed.rx * 2 + 8, bed.ry + 8, bed.rx + 4, 4);
      const K = geo.kitten;
      kittenSprites.forEach((one) => one.size(K * 1.5, K * 1.9, K * 0.75, K * 0.78));
      kittens.forEach((kitten) => { kitten.placed = false; });
    }

    return PetKit.board(options, {
      build(theKit) {
        kit = theKit;
        motherSprite = kit.sprite("mother-cat");
        kittens.forEach((kitten) => kittenSprites.push(kit.sprite(`kitten kitten-${kitten.index}`)));
        rimSprite = kit.sprite("bed-rim");
      },
      layout,
      paint: (ctx, W, H) => paintRoom(ctx, W, H, geo),
      update,
      render,
      hit,
      tap,
      stroke,
      sleep() {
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
      },
      debug: () => (geo ? {
        mother: { eyes: mother.eyes, purring: mother.purring, asleep: mother.asleep },
        kittens: kittens.map((kitten) => ({ state: kitten.state, full: kitten.full, x: kitten.x, y: kitten.y, hit: kittenRect(kitten), sleepFor: kitten.sleepFor, since: kitten.since })),
        rects: motherRects(),
        geo: { ...geo, bed: { ...geo.bed } },
      } : {}),
    });
  }

  return { create, FULL_AFTER, START_FULL, SLEEP_LEAST, SLEEP_MOST, MEW_FOR, YAWN_FOR };
})();
if (typeof module !== "undefined") module.exports = Kittens;
