"use strict";

// The barnyard and the band share the same animals. Each animal is drawn
// around its tummy, with the ground 48 units below it.
const BarnArt = (() => {
  const { shape, oval, line, gradient, star } = PetArt;
  const { TAU, seeded } = PetKit;
  const ink = "#49354B";
  const milk = "#FFF9E9";
  const pink = "#FF9E9A";
  const yellow = "#FFCC4C";
  const charcoal = "#58465A";
  const mud = "#8C513B";

  function eye(c, x, y, blink) {
    if (blink) {
      c.beginPath();
      c.arc(x, y + 2, 5, Math.PI * 1.14, Math.PI * 1.86);
      c.strokeStyle = ink;
      c.lineWidth = 3;
      c.stroke();
    } else {
      oval(c, x, y, 5.3, 7, "#32243F");
      oval(c, x - 1.6, y - 3, 2.1, 2.5, "white");
    }
  }

  function cheeks(c, y, gap, p, color = "#F98587") {
    for (const sign of [-1, 1]) {
      oval(c, sign * (gap + 5), y + 10, 7, 4, color);
      eye(c, sign * gap, y, p.blink);
    }
  }

  function feet(c, fill, p, short = false) {
    for (const x of [-44, 16, -24, 35]) {
      const y = (short ? 42 : 49) + (x === -24 || x === 35 ? -4 : 0);
      const end = x + p.hop * (x < 0 ? -9 : 10);
      line(c, x, 14, end, y - 6, ink, 17);
      line(c, x, 14, end, y - 6, fill, 11);
      oval(c, end, y - 4, 8, 5, charcoal, 2);
    }
  }

  function snout(c, w, y, p) {
    if (p.mouth) {
      oval(c, 2, y + 12, 9, 8, "#8D405D", 2.5);
      oval(c, 2, y + 16, 5, 2.6, "#FA8794");
    }
    oval(c, 2, y, w, 13, gradient(c, y - 11, y + 11, "#FFB7AB", "#F8868F"), 3);
    for (const sign of [-1, 1]) oval(c, 2 + sign * w * 0.41, y, 2.8, 4.8, "#893F58", 0, ink, sign * 0.3);
    oval(c, -1, y - 8, 5, 2, "#FFE1CF");
  }

  function pig(c, p) {
    const blush = p.baby ? "#FFBCB7" : "#FFA2A3";
    c.save();
    c.translate(-54, -7);
    c.rotate(p.sway * 0.18 + p.hop * 0.65);
    const tail = "M0 3 C-15 0 -31 -20 -20 -21 C-8 -22 -18 8 -33 -9";
    shape(c, tail, null, 9);
    shape(c, tail, null, 4, blush);
    c.restore();
    feet(c, blush, p, true);
    oval(c, -9, 0, 57, 37, gradient(c, -35, 32, "#FFD3BC", blush, "#E7707B"), 3.6);
    oval(c, -29, -23, 16, 4, "#FFDAC5", 0, ink, -0.27);
    if (p.dirty) {
      shape(c, "M-61 0 Q-52 12 -42 4 T-24 8 Q-15 16 4 5 L30 25 Q-39 57 -61 0Z", mud);
      for (const [x, y, r] of [[-40,-14,7],[-29,-7,4],[-48,-5,3],[-8,-4,6]]) oval(c, x, y, r, r * 0.9, mud);
    }
    c.translate(35, -8 + p.sway * 2);
    c.rotate(p.sway * 0.05 - p.hop * 0.11);
    pigHead(c, p, blush);
  }

  function pigHead(c, p, blush) {
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      shape(c, "M11 -31 Q36 -54 44 -43 Q46 -25 29 -14Z", blush, 3.5);
      shape(c, "M20 -27 L39 -39 30 -20Z", "#E4707C");
      c.restore();
    }
    oval(c, 0, -1, 41, 35, gradient(c, -34, 30, "#FFD4BC", blush), 3.6);
    Festive.hat(c, 0, -30, 34, 0, 1, 3);
    if (p.dirty) {
      shape(c, "M-33 -18 Q-18 -36 0 -32 Q1 -23 -10 -23 T-33 -18", mud);
      oval(c, 30, 9, 5, 7, mud);
    }
    cheeks(c, -6, 19, p, "#EB727B");
    snout(c, 19, 11, p);
  }

  function cow(c, p) {
    c.save();
    c.translate(-52, -14);
    c.rotate(p.sway * 0.3);
    shape(c, "M0 0 Q-25 -4 -25 29", null, 5);
    shape(c, "M-25 24 Q-11 35 -28 43 Q-37 35 -25 24Z", charcoal, 2.5);
    c.restore();
    feet(c, milk, p);
    oval(c, -10, 27, 20, 12, pink, 3);
    oval(c, -10, -4, 57, 39, gradient(c, -21, 36, milk, "#E7CFBF"), 3.5);
    shape(c, "M-64 -18 C-56 -9 -53 -22 -40 -16 S-30 -35 -25 -41 Q-55 -38 -64 -18 M-9 32 C-27 27 -26 11 -13 9 S-1 -6 11 4 L24 24 Q11 33 -9 32Z", charcoal);
    shape(c, "M5 -36 Q-5 11 26 22 L42 7 28 -36Z", "#E25A49", 3);
    c.save();
    c.translate(21, 18);
    c.rotate(p.swing);
    oval(c, 0, 14, 4, 5, "#A0593E", 2);
    shape(c, "M-12 12 C-7 4 -11 -3 0 -4 C10 -3 7 4 12 12Z", yellow, 3);
    line(c, -3, 2, -4, 6, milk, 3);
    c.restore();
    c.translate(36, -21 + p.sway * 2);
    c.rotate(-p.swing * 0.24);
    cowHead(c, p);
  }

  function cowHead(c, p) {
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      shape(c, "M11 -29 Q21 -34 25 -47 Q36 -34 27 -22Z", "#FFD586", 3);
      shape(c, "M23 -20 Q43 -33 54 -19 Q43 0 27 -9Z", charcoal, 3);
      shape(c, "M30 -17 Q42 -24 48 -19 Q41 -10 30 -13Z", pink);
      c.restore();
    }
    oval(c, 0, 0, 35, 35, milk, 3.5);
    shape(c, "M-29 -18 Q-19 -36 -4 -33 Q3 -29 -3 -16 Q-14 6 -29 -18", "#82677A");
    shape(c, "M-12 -30 Q-15 -42 -2 -40 L-4 -44 Q12 -46 13 -31 L7 -25 5 -31 -1 -25Z", milk, 2.5);
    Festive.hat(c, 0, -33, 36, 0, -1, 3);
    cheeks(c, -4, 16, p);
    // Chewing, its muzzle goes round and round.
    const chew = p.chew || 0;
    c.translate(chew * 2.6, Math.abs(chew) * 1.6);
    if (p.hay) mouthful(c, p.hay, chew);
    snout(c, 29, 18, p);
  }

  // Hay sticking out from under the cow's muzzle: two stalks for each bite
  // still to come, the outer ones eaten first.
  const stalks = [[-7,45],[11,47],[-17,45],[21,44],[2,50],[-27,41],[31,40],[-37,35],[41,34],[-42,27]];
  function mouthful(c, bites, chew) {
    const left = stalks.slice(0, bites * 2);
    for (const [color, width] of [[ink, 8], [yellow, 4.4]]) {
      left.forEach(([x, y], i) => line(c, 2 + x * 0.3, 24, x + chew * (i % 2 ? 2 : -2), y, i % 3 === 1 && color !== ink ? "#FFE796" : color, width));
    }
  }

  // A loose armful of hay, standing on its foot.
  function hay(c) {
    const rand = seeded(9);
    // Stalks lying every way, long ones low and short ones on top.
    const heap = Array.from({ length: 30 }, (_, i) => {
      const up = i / 30;
      const x = (rand() - 0.5) * 44 * (1 - up * 0.8);
      const y = -5 - up * 27;
      const turn = (rand() - 0.5) * (1.1 + up * 1.5);
      const long = (15 - up * 3) * (0.8 + rand() * 0.4);
      return [x - Math.cos(turn) * long, Math.min(-3, y - Math.sin(turn) * long), x + Math.cos(turn) * long, Math.min(-3, y + Math.sin(turn) * long)];
    });
    for (const stalk of heap) line(c, ...stalk, ink, 9.5);
    heap.forEach((stalk, i) => {
      line(c, ...stalk, "#C9802B", 5.6);
      line(c, ...stalk, [yellow, "#FFE796", "#F7B742"][i % 3], 3.6);
    });
  }

  // Each lock has a fixed position on the sheep. Touches remove these
  // same locks, so a bare patch follows the clippers across the back.
  const locks = [
    [-54,-20],[-31,-32],[-7,-34],[16,-31],[32,-16],
    [-61,2],[-44,21],[-21,24],[4,23],[23,16],
    [-38,-5],[-16,-12],[5,-8],[-16,7],[8,6],
  ];

  function sheep(c, p) {
    c.scale(-1, 1);
    feet(c, charcoal, p);
    oval(c, -66, -2, 13, 12, milk, 3);
    oval(c, -14, -3, 51, 34, gradient(c, -25, 35, "#FFDFC2", "#E89886"), 3.5);
    for (const x of [-42, -27, -12]) {
      line(c, x, -7, x + 2, -10, "#C68672", 2);
      line(c, x + 5, 9, x + 7, 6, "#C68672", 2);
    }
    const wool = gradient(c, -30, 40, "#FFFCED", "#FFF9DC", "#E4CBBA");
    for (let layer = 0; layer < 2; layer++) {
      locks.forEach(([x,y], i) => {
        if (p.shorn?.has(i)) return;
        oval(c, x, y, 18, 18, wool, layer ? 0 : 6);
        if (layer && i % 2 === 0) {
          c.save();
          c.translate(x, y);
          shape(c, "M-8 -1 Q-1 7 6 -1", null, 2, "#E6CEB4");
          c.restore();
        }
      });
    }
    shape(c, "M15 1 Q35 13 52 4 L52 14 Q42 19 31 18 L19 33 6 29 20 15Z", "#39B9B9", 3);
    c.translate(38, -19 + 2 * p.sway);
    c.rotate(0.06 + p.sway * 0.07);
    sheepHead(c, p);
  }

  function sheepHead(c, p) {
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      shape(c, "M19 -15 Q49 -25 53 -8 Q39 6 24 -2Z", charcoal, 3);
      shape(c, "M29 -11 Q39 -16 48 -9 Q40 -3 29 -7Z", pink);
      c.restore();
    }
    oval(c, 0, 2, 32, 32, "#775664", 3.6);
    for (const sign of [-1, 1]) {
      oval(c, sign * 14, 1, 7, 8.5, milk);
      eye(c, sign * 14, 1, p.blink);
      oval(c, sign * 19, 11, 5, 3, pink);
    }
    oval(c, 0, 17, 15, 12, "#D8AB95");
    if (p.mouth) oval(c, 0, 20, 6, 6, ink);
    shape(c, "M-5 10 Q0 7 5 10 L0 14Z", ink, 1.6);
    shape(c, "M0 14 V19 Q-4 24 -8 19 M0 19 Q4 24 8 19", null, 2.4);
    shape(c, "M-29 -14 Q-38 -29 -23 -33 Q-15 -45 -3 -40 Q10 -49 21 -36 Q41 -33 30 -16 Q27 -9 15 -14 Q6 -6 -4 -13 Q-14 -6 -18 -14 Q-25 -10 -29 -14Z", milk, 3);
    shape(c, "M-11 -28 Q-9 -22 -2 -25 M11 -21 Q17 -18 20 -24", null, 2, "#DFC6B1");
    Festive.hat(c, 1, -37, 36, 0, -1, 3);
  }

  function clippers(c, on) {
    c.rotate(0.64);
    shape(c, "M-11 -9 L-15 -22 15 -22 11 -9Z", "#ABCEE0", 3);
    for (let x = -12; x <= 12; x += 6) line(c, x, -22, x, on ? -28 : -26, ink, 3);
    shape(c, "M-12 -12 H12 L8 21 Q0 31 -8 21Z", "#3FC5BE", 3);
    oval(c, 0, 2, 4.7, 6.5, on ? yellow : milk, 2.4);
    line(c, -5, 15, 5, 15, ink, 2);
  }

  function bird(c, p) {
    const duck = p.kind === "duck";
    const chick = p.baby;
    const white = duck ? milk : "#FFB048";
    const feathers = chick ? yellow : gradient(c, -18, 41, white, duck ? "#DFE8ED" : "#DF632B");
    const wing = chick ? "#FFE588" : duck ? "#CFE3EB" : "#F28C3F";
    if (!duck) {
      for (const x of [-18, 15]) {
        const tip = x + p.hop * (x < 0 ? -8 : 8);
        line(c, x, 25, tip, 44, ink, 8);
        line(c, x, 25, tip, 44, "#FF9D38", 4);
        line(c, tip - 8, 46, tip + 9, 46, ink, 8);
        line(c, tip - 8, 46, tip + 9, 46, "#FF9D38", 4);
      }
      c.scale(-1, 1);
    }
    c.translate(0, 2 + p.sway * 2);
    shape(c, "M-25 -11 Q-55 -33 -64 -30 Q-66 -22 -58 -13 L-70 -16 Q-70 12 -40 22Z",
      duck || chick ? feathers : "#79516B", 3.5);
    oval(c, -3, 5, 53, 34, feathers, 3.6);
    c.save();
    c.translate(-11, -5);
    c.rotate(p.swing * 0.56 + p.hop * 0.8);
    shape(c, "M7 6 Q-5 -9 -45 -3 Q-39 10 -32 11 L-36 13 Q-35 20 -23 20 Q-22 28 -5 26 Q13 24 7 6Z", wing, 3);
    shape(c, "M-21 7 Q-14 15 -9 10 M-31 5 L-27 8", null, 3, white);
    c.restore();
    c.translate(25, -19);
    c.rotate(p.swing * 0.16);
    birdHead(c, p, feathers);
  }

  function birdHead(c, p, feathers) {
    const duck = p.kind === "duck";
    const chick = p.baby;
    if (!duck && !chick) {
      shape(c, "M-17 -23 Q-34 -41 -14 -39 C-18 -60 8 -58 5 -41 C21 -54 32 -30 13 -21Z", "#F34E55", 3.5);
      oval(c, 10, 28, 10, 13, "#EF5552", 3);
    } else shape(c, "M-15 -24 Q-27 -38 -9 -32 Q-9 -42 5 -31 L9 -24", feathers, 3);
    oval(c, 0, 0, 32, 29, chick ? "#FFE06C" : duck ? milk : "#FFB048", 3.6);
    if (duck || chick) Festive.hat(c, -1, -24, 34, -0.08, -1, 3);
    cheeks(c, -2, 16, p);
    c.translate(4, 9);
    if (p.mouth) oval(c, 0, 11, 10, 7, "#AC4B45", 2.7);
    shape(c, duck ? "M-16 1 Q-15 -5 1 -6 Q12 -6 18 1 Q14 11 0 10 Q-16 10 -16 1Z" : "M-9 0 Q1 -8 12 0 L1 10Z", "#FF952F", 2.8);
    if (duck) shape(c, "M-12 2 Q1 6 15 2", null, 1.8, "#B85730");
  }

  function littleBird(c, duck, x, y, hop, blink) {
    c.save();
    c.translate(x, y - hop * 16);
    c.scale(0.36, 0.36);
    bird(c, { kind: duck ? "duck" : "hen", baby: true, mouth: hop > 0.5, swing: hop, sway: 0, hop, blink });
    c.restore();
  }

  function props(c, p) {
    if (p.kind === "cow") {
      c.translate(-51, 39);
      c.rotate(-0.07 * p.swing);
      shape(c, "M-20 -16 C-21 -44 21 -44 20 -16", null, 3);
      shape(c, "M-20 -17 L-15 12 Q0 20 15 12 L20 -17Z", "#88BAD1", 3);
      oval(c, 0, -17, 20, 7, p.milk === 3 ? "white" : "#467F9D", 3);
      if (p.milk) oval(c, 0, -13 - p.milk, 5 + p.milk * 4, 1 + p.milk, "white");
      for (let i = 1; i <= 3; i++) oval(c, (i - 2) * 9, 2, 3.7, 4, p.milk >= i ? "white" : "#4B87A8");
    } else if (p.kind === "hen") {
      c.translate(46, 42);
      oval(c, 0, 0, 38, 12, "#D68D35", 2.7);
      if (p.egg) {
        oval(c, 0, -13 - p.hop * 9, 12, 17, milk, 3);
        oval(c, -4, -20 - p.hop * 9, 3, 5, "white");
      } else if (p.chick) littleBird(c, false, 0, -17, p.hop, p.blink);
      shape(c, "M-37 -6 L-17 -2 -14 -9 2 -2 24 -10 20 -4 36 -5 Q27 18 -22 12Z", yellow, 2.6);
      shape(c, "M-20 4 L-11 6 M1 7 L12 4", null, 2, "#CE8435");
    } else if (p.kind === "duck") {
      littleBird(c, true, -58 + p.sway * 3, 27, p.hop, p.blink);
      littleBird(c, true, -14 + p.sway * 5, 42, p.hop, p.blink);
      if (!p.indoors) shape(c, "M-77 42 L-53 44 M-34 56 L-5 57 M18 41 Q31 45 53 40", null, 3, "#E0FDEA");
    }
  }

  function animal(c, p) {
    c.save();
    if (p.farm && (p.indoors || !["pig", "piglet", "duck"].includes(p.kind))) {
      oval(c, -3, 47, 71, 11, "#59865B55");
    }
    c.translate(0, -p.hop * 23 + p.dip * 15);
    c.rotate(p.tilt);
    c.scale(1, 1 + p.sway * 0.019 - p.dip * 0.18);
    if (p.kind === "pig" || p.kind === "piglet") pig(c, p);
    else if (p.kind === "cow") cow(c, p);
    else if (p.kind === "sheep") sheep(c, p);
    else bird(c, p);
    c.restore();
    if (p.farm) props(c, p);
  }

  function pool(c, water) {
    const edge = water ? "#5A9977" : "#995737";
    const fill = water ? ["#50B9D7", "#74DFE6"] : ["#784336", "#AE6948"];
    oval(c, 0, 0, 101, 35, gradient(c, -30, 32, ...fill), 5, edge);
    const glint = water ? "#D5F9ED" : "#E6945B";
    shape(c, "M-79 10 Q-63 20 -40 21 M-25 27 Q-9 29 1 26 M42 20 Q64 19 75 11 M71 -12 L78 -9", null, 3, glint);
    if (water) {
      for (let i = 0; i < 3; i++) {
        const x = 74 + i * 8;
        const y = [-40, -47, -32][i];
        line(c, x - 2, -13, x, y, "#47865C", 3);
        line(c, x, y, x + 2, y - 11, mud, 6);
      }
      oval(c, 62, 14, 17, 7, "#57AD6D", 2, "#378374");
      for (let i = -1; i <= 1; i++) oval(c, 62 + i * 5, 10, 4, 7, i ? pink : milk, 0, ink, i * 0.6);
    } else {
      for (const [x, y, r] of [[-72,19,5],[-81,29,3],[51,22,4],[69,34,5],[79,26,2],[-21,18,4]]) {
        oval(c, x, y, r, r * 0.82, "#79402E");
        oval(c, x - 1, y - 1, r / 2, r / 3, "#E49461");
      }
    }
  }

  function barn(c) {
    // Weather vane, silo, loft and open double doors.
    shape(c, "M46 0 V-71 A22 22 0 0 1 90 -71 V0Z", "#C2DDE0", 3.5);
    for (const y of [-56, -38, -20]) line(c, 48, y, 88, y, "#8BB6C4", 3);
    shape(c, "M43 -67 Q67 -118 93 -67Z", "#537893", 3.5);
    line(c, 0, -91, 0, -122, ink, 3);
    shape(c, "M-17 -113 L-11 -118 -11 -114 10 -114 15 -118 15 -109 10 -112 -11 -112 -11 -109Z", yellow, 2);
    shape(c, "M-64 -49 L-46 -80 0 -98 46 -80 64 -49 V0 H-64Z", "#E65246", 4);
    for (let x = -56; x < 65; x += 12) line(c, x, -44, x, -1, "#CA443D", 3);
    shape(c, "M-73 -47 L-51 -85 0 -105 51 -85 73 -47 63 -43 44 -76 0 -93 -44 -76 -63 -43Z", "#456582", 3.8);
    shape(c, "M-60 -44 L-43 -74 0 -90 43 -74 60 -44 M-64 -42 H64 M-60 -41 V0 M60 -41 V0", null, 5, milk);
    shape(c, "M-13 -73 H13 V-53 H-13Z M-28 0 V-37 H28 V0", "#783B40", 4.5, milk);
    shape(c, "M0 -72 V-54 M-12 -63 H12 M-26 -35 L26 0 M26 -35 L-26 0 M0 -35 V0", null, 3, milk);
    shape(c, "M-42 -43 L-45 -35 -54 -34 -48 -28 -49 -19 -42 -23 -35 -19 -36 -28 -30 -34 -39 -35Z", yellow);
  }

  // Coordinates relative to the middle of the double doors. Each stall
  // has a window at the same height, on either side of the hayloft.
  const stalls = [-350, -250, -150, 150, 250, 350];

  function stable(c, open, full) {
    const roof = "#456582";
    shape(c, "M-410 67 V-57 H410 V67Z", gradient(c, -57, 67, "#C93939", "#F36546"), 5);
    for (let x = -394; x < 400; x += 18) line(c, x, -52, x, 65, "#C83F38", 3);
    shape(c, "M-427 -53 L-400 -85 H400 L427 -53Z", roof, 5);
    for (let x = -390; x <= 390; x += 34) line(c, x, -80, x * 1.05, -58, "#658AA1", 4);
    line(c, -412, -48, 412, -48, milk, 7);
    line(c, -407, 64, 407, 64, milk, 5);
    for (const x of stalls) {
      c.save();
      c.translate(x, 0);
      shape(c, "M-41 34 V-20 Q-41 -40 -18 -40 H18 Q41 -40 41 -20 V34Z",
        gradient(c, -40, 34, "#603042", "#B35A35"), 6, milk);
      shape(c, "M-39 33 V21 L-24 25 -19 15 -7 25 5 19 13 26 31 16 28 24 39 21 V33Z", "#F7B742");
      line(c, -42, 35, 42, 35, "#9A3E37", 10);
      line(c, -42, 32, 42, 32, milk, 7);
      c.restore();
    }
    // A taller gambrel roof, heart-shaped loft light and sliding doors.
    shape(c, "M-100 69 V-58 L-73 -116 0 -145 73 -116 100 -58 V69Z", "#ED5343", 5);
    shape(c, "M-95 -48 V63 H95 V-48 M-95 -54 L-63 -111 0 -133 63 -111 95 -54Z", null, 7, milk);
    shape(c, "M-120 -55 L-82 -126 0 -158 82 -126 120 -55 105 -49 71 -114 0 -141 -71 -114 -105 -49Z", roof, 5);
    shape(c, "M0 -71 C-62 -101 -19 -131 0 -109 C19 -131 62 -101 0 -71Z",
      full ? "#FF7CA4" : yellow, 5, milk);
    for (const side of [-1, 1]) {
      Festive.lights(c, side * 410, -44, side * 112, -44, 5, 36, 7, side + 1);
      if (Festive.SNOW) Festive.cap(c, side < 0 ? [[-404, -86], [-108, -86]] : [[108, -86], [404, -86]], 13, 3);
      Festive.lights(c, side * 84, -62, side * 2, -138, -8, 30, 6, side + 2);
    }
    if (Festive.SNOW) Festive.cap(c, [[-117, -62], [-81, -127], [0, -157], [81, -127], [117, -62]], 14, 3);
    if (full) {
      star(c, -51, -87, 13, yellow, 2);
      star(c, 51, -87, 13, yellow, 2);
    }
    shape(c, "M-81 65 V-44 H81 V65Z", gradient(c, -44, 64, "#72323E", "#FFBA51", "#FFE989"), 6, milk);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.translate(open * 61, 0);
      c.beginPath();
      c.rect(-3, -47, 87 - open * 61, 114);
      c.clip();
      shape(c, "M0 -43 H80 V63 H0Z", "#C73639", 6, milk);
      shape(c, "M4 -38 L76 57 M4 57 L76 -38", null, 5, milk);
      Festive.wreath(c, 40, 6, 19, 2);
      oval(c, 11, 11, 5, 6, yellow, 3);
      c.restore();
    }
  }

  // The same faces as in the yard, peeking over the windowsills.
  function peek(c, p, rise) {
    c.save();
    c.beginPath();
    // Eating, the cow lifts its chin onto the sill, its hay hanging over.
    c.rect(-50, -60, 100, p.hay ? 112 : 88);
    c.clip();
    c.translate(0, 36 * (1 - rise) + p.sway * 1.5 - (p.hay ? 8 : 0));
    const scale = p.baby ? 0.72 : p.kind === "duck" || p.kind === "hen" ? 0.96 : 0.85;
    c.scale(scale, scale);
    if (p.kind === "cow") cowHead(c, p);
    else if (p.kind === "sheep") sheepHead(c, p);
    else if (p.kind === "pig" || p.baby) pigHead(c, p, p.baby ? "#FFBCB7" : "#FFA2A3");
    else birdHead(c, p, milk);
    c.restore();
  }

  // An apple tree, or in the snow a fir.
  function orchard(c, x, y, s, rand) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (Festive.SNOW) {
      line(c, 0, 0, 0, -20, "#8B5C3D", 9);
      for (const [top, w] of [[-50, 34], [-70, 27], [-90, 19]]) {
        shape(c, `M0 ${top} L${w} ${top + 38} Q0 ${top + 47} ${-w} ${top + 38}Z`, "#3E8A68");
        shape(c, `M0 ${top - 2} L${w * 0.62} ${top + 22} ${w * 0.3} ${top + 17} 0 ${top + 25} ${-w * 0.3} ${top + 17} ${-w * 0.62} ${top + 22}Z`, "#FBFDFF");
      }
      c.restore();
      return;
    }
    line(c, 0, 0, 0, -37, "#8B5C3D", 10);
    for (const [u,v,r] of [[-20,-37,23],[19,-38,24],[0,-55,29],[0,-33,26]]) {
      oval(c, u, v, r, r, v < -40 ? "#9ED052" : "#6EB254");
    }
    for (let i = 0; i < 7; i++) oval(c, rand() * 55 - 27, -30 - rand() * 30, 4, 4, "#F45E45");
    c.restore();
  }

  function landscape(c, w, h, horizon, concert = false) {
    const rand = seeded(114);
    c.lineCap = c.lineJoin = "round";
    c.fillStyle = gradient(c, 0, horizon, "#74D7F3", "#FFF2BE");
    c.fillRect(0, 0, w, h);
    const unit = Math.min(w / 315, horizon / 153);
    c.save();
    c.translate(w / 2, horizon);
    c.scale(unit, unit);
    const side = w / (2 * unit);
    const high = horizon / unit;
    oval(c, -side * 0.7, -high * 0.69, 22, 22, "#FFEF97", 5, "#FFE687");
    for (let x = -side + 5; x < side + 40; x += 167) {
      const y = -(0.63 + rand() * 0.24) * high;
      for (let i = 0; i < 4; i++) oval(c, x + 14 * i, y, 16, i === 2 ? 16 : 9, "#FFFBE2");
    }
    oval(c, side, 23, side * 1.46, 98, Festive.SNOW ? "#CADFF0" : "#79B998");
    oval(c, -side, 21, side * 1.51, 82, Festive.SNOW ? "#E6F0FA" : "#9FCD6A");
    for (let x = -side; x < side + 30; x += 39) {
      if (Math.abs(x) > 82) orchard(c, x, -16, 0.63 + rand() * 0.36, rand);
    }
    c.fillStyle = gradient(c, -29, (h - horizon) / unit, ...Festive.ground(["#AEDE73", "#C0E77B", "#86CC72"]));
    c.fillRect(-side, -22, 2 * side, (h - horizon) / unit + 23);
    if (concert) {
      c.save();
      c.translate(-6, -17);
      barn(c);
      if (Festive.SNOW) Festive.cap(c, [[-70, -53], [-49, -87], [0, -107], [49, -87], [70, -53]], 9, 2.5);
      Festive.wreath(c, 0, -20, 12, 2);
      c.restore();
    }
    for (const sign of [-1, 1]) {
      c.save();
      if (!concert) c.translate(0, -8);
      c.scale(sign, 1);
      for (const y of [-26,-11]) {
        line(c, 46, y + 3, side, y + 3, "#B5804E", 8);
        line(c, 46, y, side, y, "#FFE3A6", 8);
        if (Festive.SNOW) line(c, 46, y - 5, side, y - 5, "#FBFDFF", 5);
      }
      for (let x = 50; x < side; x += 54) {
        line(c, x, -31, x, 0, "#B5804E", 13);
        line(c, x - 1, -33, x - 1, -3, "#FFF3C2", 10);
        oval(c, x - 1, -26, 1.8, 1.8, "#956142");
        if (Festive.SNOW) oval(c, x - 1, -38, 8, 5, "#FBFDFF", 1, "#B9CADB");
      }
      c.restore();
    }
    c.restore();
    if (Festive.SNOW) Festive.drifts(c, w, horizon, h);
    const s = Math.min(w / 430, h / 510);
    for (let i = 0; i < (Festive.SNOW ? 40 : 94); i++) {
      c.save();
      c.translate(rand() * w, horizon + rand() * (h - horizon));
      c.scale(s, s);
      shape(c, "M-5 -4 L0 0 4 -5", null, 2.4, i % 3 ? "#82C669" : Festive.SNOW ? "#A9C6B4" : "#E4F7A3");
      if (i % 4 === 0 && !Festive.SNOW) {
        for (let j = 0; j < 5; j++) {
          oval(c, 0, -4, 2.7, 3.6, i % 8 ? milk : "#FF9A83");
          c.rotate(TAU / 5);
        }
        oval(c, 0, 0, 2.5, 2.5, yellow);
      }
      c.restore();
    }
  }

  function pasture(c, w, h, spots, horizon, tree) {
    landscape(c, w, h, horizon);
    Festive.tree(c, tree.x, tree.y, tree.h);
    if (Festive.SNOW) Festive.snowman(c, tree.snowman.x, tree.snowman.y, tree.snowman.h);
    for (const { x, y, s, kind } of spots) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      if (kind === "duck") {
        c.translate(0, 31);
        pool(c, true);
      } else if (kind === "pig") {
        const baby = spots.find((a) => a.kind === "piglet");
        const span = (baby.x - x) / s;
        c.translate(span / 2, 34);
        c.scale((span + 177) / 202, 1.35);
        pool(c, false);
      }
      c.restore();
    }
  }

  // When everyone is home, look back through the open doors at the yard.
  function inside(c, w, h, spots, horizon, s, tree) {
    const rand = seeded(42);
    c.fillStyle = gradient(c, horizon, h, "#CD8044", "#F2B561", "#D78E51");
    c.fillRect(0, 0, w, h);
    c.fillStyle = gradient(c, 0, horizon, "#83403A", "#AD553B", "#753C39");
    c.fillRect(0, 0, w, horizon);
    for (let x = 0; x <= w; x += 31*s) {
      line(c, x, 0, x, horizon, "#743934", 2*s);
      line(c, x + 3*s, 0, x + 3*s, horizon, "#C47243", 1.5*s);
      oval(c, x + 12*s, rand()*horizon, 2*s, 6*s, "#70353588");
    }
    for (const y of [0.11, 0.96]) {
      line(c, 0, horizon*y, w, horizon*y, "#5E3333", 18*s);
      line(c, 0, horizon*y - s, w, horizon*y - s, "#9B5338", 11*s);
    }
    // An open pair of red, cross-braced doors frames the way back out.
    c.save();
    c.translate(w/2, horizon);
    c.scale(s, s);
    shape(c, "M-74 0 V-138 H74 V0Z", gradient(c, -135, 0, "#63D4F6", "#FFF0B9"), 8, milk);
    // The sun, on the other side from the Christmas tree.
    oval(c, Festive.CHRISTMAS && tree.x > 0 ? -29 : 29, -93, 20, 20, "#FFE15F", 4, "#FFF7B4");
    shape(c, "M-73 -56 Q-17 -85 73 -41 V0 H-73Z", Festive.SNOW ? "#CADFF0" : "#76B76C");
    shape(c, "M-73 -38 Q14 -63 73 -59 V0 H-73Z", Festive.SNOW ? "#F4F9FE" : "#AADD65");
    shape(c, "M-37 0 Q-45 -21 13 -31 Q31 -36 0 -45 Q71 -38 24 -24 Q-10 -14 36 0Z", Festive.SNOW ? "#D5E3F0" : "#FFE4A0");
    Festive.tree(c, tree.x, tree.y, tree.h);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      shape(c, "M75 -137 H136 V0 H75Z", "#E65441", 6, milk);
      shape(c, "M77 -131 L134 -4 M134 -131 L77 -4", null, 5, milk);
      oval(c, 87, -64, 5, 6, yellow, 3);
      Festive.wreath(c, 106, -72, 22, 2.4);
      // Hay bales tied with twine.
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(178 + [0, 69, 26][i], i === 2 ? -50 : -14);
        c.rotate(i === 2 ? 0.06 : -0.03);
        shape(c, "M-33 14 V-15 Q-34 -21 -24 -21 H24 Q33 -22 33 -15 V18 H-33Z", yellow, 3);
        shape(c, "M-27 -12 H11 M-21 6 L27 2 M-14 12 H21", null, 3, "#DD8D34");
        shape(c, "M-18 -19 V17 M18 -19 V17", null, 4, "#AB6638");
        c.restore();
      }
      c.restore();
    }
    c.restore();
    // Warm string lights along the rafters and soft straw for each animal.
    const count = Math.ceil(w / (38*s));
    for (let i = 0; i < count; i++) {
      const x = w * (i + 0.5) / count, y = horizon * 0.11;
      oval(c, x, y, 11*s, 11*s, "#FFCB4955");
      oval(c, x, y, 5*s, 6*s, Festive.CHRISTMAS ? Festive.BULBS[i % 5] : "#FFF3A7", 1.5*s, "#B8672F");
    }
    for (let i = 0; i < 100; i++) {
      const x = rand()*w, y = horizon + rand()*(h-horizon);
      line(c, x, y, x + s*(4 + rand()*9), y + s*(rand()-0.5)*7, i%2 ? "#FCC976" : "#B6673999", 2*s);
    }
    for (const a of spots) {
      c.save();
      c.translate(a.x, a.y + 44*a.s);
      c.scale(a.s, a.s);
      oval(c, 0, 4, 93, 24, "#89472866");
      oval(c, 0, 0, 92, 22, "#FFD367", 3, "#AE6231");
      for (let i = 0; i < 46; i++) {
        const t = i * 2.4, r = Math.sqrt(rand());
        const x = 88*r*Math.cos(t), y = 21*r*Math.sin(t);
        line(c, x-7, y, x+7, y-rand()*9, i%2 ? "#FFF0A0" : "#EE9E39", 3.5);
      }
      c.restore();
    }
  }

  // A little outdoor concert. Repaint the scenery only on a verse
  // change or resize. The singer, notes and words move independently.
  function stage(c, w, h, stage, verse) {
    const { x, y, s } = stage;
    landscape(c, w, h, y + 1, true);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const side = w / (2 * s);
    const top = -y / s;
    const colors = ["#E95266", "#F7A239", "#38B6BE", "#A464C9", "#58AA6F"];
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      const string = new Path2D();
      string.moveTo(0, top + 5);
      string.quadraticCurveTo(side * 0.6, top + 123, side + 4, top + 41);
      shape(c, string, null, 2.6);
      const n = Math.max(6, Math.round(side / 21));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const tx = 1.2 * side * t * (1 - t) + (side + 4) * t * t;
        const ty = top + 5 + 236 * t - 200 * t * t;
        c.save();
        c.translate(tx, ty);
        c.rotate(Math.atan2(236 - 400 * t, (1.2 - 0.4 * t) * side));
        shape(c, "M-8 0 H8 L0 18Z", colors[(i + verse) % 5], 1.6);
        c.restore();
      }
      c.restore();
    }
    oval(c, 0, 76, 114, 18, "#40543655");
    shape(c, "M-106 45 V67 C-101 97 101 97 106 67 V45Z", colors[verse % 5], 3.5);
    oval(c, 0, 45, 106, 22, "#FFDE8A", 3.5);
    oval(c, 0, 46, 67, 10, "#C98D57");
    for (let i = -2; i <= 2; i++) star(c, i * 35, 76 - 1.35 * i * i, 6, milk);
    c.restore();
  }

  function medallion(c, kind, selected, queued) {
    oval(c, 0, 2, 50, 51, "#75474855");
    oval(c, 0, -2, 50, 50, selected ? "#FFE580" : "#FFFBE7", 4, queued ? "#2B7884" : ink);
    if (queued) oval(c, 0, -2, 44, 44, "#A5EEE2", 4, "#3AB6AD");
    c.save();
    c.scale(0.46, 0.46);
    animal(c, { kind, hop: 0, tilt: 0, dip: 0, swing: 0, sway: 0 });
    c.restore();
    if (queued) star(c, 31, -39, 17, yellow, 2.8);
  }

  return { animal, clippers, hay, locks, pasture, stable, stalls, peek, inside, stage, medallion };
})();
