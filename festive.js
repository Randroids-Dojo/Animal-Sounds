"use strict";

// Christmas for the pets: snow falling, Santa flying by, and the trees,
// presents, lights and hats that each scene paints for itself. Set ON to
// false to put it all away: every scene then paints as it did before.
//
// Cheap to draw on the kiosk tablet, like the rest of the pets:
// - Decorations are painted into each scene's backdrop, once per size.
// - Snow is two sheets of flakes, each drawn once and slid along by the
//   compositor. The tree lights are two small pictures that take turns.
// - Santa is one picture on a compositor animation, with one timer between
//   visits. Everything stops when its tab is left or the app dims.
const Festive = (() => {
  const ON = true;
  // Seconds from opening a pet's tab to Santa's visit, between visits
  // (whichever tab they are on), and until he tries again if a game, a song
  // or someone talking is in the way.
  const FIRST_AFTER = 8;
  const EVERY = 45;
  const TRY_AGAIN = 3;
  const FLIGHT_MS = 8500;
  const SAYS = ["Ho-ho-ho,", "Merry Christmas!"];
  const { TAU, clamp, lerp, seeded, blush } = PetKit;
  const { shape, oval, line, gradient, star } = PetArt;
  const INK = PetKit.INK;
  const RED = "#E2433F";
  const GOLD = "#FFCB4A";
  const SNOW = "#FBFDFF";
  const BULBS = ["#F0545C", "#FFC742", "#44BC97", "#6CAAFD", "#FD8A42"];

  // ---------- Things to paint. Each stands on (x, y), its foot. ----------

  // The colors of snowy ground from the horizon down, or the usual ones.
  const ground = (usual) => (ON ? ["#EAF3FB", "#F8FBFF", "#DDEAF6"].slice(0, Math.max(2, usual.length)) : usual);

  // Soft hollows and a few sparkles, so the snow is not one flat sheet.
  function drifts(c, width, top, bottom, seed = 5) {
    const rand = seeded(seed);
    const size = Math.min(width, bottom - top);
    for (let i = 0; i < 12; i++) {
      const near = rand();
      const y = lerp(top + size * 0.05, bottom, near);
      const rx = size * lerp(0.1, 0.32, near);
      oval(c, rand() * width, y, rx, rx * 0.13, i % 2 ? "rgba(168, 196, 224, 0.26)" : "rgba(255, 255, 255, 0.75)");
    }
    for (let i = 0; i < 16; i++) star(c, rand() * width, lerp(top, bottom, 0.06 + rand() * 0.9), size * (0.006 + rand() * 0.007), "#FFFFFF");
  }

  // Snow lying along an edge: points from left to right.
  function cap(c, points, thick, width = 0) {
    const upper = [];
    const lower = [];
    points.slice(1).forEach(([x1, y1], i) => {
      const [x0, y0] = points[i];
      const steps = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (thick * 0.7)));
      for (let k = i ? 1 : 0; k <= steps; k++) {
        const at = [lerp(x0, x1, k / steps), lerp(y0, y1, k / steps)];
        upper.push([at[0], at[1] - thick * 0.6]);
        lower.push([at[0], at[1] + thick * (0.3 + 0.45 * Math.abs(Math.sin((lower.length + 0.6) * 1.9)))]);
      }
    });
    const around = [points[0], ...upper, points[points.length - 1], ...lower.reverse()];
    const path = new Path2D();
    around.forEach(([x, y], i) => {
      const [nx, ny] = around[(i + 1) % around.length];
      if (!i) path.moveTo((x + nx) / 2, (y + ny) / 2);
      else path.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    });
    path.quadraticCurveTo(...points[0], (around[0][0] + around[1][0]) / 2, (around[0][1] + around[1][1]) / 2);
    path.closePath();
    shape(c, path, SNOW, width, INK);
  }

  // A string of colored lights, sagging between two points.
  function lights(c, x0, y0, x1, y1, sag, gap, size, first = 0) {
    const wire = new Path2D();
    wire.moveTo(x0, y0);
    wire.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1);
    shape(c, wire, null, Math.max(1.2, size * 0.35), "#2F6B4F");
    const count = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      bulb(c, lerp(x0, x1, t), lerp(y0, y1, t) + 4 * sag * t * (1 - t) + size * 0.7, size, BULBS[(i + first) % BULBS.length]);
    }
  }

  function bulb(c, x, y, size, color) {
    blush(c, x, y, size * 2.5, size * 2.5, "255, 226, 120", 0.55);
    oval(c, x, y, size * 0.75, size, color, Math.max(0.8, size * 0.22), INK);
    oval(c, x - size * 0.24, y - size * 0.3, size * 0.2, size * 0.34, "rgba(255, 255, 255, 0.85)");
  }

  function present(c, x, y, w, h, color, ribbon, width) {
    shape(c, `M${x - w / 2} ${y - h}H${x + w / 2}V${y}H${x - w / 2}Z`, color, width, INK);
    line(c, x, y - h + width, x, y - width / 2, ribbon, w * 0.2);
    line(c, x - w / 2 + width, y - h * 0.55, x + w / 2 - width, y - h * 0.55, ribbon, w * 0.16);
    for (const side of [-1, 1]) oval(c, x + side * w * 0.17, y - h - w * 0.09, w * 0.18, w * 0.11, ribbon, width * 0.8, INK, side * 0.5);
    oval(c, x, y - h - w * 0.05, w * 0.08, w * 0.08, ribbon, width * 0.7, INK);
  }

  // Presents across a span, like the ones under the tree.
  const GIFTS = [
    [-0.33, 0.03, 0.2, 0.17, "#6CAAFD", "#FFF6DA"], [0.33, 0.02, 0.18, 0.2, "#9C6ADE", GOLD],
    [-0.13, 0.07, 0.22, 0.14, RED, GOLD], [0.13, 0.085, 0.17, 0.18, "#44BC97", RED],
  ];
  function presents(c, x, y, size, width = 2) {
    for (const [dx, dy, w, h, color, ribbon] of GIFTS) present(c, x + dx * size, y + dy * size, w * size, h * size, color, ribbon, width);
  }

  // Where a tree's lights are, for a tree 100 high.
  const TREE_BULBS = [[-23, -16], [-9, -12], [7, -13], [22, -17], [-17, -35], [-2, -31], [14, -36], [-9, -55], [7, -53], [0, -70]];
  const TIERS = [[-50, -9, 33], [-70, -30, 26], [-88, -51, 18]];

  // A Christmas tree with presents under it. indoors: in a pot, no snow.
  function tree(c, x, y, height, { indoors = false, gifts = true } = {}) {
    const width = clamp(height * 0.014, 1.3, 2.8) * 100 / height;
    c.save();
    c.translate(x, y);
    c.scale(height / 100, height / 100);
    c.lineJoin = c.lineCap = "round";
    oval(c, 0, 1, 33, 5, "rgba(59, 53, 96, 0.18)");
    if (indoors) shape(c, "M-11 -13H11L8 2H-8Z", RED, width, INK);
    else shape(c, "M-5 -14H5V1H-5Z", "#8A5A33", width, INK);
    TIERS.forEach(([top, bottom, w], i) => {
      const scallops = [0.6, 0.2, -0.2, -0.6, -1].map((t, k) => `Q${(t + 0.2) * w} ${bottom + 7} ${t * w} ${bottom + (k === 4 ? 0 : 1.5)}`).join(" ");
      shape(c, `M0 ${top}Q${w * 0.3} ${lerp(top, bottom, 0.65)} ${w} ${bottom}${scallops}Q${-w * 0.3} ${lerp(top, bottom, 0.65)} 0 ${top}Z`,
        gradient(c, top, bottom + 5, "#4FB071", "#2C7F52"), width, INK);
      // Tinsel across each tier, and snow or a frosting on its tips.
      shape(c, `M${-w * 0.62} ${lerp(top, bottom, 0.74)}Q0 ${bottom + 3} ${w * 0.62} ${lerp(top, bottom, 0.74)}`, null, 2.2, GOLD);
      if (!indoors) {
        for (const side of [-1, 1]) {
          shape(c, `M${side * w * 0.96} ${bottom - 1}Q${side * w * 0.5} ${lerp(top, bottom, 0.8)} ${side * w * 0.27} ${lerp(top, bottom, 0.5)}`, null, 3.4, SNOW);
        }
        if (i < 2) for (const t of [-0.4, 0, 0.4]) oval(c, t * w, bottom + 3, 3.4, 1.6, SNOW);
      }
    });
    [[-14, -19], [13, -21], [-4, -22], [9, -42], [-11, -44], [1, -60]].forEach(([bx, by], i) => {
      oval(c, bx, by, 3.4, 3.4, [RED, "#6CAAFD", GOLD, "#F27BB0", GOLD, RED][i], width * 0.7, INK);
      oval(c, bx - 1.1, by - 1.2, 0.9, 0.9, "#FFFFFF");
    });
    TREE_BULBS.forEach(([bx, by], i) => oval(c, bx, by, 1.6, 2, BULBS[i % BULBS.length]));
    blush(c, 0, -90, 19, 19, "255, 226, 120", 0.7);
    star(c, 0, -90, 9, "#FFDF51", width, INK);
    c.restore();
    if (gifts) presents(c, x, y, height * 0.78, clamp(height * 0.012, 1.2, 2.4));
  }

  function wreath(c, x, y, r, width = 1.5) {
    c.save();
    c.translate(x, y);
    c.scale(r / 20, r / 20);
    for (let i = 0; i < 14; i++) oval(c, 15 * Math.cos(i * TAU / 14), 15 * Math.sin(i * TAU / 14), 5.6, 5.6, INK);
    for (let i = 0; i < 14; i++) oval(c, 15 * Math.cos(i * TAU / 14), 15 * Math.sin(i * TAU / 14), 4.6, 4.6, i % 2 ? "#3E9B5F" : "#4FB071");
    for (let i = 0; i < 5; i++) oval(c, 15 * Math.cos(i * TAU / 5 - 1.6), 15 * Math.sin(i * TAU / 5 - 1.6), 2.1, 2.1, i % 2 ? GOLD : RED);
    for (const side of [-1, 1]) {
      shape(c, `M0 15L${side * 6} 27L${side * 1.5} 25Z`, RED, width * 0.8, INK);
      shape(c, `M0 15Q${side * 5} 6 ${side * 12} 10Q${side * 14} 17 ${side * 11} 20Q${side * 5} 21 0 15Z`, RED, width, INK);
    }
    oval(c, 0, 15, 2.8, 2.8, RED, width, INK);
    c.restore();
  }

  function bow(c, x, y, size, width) {
    c.save();
    c.translate(x, y);
    c.scale(size / 20, size / 20);
    for (const side of [-1, 1]) {
      shape(c, `M0 0L${side * 9} 15L${side * 3} 13Z`, RED, width, INK);
      shape(c, `M0 0Q${side * 5} -10 ${side * 14} -7Q${side * 17} 1 ${side * 13} 6Q${side * 5} 7 0 0Z`, RED, width, INK);
    }
    oval(c, 0, 0, 3.4, 3.4, "#FF6B5E", width, INK);
    c.restore();
  }

  // Hanging from (x, y), its top middle.
  function stocking(c, x, y, size, color, width) {
    c.save();
    c.translate(x, y);
    c.scale(size / 40, size / 40);
    c.lineJoin = "round";
    shape(c, "M-8 4H9V22Q10 27 18 29Q25 32 21 38Q14 42 0 39Q-9 37 -8 26Z", color, width, INK);
    shape(c, "M9 28Q15 28 19 30Q24 33 20 38Q15 40 11 39Q14 33 9 28Z", SNOW);
    shape(c, "M-11 0H12V8H-11Z", SNOW, width, INK);
    c.restore();
  }

  function candyCane(c, x, y, height, lean = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(lean);
    c.scale(height / 40, height / 40);
    c.lineCap = "round";
    const cane = "M0 0V-29Q0 -38 8 -38Q16 -38 16 -29V-26";
    shape(c, cane, null, 9, INK);
    shape(c, cane, null, 5.6, "#FFFFFF");
    c.lineCap = "butt";
    c.setLineDash([4, 5]);
    shape(c, cane, null, 5.6, RED);
    c.restore();
  }

  function snowman(c, x, y, height) {
    const width = clamp(height * 0.018, 1.3, 2.8) * 100 / height;
    c.save();
    c.translate(x, y);
    c.scale(height / 100, height / 100);
    c.lineJoin = c.lineCap = "round";
    oval(c, 0, 0, 34, 6, "rgba(90, 122, 160, 0.28)");
    for (const side of [-1, 1]) shape(c, `M${side * 18} -46L${side * 38} -60M${side * 31} -55L${side * 34} -65`, null, width * 1.3, "#8A5A33");
    oval(c, 0, -20, 28, 22, gradient(c, -42, 0, "#FFFFFF", "#D5E4F2"), width, INK);
    oval(c, 0, -46, 20, 17, gradient(c, -62, -30, "#FFFFFF", "#DDEAF6"), width, INK);
    oval(c, 0, -70, 17, 16, gradient(c, -86, -54, "#FFFFFF", "#E3EEF8"), width, INK);
    shape(c, "M-15 -60Q0 -51 15 -60L17 -54Q0 -45 -17 -54Z", RED, width, INK);
    shape(c, "M8 -53L18 -36 10 -34 3 -51Z", RED, width, INK);
    shape(c, "M0 -70L20 -66 0 -64Z", "#FD8A42", width * 0.8, INK);
    for (const [bx, by] of [[-6, -75], [6, -75]]) oval(c, bx, by, 2.1, 2.7, INK);
    for (const by of [-44, -28, -18]) oval(c, 0, by, 2.2, 2.2, INK);
    shape(c, "M-8 -62Q0 -57 6 -61", null, width, INK);
    shape(c, "M-12 -84V-102H12V-84Z", "#4B4568", width, INK);
    line(c, -11, -88, 11, -88, RED, 5);
    line(c, -20, -84, 20, -84, INK, 5);
    c.restore();
  }

  // Santa's hat, its brim's middle at (x, y); size is the brim's width and
  // lean the side its tip falls to. width is the outline's.
  function hat(c, x, y, size, angle = 0, lean = -1, width = 2) {
    if (!ON || size <= 0) return;
    const k = size / 40;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(k * lean, k);
    c.lineJoin = c.lineCap = "round";
    shape(c, "M-17 -2Q-15 -31 3 -35Q24 -37 32 -14Q22 -23 12 -19Q16 -11 17 -2Z", RED, width / k, INK);
    shape(c, "M-10 -9Q-8 -24 2 -28", null, 3, "#FF8078");
    oval(c, 32, -11, 6.5, 6.5, SNOW, width / k, INK);
    line(c, -16, 0, 16, 0, INK, 10 + width / k * 1.6);
    line(c, -16, 0, 16, 0, SNOW, 10);
    c.restore();
  }

  // ---------- Snow and Santa, over a stage ----------

  const tiles = new Map();
  // A square of flakes that repeats in both directions without a seam.
  function flakes(kind) {
    if (tiles.has(kind)) return tiles.get(kind);
    const near = kind === "near";
    const side = near ? 260 : 190;
    const rand = seeded(near ? 77 : 41);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side * 2;
    const c = canvas.getContext("2d");
    c.scale(2, 2);
    c.lineCap = "round";
    // Spread over a grid, so no two flakes touch.
    const across = near ? 3 : 4;
    for (let i = 0; i < across * across; i++) {
      const x = (i % across + 0.2 + rand() * 0.6) * side / across;
      const y = (Math.floor(i / across) + 0.2 + rand() * 0.6) * side / across;
      const r = near ? 3 + rand() * 2.4 : 1.4 + rand() * 1.3;
      const crystal = near && i % 4 === 1;
      for (const dx of [-side, 0, side]) for (const dy of [-side, 0, side]) {
        if (crystal) {
          for (const [color, width] of [["rgba(96, 130, 176, 0.5)", 3.2], ["#FFFFFF", 1.9]]) {
            for (let k = 0; k < 3; k++) {
              const a = k * Math.PI / 3 + 0.3;
              const u = Math.cos(a) * r * 1.6;
              const v = Math.sin(a) * r * 1.6;
              line(c, x + dx - u, y + dy - v, x + dx + u, y + dy + v, color, width);
            }
          }
        } else oval(c, x + dx, y + dy, r, r, "#FFFFFF", near ? 1 : 0.7, "rgba(96, 130, 176, 0.45)");
      }
    }
    const tile = { side, image: `url(${canvas.toDataURL()})` };
    tiles.set(kind, tile);
    return tile;
  }

  // The next visit, by the page's clock: shared, so going from tab to tab
  // does not bring him back each time.
  let lastFlight = -Infinity;
  // He comes back the way he went.
  let rightward = false;
  const element = (name, className, parent) => {
    const one = document.createElement(name);
    one.className = className;
    parent?.append(one);
    return one;
  };

  // root: the stage. after: its backdrop; the snow outside a window and the
  // tree lights go straight after it, behind the animals. busy(): not now,
  // Santa. jingle(): plays his bells and returns their source.
  function dress(root, { after, busy = () => false, reducedMotion = () => false, jingle = () => null }) {
    if (!ON) return { set() {}, start() {}, stop() {}, visit() {}, leave() {}, debug: () => null };
    const behind = element("div", "festive festive-behind", null);
    behind.setAttribute("aria-hidden", "true");
    after.after(behind);
    const front = element("div", "festive festive-front", root);
    front.setAttribute("aria-hidden", "true");
    const snow = element("div", "festive-snow", front);
    const sheets = ["far", "near"].map((kind) => ({ kind, sheet: element("i", `snow-${kind}`, snow) }));
    const santa = element("div", "santa", front);
    santa.hidden = true;
    const ride = element("div", "santa-ride", santa);
    const picture = element("img", "", ride);
    picture.src = "images/pets/santa.svg";
    picture.alt = "";
    const says = element("p", "santa-says", santa);
    SAYS.forEach((words) => { element("span", "", says).textContent = words; });
    let area = null;
    let timer = null;
    let flight = null;
    let bells = null;
    let active = false;
    let flights = 0;

    // What a scene asks for: snow over all of it, or in a part of it, behind
    // the animals ({ x, y, w, h }: a window, say, with its bars drawn over
    // the snow by over(c)); and where its trees are.
    function set({ snow: where = {}, trees = [] } = {}) {
      area = where && { x: 0, y: 0, w: root.clientWidth, h: root.clientHeight, scale: 1, ...where };
      snow.hidden = !area;
      if (area) {
        const home = where.w ? behind : front;
        if (snow.parentElement !== home) home.prepend(snow);
        snow.style.setProperty("--slow", where.slow || 1);
        Object.assign(snow.style, { left: `${area.x}px`, top: `${area.y}px`, width: `${area.w}px`, height: `${area.h}px` });
        sheets.forEach(({ kind, sheet }) => {
          const tile = flakes(kind);
          if (!sheet.style.backgroundImage) sheet.style.backgroundImage = tile.image;
          sheet.style.setProperty("--tile", `${Math.round(tile.side * area.scale)}px`);
        });
      }
      behind.querySelectorAll(".tree-lights, .festive-over").forEach((one) => one.remove());
      if (where?.over) behind.append(still(area, "festive-over", where.over));
      trees.forEach((one) => behind.append(twinkle(one)));
      if (busy()) leave();
    }

    // A part of the stage painted on a canvas of its own, once.
    function still({ x, y, w, h }, className, paint) {
      const canvas = element("canvas", className, null);
      const density = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
      Object.assign(canvas.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
      const c = canvas.getContext("2d");
      c.scale(density, density);
      c.translate(-x, -y);
      paint(c);
      return canvas;
    }

    // The tree's lights shining, by turns, over the painted ones.
    function twinkle({ x, y, h }) {
      const box = element("div", "tree-lights", null);
      for (const turn of [0, 1]) {
        box.append(still({ x: x - h * 0.4, y: y - h * 0.96, w: h * 0.8, h: h * 0.96 }, "", (c) => {
          c.translate(x, y);
          c.scale(h / 100, h / 100);
          TREE_BULBS.forEach(([bx, by], i) => {
            if (i % 2 !== turn) return;
            blush(c, bx, by, 8, 8, "255, 240, 170", 0.95);
            oval(c, bx, by, 2, 2.5, "#FFFBE0");
          });
        }));
      }
      return box;
    }

    function wait(seconds) {
      clearTimeout(timer);
      timer = setTimeout(() => (busy() ? wait(TRY_AGAIN) : visit()), seconds * 1000);
    }

    // Across the sky, slowly while his words can be read.
    function visit() {
      clearTimeout(timer);
      if (!active) return;
      leave();
      clearTimeout(timer);
      const { clientWidth: W, clientHeight: H } = root;
      const right = rightward = !rightward;
      flights += 1;
      lastFlight = performance.now();
      const width = Math.round(clamp(Math.min(W * 0.84, H * 1.15), 130, 460));
      const height = width * 190 / 536;
      santa.style.setProperty("--santa", `${width}px`);
      santa.classList.toggle("leftward", !right);
      santa.hidden = false;
      const top = clamp(H * 0.05, 4, 40);
      const at = (x, y) => `translate3d(${(right ? x : W - width - x).toFixed(1)}px, ${(top + y).toFixed(1)}px, 0)`;
      const middle = (W - width) / 2;
      const slow = Math.min(W * 0.1, 60);
      const frames = reducedMotion() ? [
        { opacity: 0, transform: at(middle, 0) },
        { opacity: 1, transform: at(middle, 0), offset: 0.1 },
        { opacity: 1, transform: at(middle, 0), offset: 0.9 },
        { opacity: 0, transform: at(middle, 0) },
      ] : [
        { transform: at(-width - 30, height * 0.35), easing: "cubic-bezier(0.2, 0.7, 0.5, 1)" },
        { transform: at(middle - slow, 0), offset: 0.26, easing: "linear" },
        { transform: at(middle + slow, 0), offset: 0.78, easing: "cubic-bezier(0.5, 0, 0.8, 0.3)" },
        { transform: at(W + 30, -height * 0.3) },
      ];
      flight = santa.animate(frames, { duration: FLIGHT_MS });
      flight.onfinish = leave;
      bells = jingle();
    }

    // He is gone, and his bells with him: at the end of his flight, or early
    // because a game or a song has started or the tab was left.
    function leave() {
      if (!flight) return;
      flight.onfinish = null;
      flight.cancel();
      flight = null;
      santa.hidden = true;
      if (active) wait(EVERY);
      try { bells?.stop?.(); } catch (_) { /* It has rung out. */ }
      bells = null;
    }

    return {
      set,
      visit,
      leave,
      start() {
        active = true;
        [behind, front].forEach((one) => one.classList.add("lively"));
        const since = (performance.now() - lastFlight) / 1000;
        wait(Math.max(FIRST_AFTER, EVERY - since));
      },
      stop() {
        active = false;
        [behind, front].forEach((one) => one.classList.remove("lively"));
        leave();
        clearTimeout(timer);
      },
      debug: () => ({ snow: area, trees: behind.querySelectorAll(".tree-lights").length, flying: Boolean(flight), flights, ringing: Boolean(bells) }),
    };
  }

  return {
    ON, BULBS, ground, drifts, cap, lights, present, presents, tree, wreath, bow, stocking, candyCane, snowman, hat, dress,
  };
})();
