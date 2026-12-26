"use strict";

// The palomino, rider and two places to play. The feet stand at y=0,
// facing right. A full stride returns each foot to its starting point.
const HorseArt = (() => {
  const { TAU, lerp, seeded, ellipse, blush, clamp } = PetKit;
  const ink = "#49354B";
  const cream = "#FFF4CF";
  const hair = "#633745";
  const gold = "#FFCB4A";
  const { shape, oval, line, gradient, star } = PetArt;
  // How far the body comes down when it lies in the shavings.
  const LIE_DOWN = 48;

  function tail(c, swish) {
    c.save();
    c.translate(-65, -92);
    c.rotate(swish);
    shape(c, "M4 9 C-18 6 -10 36 -19 60 Q-23 72 -31 76 L-29 66 Q-40 83 -54 72 Q-41 70 -44 53 C-47 35 -42 18 -35 9 Q-46 15 -48 24 C-51 2 -29 -18 -9 -12 Q5 -10 4 9Z",
      gradient(c, -10, 78, "#FFFAE0", "#FFE8AD", "#E6AA69"), 3.6);
    shape(c, "M-15 -3 Q-41 2 -39 42 Q-35 13 -15 -3 M-34 61 Q-21 45 -25 23 Q-27 45 -34 61", "#FFF8DE");
    shape(c, "M-42 68 C-25 54 -42 27 -16 6 M-28 61 Q-21 55 -20 34", null, 2, "#D89E62");
    c.restore();
  }

  function coatOf(c, down = 0) {
    return gradient(c, down - 120, down - 48, "#FFD07B", "#F1AA56", "#E89D50");
  }

  // Lying down, its legs fold under it. under: the outline, drawn before
  // the body so that the top of the leg runs into it.
  function foldedLeg(c, front, far, lie, under) {
    const hip = (front ? 1 : -1) * (far ? 37 : 49);
    const back = far ? 6 : 0;
    const joint = (x0, y0, x1, y1) => [hip + lerp(x0, x1, lie), lerp(y0, y1, lie) - back];
    const top = joint(0, -74, 0, -30);
    const knee = joint(front ? 2 : -6, -37, front ? 43 : -15, front ? -13 : -12);
    const heel = joint(front ? 6 : -8, -9, front ? 4 : 31, -7);
    const path = (...points) => {
      const one = new Path2D();
      points.forEach(([x, y], i) => (i ? one.lineTo(x, y) : one.moveTo(x, y)));
      return one;
    };
    c.save();
    c.lineCap = c.lineJoin = "round";
    const stroke = (one, width, color) => {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke(one);
    };
    const upper = path(top, knee);
    const lower = path(knee, heel);
    // The body's own colors, so that the leg grows out of it.
    const coat = far ? "#BA7248" : coatOf(c, lie * LIE_DOWN);
    if (under) stroke(upper, 27, ink);
    else {
      stroke(lower, 22, ink);
      stroke(lower, 14.5, coat);
      stroke(path([lerp(knee[0], heel[0], 0.68), lerp(knee[1], heel[1], 0.68)], heel), 14.5, far ? "#E8CAAC" : cream);
      stroke(upper, 19.5, coat);
      c.translate(...heel);
      c.rotate(Math.atan2(heel[1] - knee[1], heel[0] - knee[0]) - Math.PI / 2);
      shape(c, "M-9 0 Q0 3 9 0 L11 9 Q10 12 0 12 Q-10 12 -11 9Z", far ? ink : "#675068", 3);
    }
    c.restore();
  }

  function leg(c, front, far, phase, stride, bob, jump) {
    // The planted hoof travels backwards, then lifts, swings and lands.
    // At a trot, diagonally opposite hooves share the beat.
    const lift = Math.max(0, -Math.sin(phase)) * stride;
    const step = Math.cos(phase) * stride;
    const x = (front ? 1 : -1) * (far ? 37 : 49);
    const swing = 23 * step + (front ? (far ? -8 : 6) : (far ? 4 : -8));
    const heel = lerp(swing, front ? -10 : -25, jump);
    const knee = lerp(swing * 0.44 + (front ? 15 : -11) * lift + (front ? 2 : -6), front ? 20 : -32, jump);
    const bottom = -10 - lift * 21 - (far ? 5 : 0) - jump * (front ? 25 : 13);
    const bend = -37 + bob - lift * 8 - jump * 16;
    c.save();
    c.translate(x, 0);
    const top = -78 + bob;
    const outline = new Path2D();
    outline.moveTo(-17, top);
    outline.bezierCurveTo(-19, top + 23, knee - 9, bend - 12, knee - 9, bend);
    outline.quadraticCurveTo(knee - 9, bend + 6, heel - 8, bottom);
    outline.lineTo(heel + 8, bottom);
    outline.quadraticCurveTo(knee + 6, bend + 10, knee + 9, bend);
    outline.bezierCurveTo(knee + 9, bend - 10, 19, top + 22, 17, top);
    shape(c, outline, far ? "#BA7248" : gradient(c, -80, -13, "#F1AA56", "#D58945"), 3.5);
    c.save();
    c.clip(outline);
    c.translate(heel, bottom);
    shape(c, "M-25 -14 L-9 -16 -6 -12 -3 -14 1 -10 4 -12 9 -9 23 -14 V7 H-25Z", far ? "#E8CAAC" : cream);
    c.restore();
    c.translate(heel, bottom);
    c.rotate(-0.29 * lift + jump * 0.58);
    shape(c, "M-8 -2 Q-1 1 8 -3 Q14 3 14 7 Q12 10 2 10 L-6 10 Q-12 9 -8 -2Z", far ? ink : "#675068", 3);
    if (!far) shape(c, "M3 2 L7 1 10 5 5 6Z", "#AE8A8B");
    c.restore();
  }

  function saddle(c) {
    shape(c, "M-45 -110 Q-17 -103 22 -111 L32 -81 Q30 -68 20 -68 L-36 -68 Q-49 -68 -49 -80Z", "#38A4AD", 3.4);
    shape(c, "M-44 -90 L-44 -79 Q-44 -73 -36 -73 H19 Q26 -73 26 -80", null, 2.6, "#ACF2E1");
    star(c, -32, -84, 7.2, cream);
    shape(c, "M-38 -119 Q-27 -115 -11 -114 Q9 -112 15 -120 Q21 -126 26 -115 L24 -106 Q34 -92 19 -86 Q8 -82 4 -98 H-26 Q-43 -98 -43 -113 Q-43 -120 -38 -119Z", "#8F4A37", 3.4);
    shape(c, "M-38 -111 Q-30 -103 3 -105", null, 3, "#D58B58");
    shape(c, "M-7 -104 L-11 -57 0 -56 7 -105", "#854737", 2.6);
  }

  function girl(c, bounce, wind, blink) {
    c.save();
    c.translate(-24, -116 + bounce);
    // Jeans, a boot and a brass stirrup on the near side.
    shape(c, "M-12 -5 Q-20 10 -3 17 L10 22 5 36 22 40 Q35 20 23 11 L7 -4Z", "#5279B6", 3.3);
    shape(c, "M-7 8 L15 17", null, 2.5, "#8AB7D7");
    shape(c, "M4 27 L24 33 20 45 Q31 47 30 56 Q30 62 3 56 L-2 53Z", "#703F36", 3.2);
    shape(c, "M4 32 L21 37", null, 3.2, "#D89154");
    shape(c, "M1 42 L2 57 Q2 61 9 61 H22 Q27 60 25 53", null, 3, gold);
    c.rotate(0.04 + wind * 0.07);
    // Red riding jacket and its little gold buttons.
    shape(c, "M-9 -40 L10 -40 Q16 -35 18 -22 L21 0 Q14 6 -14 2 Q-22 -1 -19 -9 Q-20 -31 -9 -40Z", "#ED615A", 3.4);
    shape(c, "M-14 -29 Q-10 -14 -16 -5 Q-6 0 16 -3 L17 1 Q-4 6 -17 0Z", "#C43F4A");
    shape(c, "M6 -36 Q13 -20 11 -3", null, 2, "#AD3B4B");
    oval(c, 8, -12, 2, 2, gold);
    // A ponytail follows a beat behind the helmet.
    c.save();
    c.translate(-24, -65);
    c.rotate(0.18 + wind * 0.57);
    shape(c, "M4 0 C-9 -12 -27 -3 -26 12 Q-26 27 -37 31 Q-21 39 -11 24 L-13 31 C3 24 -8 13 4 6Z", hair, 3.3);
    shape(c, "M-23 21 Q-20 1 -10 4", null, 3, "#A96353");
    oval(c, -2, 1, 5, 8, "#FF8180", 2);
    c.restore();
    oval(c, 1, -62, 28, 30, hair, 3.2);
    shape(c, "M-16 -64 Q-10 -60 -7 -75 Q6 -65 24 -70 C30 -58 27 -36 8 -35 Q-14 -34 -18 -49 C-29 -49 -28 -63 -16 -59Z", "#FFCA99", 2.8);
    blush(c, 0, -46, 8, 5, "247, 104, 104", 0.64);
    if (blink) shape(c, "M1 -53 Q6 -49 10 -54 M18 -54 Q21 -51 24 -55", null, 2.4);
    else {
      oval(c, 6, -54, 3.5, 4.6, ink);
      oval(c, 21, -55, 2.8, 4.1, ink);
      oval(c, 7, -56, 1.2, 1.3, "white");
      oval(c, 22, -56, 1, 1, "white");
    }
    shape(c, "M10 -45 Q14 -40 19 -46", null, 2.3);
    shape(c, "M-16 -59 Q-11 -37 1 -35", null, 3);
    // Helmet, sun visor, trim and star.
    shape(c, "M-31 -60 C-44 -103 17 -115 31 -79 L32 -70 Q1 -76 -22 -59Z", "#296D86", 3.6);
    shape(c, "M-24 -77 Q-17 -95 2 -94 Q-19 -85 -14 -72Z", "#53B4BB");
    shape(c, "M-31 -65 Q-7 -79 31 -75", null, 3.5, "#78D9CE");
    shape(c, "M-12 -68 Q6 -79 33 -76 Q44 -74 38 -69 L19 -68 Q2 -71 -12 -64Z", "#374966", 2.5);
    star(c, 12, -86, 7.5, gold);
    // Arm forward to the reins.
    shape(c, "M-8 -30 Q-19 -26 -8 -12 Q-4 -6 8 -9 L28 -15 24 -26 5 -23 0 -29", "#FA7668", 3);
    oval(c, 27, -21, 6, 6, "#573F51", 2);
    c.restore();
  }

  function ear(c, x, y, angle, far) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    shape(c, "M-7 1 Q-14 -12 -4 -27 Q-1 -33 4 -26 Q14 -10 7 3", far ? "#C88751" : "#F8BD69", 3.6);
    shape(c, "M-4 -4 Q-6 -13 -1 -21 Q5 -12 3 -3Z", "#E68572");
    c.restore();
  }

  function head(c, pose) {
    // The cheek and jaw overlap the neck. Ears rotate independently.
    const { ears, blink, chew, rider } = pose;
    c.save();
    const reach = neck(pose);
    c.translate(61 + 35 * reach, -134 + 44 * reach);
    c.rotate(headAngle(pose));
    ear(c, 12, -23, ears === "rest" ? -1 : 0.46, true);
    shape(c, "M-27 -1 C-24 -41 22 -48 38 -17 Q44 -5 54 5 C82 37 49 61 17 39 Q6 29 -7 27 Q-29 23 -27 -1Z",
      gradient(c, -33, 44, "#FFD189", "#F4AC59", "#D88B4C"), 3.8);
    // A wavy pale blaze runs from the forelock into the soft muzzle.
    shape(c, "M15 -29 Q26 -30 34 -17 L35 -9 Q37 1 50 11 L38 20 Q33 11 30 10 L31 6 Q21 -1 22 -13Z", "#FFF6DF");
    ear(c, -19, -20, (ears === "rest" ? -1.18 : ears === "listen" ? -0.82 : 0.08) + pose.flick, false);
    shape(c, "M-13 -19 Q0 -44 24 -34 C38 -31 35 -20 48 -17 Q34 -10 20 -20 L25 -14 Q11 -10 4 -23 Q-2 -15 -17 -12Z", cream, 3.2);
    shape(c, "M-4 -24 Q11 -36 29 -24 Q12 -31 -4 -24", "#E7BF81");
    Festive.hat(c, 1, -31, 42, 0.12, -1, 3.2);
    // Muzzle, nostrils and lip.
    c.save();
    c.translate(0, chew * 2);
    shape(c, "M21 22 C24 10 47 0 56 8 C77 25 61 51 39 47 Q15 44 21 22Z", "#F5B796", 3.2);
    shape(c, "M25 33 Q45 48 62 29 Q59 46 43 46 Q29 46 25 33", "#E79281");
    oval(c, 42, 20, 4.5, 5.5, "#734656", 0, ink, -0.42);
    oval(c, 57, 16, 2.8, 4.2, "#734656", 0, ink, -0.55);
    shape(c, "M33 30 Q38 37 47 33", null, 2.8);
    c.restore();
    blush(c, -2, 15, 14, 9, "234, 103, 83", 0.65);
    if (blink) shape(c, "M-5 1 Q4 10 14 0", null, 3.8);
    else {
      oval(c, 5, -1, 10, 12, "#FFF9E8", 2.4, ink, -0.2);
      oval(c, 7, -1, 8.5, 11, "#3C2940");
      oval(c, 8, 4, 5, 4.5, "#804633");
      oval(c, 5, -4, 3.7, 4, "white");
      oval(c, 11, 1, 1.6, 1.6, "white");
      shape(c, "M-4 -7 Q-7 -7 -9 -10", null, 2.5);
    }
    shape(c, "M-8 -14 Q0 -20 7 -16", null, 2.2, "#8C5039");
    if (rider) {
      shape(c, "M-12 -20 L-10 9 19 31 Q31 11 54 6", null, 8);
      shape(c, "M-12 -20 L-10 9 19 31 Q31 11 54 6", null, 4, "#AE6450");
      oval(c, 18, 31, 5, 5, gold, 2);
      oval(c, -10, 9, 3.4, 3.4, gold, 1.5);
    }
    c.restore();
  }

  function carrot(c, left) {
    c.save();
    c.rotate(-1.15);
    c.scale(left, 1);
    shape(c, "M-36 -5 Q-56 -25 -59 -13 L-50 -5 Q-73 -7 -63 3 L-50 4 Q-60 14 -52 16 L-34 6Z", "#74BF58", 2.6);
    shape(c, "M-37 -9 L0 0 -37 9 Q-48 1 -37 -9Z", "#FC842B", 2.5);
    shape(c, "M-34 -7 L-32 -1 M-23 5 L-23 2", null, 2, "#C84E2E");
    c.restore();
  }

  const spectrum = ["#FF8388", "#FFAA59", "#FFDC68", "#78E3AD", "#60C5FF", "#BE98EC"];

  // How far the neck stretches down: 1 to drink, less to lay the chin on
  // the ground once the body is down.
  function neck(p) {
    return Math.max(p.drink, (p.rest || 0) * 0.74);
  }

  function headAngle(p) {
    return p.breath * 0.024 + Math.sin(p.phase * 2) * p.stride * (1 - p.jump) * 0.055 + p.dip * 0.32 - p.lift * 0.16 + (p.rest || 0) * 0.1
      + p.drink * (0.55 + Math.sin(p.sip * TAU) * 0.065) - p.jump * 0.11;
  }

  function horse(c, p) {
    const { phase, rider, breath, chew, jump, lie = 0 } = p;
    const drink = neck(p);
    const stride = p.stride * (1 - jump);
    const bob = -(Math.sin(phase) ** 2) * stride * 5 + lie * LIE_DOWN;
    const wind = stride * (0.84 + Math.cos(phase * 2) * 0.16) + jump;
    const far = phase + Math.PI;
    if (p.rainbow) {
      spectrum.forEach((color, i) => {
        const y = -85 + i * 6;
        const ribbon = new Path2D();
        ribbon.moveTo(-70, y);
        ribbon.bezierCurveTo(-120, y - 14, -120, y + 25, -151, y + 11 * Math.cos(phase + i * 0.3));
        shape(c, ribbon, null, 7, color);
      });
    }
    const near = (under) => [false, true].forEach((front) => foldedLeg(c, front, false, lie, under));
    // Asleep, its sides rise and fall.
    if (lie) c.scale(1, 1 + breath * 0.012 * lie);
    if (lie) for (const front of [false, true]) for (const under of [true, false]) foldedLeg(c, front, true, lie, under);
    else {
      leg(c, false, true, phase, stride, bob, jump);
      leg(c, true, true, far, stride, bob, jump);
    }
    c.save();
    c.translate(0, bob);
    tail(c, p.swish + wind * 0.47 + p.lift * 0.4 + lie * 0.72);
    c.restore();
    if (lie) near(true);
    else {
      leg(c, false, false, far, stride, bob, jump);
      leg(c, true, false, phase, stride, bob, jump);
    }
    c.save();
    c.translate(0, bob);
    const coat = coatOf(c);
    // A single unbroken silhouette from rump to poll to chest. Leave the
    // outline open wherever the near legs and the jaw meet it.
    const back = new Path2D("M-66 -66 C-87 -98 -70 -122 -41 -116 Q-6 -108 10 -115");
    back.bezierCurveTo(23 + 18 * drink, -131 + 24 * drink, 21 + 40 * drink, -158 + 33 * drink,
      56 + 35 * drink, -161 + 44 * drink);
    const coatPath = new Path2D(back);
    coatPath.lineTo(71 + 25 * drink, -122 + 40 * drink);
    const chest = new Path2D("M35 -58 Q7 -46 -35 -58");
    chest.moveTo(68 + 25 * drink, -117 + 42 * drink);
    for (const path of [coatPath, chest]) {
      path.quadraticCurveTo(67 + 21 * drink, -109 + 30 * drink, 68, -81);
      path.quadraticCurveTo(68, -73, 65, -67);
    }
    coatPath.quadraticCurveTo(49, -73, 35, -58);
    coatPath.quadraticCurveTo(7, -46, -35, -58);
    coatPath.quadraticCurveTo(-50, -73, -66, -66);
    shape(c, coatPath, coat);
    shape(c, back, null, 3.8);
    shape(c, chest, null, 3.8);
    shape(c, "M-37 -71 Q-28 -53 33 -64 Q8 -50 -32 -60Z", "#FFCD86");
    shape(c, "M-37 -88 Q-25 -78 -33 -54 Q-31 -76 -37 -88 M39 -85 Q27 -65 40 -55 Q31 -67 39 -85", "#B97244");
    shape(c, "M-67 -94 Q-60 -115 -35 -108 Q-57 -107 -67 -94Z", "#FFDD91");
    for (const [x, y, r] of [[-57, -94, 4], [-48, -99, 2.4], [-54, -86, 2.5], [-63, -86, 1.6], [-47, -90, 1.5]]) {
      oval(c, x, y, r, r * 0.75, "#FFE2A0");
    }
    if (p.dust) {
      c.save();
      c.globalAlpha = p.dust;
      for (const [x, y, r] of [[-62,-83,6],[-55,-72,3],[-43,-76,4],[12,-83,6],[23,-74,3],[-1,-89,3]]) {
        PetKit.blob(c, x, y, r, r * 0.8, -0.2, x);
        c.fillStyle = "#AB613C";
        c.fill();
      }
      c.restore();
    }
    if (lie) {
      c.save();
      c.translate(0, -bob);
      near(false);
      c.restore();
      // The curve of its haunch.
      c.globalAlpha = lie;
      shape(c, "M-20 -66 C-16 -82 -29 -96 -48 -92", null, 3, "#B97244");
      c.globalAlpha = 1;
    }
    if (rider) {
      saddle(c);
      girl(c, -3 * stride * Math.sin(phase * 2), wind + 1.9 * jump, p.girlBlink);
    }
    c.save();
    c.translate(0, breath * 1.2);
    // Long, swept flaxen locks along the crest.
    c.save();
    c.translate(9, -115);
    c.rotate(0.81 * drink);
    c.scale(1 + 0.29 * drink, 1 + 0.13 * drink);
    c.translate(-9, 115);
    shape(c, "M51 -157 Q25 -172 12 -144 C6 -131 14 -116 -4 -110 Q12 -103 18 -117 L15 -101 Q14 -92 8 -89 C29 -88 30 -107 33 -119 Q37 -108 33 -100 Q48 -106 44 -132 L55 -151Z",
      gradient(c, -160, -85, "#FFFBDF", "#FFEDBB", "#F3C681"), 3.4);
    shape(c, "M19 -102 C27 -116 13 -143 34 -150 M12 -119 Q17 -125 16 -138", null, 2.2, "#DFAC66");
    c.restore();
    // During a drink the head has its own layer above the water.
    if (!p.drink) head(c, p);
    if (p.carrot) {
      c.save();
      c.translate(61, -134);
      c.rotate(headAngle(p));
      c.translate(40, 33 + 2 * chew);
      carrot(c, p.carrot);
      c.restore();
    }
    if (rider) {
      const nod = headAngle(p);
      const endX = 61 + 18 * Math.cos(nod) - 31 * Math.sin(nod);
      const endY = -134 + 18 * Math.sin(nod) + 31 * Math.cos(nod);
      const reins = new Path2D();
      reins.moveTo(5, -136);
      reins.quadraticCurveTo(42, -73, endX, endY);
      shape(c, reins, null, 4);
      shape(c, reins, null, 1.7, "#CD8262");
      oval(c, 5, -136 - 3 * stride * Math.sin(phase * 2), 6, 6, "#573F51", 2);
    }
    c.restore();
    c.restore();
  }

  // Through the stable door and beyond the riding ring, the same hills.
  // The rail is at y=300. Scaling to the horizon keeps the details round
  // on a wide phone as well as the upright tablet.
  function hills(c, w, outside) {
    c.fillStyle = gradient(c, 0, 260, "#74CCEB", "#B3E7F0", "#FFF1C5");
    c.fillRect(0, 0, w, 300);
    const rand = seeded(821);
    const sun = outside ? w * 0.77 : w / 2 + 61;
    blush(c, sun, 95, 80, 80, "255, 241, 169", 0.9);
    oval(c, sun, 95, 28, 28, "#FFF5B5");
    for (let i = -1; i <= w / 390; i++) {
      const x = w / 2 - 130 + i * 380;
      const y = 82 + rand() * 38;
      for (const [dx, dy, r] of [[-27,0,21],[1,-9,28],[31,0,18],[0,6,49]]) {
        oval(c, x + dx, y + dy, r, r === 49 ? 9 : r * 0.76, "#F9FEFC");
      }
    }
    for (let x = -120; x < w + 150; x += 145) {
      c.save();
      c.translate(x, 113 + rand() * 50);
      shape(c, "M-175 134 L-12 7 Q0 -5 9 5 L162 134Z", "#8CB8C7");
      shape(c, "M0 1 L162 134 H49Z", "#76A6BA");
      shape(c, "M-57 44 L-12 7 Q0 -5 9 5 L61 49 25 37 13 46 -6 29 -24 44 -33 36Z", "#F4FCFF");
      c.restore();
    }
    for (let i = 0; i < 2; i++) {
      for (let x = -100; x < w + 200; x += 300) {
        oval(c, x, 273 + 19 * i, 250, 96 - 10 * i, Festive.SNOW ? (i ? "#EDF5FC" : "#D3E4F2") : i ? "#82BB83" : "#95CBAC");
      }
    }
    for (let x = 0; x < w + 24; x += 13 + rand() * 39) {
      c.save();
      c.translate(x, 220 + rand() * 28);
      const size = 0.38 + rand() * 0.95;
      c.scale(size, size);
      shape(c, "M-3 0 V-18 H3 V0Z", "#846449");
      shape(c, "M0 -76 L-14 -49 -8 -49 -21 -30 -13 -30 -25 -10 Q0 -5 25 -10 L13 -30 21 -30 8 -49 14 -49Z", rand() < 0.5 ? "#488E7A" : "#398377");
      shape(c, "M0 -76 L-14 -49 -8 -49 -21 -30 -13 -30 -25 -10 -4 -13Z", "#62A983");
      if (Festive.SNOW) shape(c, "M0 -78 L-15 -49 -6 -55 0 -49 7 -55 15 -49Z M-12 -44 L-22 -30 -13 -34 -4 -29 5 -34 14 -29 22 -30 12 -44 5 -39 -4 -43Z", "#FBFDFF");
      c.restore();
    }
    if (outside) {
      c.save();
      c.translate(w * 0.17, 225);
      shape(c, "M-60 0 V-58 L-29 -95 1 -109 66 -55 V0Z", "#CA5345", 4, "#844449");
      shape(c, "M-60 -56 L-29 -95 1 -109 33 -95 66 -56", null, 13, "#88434A");
      shape(c, "M-60 -56 L-29 -95 1 -109 33 -95 66 -56", null, 6, "#FFF5D9");
      shape(c, "M-25 0 V-48 H25 V0Z", "#A73E37", 4, cream);
      shape(c, "M-23 -45 L22 -2 M23 -45 L-22 -2 M-11 -80 H11 V-61 H-11Z", null, 4, cream);
      c.restore();
    }
    c.fillStyle = Festive.SNOW ? "#F4F9FE" : "#AFD776";
    c.fillRect(0, 240, w, 60);
    if (outside && Festive.SNOW) {
      const x = w * 0.17;
      Festive.cap(c, [[x - 66, 162], [x - 31, 126], [x + 1, 111], [x + 36, 126], [x + 73, 164]], 11, 2.5);
      Festive.snowman(c, w * 0.36, 262, 92);
    }
    if (outside) Festive.tree(c, w * 0.62, 262, 112);
  }

  // The open half door's left side, in units of the horizon (300 high).
  const doorway = (w) => (w - Math.min(346, w * 0.56)) / 2;

  function stable(c, w) {
    const wood = "#935346";
    const x = doorway(w);
    // Slatted warm timber on both sides of the open half door.
    const rand = seeded(113);
    for (const side of [1, -1]) {
      c.save();
      if (side < 0) { c.translate(w, 0); c.scale(-1, 1); }
      for (let i = 0; i < x; i += 40) {
        c.fillStyle = rand() > 0.4 ? "#BE7050" : "#C77D56";
        c.fillRect(i, 0, Math.min(40, x - i), 290);
        line(c, i, 0, i, 289, "#A95C47", 3);
        line(c, i + 3, 0, i + 3, 289, "#DB905D", 2);
        if (x - i > 30) {
          const y = 70 + rand() * 80;
          oval(c, i + 18, y, 5, 10, "#B46A4A", 2, "#D78759", -0.1);
          line(c, i + 28, y, i + 28, y + 23, "#B56B4C", 2);
        }
      }
      line(c, x, 0, x, 292, wood, 30);
      line(c, x, 0, x, 290, "#EEAE6B", 21);
      line(c, x + 7, 0, x + 7, 290, "#FFD18C", 4);
      if (x > 74) {
        c.save();
        c.translate(x - 55, 127);
        shape(c, "M-14 -13 C-42 39 42 39 14 -13", null, 15, "#824742");
        shape(c, "M-14 -13 C-42 39 42 39 14 -13", null, 9, "#F7BD60");
        for (const i of [-1, 1]) for (const j of [-7, 6, 15]) oval(c, i * (j === 15 ? 11 : 17), j, 1.8, 1.8, wood);
        c.restore();
      }
      c.restore();
    }
    c.fillStyle = "#CF8551";
    c.fillRect(0, 222, w, 78);
    for (const y of [224, 250, 276]) {
      line(c, 0, y, w, y, "#A66248", 5);
      line(c, 0, y + 4, w, y + 4, "#EAAC6F", 4);
    }
    frontOf(c, w);
    for (const side of [x - 55, w - x + 55]) if (x > 74) Festive.bow(c, side, 110, 19, 2.6);
  }

  // The rails and the garland, which are nearer than the view: drawn again
  // over the snow falling outside.
  function frontOf(c, w) {
    const wood = "#935346";
    const x = doorway(w);
    const rand = seeded(57);
    for (const y of [175, 211]) {
      line(c, 0, y, w, y, "#5F5966", 14);
      line(c, 0, y - 1, w, y - 1, "#9695A0", 9);
      line(c, 0, y - 4, w, y - 4, "#D9D9CC", 2.3);
    }
    for (const pos of [x, w - x]) {
      line(c, pos, 175, pos, 287, "#5F5966", 17);
      line(c, pos - 1, 175, pos - 1, 287, "#ADABAE", 10);
      for (const y of [176, 211]) oval(c, pos, y, 3.8, 3.8, "#F1DEC1", 1.7, "#67566A");
    }
    line(c, 0, 9, w, 9, wood, 30);
    line(c, 0, 9, w, 9, "#D68B52", 19);
    if (!Festive.CHRISTMAS) return;
    // Scalloped evergreen garland and the colored bulbs on the gate.
    const spans = Math.max(2, Math.round(w / 245));
    const gap = w / spans;
    const sag = (u) => 16 + 31 * Math.sin(u * Math.PI);
    const lights = ["#EF515A", "#FFC742", "#44BC97", "#6CAAFD", "#FD8A42"];
    for (let i = 0; i < spans; i++) {
      for (let j = 0; j < gap; j += 5) {
        const px = i * gap + j;
        const py = sag(j / gap);
        oval(c, px, py, 9, 11, "#28615B");
        oval(c, px, py - 4, 4, 10, rand() < 0.5 ? "#42865E" : "#51916B", 0, ink, rand() - 0.3);
      }
      for (let j = 0; j < 5; j++) {
        const u = (j + 0.5) / 5;
        const px = (u + i) * gap;
        const py = sag(u) + 20;
        const color = lights[(i + j) % lights.length];
        blush(c, px, py, 22, 25, "255, 230, 132", 0.48);
        line(c, px, py - 13, px, py - 6, "#374F51", 6);
        oval(c, px, py, 6.5, 9, color, 1.6, "#634555");
        oval(c, px - 2, py - 2, 2, 3.7, "#FFF8D6");
      }
    }
  }

  // Where it snows, on the stage: past the half door, or everywhere on a
  // ride. And the Christmas tree in the stall's corner.
  function festive(width, height, horizon, riding) {
    if (riding) return {};
    const unit = horizon / 300;
    const w = width / unit;
    const x = doorway(w) + 15;
    return {
      snow: { x: x * unit, y: 19 * unit, w: (w - 2 * x) * unit, h: 203 * unit, scale: clamp(unit, 0.6, 1), slow: 1.2, over: (c) => {
        c.scale(unit, unit);
        frontOf(c, w);
      } },
      trees: [corner(width, height, horizon)],
    };
  }

  function corner(width, height, horizon) {
    const h = Math.min(horizon * 0.8, width * 0.38);
    return { x: Math.max(h * 0.42, width * 0.1), y: horizon + height * 0.025, h };
  }

  function paint(c, width, height, horizon, riding, rainbow) {
    c.save();
    const unit = horizon / 300;
    const w = width / unit;
    c.scale(unit, unit);
    hills(c, w, riding);
    if (riding) {
      if (rainbow) {
        const r = Math.min(w * 0.41, 185);
        spectrum.forEach((color, i) => {
          c.beginPath();
          c.arc(w / 2, 220, r * (1 - i * 0.063), Math.PI, TAU);
          c.strokeStyle = color;
          c.lineWidth = r * 0.068;
          c.stroke();
        });
      }
      for (const y of [214, 260]) {
        line(c, 0, y, w, y, "#AE775B", 25);
        line(c, 0, y - 3, w, y - 3, cream, 19);
      }
      for (let x = 35; x < w; x += 137) {
        line(c, x, 201, x, 298, "#B88464", 28);
        line(c, x - 2, 199, x - 2, 298, "#FFF6DA", 23);
        for (const y of [212, 259]) oval(c, x, y, 3.7, 3.7, "#CC9864");
      }
    } else stable(c, w);
    c.restore();
    c.save();
    const rand = seeded(418);
    const snowy = riding && Festive.SNOW;
    const floor = gradient(c, horizon, height, ...(riding
      ? Festive.ground(["#9DD96C", "#BCE983", "#A8D979"]) : ["#E6AF6A", "#FFDA91", "#FFE4A4", "#F7C980"]));
    c.fillStyle = floor;
    c.fillRect(0, horizon, width, height - horizon);
    const scale = clamp(Math.min(width, height) / 410, 0.54, 1.8);
    // Little shavings banked along the bottom of the gate.
    for (let x = -8; x < width + 10; x += 14 * scale) {
      oval(c, x, horizon, (14 + rand() * 13) * scale, (3 + rand() * 8) * scale, snowy ? "#EAF3FB" : riding ? "#9DD96C" : "#E6AF6A");
    }
    if (snowy) Festive.drifts(c, width, horizon, height);
    const spacing = (riding ? 1120 : 660) * scale * scale;
    for (let i = 0; i < width * (height - horizon) / spacing; i++) {
      const x = rand() * width;
      const y = horizon + (height - horizon) * rand();
      const color = rand() < 0.5 ? (riding ? "#86C564" : "#EDA957") : (riding ? "#E5F69A" : "#FFF2BD");
      c.globalAlpha = 0.43 + rand() * 0.36;
      if (riding) {
        for (let j = -1; j < 2; j++) line(c, x, y, x + j * scale * 4, y - (2 + rand() * 4) * scale, color, scale * 2);
      } else {
        line(c, x, y, x + (rand() * 7 + 3) * scale, y + (rand() - 0.5) * scale * 7, color, (1 + rand() * 2) * scale);
      }
    }
    if (!riding) {
      c.globalAlpha = 1;
      const { x, y, h } = corner(width, height, horizon);
      Festive.tree(c, x, y, h, { indoors: true });
    }
    // Small patches of wildflowers at the edge leave a clear riding path.
    if (riding && !snowy) {
      c.globalAlpha = 1;
      const ground = height - horizon;
      for (const side of [-1, 1]) {
        for (const fraction of [0.16, 0.5, 0.86]) {
          const cx = width * (0.5 + side * (0.42 + rand() * 0.05));
          const cy = horizon + ground * (fraction + (rand() - 0.5) * 0.1);
          for (let j = 0; j < 3; j++) {
            const x = cx + (rand() - 0.5) * 34 * scale;
            const y = cy + (rand() - 0.5) * 23 * scale;
            const color = j === 1 ? "#FFAAA1" : "#FFFFE7";
            oval(c, x, y + 6 * scale, 7 * scale, 2.4 * scale, "#76B960", 0, ink, -0.3);
            for (let k = 0; k < 5; k++) {
              const a = k * TAU / 5;
              oval(c, x + 3 * scale * Math.cos(a), y + 3 * scale * Math.sin(a), 2.4 * scale, 2.4 * scale, color);
            }
            oval(c, x, y, 2.3 * scale, 2.3 * scale, "#FFB63D");
          }
        }
      }
    }
    c.restore();
  }

  // Props use their own local coordinates. The pile's centre is also
  // where the fork meets the floor and where the shavings land.
  function pile(c, covered) {
    oval(c, 0, 13, 33, 9, "#92552D40");
    for (const [x, y, r] of [[-15,0,12],[13,-1,13],[-1,-10,12],[-7,6,12],[16,7,10]]) {
      oval(c, x, y, r, r * 0.86, "#93502E", 2.7, "#562F39");
      oval(c, x - 3, y - r * 0.36, r * 0.4, r * 0.2, "#CA8050", 0, ink, -0.25);
    }
    if (!covered) return;
    shape(c, "M-33 6 L-35 0 -27 -3 Q-30 -14 -18 -15 L-22 -21 -10 -20 Q-2 -31 8 -22 L16 -25 17 -18 Q27 -16 27 -10 L33 -8 30 -4 37 1 28 7 28 12 14 9 11 16 2 11 -11 17 -14 12 -28 14 -24 9Z", "#FFDA80", 3, "#996141");
    shape(c, "M-28 2 L-20 -7 -10 -7 -16 -12 -3 -18 6 -14 14 -18 22 -8 13 -7 9 -3 1 -8 -9 0Z", "#FFF5BB");
    for (const [x, y, d] of [[-21,6,-4],[-12,-11,2],[-7,5,-4],[8,-9,-3],[7,4,3],[19,3,-4]]) {
      line(c, x, y, x + 6, y + d, "#D5913B", 3);
    }
  }

  function tub(c) {
    oval(c, 0, 29, 42, 9, "#804B394D");
    shape(c, "M-37 -18 H37 L30 23 Q29 33 0 33 Q-29 33 -30 23Z", gradient(c, -12, 30, "#A583E0", "#815DC0"), 3.4);
    shape(c, "M-25 0 L-22 18", null, 4, "#C6A7FA");
    oval(c, 0, -17, 39, 13, "#68448F", 4, ink);
    oval(c, 0, -16, 36, 10, "#583878", 3, "#C9ACFF");
    shape(c, "M-32 -9 Q-28 33 21 21 Q35 18 36 -12", null, 3, "#4F4364");
    shape(c, "M-9 20 Q0 24 11 22", null, 6, "#FFE0A6");
  }

  function fork(c, load) {
    shape(c, "M-4 -7 L-4 -94 Q0 -102 4 -94 V-7Z", "#ECAB66", 3);
    shape(c, "M-5 -80 L-12 -94 Q-12 -100 -6 -100 H6 Q12 -100 12 -94 L5 -80Z", "#FF79AD", 3);
    line(c, -6, -94, 6, -94, ink, 3.5);
    shape(c, "M-29 -14 Q0 -21 29 -14 V5 Q27 16 0 16 Q-27 16 -29 5Z", "#F85698", 3);
    for (let x = -21; x <= 21; x += 7) line(c, x, -6, x, 13 - Math.abs(x) * 0.14, "#963560", 3);
    line(c, -21, -11, 21, -11, "#FFB2D0", 3);
    if (load) {
      c.save();
      c.translate(0, -9);
      c.scale(0.8, 0.8);
      pile(c, true);
      c.restore();
    }
  }

  function brush(c) {
    shape(c, "M-22 0 H22 V15 L16 12 12 16 6 12 1 16 -7 12 -12 16 -17 12 -22 15Z", "#995331", 2.5);
    shape(c, "M-20 -11 H20 Q30 -11 26 3 Q23 6 18 6 H-20 Q-28 5 -26 -4 Q-26 -11 -20 -11Z", "#DA8E4C", 3);
    shape(c, "M-15 -6 C-20 -27 18 -28 15 -6", null, 6);
    shape(c, "M-15 -6 C-20 -27 18 -28 15 -6", null, 3, "#FF8B8F");
  }

  // Draw the muzzle between the water and the near edge of the trough.
  function trough(c, sip, shine) {
    oval(c, 0, 52, 61, 9, "rgba(80,42,37,.25)");
    for (const x of [-39, 39]) line(c, x, 34, x, 48, ink, 15);
    oval(c, 0, 0, 61, 20, "#F7BF73", 3.6);
    oval(c, 0, 0, 55, 15, gradient(c, -15, 12, "#148CBE", "#56DEF5", "#B4FCFF"), 2.6);
    shape(c, "M-40 -6 Q-30 -10 -13 -10 M30 6 L39 4 M-38 3 L-27 4", null, 3, "#E9FFFF");
    if (sip) {
      for (const r of [10, 26]) oval(c, 0, 0, r + 14 * sip, r * 0.24 + 3 * sip, "transparent", 2, "#F1FFFF");
    }
    star(c, 26, -9, 5 + 7 * shine, "white");
    star(c, 39, -2, 2 + 3 * shine, "white");
  }

  function rim(c) {
    shape(c, "M-61 0 C-61 23 61 23 61 0 L54 37 C52 58 -52 58 -54 37Z",
      gradient(c, 6, 51, "#FBC56A", "#D68644", "#9D5441"), 3.6);
    for (const x of [-46, -28, 28, 46]) {
      line(c, x, 17 - Math.abs(x) * 0.11, x * 0.89, 50 - Math.abs(x) * 0.18, "#8C4B39", 2);
    }
    shape(c, "M-61 0 C-61 21 61 21 61 0 L60 9 C56 28 -56 28 -60 9Z M-56 29 C-53 46 53 46 56 29 L55 36 C51 54 -51 54 -55 36Z", "#A6C5CF", 2.7);
    for (const x of [-49, 49]) oval(c, x, 12, 2, 2, ink);
    oval(c, 0, 31, 17, 17, "#FFF4D4", 2.7);
    shape(c, "M0 19 Q-17 39 0 42 Q17 39 0 19Z", "#3CC7F1", 2);
    oval(c, -3, 32, 2, 3, "white");
  }

  function feature(c, kind) {
    if (kind === "puddle") {
      oval(c, 0, 2, 83, 30, "#80EAE9", 3, "#43898E");
      oval(c, 0, -1, 76, 24, gradient(c, -25, 25, "#52B7D8", "#97F5F8"));
      shape(c, "M-66 -5 L-54 -8 M-50 14 L-29 17 M45 12 L58 10 M49 -13 L62 -10", null, 3, "#FFF");
      for (const x of [-76, -68, 73]) {
        line(c, x, -11, x + 3, -27, "#426044", 3);
        line(c, x + 3, -27, x + 4, -35, "#AD6645", 6);
      }
      return;
    }
    const finish = kind === "rainbow";
    const d = finish ? 52 : 54;
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.translate(d, 0);
      oval(c, 0, 0, 17, 5, "rgba(58,52,57,.28)");
      line(c, 0, -3, 0, -64, ink, 12);
      line(c, 0, -3, 0, -64, cream, 7);
      shape(c, "M0 -64 L30 -53 0 -42Z", finish ? "#C174DE" : "#FC6572", 3);
      oval(c, 0, -67, 6, 6, gold, 2.8);
      if (finish) star(c, 29, -29, 8, gold, 2);
      c.restore();
    }
    if (!finish) {
      line(c, -d, -26, d, -26, ink, 15);
      line(c, -d, -26, d, -26, "#FFFBDF", 10);
      for (let x = -45; x <= 45; x += 18) line(c, x - 1, -28, x + 2, -24, "#EC5258", 6);
    }
  }

  function prize(c, rainbow) {
    shape(c, "M-18 9 L-29 41 -14 36 -6 47 1 21 10 46 18 36 31 41 19 9Z", "#E9516B", 3.5);
    oval(c, 0, 0, 35, 35, rainbow ? gold : "#38BABD", 4);
    oval(c, 0, 0, 29, 29, rainbow ? "#A457B7" : "#2A919D", 2, rainbow ? cream : "#85F5D8");
    star(c, 0, -1, 27, "#FFDF51", 2.8);
    line(c, -9, -6, -5, -8, "#FFF7C7", 3);
    for (const x of [-7, 7]) oval(c, x, 0, 2.5, 3.5, ink);
    shape(c, "M-4 6 Q0 11 4 6", null, 2.4);
    star(c, 31, -27, 8, "#FFFBDC", 1.5);
    star(c, -32, 17, 6, "#FFFBDC", 1.5);
  }

  return { horse, head, festive, paint, pile, tub, fork, brush, prize, feature, trough, rim };
})();
