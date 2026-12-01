"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const HouseGame = require("../house-game.js");

const { ITEMS, ITEM_IDS, TARGETS, PLACES, LAYOUTS, STAGES, ROOM_IDS, CARRY, SPARE } = HouseGame;
const STAGE_NAMES = Object.keys(STAGES);
// Floor coverings things may lie on.
const FLOOR_DECOR = new Set(["rug", "round-rug", "track"]);

function boxOf([x, y], [w, h]) {
  return { left: x - w / 2, right: x + w / 2, top: y - h, bottom: y };
}

function rect([left, top, width, height]) {
  return { left, top, right: left + width, bottom: top + height };
}

function overlap(a, b) {
  return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5
    && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
}

function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Puts everything away in a random order, room by room as a child might,
// carrying the strays over. Returns the states it passed through.
function playThrough(state, random) {
  const states = [state];
  for (let guard = 0; guard < 200 && !HouseGame.houseReady(state); guard += 1) {
    const roomId = ROOM_IDS[Math.floor(random() * ROOM_IDS.length)];
    const moves = [];
    ITEM_IDS.forEach((id) => HouseGame.homesFor(state, id, roomId).forEach((target) => moves.push([id, target])));
    if (roomId === "kitchen" && !state.crumbs) moves.push(["sponge"]);
    if (!moves.length) continue;
    const [id, target] = moves[Math.floor(random() * moves.length)];
    const result = id === "sponge" ? HouseGame.wipe(state) : HouseGame.place(state, id, target, roomId);
    assert.ok(result, `${id} goes to ${target}`);
    state = result.state;
    states.push(state);
  }
  return states;
}

test("one house, four rooms: 24 things to put away and the sponge", () => {
  assert.equal(ITEM_IDS.length, 24);
  const counts = Object.fromEntries(ROOM_IDS.map((id) => [id, ITEM_IDS.filter((item) => ITEMS[item].room === id).length]));
  assert.deepEqual(counts, { living: 7, kitchen: 6, laundry: 5, playroom: 6 });
  assert.deepEqual(HouseGame.STRAYS.map((id) => [id, ITEMS[id].to]), [["mug", "kitchen"], ["sock-striped", "laundry"]]);
  assert.equal(HouseGame.SPONGE.room, "kitchen");
});

test("every thing has a home, and every home takes only things that exist", () => {
  Object.entries(TARGETS).forEach(([id, target]) => {
    target.accepts.forEach((item) => assert.ok(ITEMS[item], `${id} takes ${item}`));
  });
  ITEM_IDS.forEach((id) => {
    const room = ITEMS[id].to || ITEMS[id].room;
    const homes = Object.entries(TARGETS).filter(([, target]) => target.room === room && target.accepts.includes(id));
    assert.ok(homes.length, `${id} has a home in the ${room}`);
  });
  // Books may go on the shelf or the side table; toys in the bin or on the
  // shelf; the train on its track or in its cubby.
  assert.deepEqual(HouseGame.homesFor(HouseGame.fresh(), "book-red", "living").sort(), ["living.shelf", "living.table"]);
  assert.deepEqual(HouseGame.homesFor(HouseGame.fresh(), "block", "living"), ["living.bin", "living.shelf-top"]);
  assert.deepEqual(HouseGame.homesFor(HouseGame.fresh(), "train", "playroom").sort(), ["playroom.cubby", "playroom.track"]);
});

