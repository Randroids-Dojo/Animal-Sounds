"use strict";

// What the play pets share (puppy.js, turtle.js, kittens.js): the stage,
// drawing helpers, the frame loop and the touches. Each pet is one drawn
// scene with a few things to do right away. Nothing is saved and nothing
// builds up while the app is closed.
//
// Cheap to draw on the kiosk tablet, like the goldfish: the scene behind is
// painted once per size into one canvas; each animal and thing has its own
// small canvas, redrawn only when how it looks has changed and otherwise
// only moved. Nothing runs unless the tab is showing and awake.
//
// Touches, one finger at a time or several at once:
// - a tap (lifted quickly, without moving) goes to whatever is under it;
// - a finger moving over an animal strokes it;
// - a finger moving a thing that can be carried (the puppy's ball) carries
//   it, and letting go throws it;
// - a finger resting or moving on the ground leads (the turtle walks to it),
//   and one on something that leads at once (the puppy's hose) leads from
//   the moment it lands.
// Broad contacts (a palm, a belly) do nothing, as on the other tabs.
//
// Each pet is cared for like the goldfish (pet-care.js, pet-talk.js): what
// it needs shows in a bubble over its head as the icon of what helps, and
// that button breathes; a tap on it says how it is doing; and a game on the
// stage's corner counts aloud and keeps its best score. The kit keeps those
// pieces of page the same for every pet.
const PetKit = (() => {
  const INK = "#3B3560";
  const TAU = Math.PI * 2;
  // A finger resting this long on the ground leads instead of tapping.
  const HOLD_MS = 280;
  // Strokes, carries and leads count as play this often, so the screen does
  // not dim under a hand that is petting.
  const PLAY_EVERY_MS = 1000;
  // A throw is measured over the finger's last moments.
  const THROW_WINDOW_MS = 110;
  const SPRITE_DENSITY = 2;
  // Seconds between drawings of a pet's own steady motions (a wag, panting,
  // walking legs): about twenty a second at 60 Hz. The pet still moves
  // across the stage every frame; only its drawing waits.
  const MOTION_GAP = 0.04;
  const BACKDROP_DENSITY = 1.5;

  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
  const easeOut = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
  const easeInOut = (t) => { const c = clamp(t, 0, 1); return c < 0.5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2; };
  // Eases value toward target, about rate times a second.
  const approach = (value, target, rate, dt) => target + (value - target) * Math.exp(-rate * dt);
  // Steps value toward target by at most step.
  const toward = (value, target, step) => (value < target ? Math.min(target, value + step) : Math.max(target, value - step));
  // Rounds for a sprite's key, so tiny changes do not redraw it.
  const q = (value, steps = 1) => Math.round(value * steps);

  function seeded(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ellipse(ctx, x, y, rx, ry, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.0001, rx), Math.max(0.0001, ry), rotation, 0, TAU);
  }

  // Fill and outline the current path.
  function ink(ctx, fill, width = null) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (width !== null) ctx.lineWidth = width;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function insideEllipse(x, y, cx, cy, rx, ry) {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1;
  }

  // A canvas of its own, moved by translation only. Its drawing has its
  // origin at (ox, oy) inside its box.
  function sprite(layer, className) {
    const canvas = document.createElement("canvas");
    canvas.className = `pet-sprite ${className}`;
    layer.append(canvas);
    const ctx = canvas.getContext("2d");
    let transform = "";
    const self = {
      canvas,
      ctx,
      width: 0,
      height: 0,
      ox: 0,
      oy: 0,
      density: 1,
      key: null,
      quick: "",
      drawnAt: -Infinity,
      redraws: 0,
      x: 0,
      y: 0,
      z: null,
      size(width, height, ox = width / 2, oy = height / 2, density = Math.min(window.devicePixelRatio || 1, SPRITE_DENSITY)) {
        width = Math.ceil(width);
        height = Math.ceil(height);
        if (width === self.width && height === self.height && ox === self.ox && oy === self.oy && density === self.density) return;
        Object.assign(self, { width, height, ox, oy, density, key: null });
        canvas.width = Math.max(1, Math.round(width * density));
        canvas.height = Math.max(1, Math.round(height * density));
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      },
      // Redraws only when the key has changed, and, given a gap, no sooner
      // than that many seconds after the last drawing (a steady motion drawn
      // a few times a second; the next frame catches up). A change in
      // `quick`, the part of the key that must not wait (a blink, a turn, a
      // new pose), is drawn at once. Returns whether it drew.
      draw(key, paint, gap = 0, quick = "") {
        if (key === self.key) return false;
        const now = performance.now();
        if (self.key !== null && quick === self.quick && now - self.drawnAt < gap * 1000) return false;
        self.key = key;
        self.quick = quick;
        self.drawnAt = now;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(self.density, 0, 0, self.density, self.ox * self.density, self.oy * self.density);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        paint(ctx);
        self.redraws += 1;
        return true;
      },
      // Puts the drawing's origin at (x, y) on the stage.
      place(x, y, z = self.z) {
        self.x = x;
        self.y = y;
        const next = `translate3d(${(x - self.ox).toFixed(1)}px, ${(y - self.oy).toFixed(1)}px, 0)`;
        if (next !== transform) {
          transform = next;
          canvas.style.transform = next;
        }
        if (z !== self.z) {
          self.z = z;
          canvas.style.zIndex = String(z);
        }
      },
      show(on) {
        if (canvas.hidden === !on) return;
        canvas.hidden = !on;
      },
    };
    return self;
  }

  // A little picture that floats up and fades (a heart, a note, a "z").
  // Its motion is a compositor animation, so it costs nothing to draw.
  function float(layer, className, x, y, { drift = 0, rise = 60, ms = 1200, size = 28 } = {}) {
    if (layer.querySelectorAll(".pet-float").length > 12) return null;
    const element = document.createElement("span");
    element.className = `pet-float ${className}`;
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.style.fontSize = `${size}px`;
    element.style.left = `${(x - size / 2).toFixed(1)}px`;
    element.style.top = `${(y - size / 2).toFixed(1)}px`;
    element.style.zIndex = "900";
    layer.append(element);
    const animation = element.animate([
      { opacity: 0, transform: "translate3d(0, 6px, 0) scale(0.6)" },
      { opacity: 1, transform: `translate3d(${drift * 0.3}px, ${-rise * 0.25}px, 0) scale(1)`, offset: 0.2 },
      { opacity: 0, transform: `translate3d(${drift}px, ${-rise}px, 0) scale(0.9)` },
    ], { duration: ms, easing: "ease-out" });
    animation.onfinish = () => element.remove();
    animation.oncancel = () => element.remove();
    return element;
  }

  // The shell every pet scene sits in. spec is the scene:
  //   build(kit)            make sprites (kit.sprite(name)) once.
  //   layout(width, height) work out sizes and places for this stage size.
  //   paint(ctx, w, h)      the scene behind, painted once per size.
  //   update(dt, clock)     move things.
  //   render()              draw and place sprites.
  //   hit(x, y)             what is there: { id, stroke?, carry?, lead? } or
  //                         null; lead: the finger leads from the start.
  //   tap(x, y, hit)        a tap; hit as found when the finger came down.
  //   stroke(x, y, hit, moved, id), strokeEnd(id)
  //   grab(id, x, y, hit) -> true to carry it; carry(id, x, y);
  //   drop(id, x, y, vx, vy) (pixels a second)
  //   lead(id, x, y), leadEnd(id)
  //   action(name)          a button under the stage (Feed).
  //   sleep()               leaving: settle everything at once.
  //   wake()                coming back.
  //   debug()               extra facts for checks.
  // options: screen, touchLimits, dragSlop, played(), reducedMotion(), and
  // for care: load() and save(state) (the pet's saved state), say(line) (a
  // line in Randy's voice), talking() (a line is still playing) and now().
  function board(options, spec) {
    const { screen, touchLimits, dragSlop = 4, played = () => {}, reducedMotion = () => false } = options;
    const root = screen.querySelector(".pet-stage");
    const backdrop = document.createElement("canvas");
    backdrop.className = "pet-backdrop";
    const layer = document.createElement("div");
    layer.className = "pet-layer";
    root.append(backdrop, layer);
    // The buttons under the stage and the game's on its corner, by action.
    const buttons = Object.fromEntries([...screen.querySelectorAll("[data-pet-action]")].map((button) => [button.dataset.petAction, button]));
    // What the pet needs, in a bubble over its head.
    const thought = document.createElement("div");
    thought.className = "pet-thought";
    thought.innerHTML = '<span><img alt=""></span>';
    layer.append(thought);
    const thoughtIcon = thought.querySelector("img");
    let thinking = null;
    // The game's score while it is on, and how it went.
    const wrap = root.parentElement;
    const scoreBoard = document.createElement("div");
    scoreBoard.className = "pet-score";
    scoreBoard.hidden = true;
    scoreBoard.innerHTML = '<img alt=""><output>0</output>';
    const results = document.createElement("div");
    results.className = "pet-results";
    results.hidden = true;
    results.innerHTML = '<img alt=""><strong>0</strong><span class="pet-best">Best 0</span>';
    wrap.append(scoreBoard, results);
    const gameIcon = buttons.game?.querySelector("img")?.getAttribute("src") || "";
    scoreBoard.querySelector("img").src = gameIcon;
    results.querySelector("img").src = gameIcon;
    const bestBadge = buttons.game?.querySelector(".pet-game-best");

    let active = false;
    let frame = null;
    let lastFrame = 0;
    let clock = 0;
    let frames = 0;
    let width = 0;
    let height = 0;
    let origin = { left: 0, top: 0 };
    let painted = "";
    let lastPlayed = -Infinity;
    const sprites = [];
    // Fingers on the stage, by pointer id.
    const fingers = new Map();
    const log = [];
    // Notes ever made, so checks can find the ones since a moment.
    let notes = 0;

    const kit = {
      layer,
      root,
      sprite(name) {
        const one = sprite(layer, name);
        sprites.push(one);
        return one;
      },
      float: (className, x, y, details) => (reducedMotion() ? null : float(layer, className, x, y, details)),
      reducedMotion,
      get clock() { return clock; },
      get width() { return width; },
      get height() { return height; },
      // The pet's saved state, a line in Randy's voice, and the time.
      load: () => {
        try {
          return options.load?.() ?? null;
        } catch (_) {
          return null;
        }
      },
      save: (state) => {
        try {
          options.save?.(state);
        } catch (_) {
          // The pet still lives for this visit without storage.
        }
      },
      say: (line) => options.say?.(line),
      talking: () => Boolean(options.talking?.()),
      now: () => (options.now ? options.now() : Date.now()),
      // A bubble over the pet's head with the icon of what helps (an image
      // in images/pets/), or none.
      think(icon) {
        const next = active && icon ? icon : null;
        if (next === thinking) return;
        thinking = next;
        if (next) thoughtIcon.src = `images/pets/${next}.svg`;
        thought.classList.toggle("showing", Boolean(next));
      },
      // The bubble's foot at (x, y) on the stage; size is its width.
      thinkAt(x, y, size) {
        thought.style.setProperty("--thought-size", `${Math.round(size)}px`);
        thought.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      },
      // The button that helps breathes; the others are still.
      want(name) {
        Object.entries(buttons).forEach(([action, button]) => {
          button.classList.toggle("wanted", active && action === name && !button.hidden);
        });
      },
      // A button that is only there when needed (Bath, Sun, Yarn).
      showButton(name, shown) {
        const button = buttons[name];
        if (!button || button.hidden === !shown) return;
        button.hidden = !shown;
        if (shown && !reducedMotion()) button.animate([
          { opacity: 0, transform: "translateY(16px) scale(0.8)" },
          { opacity: 1, transform: "none" },
        ], { duration: 450, easing: "ease-out" });
      },
      button: (name) => buttons[name] || null,
      // The game's best score, on its button.
      showBest(best) {
        if (!bestBadge) return;
        bestBadge.hidden = !(best > 0);
        bestBadge.textContent = String(best);
      },
      // A game: the care buttons and the game's own step aside while it is
      // on, and its score shows on the stage.
      gameOn(score = 0) {
        results.hidden = true;
        screen.classList.add("pet-game-on");
        scoreBoard.querySelector("output").value = String(score);
        scoreBoard.hidden = false;
      },
      gameScore(score) {
        scoreBoard.querySelector("output").value = String(score);
      },
      // How it went (celebrate false: left mid-game, quietly).
      gameOver({ score, best, isBest, celebrate = true }) {
        scoreBoard.hidden = true;
        if (!celebrate) {
          screen.classList.remove("pet-game-on");
          return;
        }
        results.querySelector("strong").textContent = String(score);
        results.querySelector(".pet-best").textContent = `Best ${best}`;
        results.classList.toggle("new-best", isBest && score > 0);
        results.hidden = false;
      },
      gameDone() {
        results.hidden = true;
        screen.classList.remove("pet-game-on");
      },
      // For checks: what happened, in order.
      note(what) {
        notes += 1;
        log.push(what);
        if (log.length > 40) log.shift();
      },
      played: () => credit(true),
    };
    spec.build(kit);

    function credit(now = false) {
      const time = performance.now();
      if (!now && time - lastPlayed < PLAY_EVERY_MS) return;
      lastPlayed = time;
      played();
    }

    function measure() {
      const rect = root.getBoundingClientRect();
      origin = { left: rect.left + root.clientLeft, top: rect.top + root.clientTop };
      const nextWidth = root.clientWidth;
      const nextHeight = root.clientHeight;
      if (!nextWidth || !nextHeight) return false;
      const density = Math.min(window.devicePixelRatio || 1, BACKDROP_DENSITY);
      const key = `${nextWidth}x${nextHeight}@${density}`;
      if (key === painted) return true;
      const sizeChanged = nextWidth !== width || nextHeight !== height;
      width = nextWidth;
      height = nextHeight;
      painted = key;
      backdrop.width = Math.round(width * density);
      backdrop.height = Math.round(height * density);
      backdrop.style.width = `${width}px`;
      backdrop.style.height = `${height}px`;
      const ctx = backdrop.getContext("2d");
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      if (sizeChanged) {
        cancelFingers();
        spec.layout(width, height);
      }
      spec.paint(ctx, width, height);
      return true;
    }

    function tick(time) {
      frame = null;
      if (!active) return;
      const dt = lastFrame ? Math.min(0.05, (time - lastFrame) / 1000) : 1 / 60;
      lastFrame = time;
      clock += dt;
      frames += 1;
      fingers.forEach((finger) => {
        // A finger resting on the ground becomes a lead. (A palm is turned
        // away when it lands, or by the move that shows it growing.)
        if (finger.mode === "pending" && !finger.hit && time - finger.downAt >= HOLD_MS) startLead(finger);
      });
      spec.update(dt, clock);
      spec.render();
      frame = requestAnimationFrame(tick);
    }

    function activate() {
      if (active) return;
      active = true;
      lastFrame = 0;
      measure();
      spec.wake?.();
      spec.render();
      frame = requestAnimationFrame(tick);
    }

    function deactivate() {
      if (!active) return;
      active = false;
      cancelAnimationFrame(frame);
      frame = null;
      cancelFingers();
      spec.sleep?.();
      layer.querySelectorAll(".pet-float").forEach((element) => element.remove());
      // Nothing breathes or bobs while the tab is away or the app dims.
      kit.think(null);
      kit.want(null);
    }

    function resize() {
      if (!active) return;
      measure();
      spec.render();
    }

    new ResizeObserver(() => active && resize()).observe(root);

    function local(event) {
      return { x: event.clientX - origin.left, y: event.clientY - origin.top };
    }

    function pointerDown(event) {
      if (!active || !root.contains(event.target)) return;
      const rect = root.getBoundingClientRect();
      origin = { left: rect.left + root.clientLeft, top: rect.top + root.clientTop };
      const { x, y } = local(event);
      if (x < 0 || y < 0 || x > width || y > height) return;
      const candidate = TouchIntent.beginCandidate(event);
      // A palm or the side of a hand does nothing from the start.
      if (TouchIntent.looksLikeBroadContact(candidate, touchLimits)) return;
      const hit = spec.hit(x, y);
      const finger = {
        id: event.pointerId,
        candidate,
        hit,
        mode: "pending",
        downAt: performance.now(),
        x,
        y,
        samples: [{ x, y, t: event.timeStamp }],
      };
      fingers.set(event.pointerId, finger);
      if (hit?.lead) startLead(finger);
      if (event.cancelable) event.preventDefault();
    }

    function startLead(finger) {
      // A scene with nothing to lead (the kittens) lets the finger be.
      if (!spec.lead) {
        finger.mode = "ignored";
        return;
      }
      finger.mode = "lead";
      kit.note("lead");
      credit();
      spec.lead?.(finger.id, finger.x, finger.y);
    }

    function pointerMove(event) {
      const finger = fingers.get(event.pointerId);
      if (!finger) return;
      TouchIntent.updateCandidate(finger.candidate, event);
      if (TouchIntent.looksLikeBroadContact(finger.candidate, touchLimits)) {
        endFinger(finger, null, false);
        return;
      }
      const { x, y } = local(event);
      const moved = Math.hypot(x - finger.x, y - finger.y);
      finger.x = x;
      finger.y = y;
      finger.samples.push({ x, y, t: event.timeStamp });
      while (finger.samples.length > 2 && event.timeStamp - finger.samples[0].t > THROW_WINDOW_MS) finger.samples.shift();
      if (finger.mode === "pending") {
        const distance = finger.candidate.maxDistance;
        if (finger.hit?.carry && distance > dragSlop) {
          if (spec.grab?.(finger.id, x, y, finger.hit)) {
            finger.mode = "carry";
            kit.note(`grab ${finger.hit.id}`);
            credit(true);
          } else finger.mode = "lead";
        } else if (distance > touchLimits.maxDistance) {
          if (finger.hit?.stroke) {
            finger.mode = "stroke";
            kit.note(`stroke ${finger.hit.id}`);
          } else {
            startLead(finger);
            return;
          }
        } else return;
      }
      if (finger.mode === "stroke") {
        credit();
        spec.stroke?.(x, y, spec.hit(x, y), moved, finger.id);
      } else if (finger.mode === "carry") {
        credit();
        spec.carry?.(finger.id, x, y);
      } else if (finger.mode === "lead") {
        credit();
        spec.lead?.(finger.id, x, y);
      }
    }

    function endFinger(finger, event, lifted) {
      fingers.delete(finger.id);
      if (finger.mode === "pending") {
        if (lifted && event && TouchIntent.isPlausibleTap(finger.candidate, event.timeStamp, touchLimits)) {
          const point = local(event);
          kit.note(`tap ${finger.hit ? finger.hit.id : "ground"}`);
          // Only a tap something answers counts as play.
          if (finger.hit || spec.lead) credit(true);
          spec.tap(point.x, point.y, finger.hit);
        }
      } else if (finger.mode === "stroke") spec.strokeEnd?.(finger.id);
      else if (finger.mode === "carry") {
        let vx = 0;
        let vy = 0;
        const samples = finger.samples;
        if (lifted && samples.length > 1) {
          const first = samples[0];
          const last = samples[samples.length - 1];
          const seconds = Math.max(0.016, (last.t - first.t) / 1000);
          vx = (last.x - first.x) / seconds;
          vy = (last.y - first.y) / seconds;
        }
        kit.note(`drop ${Math.round(Math.hypot(vx, vy))}`);
        spec.drop?.(finger.id, finger.x, finger.y, vx, vy);
      } else if (finger.mode === "lead") spec.leadEnd?.(finger.id);
    }

    function pointerEnd(event) {
      const finger = fingers.get(event.pointerId);
      if (!finger) return;
      if (event.type === "pointerup") {
        TouchIntent.updateCandidate(finger.candidate, event);
        const { x, y } = local(event);
        finger.x = x;
        finger.y = y;
      }
      endFinger(finger, event, event.type === "pointerup");
    }

    function cancelFingers() {
      [...fingers.values()].forEach((finger) => endFinger(finger, null, false));
    }

    return {
      kit,
      activate,
      deactivate,
      resize,
      pointerDown,
      pointerMove,
      pointerEnd,
      lostCapture() {},
      action(name) {
        if (!active) return;
        kit.note(`action ${name}`);
        spec.action?.(name);
      },
      get active() { return active; },
      debug: () => ({
        active,
        running: frame !== null,
        frames,
        clock,
        width,
        height,
        origin: { ...origin },
        fingers: [...fingers.values()].map((finger) => ({ id: finger.id, mode: finger.mode, hit: finger.hit?.id || null })),
        redraws: Object.fromEntries(sprites.map((one) => [one.canvas.className.replace("pet-sprite ", ""), one.redraws])),
        floats: layer.querySelectorAll(".pet-float").length,
        thought: thinking,
        wanted: Object.keys(buttons).filter((name) => buttons[name].classList.contains("wanted")),
        shownButtons: Object.keys(buttons).filter((name) => !buttons[name].hidden),
        log: log.slice(),
        notes,
        ...spec.debug?.(),
      }),
      // For checks: the stage's place on the page, and the scene's own
      // shortcuts (a kitten full now, and so on).
      toPage: (x, y) => ({ x: origin.left + x, y: origin.top + y }),
      check: (name, ...args) => spec.check?.(name, ...args),
    };
  }

  // A game's target waits for the pet to get there plus time to react,
  // generous at first and quicker as the score climbs (as the rings do).
  const REACT_START = 3.2;
  const REACT_STEP = 0.12;
  const REACT_FLOOR = 1.4;
  function gameTime(travel, score) {
    return travel + Math.max(REACT_FLOOR, REACT_START - REACT_STEP * score);
  }

  // Somewhere in area ({ left, top, right, bottom }) at least near and at
  // most far from (x, y).
  function spotIn(random, area, x, y, near, far) {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const px = area.left + random() * (area.right - area.left);
      const py = area.top + random() * (area.bottom - area.top);
      const distance = Math.hypot(px - x, py - y);
      if (distance >= near && distance <= far) return { x: px, y: py };
    }
    return { x: x < (area.left + area.right) / 2 ? area.right : area.left, y: (area.top + area.bottom) / 2 };
  }

  return {
    INK, TAU, HOLD_MS, MOTION_GAP, REACT_START, REACT_STEP, REACT_FLOOR, clamp, lerp, smooth, easeOut, easeInOut, approach, toward, q,
    seeded, ellipse, ink, insideEllipse, sprite, board, gameTime, spotIn,
  };
})();
if (typeof module !== "undefined") module.exports = PetKit;
