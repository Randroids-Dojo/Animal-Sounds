"use strict";

// A palomino in a bed of wood shavings. Feed and groom in the stall,
// then saddle up and follow stars out in the meadow. Tap Sleep, or leave
// it alone, and it lies down for a nap until something wakes it.
const Horse = (() => {
  const { clamp, lerp, q, smooth, toward, TAU, MOTION_GAP } = PetKit;
  const rules = PetCare.KINDS.horse;
  const lines = PetTalk.LINES.horse;
  const icons = { hunger: "carrot", thirst: "water", coat: "brush", play: "ride" };
  const course = ["rail", "puddle", "rail", "puddle", "rainbow"];
  const IDLE_RIDE = 12;
  // Left alone this long (seconds) it naps. Lying down and getting up take
  // this long, and asleep a z floats up this often.
  const NAP_AFTER = 15;
  const LIE_FOR = 1.3;
  const RISE_FOR = 0.6;
  const SNORE_EVERY = 1.7;
  const lanes = [0.72, 0.28, 0.9, 0.50];
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function create(options) {
    const sound = options.sound;
    const talker = PetTalk.createTalker();
    const gameLines = PetTalk.game("horse");
    const pony = { x: 0, y: 0, face: 1, phase: 0, moving: false };
    let kit, care, look, geo, stallLabel;
    let shadow, body, bucket, rake, brush, prize, piles;
    let water, drinkingHead, rim, obstacle, stars;
    let tended = 0;
    let saved = 0;
    let nextWalk = 0;
    let nextBlink = 2.5;
    let nextHeart = 0;
    let happyUntil = 0;
    let greetUntil = 0;
    let neigh = null;
    let destination = null;
    let job = null;
    let tool = null;
    let game = null;
    let resultsUntil = 0;
    // tired: Sleep was tapped, and it lies down as soon as it can. lie: how
    // far down it is, 0 to 1.
    let tired = false;
    let asleep = false;
    let lie = 0;
    let nextSnore = 0;
    let touchedAt = 0;

    function tend(save = false) {
      const now = kit.now();
      PetCare.advance(care, now);
      look = PetCare.looks(care, now);
      tended = kit.clock;
      if (save) {
        kit.save(care);
        saved = kit.clock;
      }
    }

    function showNeeds() {
      const next = look.covered ? "scoop" : look.poops ? "cover" : null;
      kit.showButton("cover", next === "cover");
      kit.showButton("scoop", next === "scoop");
      // With nothing to clean up, it can be put to bed.
      const free = !next && !game && !resultsUntil;
      kit.showButton("sleep", free && !asleep);
      kit.showButton("wake", free && asleep);
      kit.showButton("drink", !game && !resultsUntil);
      kit.showButton("jump", Boolean(game));
      kit.showButton("done", Boolean(game));
      const busy = game || resultsUntil || job || tool || asleep || lie || kit.clock < happyUntil;
      const need = !busy && look.need;
      kit.think(icons[need] || null);
      kit.want(busy ? null : need ? PetCare.help("horse", need) : next);
    }

    function say(fact) {
      if (!kit.talking()) kit.say(lines[fact][0]);
    }

    function heart() {
      if (kit.clock < nextHeart) return;
      nextHeart = kit.clock + 0.25;
      const s = size();
      kit.float("pet-heart", pony.x + pony.face * 77 * s, pony.y - (163 - 60 * lie) * s, {
        size: clamp(s * 26, 19, 46), drift: (Math.random() - 0.5) * 56, rise: s * 59,
      });
    }

    function scatter(at, stars) {
      const unit = geo.prop;
      for (let i = -3; i <= 3; i++) {
        kit.float(stars ? "pet-star" : "pet-shaving", at.x, at.y - unit * 10, {
          drift: i * unit * 21, rise: (38 + Math.random() * 55) * unit,
          size: (stars ? 21 : 9) * unit, ms: 520 + Math.random() * 360,
        });
      }
    }

    // The foreground strip belongs to the tools and piles. Four lanes
    // keep them separately tappable even on the narrowest phone. Store
    // fractions, so a dirty stall can be turned sideways and back.
    function pilePoint(pile) {
      return { x: pile.x * geo.w, y: pile.y * geo.h };
    }

    function freeSpot(placed = care.poops, preferred = null) {
      const available = (x) => !placed.some((p) => p.x === x);
      const x = lanes.includes(preferred) && available(preferred) ? preferred : lanes.find(available);
      return { x, y: x > 0.8 || x < 0.4 ? 0.895 : 0.825 };
    }

    function placeWaiting() {
      // Repair a hand-edited or overlapping save without losing covers.
      const placed = [];
      for (const pile of care.poops) {
        Object.assign(pile, freeSpot(placed, pile.x));
        placed.push(pile);
      }
      while (care.poopsWaiting) {
        const spot = freeSpot();
        PetCare.placePoop(care, spot.x, spot.y);
      }
    }

    function pileAt(x, y) {
      const reach = Math.max(23, 42 * geo.prop);
      let best = null;
      let nearest = reach;
      for (const pile of care.poops) {
        const d = distance(pilePoint(pile), { x, y });
        if (d <= nearest) {
          best = pile;
          nearest = d;
        }
      }
      return best;
    }

    // The fork brings shavings on its first pass and lifts the pile on
    // the next. Commit each step at contact. If interrupted on the way
    // back, finish emptying the loaded fork before leaving the stall.
    function clean(pile, here = false) {
      if (game || tool || !pile || !care.poops.includes(pile)) return;
      tool = { pile, action: pile.covered ? "scoop" : "cover", start: kit.clock - (here ? 0.36 : 0), touched: false };
    }

    function putAway(cheer) {
      tool = null;
      if (!care.scooped) return;
      PetCare.trash(care, kit.now());
      tend(true);
      if (!cheer) return;
      sound.tip();
      kit.note("tip");
      if (!look.poops && !care.poopsWaiting) {
        kit.say(lines.tidy[0]);
        scatter(geo.tub, true);
        happyUntil = kit.clock + 1.4;
        heart();
      }
    }

    function cleanStep() {
      if (!tool || tool.action === "drag") return;
      const age = kit.clock - tool.start;
      if (!tool.touched && age >= 0.4) {
        const index = care.poops.indexOf(tool.pile);
        tool.touched = true;
        if (tool.action === "cover") {
          PetCare.cover(care, index);
          sound.cover();
          say("scoop");
        } else {
          PetCare.scoop(care, index);
          sound.scoop();
        }
        kit.note(tool.action);
        scatter(pilePoint(tool.pile), false);
        tend(true);
      }
      if (age >= 1.12) {
        const queued = tool.queued;
        putAway(true);
        if (queued) clean(queued);
      }
    }

    function askClean(pile, tappedPile = false) {
      if (!pile) return;
      if (!tool) return clean(pile);
      // Let a quick second tap on the pile request the next pass before
      // the shavings land. Repeated presses of Cover only ever cover.
      if (tool.action !== "drag" && (tappedPile || tool.touched)) tool.queued = pile;
    }

    // Lying down, its head is clear of the water trough.
    function faceClear() {
      if (pony.x + 150 * size() > geo.trough.x - 64 * geo.prop) pony.face = -1;
    }

    function lieDown() {
      tired = false;
      asleep = true;
      nextSnore = 0;
      faceClear();
      sound.sigh();
      kit.note("asleep");
    }

    function getUp() {
      if (asleep) kit.note("awake");
      tired = asleep = false;
    }

    function greet() {
      heart();
      if (kit.clock < greetUntil) return;
      neigh = sound.neigh();
      greetUntil = kit.clock + 1.85;
    }

    function careFor(name) {
      if (job) return;
      getUp();
      destination = null;
      // It gets to its feet first.
      job = { name, start: kit.clock + lie * RISE_FOR, beat: -1 };
      if (name === "drink") {
        job.start = null;
        destination = drinkSpot();
        greetUntil = 0;
      }
      if (name === "poop") {
        job.spot = freeSpot();
        pony.face = job.spot.x > 0.5 ? -1 : 1;
        destination = ground(job.spot.x * geo.w + pony.face * 83 * size(), geo.ground.bottom);
        job.start = null;
      }
    }

    // The horse stands beside the trough with its lip just under the
    // water. A foal takes a step closer than a full-grown horse.
    function drinkSpot() {
      return { x: geo.trough.x - 112 * size(), y: geo.trough.y + 41 * size() };
    }

    function splash(at, scale, count) {
      if (kit.reducedMotion()) return;
      for (let i = 0; i < count; i++) {
        const side = i % 2 ? 1 : -1;
        kit.float("pet-drop", at.x + side * 7 * scale, at.y, {
          drift: side * scale * (17 + i * 7), rise: (22 + 6 * i) * scale,
          size: (8 + i % 3 * 2) * scale, ms: 390 + i * 31,
        });
      }
    }

    function careStep() {
      if (!job) return;
      if (job.start === null) {
        if (destination) return;
        pony.face = job.name === "drink" ? 1 : job.spot.x > 0.5 ? -1 : 1;
        job.start = kit.clock;
      }
      const age = kit.clock - job.start;
      if (job.name === "drink") {
        const beat = Math.floor((age - 0.53) / 0.46);
        if (beat >= 0 && beat < 3 && beat !== job.beat) {
          job.beat = beat;
          sound.sip();
          splash(geo.trough, geo.prop, 4);
          kit.note("sip");
          if (beat === 2) {
            PetCare.relieve(care, "thirst", 1, kit.now());
            tend(true);
          }
        }
        if (age < 2.22) return;
        kit.note("drank");
        happyUntil = kit.clock + 1.4;
        heart();
        say("drank");
      } else if (job.name === "poop") {
        if (age < 0.8) return;
        if (!job.landed) {
          PetCare.placePoop(care, job.spot.x, job.spot.y);
          job.landed = care.poops[care.poops.length - 1];
          tend(true);
          kit.note("poop");
        }
        if (age < 1.22) return;
        sound.plop();
        say("pooped");
      } else {
        const feed = job.name === "feed";
        const beat = Math.floor(age / 0.44);
        if (beat < 4) {
          if (beat !== job.beat) {
            job.beat = beat;
            if (feed) sound.crunch();
            else sound.brush();
          }
          return;
        }
        PetCare.relieve(care, feed ? "hunger" : "coat", 1, kit.now());
        if (feed) PetCare.ate(care, kit.now());
        kit.note(feed ? "ate" : "brushed");
        say(feed ? "ate" : "brushed");
        happyUntil = kit.clock + 1.5;
        heart();
      }
      job = null;
      nextWalk = kit.clock + 8;
      tend(true);
    }

    // Ride is unhurried. A child can trot anywhere, keep collecting
    // stars, stop with the flag, or just let the horse come to rest.
    function startRide() {
      putAway(false);
      job = null;
      destination = null;
      resultsUntil = 0;
      getUp();
      lie = 0;
      game = { score: 0, last: kit.clock, next: kit.clock + 0.4, target: null, jump: null, rainbow: false, trail: 0 };
      kit.gameOn();
      showStars();
      kit.root.setAttribute("aria-label", "Tap or drag to ride to the stars. Jump the rails and splash in the puddles. Five stars make a rainbow.");
      layout(geo.w, geo.h);
      kit.repaint();
      kit.say(gameLines.start);
      kit.note("game start");
    }

    function finishRide(celebrate) {
      const { score } = game;
      game = null;
      destination = null;
      pony.moving = false;
      const isBest = score > care.best;
      care.best = Math.max(score, care.best);
      kit.showBest(care.best);
      kit.gameOver({ score, best: care.best, isBest, celebrate });
      kit.root.setAttribute("aria-label", stallLabel);
      layout(geo.w, geo.h);
      if (celebrate) {
        resultsUntil = kit.clock + 2.6;
        if (isBest) sound.best();
        kit.say(isBest ? gameLines.best : gameLines.end);
      }
      kit.note(`game over ${score}`);
      nextWalk = kit.clock + 10;
      tend(true);
      kit.repaint();
    }

    function showStars() {
      const count = game.score ? (game.score - 1) % course.length + 1 : 0;
      stars.forEach((star, i) => star.classList.toggle("lit", i < count));
    }

    function jump() {
      if (game.jump) return;
      game.jump = { start: kit.clock, duration: 0.62 };
      game.last = kit.clock;
      sound.jump();
      kit.note("jump");
    }

    function nextStar() {
      const { left, top, right, bottom } = geo.ground;
      const diagonal = Math.hypot(right - left, bottom - top);
      // Prefer a clear patch of grass to the side of or below the
      // rider. If space is tight, use the spot with the most clearance.
      const s = size();
      const r = 45 * geo.prop;
      let best = -Infinity;
      for (let i = 0; i < 40; i++) {
        const at = PetKit.spotIn(Math.random, geo.ground, pony.x, pony.y, diagonal * 0.4, diagonal);
        const gap = Math.max(at.y - pony.y, pony.y - 222 * s - at.y, Math.abs(at.x - pony.x) - 123 * s);
        if (gap > best) {
          best = gap;
          game.target = at;
        }
        if (gap > r) break;
      }
      const kind = course[game.score % course.length];
      const t = kind === "rail" ? 0.52 : 1;
      const span = distance(pony, game.target);
      game.feature = {
        kind, x: lerp(pony.x, game.target.x, t), y: lerp(pony.y, game.target.y, t),
        scale: kind === "rail" ? Math.min(geo.prop, span / 146) : geo.prop,
        reach: Math.min(span * 0.32, geo.speed * 0.25), crossed: false,
      };
      game.hint = kit.clock;
    }

    function rideStep() {
      if (game.jump && kit.clock - game.jump.start >= game.jump.duration) {
        game.jump = null;
        sound.land();
        kit.note("land");
      }
      if (game.rainbow && pony.moving && !kit.reducedMotion() && kit.clock > game.trail) {
        game.trail = kit.clock + 0.085;
        kit.float("pet-star", pony.x - pony.face * 96 * size(), pony.y - 23 * size(), {
          size: 19 * geo.prop, rise: 45 * size(), drift: -pony.face * 34 * size(), ms: 520,
        });
      }
      if (!game.listened && kit.clock - game.last > 4) {
        say("listening");
        game.listened = true;
      }
      if (kit.clock - game.last > IDLE_RIDE) {
        finishRide(true);
        return;
      }
      if (!game.target) {
        if (kit.clock >= game.next) nextStar();
        return;
      }
      if (kit.clock >= game.hint && !kit.reducedMotion()) {
        const d = 91 * geo.prop;
        kit.float("pet-ring", game.target.x, game.target.y, { size: d, rise: 0, ms: 1050 });
        game.hint = kit.clock + 1.45;
      }
      if (!pony.moving) return;
      const feature = game.feature;
      if (feature.kind === "rail" && !feature.crossed && distance(pony, feature) <= feature.reach) {
        feature.crossed = true;
        jump();
        kit.note("rail");
      }
      if (distance(pony, game.target) > geo.catchRadius) return;
      if (feature.kind === "puddle") {
        splash(game.target, geo.prop, 9);
        sound.splash();
        kit.note("splash");
      }
      game.score++;
      showStars();
      // The bonus lasts for two more stars, even if the child takes
      // time exploring the meadow in between.
      const rainbow = game.score >= course.length && game.score % course.length < 2;
      if (rainbow !== game.rainbow) {
        game.rainbow = rainbow;
        kit.repaint();
        if (rainbow) {
          sound.rainbow();
          kit.note("rainbow");
        }
      }
      game.last = kit.clock;
      kit.gameScore(game.score);
      sound.point(game.score);
      const word = gameLines.count[game.score - 1];
      if (word) kit.say(word);
      kit.note(`star ${game.score}`);
      scatter(game.target, true);
      game.target = null;
      game.feature = null;
      game.next = kit.clock + 0.55;
      PetCare.relieve(care, "play", 1, kit.now());
      PetCare.add(care, "thirst", 0.105);
      tend(true);
    }

    function ground(x, y) {
      const area = geo.ground;
      return { x: clamp(x, area.left, area.right), y: clamp(y, area.top, area.bottom) };
    }

    function steer(x, y) {
      if (job || resultsUntil) return;
      getUp();
      nextWalk = kit.clock + 9;
      if (game) {
        game.last = kit.clock;
        if (game.target && distance({ x, y }, game.target) < Math.max(26, 48 * geo.prop)) {
          destination = { ...game.target };
          return;
        }
      }
      destination = ground(x, y);
    }

    function walk(dt) {
      pony.moving = false;
      if (!destination || lie) return;
      const d = distance(destination, pony);
      const step = Math.min(d, geo.speed * dt * (game?.rainbow ? 1.38 : 1));
      if (Math.abs(destination.x - pony.x) > 3) pony.face = Math.sign(destination.x - pony.x);
      if (step > 0) {
        pony.moving = true;
        pony.x = lerp(pony.x, destination.x, step / d);
        pony.y = lerp(pony.y, destination.y, step / d);
        // Step the gait by distance, with a limit on very wide screens.
        const before = pony.phase;
        pony.phase += Math.min(dt * 17, TAU * step / (size() * 107));
        if (!game?.jump && Math.floor(before / Math.PI) !== Math.floor(pony.phase / Math.PI)) {
          sound.hoof(Math.sin(pony.phase) > 0);
        }
      }
      if (d <= step) destination = null;
    }

    function update(dt, clock) {
      if (clock - tended >= 1) tend(clock - saved >= 30);
      if (clock >= nextBlink + 0.16) nextBlink = clock + 2.8 + Math.random() * 3;
      if (resultsUntil && clock >= resultsUntil) {
        resultsUntil = 0;
        kit.gameDone();
      }
      lie = kit.reducedMotion() ? Number(asleep) : toward(lie, asleep ? 1 : 0, dt / (asleep ? LIE_FOR : RISE_FOR));
      if (asleep && lie === 1 && clock >= nextSnore) {
        nextSnore = clock + SNORE_EVERY;
        const s = size();
        kit.float("pet-z", pony.x + pony.face * 92 * s, pony.y - 104 * s, {
          drift: pony.face * 26, rise: 55, ms: 1800, size: Math.max(22, 29 * s),
        });
      }
      walk(dt);
      if (game) rideStep();
      else if (!resultsUntil) {
        cleanStep();
        careStep();
        if (tired && !job) lieDown();
        if (!asleep && !job && !tool && !destination && clock > happyUntil) {
          if (care.poopsWaiting) careFor("poop");
          else if (clock >= nextWalk && look.shows.thirst) careFor("drink");
          else if (clock - touchedAt > NAP_AFTER && !look.shows.thirst) lieDown();
          else if (clock >= nextWalk) {
            steer(Math.random() * geo.w, lerp(geo.ground.top, geo.ground.bottom, Math.random()));
            nextWalk += Math.random() * 6;
          }
        }
      }
      showNeeds();
    }

    function hit(x, y) {
      if (game) return { id: "ride", lead: true };
      if (resultsUntil) return { id: "results" };
      const pile = pileAt(x, y);
      if (pile) return { id: "pile", pile };
      const { tub, prop } = geo;
      if (x > tub.x - 43 * prop && x < tub.x + 62 * prop && y > tub.y - 90 * prop && y < tub.y + prop * 43) {
        return { id: "fork", carry: true };
      }
      const dx = pony.face * (x - pony.x) / size();
      const dy = (pony.y - y) / size();
      if ((dx > -100 && dx < 72 && dy > -5 && dy < 121 - 48 * lie) ||
          PetKit.insideEllipse(dx, dy, 64 + 30 * lie, 125 - 77 * lie, 70, 62)) return { id: "horse", stroke: true };
      return null;
    }

    function tap(x, y, target) {
      touchedAt = kit.clock;
      if (resultsUntil || game) return;
      if (target?.id === "pile") askClean(target.pile, true);
      else if (target?.id === "fork") askClean(care.poops.find((p) => p.covered) || care.poops[0]);
      else if (target?.id === "horse") {
        if (job) return;
        getUp();
        destination = null;
        nextWalk = kit.clock + 9;
        greet();
        if (!kit.talking()) {
          const facts = PetTalk.facts("horse", look, rules.order);
          facts.about.unshift({ key: "curious", lines: lines.curious });
          kit.say(PetTalk.next(talker, facts));
        }
      } else steer(x, y);
    }

    // Stroked while it sleeps, it sleeps on.
    function stroke(x, y, target, moved) {
      touchedAt = kit.clock;
      if (target?.id !== "horse" || job || game || resultsUntil) return;
      destination = null;
      nextWalk = kit.clock + 8;
      if (kit.clock >= happyUntil) {
        sound.brush();
        say("relaxed");
      }
      happyUntil = kit.clock + 1.3;
      PetCare.relieve(care, "coat", moved / (280 * size()), kit.now());
      heart();
    }

    function action(name) {
      touchedAt = kit.clock;
      if (game) {
        if (name === "done") finishRide(true);
        if (name === "jump") jump();
      } else if (!resultsUntil) {
        if (name === "game") startRide();
        if (name === "sleep") {
          tired = true;
          destination = null;
          say("relaxed");
        }
        if (name === "wake") {
          getUp();
          nextWalk = kit.clock + 9;
          greet();
        }
        if (name === "feed" || name === "brush" || name === "drink") careFor(name);
        if (name === "cover" || name === "scoop") askClean(care.poops.find((p) => p.covered === (name === "scoop")));
      }
      showNeeds();
    }

    function size() {
      return geo.scale * look.size;
    }

    function layout(w, h) {
      // Leave space for the ear tips, the rider's helmet, the score and
      // the grip band. The whole star, including its tails, is tappable.
      const prop = Math.min(w / 445, h / (game ? 370 : 293), game ? 1.38 : 1.9);
      const horizon = h * (game ? 0.32 : 0.38);
      const scale = game ? Math.min(w / 520, h / 498) : Math.min(w / 355, h / 430);
      // At a gallop the tip of the tail swings 156 units behind the
      // horse, including the first stride after changing direction.
      const side = 158 * scale * look.size;
      const badge = window.innerHeight <= 500 || window.innerWidth <= 390 ? 32 : 56;
      const top = game ? Math.max(horizon + 20 * prop, 266 * scale + badge)
        : Math.max(horizon + 28 * prop, 197 * scale + 11);
      const bottom = game ? h - prop * 54 : h * 0.703;
      const groundArea = { left: side, right: w - side, top, bottom: Math.max(top, bottom) };
      const home = { x: w * (game ? 0.5 : 0.428), y: game ? lerp(top, groundArea.bottom, 0.58) : h * 0.61 };
      const previous = geo;
      geo = {
        w, h, prop, scale, horizon, ground: groundArea, home,
        tub: { x: w * 0.115, y: h * 0.815 },
        trough: { x: w - 69 * prop, y: h * 0.683 - 41 * scale },
        catchRadius: Math.max(18, 31 * prop),
        speed: Math.max(w, h) * (game ? 0.62 : 0.35),
      };
      if (previous && previous.w !== w && game) {
        Object.assign(pony, ground(pony.x * w / previous.w, pony.y * h / previous.h));
      } else Object.assign(pony, ground(home.x, home.y));
      if (asleep) faceClear();
      destination = null;
      if (game && game.target) nextStar();
      if (!game) {
        const { x, y } = geo.trough;
        const width = 124 * prop;
        const height = Math.max(44, 82 * prop);
        Object.assign(kit.button("drink").style, {
          left: `${x + kit.root.clientLeft - width / 2}px`, top: `${y + kit.root.clientTop + prop * 20 - height / 2}px`,
          width: `${width}px`, height: `${height}px`,
        });
        if (job?.name === "drink") {
          if (job.start === null) destination = drinkSpot();
          else Object.assign(pony, drinkSpot());
        }
      }
      // Finish an interrupted walk to the right patch of bedding.
      if (job?.name === "poop" && job.start === null) {
        destination = ground(job.spot.x * w + pony.face * 83 * size(), bottom);
      }
      body.size(326 * scale + 4, 244 * scale + 4, 163 * scale + 2, 230 * scale + 2);
      shadow.size(232 * scale + 3, 32 * scale + 3);
      brush.size(75 * scale + 4, 71 * scale + 4);
      bucket.size(90 * prop + 4, 83 * prop + 4);
      for (const part of [water, rim]) part.size(133 * prop + 4, 91 * prop + 4, 66 * prop + 2, 28 * prop + 2);
      drinkingHead.size(164 * scale + 4, 213 * scale + 4, 2, 208 * scale + 2);
      obstacle.size(186 * prop + 4, 120 * prop + 4, 93 * prop + 2, 80 * prop + 2);
      rake.size(174 * prop + 4, 150 * prop + 4, 87 * prop + 2, 109 * prop + 2);
      for (const sprite of piles) sprite.size(83 * prop + 4, 62 * prop + 4);
      prize.size(94 * prop + 4, 106 * prop + 4);
    }

    function pose() {
      const clock = kit.clock;
      const moving = pony.moving;
      const still = kit.reducedMotion();
      const age = job?.start == null ? 0 : clock - job.start;
      const feed = job?.name === "feed";
      const drinking = job?.name === "drink";
      const drink = drinking ? smooth(age / 0.5) * (1 - smooth((age - 1.72) / 0.5)) : 0;
      const sip = drinking && age >= 0.53 && age < 1.91 ? (age - 0.53) % 0.46 / 0.46 : 0;
      const flight = game?.jump ? clamp((clock - game.jump.start) / game.jump.duration, 0, 1) : 0;
      const jump = 4 * flight * (1 - flight);
      const happy = !game && (clock < happyUntil || job?.name === "brush");
      const flick = still ? 0 : Math.sin(clock * 5) * 0.08;
      const pooping = job?.name === "poop" && job.start !== null;
      // The body goes down first and then the head, and up the other way.
      const rest = smooth((lie - 0.45) / 0.55);
      return {
        lie: smooth(lie / 0.75), rest,
        rider: Boolean(game), phase: pony.phase, stride: moving ? 1 : 0,
        jump, drink, sip, rainbow: Boolean(game?.rainbow),
        swish: still ? 0 : lie ? Math.sin(clock * 0.9) * 0.05 : Math.sin(clock * 2.6) * 0.11,
        breath: still ? 0 : Math.sin(clock * (lie ? 1.7 : 2.7)),
        dip: feed ? 0.45 + 0.18 * Math.sin(age * TAU / 0.44) : happy && !lie ? 0.44 : 0,
        lift: pooping ? Math.sin(clamp(age / 1.22, 0, 1) * Math.PI) : clock < greetUntil ? 0.55 : 0,
        ears: game ? "listen" : happy || rest > 0.4 ? "rest" : "curious", flick: lie ? 0 : flick,
        blink: clock >= nextBlink || happy || rest > 0.4 || pooping || (drink > 0.94 && sip < 0.55),
        girlBlink: clock >= nextBlink - 0.45 && clock < nextBlink - 0.29,
        chew: feed ? Math.sin(age * TAU / 0.22) : 0,
        carrot: feed ? 1 - Math.max(0, job.beat) / 4 : 0,
        dust: game ? 0 : clamp((look.levels.coat - 0.18) * 1.6, 0, 0.95),
      };
    }

    function drawHorse(p) {
      const s = size();
      const { x, y, face } = pony;
      const overWater = p.drink > 0;
      const quick = [face, p.rider, p.blink, p.girlBlink, p.stride, p.ears, p.carrot, p.rainbow, p.jump > 0, overWater].join("/");
      const key = [quick, q(s, 500), q(p.phase, 30), q(p.breath, 6), q(p.swish, 85), q(p.dip, 30),
        q(p.lift, 20), q(p.chew, 5), q(p.flick, 25), q(p.dust, 30), q(p.drink, 40), q(p.sip, 10), q(p.jump, 32),
        q(p.lie, 30), q(p.rest, 30)].join("/");
      const redrawn = body.draw(key, (c) => {
        c.scale(s * face, s);
        HorseArt.horse(c, p);
      }, MOTION_GAP, quick);
      const height = p.jump * Math.min(s * (kit.reducedMotion() ? 24 : 64), y - 222 * s - 5);
      body.place(x, y - height, 20);
      // The whole horse walks behind the trough. Only the lowered head
      // reaches over its far side, between the water and the front lip.
      drinkingHead.show(overWater);
      if (overWater) {
        // Follow the body's redraw clock so the jaw and neck move together.
        if (redrawn) drinkingHead.draw(key, (c) => {
          c.scale(s, s);
          c.translate(0, p.breath * 1.2);
          HorseArt.head(c, p);
        });
        drinkingHead.place(x, y, 24);
      }
      shadow.draw(`${q(s, 500)}/${q(p.jump, 10)}/${q(p.lie, 10)}`, (c) => {
        PetKit.ellipse(c, 0, 0, s * (93 - p.jump * 29 + p.lie * 21), s * 13);
        c.fillStyle = "rgba(102,60,52,0.19)";
        c.fill();
      });
      shadow.place(x, y, 10);
      if (look.need && !game) {
        const d = clamp(s * 45, 31, 76);
        const tx = x + face * 94 * s;
        const ty = y - 194 * s;
        // On very short screens the Ride button sits over the top
        // right. Float the thought over the withers there instead.
        const over = ty < d + 12 || (tx > geo.w - 145 && ty < d + 82);
        const above = Math.min(y - 141 * s, ty - 9);
        kit.thinkAt(over ? x - face * 36 * s : tx, over ? Math.max(d + 10, above) : ty, d);
      }
      const brushing = job?.name === "brush";
      brush.show(brushing);
      if (brushing) {
        const cycle = Math.sin((kit.clock - job.start) * TAU / 0.88);
        brush.draw(q(s, 500), (c) => {
          c.scale(s, s);
          c.rotate(-0.18);
          HorseArt.brush(c);
        });
        brush.place(x + face * (-20 + cycle * 29) * s, y - (91 + cycle * 11) * s, 48);
      }
    }

    function drawStall(sip) {
      const { tub, trough, prop, h } = geo;
      const thirsty = look.shows.thirst && !job && !tool;
      const shine = thirsty && !kit.reducedMotion() ? 0.5 + 0.5 * Math.sin(kit.clock * 4) : 0;
      water.draw(`${prop}/${q(sip, 12)}/${q(shine, 10)}`, (c) => {
        c.scale(prop, prop);
        HorseArt.trough(c, sip, shine);
      }, MOTION_GAP);
      rim.draw(prop, (c) => { c.scale(prop, prop); HorseArt.rim(c); });
      water.place(trough.x, trough.y, 22);
      rim.place(trough.x, trough.y, 26);
      bucket.draw(prop, (c) => {
        c.scale(prop, prop);
        HorseArt.tub(c);
      });
      bucket.place(tub.x, tub.y, 32);
      piles.forEach((sprite, index) => {
        const pile = care.poops[index];
        sprite.show(Boolean(pile));
        if (!pile) return;
        const at = pilePoint(pile);
        if (job?.landed === pile && !kit.reducedMotion()) {
          const t = clamp((kit.clock - job.start - 0.8) / 0.42, 0, 1);
          at.x = lerp(pony.x - pony.face * 69 * size(), at.x, t);
          at.y = lerp(pony.y - 68 * size(), at.y, t * t);
        }
        sprite.draw(`${prop}/${pile.covered}`, (c) => {
          c.scale(prop, prop);
          HorseArt.pile(c, pile.covered);
        });
        sprite.place(at.x, at.y, 30);
      });
      let x = tub.x + prop * 29;
      let y = tub.y + prop * 18;
      let angle = -0.25;
      let load = false;
      if (tool?.action === "drag") {
        x = clamp(tool.x, 0, geo.w);
        y = clamp(tool.y, 0, h);
        angle = x < geo.w / 2 ? 0.55 : -0.55;
      } else if (tool) {
        const age = kit.clock - tool.start;
        const reach = smooth(age / 0.4) - smooth((age - 0.54) / 0.49);
        const tip = smooth((age - 0.87) / 0.16);
        const at = pilePoint(tool.pile);
        x = lerp(x, at.x, reach) - 29 * prop * tip;
        y = lerp(y, at.y, reach) - (Math.sin(reach * Math.PI) * 46 + 44 * tip) * prop;
        angle = lerp(angle, -0.59, reach) + tip * 0.96;
        load = tool.action === "cover" ? !tool.touched : tool.touched && tip < 0.8;
        if (tool.action === "cover" && tool.touched) angle -= 0.2 * reach;
      } else if (care.poops.length && !kit.reducedMotion()) {
        y -= Math.max(0, Math.sin(kit.clock * 3)) ** 8 * prop * 8;
      }
      rake.draw(`${prop}/${q(angle, 30)}/${load}`, (c) => {
        c.scale(prop, prop);
        c.rotate(angle);
        HorseArt.fork(c, load);
      }, MOTION_GAP, String(load));
      rake.place(x, y, tool ? 65 : 33);
    }

    function render() {
      if (!geo) return;
      const p = pose();
      drawHorse(p);
      bucket.show(!game);
      water.show(!game);
      rim.show(!game);
      rake.show(!game);
      prize.show(Boolean(game?.target));
      obstacle.show(Boolean(game?.feature));
      if (!game) drawStall(p.sip);
      else {
        piles.forEach((one) => one.show(false));
        if (game.target) {
          const f = game.feature;
          obstacle.draw(`${f.kind}/${f.scale}`, (c) => {
            c.scale(f.scale, f.scale);
            HorseArt.feature(c, f.kind);
          });
          obstacle.place(f.x, f.y, f.kind === "puddle" ? 6 : 12);
          prize.draw(`${geo.prop}/${f.kind}`, (c) => {
            c.scale(geo.prop, geo.prop);
            HorseArt.prize(c, f.kind === "rainbow");
          });
          const bob = kit.reducedMotion() ? 0 : Math.sin(kit.clock * 4) * 3 * geo.prop;
          prize.place(game.target.x, game.target.y + bob, 40);
        }
      }
    }

    return PetKit.board(options, {
      build(board) {
        kit = board;
        stallLabel = kit.root.getAttribute("aria-label");
        const progress = document.createElement("span");
        progress.className = "horse-stars";
        stars = course.map(() => {
          const star = document.createElement("img");
          star.src = "images/pets/star.svg";
          star.alt = "";
          progress.append(star);
          return star;
        });
        kit.root.parentElement.querySelector(".pet-score").append(progress);
        care = PetCare.restore("horse", kit.load(), kit.now());
        look = PetCare.looks(care, kit.now());
        kit.showBest(care.best);
        shadow = kit.sprite("horse-shadow");
        body = kit.sprite("palomino");
        bucket = kit.sprite("muck-tub");
        water = kit.sprite("water-trough");
        drinkingHead = kit.sprite("drinking-head");
        rim = kit.sprite("trough-rim");
        obstacle = kit.sprite("course-feature");
        rake = kit.sprite("stall-fork");
        brush = kit.sprite("horse-brush");
        piles = Array.from({ length: rules.poops.most }, () => kit.sprite("stall-pile"));
        prize = kit.sprite("ride-star");
      },
      layout,
      paint: (c, w, h) => HorseArt.paint(c, w, h, geo.horizon, Boolean(game), game?.rainbow),
      festive: (w, h) => HorseArt.festive(w, h, geo.horizon, Boolean(game)),
      update, render, hit, tap, stroke, action,
      lead: (id, x, y) => steer(x, y),
      grab(id, x, y, target) {
        if (target.id !== "fork" || game || tool) return false;
        tool = { action: "drag", id, x, y };
        return true;
      },
      carry(id, x, y) {
        if (tool?.id === id) Object.assign(tool, { x, y });
      },
      drop(id, x, y, vx, vy, lifted) {
        if (tool?.id !== id) return;
        tool = null;
        if (lifted) clean(pileAt(x, y), true);
      },
      wake() {
        tend();
        if (care.scooped) putAway(false);
        placeWaiting();
        tend(true);
        nextWalk = kit.clock + 10;
        touchedAt = kit.clock;
        showNeeds();
      },
      sleep() {
        neigh?.stop();
        neigh = null;
        if (game) finishRide(false);
        resultsUntil = 0;
        kit.gameDone();
        putAway(false);
        destination = job = null;
        happyUntil = greetUntil = 0;
        pony.moving = false;
        // Put to bed, it is still asleep when they come back.
        asleep ||= tired;
        tired = false;
        lie = Number(asleep);
        tend(true);
      },
      debug: () => ({
        pony: { ...pony, size: geo ? size() : 0 }, care, look, job: job?.name || null,
        tool: tool?.action || null, tub: geo?.tub, trough: geo?.trough, prop: geo?.prop, ground: geo?.ground,
        piles: geo ? care.poops.map((one) => ({ ...pilePoint(one), covered: one.covered })) : [],
        game, resultsUntil, asleep, lie, pose: pose(),
      }),
    });
  }

  return { create };
})();