test("each stage holds its furniture, homes and slots", () => {
  ROOM_IDS.forEach((roomId) => STAGE_NAMES.forEach((stage) => {
    const { width, height } = STAGES[stage];
    const place = PLACES[roomId][stage];
    const label = `${roomId} ${stage}`;
    place.decor.forEach((decor) => {
      const box = rect(decor.box);
      assert.ok(box.left >= 0 && box.top >= 0 && box.right <= width && box.bottom <= height, `${label}: ${decor.art} on the stage`);
    });
    Object.entries(place.targets).forEach(([targetId, target]) => {
      assert.equal(TARGETS[targetId].room, roomId, `${label}: ${targetId} belongs here`);
      target.slots.forEach((slot) => {
        TARGETS[targetId].accepts.forEach((item) => {
          const look = TARGETS[targetId].look && ITEMS[item].size[TARGETS[targetId].look] ? TARGETS[targetId].look : "rest";
          const box = boxOf(slot, ITEMS[item].size[look]);
          assert.ok(box.top >= 0 && box.left >= 0 && box.right <= width, `${label}: ${item} fits at ${targetId}`);
        });
      });
    });
    // Every home of this room is on this stage.
    Object.entries(TARGETS).filter(([, target]) => target.room === roomId && !target.spare)
      .forEach(([targetId]) => assert.ok(place.targets[targetId], `${label}: ${targetId} is placed`));
    const [cx, cy] = place.carry;
    assert.ok(cx - 88 >= 0 && cy <= height, `${label}: the carry basket stands at the door`);
  }));
});

// Each mess is checked on every stage: things start apart, on the floor,
// clear of furniture, the baskets' places, the crumbs and the map button.
// The hand-placed messes (saves from before scattering) and many seeds.
const SEEDS = Array.from({ length: 400 }, (_, i) => (i * 2654435761) >>> 0);
const MESSES = [
  ...LAYOUTS.map((layout, index) => ({ label: `hand-placed mess ${index + 1}`, state: HouseGame.fresh(index) })),
  ...SEEDS.map((seed, index) => ({ label: `seed ${seed}`, state: HouseGame.fresh(index % 2, { seed }) })),
];

test("in every mess and on every stage, things start apart, on the floor, clear of furniture and the map button", () => {
  MESSES.forEach(({ label: mess, state }) => STAGE_NAMES.forEach((stage) => ROOM_IDS.forEach((roomId) => {
    const place = PLACES[roomId][stage];
    const { width, height, floor } = STAGES[stage];
    const layout = LAYOUTS[state.layout];
    const label = `${mess} ${stage} ${roomId}`;
    const ids = ITEM_IDS.filter((id) => ITEMS[id].room === roomId);
    assert.deepEqual([...layout.order[roomId]].sort(), [...ids].sort(), `${label}: hints know every thing`);
    const boxes = ids.map((id) => {
      const spot = HouseGame.startOf(state, id, stage);
      assert.ok(Array.isArray(spot), `${label}: ${id} has a start`);
      return { id, box: boxOf(spot, ITEMS[id].size.rest), spot };
    });
    // Furniture, the carry basket at the door and both spots of the spare
    // basket.
    // The toy bin's lid stands above the bin.
    const blocked = place.decor.filter((decor) => !FLOOR_DECOR.has(decor.art)).map((decor) => {
      const [x, y, w, h] = decor.box;
      return { id: decor.art, box: decor.art === "bin" ? rect([x, y - 50, w, h + 50]) : rect(decor.box) };
    });
    // The carry basket stands at the door of the rooms the strays come
    // from and go to.
    const [cx, cy] = place.carry;
    if (HouseGame.STRAYS.some((id) => ITEMS[id].room === roomId || ITEMS[id].to === roomId)) {
      blocked.push({ id: "carry basket", box: rect([cx - 88, cy - 124, 176, 124]) });
    }
    if (roomId === "living") {
      Object.entries(place.spare).forEach(([spot, [x, y]]) => blocked.push({ id: `spare at ${spot}`, box: rect([x - 75, y - 104, 150, 104]) }));
    }
    if (roomId === "kitchen") blocked.push({ id: "crumbs", box: rect(place.crumbs.hit) });
    const sofa = roomId === "living" ? place.sofa : null;
    boxes.forEach(({ id, box, spot }, index) => {
      assert.ok(box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height, `${label}: ${id} on the stage`);
      assert.ok(!overlap(box, { left: 0, top: 0, right: 120, bottom: 120 }), `${label}: ${id} clear of the map button`);
      // A few things start on the sofa's seat.
      const seat = roomId === "living" && rect(place.decor.find((decor) => decor.art === "sofa").box);
      const onSofa = sofa && spot[1] === sofa[1] && box.left >= seat.left && box.right <= seat.right;
      if (!onSofa) {
        assert.ok(spot[1] > floor + 20, `${label}: ${id} lies on the floor`);
        blocked.forEach((other) => assert.ok(!overlap(box, other.box), `${label}: ${id} clear of the ${other.id}`));
      }
      boxes.slice(index + 1).forEach((other) => assert.ok(!overlap(box, other.box), `${label}: ${id} apart from ${other.id}`));
    });
  })));
});

