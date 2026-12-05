"use strict";

// The Turtle tab: a turtle in a garden by a pond, drawn by pet-kit.js's
// rules.
// - Tap the turtle: it pulls into its shell, then peeks out again.
// - Stroke its shell: it stretches its neck up, eyes shut, happy.
// - Tap the grass or rest a finger on it: it walks there, slowly.
// - Feed: a lettuce leaf drops down and the turtle munches it, bite by bite.
const Turtle = (() => {
  const { INK, TAU, MOTION_GAP, clamp, lerp, smooth, approach, toward, q, seeded, ellipse, ink, insideEllipse } = PetKit;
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

  function hexagon(ctx, x, y, r, squash = 0.75) {
    ctx.beginPath();
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * TAU + Math.PI / 6;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r * squash;
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  function drawLeg(ctx, x, top, bottom, color, line) {
    const width = 0.075;
    ctx.beginPath();
    ctx.moveTo(x - width, top);
    ctx.lineTo(x - width * 0.9, bottom - 0.02);
    ctx.quadraticCurveTo(x - width, bottom, x - width * 0.6, bottom);
    ctx.lineTo(x + width * 1.25, bottom);
    ctx.quadraticCurveTo(x + width * 1.35, bottom - 0.02, x + width, bottom - 0.035);
    ctx.lineTo(x + width, top);
    ctx.closePath();
    ink(ctx, color, line);
    if (bottom - top > 0.06) {
      ctx.fillStyle = "#FFF6DA";
      for (const dx of [0.02, 0.06, 0.1]) {
        ellipse(ctx, x - width * 0.4 + dx, bottom - 0.008, 0.013, 0.01);
        ctx.fill();
      }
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
      drawLeg(ctx, 0.31 + swing(Math.PI), legTop, foot(Math.PI), SKIN_FAR, line);
      drawLeg(ctx, -0.24 + swing(0), legTop, foot(0), SKIN_FAR, line);
      ctx.beginPath();
      ctx.moveTo(-0.44, -0.18 + sy);
      ctx.lineTo(-0.44 - 0.13 * out, -0.1 + sy + Math.sin(t.phase * 2) * 0.01);
      ctx.lineTo(-0.4, -0.12 + sy);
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
      ctx.beginPath();
      ctx.moveTo(0.38, -0.22 + sy);
      ctx.quadraticCurveTo(lerp(0.4, 0.62, neckOut), lerp(-0.22, -0.2, neckOut) + sy, head.x, head.y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.15 + line * 2;
      ctx.stroke();
      ctx.strokeStyle = SKIN;
      ctx.lineWidth = 0.15;
      ctx.stroke();
      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(t.tilt);
      ellipse(ctx, 0, 0, 0.135, 0.11);
      ink(ctx, SKIN, line);
      ctx.fillStyle = SPOTS;
      for (const [x, y, r] of [[-0.05, -0.06, 0.018], [-0.08, 0.0, 0.014], [-0.02, -0.08, 0.012]]) {
        ellipse(ctx, x, y, r, r);
        ctx.fill();
      }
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
      ellipse(ctx, 0.02, 0.035, 0.022, 0.014);
      ctx.fillStyle = "rgba(242, 137, 154, 0.4)";
      ctx.fill();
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
    // A shine.
    ctx.beginPath();
    ctx.ellipse(-0.18, -0.55 + sy, 0.12, 0.035, -0.35, 0, TAU);
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fill();
    ctx.restore();
    // Rim band.
    ctx.beginPath();
    ctx.moveTo(-0.54, -0.14 + sy);
    ctx.quadraticCurveTo(0, -0.09 + sy, 0.54, -0.14 + sy);
    ctx.lineTo(0.52, -0.21 + sy);
    ctx.quadraticCurveTo(0, -0.17 + sy, -0.52, -0.21 + sy);
    ctx.closePath();
    ink(ctx, RIM, line);
    ctx.lineWidth = line * 0.8;
    ctx.beginPath();
    for (let k = -4; k <= 4; k += 1) {
      const x = k * 0.115;
      ctx.moveTo(x, -0.2 + sy + Math.abs(k) * 0.004);
      ctx.lineTo(x, -0.12 + sy + Math.abs(k) * 0.006);
    }
    ctx.stroke();

    // Near legs.
    if (out > 0.02) {
      drawLeg(ctx, 0.25 + swing(0), legTop, foot(0), SKIN, line);
      drawLeg(ctx, -0.32 + swing(Math.PI), legTop, foot(Math.PI), SKIN, line);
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
    ctx.fillStyle = "#B9E0A0";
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
    }
    const grass = ctx.createLinearGradient(0, hz, 0, H);
    grass.addColorStop(0, "#B5E094");
    grass.addColorStop(1, "#97CF77");
    ctx.fillStyle = grass;
    ctx.fillRect(0, hz, W, H - hz);
    ctx.beginPath();
    ctx.moveTo(0, hz);
    ctx.lineTo(W, hz);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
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
    for (const [dx, dy, r] of [[0.3, 0.1, 0.16], [-0.15, 0.25, 0.12], [-0.5, -0.05, 0.1]]) {
      const x = pond.x + dx * pond.rx;
      const y = pond.y + dy * pond.ry;
      const radius = r * pond.rx;
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * 0.45, 0, 0.35, TAU - 0.35);
      ctx.lineTo(x, y);
      ctx.closePath();
      ink(ctx, "#6FB25A", line * 0.8);
    }
    {
      const x = pond.x + 0.3 * pond.rx;
      const y = pond.y + 0.1 * pond.ry - pond.ry * 0.12;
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
    // Clover, daisies and tufts on the grass.
    ctx.strokeStyle = "rgba(59, 110, 60, 0.45)";
    ctx.lineWidth = line * 0.8;
    for (let k = 0; k < 24; k += 1) {
      const x = rng() * W;
      const y = hz + 12 + rng() * (H - hz - 16);
      if (insideEllipse(x, y, pond.x, pond.y, pond.rx * 1.2, pond.ry * 1.4)) continue;
      const size = 4 + rng() * 5;
      ctx.beginPath();
      ctx.moveTo(x - size, y - size);
      ctx.lineTo(x, y);
      ctx.lineTo(x + size * 0.2, y - size * 1.4);
      ctx.moveTo(x, y);
      ctx.lineTo(x + size, y - size * 0.9);
      ctx.stroke();
    }
    for (let k = 0; k < 7; k += 1) {
      const x = rng() * W;
      const y = hz + 16 + rng() * (H - hz - 24);
      if (insideEllipse(x, y, pond.x, pond.y, pond.rx * 1.25, pond.ry * 1.5)) continue;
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
  // drop, happy, step }.
  function create(options) {
    const sound = options.sound || {};
    const play = (name, ...args) => sound[name]?.(...args);
    let geo = null;
    let kit = null;
    let turtleSprite;
    let shadowSprite;
    let leafSprite;
    let leafShadowSprite;
    const random = Math.random;

    const turtle = {
      x: 0, y: 0, face: 1, out: 1, neck: 0, phase: 0, stride: 0, eyes: "open", tilt: 0, nod: 0,
      lunge: 0, munch: 0, peek: 0, wobble: 0,
      state: "idle", since: 0, target: null, hiddenAt: 0, hideUntil: 0,
      blinkUntil: 0, nextBlink: 2, lastStroke: -10, nextHeart: 0, quietSince: 0,
      biteAt: 0, lead: null, nextStep: 0, placed: false,
    };
    // The leaf: falling (y above ground), lying or gone.
    const leaf = { shown: false, x: 0, y: 0, drop: 0, sway: 0, bites: 0, side: 1 };

    function setState(state, target = null) {
      turtle.state = state;
      turtle.since = kit.clock;
      turtle.target = target;
      kit.note(`turtle ${state}`);
    }

    function clampGround(x, y) {
      return { x: clamp(x, geo.left, geo.right), y: clamp(y, geo.top, geo.bottom) };
    }

    function depth(y) {
      return lerp(0.86, 1, clamp((y - geo.top) / Math.max(1, geo.bottom - geo.top), 0, 1));
    }

    function size() {
      return geo.unit * depth(turtle.y);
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
        play("step");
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
      const S = geo.unit * depth(leaf.y);
      const side = turtle.x <= leaf.x ? -1 : 1;
      let spot = clampGround(leaf.x + side * S * 0.88, leaf.y - S * 0.02);
      if (Math.abs(spot.x - leaf.x) < S * 0.6) spot = clampGround(leaf.x - side * S * 0.88, leaf.y - S * 0.02);
      return spot;
    }

    function update(dt, clock) {
      if (!geo) return;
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
          rest(dt);
          turtle.out = toward(turtle.out, 1, dt * 3);
          turtle.neck = approach(turtle.neck, Math.max(0, Math.sin(clock * 0.7)) * 0.25, 2, dt);
          if (clock - turtle.quietSince > WANDER_AFTER && clock - turtle.since > WANDER_AFTER * 0.6) {
            const angle = random() * TAU;
            const distance = S * (0.5 + random() * 0.7);
            setState("walk", clampGround(turtle.x + Math.cos(angle) * distance, turtle.y + Math.sin(angle) * distance * 0.5));
            turtle.quietSince = clock;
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
            play("munch");
            turtle.biteAt = clock + BITE_EVERY;
            if (leaf.bites >= BITES) {
              leaf.shown = false;
              turtle.munch = 0;
              turtle.lunge = 0;
              play("happy");
              const head = headPoint();
              kit.float("pet-heart", head.x, head.y - size() * 0.2, { drift: 12, rise: 60 });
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
      if (turtle.state !== "eat") {
        turtle.lunge = approach(turtle.lunge, 0, 8, dt);
        turtle.munch = approach(turtle.munch, 0, 10, dt);
      }
      if (turtle.state !== "happy") turtle.nod = approach(turtle.nod, 0, 6, dt);
      turtle.wobble = approach(turtle.wobble, 0, 5, dt);
      if (turtle.state === "happy") turtle.eyes = "happy";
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
      const s = depth(turtle.y);
      const S = geo.unit * s;
      const t = turtle;
      const moving = t.stride > 0.02;
      // A turn or a blink is drawn at once; walking, munching and the head
      // going in and out about twenty times a second.
      const quick = `${t.face},${t.eyes}`;
      const key = [
        quick, q(s, 40), q(t.out, 24), q(t.neck, 20), moving ? q(t.phase % TAU, 4) : 0, q(t.stride, 8),
        q(t.tilt, 30), q(t.nod, 200), q(t.lunge, 16), q(t.munch, 10), q(t.peek, 8),
      ].join();
      turtleSprite.draw(key, (ctx) => {
        ctx.scale(S * t.face, S);
        drawTurtle(ctx, t, clamp(S * 0.012, 1.6, 3) / S);
      }, MOTION_GAP, quick);
      const wobble = Math.sin(kit.clock * 40) * t.wobble * S * 0.025;
      const z = Math.round(t.y);
      turtleSprite.place(t.x + wobble, t.y, z + 2);
      shadowSprite.draw(String(q(s, 40)), (ctx) => {
        ellipse(ctx, 0, 0, S * 0.6, S * 0.08);
        ctx.fillStyle = SHADOW;
        ctx.fill();
      });
      shadowSprite.place(t.x, t.y - S * 0.02, z);
      leafSprite.show(leaf.shown);
      leafShadowSprite.show(leaf.shown);
      if (leaf.shown) {
        const ls = geo.unit * depth(leaf.y) * 0.55;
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

    function turtleRect() {
      const S = size();
      return { x: turtle.x + turtle.face * S * 0.12, y: turtle.y - S * 0.34, rx: Math.max(S * 0.72, 46), ry: Math.max(S * 0.42, 40) };
    }

    function leafRect() {
      const ls = geo.unit * depth(leaf.y) * 0.55;
      return { x: leaf.x, y: leaf.y - leaf.drop - ls * 0.3, rx: Math.max(ls * 0.6, 36), ry: Math.max(ls * 0.4, 30) };
    }

    function hit(x, y) {
      if (!geo) return null;
      const r = turtleRect();
      if (insideEllipse(x, y, r.x, r.y, r.rx, r.ry)) return { id: "turtle", stroke: true };
      if (leaf.shown) {
        const l = leafRect();
        if (insideEllipse(x, y, l.x, l.y, l.rx, l.ry)) return { id: "leaf" };
      }
      return null;
    }

    function tap(x, y, where) {
      turtle.quietSince = kit.clock;
      if (where?.id === "turtle") {
        if (turtle.state === "peek" || turtle.state === "hide" || turtle.out > 0.4) hide();
        return;
      }
      if (turtle.state === "hide" || turtle.state === "peek") return;
      if (where?.id === "leaf" || (leaf.shown && turtle.state === "eat")) {
        if (leaf.shown && leaf.drop === 0 && turtle.state !== "eat") setState("toLeaf", eatingSpot());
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
      if (name !== "feed" || !geo) return;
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
        top: Math.min(pond.y + pond.ry + unit * 0.5, H - unit * 0.3),
        bottom: H - unit * 0.12,
        left: unit * 0.95,
        right: W - unit * 0.95,
      };
      if (geo.right < geo.left) geo.left = geo.right = W / 2;
      if (geo.top > geo.bottom) geo.top = geo.bottom;
      if (!turtle.placed) {
        turtle.placed = true;
        turtle.x = W * 0.5;
        turtle.y = lerp(geo.top, geo.bottom, 0.6);
      } else {
        const at = clampGround(turtle.x, turtle.y);
        turtle.x = at.x;
        turtle.y = at.y;
        if (leaf.shown) {
          leaf.x = clamp(leaf.x, unit * 0.4, W - unit * 0.4);
          leaf.y = clamp(leaf.y, geo.top, geo.bottom);
        }
      }
      turtleSprite.size(unit * 2.1, unit * 0.92, unit * 1.05, unit * 0.8);
      shadowSprite.size(unit * 1.3, unit * 0.22);
      leafSprite.size(unit * 0.62, unit * 0.42, unit * 0.31, unit * 0.36);
      leafShadowSprite.size(unit * 0.6, unit * 0.14);
    }

    return PetKit.board(options, {
      build(theKit) {
        kit = theKit;
        shadowSprite = kit.sprite("turtle-shadow");
        leafShadowSprite = kit.sprite("leaf-shadow");
        leafSprite = kit.sprite("leaf");
        turtleSprite = kit.sprite("turtle");
        leafSprite.show(false);
        leafShadowSprite.show(false);
      },
      layout,
      paint: (ctx, W, H) => paintGarden(ctx, W, H, geo),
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
      },
      sleep() {
        turtle.lead = null;
        turtle.stride = 0;
        turtle.lunge = 0;
        turtle.munch = 0;
        turtle.neck = 0;
        turtle.peeked = false;
        if (leaf.shown && leaf.drop > 0) leaf.drop = 0;
        turtle.state = "idle";
      },
      check(name) {
        // As if left alone long enough to wander.
        if (name === "bored") turtle.quietSince = turtle.since = kit.clock - WANDER_AFTER - 1;
      },
      debug: () => (geo ? {
        state: turtle.state,
        turtle: { x: turtle.x, y: turtle.y, face: turtle.face, out: turtle.out, neck: turtle.neck, eyes: turtle.eyes },
        head: headPoint(),
        leaf: { ...leaf },
        rects: { turtle: turtleRect(), leaf: leaf.shown ? leafRect() : null },
        geo: { ...geo, pond: { ...geo.pond } },
      } : {}),
    });
  }

  return { create, HIDE_FOR, HIDE_AT_MOST, PEEK_FOR, BITES, BITE_EVERY };
})();
if (typeof module !== "undefined") module.exports = Turtle;
