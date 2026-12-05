"use strict";

// The House tab ("Put it here"): a toy house of four rooms where a child
// puts things away. house-game.js holds the rules and the rooms' layout,
// house-art.js draws everything, and app.js routes touches here and makes
// the sounds.
//
// Touches: a thing is picked up as soon as a finger moves on it, floats a
// little above the finger with a shadow where it would land, and the
// nearest home that takes it shows its outline. Let go near that home and
// it snaps in; anywhere else it eases back to where it came from. A tap
// picks a thing instead, then a tap on a lit home puts it there. Keys work
// the same way: focus a thing, Enter, then a home, Enter.
//
// Cheap to draw on the kiosk tablet, like the other tabs: the room is
// painted once per visit into one canvas, each thing is drawn once into a
// small canvas and only ever moved, and the animation loop runs only while
// something moves.
const HouseBoard = (() => {
  // The carried thing floats this far above the finger.
  const LIFT = 20;
  const PICK_MS = 90;
  const SNAP_MS = 140;
  const RETURN_MS = 180;
  const TRAVEL_MS = 320;
  const GRAB_MIN = 48;
  const GRAB_MARGIN = 6;
  const DROP_PAD = 14;
  const DROP_MIN = 64;
  // A lit home stays lit until the landing point is this far outside it.
  const KEEP_PAD = 16;
  const HINT_FIRST_MS = 6000;
  const HINT_EVERY_MS = 8000;
  const MISSES_FOR_HINT = 2;
  // A drop this close to where it started is not counted as a miss.
  const MISS_DISTANCE = 24;
  const HOME_SIZE = 56;
  const MARGIN = 6;
  const WASH_MS = 900;
  const RESET_HOLD_MS = 3000;
  // Held this long, the room's again button brings the room's mess back.
  const AGAIN_HOLD_MS = 1000;
  const AGAIN_SIZE = 48;
  const AGAIN_GLIDE_MS = 420;
  const SPRITE_DENSITY = 2;
  const ROOM_DENSITY = 1.5;

  const { ITEMS, TARGETS, PLACES, CARRY, SPARE, SPONGE } = HouseGame;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  function el(tag, className, attributes = {}) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }

  function inside(rect, x, y) {
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function grow(rect, pad, min = 0) {
    const width = Math.max(rect.right - rect.left + 2 * pad, min);
    const height = Math.max(rect.bottom - rect.top + 2 * pad, min);
    const cx = (rect.left + rect.right) / 2;
    const cy = (rect.top + rect.bottom) / 2;
    return { left: cx - width / 2, right: cx + width / 2, top: cy - height / 2, bottom: cy + height / 2 };
  }

  // options: screen (the tab's section), band() (the grip band's width),
  // dragSlop and touchLimits (as for puzzle pieces), sound: { pickup,
  // snap, miss, wipe, wash, pair, room, house, basket, step }, played()
  // (counts as play for screen time), reducedMotion(), load() (the saved
  // text or null) and save(text).
  function create(options) {
    const { screen, band, dragSlop, touchLimits, sound, played, reducedMotion } = options;
    const room = screen.querySelector(".house-room");
    const backdrop = screen.querySelector(".house-backdrop");
    const stageLayer = screen.querySelector(".house-stage");
    const keysLayer = screen.querySelector(".house-keys");
    const warm = screen.querySelector(".house-warm");
    const home = screen.querySelector(".house-home");
    const map = screen.querySelector(".house-map");
    const plan = screen.querySelector(".house-plan");
    const hall = screen.querySelector(".house-hall");
    const replayButton = screen.querySelector(".house-replay");
    const resetButton = screen.querySelector(".house-reset");
    const starsBox = screen.querySelector(".house-stars");
    const again = screen.querySelector(".house-again");
    const hallStars = screen.querySelector(".house-hall-stars");

    const loaded = (() => {
      try {
        return HouseGame.load(readSave());
      } catch (_) {
        return null;
      }
    })();
    let state = loaded || HouseGame.fresh(0, { seed: newSeed() });
    // A new house is saved as soon as it shows, so a reload brings back the
    // same mess.
    let unsaved = !loaded;
    {
      const density = Math.min(window.devicePixelRatio || 1, SPRITE_DENSITY);
      home.prepend(HouseArt.iconCanvas("home", 44, density));
      home.querySelector(".house-home-check").append(HouseArt.iconCanvas("check", 24, density));
      again.prepend(HouseArt.iconCanvas("replay", 34, density));
    }
    let active = false;
    let stage = "portrait";
    let roomId = null;
    let geometry = null;
    let laidOut = { width: 0, height: 0 };
    let origin = { left: 0, top: 0, width: 0, height: 0 };
    let roomDensity = ROOM_DENSITY;
    // What is drawn in the room now, by id: things, the sponge, the spare
    // basket ("spare") and the parts drawn over what is in them.
    const things = new Map();
    const parts = new Map();
    const crumbs = new Map();
    // Where a carried or picked thing could go, by who is showing them (a
    // finger's pointer id, or "pick" for a thing picked by a tap or a key).
    const spots = new Map();
    let carryShown = false;
    let spareHinted = false;
    // Fingers: contacts that may become a carry or a tap, and the carry.
    const candidates = new Map();
    // Fingers carrying things, by pointer: several at once, like the puzzle.
    const drags = new Map();
    let selected = null;
    const misses = new Map();
    // Motion: things gliding on their own.
    const tweens = new Map();
    let frame = null;
    let timers = new Set();
    let hintTimer = null;
    let lastActivity = 0;
    const frameTimes = [];
    // For checks: what happened, in order.
    const log = [];
    // When the timer's current stretch began (performance.now), while the
    // house is being tidied and the tab is open and awake.
    let timerSince = null;

    function note(type, detail = {}) {
      log.push({ type, t: performance.now(), ...detail });
      if (log.length > 200) log.shift();
    }

    // A new mess's seed: where everything starts in it.
    function newSeed() {
      return Math.floor((options.random || Math.random)() * 0x100000000) >>> 0;
    }

    function readSave() {
      try {
        return options.load();
      } catch (_) {
        return null;
      }
    }

    // ---------- The timer ----------

    function elapsedNow() {
      return state.elapsed + (timerSince === null ? 0 : performance.now() - timerSince);
    }

    // Adds the running stretch to the saved time.
    function foldTimer() {
      if (timerSince === null) return;
      const now = performance.now();
      state = { ...state, elapsed: Math.min(state.elapsed + now - timerSince, HouseGame.MAX_ELAPSED_MS) };
      timerSince = now;
    }

    // Runs only between the first thing put away and the last, while the
    // tab is showing and awake.
    function syncTimer() {
      const running = active && state.started && !state.done;
      if (running && timerSince === null) timerSince = performance.now();
      else if (!running && timerSince !== null) {
        foldTimer();
        timerSince = null;
      }
    }

    function clockText(ms) {
      const seconds = Math.round(ms / 1000);
      return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    }

    function persist() {
      foldTimer();
      try {
        options.save(HouseGame.serialize(state));
      } catch (_) { /* Play goes on for this visit. */ }
      note("save");
    }

    function later(fn, ms) {
      const timer = setTimeout(() => {
        timers.delete(timer);
        fn();
      }, ms);
      timers.add(timer);
      return timer;
    }

    function clearTimers() {
      timers.forEach((timer) => clearTimeout(timer));
      timers = new Set();
    }

    // ---------- Geometry ----------

    function measure(rect = screen.getBoundingClientRect()) {
      origin = rect;
      const edge = band();
      // The room keeps clear of the grip band on every side.
      const insetLeft = Math.max(0, edge - rect.left) + MARGIN;
      const insetRight = Math.max(0, rect.right - (window.innerWidth - edge)) + MARGIN;
      const insetTop = Math.max(0, edge - rect.top) + MARGIN;
      const insetBottom = Math.max(0, rect.bottom - (window.innerHeight - edge)) + MARGIN;
      const innerW = rect.width - insetLeft - insetRight;
      const innerH = rect.height - insetTop - insetBottom;
      if (innerW <= 0 || innerH <= 0) return null;
      stage = HouseGame.stageFor(innerW, innerH);
      const size = HouseGame.STAGES[stage];
      const scale = Math.min(innerW / size.width, innerH / size.height);
      return {
        width: rect.width,
        height: rect.height,
        scale,
        left: insetLeft + (innerW - size.width * scale) / 2,
        top: insetTop + (innerH - size.height * scale) / 2,
        inner: { left: insetLeft, top: insetTop, right: insetLeft + innerW, bottom: insetTop + innerH },
        floor: size.floor,
      };
    }

    const toLocal = (x, y) => ({ x: geometry.left + x * geometry.scale, y: geometry.top + y * geometry.scale });
    const toStage = (x, y) => ({ x: (x - geometry.left) / geometry.scale, y: (y - geometry.top) / geometry.scale });
    const places = () => PLACES[roomId][stage];

    function stageRect([left, top, width, height]) {
      const a = toLocal(left, top);
      return { left: a.x, top: a.y, right: a.x + width * geometry.scale, bottom: a.y + height * geometry.scale };
    }

    function zOf(stageY, layer) {
      return 10 + Math.round(stageY) * 4 + layer;
    }

    // ---------- Where things are ----------

    function carryFoot() {
      return places().carry;
    }

    function spareFoot(spot = state.spare) {
      return PLACES.living[stage].spare[spot];
    }

    function frontBottom(targetId) {
      if (targetId === CARRY) return carryFoot()[1];
      if (targetId === SPARE) return spareFoot()[1];
      const place = PLACES[TARGETS[targetId].room][stage].targets[targetId];
      return place?.front ? place.front[1] + place.front[3] : null;
    }

    // Where a thing rests now, in stage units, and how it looks there.
    function restingPlace(id) {
      if (id === SPONGE.id) {
        const [x, y] = places().sponge;
        return { x, y, look: "rest", z: zOf(y, 3) };
      }
      const at = state.place[id];
      if (!at) {
        const [x, y] = HouseGame.startOf(state, id, stage);
        return { x, y, look: "rest", z: zOf(y, 3) };
      }
      const spot = HouseGame.arrangement(state, at.at, stage, roomId)[id];
      return { ...spot, z: placedZ(at.at, spot) };
    }

    // Things in a home are drawn with the home: behind its front if it has
    // one, and nested bowls each in front of the bowl around them.
    function placedZ(targetId, spot) {
      return zOf(frontBottom(targetId) ?? spot.base ?? spot.y, 1) + (spot.order || 0);
    }

    // Whether a thing is drawn in this room. The carry basket's things show
    // in the room they are going to, and in the room they came from while
    // the basket is there.
    function shownHere(id) {
      const at = state.place[id];
      if (!at) return ITEMS[id].room === roomId;
      if (at.at === CARRY) return carryShown && (ITEMS[id].to === roomId || ITEMS[id].room === roomId);
      return TARGETS[at.at].room === roomId;
    }

    function carried(id) {
      for (const drag of drags.values()) if (drag.id === id) return true;
      return false;
    }

    function canMove(id) {
      if (!roomId) return false;
      if (id === SPONGE.id) return roomId === "kitchen" && !state.crumbs;
      if (id === "spare") return roomId === "living" && state.tidies > 0;
      return shownHere(id) && HouseGame.movable(state, id, roomId);
    }

    // The homes a carried thing can go to now, each with the rectangle a
    // drop must land in (local px) and where the thing would sit.
    function homesOf(id) {
      if (id === "spare") {
        const other = state.spare === "wall" ? "rug" : "wall";
        const [x, y] = spareFoot(other);
        return [{ id: `spot:${other}`, hit: stageRect([x - 100, y - 170, 200, 200]), x, y, look: "rest" }];
      }
      if (id === SPONGE.id) return [];
      return HouseGame.homesFor(state, id, roomId).filter((targetId) => targetId !== SPARE || !carried("spare")).map((targetId) => {
        let box;
        if (targetId === CARRY) {
          const [x, y] = carryFoot();
          box = [x - 98, y - 190, 196, 200];
        } else if (targetId === SPARE) {
          const [x, y] = spareFoot();
          box = [x - 90, y - 160, 180, 176];
        } else box = places().targets[targetId].hit;
        const spot = HouseGame.arrangement(state, targetId, stage, roomId, id)[id];
        return { id: targetId, hit: stageRect(box), ...spot };
      });
    }

    // Every place a thing might be dropped in this room, taking it or not,
    // so a drop on a wrong or full one counts as a miss.
    function anyTargetAt(x, y) {
      const list = Object.entries(places().targets || {}).map(([id, place]) => ({ id, hit: stageRect(place.hit) }));
      if (carryShown) {
        const [cx, cy] = carryFoot();
        list.push({ id: CARRY, hit: stageRect([cx - 98, cy - 190, 196, 200]) });
      }
      return list.find((entry) => inside(grow(entry.hit, DROP_PAD, DROP_MIN), x, y))?.id || null;
    }

    // The home a landing point picks: the nearest one it is on, and the one
    // already lit for as long as the point stays near it.
    function pickHome(homes, x, y, current) {
      if (current) {
        const kept = homes.find((home) => home.id === current);
        if (kept && inside(grow(kept.hit, DROP_PAD + KEEP_PAD, DROP_MIN + 2 * KEEP_PAD), x, y)) return kept.id;
      }
      let best = null;
      let bestDistance = Infinity;
      homes.forEach((home) => {
        const area = grow(home.hit, DROP_PAD, DROP_MIN);
        if (!inside(area, x, y)) return;
        const distance = Math.hypot(x - (area.left + area.right) / 2, y - (area.top + area.bottom) / 2);
        if (distance < bestDistance) {
          best = home.id;
          bestDistance = distance;
        }
      });
      return best;
    }

    // ---------- Drawing ----------

    const spriteCache = new Map();

    function spriteFor(id, look) {
      const key = `${id}:${look}:${geometry.scale}`;
      if (!spriteCache.has(key)) {
        const thing = HouseGame.item(id);
        const size = thing.size[look] || thing.size.rest;
        spriteCache.set(key, HouseArt.itemCanvas(id, look, size, geometry.scale, Math.min(window.devicePixelRatio || 1, SPRITE_DENSITY)));
      }
      return spriteCache.get(key);
    }

    function silhouetteFor(id, look) {
      const key = `ghost:${id}:${look}:${geometry.scale}`;
      if (!spriteCache.has(key)) {
        const thing = HouseGame.item(id);
        const size = thing.size[look] || thing.size.rest;
        spriteCache.set(key, HouseArt.silhouetteCanvas(id, look, size, geometry.scale, Math.min(window.devicePixelRatio || 1, SPRITE_DENSITY)));
      }
      return cloneCanvas(spriteCache.get(key));
    }

    function cloneCanvas(source) {
      const canvas = document.createElement("canvas");
      canvas.width = source.width;
      canvas.height = source.height;
      canvas.style.cssText = source.style.cssText;
      canvas.setAttribute("aria-hidden", "true");
      canvas.getContext("2d").drawImage(source, 0, 0);
      return canvas;
    }

    function partSprite(name, size, seed) {
      const key = `part:${name}:${size}:${seed}:${geometry.scale}`;
      if (!spriteCache.has(key)) {
        spriteCache.set(key, HouseArt.partCanvas(name, size, geometry.scale, Math.min(window.devicePixelRatio || 1, SPRITE_DENSITY), seed));
      }
      return cloneCanvas(spriteCache.get(key));
    }

    function writePosition(entry) {
      const x = Math.round(entry.x * 100) / 100;
      const y = Math.round(entry.y * 100) / 100;
      if (x === entry.shownX && y === entry.shownY) return;
      entry.shownX = x;
      entry.shownY = y;
      entry.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }

    function setLook(entry, look) {
      if (entry.look === look) return;
      entry.look = look;
      entry.art.replaceChildren(entry.id === "spare" ? partSprite("spare-front") : spriteFor(entry.id, look));
    }

    function makeThing(id) {
      const thing = HouseGame.item(id);
      const element = el("button", "house-thing", { type: "button", "aria-label": thing.name, "data-id": id });
      const shadow = el("span", "house-thing-shadow");
      const art = el("span", "house-thing-art");
      element.append(shadow, art);
      const entry = { id, el: element, art, shadow, look: null, x: 0, y: 0, shownX: NaN, shownY: NaN };
      const size = thing.size.rest;
      shadow.style.width = `${size[0] * geometry.scale * 0.8}px`;
      shadow.style.height = `${Math.max(6, size[0] * geometry.scale * 0.16)}px`;
      element.addEventListener("click", (event) => keyActivate(event, id));
      return entry;
    }

    function placeThing(entry, place) {
      const local = toLocal(place.x, place.y);
      entry.x = local.x;
      entry.y = local.y;
      entry.el.style.zIndex = String(place.z);
      setLook(entry, place.look);
      writePosition(entry);
    }

    function refreshAccess(entry) {
      const movable = canMove(entry.id);
      entry.el.tabIndex = movable && !drags.size ? 0 : -1;
      entry.el.setAttribute("aria-disabled", String(!movable));
      entry.el.classList.toggle("loose", movable);
    }

    // A part drawn over what is in a basket or a bin, or a basket's back.
    function makePart(name, stageX, stageY, z, { size, className = "", seed = 1 } = {}) {
      const element = el("div", `house-part ${className}`.trim(), { "aria-hidden": "true" });
      element.append(partSprite(name, size, seed));
      const local = toLocal(stageX, stageY);
      element.style.transform = `translate3d(${local.x}px, ${local.y}px, 0)`;
      element.style.zIndex = String(z);
      stageLayer.append(element);
      return element;
    }

    function buildParts() {
      parts.forEach((part) => part.remove());
      parts.clear();
      const placesHere = places();
      Object.entries(placesHere.targets || {}).forEach(([targetId, place]) => {
        if (!place.front) return;
        const [x, y, w, h] = place.front;
        const name = { "living.bin": "bin-front", "laundry.hamper": "hamper-front", "laundry.tray": "sock-front", "playroom.blocks": "blocks-front", "playroom.balls": "balls-front" }[targetId];
        parts.set(targetId, makePart(name, x + w / 2, y + h, zOf(y + h, 2), { size: [w, h] }));
        if (targetId === "living.bin") {
          const lid = makePart("bin-lid", x + w / 2, y + 24, zOf(y + h, 0) - 1, { size: [w * 0.86, 62], className: "house-lid" });
          parts.set("lid", lid);
        }
      });
      if (carryShown) {
        const [x, y] = carryFoot();
        parts.set("carry-back", makePart("carry-back", x, y, zOf(y, 0)));
        parts.set("carry-front", makePart("carry-front", x, y, zOf(y, 2)));
      }
    }

    function buildSpare() {
      if (roomId !== "living" || state.tidies < 1) return;
      const [x, y] = spareFoot();
      const back = makePart("spare-back", 0, 0, zOf(y, 0));
      const element = el("button", "house-thing house-spare", { type: "button", "aria-label": "Toy basket", "data-id": "spare" });
      const shadow = el("span", "house-thing-shadow");
      const art = el("span", "house-thing-art");
      element.append(shadow, art);
      element.addEventListener("click", (event) => keyActivate(event, "spare"));
      const entry = { id: "spare", el: element, art, shadow, back, look: null, x: 0, y: 0, shownX: NaN, shownY: NaN };
      shadow.style.width = `${150 * geometry.scale * 0.8}px`;
      shadow.style.height = `${18 * geometry.scale}px`;
      setLook(entry, "rest");
      const local = toLocal(x, y);
      entry.x = local.x;
      entry.y = local.y;
      element.style.zIndex = String(zOf(y, 2));
      stageLayer.append(element);
      things.set("spare", entry);
      writeSpare(entry);
    }

    // The spare basket's back and what is in it follow its front.
    function writeSpare(entry) {
      writePosition(entry);
      entry.back.style.transform = `translate3d(${entry.x}px, ${entry.y}px, 0)`;
      const foot = toLocal(...spareFoot());
      const dx = entry.x - foot.x;
      const dy = entry.y - foot.y;
      HouseGame.occupants(state, SPARE).forEach((id) => {
        const thing = things.get(id);
        if (!thing || tweens.has(id) || carried(id)) return;
        const place = restingPlace(id);
        const local = toLocal(place.x, place.y);
        thing.x = local.x + dx;
        thing.y = local.y + dy;
        writePosition(thing);
      });
    }

    function buildCrumbs() {
      crumbs.forEach((crumb) => crumb.el.remove());
      crumbs.clear();
      if (roomId !== "kitchen" || state.crumbs) return;
      places().crumbs.patches.forEach(([x, y], index) => {
        if (wiped.has(index)) return;
        const element = makePart("crumbs", x, y + 10, zOf(places().crumbs.hit[1], 1), { className: "house-crumbs", seed: index + 3 });
        crumbs.set(index, { el: element, x, y });
      });
    }
    // Patches wiped this visit, before the whole table is clean.
    let wiped = new Set();

    function paintBackdrop() {
      const density = Math.min(window.devicePixelRatio || 1, roomDensity);
      Object.assign(backdrop.style, { width: `${geometry.width}px`, height: `${geometry.height}px` });
      HouseArt.paintRoom(backdrop, roomId, {
        width: geometry.width,
        height: geometry.height,
        density,
        scale: geometry.scale,
        left: geometry.left,
        top: geometry.top,
        floor: geometry.floor,
      }, places(), state.done);
    }

    function placeHome() {
      const { inner } = geometry;
      Object.assign(home.style, { left: `${inner.left}px`, top: `${inner.top}px`, width: `${HOME_SIZE}px`, height: `${HOME_SIZE}px` });
      home.classList.toggle("ready", HouseGame.roomReady(state, roomId));
      // Under the map button when the room leaves a margin beside it (wide
      // screens), so it covers none of the room; beside it otherwise.
      const below = geometry.left - inner.left >= AGAIN_SIZE + 6 && inner.bottom - inner.top >= HOME_SIZE + AGAIN_SIZE + 20;
      Object.assign(again.style, {
        left: `${below ? inner.left + (HOME_SIZE - AGAIN_SIZE) / 2 : inner.left + HOME_SIZE + 10}px`,
        top: `${below ? inner.top + HOME_SIZE + 12 : inner.top + (HOME_SIZE - AGAIN_SIZE) / 2}px`,
        width: `${AGAIN_SIZE}px`,
        height: `${AGAIN_SIZE}px`,
      });
      updateAgain();
    }

    // The again button shows in a room with something to bring back, while
    // the house is being tidied.
    function updateAgain() {
      const shown = Boolean(active && roomId && geometry && HouseGame.resetRoom(state, roomId));
      if (!shown) stopAgain();
      again.hidden = !shown;
    }

    // Lays the room out for the screen as it is now.
    function buildRoom() {
      rememberFocus();
      const measured = measure();
      if (!measured) return false;
      geometry = measured;
      laidOut = { width: geometry.width, height: geometry.height };
      if (spriteCache.size > 120) spriteCache.clear();
      tweens.clear();
      stageLayer.replaceChildren();
      keysLayer.replaceChildren();
      things.clear();
      parts.clear();
      crumbs.clear();
      spots.clear();
      paintBackdrop();
      buildParts();
      buildCrumbs();
      buildSpare();
      const ids = HouseGame.ITEM_IDS.filter(shownHere);
      if (roomId === "kitchen") ids.push(SPONGE.id);
      ids.forEach((id) => {
        const entry = makeThing(id);
        things.set(id, entry);
        stageLayer.append(entry.el);
        placeThing(entry, restingPlace(id));
      });
      const spare = things.get("spare");
      if (spare) writeSpare(spare);
      things.forEach(refreshAccess);
      placeHome();
      restoreFocus();
      return true;
    }

    // ---------- Views ----------

    function showRoom(id, { quiet = false } = {}) {
      cancelAll();
      roomId = id;
      state = { ...state, view: id };
      map.hidden = true;
      room.hidden = false;
      carryShown = HouseGame.carryUseful(state, id);
      wiped = new Set();
      misses.clear();
      if (!buildRoom()) return;
      if (!quiet) persist();
      note("room", { room: id });
      // The next thing to do gives one gentle wiggle, without a hint.
      later(() => {
        const next = HouseGame.hint(state, roomId);
        if (next.item && things.get(next.item)) wiggle(things.get(next.item), 1);
        else if (roomId === "living" && state.tidies > 0 && !spareHinted && state.done) hintSpare();
      }, 500);
      if (!reducedMotion()) {
        backdrop.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
      }
      scheduleHint();
    }

    function showMap({ quiet = false } = {}) {
      cancelAll();
      focusAfterBuild = null;
      roomId = null;
      state = { ...state, view: "map" };
      room.hidden = true;
      map.hidden = false;
      buildMap();
      if (!quiet) persist();
      note("map");
      scheduleHint();
    }

    function buildMap() {
      plan.querySelectorAll(".outlined").forEach((element) => element.classList.remove("outlined"));
      replayButton.classList.remove("outlined");
      const density = Math.min(window.devicePixelRatio || 1, SPRITE_DENSITY);
      const carried = HouseGame.carried(state);
      plan.querySelectorAll(".house-tile").forEach((tile) => {
        const id = tile.dataset.room;
        const ready = HouseGame.roomReady(state, id);
        tile.classList.toggle("ready", ready);
        tile.classList.toggle("cozy", state.done);
        tile.setAttribute("aria-label", `${HouseGame.ROOM_NAMES[id]}${ready ? ", tidy" : ""}`);
        // As large as the tile allows, leaving room for its check and badges.
        const size = Math.max(40, Math.min(tile.clientWidth * 0.86, tile.clientHeight * 0.6));
        const picture = tile.querySelector(".house-tile-picture");
        picture.replaceChildren(HouseArt.iconCanvas(id, size, density));
        const check = tile.querySelector(".house-tile-check");
        check.replaceChildren(HouseArt.iconCanvas("check", 34, density));
        check.hidden = !ready;
        const badges = tile.querySelector(".house-tile-badges");
        badges.replaceChildren(...carried.filter((thing) => ITEMS[thing].to === id).map((thing) => {
          const badge = el("span", "house-badge");
          badge.append(HouseArt.itemIcon(thing, 40, density));
          return badge;
        }));
      });
      const basket = hall.querySelector(".house-hall-basket");
      basket.hidden = carried.length === 0;
      if (carried.length) {
        basket.replaceChildren(HouseArt.iconCanvas("basket", 64, density), ...carried.map((thing) => {
          const badge = el("span", "house-badge");
          badge.append(HouseArt.itemIcon(thing, 34, density));
          return badge;
        }));
      }
      // A finished house shows its stars and its time in the hall.
      const result = state.done ? state.result : null;
      hallStars.hidden = !result;
      if (result) {
        hallStars.querySelectorAll(".house-star").forEach((star, index) => star.classList.toggle("earned", index < result.stars));
        hallStars.querySelector(".house-time").textContent = clockText(result.ms);
        hallStars.setAttribute("aria-label", `${result.stars} ${result.stars === 1 ? "star" : "stars"}, ${clockText(result.ms)}`);
      }
      replayButton.hidden = !state.done;
      if (!replayButton.firstChild) replayButton.append(HouseArt.iconCanvas("replay", 52, density));
      resetButton.hidden = state.done || !Object.keys(state.place).length && !state.crumbs;
      if (!resetButton.querySelector("canvas")) resetButton.prepend(HouseArt.iconCanvas("replay", 26, density));
      map.classList.toggle("cozy", state.done);
    }

    // ---------- Motion ----------

    function wake() {
      if (!active || frame !== null) return;
      frame = requestAnimationFrame(tick);
    }

    let lastTick = null;
    function tick(now) {
      frame = null;
      if (!active) return;
      if (lastTick !== null && drags.size) {
        frameTimes.push(now - lastTick);
        if (frameTimes.length > 90) frameTimes.shift();
        // Frames slipping while carrying: paint rooms at 1x from now on.
        if (roomDensity > 1 && frameTimes.length >= 60 && frameTimes.filter((ms) => ms > 34).length > 12) {
          roomDensity = 1;
          note("density", { density: 1 });
        }
      }
      lastTick = now;
      tweens.forEach((tween, id) => {
        const entry = things.get(id);
        if (!entry) {
          tweens.delete(id);
          return;
        }
        const t = tween.duration ? clamp((now - tween.start) / tween.duration, 0, 1) : 1;
        const eased = tween.ease(t);
        entry.x = lerp(tween.fromX, tween.toX, eased);
        entry.y = lerp(tween.fromY, tween.toY, eased);
        if (id === "spare") writeSpare(entry);
        else writePosition(entry);
        if (t >= 1) {
          tweens.delete(id);
          tween.done?.();
        }
      });
      drags.forEach((drag) => {
        const entry = things.get(drag.id);
        if (entry && !tweens.has(drag.id)) {
          entry.x = drag.x;
          entry.y = drag.y - LIFT;
          if (drag.id === "spare") writeSpare(entry);
          else writePosition(entry);
        }
        positionDropShadow(drag);
      });
      if (drags.size || tweens.size) frame = requestAnimationFrame(tick);
      else lastTick = null;
    }

    function tween(id, toX, toY, duration, ease, done) {
      const entry = things.get(id);
      if (!entry) return;
      const instant = reducedMotion() || !active;
      tweens.set(id, { fromX: entry.x, fromY: entry.y, toX, toY, start: performance.now(), duration: instant ? 0 : duration, ease, done });
      if (instant) {
        // Finish at once, with a short fade in place of the travel.
        tweens.delete(id);
        entry.x = toX;
        entry.y = toY;
        if (id === "spare") writeSpare(entry);
        else writePosition(entry);
        if (active && reducedMotion()) entry.art.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 160 });
        done?.();
        return;
      }
      wake();
    }

    function wiggle(entry, times = 2) {
      if (!entry || !active) return;
      note("wiggle", { id: entry.id });
      if (reducedMotion()) {
        entry.el.classList.remove("outlined");
        void entry.el.offsetWidth;
        entry.el.classList.add("outlined");
        later(() => entry.el.classList.remove("outlined"), 900);
        return;
      }
      entry.art.animate([
        { transform: "none" },
        { transform: "translateY(-6px) rotate(-9deg)", offset: 0.2 },
        { transform: "translateY(-6px) rotate(8deg)", offset: 0.45 },
        { transform: "rotate(-4deg)", offset: 0.7 },
        { transform: "none" },
      ], { duration: 760, iterations: times, easing: "ease-in-out" });
    }

    // One soft glow over a place, once.
    function pulse(rect, { round = false } = {}) {
      if (!active) return;
      note("pulse", { rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom } });
      const glow = el("div", `house-pulse${round ? " round" : ""}`, { "aria-hidden": "true" });
      Object.assign(glow.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.right - rect.left}px`,
        height: `${rect.bottom - rect.top}px`,
      });
      stageLayer.append(glow);
      const animation = glow.animate(
        reducedMotion() ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
          : [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.35, offset: 0.55 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }],
        { duration: 1600, easing: "ease-in-out" },
      );
      animation.onfinish = () => glow.remove();
      animation.oncancel = () => glow.remove();
    }

    // ---------- Showing where a thing goes ----------

    function positionDropShadow(drag) {
      drag.shadow.style.transform = `translate3d(${drag.x}px, ${drag.y}px, 0)`;
    }

    // Shows a thing's outline at each home that takes it, for one finger
    // or for a pick; a pick lights them all and adds buttons for keys.
    function showSpots(id, all, owner = "pick") {
      clearSpots(owner);
      const homes = homesOf(id);
      const mine = new Map();
      spots.set(owner, mine);
      homes.forEach((homeSpot) => {
        const spot = el("div", "house-spot", { "aria-hidden": "true" });
        const glow = el("div", "house-spot-glow");
        const ghost = el("div", "house-spot-ghost");
        ghost.append(id === "spare" ? partSprite("spare-front") : silhouetteFor(id, homeSpot.look));
        spot.append(glow, ghost);
        const local = toLocal(homeSpot.x, homeSpot.y);
        spot.style.transform = `translate3d(${local.x}px, ${local.y}px, 0)`;
        spot.style.zIndex = String(homeSpot.id.startsWith("spot:") ? zOf(homeSpot.y, 1) : placedZ(homeSpot.id, homeSpot));
        const size = HouseGame.item(id)?.size?.[homeSpot.look] || [150, 104];
        glow.style.width = `${(size[0] + 70) * geometry.scale}px`;
        glow.style.height = `${(size[1] + 60) * geometry.scale}px`;
        stageLayer.append(spot);
        mine.set(homeSpot.id, { el: spot, home: homeSpot });
        if (all) spot.classList.add("near");
      });
      updateLid();
      if (owner !== "pick") return homes;
      // Keys and switch users reach the homes as buttons.
      keysLayer.replaceChildren(...homes.map((homeSpot) => {
        const button = el("button", "house-key-target", { type: "button", "aria-label": homeName(homeSpot.id), "data-target": homeSpot.id });
        Object.assign(button.style, {
          left: `${homeSpot.hit.left}px`,
          top: `${homeSpot.hit.top}px`,
          width: `${homeSpot.hit.right - homeSpot.hit.left}px`,
          height: `${homeSpot.hit.bottom - homeSpot.hit.top}px`,
        });
        button.addEventListener("click", (event) => {
          if (event.detail !== 0 || !selected) return;
          commitSelection(homeSpot.id);
        });
        return button;
      }));
      return homes;
    }

    function homeName(targetId) {
      if (targetId.startsWith("spot:")) return targetId === "spot:rug" ? "By the rug" : "By the bookshelf";
      return TARGETS[targetId].name;
    }

    function lightSpot(owner, targetId) {
      spots.get(owner)?.forEach((spot, key) => spot.el.classList.toggle("near", key === targetId));
    }

    function clearSpots(owner = "pick") {
      spots.get(owner)?.forEach((spot) => spot.el.remove());
      spots.delete(owner);
      if (owner === "pick") keysLayer.replaceChildren();
      updateLid();
    }

    function clearAllSpots() {
      [...spots.keys()].forEach((owner) => clearSpots(owner));
    }

    // The toy bin opens a little while a toy could go in it.
    function updateLid() {
      const lid = parts.get("lid");
      if (!lid) return;
      let open = false;
      spots.forEach((mine) => { if (mine.has("living.bin")) open = true; });
      lid.classList.toggle("open", open);
    }

    // After something is put away, the other fingers' outlines show where
    // their things could go now.
    function refreshSpots() {
      drags.forEach((drag, pointerId) => {
        if (drag.id === SPONGE.id) return;
        drag.homes = showSpots(drag.id, false, pointerId);
        drag.target = pickHome(drag.homes, drag.x, drag.y, drag.target);
        lightSpot(pointerId, drag.target);
      });
    }

    // ---------- Touches ----------

    function local(clientX, clientY) {
      return { x: clientX - origin.left, y: clientY - origin.top };
    }

    function grabRect(entry) {
      const s = geometry.scale;
      let rect;
      if (entry.id === "spare") {
        rect = grow({ left: entry.x - 75 * s, right: entry.x + 75 * s, top: entry.y - 104 * s, bottom: entry.y }, GRAB_MARGIN, GRAB_MIN);
      } else {
        const thing = HouseGame.item(entry.id);
        const [w, h] = thing.size[entry.look] || thing.size.rest;
        rect = grow({ left: entry.x - (w * s) / 2, right: entry.x + (w * s) / 2, top: entry.y - h * s, bottom: entry.y }, GRAB_MARGIN, GRAB_MIN);
      }
      // Slid inside the touchable area, so none of it is lost to the band.
      const { inner } = geometry;
      const dx = Math.max(0, inner.left - rect.left) - Math.max(0, rect.right - inner.right);
      const dy = Math.max(0, inner.top - rect.top) - Math.max(0, rect.bottom - inner.bottom);
      return { left: rect.left + dx, right: rect.right + dx, top: rect.top + dy, bottom: rect.bottom + dy };
    }

    // The movable thing under a point: the one drawn on top.
    function thingAt(x, y) {
      let found = null;
      let foundZ = -Infinity;
      things.forEach((entry) => {
        if (!canMove(entry.id) || tweens.has(entry.id)) return;
        if (!inside(grabRect(entry), x, y)) return;
        const z = Number(entry.el.style.zIndex) || 0;
        if (z > foundZ) {
          found = entry;
          foundZ = z;
        }
      });
      return found;
    }

    // A finger or mouse coming down on the room.
    function pointerDown(event) {
      if (!active || !roomId || !geometry) return false;
      if (event.target.closest?.(".house-home, .house-again")) return false;
      origin = screen.getBoundingClientRect();
      const point = local(event.clientX, event.clientY);
      const entry = thingAt(point.x, point.y);
      if (entry) event.preventDefault();
      const candidate = TouchIntent.beginCandidate(event, { id: entry?.id || null, overlapped: drags.size > 0 });
      candidates.set(event.pointerId, candidate);
      try { screen.setPointerCapture(event.pointerId); } catch (_) { /* Document listeners still follow it. */ }
      stopHintMotion();
      return Boolean(entry);
    }

    function pointerMove(event) {
      const drag = drags.get(event.pointerId);
      if (drag) {
        moveDrag(drag, event);
        return;
      }
      const candidate = candidates.get(event.pointerId);
      if (!candidate) return;
      TouchIntent.updateCandidate(candidate, event);
      if (candidate.maxDistance <= dragSlop) return;
      // On empty floor or a home a finger may drift as far as a tap may.
      if (!candidate.id && candidate.maxDistance <= touchLimits.maxDistance
        && !TouchIntent.looksLikeBroadContact(candidate, touchLimits)) return;
      if (TouchIntent.looksLikeBroadContact(candidate, touchLimits) || !candidate.id) {
        candidates.delete(event.pointerId);
        if (!candidates.size && !drags.size) scheduleHint();
        return;
      }
      claim(candidate, event);
    }

    // A contact becomes a carry once it moves like one, so a resting finger
    // or a palm blocks nothing. Several fingers carry several things; a
    // finger cannot take a thing another one carries.
    function claim(candidate, event) {
      candidates.delete(event.pointerId);
      const entry = things.get(candidate.id);
      if (!entry || !canMove(candidate.id) || carried(candidate.id) || tweens.has(candidate.id)) return;
      candidates.forEach((other, pointerId) => {
        if (other.id === candidate.id) candidates.delete(pointerId);
      });
      // What was picked by a tap, in case this turns out to be a tap too.
      const previous = selected;
      deselect();
      const point = local(event.clientX, event.clientY);
      const pressed = local(candidate.startX, candidate.startY);
      const drag = {
        previous,
        pressedX: pressed.x,
        pressedY: pressed.y,
        pressedAt: candidate.startedAt,
        pointerId: event.pointerId,
        id: candidate.id,
        fromX: entry.x,
        fromY: entry.y,
        startX: point.x,
        startY: point.y,
        x: point.x,
        y: point.y,
        target: null,
        homes: [],
        creditedAt: event.timeStamp,
        wipedFrom: spongeCenter(point.x, point.y),
        shadow: el("div", "house-drop-shadow", { "aria-hidden": "true" }),
      };
      // Every finger touching meanwhile shares this carry's time, so none of
      // them counts as a tap.
      drag.overlapped = drags.size > 0;
      drags.forEach((other) => { other.overlapped = true; });
      candidates.forEach((other) => { other.overlapped = true; });
      drags.set(event.pointerId, drag);
      entry.el.classList.add("held");
      entry.el.style.zIndex = String(100000 + drags.size);
      stageLayer.append(drag.shadow);
      positionDropShadow(drag);
      if (candidate.id === SPONGE.id) pulse(stageRect(places().crumbs.hit));
      else drag.homes = showSpots(candidate.id, false, event.pointerId);
      // A toy being carried can no longer go in the spare basket.
      if (candidate.id === "spare") refreshSpots();
      things.forEach(refreshAccess);
      // Lifting: the thing rises to float above the finger.
      tween(candidate.id, point.x, point.y - LIFT, PICK_MS, easeOut);
      sound.pickup();
      played();
      note("pickup", { id: candidate.id, fingers: drags.size });
      moveDrag(drag, event);
    }

    function moveDrag(drag, event) {
      const point = local(event.clientX, event.clientY);
      // Keep the landing point on the room's floor and walls.
      const { inner } = geometry;
      drag.x = clamp(point.x, inner.left, inner.right);
      drag.y = clamp(point.y, inner.top, inner.bottom);
      if (drag.id === SPONGE.id) {
        const sponge = spongeCenter(drag.x, drag.y);
        wipeAlong(drag.wipedFrom, sponge);
        drag.wipedFrom = sponge;
      }
      // Still rising from the table: rise to where the finger is now.
      const lift = tweens.get(drag.id);
      if (lift) {
        lift.toX = drag.x;
        lift.toY = drag.y - LIFT;
      }
      const target = pickHome(drag.homes, drag.x, drag.y, drag.target);
      if (target !== drag.target) {
        drag.target = target;
        lightSpot(drag.pointerId, target);
      }
      // A long carry is play too, so it must not let the screen dim.
      if (event.timeStamp - drag.creditedAt >= 1000) {
        drag.creditedAt = event.timeStamp;
        played();
      }
      lastActivity = performance.now();
      wake();
    }

    // The middle of the sponge as it is drawn over a finger at (x, y).
    function spongeCenter(x, y) {
      return { x, y: y - LIFT - (SPONGE.size.rest[1] * geometry.scale) / 2 };
    }

    function pointerEnd(event) {
      const drag = drags.get(event.pointerId);
      if (drag) {
        releaseCapture(event.pointerId);
        if (event.type === "pointerup") {
          moveDrag(drag, event);
          drop(drag, event);
        } else cancelDrag(drag);
        return;
      }
      const candidate = candidates.get(event.pointerId);
      if (!candidate) return;
      candidates.delete(event.pointerId);
      releaseCapture(event.pointerId);
      scheduleHint();
      // Taps wait while other fingers carry things.
      if (event.type !== "pointerup" || drags.size || candidate.overlapped) return;
      if (!TouchIntent.isPlausibleTap(candidate, event.timeStamp, touchLimits)) return;
      tap(local(event.clientX, event.clientY));
    }

    function releaseCapture(pointerId) {
      try {
        if (screen.hasPointerCapture(pointerId)) screen.releasePointerCapture(pointerId);
      } catch (_) { /* Already released. */ }
    }

    // Losing the screen's capture puts the thing back where it was.
    function lostCapture(event) {
      if (event.target !== screen) return;
      const had = candidates.delete(event.pointerId);
      const drag = drags.get(event.pointerId);
      if (drag) cancelDrag(drag);
      else if (had && !candidates.size && !drags.size) scheduleHint();
    }

    function endDragVisuals(entry, held) {
      entry.el.classList.remove("held");
      held.shadow.remove();
      clearSpots(held.pointerId);
    }

    // Let go: into the lit home, or back where it came from. The homes are
    // checked again, since another finger may have filled one meanwhile.
    function drop(held, event) {
      drags.delete(held.pointerId);
      const entry = things.get(held.id);
      if (!entry) return;
      endDragVisuals(entry, held);
      tweens.delete(held.id);
      // Only nudged, as a tap often is: it goes back and counts as a tap.
      const nudged = event && Math.hypot(held.x - held.pressedX, held.y - held.pressedY) <= touchLimits.maxDistance
        && event.timeStamp - held.pressedAt <= touchLimits.maxDuration;
      if (nudged) {
        returnHome(entry, held, false);
        // Taps wait while other fingers carry things.
        if (!held.overlapped) tapNudged(held);
        return;
      }
      if (held.id === SPONGE.id) {
        returnHome(entry, held, false);
        return;
      }
      const target = pickHome(homesOf(held.id), held.x, held.y, held.target);
      if (target && commit(held.id, target, SNAP_MS)) return;
      const moved = Math.hypot(held.x - held.startX, held.y - held.startY) > MISS_DISTANCE;
      returnHome(entry, held, moved);
      if (held.id === "spare") refreshSpots();
    }

    // A nudged thing does what a tap on it would have done: with another
    // thing picked, a lit home under the finger takes that one; otherwise
    // it picks this thing, or lets it go if it was the one picked.
    function tapNudged(held) {
      const { previous, id } = held;
      if (previous === id) return;
      if (previous && canMove(previous)) {
        const homes = previous === SPONGE.id ? spongeHomes() : homesOf(previous);
        const target = pickHome(homes, held.pressedX, held.pressedY, null);
        if (target) {
          selected = previous;
          things.get(previous)?.el.classList.add("selected");
          commitSelection(target);
          return;
        }
      }
      select(id);
    }

    function cancelDrag(held) {
      drags.delete(held.pointerId);
      releaseCapture(held.pointerId);
      const entry = things.get(held.id);
      if (!entry) return;
      endDragVisuals(entry, held);
      tweens.delete(held.id);
      returnHome(entry, held, false);
      if (held.id === "spare") refreshSpots();
      note("cancel", { id: held.id });
    }

    function cancelDrags() {
      [...drags.values()].forEach(cancelDrag);
    }

    // Eases a thing back to where it rests: no buzzer, nothing lost.
    function returnHome(entry, held, missed) {
      const rest = entry.id === "spare" ? { ...toLocal(...spareFoot()), z: zOf(spareFoot()[1], 2) } : (() => {
        const place = restingPlace(entry.id);
        return { ...toLocal(place.x, place.y), z: place.z };
      })();
      if (missed) {
        sound.miss();
        const count = (misses.get(entry.id) || 0) + 1;
        misses.set(entry.id, count);
        note("miss", { id: entry.id, count, on: anyTargetAt(held.x, held.y) });
      }
      tween(entry.id, rest.x, rest.y, RETURN_MS, easeInOut, () => {
        entry.el.style.zIndex = String(rest.z);
        things.forEach(refreshAccess);
        if (missed && (misses.get(entry.id) || 0) >= MISSES_FOR_HINT) {
          misses.set(entry.id, 0);
          showHint(entry.id);
        }
      });
      things.forEach(refreshAccess);
      scheduleHint();
    }

    // Puts a thing in a home: the rules first, saved once, then the motion.
    function commit(id, targetId, duration) {
      const entry = things.get(id);
      if (id === "spare") {
        const spot = targetId.slice(5);
        const next = HouseGame.moveSpare(state, spot);
        if (!next) return false;
        state = next;
        persist();
        const foot = toLocal(...spareFoot());
        sound.basket();
        note("spare", { spot });
        tween("spare", foot.x, foot.y, duration, easeOut, () => {
          entry.el.style.zIndex = String(zOf(spareFoot()[1], 2));
          entry.back.style.zIndex = String(zOf(spareFoot()[1], 0));
          HouseGame.occupants(state, SPARE).forEach((other) => {
            const thing = things.get(other);
            if (thing) thing.el.style.zIndex = String(restingPlace(other).z);
          });
          settle(entry);
          things.forEach(refreshAccess);
        });
        misses.clear();
        refreshSpots();
        scheduleHint();
        return true;
      }
      foldTimer();
      const result = HouseGame.place(state, id, targetId, roomId);
      if (!result) return false;
      const placed = HouseGame.arrangement(state, targetId, stage, roomId, id)[id];
      const moving = HouseGame.arrangement(state, targetId, stage, roomId);
      state = result.state;
      syncTimer();
      if (targetId === CARRY) carryShown = true;
      persist();
      updateAgain();
      misses.delete(id);
      played();
      note("place", { id, target: targetId, events: result.events.map((event) => event.type) });
      const to = toLocal(placed.x, placed.y);
      const z = placedZ(targetId, placed);
      // Nested bowls and the like shift to make room: a bowl that a bigger
      // one now goes around sinks into it.
      const after = HouseGame.arrangement(state, targetId, stage, roomId);
      Object.keys(moving).forEach((other) => {
        const thing = things.get(other);
        const spot = after[other];
        if (!thing || !spot) return;
        thing.el.style.zIndex = String(placedZ(targetId, spot));
        setLook(thing, spot.look);
        const local2 = toLocal(spot.x, spot.y);
        const gliding = tweens.get(other);
        if (gliding) {
          // Still snapping in from another finger: steer it, keep its snap.
          gliding.toX = local2.x;
          gliding.toY = local2.y;
        } else if (Math.abs(local2.x - thing.x) > 0.5 || Math.abs(local2.y - thing.y) > 0.5) tween(other, local2.x, local2.y, SNAP_MS + 60, easeOut);
      });
      tween(id, to.x, to.y, duration, easeOut, () => {
        // Where the rules have it now, in case something joined it meanwhile;
        // the mug stays at the sink for its wash.
        const final = TARGETS[targetId].then ? { z, look: placed.look } : restingPlace(id);
        entry.el.style.zIndex = String(final.z);
        setLook(entry, final.look);
        sound.snap();
        settle(entry);
        afterPlace(id, targetId, result.events);
        things.forEach(refreshAccess);
      });
      things.forEach(refreshAccess);
      refreshSpots();
      scheduleHint();
      return true;
    }

    // A tiny settle as it lands.
    function settle(entry) {
      if (reducedMotion() || !active) return;
      entry.art.animate([
        { transform: "translateY(-5px)" },
        { transform: "translateY(1px)", offset: 0.6 },
        { transform: "none" },
      ], { duration: 150, easing: "ease-out" });
    }

    function afterPlace(id, targetId, events) {
      const entry = things.get(id);
      if (events.some((event) => event.type === "moved")) washMug(entry);
      if (events.some((event) => event.type === "paired")) showPair(targetId);
      celebrate(events);
    }

    // The mug bubbles clean in the sink, then hops onto the drying rack.
    function washMug(entry) {
      sound.wash();
      const sink = places().targets["kitchen.sink"].slots[0];
      const bubbles = el("div", "house-bubbles", { "aria-hidden": "true" });
      const at = toLocal(sink[0], sink[1] - 40);
      bubbles.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      bubbles.style.zIndex = "99990";
      for (let i = 0; i < 6; i += 1) bubbles.append(el("span"));
      stageLayer.append(bubbles);
      later(() => {
        bubbles.remove();
        const place = restingPlace(entry.id);
        const to = toLocal(place.x, place.y);
        setLook(entry, "clean");
        tween(entry.id, to.x, to.y, 300, easeInOut, () => {
          entry.el.style.zIndex = String(place.z);
          settle(entry);
          sparkle(to.x, to.y - 40 * geometry.scale);
        });
      }, reducedMotion() ? 200 : WASH_MS);
    }

    function showPair(targetId) {
      sound.pair();
      const slots = places().targets[targetId].slots;
      const mid = toLocal((slots[0][0] + slots[1][0]) / 2, slots[0][1] - 70);
      const heart = el("div", "house-heart", { "aria-hidden": "true" });
      heart.style.transform = `translate3d(${mid.x}px, ${mid.y}px, 0)`;
      heart.style.zIndex = "99990";
      stageLayer.append(heart);
      const animation = heart.animate(reducedMotion()
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(-6px)", offset: 0.3 }, { opacity: 1, transform: "translateY(-14px)", offset: 0.75 }, { opacity: 0, transform: "translateY(-24px)" }],
      { duration: 1300, easing: "ease-out", pseudoElement: "::before" });
      animation.onfinish = () => heart.remove();
    }

    function sparkle(x, y) {
      if (reducedMotion() || !active) return;
      const spark = el("div", "house-sparkle", { "aria-hidden": "true" });
      spark.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      spark.style.zIndex = "99990";
      stageLayer.append(spark);
      const animation = spark.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 700, easing: "ease-out" });
      animation.onfinish = () => spark.remove();
    }

    // A room that is ready glows warm for a beat; a ready house stays warm.
    function celebrate(events) {
      const roomDone = events.find((event) => event.type === "room" && event.room === roomId);
      const houseDone = events.some((event) => event.type === "house");
      if (!roomDone && !houseDone) return;
      note(houseDone ? "house" : "ready", { room: roomId });
      if (houseDone) sound.house();
      else sound.room();
      warm.getAnimations().forEach((animation) => animation.cancel());
      warm.animate(reducedMotion()
        ? [{ opacity: 0 }, { opacity: 0.7, offset: 0.25 }, { opacity: 0.7, offset: 0.75 }, { opacity: 0 }]
        : [{ opacity: 0 }, { opacity: 0.85, offset: 0.35 }, { opacity: 0 }],
      { duration: houseDone ? 2400 : 1500, easing: "ease-in-out" });
      placeHome();
      if (houseDone) {
        showStars(state.result);
        later(() => {
          paintBackdrop();
          if (roomId === "living" && !things.has("spare")) {
            buildSpare();
            things.forEach(refreshAccess);
          }
        }, 700);
      }
      later(() => {
        if (!drags.size) pulseHome();
      }, houseDone ? 2400 : 1600);
    }

    // The stars pop up over the room, one by one, and fade on their own:
    // nothing to dismiss, nothing blocked.
    function showStars(result) {
      if (!result || !active) return;
      starsBox.hidden = false;
      starsBox.setAttribute("aria-label", `${result.stars} ${result.stars === 1 ? "star" : "stars"}`);
      starsBox.getAnimations().forEach((animation) => animation.cancel());
      [...starsBox.children].forEach((star, index) => {
        star.classList.toggle("earned", index < result.stars);
        star.getAnimations().forEach((animation) => animation.cancel());
        const delay = 500 + index * 380;
        star.animate(reducedMotion()
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [{ transform: "scale(0.2) rotate(-30deg)", opacity: 0 }, { transform: "scale(1.25)", opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }],
        { duration: 420, delay, easing: "ease-out", fill: "backwards" });
        if (index < result.stars) later(() => sound.star(index), delay + 150);
      });
      note("stars", { stars: result.stars, ms: result.ms });
      later(() => {
        const fade = starsBox.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "forwards" });
        fade.onfinish = () => {
          starsBox.hidden = true;
          fade.cancel();
        };
      }, 4600);
    }

    function pulseHome() {
      if (!active || !roomId) return;
      note("pulse", { home: true });
      home.classList.remove("pulsing");
      void home.offsetWidth;
      home.classList.add("pulsing");
      later(() => home.classList.remove("pulsing"), 1700);
    }

    // The sponge wipes every patch it passes over.
    function wipeAlong(from, to) {
      if (roomId !== "kitchen" || state.crumbs) return;
      const reach = HouseGame.CRUMB_REACH * geometry.scale;
      const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (reach / 2)));
      let cleared = 0;
      for (let i = 1; i <= steps; i += 1) {
        const x = lerp(from.x, to.x, i / steps);
        const y = lerp(from.y, to.y, i / steps);
        crumbs.forEach((crumb, index) => {
          const at = toLocal(crumb.x, crumb.y);
          if (Math.hypot(at.x - x, at.y - y) > reach) return;
          crumbs.delete(index);
          wiped.add(index);
          cleared += 1;
          crumb.el.classList.add("wiped");
          later(() => crumb.el.remove(), 260);
        });
      }
      if (!cleared) return;
      sound.wipe();
      note("wipe", { left: crumbs.size });
      if (crumbs.size) return;
      foldTimer();
      const result = HouseGame.wipe(state);
      if (!result) return;
      state = result.state;
      syncTimer();
      updateAgain();
      persist();
      const table = stageRect(places().crumbs.hit);
      sparkle((table.left + table.right) / 2, (table.top + table.bottom) / 2);
      celebrate(result.events);
    }

    // ---------- Tapping instead ----------

    function tap(point) {
      lastActivity = performance.now();
      const entry = thingAt(point.x, point.y);
      if (selected) {
        if (entry && entry.id === selected) {
          deselect();
          return;
        }
        const homes = selected === SPONGE.id ? spongeHomes() : homesOf(selected);
        const target = pickHome(homes, point.x, point.y, null);
        if (target) {
          commitSelection(target);
          return;
        }
        if (entry) {
          select(entry.id);
          return;
        }
        deselect();
        return;
      }
      if (entry) select(entry.id);
    }

    function spongeHomes() {
      if (state.crumbs || roomId !== "kitchen") return [];
      return [{ id: "crumbs", hit: stageRect(places().crumbs.hit) }];
    }

    function select(id, { focus = false } = {}) {
      if (!canMove(id)) return;
      deselect();
      selected = id;
      const entry = things.get(id);
      entry.el.classList.add("selected");
      entry.el.setAttribute("aria-pressed", "true");
      if (id === SPONGE.id) {
        const homes = spongeHomes();
        keysLayer.replaceChildren(...homes.map((homeSpot) => {
          const button = el("button", "house-key-target", { type: "button", "aria-label": "Crumbs", "data-target": "crumbs" });
          Object.assign(button.style, {
            left: `${homeSpot.hit.left}px`,
            top: `${homeSpot.hit.top}px`,
            width: `${homeSpot.hit.right - homeSpot.hit.left}px`,
            height: `${homeSpot.hit.bottom - homeSpot.hit.top}px`,
          });
          button.addEventListener("click", (event) => {
            if (event.detail === 0 && selected) commitSelection("crumbs");
          });
          return button;
        }));
        homes.forEach((homeSpot) => pulse(homeSpot.hit));
      } else showSpots(id, true);
      sound.pickup();
      played();
      note("select", { id });
      if (focus) keysLayer.querySelector("button")?.focus();
      scheduleHint();
    }

    function deselect() {
      if (!selected) return;
      const entry = things.get(selected);
      entry?.el.classList.remove("selected");
      entry?.el.removeAttribute("aria-pressed");
      selected = null;
      clearSpots();
    }

    function commitSelection(targetId) {
      const id = selected;
      const focusNext = keysLayer.contains(document.activeElement);
      deselect();
      if (id === SPONGE.id) {
        spongeAcross(focusNext ? focusNextThing : null);
        return;
      }
      const entry = things.get(id);
      entry.el.style.zIndex = "100000";
      commit(id, targetId, TRAVEL_MS);
      if (focusNext) later(() => focusNextThing(), TRAVEL_MS + 40);
    }

    // A tapped sponge wipes across the whole table by itself.
    function spongeAcross(done = null) {
      const entry = things.get(SPONGE.id);
      const patches = [...crumbs.values()].sort((a, b) => a.x - b.x);
      if (!entry || !patches.length) return;
      const lift = LIFT;
      let from = { x: entry.x, y: entry.y + lift };
      const path = patches.map((patch) => toLocal(patch.x, patch.y));
      entry.el.style.zIndex = "100000";
      const step = (index) => {
        if (index >= path.length) {
          const rest = toLocal(...places().sponge);
          tween(SPONGE.id, rest.x, rest.y, TRAVEL_MS, easeInOut, () => {
            entry.el.style.zIndex = String(restingPlace(SPONGE.id).z);
            things.forEach(refreshAccess);
            done?.();
          });
          return;
        }
        const to = path[index];
        tween(SPONGE.id, to.x, to.y - lift, index ? 110 : TRAVEL_MS, easeInOut, () => {
          wipeAlong(from, to);
          from = to;
          step(index + 1);
        });
      };
      played();
      step(0);
    }

    // Enter or a switch on a thing picks it; on a lit home, puts it there.
    function keyActivate(event, id) {
      if (event.detail !== 0 || !active || drags.size) return;
      event.preventDefault();
      if (selected === id) {
        deselect();
        return;
      }
      select(id, { focus: true });
    }

    // After a thing is put away with keys, focus goes to the next thing to
    // put away, or the map button, unless it has been moved elsewhere since.
    function focusNextThing() {
      // Already picking the next thing: leave focus where the player put it.
      if (selected) return;
      const current = document.activeElement;
      if (current && current !== document.body && room.contains(current) && !keysLayer.contains(current)) return;
      if (current && current !== document.body && !room.contains(current)) return;
      focusRoom();
    }

    function keyDown(event) {
      if (event.key === "Escape" && selected) {
        const id = selected;
        deselect();
        things.get(id)?.el.focus();
      }
    }

    // ---------- Hints ----------

    function scheduleHint(delay = HINT_FIRST_MS) {
      clearTimeout(hintTimer);
      hintTimer = null;
      lastActivity = performance.now();
      if (active) hintTimer = setTimeout(() => showHint(), delay);
    }

    function stopHintMotion() {
      clearTimeout(hintTimer);
      hintTimer = null;
      stageLayer.querySelectorAll(".house-pulse").forEach((glow) => glow.getAnimations().forEach((animation) => animation.cancel()));
      things.forEach((entry) => {
        entry.art.getAnimations().forEach((animation) => animation.cancel());
        entry.el.classList.remove("outlined");
      });
      home.classList.remove("pulsing");
    }

    // Wiggles one thing and pulses one place it can go, once. Waits while
    // a finger is on the board.
    function showHint(forId = null) {
      hintTimer = null;
      if (!active) return;
      if (drags.size || candidates.size || selected || tweens.size) {
        scheduleHint(HINT_EVERY_MS);
        return;
      }
      if (!roomId) {
        hintMap();
        scheduleHint(HINT_EVERY_MS);
        return;
      }
      let next = forId ? { item: forId } : HouseGame.hint(state, roomId);
      if (next.item && !forId) {
        // The home nearest the thing, so the hint shows a short trip.
        const entry = things.get(next.item);
        if (entry && next.item !== SPONGE.id) {
          const homes = homesOf(next.item);
          homes.sort((a, b) => Math.hypot(a.hit.left - entry.x, a.hit.top - entry.y) - Math.hypot(b.hit.left - entry.x, b.hit.top - entry.y));
          next = { item: next.item, target: homes[0]?.id };
        }
      }
      if (next.home) {
        if (roomId === "living" && state.done && state.tidies === 1 && state.spare === "wall" && !spareHinted) hintSpare();
        else pulseHome();
        note("hint", { home: true });
        scheduleHint(HINT_EVERY_MS);
        return;
      }
      const entry = things.get(next.item);
      if (entry) wiggle(entry, 2);
      if (next.item === SPONGE.id) pulse(stageRect(places().crumbs.hit));
      else {
        const homes = homesOf(next.item);
        const target = homes.find((homeSpot) => homeSpot.id === next.target) || homes[0];
        if (target) pulse(target.hit);
      }
      note("hint", { item: next.item, target: next.target });
      scheduleHint(HINT_EVERY_MS);
    }

    function hintSpare() {
      const entry = things.get("spare");
      if (!entry) return;
      spareHinted = true;
      wiggle(entry, 1);
      const [x, y] = spareFoot("rug");
      pulse(stageRect([x - 90, y - 120, 180, 130]));
    }

    function hintMap() {
      const roomHint = HouseGame.mapHint(state);
      const target = roomHint ? plan.querySelector(`.house-tile[data-room="${roomHint}"]`) : (state.done ? replayButton : null);
      if (!target) return;
      note("hint", { map: roomHint || "replay" });
      if (reducedMotion()) {
        target.classList.remove("outlined");
        void target.offsetWidth;
        target.classList.add("outlined");
        later(() => target.classList.remove("outlined"), 900);
        return;
      }
      target.animate([
        { transform: "none" },
        { transform: "rotate(-3deg) translateY(-4px)", offset: 0.25 },
        { transform: "rotate(3deg) translateY(-4px)", offset: 0.5 },
        { transform: "none" },
      ], { duration: 700, iterations: 2, easing: "ease-in-out" });
    }

    // ---------- Map buttons ----------

    // With keys, focus goes to the next thing to do in the new view.
    function focusRoom() {
      const next = [...things.values()].find((entry) => entry.id !== "spare" && canMove(entry.id));
      (next ? next.el : home).focus();
    }

    function focusMap() {
      const roomHint = HouseGame.mapHint(state);
      const target = roomHint ? plan.querySelector(`.house-tile[data-room="${roomHint}"]`) : (state.done ? replayButton : plan.querySelector(".house-tile"));
      target?.focus();
    }

    plan.querySelectorAll(".house-tile").forEach((tile) => {
      tile.addEventListener("click", (event) => {
        if (!active) return;
        played();
        sound.step();
        showRoom(tile.dataset.room);
        if (event.detail === 0) focusRoom();
      });
    });

    home.addEventListener("click", (event) => {
      if (!active || drags.size) return;
      played();
      sound.step();
      showMap();
      if (event.detail === 0) focusMap();
    });

    replayButton.addEventListener("click", (event) => {
      if (!active || !state.done) return;
      played();
      state = HouseGame.replay(state, newSeed());
      syncTimer();
      sound.step();
      note("replay", { layout: state.layout });
      showRoom("living");
      if (event.detail === 0) focusRoom();
    });

    // ---------- Again: one room's mess back ----------

    // A fingertip held on the again button for a second brings this room's
    // mess back; a quick tap, a palm or a second finger does nothing. Keys:
    // Enter asks, Enter again within four seconds does it.
    let againTimer = null;
    let againPointer = null;
    let againAskTimer = null;
    function startAgain(event) {
      if (!active || !roomId || again.hidden) return;
      event.preventDefault();
      if (againPointer !== null) {
        stopAgain();
        return;
      }
      if (TouchIntent.looksLikeBroadContact(TouchIntent.beginCandidate(event), touchLimits)) return;
      againPointer = event.pointerId;
      try { again.setPointerCapture(event.pointerId); } catch (_) { /* Released with the hold. */ }
      again.classList.add("holding");
      stopHintMotion();
      clearTimeout(againTimer);
      againTimer = setTimeout(() => {
        againTimer = null;
        againPointer = null;
        again.classList.remove("holding");
        resetThisRoom();
      }, AGAIN_HOLD_MS);
    }
    function stopAgain() {
      clearTimeout(againTimer);
      clearTimeout(againAskTimer);
      againTimer = null;
      againAskTimer = null;
      againPointer = null;
      again.classList.remove("holding", "confirming");
      again.setAttribute("aria-label", "Hold to put this room's mess back");
    }
    function releaseAgain(event) {
      if (event.pointerId !== againPointer) return;
      stopAgain();
      scheduleHint();
    }
    again.addEventListener("pointerdown", startAgain);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => again.addEventListener(type, releaseAgain));
    again.addEventListener("pointermove", (event) => {
      if (event.pointerId === againPointer && TouchIntent.looksLikeBroadContact(TouchIntent.beginCandidate(event), touchLimits)) stopAgain();
    });
    again.addEventListener("click", (event) => {
      event.preventDefault();
      if (event.detail !== 0 || !active || again.hidden) return;
      if (again.classList.contains("confirming")) {
        stopAgain();
        resetThisRoom();
        return;
      }
      again.classList.add("confirming");
      again.setAttribute("aria-label", "Press again to put this room's mess back");
      clearTimeout(againAskTimer);
      againAskTimer = setTimeout(stopAgain, 4000);
    });

    // Everything that started in the room glides back to its spot, strays
    // put away here glide back into the carry basket, and the crumbs return.
    function resetThisRoom() {
      const next = HouseGame.resetRoom(state, roomId);
      if (!next) return;
      const focused = document.activeElement === again;
      cancelAll();
      const before = new Map([...things.values()].map((entry) => [entry.id, { x: entry.x, y: entry.y }]));
      foldTimer();
      state = next;
      carryShown = carryShown || HouseGame.carryUseful(state, roomId);
      wiped = new Set();
      misses.clear();
      persist();
      played();
      sound.again();
      note("again", { room: roomId });
      buildRoom();
      if (!reducedMotion()) {
        things.forEach((entry, id) => {
          const was = before.get(id);
          if (!was || Math.hypot(was.x - entry.x, was.y - entry.y) < 1) return;
          const rest = restingPlace(id);
          const to = { x: entry.x, y: entry.y };
          entry.x = was.x;
          entry.y = was.y;
          writePosition(entry);
          entry.el.style.zIndex = String(90000 + rest.z);
          tween(id, to.x, to.y, AGAIN_GLIDE_MS, easeInOut, () => {
            entry.el.style.zIndex = String(rest.z);
            things.forEach(refreshAccess);
          });
        });
        crumbs.forEach((crumb) => crumb.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: AGAIN_GLIDE_MS, easing: "ease-out" }));
      }
      if (focused) focusRoom();
      scheduleHint();
    }

    // A grown-up holds Start over for three seconds to bring the mess back.
    let resetTimer = null;
    let resetPointer = null;
    let confirmTimer = null;
    const resetLabel = resetButton.querySelector("span");
    function startReset(event) {
      if (!active || state.done) return;
      event.preventDefault();
      if (resetButton.classList.contains("confirming")) {
        confirmReset();
        return;
      }
      if (resetPointer !== null) {
        // A second finger: not a grown-up's deliberate press.
        stopReset();
        return;
      }
      if (TouchIntent.looksLikeBroadContact(TouchIntent.beginCandidate(event), touchLimits)) return;
      resetPointer = event.pointerId;
      resetButton.classList.add("holding");
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        resetTimer = null;
        resetButton.classList.remove("holding");
        askReset();
      }, RESET_HOLD_MS);
    }
    function askReset() {
      resetButton.classList.add("confirming");
      resetLabel.textContent = "Tap to start over";
      note("reset-ask");
      clearTimeout(confirmTimer);
      confirmTimer = setTimeout(stopReset, 4000);
    }
    function confirmReset() {
      stopReset();
      state = { ...HouseGame.fresh(state.layout, { tidies: state.tidies, spare: state.spare, seed: newSeed() }), view: "map" };
      timerSince = null;
      persist();
      note("reset");
      buildMap();
    }
    function stopReset() {
      clearTimeout(resetTimer);
      clearTimeout(confirmTimer);
      resetTimer = null;
      resetPointer = null;
      resetButton.classList.remove("holding", "confirming");
      resetLabel.textContent = "Hold";
    }
    function releaseReset(event) {
      if (event.pointerId !== resetPointer) return;
      resetPointer = null;
      // Let go before three seconds: nothing happens.
      if (resetTimer) stopReset();
    }
    resetButton.addEventListener("pointerdown", startReset);
    ["pointerup", "pointerleave", "pointercancel"].forEach((type) => resetButton.addEventListener(type, releaseReset));
    resetButton.addEventListener("pointermove", (event) => {
      if (event.pointerId === resetPointer && TouchIntent.looksLikeBroadContact(TouchIntent.beginCandidate(event), touchLimits)) stopReset();
    });
    // Keys: Enter asks, and Enter again within four seconds starts over.
    resetButton.addEventListener("click", (event) => {
      event.preventDefault();
      if (event.detail !== 0 || !active || state.done) return;
      if (resetButton.classList.contains("confirming")) confirmReset();
      else askReset();
    });

    screen.addEventListener("keydown", keyDown);

    // ---------- Life ----------

    // Which thing had keyboard focus in the room, so focus can go back to
    // it once the room is drawn again (after a turn or a dim).
    let focusAfterBuild = null;
    function rememberFocus() {
      const current = document.activeElement;
      if (!current || !room.contains(current) || focusAfterBuild) return;
      if (current === home) focusAfterBuild = "home";
      else if (current.dataset.id) focusAfterBuild = current.dataset.id;
      else if (keysLayer.contains(current) && selected) focusAfterBuild = selected;
    }

    function restoreFocus() {
      const wanted = focusAfterBuild;
      focusAfterBuild = null;
      if (!wanted || !roomId) return;
      const entry = things.get(wanted);
      if (entry && canMove(wanted)) entry.el.focus();
      else if (wanted === "home") home.focus();
      else focusRoom();
    }

    function cancelAll() {
      rememberFocus();
      candidates.clear();
      cancelDrags();
      deselect();
      // Whatever was gliding or carried is drawn where it rests at once; the
      // rules already have it there.
      tweens.clear();
      settleAll();
      clearTimers();
      stopReset();
      stopAgain();
      stopHintMotion();
      warm.getAnimations().forEach((animation) => animation.cancel());
      starsBox.hidden = true;
      plan.querySelectorAll(".outlined").forEach((element) => element.classList.remove("outlined"));
      replayButton.classList.remove("outlined");
    }

    function settleAll() {
      if (!roomId || !geometry) return;
      stageLayer.querySelectorAll(".house-drop-shadow").forEach((shadow) => shadow.remove());
      clearAllSpots();
      things.forEach((entry) => {
        entry.el.classList.remove("held");
        if (entry.id === "spare") {
          const foot = toLocal(...spareFoot());
          entry.x = foot.x;
          entry.y = foot.y;
          entry.el.style.zIndex = String(zOf(spareFoot()[1], 2));
          writeSpare(entry);
          return;
        }
        placeThing(entry, restingPlace(entry.id));
      });
    }

    // Before House is first opened (rect: where its screen will be, as
    // getBoundingClientRect gives it): paints the room it will open on, off
    // screen, and keeps that room's things. The graphics chip builds its
    // drawing programs the first time it meets each kind of drawing, which
    // made the tablet's first House take about a second.
    function warmUp(rect) {
      if (active || geometry || state.view === "map" || !rect?.width) return Promise.resolve();
      const kept = { origin, stage, roomId, carryShown };
      const drawn = [];
      try {
        geometry = measure(rect);
        if (geometry) {
          roomId = state.view;
          carryShown = HouseGame.carryUseful(state, roomId);
          const { width, height, scale, left, top, floor } = geometry;
          const density = Math.min(window.devicePixelRatio || 1, roomDensity);
          const backdropCopy = document.createElement("canvas");
          HouseArt.paintRoom(backdropCopy, roomId, { width, height, density, scale, left, top, floor }, places(), state.done);
          drawn.push(backdropCopy);
          const ids = HouseGame.ITEM_IDS.filter(shownHere);
          if (roomId === "kitchen") ids.push(SPONGE.id);
          ids.forEach((id) => drawn.push(spriteFor(id, restingPlace(id).look)));
        }
      } catch (_) {
        // Only a head start: the first opening paints whatever is missing.
      } finally {
        geometry = null;
        ({ origin, stage, roomId, carryShown } = kept);
      }
      // A canvas no one shows may keep its drawing unsent; a bitmap of it
      // sends it, without waiting for the result.
      if (!window.createImageBitmap) return Promise.resolve();
      return Promise.all(drawn.map((canvas) => createImageBitmap(canvas).then((bitmap) => bitmap.close(), () => {})));
    }

    function activate() {
      if (active) return;
      active = true;
      if (state.view === "map") showMap({ quiet: true });
      else showRoom(state.view, { quiet: true });
      syncTimer();
      if (unsaved) {
        unsaved = false;
        persist();
      }
    }

    function deactivate() {
      if (!active) return;
      cancelAll();
      active = false;
      // The timer stops while away, and the time so far is kept.
      if (timerSince !== null) {
        syncTimer();
        persist();
      }
      cancelAnimationFrame(frame);
      frame = null;
      lastTick = null;
    }

    // The screen changed size or turned: put back anything carried and lay
    // the room out again.
    function resize() {
      if (!active) return;
      const rect = screen.getBoundingClientRect();
      origin = rect;
      if (rect.width === laidOut.width && rect.height === laidOut.height && geometry) return;
      if (!roomId) {
        laidOut = { width: rect.width, height: rect.height };
        buildMap();
        return;
      }
      cancelAll();
      buildRoom();
    }

    return {
      activate,
      deactivate,
      resize,
      pointerDown,
      pointerMove,
      pointerEnd,
      lostCapture,
      warmUp,
      get active() { return active; },
      // For checks.
      hintNow: () => showHint(),
      showRoom: (id) => showRoom(id),
      showMap: () => showMap(),
      setState(next) {
        state = next;
        timerSince = null;
        syncTimer();
        if (active) (state.view === "map" ? showMap({ quiet: true }) : showRoom(state.view, { quiet: true }));
      },
      debug: () => ({
        view: roomId || "map",
        stage,
        state: JSON.parse(HouseGame.serialize(state)),
        ready: Object.fromEntries(HouseGame.ROOM_IDS.map((id) => [id, HouseGame.roomReady(state, id)])),
        house: HouseGame.houseReady(state),
        running: frame !== null,
        tweens: tweens.size,
        drag: (() => {
          const first = drags.values().next().value;
          return first ? { id: first.id, target: first.target, x: first.x, y: first.y } : null;
        })(),
        drags: [...drags.values()].map((one) => ({ id: one.id, target: one.target, x: one.x, y: one.y })),
        candidates: candidates.size,
        selected,
        carryShown,
        density: roomDensity,
        spareBack: things.get("spare") ? Number(things.get("spare").back.style.zIndex) : null,
        elapsed: elapsedNow(),
        timing: timerSince !== null,
        stars: starsBox.hidden ? null : starsBox.querySelectorAll(".house-star.earned").length,
        hallStars: hallStars.hidden ? null : { earned: hallStars.querySelectorAll(".house-star.earned").length, time: hallStars.querySelector(".house-time").textContent },
        origin: { left: origin.left, top: origin.top, width: origin.width, height: origin.height },
        geometry: geometry && { scale: geometry.scale, left: geometry.left, top: geometry.top, width: geometry.width, height: geometry.height, inner: { ...geometry.inner } },
        home: (() => {
          const r = home.getBoundingClientRect();
          return { left: r.left, top: r.top, width: r.width, height: r.height };
        })(),
        things: roomId && geometry ? [...things.values()].map((entry) => ({
          id: entry.id,
          x: entry.x,
          y: entry.y,
          look: entry.look,
          z: Number(entry.el.style.zIndex),
          movable: canMove(entry.id),
          grab: grabRect(entry),
        })) : [],
        crumbs: [...crumbs.values()].map((crumb) => toLocal(crumb.x, crumb.y)),
        spots: [...new Set([...spots.values()].flatMap((mine) => [...mine.keys()]))],
        lit: [...new Set([...spots.values()].flatMap((mine) => [...mine.entries()].filter(([, spot]) => spot.el.classList.contains("near")).map(([key]) => key)))],
        lid: parts.get("lid")?.classList.contains("open") || false,
        log: log.slice(),
      }),
      homesOf: (id) => (roomId && geometry ? homesOf(id).map((homeSpot) => ({ id: homeSpot.id, hit: homeSpot.hit, x: toLocal(homeSpot.x, homeSpot.y).x, y: toLocal(homeSpot.x, homeSpot.y).y })) : []),
      targetsHere: () => (roomId && geometry ? Object.entries(places().targets || {}).map(([id, place]) => ({ id, hit: stageRect(place.hit) })) : []),
      crumbRect: () => (roomId === "kitchen" && geometry ? stageRect(places().crumbs.hit) : null),
    };
  }

  return { create, LIFT, SNAP_MS, RETURN_MS, HINT_FIRST_MS, HINT_EVERY_MS, GRAB_MIN, DROP_MIN };
})();
if (typeof module !== "undefined") module.exports = HouseBoard;