test("the first thing to do is the chunky block, beside the toy bin", () => {
  assert.deepEqual(HouseGame.hint(HouseGame.fresh(0), "living"), { item: "block", target: "living.bin" });
  // Every scattered mess, and the first hand-placed one (the second, kept
  // only for old saves, never had this).
  MESSES.filter(({ state }) => state.seed !== null || state.layout === 0).forEach(({ label, state }) => STAGE_NAMES.forEach((stage) => {
    const [x, y] = HouseGame.startOf(state, "block", stage);
    const bin = rect(PLACES.living[stage].targets["living.bin"].hit);
    const gap = Math.max(bin.left - x, x - bin.right, bin.top - y, y - bin.bottom - 0);
    assert.ok(gap < 160, `${label} ${stage}: the block is near the bin (${gap})`);
  }));
});

test("every new mess scatters things somewhere new, and the same mess comes back the same", () => {
  STAGE_NAMES.forEach((stage) => ITEM_IDS.forEach((id) => {
    const spots = new Set(SEEDS.slice(0, 40).map((seed) => HouseGame.startOf(HouseGame.fresh(0, { seed }), id, stage).join(",")));
    assert.ok(spots.size >= 20, `${stage}: ${id} starts in many places (${spots.size} in 40 messes)`);
  }));
  const seed = SEEDS[7];
  const again = HouseGame.load(HouseGame.serialize(HouseGame.fresh(0, { seed })));
  assert.equal(again.seed, seed, "the seed is saved");
  STAGE_NAMES.forEach((stage) => ITEM_IDS.forEach((id) => {
    assert.deepEqual(HouseGame.startOf(again, id, stage), HouseGame.startOf(HouseGame.fresh(0, { seed }), id, stage), `${id} comes back in the same spot`);
  }));
  // A new mess is new; a save from before scattering keeps its spots.
  const next = HouseGame.replay(HouseGame.fresh(0, { seed }), SEEDS[8]);
  assert.equal(next.seed, SEEDS[8]);
  assert.notDeepEqual(HouseGame.startOf(next, "ball", "portrait"), HouseGame.startOf(again, "ball", "portrait"));
  const old = JSON.parse(HouseGame.serialize(HouseGame.fresh(1)));
  delete old.seed;
  assert.deepEqual(HouseGame.startOf(HouseGame.load(JSON.stringify(old)), "ball", "portrait"), LAYOUTS[1].portrait.ball);
  for (const bad of [-1, 1.5, "7", 2 ** 32]) {
    assert.equal(HouseGame.load(JSON.stringify({ ...old, seed: bad })), null, `seed ${bad} is not trusted`);
  }
});

test("in every mess two toys lie by the rug, where the spare basket can stand", () => {
  MESSES.forEach(({ label, state }) => STAGE_NAMES.forEach((stage) => {
    const [rx, ry] = PLACES.living[stage].spare.rug;
    const near = ["block", "ball", "car"].filter((id) => {
      const [x, y] = HouseGame.startOf(state, id, stage);
      return Math.hypot(x - rx, y - ry) < 260;
    });
    assert.ok(near.length >= 2, `${label} ${stage}: ${near.join(", ")}`);
  }));
});

