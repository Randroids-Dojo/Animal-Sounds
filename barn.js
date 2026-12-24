"use strict";

const Barn = (() => {
  const { q, clamp, lerp, smooth, easeOut, MOTION_GAP } = PetKit;
  const kinds = ["cow", "hen", "sheep", "duck", "pig", "piglet"];
  const actions = ["Milk the cow", "Lay an egg or hatch a chick", "Shear the sheep",
    "Dive with the ducks", "Splash the pig in mud", "Splash the piglet in mud"];

  function create(options) {
    const { sound } = options;
    let kit, animals, clipper, song, horizon, building, door, barn, tree;
    let indoors = false, yardLabel;
    let chosen = null;
    let open = 0, openUntil = 0;
    let favorite = "pig";
    let rainEnds = 0, lastDrop = 0;
    let lastClip = -10;
    let tool = null;
    const calls = new Map();
    const shorn = new Set();

    function build(board) {
      kit = board;
      yardLabel = kit.root.getAttribute("aria-label");
      building = kit.sprite("barn-house");
      door = document.createElement("button");
      door.type = "button";
      door.className = "barn-touch barn-door";
      door.addEventListener("click", () => { kit.played(); invite(barn.x); });
      kit.root.append(door);
      animals = kinds.map((kind, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "barn-touch";
        // The whole stage gets normal touch and mouse input through
        // PetKit. These targets also support keyboard and screen readers.
        const a = { kind, button, action: actions[index], sprite: kit.sprite("barn-" + kind), start: -10, dirty: false,
          stall: null, hand: null, trip: null, arrived: -10,
          milk: 0, egg: false, chick: false, splashed: true, phase: index * 1.8 };
        button.addEventListener("click", () => { kit.played(); play(a, a.x, a.y); });
        kit.root.append(button);
        return a;
      });
      clipper = kit.sprite("clippers");
      song = BarnSong.create(kit, call, () => showSong(false));
    }

    function layout(w, h) {
      const wide = w > h * 1.21;
      const s = wide ? Math.min(w / 665, h / 425) : Math.min(w / 454, h / 600);
      horizon = h * (wide ? 0.319 : 0.266);
      const sy = Math.min(w / 904, horizon / 248);
      const sx = Math.min(w / 904, sy * 1.3);
      barn = { x: w / 2, y: horizon - 70 * sy, sx, sy, insideScale: Math.min(horizon / 172, w / 442),
        // The Christmas tree seen through the doors from inside, in units of
        // insideScale from the doorway's foot: clear of the sheep's hat.
        tree: wide ? { x: 43, y: -14, h: 70 } : { x: -42, y: -14, h: 78 } };
      building.size(870 * sx + 4, 244 * sy + 4, 435 * sx + 2, 170 * sy + 2);
      // Keep the pigs together and the second pig small enough to
      // splosh alongside the first. The near animals stand a little lower.
      const places = wide ? [
        [0.17,0.49], [0.83,0.49], [0.5,0.49], [0.174,0.812], [0.517,0.813], [0.821,0.834],
      ] : [
        [0.25,0.399], [0.748,0.405], [0.264,0.616], [0.743,0.619], [0.279,0.835], [0.72,0.856],
      ];
      animals.forEach((a, i) => {
        const [x, y] = places[i];
        const scale = s * (a.kind === "piglet" ? 0.79 : a.kind === "sheep" ? 1.04 : 1);
        Object.assign(a, { x: w * x, y: h * y, s: scale, trip: null });
        a.sprite.size(240 * scale + 4, 202 * scale + 4, 120 * scale + 2, 120 * scale + 2);
      });
      // The Christmas tree and a snowman stand in the gaps between them.
      const foot = h * (wide ? 0.55 : 0.44);
      tree = {
        x: w * (wide ? 0.335 : 0.5), y: foot, h: Math.min(foot - horizon - 2 * s, w * 0.25),
        snowman: wide ? { x: w * 0.665, y: foot + 4 * s, h: 84 * s } : { x: w * 0.5, y: h * 0.655, h: 78 * s },
      };
      positionButtons();
      clipper.size(80 * s, 80 * s);
      tool = null;
      song.layout(w, h);
    }

    function showSong(on) {
      door.hidden = on;
      building.show(!on && !indoors);
      for (const a of animals) {
        a.hand = a.trip = null;
        a.sprite.show(!on);
        a.button.hidden = on;
      }
      clipper.show(false);
      kit.showButton("song", !on);
      kit.showButton("rain", !on);
      kit.showButton("done", on);
      kit.showButton("next", on);
      if (!on) positionButtons();
      kit.repaint();
    }

    function call(kind, singing = false) {
      // Repeated taps should make an answering sound, never a backlog.
      const previous = calls.get(kind);
      if (previous && kit.clock - previous.time < 0.23) return;
      previous?.source?.stop();
      const source = sound.call(kind, singing);
      calls.set(kind, { source, time: kit.clock });
    }

    function windowAt(stall) {
      return { x: barn.x + BarnArt.stalls[stall] * barn.sx, y: barn.y, s: barn.sy };
    }

    function positionButtons() {
      const half = indoors ? 80 * barn.insideScale : 95 * barn.sx;
      Object.assign(door.style, { left: (barn.x - half) + "px", top: "0px",
        width: half * 2 + "px", height: horizon + "px" });
      for (const a of animals) positionButton(a);
      labelDoor();
      if (!song.active) kit.root.setAttribute("aria-label", indoors
        ? "Everyone is inside. Tap an animal to let it out or the sunny doorway to let everyone out."
        : yardLabel);
    }

    function lookInside(on) {
      indoors = on;
      building.show(!on);
      for (const a of animals) a.hand = null;
      positionButtons();
      kit.repaint();
    }

    function positionButton(a) {
      const peeking = a.stall !== null && !indoors;
      const { x, y } = peeking ? windowAt(a.stall) : a;
      const width = peeking ? 98 * barn.sx : 200 * a.s;
      const height = peeking ? Math.max(36, 112 * barn.sy) : 132 * a.s;
      Object.assign(a.button.style, { left: (x - width / 2) + "px", top: (y - height / 2) + "px",
        width: width + "px", height: height + "px" });
      a.button.setAttribute("aria-label", a.stall === null ? a.action : "Let the " + a.kind + " out");
    }

    function waiting() {
      if (chosen && chosen.stall === null && !chosen.hand) return chosen;
      return animals.find((a) => a.stall === null && !a.hand);
    }

    function labelDoor() {
      const next = waiting();
      door.setAttribute("aria-label", next ? "Bring the " + next.kind + " into the barn" : "Let everyone out of the barn");
    }

    // The whole roof counts. Leave a little extra room for a finger
    // releasing just short of the threshold, especially on a small phone.
    function atBarn(x, y, margin = 0) {
      if (indoors) return Math.abs(x - barn.x) <= 139 * barn.insideScale + margin && y <= horizon + margin;
      return Math.abs(x - barn.x) <= 430 * barn.sx + margin &&
        y >= barn.y - 166 * barn.sy - margin && y <= horizon + margin;
    }

    function travel(a, from, seconds) {
      a.trip = kit.reducedMotion() ? null : { from: { x: from.x, y: from.y, s: from.s }, start: kit.clock, seconds };
      a.arrived = kit.clock + (a.trip ? seconds : 0);
    }

    function enter(a, x, from) {
      const free = BarnArt.stalls.map((_, i) => i).filter((i) => !animals.some((other) => other.stall === i));
      if (!free.length || a.stall !== null) return;
      // Reserve the stall immediately so two fingers can't take the same one.
      a.stall = free.sort((i, j) => Math.abs(x - windowAt(i).x) - Math.abs(x - windowAt(j).x))[0];
      a.splashed = true;
      a.start = -10;
      if (a.kind === "sheep") tool = null;
      favorite = a.kind === "piglet" ? "pig" : a.kind;
      chosen = null;
      travel(a, from, from === a ? 0.46 : 0.24);
      openUntil = a.arrived + 0.28;
      positionButton(a);
      labelDoor();
      call(a.kind);
      sound.bell(animals.length - free.length + 1);
      kit.note("inside " + a.kind);
      if (free.length === 1) {
        burst({ ...barn, s: barn.sy }, "pet-heart", 5, -55);
        kit.note("barn full");
      }
    }

    function leave(a, from, together = false) {
      a.stall = null;
      if (indoors) lookInside(false);
      travel(a, from, together ? 0.36 + a.phase * 0.026 : 0.36);
      openUntil = a.arrived + 0.1;
      positionButton(a);
      if (!together) {
        call(a.kind);
        chosen = a;
      }
      labelDoor();
      kit.note("outside " + a.kind);
    }

    function invite(x) {
      if (song.active) return;
      const a = waiting();
      if (a) enter(a, x, a);
      else if (animals.every((one) => one.stall !== null && !one.hand)) {
        for (const one of animals) leave(one, windowAt(one.stall), true);
        sound.bell(1);
      }
    }

    function grab(id, x, y, hit) {
      const a = hit.animal;
      if (!a || song.active || a.hand || a.stall !== hit.stall) return false;
      // A sideways rub shears the fleece. Even a shallow diagonal up to
      // a far window should pick the sheep up, especially in landscape.
      const rub = a.kind === "sheep" && a.stall === null && y - hit.y >= -Math.abs(x - hit.x) * 0.2;
      a.hand = { id, mode: rub ? "shear" : "carry" };
      if (rub) {
        chosen = a;
        favorite = "sheep";
      } else {
        a.trip = null;
        a.splashed = true;
        a.start = -10;
      }
      return true;
    }

    function carry(id, x, y) {
      const a = animals.find((one) => one.hand?.id === id);
      if (!a) return;
      const hand = a.hand;
      if (hand.mode === "shear" && (y < a.y - 78 * a.s || atBarn(x, y))) hand.mode = "carry";
      if (hand.mode === "shear") {
        if (Math.abs(x - a.x) < 115 * a.s && Math.abs(y - a.y) < 82 * a.s) {
          shear(a, x, y, false);
        }
        return;
      }
      const s = a.s * (atBarn(x, y, 15) ? 0.7 : 1);
      Object.assign(hand, { x: clamp(x, 90 * s, kit.width - 90 * s),
        y: clamp(y - 24 * s, 80 * s, kit.height - 52 * s), s });
    }

    function drop(id, x, y, vx, vy, lifted) {
      const a = animals.find((one) => one.hand?.id === id);
      if (!a) return;
      const hand = a.hand;
      a.hand = null;
      labelDoor();
      if (!lifted || hand.mode === "shear") return;
      const overBarn = atBarn(x, y, Math.max(14, a.s * 28));
      // From a window, pull into the yard. From indoors, use the exit.
      const goingOut = indoors ? overBarn : !overBarn;
      if (a.stall === null && overBarn) enter(a, x, hand);
      else if (a.stall !== null && goingOut) leave(a, hand);
      else travel(a, hand, 0.23);
    }

    function burst(a, token, n, y = 17) {
      const reduced = kit.reducedMotion();
      const count = reduced ? 1 : n;
      for (let i = 0; i < count; i++) {
        const side = (i + 0.5) / count * 2 - 1;
        kit.float(token, a.x + side * 58 * a.s, a.y + y * a.s, {
          size: a.s * (n === 1 ? 32 : 12 + i % 3 * 3),
          drift: reduced ? 0 : side * 39 * a.s,
          rise: (reduced ? 7 : 42 + 38 * Math.random()) * a.s, ms: 590 + 55 * (i % 4),
        });
      }
    }

    function shear(a, x, y, tap) {
      if (shorn.size === BarnArt.locks.length) {
        if (tap && kit.clock - lastClip > 0.55) {
          shorn.clear();
          sound.bell(3);
          kit.note("regrow");
        }
        return;
      }
      const u = clamp((x - a.x) / a.s, -65, 72);
      const v = clamp((y - a.y) / a.s, -47, 37);
      // The sheep faces left. Sort the remaining locks by distance to
      // the finger, with a forgiving radius and a tap shortcut.
      const near = BarnArt.locks.map(([lx, ly], i) => ({ i, dist: Math.hypot(lx + u, ly - v) }))
        .filter(({ i, dist }) => !shorn.has(i) && (tap || dist < 39))
        .sort((a, b) => a.dist - b.dist);
      tool = { x: u + 12, y: v + 16, until: kit.clock + 0.43 };
      if (!near.length) return;
      if (kit.clock - lastClip > 0.08) sound.snip();
      if (kit.clock - lastClip > 1) call("sheep");
      lastClip = kit.clock;
      for (const { i } of near.slice(0, tap ? 5 : near.length)) {
        const [lx, ly] = BarnArt.locks[i];
        shorn.add(i);
        const reduced = kit.reducedMotion();
        kit.float("barn-wool", a.x - lx * a.s, a.y + ly * a.s, {
          size: 27 * a.s, rise: (reduced ? 6 : 67) * a.s, ms: 820, drift: reduced ? 0 : (35 - lx) * a.s,
        });
      }
      if (shorn.size === BarnArt.locks.length) {
        kit.note("shorn");
        a.start = kit.clock;
        sound.bell(6);
        burst(a, "pet-heart", 1, -36);
      }
    }

    function play(a, x, y) {
      if (!a || song.active || a.hand) return;
      if (a.stall !== null) {
        leave(a, windowAt(a.stall));
        return;
      }
      chosen = a;
      labelDoor();
      const kind = a.kind;
      favorite = kind === "piglet" ? "pig" : kind;
      if (kind === "sheep") {
        shear(a, x, y, true);
        return;
      }
      call(kind);
      if (kind === "pig" || kind === "piglet" || kind === "duck") {
        if (!a.splashed) return;
        a.splashed = false;
      } else if (kind === "cow") {
        a.milk = a.milk % 3 + 1;
        sound.bell(1 + a.milk * 2);
        burst(a, a.milk === 3 ? "pet-heart" : "barn-milk", a.milk === 3 ? 1 : 3, -21);
        kit.note("milk " + a.milk);
      } else {
        a.chick = a.egg;
        a.egg = !a.egg;
        if (a.chick) {
          sound.hatch();
          burst(a, "pet-star", 4);
        }
        kit.note(a.chick ? "hatch" : "egg");
      }
      a.start = kit.clock;
    }

    function rain() {
      if (rainEnds > kit.clock) return;
      sound.rain();
      rainEnds = kit.clock + 1.9;
      shorn.clear();
      tool = null;
      for (const a of animals) {
        a.dirty = false;
        if ((indoors || a.stall === null) && (a.kind === "pig" || a.kind === "piglet")) burst(a, "pet-bubble", 4);
      }
      kit.note("wash");
    }

    function update(dt, clock) {
      if (song.active) {
        song.update();
        return;
      }
      const opening = clock < openUntil || animals.some((a) => a.hand?.mode === "carry");
      open = kit.reducedMotion() ? Number(opening) : clamp(open + (opening ? 6 : -4) * dt, 0, 1);
      if (!indoors && animals.every((a) => a.stall !== null && !a.hand && clock >= a.arrived + 0.48)) {
        lookInside(true);
        kit.note("inside barn");
      }
      if (rainEnds > clock && clock > lastDrop + 0.063 && !kit.reducedMotion()) {
        lastDrop = clock;
        if (indoors) {
          const s = barn.insideScale;
          kit.float("pet-drop", barn.x + (Math.random() - 0.5) * 108 * s, horizon - 126 * s,
            { rise: -114 * s, drift: -12 * s, size: 9 * s, ms: 460 });
        } else {
          kit.float("pet-drop", Math.random() * kit.width, -4,
            { rise: -kit.height * 1.06, drift: -30, size: clamp(kit.width / 38, 9, 23), ms: 690 });
        }
      }
      if (shorn.size && clock - lastClip > 7) {
        shorn.clear();
        kit.note("regrow");
      }
      for (const a of animals) {
        if (a.trip && clock >= a.arrived) a.trip = null;
        if (a.splashed || clock - a.start < 0.38) continue;
        a.splashed = true;
        if (a.kind === "duck") {
          sound.splash();
          burst(a, "pet-drop", 8);
          kit.note("dive");
        } else {
          a.dirty = rainEnds <= clock;
          sound.mud();
          burst(a, "pet-drop muddy", 8);
          kit.note("mud " + a.kind);
        }
      }
    }

    function renderAnimal(a, reduced) {
      const age = kit.clock - a.start;
      const held = a.hand?.mode === "carry";
      const settled = (a.stall === null || indoors) && !held && !a.trip;
      const baby = a.kind === "piglet";
      const sway = reduced ? 0 : Math.sin(a.phase + kit.clock * 2.7);
      const blinking = (kit.clock + a.phase) % 4.1 < 0.14;
      if (a.kind === "sheep" && (!settled || indoors)) clipper.show(false);
      if (!indoors && a.stall !== null && !held && !a.trip) {
        const { x, y, s } = windowAt(a.stall);
        const rise = reduced ? 1 : easeOut((kit.clock - a.arrived) / 0.21);
        const mouth = kit.clock - a.arrived < 0.46;
        const quick = ["peek", blinking, mouth, a.dirty].join("/");
        a.sprite.draw([quick, q(rise, 12), q(sway, 3)].join("/"), (c) => {
          c.scale(s, s);
          BarnArt.peek(c, { kind: a.kind, baby, dirty: a.dirty, blink: blinking, mouth, sway }, rise);
        }, MOTION_GAP, quick);
        a.sprite.place(x, y, 2);
        return;
      }
      let { x, y, s } = held ? a.hand : a;
      if (a.trip) {
        const { start, seconds, from } = a.trip;
        const t = smooth((kit.clock - start) / seconds);
        const to = a.stall === null || indoors ? a : { x: barn.x, y: barn.y + 13 * barn.sy, s: 0.52 * barn.sy };
        x = lerp(from.x, to.x, t);
        s = lerp(from.s, to.s, t);
        y = lerp(from.y, to.y, t) - Math.sin(t * Math.PI) * 28 * a.s;
      }
      const wet = ["pig", "piglet", "duck"].includes(a.kind);
      const hop = Math.sin(Math.PI * clamp(age / 0.38, 0, 1)) * (reduced ? 0.1 : 1);
      const dip = wet ? Math.sin(Math.PI * clamp((age - 0.36) / 0.48, 0, 1)) : 0;
      const swing = reduced ? 0 : Math.sin(age * 20) * Math.max(0, 1 - age / 1.1);
      const tilt = reduced ? 0 : dip * (a.kind === "duck" ? 1.27 : 0.23) - hop * 0.12;
      const blink = dip > 0.3 || blinking;
      const mouth = age < 0.7 && age % 0.34 < 0.22;
      const quick = [settled, indoors, blink, mouth, a.dirty, a.egg, a.milk, a.kind === "sheep" ? shorn.size : 0].join("/");
      const key = [quick, q(s, 500), q(sway, 4), q(hop, 20), q(dip, 20), q(swing, 9)].join("/");
      a.sprite.draw(key, (c) => {
        c.scale(baby ? -s : s, s);
        BarnArt.animal(c, { ...a, farm: settled, indoors, baby, shorn, hop, dip, tilt, swing, sway, blink, mouth });
      }, MOTION_GAP, quick);
      a.sprite.place(x, y, held ? 5 : a.trip ? 4 : 2);
      if (a.kind === "sheep" && settled && !indoors) {
        const working = tool && kit.clock < tool.until;
        const x = working ? tool.x : 64;
        const y = working ? tool.y : 36;
        clipper.show(shorn.size < BarnArt.locks.length || working);
        clipper.draw(Boolean(working), (c) => {
          c.scale(a.s, a.s);
          BarnArt.clippers(c, working);
        });
        clipper.place(a.x + x * a.s, a.y + y * a.s, 3);
      }
    }

    function hit(x, y) {
      if (song.active) return song.hit(x, y);
      const target = (a) => ({ id: a.kind, animal: a, x, y, stall: a.stall, carry: true });
      if (atBarn(x, y)) {
        if (indoors) return { id: "barn" };
        const occupant = animals.find((a) => a.stall !== null &&
          Math.abs(x - windowAt(a.stall).x) <= 50 * barn.sx && Math.abs(y - barn.y) <= Math.max(24, 67 * barn.sy));
        return occupant ? target(occupant) : { id: "barn" };
      }
      let best = null;
      let distance = Infinity;
      for (const a of animals) {
        if (a.stall !== null && !indoors) continue;
        const d = Math.hypot((x - a.x) / Math.max(30, 116 * a.s), (y - a.y) / Math.max(28, 82 * a.s));
        if (d < distance && d <= 1) {
          distance = d;
          best = target(a);
        }
      }
      return best;
    }

    function action(name) {
      if (name === "song" && !song.active) {
        rainEnds = 0;
        song.start(favorite);
        showSong(true);
      } else if (name === "rain" && !song.active) rain();
      else if (name === "done") song.stop();
      else if (name === "next") song.next();
    }

    function sleep() {
      song.stop();
      rainEnds = 0;
      open = openUntil = 0;
      tool = null;
      for (const a of animals) {
        a.trip = a.hand = null;
        a.splashed = true;
        a.start = -10;
      }
      for (const { source } of calls.values()) source?.stop();
      calls.clear();
    }

    // Give small wobbles the same tolerance as the existing animal taps.
    return PetKit.board({ ...options, dragSlop: options.touchLimits.maxDistance }, {
      build, layout, update, hit, action, sleep, grab, carry, drop,
      paint(c, w, h) {
        if (song.active) song.paint(c, w, h);
        else if (indoors) BarnArt.inside(c, w, h, animals, horizon, barn.insideScale, barn.tree);
        else BarnArt.pasture(c, w, h, animals, horizon, tree);
      },
      // Snow over the yard, or beyond the open doors. Santa waits for the song.
      festive() {
        const s = barn.insideScale;
        if (song.active) return {};
        if (!indoors) return { trees: [tree] };
        return {
          snow: { x: barn.x - 70 * s, y: horizon - 134 * s, w: 140 * s, h: 134 * s, scale: Math.min(1, s * 0.7), slow: 1.2 },
          trees: [{ x: barn.x + barn.tree.x * s, y: horizon + barn.tree.y * s, h: barn.tree.h * s, name: "outside the doors" }],
        };
      },
      quiet: () => song.active,
      render() {
        if (song.active) return song.render();
        if (!indoors) {
          const full = animals.every((a) => a.stall !== null);
          building.draw([q(open, 8), full].join("/"), (c) => {
            c.scale(barn.sx, barn.sy);
            BarnArt.stable(c, smooth(open), full);
          }, MOTION_GAP, String(full));
          building.place(barn.x, barn.y, 1);
        }
        for (const a of animals) renderAnimal(a, kit.reducedMotion());
      },
      tap(x, y, target) {
        if (song.active) song.tap(target);
        else if (target?.id === "barn") invite(x);
        else if (target?.animal && target.stall === target.animal.stall) play(target.animal, x, y);
      },
      debug: () => ({
        barn: { ...barn, open, indoors },
        animals: animals.map(({ kind, x, y, s, dirty, milk, egg, chick, stall, hand, trip }) => ({
          kind, ...(stall === null || indoors ? { x, y, s } : windowAt(stall)), dirty, milk, egg, chick,
          stall, held: hand?.mode === "carry", traveling: Boolean(trip),
        })),
        shorn: shorn.size, song: song.debug(), raining: rainEnds > kit.clock,
      }),
    });
  }

  return { create };
})();
