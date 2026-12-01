"use strict";

// The House tab's rules, kept free of the page so node can test them: the
// four rooms, the 24 things to put away and the sponge, where each one may
// go, where everything starts in each of the two messes, when a room and
// the house are tidy, what the carry basket holds, which thing a hint
// points at, and how a save is checked before it is trusted.
// house-board.js draws it all and app.js routes touches to it.
//
// Positions are in stage units. Each room has a tall stage for upright
// screens and a wide one for sideways screens; house-board.js scales the
// one that fits best into the screen. A thing's position is its foot: the
// middle of its bottom edge, where it rests on the floor or a shelf.
const HouseGame = (() => {
  const VERSION = 1;
  const ROOM_IDS = ["living", "kitchen", "laundry", "playroom"];
  const ROOM_NAMES = { living: "Living room", kitchen: "Kitchen", laundry: "Laundry room", playroom: "Playroom" };
  // The carry basket holds the two things that belong in another room.
  const CARRY = "carry";
  const CARRY_SLOTS = 2;
  // The spare toy basket, after the first whole tidy.
  const SPARE = "living.spare";

  const STAGES = {
    portrait: { width: 600, height: 1080, floor: 440 },
    landscape: { width: 1100, height: 600, floor: 270 },
  };

  // Sizes are [width, height] for each look. "rest" is how it lies loose.
  const ITEMS = {
    "book-blue": { room: "living", name: "Blue book", size: { rest: [104, 30], upright: [42, 116] } },
    "book-red": { room: "living", name: "Red book", size: { rest: [104, 30], upright: [42, 116] } },
    block: { room: "living", name: "Block", size: { rest: [86, 86] } },
    ball: { room: "living", name: "Beach ball", size: { rest: [88, 88] } },
    car: { room: "living", name: "Toy car", size: { rest: [112, 64] } },
    mug: { room: "living", to: "kitchen", name: "Yellow mug", size: { rest: [84, 76], clean: [84, 76] } },
    "sock-striped": { room: "living", to: "laundry", name: "Striped sock", size: { rest: [96, 52] } },
    // "nested": only the rim shows, inside a bigger bowl.
    "bowl-big": { room: "kitchen", name: "Big bowl", nest: 3, size: { rest: [124, 54], nested: [124, 16] } },
    "bowl-mid": { room: "kitchen", name: "Middle bowl", nest: 2, size: { rest: [104, 46], nested: [104, 16] } },
    "bowl-small": { room: "kitchen", name: "Little bowl", nest: 1, size: { rest: [84, 38], nested: [84, 16] } },
    "jar-berry": { room: "kitchen", name: "Berry jar", size: { rest: [64, 86] } },
    "jar-cookie": { room: "kitchen", name: "Cookie jar", size: { rest: [64, 86] } },
    "jar-pasta": { room: "kitchen", name: "Pasta jar", size: { rest: [64, 86] } },
    "towel-pink": { room: "laundry", name: "Pink towel", size: { rest: [116, 64], folded: [112, 36] } },
    "towel-blue": { room: "laundry", name: "Blue towel", size: { rest: [116, 64], folded: [112, 36] } },
    "shirt-green": { room: "laundry", name: "Green shirt", size: { rest: [108, 90] } },
    "shirt-yellow": { room: "laundry", name: "Yellow shirt", size: { rest: [108, 90] } },
    "sock-match": { room: "laundry", name: "Striped sock", size: { rest: [96, 52] } },
    "block-a": { room: "playroom", name: "Block", size: { rest: [78, 78] } },
    "block-b": { room: "playroom", name: "Block", size: { rest: [78, 78] } },
    train: { room: "playroom", name: "Train", size: { rest: [136, 78] } },
    "ball-red": { room: "playroom", name: "Ball", size: { rest: [72, 72] } },
    bunny: { room: "playroom", name: "Toy bunny", size: { rest: [84, 116] } },
    "picture-book": { room: "playroom", name: "Picture book", size: { rest: [108, 30], upright: [44, 112] } },
  };
  // The sponge is a tool, not a thing to put away: it wipes the crumbs and
  // goes back to its dish.
  const SPONGE = { id: "sponge", room: "kitchen", name: "Sponge", size: { rest: [84, 46] } };

  // Where things go. arrange: "slots" fills the first free spot; "stack"
  // piles in the order they come; "nest" sorts by size so the bowls nest
  // whatever order they come in; "pair" is the sock tray. look is how a
  // thing looks there. then: where it moves on its own afterwards.
  const TARGETS = {
    "living.bin": { room: "living", name: "Toy bin", accepts: ["block", "ball", "car"], lid: true },
    "living.shelf": { room: "living", name: "Bookshelf", accepts: ["book-blue", "book-red"], look: "upright" },
    "living.shelf-top": { room: "living", name: "Top of the bookshelf", accepts: ["block", "ball", "car"] },
    "living.table": { room: "living", name: "Side table", accepts: ["book-blue", "book-red"], arrange: "stack" },
    [SPARE]: { room: "living", name: "Toy basket", accepts: ["block", "ball", "car"], spare: true },
    "kitchen.bowls": { room: "kitchen", name: "Bowl stack", accepts: ["bowl-big", "bowl-mid", "bowl-small"], arrange: "nest" },
    "kitchen.pantry": { room: "kitchen", name: "Jar shelf", accepts: ["jar-berry", "jar-cookie", "jar-pasta"] },
    "kitchen.sink": { room: "kitchen", name: "Sink", accepts: ["mug"], then: "kitchen.rack" },
    "kitchen.rack": { room: "kitchen", name: "Drying rack", accepts: [], look: "clean" },
    "laundry.mat": { room: "laundry", name: "Folding mat", accepts: ["towel-pink", "towel-blue"], arrange: "stack", look: "folded" },
    "laundry.hamper": { room: "laundry", name: "Shirt basket", accepts: ["shirt-green", "shirt-yellow"] },
    // A little sock basket on the washer. Its id stays "laundry.tray" so
    // saves made when it was a tray on the floor still load.
    "laundry.tray": { room: "laundry", name: "Sock basket", accepts: ["sock-match", "sock-striped"], arrange: "pair" },
    "playroom.blocks": { room: "playroom", name: "Block drawer", accepts: ["block-a", "block-b"] },
    "playroom.balls": { room: "playroom", name: "Ball drawer", accepts: ["ball-red"] },
    "playroom.shelf-book": { room: "playroom", name: "Book shelf", accepts: ["picture-book"], look: "upright" },
    "playroom.shelf-top": { room: "playroom", name: "Top of the shelf", accepts: ["bunny"] },
    "playroom.cubby": { room: "playroom", name: "Train cubby", accepts: ["train"] },
    "playroom.track": { room: "playroom", name: "Train track", accepts: ["train"] },
    [CARRY]: { room: null, name: "Carry basket", accepts: ["mug", "sock-striped"] },
  };
  // How far below the rim of the bowl around it each nested bowl's rim
  // sits, and how high each folded towel sits on the last.
  const NEST_DROP = 3;
  const STACK_STEP = { "living.table": 30, "laundry.mat": 34 };

  // Stars for how fast the house is tidied: timed from the first thing put
  // away to the last, counting only time the tab is open and awake. Three
  // within 6 minutes, two within 10, and one for finishing at all.
  const STAR_LIMITS_MS = [6 * 60 * 1000, 10 * 60 * 1000];
  const MAX_ELAPSED_MS = 24 * 60 * 60 * 1000;

  function starsFor(ms) {
    if (ms <= STAR_LIMITS_MS[0]) return 3;
    return ms <= STAR_LIMITS_MS[1] ? 2 : 1;
  }

  // The crumbs on the kitchen table, as little patches the sponge wipes.
  const CRUMB_REACH = 46;

  // Furniture and spots, per room and stage. box: [left, top, width,
  // height]; hit: where a dropped thing counts as on target; slots: feet.
  // decor is painted once with the room and takes no touches.
  const PLACES = {
    living: {
      portrait: {
        decor: [
          { art: "rug", box: [40, 590, 520, 260] },
          { art: "window", box: [180, 50, 180, 180] },
          { art: "picture", box: [128, 80, 50, 60] },
          { art: "sofa", box: [132, 270, 262, 200] },
          { art: "bookshelf", box: [404, 110, 184, 360] },
          { art: "side-table", box: [24, 340, 104, 130] },
          { art: "bin", box: [396, 760, 180, 150] },
        ],
        targets: {
          "living.shelf-top": { hit: [404, 10, 184, 112], slots: [[496, 110]] },
          "living.shelf": { hit: [404, 112, 184, 136], slots: [[470, 236], [522, 236]] },
          "living.table": { hit: [14, 236, 124, 150], slots: [[76, 352]] },
          "living.bin": { hit: [386, 690, 200, 230], slots: [[446, 836], [530, 834], [488, 850]], front: [396, 760, 180, 150] },
        },
        carry: [112, 1044],
        spare: { wall: [485, 584], rug: [185, 744] },
        sofa: [263, 382],
      },
      landscape: {
        decor: [
          { art: "rug", box: [190, 330, 660, 220] },
          { art: "window", box: [480, 24, 160, 150] },
          { art: "picture", box: [896, 70, 56, 64] },
          { art: "sofa", box: [150, 100, 300, 180] },
          { art: "bookshelf", box: [680, 96, 184, 214] },
          { art: "side-table", box: [30, 150, 104, 130] },
          { art: "bin", box: [900, 330, 180, 150] },
        ],
        targets: {
          "living.shelf-top": { hit: [680, 0, 184, 104], slots: [[772, 96]] },
          "living.shelf": { hit: [680, 100, 184, 136], slots: [[746, 224], [798, 224]] },
          "living.table": { hit: [20, 50, 124, 136], slots: [[82, 162]] },
          "living.bin": { hit: [890, 260, 200, 230], slots: [[950, 405], [1034, 403], [992, 418]], front: [900, 330, 180, 150] },
        },
        carry: [112, 564],
        spare: { wall: [775, 420], rug: [375, 504] },
        sofa: [300, 201],
      },
    },
    kitchen: {
      portrait: {
        decor: [
          { art: "window-gingham", box: [190, 50, 170, 150] },
          { art: "counter", box: [20, 300, 560, 170], parts: { stove: [30, 130], dish: [140, 196], sink: [204, 344], rack: [352, 442] } },
          { art: "wall-shelf", box: [400, 200, 180, 16] },
          { art: "table", box: [150, 640, 300, 150] },
        ],
        targets: {
          "kitchen.pantry": { hit: [396, 100, 188, 116], slots: [[432, 200], [490, 200], [548, 200]] },
          "kitchen.bowls": { hit: [446, 200, 134, 120], slots: [[512, 312]] },
          "kitchen.sink": { hit: [196, 214, 156, 120], slots: [[274, 316]] },
          "kitchen.rack": { hit: [350, 214, 96, 110], slots: [[397, 312]] },
        },
        crumbs: { hit: [150, 606, 300, 110], patches: [[196, 662], [238, 674], [282, 656], [326, 676], [370, 660], [410, 672], [304, 690], [252, 694], [350, 694]] },
        sponge: [168, 314],
        carry: [112, 1044],
      },
      landscape: {
        decor: [
          { art: "window-gingham", box: [380, 20, 170, 120] },
          { art: "counter", box: [20, 150, 720, 150], parts: { stove: [30, 150], dish: [160, 216], sink: [226, 366], rack: [376, 466] } },
          { art: "wall-shelf", box: [780, 150, 200, 16] },
          { art: "fridge", box: [1000, 60, 90, 240] },
          { art: "table", box: [380, 380, 320, 140] },
        ],
        targets: {
          "kitchen.pantry": { hit: [770, 50, 220, 116], slots: [[818, 150], [880, 150], [942, 150]] },
          "kitchen.bowls": { hit: [470, 56, 134, 120], slots: [[536, 162]] },
          "kitchen.sink": { hit: [218, 66, 156, 116], slots: [[296, 166]] },
          "kitchen.rack": { hit: [374, 66, 96, 110], slots: [[421, 162]] },
        },
        crumbs: { hit: [380, 350, 320, 110], patches: [[430, 400], [472, 412], [516, 396], [560, 414], [604, 400], [648, 410], [540, 428], [490, 430], [590, 430]] },
        sponge: [188, 164],
        carry: [112, 564],
      },
    },
    laundry: {
      portrait: {
        decor: [
          { art: "round-window", box: [400, 40, 140, 140] },
          { art: "bottle-shelf", box: [150, 70, 200, 94] },
          { art: "washer", box: [24, 250, 170, 220] },
          { art: "sock-basket", box: [34, 200, 150, 50] },
          { art: "bench", box: [206, 320, 190, 150] },
          { art: "hamper", box: [412, 270, 168, 200] },
        ],
        targets: {
          "laundry.mat": { hit: [196, 214, 210, 140], slots: [[301, 332]] },
          "laundry.hamper": { hit: [402, 200, 188, 280], slots: [[466, 350], [528, 346]], front: [412, 270, 168, 200] },
          "laundry.tray": { hit: [24, 120, 170, 150], slots: [[86, 226], [132, 230]], front: [34, 200, 150, 50] },
        },
        carry: [112, 1044],
      },
      landscape: {
        decor: [
          { art: "round-window", box: [700, 30, 140, 140] },
          { art: "bottle-shelf", box: [236, 30, 200, 94] },
          { art: "washer", box: [24, 130, 170, 180] },
          { art: "sock-basket", box: [34, 80, 150, 50] },
          { art: "bench", box: [230, 170, 190, 140] },
          { art: "hamper", box: [450, 140, 168, 180] },
        ],
        targets: {
          "laundry.mat": { hit: [220, 64, 210, 136], slots: [[325, 182]] },
          "laundry.hamper": { hit: [440, 70, 188, 260], slots: [[506, 220], [568, 216]], front: [450, 140, 168, 180] },
          "laundry.tray": { hit: [24, 36, 170, 124], slots: [[86, 106], [132, 110]], front: [34, 80, 150, 50] },
        },
        carry: [112, 564],
      },
    },
    playroom: {
      portrait: {
        decor: [
          { art: "bunting", box: [130, 20, 450, 60] },
          { art: "rocket", box: [150, 110, 90, 110] },
          { art: "round-rug", box: [50, 620, 500, 280] },
          { art: "track", box: [110, 674, 380, 172] },
          { art: "drawers", box: [20, 300, 296, 170] },
          { art: "toy-shelf", box: [330, 120, 254, 350] },
        ],
        targets: {
          "playroom.shelf-top": { hit: [330, 4, 254, 120], slots: [[457, 120]] },
          "playroom.shelf-book": { hit: [334, 128, 96, 128], slots: [[378, 252]] },
          "playroom.cubby": { hit: [334, 262, 246, 104], slots: [[457, 362]] },
          "playroom.blocks": { hit: [20, 220, 160, 250], slots: [[66, 372], [136, 372]], front: [20, 300, 162, 170] },
          "playroom.balls": { hit: [180, 220, 136, 250], slots: [[246, 370]], front: [180, 300, 136, 170] },
          "playroom.track": { hit: [90, 650, 420, 240], slots: [[300, 850]] },
        },
        carry: [112, 1044],
      },
      landscape: {
        decor: [
          { art: "bunting", box: [140, 10, 900, 50] },
          { art: "rocket", box: [150, 80, 80, 100] },
          { art: "round-rug", box: [180, 340, 600, 220] },
          { art: "track", box: [260, 378, 440, 144] },
          { art: "drawers", box: [250, 130, 296, 170] },
          { art: "toy-shelf", box: [780, 120, 254, 310] },
        ],
        targets: {
          "playroom.shelf-top": { hit: [780, 4, 254, 120], slots: [[907, 120]] },
          "playroom.shelf-book": { hit: [784, 128, 96, 128], slots: [[828, 252]] },
          "playroom.cubby": { hit: [784, 262, 246, 104], slots: [[907, 362]] },
          "playroom.blocks": { hit: [250, 50, 160, 250], slots: [[296, 202], [366, 202]], front: [250, 130, 162, 170] },
          "playroom.balls": { hit: [410, 50, 136, 250], slots: [[476, 200]], front: [410, 130, 136, 170] },
          "playroom.track": { hit: [240, 360, 480, 190], slots: [[480, 518]] },
        },
        carry: [112, 564],
      },
    },
  };

  // Each mess: where everything starts (feet), per stage, and the order
  // hints point things out in. The first living room thing is the chunky
  // block, next to the toy bin, so the first move teaches the game. In
  // every mess two toys lie by the rug, where the spare basket can go.
  const LAYOUTS = [
    {
      order: {
        living: ["block", "ball", "car", "book-blue", "book-red", "mug", "sock-striped"],
        kitchen: ["bowl-big", "bowl-mid", "bowl-small", "jar-berry", "jar-cookie", "jar-pasta"],
        laundry: ["towel-pink", "towel-blue", "shirt-green", "shirt-yellow", "sock-match"],
        playroom: ["block-a", "block-b", "ball-red", "train", "picture-book", "bunny"],
      },
      portrait: {
        block: [320, 760], ball: [230, 590], car: [90, 600], "book-blue": [330, 950], "book-red": [500, 1010],
        mug: "sofa", "sock-striped": [330, 560],
        "bowl-big": [90, 560], "bowl-mid": [500, 600], "bowl-small": [300, 900],
        "jar-berry": [500, 860], "jar-cookie": [100, 760], "jar-pasta": [420, 1010],
        "towel-pink": [120, 600], "towel-blue": [330, 640], "shirt-green": [480, 640], "shirt-yellow": [300, 1000], "sock-match": [180, 800],
        "block-a": [110, 580], "block-b": [500, 1000], train: [470, 620], "ball-red": [100, 960], bunny: [300, 1040], "picture-book": [300, 560],
      },
      landscape: {
        block: [820, 520], ball: [480, 380], car: [330, 350], "book-blue": [560, 560], "book-red": [290, 560],
        mug: "sofa", "sock-striped": [620, 370],
        "bowl-big": [250, 380], "bowl-mid": [800, 340], "bowl-small": [900, 520],
        "jar-berry": [300, 560], "jar-cookie": [1000, 420], "jar-pasta": [760, 560],
        "towel-pink": [330, 420], "towel-blue": [600, 540], "shirt-green": [700, 380], "shirt-yellow": [420, 560], "sock-match": [960, 330],
        "block-a": [160, 360], "block-b": [640, 330], train: [1000, 520], "ball-red": [300, 560], bunny: [700, 560], "picture-book": [580, 400],
      },
    },
    {
      order: {
        living: ["block", "car", "ball", "book-red", "book-blue", "sock-striped", "mug"],
        kitchen: ["jar-cookie", "jar-berry", "jar-pasta", "bowl-small", "bowl-mid", "bowl-big"],
        laundry: ["shirt-green", "shirt-yellow", "towel-blue", "towel-pink", "sock-match"],
        playroom: ["train", "ball-red", "block-a", "block-b", "bunny", "picture-book"],
      },
      portrait: {
        block: [330, 700], car: [230, 830], ball: [520, 680], "book-blue": [300, 382], "book-red": [90, 560],
        mug: [360, 1010], "sock-striped": [250, 540],
        "bowl-big": [500, 980], "bowl-mid": [90, 580], "bowl-small": [300, 560],
        "jar-berry": [100, 800], "jar-cookie": [520, 700], "jar-pasta": [300, 920],
        "towel-pink": [480, 1000], "towel-blue": [110, 760], "shirt-green": [300, 600], "shirt-yellow": [480, 620], "sock-match": [260, 880],
        "block-a": [480, 1000], "block-b": [120, 640], train: [300, 1010], "ball-red": [500, 580], bunny: [110, 960], "picture-book": [300, 540],
      },
      landscape: {
        block: [520, 440], car: [560, 540], ball: [760, 540], "book-blue": [370, 201], "book-red": [220, 330],
        mug: [600, 330], "sock-striped": [950, 560],
        "bowl-big": [900, 400], "bowl-mid": [300, 540], "bowl-small": [260, 360],
        "jar-berry": [780, 560], "jar-cookie": [1040, 560], "jar-pasta": [1040, 400],
        "towel-pink": [900, 330], "towel-blue": [300, 400], "shirt-green": [520, 450], "shirt-yellow": [680, 560], "sock-match": [380, 560],
        "block-a": [900, 540], "block-b": [180, 360], train: [680, 360], "ball-red": [1000, 560], bunny: [300, 570], "picture-book": [500, 460],
      },
    },
  ];

  const ITEM_IDS = Object.keys(ITEMS);
  const STRAYS = ITEM_IDS.filter((id) => ITEMS[id].to);

  function item(id) {
    return id === SPONGE.id ? SPONGE : ITEMS[id];
  }

  function fresh(layout = 0, keep = {}) {
    return {
      version: VERSION,
      layout: layout % LAYOUTS.length,
      tidies: keep.tidies || 0,
      spare: keep.spare || "wall",
      view: "living",
      // Where things start in this mess: scattered from this number, or the
      // mess's hand-placed spots when it is null (saves from before).
      seed: Number.isInteger(keep.seed) ? keep.seed >>> 0 : null,
      place: {},
      crumbs: false,
      done: false,
      // The timer: whether the first thing has been put away, the play time
      // since, and the finished house's time and stars.
      started: false,
      elapsed: 0,
      result: null,
    };
  }

  function copy(state) {
    return { ...state, place: { ...state.place } };
  }

  // The room a thing is in now: where it started, until it is put in the
  // carry basket, and then the room it belongs in once it gets there.
  function roomOf(state, id) {
    const at = state.place[id];
    if (!at) return item(id).room;
    if (at.at === CARRY) return null;
    return TARGETS[at.at].room;
  }

  function targetExists(state, targetId) {
    return targetId !== SPARE || state.tidies > 0;
  }

  function occupants(state, targetId) {
    return ITEM_IDS.filter((id) => state.place[id]?.at === targetId);
  }

  function capacity(targetId, stage = "portrait", room = TARGETS[targetId]?.room) {
    if (targetId === CARRY) return CARRY_SLOTS;
    if (targetId === SPARE) return 3;
    const { arrange } = TARGETS[targetId];
    if (arrange === "stack" || arrange === "nest" || arrange === "pair") return TARGETS[targetId].accepts.length;
    return PLACES[room][stage].targets[targetId].slots.length;
  }

  // The first free slot of a target, or -1 when it is full.
  function freeSlot(state, targetId) {
    const taken = new Set(occupants(state, targetId).map((id) => state.place[id].slot));
    for (let slot = 0; slot < capacity(targetId); slot += 1) {
      if (!taken.has(slot)) return slot;
    }
    return -1;
  }

  // Where a thing can go from the room it is in now: its own room's homes,
  // or the carry basket for one that belongs in another room. Things that
  // are put away stay put, except in the carry basket on the way.
  function homesFor(state, id, roomId) {
    if (id === SPONGE.id) return state.crumbs || roomId !== "kitchen" ? [] : ["crumbs"];
    const thing = ITEMS[id];
    if (!thing) return [];
    const at = state.place[id];
    if (at && at.at !== CARRY) return [];
    if (!at && thing.room !== roomId) return [];
    if (at?.at === CARRY && thing.to !== roomId) return [];
    if (!at && thing.to) return freeSlot(state, CARRY) >= 0 ? [CARRY] : [];
    return Object.keys(TARGETS).filter((targetId) => TARGETS[targetId].room === roomId
      && TARGETS[targetId].accepts.includes(id)
      && targetExists(state, targetId)
      && freeSlot(state, targetId) >= 0);
  }

  // Whether a thing lying in a room can be picked up there.
  function movable(state, id, roomId) {
    return homesFor(state, id, roomId).length > 0;
  }

  // Puts a thing away. Returns the new state and what happened, or null
  // when it does not go there.
  function place(state, id, targetId, roomId) {
    if (!homesFor(state, id, roomId).includes(targetId)) return null;
    const next = copy(state);
    next.started = true;
    const events = [];
    const target = TARGETS[targetId];
    next.place[id] = { at: targetId, slot: freeSlot(state, targetId) };
    events.push({ type: "placed", id, target: targetId });
    if (target.then) {
      next.place[id] = { at: target.then, slot: 0 };
      events.push({ type: "moved", id, from: targetId, target: target.then });
    }
    if (target.arrange === "pair" && occupants(next, targetId).length === 2) events.push({ type: "paired", target: targetId });
    finishChecks(state, next, events);
    return { state: next, events };
  }

  function wipe(state) {
    if (state.crumbs) return null;
    const next = copy(state);
    next.started = true;
    next.crumbs = true;
    const events = [{ type: "wiped" }];
    finishChecks(state, next, events);
    return { state: next, events };
  }

  function finishChecks(before, after, events) {
    ROOM_IDS.forEach((roomId) => {
      if (!roomReady(before, roomId) && roomReady(after, roomId)) events.push({ type: "room", room: roomId });
    });
    if (!before.done && houseReady(after)) {
      after.done = true;
      after.tidies = before.tidies + 1;
      const ms = Math.round(after.elapsed);
      after.result = { ms, stars: starsFor(ms) };
      events.push({ type: "house", ms, stars: after.result.stars });
    }
  }

  // A room is ready when everything that started there has a home, the
  // two strays counting once they are in the carry basket, and the crumbs
  // are gone from the kitchen.
  function roomReady(state, roomId) {
    if (roomId === "kitchen" && !state.crumbs) return false;
    return ITEM_IDS.every((id) => ITEMS[id].room !== roomId || Boolean(state.place[id]));
  }

  function houseReady(state) {
    return ROOM_IDS.every((roomId) => roomReady(state, roomId)) && carried(state).length === 0;
  }

  function carried(state) {
    return ITEM_IDS.filter((id) => state.place[id]?.at === CARRY)
      .sort((a, b) => state.place[a].slot - state.place[b].slot);
  }

  // The carry basket shows in a room only when it is useful there: when a
  // stray still lies loose in it, or the basket holds something for it.
  function carryUseful(state, roomId) {
    return STRAYS.some((id) => (!state.place[id] && ITEMS[id].room === roomId)
      || (state.place[id]?.at === CARRY && ITEMS[id].to === roomId));
  }

  function layoutOf(state) {
    return LAYOUTS[state.layout % LAYOUTS.length];
  }

  // The next thing to do in a room, for a hint: a thing and one of its
  // homes, the sponge and the crumbs, or { home: true } when there is
  // nothing left to do here.
  function hint(state, roomId) {
    const carriedHere = carried(state).filter((id) => ITEMS[id].to === roomId);
    const order = [...carriedHere, ...layoutOf(state).order[roomId]];
    for (const id of order) {
      const homes = homesFor(state, id, roomId);
      if (homes.length) return { item: id, target: homes[0] };
    }
    if (roomId === "kitchen" && !state.crumbs) return { item: SPONGE.id, target: "crumbs" };
    return { home: true };
  }

  // The room the map points at: where the carry basket's things go, then
  // the first room still to tidy. null once the house is ready.
  function mapHint(state) {
    const going = carried(state)[0];
    if (going) return ITEMS[going].to;
    return ROOM_IDS.find((roomId) => !roomReady(state, roomId)) || null;
  }

  // A new mess in the same house, the other layout. The spare basket and
  // where it stands are kept.
  function replay(state, seed = null) {
    return fresh(state.layout + 1, { tidies: state.tidies, spare: state.spare, seed });
  }

  // Brings one room's mess back, while the house is being tidied: the
  // things that started there go back to their starting spots (the strays
  // too, from the carry basket or the room they were taken to), the
  // kitchen's crumbs come back, and strays put away here go back into the
  // carry basket, to be put away again. Returns null when there is nothing
  // to bring back, or the house is finished (its replay brings a new mess).
  function resetRoom(state, roomId) {
    if (state.done || !ROOM_IDS.includes(roomId)) return null;
    const next = copy(state);
    let changed = false;
    ITEM_IDS.forEach((id) => {
      const at = next.place[id];
      if (!at) return;
      if (ITEMS[id].room === roomId) {
        delete next.place[id];
        changed = true;
      }
    });
    ITEM_IDS.forEach((id) => {
      const at = next.place[id];
      if (!at || at.at === CARRY || !ITEMS[id].to || TARGETS[at.at].room !== roomId) return;
      next.place[id] = { at: CARRY, slot: freeSlot(next, CARRY) };
      changed = true;
    });
    if (roomId === "kitchen" && next.crumbs) {
      next.crumbs = false;
      changed = true;
    }
    return changed ? next : null;
  }

  function moveSpare(state, spot) {
    if (state.tidies < 1 || (spot !== "wall" && spot !== "rug") || state.spare === spot) return null;
    return { ...copy(state), spare: spot };
  }

  // A save is used only if every part of it makes sense; otherwise the
  // house starts fresh rather than in a muddle.
  function load(raw) {
    try {
      return loadSave(raw);
    } catch (_) {
      return null;
    }
  }

  const own = (table, key) => (Object.hasOwn(table, key) ? table[key] : null);

  function loadSave(raw) {
    let data = raw;
    if (typeof raw === "string") {
      try {
        data = JSON.parse(raw);
      } catch (_) {
        return null;
      }
    }
    if (!data || typeof data !== "object" || data.version !== VERSION) return null;
    const { layout, tidies } = data;
    if (!Number.isInteger(layout) || layout < 0 || layout >= LAYOUTS.length) return null;
    if (!Number.isInteger(tidies) || tidies < 0) return null;
    if (data.spare !== "wall" && data.spare !== "rug") return null;
    if (data.view !== "map" && !ROOM_IDS.includes(data.view)) return null;
    if (typeof data.crumbs !== "boolean" || typeof data.done !== "boolean") return null;
    const seed = data.seed ?? null;
    if (seed !== null && (!Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF)) return null;
    if (!data.place || typeof data.place !== "object" || Array.isArray(data.place)) return null;
    const state = { ...fresh(layout, { tidies, spare: data.spare, seed }), view: data.view, crumbs: data.crumbs };
    const taken = new Set();
    for (const [id, at] of Object.entries(data.place)) {
      const thing = own(ITEMS, id);
      if (!thing || !at || typeof at !== "object" || typeof at.at !== "string" || !Number.isInteger(at.slot)) return null;
      const target = own(TARGETS, at.at);
      if (!target) return null;
      // The drying rack takes only what the sink sends it.
      const via = at.at === "kitchen.rack" ? "kitchen.sink" : at.at;
      if (!TARGETS[via].accepts.includes(id) || !targetExists(state, at.at)) return null;
      // A stray is in the carry basket or in a home in the room it belongs in.
      if (thing.to && at.at !== CARRY && target.room !== thing.to) return null;
      if (at.slot < 0 || at.slot >= capacity(at.at) || taken.has(`${at.at}:${at.slot}`)) return null;
      taken.add(`${at.at}:${at.slot}`);
      state.place[id] = { at: at.at, slot: at.slot };
    }
    // A finished house must really be finished, and a house that is
    // finished is marked so.
    if (data.done !== houseReady(state)) return null;
    state.done = data.done;
    // The timer. Saves from before it had none: their timer starts at the
    // next thing put away.
    const started = data.started ?? false;
    const elapsed = data.elapsed ?? 0;
    if (typeof started !== "boolean") return null;
    if (typeof elapsed !== "number" || !Number.isFinite(elapsed) || elapsed < 0 || elapsed > MAX_ELAPSED_MS) return null;
    let result = data.result ?? null;
    if (result !== null) {
      if (typeof result !== "object" || !data.done || !Number.isFinite(result.ms) || result.ms < 0
        || result.ms > MAX_ELAPSED_MS || result.stars !== starsFor(result.ms)) return null;
      result = { ms: result.ms, stars: result.stars };
    }
    Object.assign(state, { started, elapsed, result });
    return state;
  }

  function serialize(state) {
    return JSON.stringify({
      version: VERSION,
      layout: state.layout,
      tidies: state.tidies,
      spare: state.spare,
      view: state.view,
      seed: state.seed,
      place: state.place,
      crumbs: state.crumbs,
      done: state.done,
      started: state.started,
      elapsed: Math.round(state.elapsed),
      result: state.result,
    });
  }

  // Which stage suits a screen: whichever lets the room be drawn larger.
  function stageFor(width, height) {
    const scale = (stage) => Math.min(width / STAGES[stage].width, height / STAGES[stage].height);
    return scale("landscape") > scale("portrait") ? "landscape" : "portrait";
  }

  // Where a thing starts in this mess, on this stage.
  function startOf(state, id, stage) {
    if (id === SPONGE.id) return PLACES.kitchen[stage].sponge;
    if (state.seed !== null && state.seed !== undefined) return scatterRoom(state.seed, ITEMS[id].room, stage)[id];
    return layoutSpot(state.layout, id, stage);
  }

  function layoutSpot(layout, id, stage) {
    const spot = LAYOUTS[layout % LAYOUTS.length][stage][id];
    return spot === "sofa" ? PLACES.living[stage].sofa : spot;
  }

  // ---------- Scattering a new mess ----------
  // Every mess puts things in new spots, worked out from the mess's seed so
  // the same mess comes back after a reload or a turn of the screen. Things
  // lie on the floor apart from each other and clear of the furniture, the
  // baskets' places, the crumbs and the map button; the chunky block lies
  // near the toy bin, so the first move stays short; two toys lie by the
  // rug, where the spare basket can stand; and the mug, and sometimes a
  // book, may be left on the sofa.
  const FLOOR_DECOR = new Set(["rug", "round-rug", "track"]);
  const APART = 22;
  const CLEAR = 10;
  const BLOCK_NEAR_BIN = 140;
  const BY_THE_RUG = 240;
  const scattered = new Map();

  function rng(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value + 0x6D2B79F5) | 0;
      let t = Math.imul(value ^ (value >>> 15), 1 | value);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function nameHash(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return hash >>> 0;
  }

  const rect = ([left, top, width, height]) => ({ left, top, right: left + width, bottom: top + height });
  const footBox = ([x, y], [w, h]) => ({ left: x - w / 2, right: x + w / 2, top: y - h, bottom: y });
  const overlaps = (a, b, pad = 0) => Math.min(a.right + pad, b.right) - Math.max(a.left - pad, b.left) > 0
    && Math.min(a.bottom + pad, b.bottom) - Math.max(a.top - pad, b.top) > 0;

  // What things must stay clear of in a room, on a stage.
  function blockedIn(roomId, stage) {
    const place = PLACES[roomId][stage];
    // The toy bin's lid stands above the bin itself.
    const blocked = place.decor.filter((decor) => !FLOOR_DECOR.has(decor.art)).map((decor) => {
      const [x, y, w, h] = decor.box;
      return decor.art === "bin" ? rect([x, y - 50, w, h + 50]) : rect(decor.box);
    });
    if (STRAYS.some((id) => ITEMS[id].room === roomId || ITEMS[id].to === roomId)) {
      const [x, y] = place.carry;
      blocked.push(rect([x - 88, y - 124, 176, 124]));
    }
    if (roomId === "living") Object.values(place.spare).forEach(([x, y]) => blocked.push(rect([x - 75, y - 104, 150, 104])));
    if (roomId === "kitchen") blocked.push(rect(place.crumbs.hit));
    blocked.push(rect([0, 0, 130, 130]));
    return blocked;
  }

  function scatterRoom(seed, roomId, stage) {
    const key = `${seed}:${roomId}:${stage}`;
    if (scattered.has(key)) return scattered.get(key);
    const random = rng(seed ^ nameHash(`${roomId}/${stage}`));
    const result = tryScatter(random, roomId, stage) || Object.fromEntries(ITEM_IDS
      .filter((id) => ITEMS[id].room === roomId).map((id) => [id, layoutSpot(0, id, stage)]));
    scattered.set(key, result);
    return result;
  }

  function tryScatter(random, roomId, stage) {
    const { width, height, floor } = STAGES[stage];
    const place = PLACES[roomId][stage];
    const blocked = blockedIn(roomId, stage);
    const boxes = [];
    const result = {};
    const pick = (low, high) => low + (high - low) * random();
    const fits = (id, spot, onFloor = true) => {
      const box = footBox(spot, ITEMS[id].size.rest);
      if (box.left < CLEAR || box.right > width - CLEAR || box.top < 0 || box.bottom > height - 6) return false;
      if (onFloor && (spot[1] < floor + 50 || blocked.some((other) => overlaps(box, other, CLEAR)))) return false;
      return !boxes.some((other) => overlaps(box, other, APART));
    };
    const put = (id, spot) => {
      result[id] = spot;
      boxes.push(footBox(spot, ITEMS[id].size.rest));
    };
    // Tries spots in an area until one fits; extra adds a test of its own.
    const scatter = (id, area = {}, extra = () => true) => {
      const left = Math.max(area.left ?? 0, 0);
      const right = Math.min(area.right ?? width, width);
      const top = Math.max(area.top ?? floor + 50, floor + 50);
      const bottom = Math.min(area.bottom ?? height, height);
      for (let tries = 0; tries < 400; tries += 1) {
        const spot = [Math.round(pick(left, right)), Math.round(pick(top, bottom))];
        if (fits(id, spot) && extra(spot)) {
          put(id, spot);
          return true;
        }
      }
      return false;
    };
    const ids = ITEM_IDS.filter((id) => ITEMS[id].room === roomId);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    if (roomId === "living") {
      // The block near the toy bin.
      const bin = rect(place.targets["living.bin"].hit);
      if (!scatter("block", { left: bin.left - 260, right: bin.right + 260, top: bin.top - 200, bottom: bin.bottom + 200 },
        ([x, y]) => Math.max(bin.left - x, x - bin.right, bin.top - y, y - bin.bottom, 0) <= BLOCK_NEAR_BIN)) return null;
      // Two toys by the rug, the block counting if it is there already.
      const [rx, ry] = place.spare.rug;
      const near = (spot) => Math.hypot(spot[0] - rx, spot[1] - ry) < BY_THE_RUG;
      const toys = ["ball", "car"].sort(() => random() - 0.5);
      const wanted = near(result.block) ? 1 : 2;
      for (const id of toys.slice(0, wanted)) {
        if (!scatter(id, { left: rx - BY_THE_RUG, right: rx + BY_THE_RUG, top: ry - BY_THE_RUG, bottom: ry + BY_THE_RUG }, near)) return null;
      }
      // The mug, and now and then a book, left on the sofa.
      const sofa = place.decor.find((decor) => decor.art === "sofa").box;
      const onSofa = ["mug"].concat(random() < 0.3 ? [random() < 0.5 ? "book-blue" : "book-red"] : []);
      for (const id of onSofa) {
        if (random() < (id === "mug" ? 0.5 : 1)) {
          const [w] = ITEMS[id].size.rest;
          for (let tries = 0; tries < 60 && !result[id]; tries += 1) {
            const spot = [Math.round(pick(sofa[0] + 34 + w / 2, sofa[0] + sofa[2] - 34 - w / 2)), place.sofa[1]];
            if (fits(id, spot, false)) put(id, spot);
          }
        }
      }
    }
    for (const id of ids) {
      if (!result[id] && !scatter(id)) return null;
    }
    return result;
  }

  // The feet of what is in a target, in its slots or piled and nested.
  // Returns a map from thing to { x, y, look }.
  function arrangement(state, targetId, stage, roomId, extra = null) {
    const ids = occupants(state, targetId);
    if (extra) ids.push(extra);
    const target = TARGETS[targetId];
    const look = (id) => (target.look && ITEMS[id].size[target.look] ? target.look : "rest");
    const result = {};
    const slotOf = (id) => (id === extra ? freeSlot(state, targetId) : state.place[id].slot);
    if (targetId === CARRY || targetId === SPARE) {
      const foot = targetId === CARRY ? PLACES[roomId][stage].carry : PLACES.living[stage].spare[state.spare];
      ids.forEach((id) => {
        const slot = slotOf(id);
        const spread = targetId === CARRY ? [-32, 32][slot] : [-40, 40, 0][slot];
        result[id] = { x: foot[0] + spread, y: foot[1] - (targetId === CARRY ? 40 : 34) + (slot === 2 ? 10 : 0), look: "rest" };
      });
      return result;
    }
    const place = PLACES[target.room][stage].targets[targetId];
    if (!ids.length) return result;
    if (target.arrange === "nest") {
      // The biggest bowl stands on the counter; each smaller one sits inside
      // the one before, only its rim showing in that bowl's mouth, drawn in
      // front of it. base and order give the drawing order.
      const [x, y] = place.slots[0];
      ids.sort((a, b) => ITEMS[b].nest - ITEMS[a].nest);
      const rim = y - ITEMS[ids[0]].size.rest[1] + 8;
      ids.forEach((id, index) => {
        result[id] = index === 0
          ? { x, y, look: "rest", base: y, order: 0 }
          : { x, y: rim + index * NEST_DROP + 8, look: "nested", base: y, order: index };
      });
      return result;
    }
    if (target.arrange === "stack") {
      const [x, y] = place.slots[0];
      ids.sort((a, b) => slotOf(a) - slotOf(b))
        .forEach((id, index) => { result[id] = { x, y: y - index * STACK_STEP[targetId], look: look(id) }; });
      return result;
    }
    ids.forEach((id) => {
      const [x, y] = place.slots[Math.min(slotOf(id), place.slots.length - 1)];
      result[id] = { x, y, look: look(id) };
    });
    return result;
  }

  return {
    VERSION,
    ROOM_IDS,
    ROOM_NAMES,
    CARRY,
    SPARE,
    STAGES,
    ITEMS,
    ITEM_IDS,
    STRAYS,
    SPONGE,
    TARGETS,
    PLACES,
    LAYOUTS,
    CRUMB_REACH,
    STAR_LIMITS_MS,
    MAX_ELAPSED_MS,
    starsFor,
    scatterRoom,
    blockedIn,
    item,
    fresh,
    roomOf,
    occupants,
    capacity,
    freeSlot,
    homesFor,
    movable,
    place,
    wipe,
    roomReady,
    houseReady,
    carried,
    carryUseful,
    hint,
    mapHint,
    replay,
    moveSpare,
    resetRoom,
    load,
    serialize,
    stageFor,
    startOf,
    arrangement,
    targetExists,
  };
})();
if (typeof module !== "undefined") module.exports = HouseGame;