test("putting things away: homes fill, a full home takes no more, and the rooms get ready", () => {
  let state = HouseGame.fresh();
  let result = HouseGame.place(state, "block", "living.shelf-top", "living");
  assert.deepEqual(result.events, [{ type: "placed", id: "block", target: "living.shelf-top" }]);
  state = result.state;
  assert.deepEqual(HouseGame.homesFor(state, "ball", "living"), ["living.bin"], "the top of the shelf is full");
  assert.equal(HouseGame.place(state, "ball", "living.shelf-top", "living"), null);
  assert.equal(HouseGame.place(state, "ball", "kitchen.bowls", "living"), null, "a wrong home takes nothing");
  assert.equal(HouseGame.place(state, "block", "living.bin", "living"), null, "a thing put away stays put");
  assert.equal(HouseGame.place(state, "bowl-big", "kitchen.bowls", "living"), null, "a thing can only be moved in its room");
  // The strays go in the carry basket, and only there, in their room.
  assert.deepEqual(HouseGame.homesFor(state, "mug", "living"), [CARRY]);
  assert.deepEqual(HouseGame.homesFor(state, "mug", "kitchen"), []);
  for (const [id, target] of [["ball", "living.bin"], ["car", "living.bin"], ["book-blue", "living.shelf"], ["book-red", "living.table"], ["mug", CARRY]]) {
    result = HouseGame.place(state, id, target, "living");
    assert.ok(result, id);
    state = result.state;
    assert.ok(!HouseGame.roomReady(state, "living"));
  }
  result = HouseGame.place(state, "sock-striped", CARRY, "living");
  assert.ok(result.events.some((event) => event.type === "room" && event.room === "living"), "the living room is ready with the strays in the basket");
  state = result.state;
  assert.deepEqual(HouseGame.carried(state), ["mug", "sock-striped"]);
  assert.equal(HouseGame.mapHint(state), "kitchen", "the map points where the basket's things go");
  assert.ok(HouseGame.carryUseful(state, "kitchen") && HouseGame.carryUseful(state, "laundry"));
  assert.ok(!HouseGame.carryUseful(state, "playroom") && !HouseGame.carryUseful(state, "living"));
  // In the kitchen the mug goes in the sink and moves on to the rack.
  assert.deepEqual(HouseGame.homesFor(state, "mug", "kitchen"), ["kitchen.sink"]);
  assert.deepEqual(HouseGame.homesFor(state, "sock-striped", "kitchen"), []);
  result = HouseGame.place(state, "mug", "kitchen.sink", "kitchen");
  assert.deepEqual(result.events.map((event) => event.type), ["placed", "moved"]);
  state = result.state;
  assert.deepEqual(state.place.mug, { at: "kitchen.rack", slot: 0 });
  assert.equal(HouseGame.arrangement(state, "kitchen.rack", "portrait", "kitchen").mug.look, "clean");
  assert.ok(!HouseGame.roomReady(state, "kitchen"));
  assert.deepEqual(HouseGame.hint(state, "kitchen"), { item: "bowl-big", target: "kitchen.bowls" });
});

