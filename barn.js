"use strict";

const Barn = (() => {
  const { TAU, q, clamp, MOTION_GAP } = PetKit;
  const kinds = ["cow", "hen", "sheep", "duck", "pig", "piglet"];
  const actions = ["Milk the cow", "Lay an egg or hatch a chick", "Shear the sheep",
    "Dive with the ducks", "Splash the pig in mud", "Splash the piglet in mud"];

  function create(options) {
    const { sound } = options;
    let kit, animals, clipper, song, horizon;
    let favorite = "pig";
    let rainEnds = 0, lastDrop = 0;
    let lastClip = -10;
    let tool = null;
    const calls = new Map();
    const shorn = new Set();

    function build(board) {
      kit = board;
      animals = kinds.map((kind, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "barn-touch";
        button.setAttribute("aria-label", actions[index]);
        // The whole stage gets normal touch and mouse input through
        // PetKit. These targets also support keyboard and screen readers.
        const a = { kind, button, sprite: kit.sprite("barn-" + kind), start: -10, dirty: false,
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
      const s = wide ? Math.min(w / 665, h / 378) : Math.min(w / 454, h / 572);
      horizon = h * (wide ? 0.23 : 0.255);
      // Keep the pigs together and the second pig small enough to
      // splosh alongside the first. The near animals stand a little lower.
      const places = wide ? [
        [0.17,0.397], [0.83,0.41], [0.5,0.39], [0.174,0.79], [0.517,0.78], [0.821,0.8],
      ] : [
        [0.25,0.355], [0.748,0.366], [0.264,0.596], [0.743,0.604], [0.279,0.83], [0.72,0.852],
      ];
      animals.forEach((a, i) => {
        const [x, y] = places[i];
        const scale = s * (a.kind === "piglet" ? 0.79 : a.kind === "sheep" ? 1.04 : 1);
        Object.assign(a, { x: w * x, y: h * y, s: scale });
        a.sprite.size(240 * scale + 4, 202 * scale + 4, 120 * scale + 2, 120 * scale + 2);
        const width = 200 * scale;
        const height = 132 * scale;
        Object.assign(a.button.style, { left: (a.x - width / 2) + "px", top: (a.y - height / 2) + "px",
          width: width + "px", height: height + "px" });
      });
      clipper.size(80 * s, 80 * s);
      tool = null;
      song.layout(w, h);
    }

    function showSong(on) {
      for (const a of animals) {
        a.sprite.show(!on);
        a.button.hidden = on;
      }
      clipper.show(false);
      kit.showButton("song", !on);
      kit.showButton("rain", !on);
      kit.showButton("done", on);
      kit.showButton("next", on);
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
      if (!a || song.active) return;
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
        if (a.kind === "pig" || a.kind === "piglet") burst(a, "pet-bubble", 4);
      }
      kit.note("wash");
    }

    function update(dt, clock) {
      if (song.active) {
        song.update();
        return;
      }
      if (rainEnds > clock && clock > lastDrop + 0.063 && !kit.reducedMotion()) {
        lastDrop = clock;
        kit.float("pet-drop", Math.random() * kit.width, -4,
          { rise: -kit.height * 1.06, drift: -30, size: clamp(kit.width / 38, 9, 23), ms: 690 });
      }
      if (shorn.size && clock - lastClip > 7) {
        shorn.clear();
        kit.note("regrow");
      }
      for (const a of animals) {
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
      const wet = ["pig", "piglet", "duck"].includes(a.kind);
      const hop = Math.sin(Math.PI * clamp(age / 0.38, 0, 1)) * (reduced ? 0.1 : 1);
      const dip = wet ? Math.sin(Math.PI * clamp((age - 0.36) / 0.48, 0, 1)) : 0;
      const swing = reduced ? 0 : Math.sin(age * 20) * Math.max(0, 1 - age / 1.1);
      const tilt = reduced ? 0 : dip * (a.kind === "duck" ? 1.27 : 0.23) - hop * 0.12;
      const sway = reduced ? 0 : Math.sin(a.phase + kit.clock * 2.7);
      const blink = dip > 0.3 || (kit.clock + a.phase) % 4.1 < 0.14;
      const mouth = age < 0.7 && age % 0.34 < 0.22;
      const quick = [blink, mouth, a.dirty, a.egg, a.milk, a.kind === "sheep" ? shorn.size : 0].join("/");
      const key = [quick, q(sway, 4), q(hop, 20), q(dip, 20), q(swing, 9)].join("/");
      a.sprite.draw(key, (c) => {
        c.scale(a.kind === "piglet" ? -a.s : a.s, a.s);
        BarnArt.animal(c, { ...a, farm: true, baby: a.kind === "piglet", shorn, hop, dip, tilt, swing, sway, blink, mouth });
      }, MOTION_GAP, quick);
      a.sprite.place(a.x, a.y, 2);
      if (a.kind === "sheep") {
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
      let best = null;
      let distance = Infinity;
      for (const a of animals) {
        const d = Math.hypot((x - a.x) / Math.max(30, 116 * a.s), (y - a.y) / Math.max(28, 82 * a.s));
        if (d < distance && d <= 1) {
          distance = d;
          best = { id: a.kind, animal: a, stroke: a.kind === "sheep" };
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
      tool = null;
      for (const a of animals) {
        a.splashed = true;
        a.start = -10;
      }
      for (const { source } of calls.values()) source?.stop();
      calls.clear();
    }

    return PetKit.board(options, {
      build, layout, update, hit, action, sleep,
      paint(c, w, h) {
        if (song.active) song.paint(c, w, h);
        else BarnArt.pasture(c, w, h, animals, horizon);
      },
      render() {
        if (song.active) song.render();
        else for (const a of animals) renderAnimal(a, kit.reducedMotion());
      },
      tap(x, y, target) {
        if (song.active) song.tap(target);
        else play(target?.animal, x, y);
      },
      stroke(x, y, target) {
        if (target?.id === "sheep" && !song.active) {
          favorite = "sheep";
          shear(target.animal, x, y, false);
        }
      },
      debug: () => ({
        animals: animals.map(({ kind, x, y, s, dirty, milk, egg, chick }) => ({ kind, x, y, s, dirty, milk, egg, chick })),
        shorn: shorn.size, song: song.debug(), raining: rainEnds > kit.clock,
      }),
    });
  }

  return { create };
})();
