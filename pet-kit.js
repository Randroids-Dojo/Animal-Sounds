"use strict";

// What the play pets share: the stage,
// drawing helpers, the frame loop and the touches. Each pet is one drawn
// scene with a few things to do right away.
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
// - the puppy itself can be stroked or carried: the scene says which each
//   move is, and a stroke can turn into a carry;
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
  //   grab(id, x, y, hit, stroking) -> true to carry it; carry(id, x, y);
  //     for a hit with stroke and carry, false strokes it, and each move of
  //     the stroke asks again (stroking true).
  //   drop(id, x, y, vx, vy, lifted) (pixels a second, true on release)
  //   lead(id, x, y), leadEnd(id)
  //   action(name)          a button under the stage (Feed).
  //   festive(w, h)         where its snow and Christmas trees are, after each
  //                         paint (festive.js's set); snow everywhere if absent.
  //                         The board sees to the presents under them.
  //   quiet()               whether Santa should wait (a song is on).
  //   sleep()               leaving: settle everything at once.
  //   wake()                coming back.
  //   debug()               extra facts for checks.
  // options: screen, touchLimits, dragSlop, played(), reducedMotion(), and
  // for care: load() and save(state) (the pet's saved state), say(line) (a
  // recorded line), talking() (a line is still playing) and now().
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
    if (gameIcon) {
      scoreBoard.querySelector("img").src = gameIcon;
      results.querySelector("img").src = gameIcon;
    }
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
    // Snow, and at Christmas Santa and the trees' lights and presents (festive.js).
    const festive = Festive.dress(root, {
      after: backdrop,
      busy: () => screen.classList.contains("pet-game-on") || Boolean(options.talking?.()) || Boolean(spec.quiet?.()),
      reducedMotion,
      sound: options.festiveSound,
      say: options.say,
    });
    const paint = (ctx) => {
      spec.paint(ctx, width, height);
      festive.set(spec.festive?.(width, height));
    };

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
      // A scene change at the same size, e.g. from the stall to the meadow.
      repaint() {
        layer.querySelectorAll(".pet-float").forEach((element) => element.remove());
        if (width && height) paint(backdrop.getContext("2d"));
      },
      // The pet's saved state, a recorded line, and the time.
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
        // Even the shortest button must enter above the grip band.
        if (shown && !reducedMotion()) button.animate([
          { opacity: 0, transform: "translateY(8px) scale(0.8)" },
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
        festive.leave();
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
      paint(ctx);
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
      festive.start();
      frame = requestAnimationFrame(tick);
    }

    function deactivate() {
      if (!active) return;
      active = false;
      cancelAnimationFrame(frame);
      frame = null;
      cancelFingers();
      festive.stop();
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

    // Whether an animal or a thing is drawn at (x, y). Read through a canvas
    // of its own, so the sprites stay on the graphics chip.
    let probe = null;
    function covered(x, y) {
      probe ||= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
      return sprites.some(({ canvas, ox, oy, density, ...one }) => {
        const px = Math.floor((x - one.x + ox) * density);
        const py = Math.floor((y - one.y + oy) * density);
        if (canvas.hidden || px < 0 || py < 0 || px >= canvas.width || py >= canvas.height) return false;
        probe.clearRect(0, 0, 1, 1);
        probe.drawImage(canvas, px, py, 1, 1, 0, 0, 1, 1);
        return probe.getImageData(0, 0, 1, 1).data[3] > 100;
      });
    }

    // What the finger is on: the scene's own, or a present. The scene's
    // things reach wide for small fingers, so at a present, anywhere they
    // are not drawn is the present's. A game's touches are all the game's.
    function touched(x, y) {
      const own = spec.hit(x, y);
      if (own?.lead || screen.classList.contains("pet-game-on") || spec.quiet?.()) return own;
      const gift = festive.giftAt(x, y, Boolean(own));
      return gift && !(own && covered(x, y)) ? { id: "gift", gift } : own;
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
      const hit = touched(x, y);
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

    // Whether the scene lets the finger carry what it is on.
    function pickUp(finger, x, y, stroking = false) {
      if (!finger.hit?.carry || !spec.grab?.(finger.id, x, y, finger.hit, stroking)) return false;
      finger.mode = "carry";
      kit.note(`grab ${finger.hit.id}`);
      credit(true);
      return true;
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
        // What can be stroked too waits as long as a stroke does, so a
        // wobbly tap on it is still a tap.
        if (finger.hit?.carry && !finger.hit.stroke && distance > dragSlop) {
          if (!pickUp(finger, x, y)) finger.mode = "lead";
        } else if (distance > touchLimits.maxDistance) {
          if (finger.hit?.stroke) {
            if (!pickUp(finger, x, y)) {
              finger.mode = "stroke";
              kit.note(`stroke ${finger.hit.id}`);
            }
          } else {
            startLead(finger);
            return;
          }
        } else return;
      } else if (finger.mode === "stroke" && pickUp(finger, x, y, true)) spec.strokeEnd?.(finger.id);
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
          if (finger.hit?.gift) festive.unwrap(finger.hit.gift);
          else spec.tap(point.x, point.y, finger.hit);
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
        spec.drop?.(finger.id, finger.x, finger.y, vx, vy, lifted);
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
      festive,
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
  // Shapes for drawing the animals' bodies, so their parts and markings
  // grow out of each other rather than look stuck on.

  // Points along a smooth curve through the given [x, y] points (a
  // Catmull-Rom spline), each stretch cut into `steps`.
  function curve(points, steps = 6) {
    if (points.length < 3) {
      const [a, b] = points;
      return Array.from({ length: steps + 1 }, (_, k) => [lerp(a[0], b[0], k / steps), lerp(a[1], b[1], k / steps)]);
    }
    const out = [];
    const at = (k) => points[clamp(k, 0, points.length - 1)];
    for (let k = 0; k < points.length - 1; k += 1) {
      const [p0, p1, p2, p3] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
      for (let step = k ? 1 : 0; step <= steps; step += 1) {
        const t = step / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)));
      }
    }
    return out;
  }

  // A closed smooth outline through the given [x, y] points, as a path (or
  // added to the current one when not fresh).
  function smoothShape(ctx, points, fresh = true) {
    const n = points.length;
    if (fresh) ctx.beginPath();
    for (let k = 0; k < n; k += 1) {
      const p0 = points[(k - 1 + n) % n];
      const p1 = points[k];
      const p2 = points[(k + 1) % n];
      const p3 = points[(k + 2) % n];
      if (!k) ctx.moveTo(p1[0], p1[1]);
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    ctx.closePath();
  }

  // An irregular rounded patch about rx by ry round (x, y), turned by
  // rotation: `lumps` points pushed in and out by up to `wobble` of the
  // radius, the same every time for a seed.
  function blob(ctx, x, y, rx, ry, rotation = 0, seed = 1, wobble = 0.2, lumps = 7) {
    const random = seeded(seed * 7919 + 17);
    const turn = random() * TAU;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const points = [];
    for (let k = 0; k < lumps; k += 1) {
      const a = turn + ((k + (random() - 0.5) * 0.5) / lumps) * TAU;
      const r = 1 + (random() * 2 - 1) * wobble;
      const px = Math.cos(a) * rx * r;
      const py = Math.sin(a) * ry * r;
      points.push([x + px * cos - py * sin, y + px * sin + py * cos]);
    }
    smoothShape(ctx, points);
  }

  // A limb, tail or neck: a tube along a smooth curve through the points,
  // `from` wide at the first and `to` wide at the last, both ends rounded.
  // Its middle line is returned (each point with the tube's half width).
  // Nothing of it goes below `floor`, when given (a leg over the ground).
  function tube(ctx, points, from, to = from, steps = 8, fresh = true, floor = null) {
    const middle = curve(points, steps);
    const n = middle.length;
    if (floor !== null) {
      middle.forEach((point, k) => {
        point[1] = Math.min(point[1], floor - lerp(from, to, k / (n - 1)) / 2);
      });
    }
    const left = [];
    const right = [];
    const rims = [];
    for (let k = 0; k < n; k += 1) {
      const a = middle[Math.max(0, k - 1)];
      const b = middle[Math.min(n - 1, k + 1)];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / length;
      const ny = (b[0] - a[0]) / length;
      const h = lerp(from, to, k / (n - 1)) / 2;
      left.push([middle[k][0] + nx * h, middle[k][1] + ny * h]);
      right.push([middle[k][0] - nx * h, middle[k][1] - ny * h]);
      rims.push({ x: middle[k][0], y: middle[k][1], h, nx, ny });
    }
    const angle = (rim) => Math.atan2(rim.ny, rim.nx);
    // Which way round it goes (for shapes joined to it in one path).
    const ring = left.concat(right.slice().reverse());
    rims.area = ring.reduce((sum, [x, y], k) => {
      const [nx, ny] = ring[(k + 1) % ring.length];
      return sum + x * ny - nx * y;
    }, 0) / 2;
    if (fresh) ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (let k = 1; k < n; k += 1) ctx.lineTo(left[k][0], left[k][1]);
    const end = rims[n - 1];
    ctx.arc(end.x, end.y, end.h, angle(end), angle(end) - Math.PI, true);
    for (let k = n - 2; k >= 0; k -= 1) ctx.lineTo(right[k][0], right[k][1]);
    const start = rims[0];
    ctx.arc(start.x, start.y, start.h, angle(start) + Math.PI, angle(start), true);
    ctx.closePath();
    return rims;
  }

  // Adds an ellipse to the path going the same way round as a shape it is
  // joined with (positive: as ctx.ellipse draws it), so filling or clipping
  // to the path takes in both.
  function addEllipse(ctx, x, y, rx, ry, rotation, positive) {
    ctx.moveTo(x + rx * Math.cos(rotation), y + rx * Math.sin(rotation));
    if (positive) ctx.ellipse(x, y, rx, ry, rotation, 0, TAU, false);
    else ctx.ellipse(x, y, rx, ry, rotation, TAU, 0, true);
  }

  // Points along a smooth curve through the given points, nudged out and in
  // across it `tufts` times by up to `depth`: the ragged edge where one
  // colour of fur meets another.
  function furEdge(points, depth, tufts) {
    const middle = curve(points, 12);
    const n = middle.length;
    return middle.map(([x, y], k) => {
      const a = middle[Math.max(0, k - 1)];
      const b = middle[Math.min(n - 1, k + 1)];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const push = depth * (Math.abs(Math.sin((k / (n - 1)) * tufts * Math.PI)) - 0.5);
      return [x - ((b[1] - a[1]) / length) * push, y + ((b[0] - a[0]) / length) * push];
    });
  }

  // An inked line that tapers to points at its ends (a crease, a stripe, a
  // fold of fur), along a smooth curve through the points.
  function crease(ctx, points, width, color = INK, ends = 0.5) {
    const middle = curve(points, 8);
    const n = middle.length;
    const left = [];
    const right = [];
    for (let k = 0; k < n; k += 1) {
      const a = middle[Math.max(0, k - 1)];
      const b = middle[Math.min(n - 1, k + 1)];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      // Full width all along but for a taper at each end (`ends` of the
      // way in from each).
      const t = k / (n - 1);
      const h = (width / 2) * Math.sin(Math.min(1, Math.min(t, 1 - t) / ends) * Math.PI / 2) ** 0.7;
      const nx = (-(b[1] - a[1]) / length) * h;
      const ny = ((b[0] - a[0]) / length) * h;
      left.push([middle[k][0] + nx, middle[k][1] + ny]);
      right.push([middle[k][0] - nx, middle[k][1] - ny]);
    }
    ctx.beginPath();
    left.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let k = n - 1; k >= 0; k -= 1) ctx.lineTo(right[k][0], right[k][1]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // A soft rosy cheek (or any glow) that fades out at its edge.
  function blush(ctx, x, y, rx, ry, color = "242, 137, 154", alpha = 0.45, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(1, ry / rx);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    glow.addColorStop(0, `rgba(${color}, ${alpha})`);
    glow.addColorStop(0.55, `rgba(${color}, ${alpha * 0.7})`);
    glow.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // The pads on the sole of a paw seen from below, toes up (turned by
  // rotation), `size` across: a three-lobed main pad and four toe beans.
  function pads(ctx, x, y, size, rotation, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(size, size);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-0.3, 0.12);
    ctx.bezierCurveTo(-0.34, -0.06, -0.14, -0.14, 0, -0.14);
    ctx.bezierCurveTo(0.14, -0.14, 0.34, -0.06, 0.3, 0.12);
    ctx.bezierCurveTo(0.28, 0.3, 0.14, 0.27, 0.1, 0.24);
    ctx.quadraticCurveTo(0, 0.31, -0.1, 0.24);
    ctx.bezierCurveTo(-0.14, 0.27, -0.28, 0.3, -0.3, 0.12);
    ctx.closePath();
    ctx.fill();
    for (const [bx, by, r, turn] of [[-0.36, -0.26, 0.1, -0.5], [-0.13, -0.4, 0.105, -0.15], [0.13, -0.4, 0.105, 0.15], [0.36, -0.26, 0.1, 0.5]]) {
      ctx.beginPath();
      ctx.ellipse(bx, by, r, r * 1.25, turn, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // A pet drawn on a canvas of its own, as the game draws it, made zoom
  // times bigger (for close-ups in checks). The box is in stage pixels
  // round the drawing's origin; returns the canvas.
  function portrait({ left, top, right, bottom }, zoom, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil((right - left) * zoom);
    canvas.height = Math.ceil((bottom - top) * zoom);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.setTransform(zoom, 0, 0, zoom, -left * zoom, -top * zoom);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    paint(ctx);
    return canvas;
  }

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
    seeded, ellipse, ink, insideEllipse, sprite, board, gameTime, spotIn, portrait,
    curve, smoothShape, blob, tube, addEllipse, furEdge, crease, blush, pads,
  };
})();
if (typeof module !== "undefined") module.exports = PetKit;

// Drawing tools shared by the horse and barnyard.
const PetArt = (() => {
  const ink = "#49354B";
  const paths = new Map();

  // Cache only the fixed outlines. The legs and reins change every step.
  function shape(c, d, fill, width = 0, stroke = ink) {
    if (typeof d === "string") {
      if (!paths.has(d)) paths.set(d, new Path2D(d));
      d = paths.get(d);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(d);
    }
    if (width) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(d);
    }
  }

  function oval(c, x, y, rx, ry, fill, width = 0, stroke = ink, angle = 0) {
    PetKit.ellipse(c, x, y, rx, ry, angle);
    c.fillStyle = fill;
    c.fill();
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }

  function line(c, x, y, u, v, paint, width) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.lineWidth = width;
    c.strokeStyle = paint;
    c.stroke();
  }

  function gradient(c, y, end, ...colors) {
    const fill = c.createLinearGradient(0, y, 0, end);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }

  function star(c, x, y, r, fill, width = 0, stroke = ink) {
    c.save();
    c.translate(x, y);
    c.scale(r / 32, r / 32);
    shape(c, "M-4 -29 Q0 -36 4 -29 L11 -14 28 -11 Q37 -10 30 -3 L18 9 20 26 Q21 34 14 30 L0 22 -15 30 Q-22 34 -20 25 L-18 9 -30 -3 Q-37 -10 -28 -11 L-11 -14Z",
      fill, width * 32 / r, stroke);
    c.restore();
  }

  return { shape, oval, line, gradient, star };
})();