test("bowls nest by size whatever order they come in; towels stack; socks pair", () => {
  let state = HouseGame.fresh();
  for (const id of ["bowl-small", "bowl-big", "bowl-mid"]) state = HouseGame.place(state, id, "kitchen.bowls", "kitchen").state;
  const nest = HouseGame.arrangement(state, "kitchen.bowls", "portrait", "kitchen");
  const big = nest["bowl-big"];
  const bigRim = big.y - HouseGame.ITEMS["bowl-big"].size.rest[1] + 8;
  assert.deepEqual([big.look, nest["bowl-mid"].look, nest["bowl-small"].look], ["rest", "nested", "nested"], "the big bowl stands, the others sit inside it");
  for (const id of ["bowl-mid", "bowl-small"]) {
    const rim = nest[id].y - 8;
    assert.ok(rim > bigRim && rim < bigRim + 8, `${id}'s rim is inside the big bowl's mouth`);
    assert.ok(HouseGame.ITEMS[id].size.rest[0] / 2 < HouseGame.ITEMS["bowl-big"].size.rest[0] / 2 - 6, `${id} fits inside its mouth`);
  }
  assert.ok(nest["bowl-small"].y > nest["bowl-mid"].y, "the little bowl sits inside the middle one");
  assert.deepEqual([big.order, nest["bowl-mid"].order, nest["bowl-small"].order], [0, 1, 2], "each drawn in front of the bowl around it");
  // Where the next bowl would go is shown before it is dropped: the big one
  // around the little one already there, which then sinks into it.
  let partial = HouseGame.place(HouseGame.fresh(), "bowl-small", "kitchen.bowls", "kitchen").state;
  assert.equal(HouseGame.arrangement(partial, "kitchen.bowls", "portrait", "kitchen")["bowl-small"].look, "rest", "alone, the little bowl stands");
  const preview = HouseGame.arrangement(partial, "kitchen.bowls", "portrait", "kitchen", "bowl-big");
  assert.equal(preview["bowl-big"].look, "rest");
  assert.equal(preview["bowl-small"].look, "nested");
  state = HouseGame.place(state, "towel-blue", "laundry.mat", "laundry").state;
  state = HouseGame.place(state, "towel-pink", "laundry.mat", "laundry").state;
  const stack = HouseGame.arrangement(state, "laundry.mat", "portrait", "laundry");
  assert.ok(stack["towel-blue"].y > stack["towel-pink"].y, "the first towel at the bottom");
  assert.equal(stack["towel-pink"].look, "folded");
  // The living room sock may come first or second.
  for (const order of [["sock-match", "sock-striped"], ["sock-striped", "sock-match"]]) {
    state = HouseGame.fresh();
    state = HouseGame.place(state, "sock-striped", CARRY, "living").state;
    let result = HouseGame.place(state, order[0], "laundry.tray", "laundry");
    assert.ok(!result.events.some((event) => event.type === "paired"));
    result = HouseGame.place(result.state, order[1], "laundry.tray", "laundry");
    assert.ok(result.events.some((event) => event.type === "paired"), order.join(" then "));
  }
});

test("every home, empty or about to take its first thing, can say where things sit", () => {
  const state = HouseGame.fresh();
  Object.entries(TARGETS).forEach(([targetId, target]) => {
    const roomId = target.room || "kitchen";
    STAGE_NAMES.forEach((stage) => {
      if (targetId === SPARE) return;
      assert.deepEqual(HouseGame.arrangement(state, targetId, stage, roomId), {}, `${targetId} empty`);
      target.accepts.forEach((id) => {
        const spot = HouseGame.arrangement(state, targetId, stage, roomId, id)[id];
        assert.ok(spot && Number.isFinite(spot.x) && Number.isFinite(spot.y), `${id} into an empty ${targetId} (${stage})`);
      });
    });
  });
});

test("the sponge wipes the crumbs once; the kitchen needs them gone", () => {
  let state = HouseGame.fresh();
  for (const id of ["bowl-big", "bowl-mid", "bowl-small"]) state = HouseGame.place(state, id, "kitchen.bowls", "kitchen").state;
  for (const id of ["jar-berry", "jar-cookie", "jar-pasta"]) state = HouseGame.place(state, id, "kitchen.pantry", "kitchen").state;
  assert.ok(!HouseGame.roomReady(state, "kitchen"));
  assert.deepEqual(HouseGame.hint(state, "kitchen"), { item: "sponge", target: "crumbs" });
  assert.deepEqual(HouseGame.homesFor(state, "sponge", "kitchen"), ["crumbs"]);
  const result = HouseGame.wipe(state);
  assert.deepEqual(result.events, [{ type: "wiped" }, { type: "room", room: "kitchen" }]);
  assert.equal(HouseGame.wipe(result.state), null);
  assert.deepEqual(HouseGame.hint(result.state, "kitchen"), { home: true });
});

