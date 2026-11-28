"use strict";

// The House tab's pictures, all drawn here with Canvas 2D: the four rooms
// as pastel two-wall cutaways, their furniture, the 24 things to put away,
// the sponge, the baskets and the map's room pictures. Nothing is loaded.
//
// Every piece is drawn in stage units around its foot (the middle of its
// bottom edge, y growing downwards), so the same drawing serves the room
// painted once per visit and the small canvases that things are drawn into
// once and then only moved.
const HouseArt = (() => {
  const LINE = 3;
  const INK = "#4A3B5C";
  const TAU = Math.PI * 2;

  const ROOM_STYLE = {
    living: { wall: "#BFD6EF", pattern: "#D3E3F5", side: "#A8C2E2", floor: "wood", boards: ["#EBCB9F", "#E3BF8F"], base: "#FFF9EE" },
    kitchen: { wall: "#F8CBB9", pattern: "#FBDACB", side: "#EDB4A0", floor: "tile", boards: ["#FBEBDC", "#F1D8C1"], base: "#FFF9EE" },
    laundry: { wall: "#DACDF2", pattern: "#E6DCF7", side: "#C6B6E6", floor: "tile", boards: ["#EEE8FA", "#DFD5F2"], base: "#FFFFFF" },
    playroom: { wall: "#CCE6C1", pattern: "#DCEFD3", side: "#B4D6A7", floor: "wood", boards: ["#F2DEBB", "#E9D0A6"], base: "#FFFDF4" },
  };

  // ---------- Colour helpers ----------

  function rgb(hex) {
    const value = parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }

  function mix(a, b, t) {
    const [r1, g1, b1] = rgb(a);
    const [r2, g2, b2] = rgb(b);
    const channel = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
    return `#${channel(r1, r2)}${channel(g1, g2)}${channel(b1, b2)}`;
  }

  const light = (hex, t = 0.3) => mix(hex, "#FFFFFF", t);
  const dark = (hex, t = 0.2) => mix(hex, "#3A2E4A", t);
  // Outlines are a deep shade of the fill, never black.
  const edge = (hex) => mix(hex, INK, 0.62);

  // ---------- Path helpers ----------

  function rr(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function ell(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  }

  function poly(ctx, points) {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }

  // Fills the current path and outlines it in its own deep shade.
  function paint(ctx, fill, stroke = edge(fill), width = LINE) {
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }

  function line(ctx, points, color, width = LINE) {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // A soft oval shadow on the floor under something.
  function floorShadow(ctx, cx, cy, rx, ry, alpha = 0.16) {
    ell(ctx, cx, cy, rx, ry);
    ctx.fillStyle = `rgba(74, 59, 92, ${alpha})`;
    ctx.fill();
  }

  function star(ctx, cx, cy, outer, inner, points = 5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const radius = i % 2 ? inner : outer;
      const angle = -Math.PI / 2 + (i * Math.PI) / points;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }

  function heart(ctx, cx, cy, size) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + size * 0.35);
    ctx.bezierCurveTo(cx - size * 1.1, cy - size * 0.3, cx - size * 0.45, cy - size * 1.05, cx, cy - size * 0.45);
    ctx.bezierCurveTo(cx + size * 0.45, cy - size * 1.05, cx + size * 1.1, cy - size * 0.3, cx, cy + size * 0.35);
    ctx.closePath();
  }

  // A seeded random, so speckles and crumbs look the same every time.
  function seeded(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Things to put away ----------
  // Each draws around its foot at (0, 0), w wide and h tall.

  function book(ctx, w, h, look, cover) {
    if (look === "upright") {
      // The spine, standing on the shelf.
      rr(ctx, -w / 2, -h, w, h, 5);
      paint(ctx, cover);
      rr(ctx, -w / 2 + 4, -h + 5, w - 8, 10, 3);
      paint(ctx, light(cover, 0.55), null);
      rr(ctx, -w / 2 + 4, -24, w - 8, 10, 3);
      paint(ctx, light(cover, 0.55), null);
      ell(ctx, 0, -h * 0.52, w * 0.22, w * 0.22);
      paint(ctx, "#FFF3C4", edge(cover), 2);
      return;
    }
    // Lying flat: the cover from above with the pages along its edge.
    rr(ctx, -w / 2, -h, w, h, 5);
    paint(ctx, "#FFFDF6", edge(cover));
    rr(ctx, -w / 2, -h, w, h * 0.55, 5);
    paint(ctx, cover);
    line(ctx, [[-w / 2 + 8, -h * 0.25], [w / 2 - 6, -h * 0.25]], "#E5DCCB", 2);
    rr(ctx, -w / 2 - 1, -h, 12, h, 4);
    paint(ctx, dark(cover, 0.12));
  }

  function chunkyBlock(ctx, w, h, faceColor, mark) {
    const depth = w * 0.2;
    const size = w - depth;
    poly(ctx, [[-w / 2, -size], [-w / 2 + depth, -h], [w / 2, -h], [w / 2 - depth, -size]]);
    paint(ctx, light(faceColor, 0.35));
    poly(ctx, [[w / 2 - depth, -size], [w / 2, -h], [w / 2, -depth], [w / 2 - depth, 0]]);
    paint(ctx, dark(faceColor, 0.18));
    rr(ctx, -w / 2, -size, size, size, 6);
    paint(ctx, faceColor);
    const cx = -w / 2 + size / 2;
    const cy = -size / 2;
    if (mark === "star") {
      star(ctx, cx, cy, size * 0.3, size * 0.14);
      paint(ctx, "#FFE27A", edge(faceColor), 2.5);
    } else if (mark === "circle") {
      ell(ctx, cx, cy, size * 0.24, size * 0.24);
      paint(ctx, "#FFF3C4", edge(faceColor), 2.5);
    } else if (mark === "square") {
      rr(ctx, cx - size * 0.22, cy - size * 0.22, size * 0.44, size * 0.44, 4);
      paint(ctx, "#FFF3C4", edge(faceColor), 2.5);
    }
  }

  function beachBall(ctx, w, h) {
    const r = Math.min(w, h) / 2 - 1;
    const cy = -r - 1;
    ell(ctx, 0, cy, r, r);
    paint(ctx, "#FFFFFF", edge("#E87A7A"));
    ctx.save();
    ell(ctx, 0, cy, r, r);
    ctx.clip();
    const colors = ["#F2706B", "#FFD25E", "#5EB2EA"];
    for (let i = 0; i < 3; i += 1) {
      const angle = -0.6 + i * (TAU / 3);
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.ellipse(0, cy, r * 0.62, r * 1.2, angle, -0.55, 0.55);
      ctx.closePath();
      ctx.fillStyle = colors[i];
      ctx.fill();
    }
    ell(ctx, -r * 0.35, cy - r * 0.4, r * 0.25, r * 0.16);
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.fill();
    ctx.restore();
    ell(ctx, 0, cy, r, r);
    paint(ctx, "transparent", edge("#E87A7A"));
    ell(ctx, 0, cy, r * 0.16, r * 0.16);
    paint(ctx, "#FFFFFF", edge("#E87A7A"), 2);
  }

  function toyCar(ctx, w, h) {
    const body = "#5EA8E8";
    rr(ctx, -w * 0.28, -h, w * 0.5, h * 0.5, 12);
    paint(ctx, light(body, 0.15));
    rr(ctx, -w * 0.2, -h + 7, w * 0.16, h * 0.3, 4);
    paint(ctx, "#E4F5FF", edge(body), 2);
    rr(ctx, 0, -h + 7, w * 0.16, h * 0.3, 4);
    paint(ctx, "#E4F5FF", edge(body), 2);
    rr(ctx, -w / 2, -h * 0.6, w, h * 0.42, 14);
    paint(ctx, body);
    ell(ctx, w / 2 - 9, -h * 0.45, 5, 4);
    paint(ctx, "#FFE27A", edge(body), 2);
    [-w * 0.27, w * 0.27].forEach((x) => {
      ell(ctx, x, -h * 0.17, h * 0.17, h * 0.17);
      paint(ctx, "#4E4A63");
      ell(ctx, x, -h * 0.17, h * 0.07, h * 0.07);
      paint(ctx, "#D9D6E8", null);
    });
  }

  function mug(ctx, w, h, look) {
    const color = "#FFD34E";
    const bodyW = w * 0.72;
    const left = -w / 2;
    ctx.beginPath();
    ctx.ellipse(left + bodyW + 1, -h * 0.5, w * 0.17, h * 0.22, 0, -Math.PI / 2, Math.PI / 2);
    ctx.strokeStyle = edge(color);
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.stroke();
    rr(ctx, left, -h, bodyW, h, 10);
    paint(ctx, color);
    ell(ctx, left + bodyW / 2, -h + 4, bodyW / 2 - 3, 6);
    paint(ctx, look === "clean" ? "#FFF6D6" : "#9C6A45", edge(color), 2);
    star(ctx, left + bodyW / 2, -h * 0.45, h * 0.2, h * 0.09);
    paint(ctx, "#FFFFFF", edge(color), 2);
    if (look === "clean") {
      rr(ctx, left + 7, -h + 14, 6, h * 0.5, 3);
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.fill();
    } else {
      // A drip down the side.
      ctx.beginPath();
      ctx.moveTo(left + 10, -h + 6);
      ctx.quadraticCurveTo(left + 14, -h + 22, left + 12, -h + 30);
      ctx.quadraticCurveTo(left + 8, -h + 24, left + 10, -h + 6);
      ctx.fillStyle = "#9C6A45";
      ctx.fill();
    }
  }

  function sock(ctx, w, h, stripe) {
    const color = "#FFFFFF";
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 6, -h + 2);
      ctx.lineTo(w * 0.1, -h + 2);
      ctx.lineTo(w * 0.1, -h * 0.45);
      ctx.quadraticCurveTo(w * 0.12, -h * 0.28, w * 0.3, -h * 0.28);
      ctx.lineTo(w / 2 - 12, -h * 0.28);
      ctx.quadraticCurveTo(w / 2, -h * 0.26, w / 2, -h * 0.13);
      ctx.quadraticCurveTo(w / 2, 0, w / 2 - 14, -1);
      ctx.lineTo(-w * 0.18, -1);
      ctx.quadraticCurveTo(-w / 2 + 4, -2, -w / 2 + 6, -h * 0.4);
      ctx.closePath();
    };
    shape();
    paint(ctx, color, edge(stripe));
    ctx.save();
    shape();
    ctx.clip();
    ctx.fillStyle = stripe;
    for (let x = -w / 2; x < w / 2; x += 18) ctx.fillRect(x, -h, 9, h);
    ctx.fillStyle = dark(stripe, 0.1);
    ctx.fillRect(-w / 2, -h, w, 9);
    ctx.fillRect(w / 2 - 20, -h, 20, h);
    ctx.restore();
    shape();
    paint(ctx, "transparent", edge(stripe));
  }

  function bowl(ctx, w, h, color, look) {
    if (look === "nested") {
      // Sitting inside a bigger bowl: only its rim and inside show.
      ell(ctx, 0, -8, w / 2, 6.5);
      paint(ctx, light(color, 0.5));
      ell(ctx, 0, -7.5, w / 2 - 6, 3.6);
      paint(ctx, dark(color, 0.08), null);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h + 8);
    ctx.quadraticCurveTo(-w / 2 + 4, 0, -w * 0.22, 0);
    ctx.lineTo(w * 0.22, 0);
    ctx.quadraticCurveTo(w / 2 - 4, 0, w / 2, -h + 8);
    ctx.closePath();
    paint(ctx, color);
    ell(ctx, 0, -h + 8, w / 2, 8);
    paint(ctx, light(color, 0.5));
    ell(ctx, 0, -h + 9, w / 2 - 7, 4.5);
    paint(ctx, dark(color, 0.08), null);
    line(ctx, [[-w * 0.3, -h * 0.42], [w * 0.3, -h * 0.42]], light(color, 0.45), 4);
  }

  function jar(ctx, w, h, lid, fill, kind) {
    rr(ctx, -w / 2, -h + 14, w, h - 14, 14);
    paint(ctx, "#EAF6FA", "#7E9AAE");
    ctx.save();
    rr(ctx, -w / 2 + 4, -h + 30, w - 8, h - 34, 10);
    ctx.clip();
    ctx.fillStyle = light(fill, 0.25);
    ctx.fillRect(-w / 2, -h + 30, w, h);
    const random = seeded(kind.length * 31);
    ctx.fillStyle = fill;
    for (let i = 0; i < 14; i += 1) {
      const x = -w / 2 + 8 + random() * (w - 16);
      const y = -h + 34 + random() * (h - 40);
      if (kind === "pasta") {
        rr(ctx, x - 7, y - 3, 14, 6, 3);
        ctx.fill();
      } else {
        ell(ctx, x, y, kind === "cookie" ? 8 : 5.5, kind === "cookie" ? 8 : 5.5);
        ctx.fill();
      }
    }
    ctx.restore();
    rr(ctx, -w / 2 + 6, -h + 22, 5, h * 0.5, 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.fill();
    rr(ctx, -w / 2 + 3, -h, w - 6, 18, 6);
    paint(ctx, lid);
  }

  function sponge(ctx, w, h) {
    rr(ctx, -w / 2, -h * 0.62, w, h * 0.62, 9);
    paint(ctx, "#FFD95A");
    rr(ctx, -w / 2, -h, w, h * 0.42, 8);
    paint(ctx, "#5DBE7E");
    const random = seeded(7);
    ctx.fillStyle = "#E9B93A";
    for (let i = 0; i < 9; i += 1) {
      ell(ctx, -w / 2 + 10 + random() * (w - 20), -h * 0.45 + random() * h * 0.32, 2.5, 2);
      ctx.fill();
    }
  }

  function towel(ctx, w, h, look, color) {
    if (look === "folded") {
      rr(ctx, -w / 2, -h, w, h, 8);
      paint(ctx, color);
      rr(ctx, -w / 2, -h * 0.55, w, h * 0.22, 3);
      paint(ctx, light(color, 0.55), null);
      line(ctx, [[-w / 2 + 10, -h + 6], [w / 2 - 10, -h + 6]], light(color, 0.3), 2);
      return;
    }
    // In a heap on the floor.
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, -4);
    ctx.bezierCurveTo(-w / 2 - 6, -h * 0.6, -w * 0.2, -h - 4, 0, -h * 0.72);
    ctx.bezierCurveTo(w * 0.18, -h - 6, w / 2 + 6, -h * 0.55, w / 2 - 4, -4);
    ctx.quadraticCurveTo(0, 6, -w / 2 + 4, -4);
    ctx.closePath();
    paint(ctx, color);
    line(ctx, [[-w * 0.25, -h * 0.55], [-w * 0.05, -h * 0.25], [w * 0.05, -h * 0.08]], dark(color, 0.12), 2.5);
    line(ctx, [[w * 0.12, -h * 0.66], [w * 0.28, -h * 0.3]], dark(color, 0.12), 2.5);
    line(ctx, [[-w / 2 + 8, -h * 0.2], [w / 2 - 10, -h * 0.18]], light(color, 0.5), 5);
  }

  function shirt(ctx, w, h, color) {
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.16, -h);
      ctx.quadraticCurveTo(0, -h + 14, w * 0.16, -h);
      ctx.lineTo(w * 0.5, -h + 18);
      ctx.lineTo(w * 0.4, -h + 44);
      ctx.lineTo(w * 0.27, -h + 38);
      ctx.lineTo(w * 0.29, 0);
      ctx.lineTo(-w * 0.29, 0);
      ctx.lineTo(-w * 0.27, -h + 38);
      ctx.lineTo(-w * 0.4, -h + 44);
      ctx.lineTo(-w * 0.5, -h + 18);
      ctx.closePath();
    };
    shape();
    paint(ctx, color);
    ell(ctx, 0, -h * 0.45, w * 0.1, w * 0.1);
    paint(ctx, light(color, 0.6), null);
    line(ctx, [[-w * 0.16, -h], [0, -h + 14], [w * 0.16, -h]], edge(color), 3);
  }

  function train(ctx, w, h) {
    const red = "#EF6A5E";
    const blue = "#4E8EDB";
    rr(ctx, -w / 2 + 6, -h, w * 0.36, h * 0.72, 7);
    paint(ctx, blue);
    rr(ctx, -w / 2 + 14, -h + 8, w * 0.2, h * 0.26, 4);
    paint(ctx, "#E4F5FF", edge(blue), 2);
    rr(ctx, -w / 2 + 2, -h - 4, w * 0.44, 10, 4);
    paint(ctx, dark(blue, 0.1));
    rr(ctx, -w * 0.12, -h * 0.66, w * 0.5, h * 0.38, 10);
    paint(ctx, red);
    rr(ctx, w * 0.12, -h * 0.94, w * 0.12, h * 0.3, 4);
    paint(ctx, "#4E4A63");
    rr(ctx, -w / 2, -h * 0.38, w * 0.97, h * 0.18, 6);
    paint(ctx, "#FFD34E");
    [-w * 0.33, -w * 0.08, w * 0.24].forEach((x, index) => {
      const r = index === 0 ? h * 0.2 : h * 0.16;
      ell(ctx, x, -r, r, r);
      paint(ctx, "#4E4A63");
      ell(ctx, x, -r, r * 0.4, r * 0.4);
      paint(ctx, "#F2706B", null);
    });
  }

  function rubberBall(ctx, w, h) {
    const r = Math.min(w, h) / 2 - 1;
    ell(ctx, 0, -r - 1, r, r);
    paint(ctx, "#EF5F6B");
    ctx.save();
    ell(ctx, 0, -r - 1, r, r);
    ctx.clip();
    ctx.beginPath();
    ctx.ellipse(0, -r - 1, r * 1.1, r * 0.3, -0.35, 0, TAU);
    ctx.fillStyle = "#FFD25E";
    ctx.fill();
    ctx.restore();
    ell(ctx, 0, -r - 1, r, r);
    paint(ctx, "transparent", edge("#EF5F6B"));
    ell(ctx, -r * 0.35, -r * 1.45, r * 0.2, r * 0.13);
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.fill();
  }

  function bunny(ctx, w, h) {
    const fur = "#F8E6EC";
    const inner = "#F4A9C0";
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * w * 0.14, -h * 0.62);
      ctx.rotate(side * 0.18);
      ell(ctx, 0, -h * 0.17, w * 0.12, h * 0.2);
      paint(ctx, fur);
      ell(ctx, 0, -h * 0.17, w * 0.05, h * 0.13);
      paint(ctx, inner, null);
      ctx.restore();
    });
    ell(ctx, 0, -h * 0.24, w * 0.42, h * 0.24);
    paint(ctx, fur);
    ell(ctx, 0, -h * 0.55, w * 0.3, h * 0.17);
    paint(ctx, fur);
    [-1, 1].forEach((side) => {
      ell(ctx, side * w * 0.11, -h * 0.57, 3.6, 4.2);
      paint(ctx, INK, null);
      ell(ctx, side * w * 0.19, -h * 0.5, 6, 3.5);
      ctx.fillStyle = "rgba(244, 140, 170, 0.55)";
      ctx.fill();
      ell(ctx, side * w * 0.28, -h * 0.06, w * 0.13, h * 0.06);
      paint(ctx, light(fur, 0.4));
    });
    ell(ctx, 0, -h * 0.51, 3.5, 2.6);
    paint(ctx, inner, null);
    rr(ctx, -w * 0.2, -h * 0.38, w * 0.4, 8, 4);
    paint(ctx, "#8FD0C3");
  }

  function pictureBook(ctx, w, h, look) {
    const cover = "#7C6FE0";
    if (look === "upright") {
      rr(ctx, -w / 2, -h, w, h, 5);
      paint(ctx, cover);
      ell(ctx, 0, -h * 0.62, w * 0.26, w * 0.26);
      paint(ctx, "#FFD34E", edge(cover), 2);
      rr(ctx, -w / 2 + 5, -h * 0.25, w - 10, 8, 3);
      paint(ctx, "#8FD0C3", null);
      return;
    }
    rr(ctx, -w / 2, -h, w, h, 5);
    paint(ctx, "#FFFDF6", edge(cover));
    rr(ctx, -w / 2, -h, w, h * 0.6, 5);
    paint(ctx, cover);
    ell(ctx, -w * 0.1, -h * 0.72, 7, 5);
    paint(ctx, "#FFD34E", null);
    rr(ctx, -w / 2 - 1, -h, 12, h, 4);
    paint(ctx, dark(cover, 0.12));
  }

  const ITEM_ART = {
    "book-blue": (ctx, w, h, look) => book(ctx, w, h, look, "#5B9BE0"),
    "book-red": (ctx, w, h, look) => book(ctx, w, h, look, "#EE6F68"),
    block: (ctx, w, h) => chunkyBlock(ctx, w, h, "#EF7B5A", "star"),
    ball: (ctx, w, h) => beachBall(ctx, w, h),
    car: (ctx, w, h) => toyCar(ctx, w, h),
    mug: (ctx, w, h, look) => mug(ctx, w, h, look),
    "sock-striped": (ctx, w, h) => sock(ctx, w, h, "#EE6F68"),
    "sock-match": (ctx, w, h) => sock(ctx, w, h, "#EE6F68"),
    "bowl-big": (ctx, w, h, look) => bowl(ctx, w, h, "#7FC0E8", look),
    "bowl-mid": (ctx, w, h, look) => bowl(ctx, w, h, "#F59B88", look),
    "bowl-small": (ctx, w, h, look) => bowl(ctx, w, h, "#FFD067", look),
    "jar-berry": (ctx, w, h) => jar(ctx, w, h, "#EE6F68", "#D64A6A", "berry"),
    "jar-cookie": (ctx, w, h) => jar(ctx, w, h, "#5B9BE0", "#B9844F", "cookie"),
    "jar-pasta": (ctx, w, h) => jar(ctx, w, h, "#5DBE7E", "#F2C14E", "pasta"),
    sponge: (ctx, w, h) => sponge(ctx, w, h),
    "towel-pink": (ctx, w, h, look) => towel(ctx, w, h, look, "#F59BB8"),
    "towel-blue": (ctx, w, h, look) => towel(ctx, w, h, look, "#7FC0E8"),
    "shirt-green": (ctx, w, h) => shirt(ctx, w, h, "#6FC48E"),
    "shirt-yellow": (ctx, w, h) => shirt(ctx, w, h, "#FFCD4E"),
    "block-a": (ctx, w, h) => chunkyBlock(ctx, w, h, "#5B9BE0", "square"),
    "block-b": (ctx, w, h) => chunkyBlock(ctx, w, h, "#6FC48E", "square"),
    train: (ctx, w, h) => train(ctx, w, h),
    "ball-red": (ctx, w, h) => rubberBall(ctx, w, h),
    bunny: (ctx, w, h) => bunny(ctx, w, h),
    "picture-book": (ctx, w, h, look) => pictureBook(ctx, w, h, look),
  };

  // ---------- Baskets, fronts and other moving parts ----------

  function wicker(ctx, x, y, w, h, color) {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = dark(color, 0.14);
    ctx.lineWidth = 2;
    for (let row = y + 8; row < y + h; row += 12) {
      for (let col = x + ((row / 12) % 2) * 8; col < x + w; col += 16) {
        ctx.beginPath();
        ctx.moveTo(col, row);
        ctx.quadraticCurveTo(col + 8, row - 5, col + 16, row);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // The carry basket, with a handle. "back" is drawn behind what is in it.
  function carryBasket(ctx, w, h, layer) {
    const color = "#E2B272";
    const rimY = -h * 0.62;
    if (layer === "back") {
      floorShadow(ctx, 0, -2, w * 0.5, 10);
      ctx.beginPath();
      ctx.ellipse(0, rimY, w * 0.36, h * 0.62, 0, Math.PI, TAU);
      ctx.strokeStyle = edge(color);
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.stroke();
      ell(ctx, 0, rimY, w / 2, h * 0.14);
      paint(ctx, dark(color, 0.32));
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-w / 2, rimY);
    ctx.lineTo(-w * 0.42, -4);
    ctx.quadraticCurveTo(0, 6, w * 0.42, -4);
    ctx.lineTo(w / 2, rimY);
    ctx.ellipse(0, rimY, w / 2, h * 0.14, 0, 0, Math.PI);
    ctx.closePath();
    paint(ctx, color);
    ctx.beginPath();
    ctx.moveTo(-w / 2, rimY);
    ctx.lineTo(-w * 0.42, -4);
    ctx.quadraticCurveTo(0, 6, w * 0.42, -4);
    ctx.lineTo(w / 2, rimY);
    ctx.ellipse(0, rimY, w / 2, h * 0.14, 0, 0, Math.PI);
    ctx.closePath();
    wicker(ctx, -w / 2, rimY, w, h, color);
    ctx.beginPath();
    ctx.ellipse(0, rimY, w / 2, h * 0.14, 0, 0, Math.PI);
    ctx.strokeStyle = dark(color, 0.2);
    ctx.lineWidth = 7;
    ctx.stroke();
  }

  // The spare toy basket: soft fabric with a star.
  function spareBasket(ctx, w, h, layer) {
    const color = "#8FD0C3";
    const rimY = -h * 0.72;
    if (layer === "back") {
      floorShadow(ctx, 0, -2, w * 0.5, 9);
      ell(ctx, 0, rimY, w / 2, h * 0.13);
      paint(ctx, dark(color, 0.35));
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-w / 2, rimY);
    ctx.lineTo(-w * 0.46, -6);
    ctx.quadraticCurveTo(-w * 0.45, 0, -w * 0.38, 0);
    ctx.lineTo(w * 0.38, 0);
    ctx.quadraticCurveTo(w * 0.45, 0, w * 0.46, -6);
    ctx.lineTo(w / 2, rimY);
    ctx.ellipse(0, rimY, w / 2, h * 0.13, 0, 0, Math.PI);
    ctx.closePath();
    paint(ctx, color);
    star(ctx, 0, -h * 0.36, h * 0.2, h * 0.09);
    paint(ctx, "#FFF3C4", edge(color), 2.5);
    ctx.beginPath();
    ctx.ellipse(0, rimY, w / 2, h * 0.13, 0, 0, Math.PI);
    ctx.strokeStyle = light(color, 0.35);
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  // The living room's toy bin. Its back and the inside are part of the
  // room; the front is drawn over the toys in it.
  function binFront(ctx, w, h) {
    const color = "#F58C79";
    const rimY = -h + 26;
    ctx.beginPath();
    ctx.moveTo(-w / 2, rimY);
    ctx.lineTo(-w * 0.42, -6);
    ctx.quadraticCurveTo(-w * 0.41, 0, -w * 0.34, 0);
    ctx.lineTo(w * 0.34, 0);
    ctx.quadraticCurveTo(w * 0.41, 0, w * 0.42, -6);
    ctx.lineTo(w / 2, rimY);
    ctx.ellipse(0, rimY, w / 2, 20, 0, 0, Math.PI);
    ctx.closePath();
    paint(ctx, color);
    // Handle holes and a toy picture on the front.
    rr(ctx, -w * 0.36, rimY + 26, w * 0.14, 12, 6);
    paint(ctx, dark(color, 0.3), null);
    rr(ctx, w * 0.22, rimY + 26, w * 0.14, 12, 6);
    paint(ctx, dark(color, 0.3), null);
    star(ctx, 0, -h * 0.34, h * 0.17, h * 0.08);
    paint(ctx, "#FFF3C4", edge(color), 2.5);
    ctx.beginPath();
    ctx.ellipse(0, rimY, w / 2, 20, 0, 0, Math.PI);
    ctx.strokeStyle = light(color, 0.3);
    ctx.lineWidth = 7;
    ctx.stroke();
  }

  function binBack(ctx, w, h) {
    const color = "#F58C79";
    const rimY = -h + 26;
    floorShadow(ctx, 0, -2, w * 0.5, 11);
    ell(ctx, 0, rimY, w / 2, 20);
    paint(ctx, dark(color, 0.4));
  }

  // The lid, hinged at the back of the bin; house-board.js tips it open.
  function binLid(ctx, w, h) {
    const color = "#F58C79";
    rr(ctx, -w / 2, -h, w, h, 14);
    paint(ctx, light(color, 0.12));
    rr(ctx, -w * 0.1, -h * 0.62, w * 0.2, h * 0.24, 6);
    paint(ctx, dark(color, 0.15));
  }

  function hamperFront(ctx, w, h) {
    const color = "#7FB4EA";
    const rimY = -h + 30;
    ctx.beginPath();
    ctx.moveTo(-w / 2, rimY);
    ctx.lineTo(-w * 0.44, -4);
    ctx.quadraticCurveTo(0, 6, w * 0.44, -4);
    ctx.lineTo(w / 2, rimY);
    ctx.ellipse(0, rimY, w / 2, 18, 0, 0, Math.PI);
    ctx.closePath();
    paint(ctx, color);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    for (let x = -w / 2; x < w / 2; x += 22) ctx.fillRect(x, rimY, 11, h);
    for (let y = rimY; y < 0; y += 22) ctx.fillRect(-w / 2, y, w, 11);
    ctx.restore();
    // A shirt on the front says what goes in.
    ctx.save();
    ctx.translate(0, -h * 0.18);
    shirt(ctx, w * 0.42, h * 0.3, "#FFFFFF");
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, rimY, w / 2, 18, 0, 0, Math.PI);
    ctx.strokeStyle = dark(color, 0.12);
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  function hamperBack(ctx, w, h) {
    const color = "#7FB4EA";
    floorShadow(ctx, 0, -2, w * 0.5, 10);
    ell(ctx, 0, -h + 30, w / 2, 18);
    paint(ctx, dark(color, 0.4));
  }

  // One open drawer of the playroom's toy box, with the shape of what goes
  // in it on the front.
  function drawerFront(ctx, w, h, mark) {
    const wood = "#E9B97E";
    rr(ctx, -w / 2 + 6, -h * 0.72, w - 12, h * 0.62, 10);
    paint(ctx, light(wood, 0.25));
    const cy = -h * 0.41;
    const size = Math.min(w, h) * 0.22;
    if (mark === "square") {
      rr(ctx, -size, cy - size, size * 2, size * 2, 6);
      paint(ctx, "#5B9BE0");
    } else {
      ell(ctx, 0, cy, size, size);
      paint(ctx, "#EF5F6B");
    }
  }

  function crumbPatch(ctx, seed) {
    const random = seeded(seed);
    for (let i = 0; i < 9; i += 1) {
      const x = (random() - 0.5) * 40;
      const y = -10 + (random() - 0.5) * 16;
      const r = 2.5 + random() * 3.5;
      ell(ctx, x, y, r, r * 0.8);
      ctx.fillStyle = random() < 0.5 ? "#C48A4E" : "#A86E3A";
      ctx.fill();
    }
  }

  const PART_ART = {
    "carry-back": (ctx, w, h) => carryBasket(ctx, w, h, "back"),
    "carry-front": (ctx, w, h) => carryBasket(ctx, w, h, "front"),
    "spare-back": (ctx, w, h) => spareBasket(ctx, w, h, "back"),
    "spare-front": (ctx, w, h) => spareBasket(ctx, w, h, "front"),
    "bin-front": (ctx, w, h) => binFront(ctx, w, h),
    "bin-lid": (ctx, w, h) => binLid(ctx, w, h),
    "hamper-front": (ctx, w, h) => hamperFront(ctx, w, h),
    "blocks-front": (ctx, w, h) => drawerFront(ctx, w, h, "square"),
    "balls-front": (ctx, w, h) => drawerFront(ctx, w, h, "circle"),
    "sock-front": (ctx, w, h) => sockBasketFront(ctx, w, h),
    crumbs: (ctx, w, h, seed) => crumbPatch(ctx, seed),
  };
  const PART_SIZE = {
    "carry-back": [176, 124],
    "carry-front": [176, 124],
    "spare-back": [150, 104],
    "spare-front": [150, 104],
    "bin-lid": [170, 60],
    crumbs: [48, 20],
  };

  // ---------- Furniture painted with the room ----------

  function windowArt(ctx, w, h, { curtains = "#B79BE8", cozy = false, gingham = false, round = false } = {}) {
    if (round) {
      const r = Math.min(w, h) / 2;
      ell(ctx, 0, -r, r, r);
      paint(ctx, "#FFFFFF", "#B3A7CF", 4);
      ell(ctx, 0, -r, r - 12, r - 12);
      skyFill(ctx, -r, -2 * r, 2 * r, 2 * r, cozy);
      ctx.fill();
      cloud(ctx, -r * 0.2, -r * 1.1, r * 0.35, cozy);
      ell(ctx, 0, -r, r - 12, r - 12);
      paint(ctx, "transparent", "#B3A7CF", 3);
      line(ctx, [[-r + 12, -r], [r - 12, -r]], "#FFFFFF", 5);
      return;
    }
    const left = -w / 2;
    const top = -h;
    rr(ctx, left + 14, top + 8, w - 28, h - 28, 6);
    paint(ctx, "#FFFFFF", "#A6B4CC", 4);
    rr(ctx, left + 22, top + 16, w - 44, h - 44, 3);
    skyFill(ctx, left, top, w, h, cozy);
    ctx.fill();
    cloud(ctx, left + w * 0.38, top + h * 0.36, w * 0.12, cozy);
    if (cozy) {
      star(ctx, left + w * 0.66, top + h * 0.28, 6, 2.6);
      ctx.fillStyle = "#FFF3B0";
      ctx.fill();
    }
    line(ctx, [[0, top + 16], [0, top + h - 28]], "#FFFFFF", 6);
    line(ctx, [[left + 22, top + h * 0.45], [left + w - 22, top + h * 0.45]], "#FFFFFF", 6);
    // The sill, with a little plant.
    rr(ctx, left + 6, top + h - 26, w - 12, 12, 4);
    paint(ctx, "#FFFFFF", "#A6B4CC", 3);
    plant(ctx, left + w * 0.78, top + h - 26, 0.42);
    if (gingham) {
      rr(ctx, left + 4, top - 4, w - 8, 34, 6);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(108, 190, 126, 0.55)";
      for (let x = left; x < left + w; x += 16) ctx.fillRect(x, top - 4, 8, 40);
      for (let y = top - 4; y < top + 34; y += 16) ctx.fillRect(left, y, w, 8);
      ctx.restore();
      rr(ctx, left + 4, top - 4, w - 8, 34, 6);
      paint(ctx, "transparent", "#5C9B6C", 3);
      return;
    }
    // Curtains, tied back.
    [-1, 1].forEach((side) => {
      const x = side < 0 ? left : left + w;
      ctx.beginPath();
      ctx.moveTo(x, top - 6);
      ctx.lineTo(x - side * 34, top - 6);
      ctx.quadraticCurveTo(x - side * 18, top + h * 0.5, x - side * 30, top + h - 10);
      ctx.lineTo(x, top + h - 10);
      ctx.closePath();
      paint(ctx, curtains);
      line(ctx, [[x - side * 14, top], [x - side * 12, top + h - 14]], dark(curtains, 0.1), 2);
    });
    rr(ctx, left - 10, top - 14, w + 20, 10, 5);
    paint(ctx, "#C9A27A");
  }

  function skyFill(ctx, x, y, w, h, cozy) {
    const gradient = ctx.createLinearGradient(0, y, 0, y + h);
    if (cozy) {
      gradient.addColorStop(0, "#6F6AC8");
      gradient.addColorStop(0.6, "#E98FB0");
      gradient.addColorStop(1, "#FFC98F");
    } else {
      gradient.addColorStop(0, "#8FCBF3");
      gradient.addColorStop(1, "#E4F5FF");
    }
    ctx.fillStyle = gradient;
  }

  function cloud(ctx, cx, cy, size, cozy) {
    ctx.fillStyle = cozy ? "rgba(255, 220, 230, 0.75)" : "#FFFFFF";
    [[0, 0, 1], [-0.8, 0.25, 0.7], [0.8, 0.25, 0.75]].forEach(([dx, dy, r]) => {
      ell(ctx, cx + dx * size, cy + dy * size, size * r, size * r * 0.8);
      ctx.fill();
    });
  }

  function plant(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const leaf = "#6DBB7A";
    [[-26, -60, -0.6], [24, -58, 0.6], [-6, -78, -0.1], [10, -70, 0.25], [-18, -40, -1], [20, -42, 1]].forEach(([lx, ly, angle]) => {
      ctx.save();
      ctx.translate(lx * 0.6, ly * 0.6 - 20);
      ctx.rotate(angle);
      ell(ctx, 0, 0, 10, 24);
      paint(ctx, leaf);
      ctx.restore();
    });
    ctx.beginPath();
    ctx.moveTo(-24, -34);
    ctx.lineTo(24, -34);
    ctx.lineTo(18, 0);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    paint(ctx, "#F2A07B");
    rr(ctx, -27, -38, 54, 10, 4);
    paint(ctx, "#F7B593");
    ctx.restore();
  }

  function picture(ctx, w, h, kind = "hills") {
    rr(ctx, -w / 2, -h, w, h, 4);
    paint(ctx, "#E9B97E");
    rr(ctx, -w / 2 + 6, -h + 6, w - 12, h - 12, 2);
    paint(ctx, "#FFFDF4", null);
    ctx.save();
    rr(ctx, -w / 2 + 6, -h + 6, w - 12, h - 12, 2);
    ctx.clip();
    if (kind === "rocket") {
      ctx.fillStyle = "#3F4C9A";
      ctx.fillRect(-w / 2, -h, w, h);
      const random = seeded(3);
      ctx.fillStyle = "#FFF3B0";
      for (let i = 0; i < 8; i += 1) {
        ell(ctx, -w / 2 + random() * w, -h + random() * h, 1.8, 1.8);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(0, -h * 0.5);
      ctx.rotate(0.5);
      rr(ctx, -10, -26, 20, 44, 10);
      paint(ctx, "#FFFFFF", "#9FA9D8", 2);
      poly(ctx, [[-10, 8], [-18, 22], [-10, 18]]);
      paint(ctx, "#EF6A5E", null);
      poly(ctx, [[10, 8], [18, 22], [10, 18]]);
      paint(ctx, "#EF6A5E", null);
      ell(ctx, 0, -8, 5, 5);
      paint(ctx, "#8FCBF3", "#9FA9D8", 2);
      poly(ctx, [[-6, 18], [6, 18], [0, 30]]);
      paint(ctx, "#FFD34E", null);
      ctx.restore();
    } else {
      ctx.fillStyle = "#CBE9F7";
      ctx.fillRect(-w / 2, -h, w, h);
      ell(ctx, w * 0.15, -h * 0.62, 7, 7);
      ctx.fillStyle = "#FFD34E";
      ctx.fill();
      ell(ctx, -w * 0.2, -h * 0.05, w * 0.55, h * 0.36);
      ctx.fillStyle = "#8BCB8A";
      ctx.fill();
      ell(ctx, w * 0.3, 0, w * 0.5, h * 0.3);
      ctx.fillStyle = "#6DBB7A";
      ctx.fill();
    }
    ctx.restore();
  }

  function sofa(ctx, w, h, cozy) {
    const color = "#A9D1B4";
    const seatY = -h * 0.44;
    rr(ctx, -w / 2 + 22, -h, w - 44, h * 0.62, 26);
    paint(ctx, light(color, 0.08));
    rr(ctx, -w / 2 + 34, -h + 14, (w - 68) / 2 - 4, h * 0.44, 18);
    paint(ctx, light(color, 0.2), edge(color), 2.5);
    rr(ctx, 2, -h + 14, (w - 68) / 2 - 4, h * 0.44, 18);
    paint(ctx, light(color, 0.2), edge(color), 2.5);
    rr(ctx, -w / 2 + 20, seatY - 8, w - 40, h * 0.3, 14);
    paint(ctx, color);
    line(ctx, [[0, seatY - 6], [0, seatY + h * 0.2]], edge(color), 2.5);
    [-1, 1].forEach((side) => {
      rr(ctx, side < 0 ? -w / 2 : w / 2 - 40, -h * 0.66, 40, h * 0.56, 18);
      paint(ctx, dark(color, 0.06));
      rr(ctx, side < 0 ? -w / 2 + 26 : w / 2 - 36, -14, 10, 14, 3);
      paint(ctx, "#C9A27A");
    });
    rr(ctx, -w / 2 + 16, -h * 0.18, w - 32, h * 0.12, 8);
    paint(ctx, dark(color, 0.12));
    // Cushions: a lavender one and a striped one.
    ctx.save();
    ctx.translate(-w * 0.3, seatY - 6);
    ctx.rotate(-0.15);
    rr(ctx, -26, -44, 52, 46, 14);
    paint(ctx, "#C6B2EE");
    ctx.restore();
    ctx.save();
    ctx.translate(w * 0.3, seatY - 6);
    ctx.rotate(0.15);
    rr(ctx, -26, -44, 52, 46, 14);
    paint(ctx, "#FFE08A");
    ctx.save();
    rr(ctx, -26, -44, 52, 46, 14);
    ctx.clip();
    ctx.fillStyle = "#FFFFFF";
    for (let x = -26; x < 26; x += 14) ctx.fillRect(x, -44, 6, 46);
    ctx.restore();
    rr(ctx, -26, -44, 52, 46, 14);
    paint(ctx, "transparent", edge("#FFE08A"));
    ctx.restore();
    if (cozy) sleepingCat(ctx, w * 0.08, seatY - 4);
  }

  function sleepingCat(ctx, x, y) {
    const fur = "#F4B36B";
    ctx.save();
    ctx.translate(x, y);
    ell(ctx, 0, -18, 42, 20);
    paint(ctx, fur);
    ell(ctx, -30, -22, 18, 16);
    paint(ctx, fur);
    poly(ctx, [[-44, -30], [-40, -46], [-30, -36]]);
    paint(ctx, fur);
    poly(ctx, [[-24, -36], [-18, -48], [-14, -32]]);
    paint(ctx, fur);
    line(ctx, [[-36, -22], [-30, -20]], INK, 2);
    line(ctx, [[-26, -22], [-20, -20]], INK, 2);
    ctx.beginPath();
    ctx.moveTo(38, -14);
    ctx.quadraticCurveTo(56, -14, 50, -34);
    ctx.strokeStyle = edge(fur);
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = fur;
    ctx.lineWidth = 5;
    ctx.stroke();
    line(ctx, [[6, -30], [10, -14]], dark(fur, 0.2), 3);
    line(ctx, [[18, -30], [20, -14]], dark(fur, 0.2), 3);
    ctx.font = "bold 14px sans-serif";
    ctx.fillStyle = "rgba(74, 59, 92, 0.5)";
    ctx.fillText("z", -6, -50);
    ctx.fillText("z", 4, -62);
    ctx.restore();
  }

  function woodBox(ctx, w, h) {
    const wood = "#E3AE73";
    rr(ctx, -w / 2, -h, w, h, 8);
    paint(ctx, wood);
    return wood;
  }

  // A bookshelf: a top to show a toy on, a row for books, then rows of
  // odds and ends.
  function bookshelf(ctx, w, h) {
    const wood = woodBox(ctx, w, h);
    const inside = dark(wood, 0.22);
    const top = -h;
    const rows = [[top + 12, top + 126]];
    let y = top + 138;
    const rest = -12 - y;
    const count = rest > 160 ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      rows.push([y, y + rest / count - (i < count - 1 ? 12 : 0)]);
      y += rest / count;
    }
    rows.forEach(([from, to]) => {
      rr(ctx, -w / 2 + 12, from, w - 24, to - from, 4);
      paint(ctx, inside, null);
      ctx.fillStyle = "rgba(0, 0, 0, 0.08)";
      ctx.fillRect(-w / 2 + 12, from, w - 24, 8);
    });
    // Odds and ends: a few books and a little storage box.
    const [from, to] = rows[1];
    const shelfHeight = to - from;
    [["#F4A9C0", 22], ["#8FD0C3", 18], ["#FFD34E", 20]].forEach(([color, width], index) => {
      const bookH = Math.min(shelfHeight - 10, 80 - index * 8);
      rr(ctx, -w / 2 + 20 + index * 24, to - bookH, width, bookH, 3);
      paint(ctx, color);
    });
    const boxH = Math.min(shelfHeight - 12, 56);
    rr(ctx, w * 0.06, to - boxH, w * 0.36, boxH, 6);
    paint(ctx, "#C6B2EE");
    rr(ctx, w * 0.18, to - boxH * 0.7, w * 0.12, 8, 4);
    paint(ctx, dark("#C6B2EE", 0.2), null);
    if (rows[2]) {
      const [from2, to2] = rows[2];
      const basketH = Math.min(to2 - from2 - 10, 64);
      rr(ctx, -w / 2 + 22, to2 - basketH, w - 44, basketH, 8);
      paint(ctx, "#F2D9A8");
      wicker(ctx, -w / 2 + 22, to2 - basketH, w - 44, basketH, "#F2D9A8");
    }
  }

  function sideTable(ctx, w, h) {
    const wood = "#D99C63";
    rr(ctx, -10, -h + 20, 20, h - 30, 4);
    paint(ctx, dark(wood, 0.08));
    ell(ctx, 0, -6, w * 0.32, 8);
    paint(ctx, wood);
    ell(ctx, 0, -h + 14, w / 2, 12);
    paint(ctx, light(wood, 0.1));
    rr(ctx, -w / 2, -h + 12, w, 10, 5);
    paint(ctx, wood);
  }

  function counter(ctx, w, h, parts, left, cozy) {
    const cabinet = "#A7D8C6";
    const topY = -h;
    const at = (x) => x - left - w / 2;
    rr(ctx, -w / 2, topY + 14, w, h - 14, 6);
    paint(ctx, cabinet);
    // Doors and drawers.
    const doorTop = topY + 34;
    for (let x = -w / 2 + 8; x < w / 2 - 20; x += 92) {
      const doorW = Math.min(84, w / 2 - 8 - x);
      rr(ctx, x, doorTop, doorW, h - 46, 8);
      paint(ctx, light(cabinet, 0.2), edge(cabinet), 2.5);
      rr(ctx, x + doorW / 2 - 12, doorTop + 12, 24, 6, 3);
      paint(ctx, "#FFFFFF", edge(cabinet), 2);
    }
    rr(ctx, -w / 2 - 6, topY, w + 12, 18, 6);
    paint(ctx, "#FFF8EC", "#C9B79F");
    // The stove's burners and oven.
    const [stoveA, stoveB] = parts.stove;
    rr(ctx, at(stoveA), topY + 26, stoveB - stoveA, h - 36, 8);
    paint(ctx, "#F4F1F8", "#B9B3CC");
    rr(ctx, at(stoveA) + 14, topY + 50, stoveB - stoveA - 28, h - 90, 8);
    paint(ctx, "#4E4A63", "#3B3650");
    [0.3, 0.7].forEach((t) => {
      ell(ctx, at(stoveA + (stoveB - stoveA) * t), topY + 2, 16, 5);
      paint(ctx, "#5B5670", null);
    });
    // The sponge's dish.
    const [dishA, dishB] = parts.dish;
    ell(ctx, at((dishA + dishB) / 2), topY + 6, (dishB - dishA) / 2, 7);
    paint(ctx, "#8FCBF3");
    // The sink, with its tap.
    const [sinkA, sinkB] = parts.sink;
    rr(ctx, at(sinkA), topY - 2, sinkB - sinkA, 14, 6);
    paint(ctx, "#D5DCE6", "#9AA5B8");
    rr(ctx, at(sinkA) + 8, topY + 1, sinkB - sinkA - 16, 8, 4);
    paint(ctx, "#AEB9C9", null);
    const tapX = at((sinkA + sinkB) / 2);
    ctx.beginPath();
    ctx.moveTo(tapX - 30, topY);
    ctx.lineTo(tapX - 30, topY - 46);
    ctx.quadraticCurveTo(tapX - 30, topY - 60, tapX - 14, topY - 60);
    ctx.lineTo(tapX + 4, topY - 60);
    ctx.lineTo(tapX + 4, topY - 48);
    ctx.strokeStyle = "#9AA5B8";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = "#DDE3EC";
    ctx.lineWidth = 5;
    ctx.stroke();
    // The drying rack's wires.
    const [rackA, rackB] = parts.rack;
    rr(ctx, at(rackA), topY - 8, rackB - rackA, 8, 4);
    paint(ctx, "#C9D0DC", "#8E99AE", 2);
    for (let x = at(rackA) + 8; x < at(rackB) - 4; x += 14) {
      line(ctx, [[x, topY - 6], [x - 4, topY - 44]], "#8E99AE", 2.5);
    }
    if (cozy) {
      ell(ctx, tapX - 30, topY - 70, 26, 10);
      ctx.fillStyle = "rgba(255, 230, 160, 0.35)";
      ctx.fill();
    }
  }

  function wallShelf(ctx, w, h) {
    rr(ctx, -w / 2, -h, w, h, 4);
    paint(ctx, "#E3AE73");
    [-w * 0.36, w * 0.36].forEach((x) => {
      poly(ctx, [[x - 6, 0], [x + 6, 0], [x, 22]]);
      paint(ctx, "#C98D52");
    });
  }

  function kitchenTable(ctx, w, h) {
    const wood = "#E9B97E";
    [-w * 0.38, w * 0.38].forEach((x) => {
      rr(ctx, x - 9, -h + 40, 18, h - 40, 5);
      paint(ctx, dark(wood, 0.1));
    });
    floorShadow(ctx, 0, -2, w * 0.46, 10, 0.1);
    rr(ctx, -w / 2, -h, w, 56, 20);
    paint(ctx, light(wood, 0.12));
    rr(ctx, -w / 2 + 4, -h + 40, w - 8, 18, 8);
    paint(ctx, wood);
  }

  function fridge(ctx, w, h) {
    const color = "#A7D8C6";
    rr(ctx, -w / 2, -h, w, h, 14);
    paint(ctx, light(color, 0.15));
    line(ctx, [[-w / 2 + 4, -h * 0.62], [w / 2 - 4, -h * 0.62]], edge(color), 3);
    rr(ctx, w / 2 - 18, -h + 30, 8, 40, 4);
    paint(ctx, "#FFFFFF", edge(color), 2);
    rr(ctx, w / 2 - 18, -h * 0.55, 8, 40, 4);
    paint(ctx, "#FFFFFF", edge(color), 2);
    ell(ctx, -w * 0.15, -h * 0.8, 9, 9);
    paint(ctx, "#F2706B");
  }

  function bottleShelf(ctx, w, h) {
    const board = 14;
    [["#7FB4EA", 0.18, 62], ["#F59BB8", 0.36, 50], ["#FFFFFF", 0.54, 56]].forEach(([color, t, height]) => {
      const x = -w / 2 + w * t;
      rr(ctx, x - 14, -board - height, 28, height, 8);
      paint(ctx, color);
      rr(ctx, x - 7, -board - height - 12, 14, 14, 3);
      paint(ctx, dark(color, 0.15));
    });
    plant(ctx, w * 0.3, -board, 0.48);
    rr(ctx, -w / 2, -board, w, board, 4);
    paint(ctx, "#E3AE73");
  }

  function washer(ctx, w, h) {
    const body = "#F6F3FB";
    rr(ctx, -w / 2, -h, w, h, 14);
    paint(ctx, body, "#B3A7CF");
    rr(ctx, -w / 2, -h, w, h * 0.2, 14);
    paint(ctx, "#E7E1F4", "#B3A7CF");
    ell(ctx, w * 0.24, -h * 0.9, 9, 9);
    paint(ctx, "#C6B2EE", "#9E8BC8", 2);
    rr(ctx, -w * 0.36, -h * 0.93, w * 0.34, 10, 4);
    paint(ctx, "#8FCBF3", "#9E8BC8", 2);
    const r = Math.min(w, h * 0.8) * 0.34;
    ell(ctx, 0, -h * 0.42, r + 10, r + 10);
    paint(ctx, "#DCD5EE", "#9E8BC8");
    ell(ctx, 0, -h * 0.42, r, r);
    paint(ctx, "#9ECDF0", "#7E8FC0");
    ctx.save();
    ell(ctx, 0, -h * 0.42, r, r);
    ctx.clip();
    ell(ctx, -r * 0.2, -h * 0.42 + r * 0.55, r * 0.8, r * 0.5);
    ctx.fillStyle = "#F59BB8";
    ctx.fill();
    ell(ctx, r * 0.4, -h * 0.42 + r * 0.5, r * 0.6, r * 0.45);
    ctx.fillStyle = "#FFE08A";
    ctx.fill();
    ctx.restore();
    ell(ctx, -r * 0.35, -h * 0.42 - r * 0.4, r * 0.2, r * 0.12);
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.fill();
  }

  function bench(ctx, w, h) {
    const wood = "#E3AE73";
    rr(ctx, -w / 2 + 8, -h + 14, w - 16, h - 14, 6);
    paint(ctx, dark(wood, 0.05));
    rr(ctx, -w / 2 + 20, -h + 36, w - 40, h - 52, 6);
    paint(ctx, dark(wood, 0.2), null);
    rr(ctx, -w / 2, -h, w, 16, 6);
    paint(ctx, light(wood, 0.1));
    // The folding mat on top.
    rr(ctx, -w / 2 + 14, -h - 4, w - 28, 10, 4);
    paint(ctx, "#C6B2EE");
  }

  // The little sock basket on the washer: its inside is painted with the
  // room, its front over the socks in it, with a sock on it to say what
  // goes in.
  const SOCK_BASKET = "#F59BB8";

  function sockBasketBack(ctx, w, h) {
    ell(ctx, 0, -2, w * 0.46, 6);
    ctx.fillStyle = "rgba(74, 59, 92, 0.16)";
    ctx.fill();
    ell(ctx, 0, -h + 12, w / 2, 11);
    paint(ctx, dark(SOCK_BASKET, 0.38));
  }

  function sockBasketFront(ctx, w, h) {
    const rimY = -h + 12;
    ctx.beginPath();
    ctx.moveTo(-w / 2, rimY);
    ctx.lineTo(-w * 0.44, -5);
    ctx.quadraticCurveTo(-w * 0.43, 0, -w * 0.36, 0);
    ctx.lineTo(w * 0.36, 0);
    ctx.quadraticCurveTo(w * 0.43, 0, w * 0.44, -5);
    ctx.lineTo(w / 2, rimY);
    ctx.ellipse(0, rimY, w / 2, 11, 0, 0, Math.PI);
    ctx.closePath();
    paint(ctx, SOCK_BASKET);
    ctx.save();
    ctx.translate(0, -7);
    ctx.scale(0.42, 0.42);
    sock(ctx, 96, 52, "#FFFFFF");
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, rimY, w / 2, 11, 0, 0, Math.PI);
    ctx.strokeStyle = light(SOCK_BASKET, 0.35);
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  function bunting(ctx, w, h) {
    const colors = ["#F2706B", "#FFD25E", "#5EB2EA", "#6FC48E", "#C6B2EE"];
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h);
    ctx.quadraticCurveTo(0, -h + 30, w / 2, -h);
    ctx.strokeStyle = "#B9A68E";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const count = Math.max(5, Math.round(w / 52));
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const x = -w / 2 + w * t;
      const sag = -h + 30 * 2 * t * (1 - t) + 2;
      poly(ctx, [[x - 16, sag], [x + 16, sag], [x, sag + 34]]);
      paint(ctx, colors[i % colors.length]);
    }
  }

  function rug(ctx, w, h, color, round) {
    ell(ctx, 0, -h / 2, w / 2, h / 2);
    paint(ctx, color, dark(color, 0.12), 4);
    ell(ctx, 0, -h / 2, w / 2 - 18, h / 2 - 14);
    paint(ctx, "transparent", light(color, 0.45), 4);
    if (!round) {
      ctx.save();
      ell(ctx, 0, -h / 2, w / 2 - 30, h / 2 - 24);
      ctx.clip();
      ctx.fillStyle = light(color, 0.2);
      for (let x = -w / 2; x < w / 2; x += 40) ctx.fillRect(x, -h, 18, h);
      ctx.restore();
    }
  }

  function trackArt(ctx, w, h) {
    const cy = -h / 2;
    const ties = 34;
    for (let i = 0; i < ties; i += 1) {
      const angle = (i / ties) * TAU;
      const x = Math.cos(angle) * (w / 2 - 10);
      const y = cy + Math.sin(angle) * (h / 2 - 8);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      rr(ctx, -12, -3, 24, 6, 2);
      ctx.fillStyle = "#C98D52";
      ctx.fill();
      ctx.restore();
    }
    [[w / 2 - 2, h / 2], [w / 2 - 18, h / 2 - 16]].forEach(([rx, ry]) => {
      ell(ctx, 0, cy, rx, ry);
      ctx.strokeStyle = "#E3AE73";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = edge("#E3AE73");
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  function drawers(ctx, w, h) {
    const wood = "#E9B97E";
    rr(ctx, -w / 2, -h, w, h, 10);
    paint(ctx, wood);
    // The two open drawers' insides; their fronts are drawn over the toys.
    const split = -w / 2 + 162 * (w / 296);
    rr(ctx, -w / 2 + 8, -h + 8, split - (-w / 2) - 14, 44, 8);
    paint(ctx, dark(wood, 0.35), null);
    rr(ctx, split + 6, -h + 8, w / 2 - split - 14, 44, 8);
    paint(ctx, dark(wood, 0.35), null);
    rr(ctx, -w / 2 + 6, -24, w - 12, 18, 6);
    paint(ctx, dark(wood, 0.1));
  }

  function toyShelf(ctx, w, h) {
    const wood = woodBox(ctx, w, h);
    const inside = dark(wood, 0.22);
    const top = -h;
    const row1 = [top + 12, top + 132];
    const row2 = [top + 144, top + 242];
    const row3 = [top + 254, -12];
    // The book's place on the left of the first row, and a box beside it.
    rr(ctx, -w / 2 + 12, row1[0], 92, row1[1] - row1[0], 4);
    paint(ctx, inside, null);
    rr(ctx, -w / 2 + 112, row1[0], w - 124, row1[1] - row1[0], 4);
    paint(ctx, inside, null);
    rr(ctx, -w / 2 + 104, row1[0], 8, row1[1] - row1[0], 2);
    paint(ctx, wood, null);
    rr(ctx, -w / 2 + 124, row1[1] - 60, w - 150, 60, 8);
    paint(ctx, "#F4A9C0");
    star(ctx, -w / 2 + 124 + (w - 150) / 2, row1[1] - 30, 14, 6);
    paint(ctx, "#FFF3C4", edge("#F4A9C0"), 2);
    // The train's cubby.
    rr(ctx, -w / 2 + 12, row2[0], w - 24, row2[1] - row2[0], 4);
    paint(ctx, inside, null);
    if (row3[1] - row3[0] > 30) {
      rr(ctx, -w / 2 + 12, row3[0], w - 24, row3[1] - row3[0], 4);
      paint(ctx, inside, null);
      const boxH = Math.min(row3[1] - row3[0] - 8, 64);
      [["#8FD0C3", -w * 0.22], ["#FFE08A", w * 0.22]].forEach(([color, x]) => {
        rr(ctx, x - w * 0.2, row3[1] - boxH, w * 0.4, boxH, 8);
        paint(ctx, color);
      });
    }
    [row1, row2].forEach(([from]) => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.08)";
      ctx.fillRect(-w / 2 + 12, from, w - 24, 8);
    });
  }

  const DECOR_ART = {
    window: (ctx, w, h, o) => windowArt(ctx, w, h, { cozy: o.cozy }),
    "window-gingham": (ctx, w, h, o) => windowArt(ctx, w, h, { cozy: o.cozy, gingham: true }),
    "round-window": (ctx, w, h, o) => windowArt(ctx, w, h, { cozy: o.cozy, round: true }),
    picture: (ctx, w, h) => picture(ctx, w, h),
    rocket: (ctx, w, h) => picture(ctx, w, h, "rocket"),
    sofa: (ctx, w, h, o) => sofa(ctx, w, h, o.cozy),
    bookshelf: (ctx, w, h) => bookshelf(ctx, w, h),
    "side-table": (ctx, w, h) => sideTable(ctx, w, h),
    bin: (ctx, w, h) => binBack(ctx, w, h),
    rug: (ctx, w, h) => rug(ctx, w, h, "#F7D877", false),
    "round-rug": (ctx, w, h) => rug(ctx, w, h, "#F6E2C0", true),
    counter: (ctx, w, h, o) => counter(ctx, w, h, o.decor.parts, o.decor.box[0], o.cozy),
    "wall-shelf": (ctx, w, h) => wallShelf(ctx, w, h),
    table: (ctx, w, h) => kitchenTable(ctx, w, h),
    fridge: (ctx, w, h) => fridge(ctx, w, h),
    "bottle-shelf": (ctx, w, h) => bottleShelf(ctx, w, h),
    washer: (ctx, w, h) => washer(ctx, w, h),
    bench: (ctx, w, h) => bench(ctx, w, h),
    hamper: (ctx, w, h) => hamperBack(ctx, w, h),
    "sock-basket": (ctx, w, h) => sockBasketBack(ctx, w, h),
    bunting: (ctx, w, h) => bunting(ctx, w, h),
    track: (ctx, w, h) => trackArt(ctx, w, h),
    drawers: (ctx, w, h) => drawers(ctx, w, h),
    "toy-shelf": (ctx, w, h) => toyShelf(ctx, w, h),
  };

  // ---------- The room ----------

  // Paints a room filling a canvas: wall and floor reach every edge, the
  // side walls show in the margins, and the furniture sits on the stage.
  // view: { width, height (CSS px), density, scale, left, top (stage
  // origin in CSS px), stage, floor (stage units) }.
  function paintRoom(canvas, roomId, view, places, cozy) {
    const { width, height, density, scale, left, top, floor } = view;
    canvas.width = Math.max(1, Math.round(width * density));
    canvas.height = Math.max(1, Math.round(height * density));
    const ctx = canvas.getContext("2d");
    const style = ROOM_STYLE[roomId];
    ctx.setTransform(density, 0, 0, density, 0, 0);
    const floorY = top + floor * scale;
    // Wall, with a soft pattern.
    ctx.fillStyle = style.wall;
    ctx.fillRect(0, 0, width, floorY);
    ctx.fillStyle = style.pattern;
    const step = 34 * scale;
    for (let y = floorY - step * 0.6, row = 0; y > -step; y -= step, row += 1) {
      for (let x = (row % 2) * step / 2 + ((left % step) - step); x < width + step; x += step) {
        ell(ctx, x, y, 4 * scale, 4 * scale);
        ctx.fill();
      }
    }
    // Floor, boards or tiles, a little narrower towards the wall.
    ctx.fillStyle = style.boards[0];
    ctx.fillRect(0, floorY, width, height - floorY);
    const vanishX = width / 2;
    const vanishY = floorY - (height - floorY) * 2.2;
    const depth = height - floorY;
    if (style.floor === "wood") {
      ctx.strokeStyle = style.boards[1];
      ctx.lineWidth = Math.max(1, 2 * scale);
      for (let i = -14; i <= 14; i += 1) {
        const x = vanishX + i * 70 * scale * 1.8;
        ctx.beginPath();
        ctx.moveTo(vanishX + (x - vanishX) * ((floorY - vanishY) / (height - vanishY)), floorY);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = floorY + 40 * scale, k = 1; y < height; y += 40 * scale * (1 + k * 0.05), k += 1) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.globalAlpha = 0.35;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else {
      ctx.fillStyle = style.boards[1];
      const rows = Math.ceil(depth / (52 * scale)) + 1;
      for (let row = 0; row < rows; row += 1) {
        const y0 = floorY + row * 52 * scale;
        const y1 = y0 + 52 * scale;
        for (let i = -16; i <= 16; i += 1) {
          if ((i + row) % 2) continue;
          const at = (y, k) => vanishX + (vanishX + k * 64 * scale * 1.6 - vanishX) * ((y - vanishY) / (height - vanishY));
          poly(ctx, [[at(y0, i), y0], [at(y0, i + 1), y0], [at(y1, i + 1), y1], [at(y1, i), y1]]);
          ctx.fill();
        }
      }
    }
    // A shadow along the wall's foot, and the skirting board.
    const shade = ctx.createLinearGradient(0, floorY, 0, floorY + 40 * scale);
    shade.addColorStop(0, "rgba(74, 59, 92, 0.14)");
    shade.addColorStop(1, "rgba(74, 59, 92, 0)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, floorY, width, 40 * scale);
    ctx.fillStyle = style.base;
    ctx.fillRect(0, floorY - 12 * scale, width, 12 * scale);
    ctx.fillStyle = dark(style.wall, 0.18);
    ctx.fillRect(0, floorY - 13 * scale, width, Math.max(1, 1.5 * scale));
    // Side walls in the margins, as in a dollhouse.
    const sideWidth = Math.max(18, Math.min(left, 56));
    [0, 1].forEach((right) => {
      const outer = right ? width : 0;
      const inner = right ? width - sideWidth : sideWidth;
      poly(ctx, [[outer, -2], [inner, -2], [inner, floorY], [outer, floorY + sideWidth * 0.9]]);
      ctx.fillStyle = style.side;
      ctx.fill();
      line(ctx, [[inner, 0], [inner, floorY]], dark(style.side, 0.12), Math.max(1, 2 * scale));
      poly(ctx, [[inner, floorY - 12 * scale], [outer, floorY - 12 * scale + sideWidth * 0.9], [outer, floorY + sideWidth * 0.9], [inner, floorY]]);
      ctx.fillStyle = style.base;
      ctx.fill();
    });
    // The cut edge of the walls along the top.
    ctx.fillStyle = "#FFF8EC";
    ctx.fillRect(0, 0, width, 6);
    ctx.fillStyle = dark(style.wall, 0.25);
    ctx.fillRect(0, 6, width, 1.5);
    // Furniture.
    ctx.setTransform(density * scale, 0, 0, density * scale, left * density, top * density);
    places.decor.forEach((decor) => {
      const [x, y, w, h] = decor.box;
      ctx.save();
      ctx.translate(x + w / 2, y + h);
      DECOR_ART[decor.art](ctx, w, h, { cozy, decor });
      ctx.restore();
    });
    // Cozy: the house is tidy and the evening light is on.
    if (cozy) {
      ctx.setTransform(density, 0, 0, density, 0, 0);
      const glow = ctx.createRadialGradient(width * 0.5, height * 0.3, 10, width * 0.5, height * 0.4, Math.max(width, height) * 0.8);
      glow.addColorStop(0, "rgba(255, 214, 140, 0.18)");
      glow.addColorStop(1, "rgba(255, 170, 110, 0.12)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // ---------- Small canvases ----------

  // Draws one piece into its own canvas at scale (CSS px per stage unit).
  // Returns the canvas and where its foot is, in CSS px from its corner.
  function sprite(draw, w, h, scale, density, pad = 10) {
    const canvas = document.createElement("canvas");
    const cssW = (w + 2 * pad) * scale;
    const cssH = (h + 2 * pad) * scale;
    canvas.width = Math.max(1, Math.ceil(cssW * density));
    canvas.height = Math.max(1, Math.ceil(cssH * density));
    const ctx = canvas.getContext("2d");
    ctx.setTransform(density * scale, 0, 0, density * scale, (w / 2 + pad) * scale * density, (h + pad) * scale * density);
    draw(ctx);
    canvas.style.width = `${canvas.width / density}px`;
    canvas.style.height = `${canvas.height / density}px`;
    canvas.style.left = `${-(w / 2 + pad) * scale}px`;
    canvas.style.top = `${-(h + pad) * scale}px`;
    canvas.setAttribute("aria-hidden", "true");
    return canvas;
  }

  function itemCanvas(id, look, size, scale, density) {
    const [w, h] = size;
    return sprite((ctx) => ITEM_ART[id](ctx, w, h, look), w, h, scale, density);
  }

  // The thing's shape, flat and pale with a soft dark rim, to show where
  // it would go.
  function silhouetteCanvas(id, look, size, scale, density) {
    const [w, h] = size;
    const flat = (color) => sprite((ctx) => {
      ITEM_ART[id](ctx, w, h, look);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = color;
      ctx.fillRect(-w, -h * 2, w * 2, h * 3);
    }, w, h, scale, density, 14);
    const rim = flat("#4A3B5C");
    const canvas = flat("#FFFFFF");
    const ctx = canvas.getContext("2d");
    // Compose in the canvas's own pixels, not the drawing's units.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const pale = document.createElement("canvas");
    pale.width = canvas.width;
    pale.height = canvas.height;
    pale.getContext("2d").drawImage(canvas, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const reach = Math.max(1.5, 2.5 * scale * density);
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * TAU;
      ctx.drawImage(rim, Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(pale, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.78;
    ctx.drawImage(pale, 0, 0);
    return canvas;
  }

  // The carry basket's handle arches about a third of its height above
  // the basket, so its canvas leaves room for it.
  const PART_PAD = { "carry-back": 48, "carry-front": 48 };

  function partCanvas(name, size, scale, density, seed = 1) {
    const [w, h] = size || PART_SIZE[name];
    return sprite((ctx) => PART_ART[name](ctx, w, h, seed), w, h, scale, density, PART_PAD[name] || 10);
  }

  // ---------- Map and button pictures ----------
  // Each is drawn at the room's own size and scaled down to fit its square
  // with a margin, so its lines and corners keep their proportions.

  // A piece standing on its foot, w wide and h tall (plus "above" for a
  // handle over the top), centered in a square of side s.
  function fitted(ctx, s, w, h, draw, above = 0) {
    const k = (s * 0.8) / Math.max(w, h + above);
    ctx.save();
    ctx.translate(0, ((h + above) * k) / 2);
    ctx.scale(k, k);
    draw();
    ctx.restore();
  }

  function pot(ctx) {
    const color = "#F2706B";
    [-1, 1].forEach((side) => {
      rr(ctx, side * 50 - 9, -44, 18, 10, 5);
      paint(ctx, dark(color, 0.1));
    });
    rr(ctx, -42, -52, 84, 52, 14);
    paint(ctx, color);
    rr(ctx, -48, -60, 96, 14, 6);
    paint(ctx, light(color, 0.2));
    ell(ctx, 0, -64, 9, 6);
    paint(ctx, dark(color, 0.2));
  }

  function blockPile(ctx) {
    ctx.save();
    ctx.translate(-46, 0);
    chunkyBlock(ctx, 86, 86, "#5B9BE0", "square");
    ctx.restore();
    ctx.save();
    ctx.translate(46, 0);
    chunkyBlock(ctx, 86, 86, "#6FC48E", "circle");
    ctx.restore();
    ctx.save();
    ctx.translate(0, -76);
    chunkyBlock(ctx, 86, 86, "#EF7B5A", "star");
    ctx.restore();
  }

  function iconHome(ctx, s) {
    const k = s / 100;
    ctx.save();
    ctx.scale(k * 0.84, k * 0.84);
    ctx.translate(0, 4);
    rr(ctx, -32, -12, 64, 46, 5);
    paint(ctx, "#FFF3DE", "#B98C6B");
    poly(ctx, [[-44, -6], [0, -44], [44, -6]]);
    paint(ctx, "#F2706B");
    rr(ctx, -9, 6, 18, 28, 4);
    paint(ctx, "#8FD0C3");
    rr(ctx, 14, -2, 12, 12, 2);
    paint(ctx, "#9ECDF0", "#7E8FC0", 2);
    ctx.restore();
  }

  function iconReplay(ctx, s) {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.3, -Math.PI * 0.35, Math.PI * 1.45);
    ctx.strokeStyle = "#4E8EDB";
    ctx.lineWidth = s * 0.12;
    ctx.lineCap = "round";
    ctx.stroke();
    const tipX = Math.cos(-Math.PI * 0.35) * s * 0.3;
    const tipY = Math.sin(-Math.PI * 0.35) * s * 0.3;
    poly(ctx, [[tipX - s * 0.02, tipY - s * 0.2], [tipX + s * 0.18, tipY + s * 0.02], [tipX - s * 0.12, tipY + s * 0.1]]);
    paint(ctx, "#4E8EDB", null);
  }

  function iconCheck(ctx, s) {
    ell(ctx, 0, 0, s * 0.4, s * 0.4);
    paint(ctx, "#6FC48E", "#FFFFFF", s * 0.08);
    line(ctx, [[-s * 0.18, 0], [-s * 0.04, s * 0.14], [s * 0.2, -s * 0.14]], "#FFFFFF", s * 0.1);
  }

  const ICONS = {
    living: (ctx, s) => fitted(ctx, s, 262, 200, () => sofa(ctx, 262, 200, false)),
    kitchen: (ctx, s) => fitted(ctx, s, 120, 70, () => pot(ctx)),
    laundry: (ctx, s) => fitted(ctx, s, 170, 220, () => washer(ctx, 170, 220)),
    playroom: (ctx, s) => fitted(ctx, s, 180, 166, () => blockPile(ctx)),
    home: iconHome,
    replay: iconReplay,
    check: iconCheck,
    basket: (ctx, s) => fitted(ctx, s, 180, 124, () => {
      carryBasket(ctx, 176, 124, "back");
      carryBasket(ctx, 176, 124, "front");
    }, 42),
  };

  // A square picture, size CSS px, centered.
  function iconCanvas(name, size, density) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(size * density);
    canvas.height = Math.ceil(size * density);
    canvas.style.width = `${canvas.width / density}px`;
    canvas.style.height = `${canvas.height / density}px`;
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    ctx.setTransform(density, 0, 0, density, (size * density) / 2, (size * density) / 2);
    ICONS[name](ctx, size);
    return canvas;
  }

  // A small thing for a map badge, fitted into size CSS px.
  function itemIcon(id, size, density) {
    const thing = HouseGame.item(id);
    const [w, h] = thing.size.rest;
    const scale = (size * 0.8) / Math.max(w, h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(size * density);
    canvas.height = Math.ceil(size * density);
    canvas.style.width = `${canvas.width / density}px`;
    canvas.style.height = `${canvas.height / density}px`;
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    ctx.setTransform(density * scale, 0, 0, density * scale, (size * density) / 2, (size / 2 + (h * scale) / 2) * density);
    ITEM_ART[id](ctx, w, h, "rest");
    return canvas;
  }

  return {
    ROOM_STYLE,
    PART_SIZE,
    paintRoom,
    itemCanvas,
    silhouetteCanvas,
    partCanvas,
    iconCanvas,
    itemIcon,
    heart,
  };
})();
if (typeof module !== "undefined") module.exports = HouseArt;