test("any order of play tidies the whole house, which then plays again with the spare basket", () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const random = seeded(seed);
    const states = playThrough(HouseGame.fresh(seed % 2), random);
    const last = states.at(-1);
    assert.ok(HouseGame.houseReady(last), `seed ${seed}: the house is ready`);
    assert.equal(last.done, true);
    assert.equal(last.tidies, 1);
    // Rooms never stop being ready once they are.
    ROOM_IDS.forEach((roomId) => {
      const first = states.findIndex((state) => HouseGame.roomReady(state, roomId));
      assert.ok(states.slice(first).every((state) => HouseGame.roomReady(state, roomId)), `seed ${seed}: ${roomId} stays ready`);
    });
    assert.equal(HouseGame.mapHint(last), null);
  }
  let state = playThrough(HouseGame.fresh(0), seeded(99)).at(-1);
  assert.equal(HouseGame.targetExists(HouseGame.fresh(), SPARE), false, "no spare basket before the first tidy");
  assert.ok(HouseGame.targetExists(state, SPARE));
  state = HouseGame.moveSpare(state, "rug");
  assert.equal(state.spare, "rug");
  assert.equal(HouseGame.moveSpare(state, "rug"), null);
  const again = HouseGame.replay(state);
  assert.equal(again.layout, 1, "the other mess");
  assert.equal(again.tidies, 1);
  assert.equal(again.spare, "rug", "the basket stays where it was put");
  assert.equal(again.done, false);
  assert.deepEqual(again.place, {});
  assert.ok(HouseGame.homesFor(again, "car", "living").includes(SPARE), "toys may go in the spare basket");
  const finished = playThrough(again, seeded(7)).at(-1);
  assert.equal(finished.tidies, 2);
  assert.equal(HouseGame.replay(finished).layout, 0);
});

test("a save comes back exactly, and a muddled one is not trusted", () => {
  const random = seeded(5);
  const states = playThrough(HouseGame.fresh(1), random);
  states.forEach((state, index) => {
    const back = HouseGame.load(HouseGame.serialize({ ...state, view: "kitchen" }));
    assert.deepEqual(back, { ...state, view: "kitchen" }, `step ${index}`);
  });
  const good = JSON.parse(HouseGame.serialize(states[6]));
  const bad = [
    "not json",
    "null",
    JSON.stringify({ ...good, version: 2 }),
    JSON.stringify({ ...good, layout: 5 }),
    JSON.stringify({ ...good, view: "attic" }),
    JSON.stringify({ ...good, spare: "roof" }),
    JSON.stringify({ ...good, tidies: -1 }),
    JSON.stringify({ ...good, crumbs: "yes" }),
    JSON.stringify({ ...good, place: { ...good.place, teapot: { at: "living.bin", slot: 0 } } }),
    JSON.stringify({ ...good, place: { block: { at: "kitchen.bowls", slot: 0 } } }),
    JSON.stringify({ ...good, place: { block: { at: "living.bin", slot: 0 }, ball: { at: "living.bin", slot: 0 } } }),
    JSON.stringify({ ...good, place: { block: { at: "living.bin", slot: 7 } } }),
    JSON.stringify({ ...good, place: { block: { at: SPARE, slot: 0 } }, tidies: 0 }),
    JSON.stringify({ ...good, place: { block: { at: CARRY, slot: 0 } } }),
    JSON.stringify({ ...good, place: { mug: { at: "laundry.tray", slot: 0 } } }),
    JSON.stringify({ ...good, place: { ball: { at: "kitchen.rack", slot: 0 } } }),
    JSON.stringify({ ...good, done: true }),
  ];
  // Names every object has must not pass for things or homes.
  for (const name of ["toString", "constructor", "__proto__", "hasOwnProperty"]) {
    bad.push(JSON.stringify({ ...good, place: { block: { at: name, slot: 0 } } }));
    bad.push(`{"version":1,"layout":0,"tidies":0,"spare":"wall","view":"living","crumbs":false,"done":false,"place":{"${name}":{"at":"living.bin","slot":0}}}`);
  }
  bad.forEach((text) => assert.equal(HouseGame.load(text), null, text.slice(0, 120)));
  assert.deepEqual(HouseGame.load(JSON.stringify({ ...good, place: { mug: { at: "kitchen.rack", slot: 0 } } })).place, { mug: { at: "kitchen.rack", slot: 0 } });
});

test("the timer starts with the first thing put away and the stars follow the time", () => {
  const minute = 60 * 1000;
  assert.deepEqual([0, 6 * minute, 6 * minute + 1, 10 * minute, 10 * minute + 1, 60 * minute].map(HouseGame.starsFor), [3, 3, 2, 2, 1, 1]);
  let state = HouseGame.fresh();
  assert.deepEqual([state.started, state.elapsed, state.result], [false, 0, null], "nothing timed before the first thing");
  for (const first of [["mug", CARRY, "living"], ["block", "living.bin", "living"]]) {
    assert.equal(HouseGame.place(HouseGame.fresh(), ...first).state.started, true, `${first[0]} starts the timer`);
  }
  assert.equal(HouseGame.wipe(HouseGame.fresh()).state.started, true, "so does wiping the crumbs");
  // The board keeps the time in the state; finishing records it.
  for (const [ms, stars] of [[5 * minute, 3], [8 * minute, 2], [11 * minute, 1]]) {
    const states = playThrough(HouseGame.fresh(), seeded(3));
    const last = states.at(-2);
    const result = (() => {
      for (const roomId of ROOM_IDS) {
        for (const id of ITEM_IDS) {
          const [target] = HouseGame.homesFor({ ...last, elapsed: ms }, id, roomId);
          if (target) return HouseGame.place({ ...last, elapsed: ms }, id, target, roomId);
        }
      }
      return HouseGame.wipe({ ...last, elapsed: ms });
    })();
    assert.ok(result.events.some((event) => event.type === "house" && event.stars === stars && event.ms === ms));
    assert.deepEqual(result.state.result, { ms, stars }, `${ms / minute} minutes earns ${stars}`);
    const again = HouseGame.replay(result.state);
    assert.deepEqual([again.started, again.elapsed, again.result], [false, 0, null], "a new mess starts untimed");
  }
});

test("saves keep the timer, saves from before it load untimed, and a muddled timer is not trusted", () => {
  const state = { ...HouseGame.place(HouseGame.fresh(), "block", "living.bin", "living").state, elapsed: 61234 };
  assert.deepEqual(HouseGame.load(HouseGame.serialize(state)), state);
  const old = JSON.parse(HouseGame.serialize(state));
  delete old.started;
  delete old.elapsed;
  delete old.result;
  const loaded = HouseGame.load(JSON.stringify(old));
  assert.deepEqual([loaded.started, loaded.elapsed, loaded.result], [false, 0, null]);
  assert.deepEqual(loaded.place, state.place, "with everything else kept");
  const done = playThrough(HouseGame.fresh(), seeded(4)).at(-1);
  assert.deepEqual(HouseGame.load(HouseGame.serialize(done)).result, done.result);
  const good = JSON.parse(HouseGame.serialize(state));
  for (const bad of [{ elapsed: -1 }, { elapsed: "61" }, { elapsed: 1e12 }, { started: "yes" }, { result: { ms: 1000, stars: 3 } }]) {
    assert.equal(HouseGame.load(JSON.stringify({ ...good, ...bad })), null, JSON.stringify(bad));
  }
  const goodDone = JSON.parse(HouseGame.serialize(done));
  assert.equal(HouseGame.load(JSON.stringify({ ...goodDone, result: { ms: 20 * 60 * 1000, stars: 3 } })), null, "stars that do not match the time");
});

test("a room's mess can be brought back while the house is tidied", () => {
  let state = HouseGame.fresh(0, { seed: 9 });
  assert.equal(HouseGame.resetRoom(state, "living"), null, "nothing to bring back in an untouched room");
  state = HouseGame.place(state, "mug", CARRY, "living").state;
  state = HouseGame.place(state, "sock-striped", CARRY, "living").state;
  state = HouseGame.place(state, "block", "living.bin", "living").state;
  state = HouseGame.place(state, "mug", "kitchen.sink", "kitchen").state;
  state = HouseGame.place(state, "bowl-big", "kitchen.bowls", "kitchen").state;
  state = HouseGame.wipe(state).state;
  state = HouseGame.place(state, "towel-pink", "laundry.mat", "laundry").state;
  // The kitchen: its own things back, the crumbs back, the mug back into
  // the carry basket; the other rooms untouched.
  let back = HouseGame.resetRoom(state, "kitchen");
  assert.equal(back.place["bowl-big"], undefined);
  assert.equal(back.crumbs, false);
  assert.deepEqual(back.place.mug, { at: CARRY, slot: 0 }, "the mug waits in the carry basket again");
  assert.deepEqual(back.place.block, state.place.block);
  assert.deepEqual(back.place["towel-pink"], state.place["towel-pink"]);
  assert.ok(HouseGame.homesFor(back, "mug", "kitchen").includes("kitchen.sink"), "and can be put in the sink again");
  // The living room: its own things back to their spots, the strays too,
  // from the basket and from the kitchen.
  back = HouseGame.resetRoom(state, "living");
  assert.equal(back.place.block, undefined);
  assert.equal(back.place.mug, undefined);
  assert.equal(back.place["sock-striped"], undefined);
  assert.deepEqual(back.place["bowl-big"], state.place["bowl-big"]);
  assert.equal(back.crumbs, true);
  assert.equal(HouseGame.carried(back).length, 0);
  // The laundry room, with the sock from the living room on the tray.
  let laundry = HouseGame.place(state, "sock-striped", "laundry.tray", "laundry").state;
  back = HouseGame.resetRoom(laundry, "laundry");
  assert.equal(back.place["towel-pink"], undefined);
  assert.equal(back.place["sock-striped"].at, CARRY, "the striped sock back in the basket");
  // The timer goes on; a load of the result is trusted.
  state = { ...state, elapsed: 42000 };
  back = HouseGame.resetRoom(state, "living");
  assert.deepEqual([back.started, back.elapsed], [true, 42000]);
  assert.deepEqual(HouseGame.load(HouseGame.serialize(back)), back);
  // Not once the house is finished: its replay brings a new mess.
  const done = playThrough(HouseGame.fresh(0, { seed: 10 }), seeded(11)).at(-1);
  assert.equal(HouseGame.resetRoom(done, "living"), null);
  // The spare basket stays where it was put; toys in it go back out.
  let spare = HouseGame.fresh(0, { seed: 12, tidies: 1, spare: "rug" });
  spare = HouseGame.place(spare, "car", SPARE, "living").state;
  back = HouseGame.resetRoom(spare, "living");
  assert.equal(back.spare, "rug");
  assert.equal(back.place.car, undefined);
});

test("the stage that suits a screen is the one that draws the room larger", () => {
  assert.equal(HouseGame.stageFor(316, 640), "portrait");
  assert.equal(HouseGame.stageFor(704, 1170), "portrait");
  assert.equal(HouseGame.stageFor(1240, 640), "landscape");
  assert.equal(HouseGame.stageFor(700, 250), "landscape");
});
