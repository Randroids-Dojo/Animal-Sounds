"use strict";

// The Puppy tab: a puppy in a back yard, drawn by pet-kit.js's rules.
// - Tap the puppy: it hops and yips.
// - Stroke it: it shuts its eyes and wags; keep going and it rolls over
//   for a belly rub.
// - Drag the ball and let go to throw it: the puppy chases it and brings it
//   back. A tap on the ball kicks it.
// - Tap the grass or rest a finger on it: the puppy runs there.
// - The dog house: pull the puppy up and carry it there, or tap the house,
//   and it goes in, peeks out of the door, yawns and falls asleep. Tap its
//   face or the house, or drag it out, to wake it and let it out; anything
//   that calls it (dinner, a bath, the ball, the hose, Bones, a tap on the
//   grass) brings it out too. Otherwise it sleeps on, through a turn of the
//   screen or a visit to another tab.
// - Feed: kibble pours into the bowl and the puppy eats it.
// - Hose: a nozzle comes up from the bottom of the stage, and every finger
//   on the stage is where the water goes (the newest finger wins; a tap is a
//   short squirt). Water on the puppy washes the mud off, and it frolics:
//   it runs to where the water lands and leaps back and forth through it,
//   snapping at the drops, then shakes itself dry. Puddles form and dry up.
//   Tap Hose again, or leave it a while, and it is put away.
// - It is cared for like the goldfish (pet-care.js, saved on the device):
//   hungry twice a day (Feed), muddier by the hour, from running about and
//   from digging (Bath: into a tub of bubbles, stroked clean, then a shake;
//   or the hose), and keen to
//   play every few hours (fetch, a belly rub or Bones). What it needs shows
//   in a bubble over it; a tap on it says how it is (pet-talk.js); it grows
//   over months while cared for.
// - Bones (the stage's corner): a bone pokes out of a mound of earth. Each
//   tap or rub on it is a dig: earth flies, the bone comes up a step and the
//   puppy dashes over to dig too, until it pops out. Each one counts and
//   takes a little more digging. Nothing is buried again; the game ends when
//   no one has dug for a while.
// - Poops: every so often, and a little while after a meal, it trots to a
//   clear bit of grass, squats and leaves a poop (pet-care.js keeps the
//   time, so the ones due while no one was here are waiting on the grass,
//   up to eight). The pooper scooper leans on the trash can at the back:
//   drag it over poops to scoop them up (it holds three) and let go over
//   the can to tip them in, or tap a poop and the scooper fetches it, and
//   tap the can (or the full scooper) to empty it.
const Puppy = (() => {
  const { INK, TAU, MOTION_GAP, clamp, lerp, smooth, easeOut, easeInOut, approach, toward, q, seeded, ellipse, ink, insideEllipse } = PetKit;
  const { smoothShape, blob, tube, addEllipse, furEdge, crease, blush, pads } = PetKit;
  const FUR = "#EDBB78";
  const FUR_FAR = "#D9A15F";
  // Soaked, the coat goes darker.
  const FUR_WET = "#C48A4E";
  const FUR_FAR_WET = "#AD763F";
  const SPOT = "#C98A4B";
  const CREAM = "#FFF4DE";
  const EAR = "#9C6236";
  const EAR_FAR = "#7E4C2A";
  // The pads on its soles.
  const PAD = "#8E5A3C";
  const TONGUE = "#F2899A";
  const MOUTH = "#7A3B4E";
  const COLLAR = "#4FA3D9";
  const TAG = "#F2C14E";
  const BALL = "#E8574B";
  const HOSE = "#5DB760";
  const BRASS = "#F2C14E";
  const BRASS_DARK = "#D99A2B";
  const WATER = "#7FC3E8";
  const FOAM = "#E4F5FC";
  const SHADOW = "rgba(59, 53, 96, 0.16)";

  // Petted this long, it rolls over.
  const ROLL_AFTER = 1.8;
  // Back up this long after the last stroke.
  const UNROLL_AFTER = 1.6;
  const UNPET_AFTER = 1.0;
  const BITE_EVERY = 0.42;
  const KIBBLE = 10;
  // Left alone this long with the ball lying about, it fetches it itself.
  const SELF_FETCH_AFTER = 9;
  const MUD = "#8A5A35";
  const MUD_FAR = "#6E4628";
  // Mud on the coat is darker than its own spots, and flecked.
  const MUD_COAT = "#6E4527";
  // A bath washes it clean in this long, sooner when it is scrubbed.
  const BATH_FOR = 6;
  const SHAKE_FOR = 0.9;
  // The hose: a tap squirts this long (s), and it is put away after this
  // long unused. Under the stream a coat of mud washes off in this long, and
  // splashing about beside it in this long. A soaked puppy dries in this
  // long.
  const SQUIRT_FOR = 0.4;
  const HOSE_IDLE = 8;
  const HOSE_CLEAN_FOR = 2.5;
  const SPLASH_CLEAN_FOR = 8;
  const DRY_FOR = 20;
  // The stream's top stays this far inside the stage, and its drawing has
  // this much room past the stage's edges for its splash.
  const ARC_TOP = 12;
  const WATER_MARGIN = 64;
  // Puddles: this many at once, at most this wide (in puppy sizes, either
  // side), kept this long after the water leaves them and then drying over
  // this long.
  const PUDDLES = 3;
  const PUDDLE_MOST = 0.5;
  const PUDDLE_KEEPS = 2.5;
  const PUDDLE_FADE = 5;
  // Running about on the grass muddies it this much a second.
  const RUN_MUD = 0.004;
  // Bones: the digs the first bone takes, one more every second bone, and
  // the most any takes.
  const DIGS_FIRST = 3;
  const DIGS_MOST = 7;
  // Where a bone comes up: the roomiest of this many clear spots.
  const BONE_CHOICES = 20;
  // A rub on the bone digs once for this much finger travel (units).
  const DIG_RUB = 0.45;
  // After the last dig, the puppy keeps at it this long (s). A pause this
  // long shows where to dig again, and one this long ends the game.
  const DIG_KEEPS = 0.6;
  const DIG_HINT_AFTER = 2.5;
  const DIG_IDLE_END = 7;
  // What each need shows in the bubble over the puppy.
  const NEED_ICONS = { hunger: "kibble", mud: "bath", play: "bone" };
  // Poops: how many the yard and the scooper hold (as pet-care's), the
  // squat, how far behind its feet one lands (in its size), the pop as it
  // lands, a scooped one's hop into the pan, and the tip into the can.
  const POOP_RULES = PetCare.KINDS.puppy.poops;
  const POOP_MOST = POOP_RULES.most;
  const SCOOP_HOLDS = POOP_RULES.holds;
  const SQUAT_FOR = 1.3;
  const POOP_BEHIND = 0.42;
  const POOP_POP = 0.45;
  const SCOOP_FLY = 0.24;
  const DUMP_TIP = 0.25;
  const DUMP_EACH = 0.14;
  const DUMP_ANGLE = 1;
  const POOP_CHOICES = 150;
  // Hints, at most this often: the scooper hops while poop waits, the
  // can's lid lifts while the scooper holds some; "put it in the trash"
  // when a full scooper is asked for more.
  const SCOOPER_HINT_EVERY = 6;
  const CAN_HINT_EVERY = 5;
  const FULL_SAY_EVERY = 6;
  // The dog house, in its own widths: the walls' height, the roof's peak
  // over its foot, half the roof's width, half the door's width and where
  // the door's arch starts.
  const HOUSE_WALL = 0.72;
  const HOUSE_PEAK = HOUSE_WALL + 0.46;
  const HOUSE_EAVES = 0.62;
  const DOOR_HALF = 0.2;
  const DOOR_ARCH = HOUSE_WALL * 0.5;
  const DOOR_TOP = DOOR_ARCH + DOOR_HALF;
  const DOOR_DARK = "#5A4A6E";
  // The most of its size that fits in the doorway, and the seconds between
  // the grass, a hand and the doorway, and to peek out once inside.
  const DOOR_FITS = 0.66;
  const TRIP_FOR = 0.26;
  const PEEK_FOR = 0.24;
  // A pull on the puppy at least this steep picks it up; any other rubs it,
  // until the finger is this many times its reach away from its middle.
  const PULL_UP = 0.5;
  const PULL_CLEAR = 1.6;
  // In its house it looks out this long (seconds), yawns, and lays its head
  // down; then a z floats up this often and its light is turned down low.
  const LOOK_OUT = 1.6;
  const YAWN_FOR = 1;
  const NOD_FOR = 0.8;
  const SNORE_EVERY = 1.7;
  const NIGHT_LIGHT = 0.6;
  // Mud on its coat, in the order it comes: along the body (from the middle,
  // in body lengths) and across it.
  const MUD_SPOTS = [
    [-0.16, 0.06, 0.08], [0.12, 0.09, 0.065], [0.02, -0.04, 0.06], [-0.26, -0.03, 0.055], [0.22, -0.05, 0.05],
    [-0.06, 0.13, 0.05], [0.27, 0.07, 0.045], [-0.3, 0.09, 0.045], [0.09, -0.13, 0.045],
  ];
  // Dirt comes a little at a time, from clean (0) to filthy (1): the paws
  // first (brown by PAWS_BY), then the legs (from LEGS_FROM), the coat all
  // along, and the face last (from FACE_FROM).
  const PAWS_BY = 0.33;
  const LEGS_FROM = 0.2;
  const FACE_FROM = 0.45;
  // Flecks of dirt over the coat, more and more of them as it gets dirtier:
  // [along, across, size, the mud level it shows at].
  const FLECKS = (() => {
    const rng = PetKit.seeded(11);
    return Array.from({ length: 28 }, (_, index) => [
      (rng() - 0.5) * 0.6, (rng() - 0.5) * 0.28, 0.011 + rng() * 0.011, 0.03 + (index / 28) * 0.9,
    ]);
  })();
  // A colour part way from one "#RRGGBB" to another.
  function mix(from, to, t) {
    const k = clamp(t || 0, 0, 1);
    const a = parseInt(from.slice(1), 16);
    const b = parseInt(to.slice(1), 16);
    const channel = (shift) => Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, k));
    return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
  }

  function capsule(ctx, points, width, fill, line) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let index = 2; index < points.length; index += 2) ctx.lineTo(points[index], points[index + 1]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + line * 2;
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // How tall a paw is, in puppy sizes.
  const PAW_H = 0.044;

  function polyline(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let index = 2; index < points.length; index += 2) ctx.lineTo(points[index], points[index + 1]);
  }

  // A leg's parts: the tube's joints (the last inside the paw) and the paw.
  // Standing, the paw's sole is on the leg's last point, toes forward;
  // rolled over (up), the paw is turned to show its pads.
  function legParts(points, up = false) {
    const n = points.length;
    const x = points[n - 2];
    const y = points[n - 1];
    const joints = [];
    for (let index = 0; index < n; index += 2) joints.push([points[index], points[index + 1]]);
    const [ax, ay] = joints[joints.length - 2];
    // Toward the paw, down the leg.
    const along = Math.atan2(y - ay, x - ax);
    if (up) {
      joints[joints.length - 1] = [x - Math.cos(along) * 0.05, y - Math.sin(along) * 0.05];
      return { joints, x, y, up, along, paw: { x, y, rx: 0.066, ry: 0.06, turn: along + Math.PI / 2 } };
    }
    joints[joints.length - 1] = [x, y - PAW_H * 1.35];
    return { joints, x, y, up, along, paw: { x: x + 0.022, y: y - PAW_H, rx: 0.074, ry: PAW_H, turn: 0 } };
  }

  // The leg and its paw as one path.
  function legPath(ctx, leg, width) {
    // Standing, the leg's curve through its knee never dips into the
    // ground (its paw's sole is on it).
    const rims = tube(ctx, leg.joints, width * 1.06, width * 0.9, 8, true, leg.up ? null : leg.y - 0.004);
    const { x, y, rx, ry, turn } = leg.paw;
    addEllipse(ctx, x, y, rx, ry, turn, rims.area > 0);
  }

  // Its outline: drawn before whatever it grows out of is filled, so only
  // the outside edge shows.
  function legInk(ctx, leg, width, line) {
    legPath(ctx, leg, width);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    ctx.stroke();
  }

  // Its fur, a sock (from a ragged line a little up the leg) and its toes,
  // or, turned up, the pads on its sole.
  // Given `behind` (a path of what it grows out of), only what is outside
  // that shows: the leg starts at its edge.
  function legFill(ctx, leg, width, fur, sock, line, behind = null) {
    ctx.save();
    if (behind) {
      ctx.beginPath();
      ctx.rect(-4, -4, 8, 8);
      behind(false);
      ctx.clip("evenodd");
    }
    legPath(ctx, leg, width);
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.restore();
    ctx.save();
    legPath(ctx, leg, width);
    ctx.clip();
    // Down the leg is +y here.
    ctx.translate(leg.x, leg.y);
    ctx.rotate(leg.along - Math.PI / 2);
    const top = leg.up ? 0.12 : 0.115;
    const edge = furEdge([[-0.09, -top + 0.01], [0, -top], [0.12, -top + 0.012]], 0.022, 4);
    ctx.beginPath();
    ctx.moveTo(-0.2, 0.3);
    edge.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(0.2, -top);
    ctx.lineTo(0.2, 0.3);
    ctx.closePath();
    ctx.fillStyle = sock;
    ctx.fill();
    ctx.restore();
    if (leg.up) {
      pads(ctx, leg.x - Math.cos(leg.along) * 0.006, leg.y - Math.sin(leg.along) * 0.006, 0.1, leg.along + Math.PI / 2, PAD);
      return;
    }
    // Two toes at the front.
    ctx.beginPath();
    for (const toe of [0.047, 0.071]) {
      ctx.moveTo(leg.x + toe, leg.y - 0.004);
      ctx.lineTo(leg.x + toe - 0.006, leg.y - PAW_H * 0.85);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 0.8;
    ctx.stroke();
  }

  // A leg and its paw on their own (the far legs, behind the body).
  function limb(ctx, points, width, fur, pawFur, line, up = false) {
    const leg = legParts(points, up);
    legInk(ctx, leg, width, line);
    legFill(ctx, leg, width, fur, pawFur, line);
  }

  // The head, facing right, centred on (0, 0).
  function drawHead(ctx, p, line) {
    // The far ear, just showing behind.
    ctx.save();
    ctx.translate(0.0, -0.13);
    ctx.rotate(-0.35 + p.ear * 0.4);
    ctx.beginPath();
    ctx.moveTo(-0.05, 0);
    ctx.bezierCurveTo(-0.1, 0.08, -0.06, 0.2, 0.0, 0.21);
    ctx.bezierCurveTo(0.06, 0.2, 0.07, 0.08, 0.05, -0.01);
    ctx.closePath();
    ink(ctx, EAR_FAR, line);
    ctx.restore();

    // The head and muzzle as one shape: outlines first, then fills.
    const face = (path) => {
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.205, 0.19, 0, 0, TAU);
      if (!path) return;
      addEllipse(ctx, 0.15, 0.065, 0.12, 0.085, 0, true);
    };
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    face(true);
    ctx.stroke();
    ctx.fillStyle = p.fur || FUR;
    face(true);
    ctx.fill();
    ctx.save();
    face(true);
    ctx.clip();
    // A cream muzzle and chin, a darker patch over the eye and up over the
    // crown, and, very dirty, mud on the brow.
    ctx.beginPath();
    furEdge([[0.31, -0.035], [0.17, -0.03], [0.09, 0.0], [0.04, 0.08], [0.035, 0.22]], 0.018, 5).forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineTo(0.4, 0.25);
    ctx.lineTo(0.4, -0.035);
    ctx.closePath();
    ctx.fillStyle = CREAM;
    ctx.fill();
    blob(ctx, 0.035, -0.12, 0.12, 0.088, -0.35, 4, 0.16, 8);
    ctx.fillStyle = SPOT;
    ctx.fill();
    if (p.mud > 0.7) {
      const brow = clamp((p.mud - 0.7) / 0.2, 0.35, 1);
      ctx.fillStyle = MUD;
      blob(ctx, 0.08, -0.15, 0.06 * brow, 0.04 * brow, 0.2, 9, 0.22, 6);
      ctx.fill();
    }
    ctx.restore();

    // A muddy snout from FACE_FROM, the mouth and tongue.
    if (p.mud > FACE_FROM) {
      const snout = clamp((p.mud - FACE_FROM) / 0.2, 0.35, 1);
      ctx.save();
      ellipse(ctx, 0.15, 0.065, 0.12, 0.085);
      ctx.clip();
      ctx.fillStyle = MUD;
      blob(ctx, 0.21, 0.1, 0.075 * snout, 0.05 * snout, -0.3, 12, 0.2, 6);
      ctx.fill();
      blob(ctx, 0.1, 0.13, 0.04 * snout, 0.03 * snout, 0, 13, 0.2, 6);
      ctx.fill();
      ctx.restore();
    }
    if (p.mouth > 0.08) {
      const open = p.mouth;
      ellipse(ctx, 0.14, 0.13, 0.075, 0.02 + 0.04 * open);
      ink(ctx, MOUTH, line);
      if (p.tongue) {
        ctx.beginPath();
        ctx.moveTo(0.1, 0.13);
        ctx.quadraticCurveTo(0.09, 0.21 + 0.05 * open, 0.14, 0.22 + 0.05 * open);
        ctx.quadraticCurveTo(0.19, 0.21 + 0.05 * open, 0.18, 0.13);
        ctx.closePath();
        ink(ctx, TONGUE, line);
        ctx.beginPath();
        ctx.moveTo(0.14, 0.15);
        ctx.lineTo(0.14, 0.19 + 0.03 * open);
        ctx.lineWidth = line * 0.8;
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(0.2, 0.1);
      ctx.quadraticCurveTo(0.16, 0.135, 0.1, 0.115);
      ctx.lineWidth = line;
      ctx.stroke();
    }
    // Nose.
    ellipse(ctx, 0.262, 0.02, 0.05, 0.037);
    ctx.fillStyle = INK;
    ctx.fill();
    ellipse(ctx, 0.25, 0.008, 0.014, 0.009);
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.fill();
    // Eye.
    ctx.lineWidth = line * 1.2;
    if (p.eyes === "happy") {
      ctx.beginPath();
      ctx.moveTo(0.035, -0.03);
      ctx.quadraticCurveTo(0.07, -0.085, 0.105, -0.03);
      ctx.stroke();
    } else if (p.eyes === "shut") {
      ctx.beginPath();
      ctx.moveTo(0.04, -0.035);
      ctx.quadraticCurveTo(0.07, -0.02, 0.1, -0.035);
      ctx.stroke();
    } else {
      ellipse(ctx, 0.07, -0.04, 0.032, 0.038);
      ctx.fillStyle = INK;
      ctx.fill();
      ellipse(ctx, 0.08, -0.055, 0.012, 0.012);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    }
    // Cheek.
    blush(ctx, 0.05, 0.075, 0.05, 0.03, "242, 137, 154", 0.4);

    Festive.hat(ctx, 0.015, -0.16, 0.25, 0.08, -1, line);

    // The near ear, flopping.
    ctx.save();
    ctx.translate(-0.07, -0.12);
    ctx.rotate(0.22 + p.ear);
    ctx.beginPath();
    ctx.moveTo(-0.06, 0);
    ctx.bezierCurveTo(-0.12, 0.1, -0.09, 0.27, 0.0, 0.28);
    ctx.bezierCurveTo(0.07, 0.27, 0.085, 0.1, 0.055, -0.01);
    ctx.closePath();
    ink(ctx, EAR, line);
    ctx.restore();
  }

  function drawTail(ctx, base, direction, line, fur = FUR) {
    const bend = direction + 0.45;
    const cx = base.x + Math.cos(bend) * 0.16;
    const cy = base.y + Math.sin(bend) * 0.16;
    const tx = base.x + Math.cos(direction) * 0.3;
    const ty = base.y + Math.sin(direction) * 0.3;
    // Through the middle of the curve it used to bend round.
    const points = [[base.x, base.y], [(base.x + tx) / 4 + cx / 2, (base.y + ty) / 4 + cy / 2], [tx, ty]];
    tube(ctx, points, 0.09, 0.06);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    ctx.stroke();
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.save();
    tube(ctx, points, 0.09, 0.06);
    ctx.clip();
    // A cream tip.
    blob(ctx, tx + Math.cos(direction) * 0.02, ty + Math.sin(direction) * 0.02, 0.075, 0.075, direction, 6, 0.15, 7);
    ctx.fillStyle = CREAM;
    ctx.fill();
    ctx.restore();
  }

  // Standing, walking or sitting (p.sit from 0 to 1), facing right, its
  // feet on y = 0. One unit is the puppy's size.
  function drawUpright(ctx, p, line) {
    const fur = p.fur || FUR;
    const furFar = p.furFar || FUR_FAR;
    const s = p.sit;
    const bob = -Math.abs(Math.sin(p.legPhase)) * 0.03 * p.stride;
    const body = { x: lerp(0, -0.06, s), y: lerp(-0.44, -0.4, s) + bob };
    const angle = lerp(0, -0.8, s);
    const shoulder = { x: lerp(0.2, 0.12, s), y: lerp(-0.4, -0.5, s) + bob };
    const hip = { x: lerp(-0.2, -0.16, s), y: lerp(-0.38, -0.2, s) + bob };
    const head = { x: lerp(0.38, 0.22, s), y: lerp(-0.74, -0.96, s) + bob };
    head.x = lerp(head.x, 0.47, p.headDown);
    head.y = lerp(head.y, -0.3, p.headDown);
    const neck = {
      x: body.x + Math.cos(angle) * 0.24 + Math.sin(angle) * 0.08,
      y: body.y + Math.sin(angle) * 0.24 - Math.cos(angle) * 0.08,
    };
    const tailBase = { x: lerp(-0.31, -0.26, s), y: lerp(-0.5, -0.09, s) + bob };
    const feet = (offset, near) => {
      const phase = p.legPhase + offset;
      const swing = Math.sin(phase) * 0.13 * p.stride;
      const lift = Math.max(0, Math.cos(phase)) * 0.07 * p.stride;
      return { swing, lift, near };
    };
    const front = (leg) => {
      const fx = lerp(shoulder.x + 0.02, 0.17, s) + leg.swing + (leg.near ? 0 : 0.05);
      return [shoulder.x + (leg.near ? 0 : 0.04), shoulder.y, fx, -leg.lift];
    };
    const back = (leg) => {
      const hx = hip.x + (leg.near ? 0 : 0.04);
      const fx = lerp(hip.x - 0.01, 0.03, s) + leg.swing * (1 - s) + (leg.near ? 0 : 0.05);
      const knee = [lerp(hx - 0.06, hx + 0.02, s), lerp(hip.y + 0.2, -0.06, s)];
      return [hx, hip.y, knee[0], knee[1], fx, -leg.lift * (1 - s)];
    };
    const legWidth = 0.115;

    // Far legs and the tail, behind the body.
    const farFront = front(feet(Math.PI, false));
    const farBack = back(feet(0, false));
    const farPaw = mix(FUR_FAR, MUD_FAR, p.mud / PAWS_BY);
    limb(ctx, farBack, legWidth, furFar, farPaw, line);
    legMud(ctx, farBack, p.mud, MUD_FAR);
    limb(ctx, farFront, legWidth, furFar, farPaw, line);
    legMud(ctx, farFront, p.mud, MUD_FAR);
    // Sitting, the tail sweeps the grass above the ground, never under it.
    // Sitting down or getting up, it swings round the back (up and to the
    // rear), not forward and down through the ground.
    // A wag down toward the grass stops with the tip on it, not in it.
    const lowest = -Math.PI - Math.asin(clamp((-0.05 - tailBase.y) / 0.3, -1, 1));
    drawTail(ctx, tailBase, Math.max(lowest, lerp(-2.15, -Math.PI + 0.22, s) + p.wag * lerp(1, 0.5, s)), line, fur);

    // Body, haunch, neck and the near legs as one shape: outlines first,
    // then fills, so only the outside edge shows.
    const shapes = () => {
      ellipse(ctx, body.x, body.y, 0.35, 0.2, angle);
    };
    const haunch = () => ellipse(ctx, hip.x, hip.y, 0.2 * s, 0.17 * s, -0.3);
    const nearBackPoints = back(feet(Math.PI, true));
    const nearFrontPoints = front(feet(0, true));
    const nearBack = legParts(nearBackPoints);
    const nearFront = legParts(nearFrontPoints);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    shapes();
    ctx.stroke();
    if (s > 0.05) {
      haunch();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(neck.x, neck.y);
    ctx.lineTo(head.x, head.y);
    ctx.lineWidth = 0.22 + line * 2;
    ctx.stroke();
    legInk(ctx, nearBack, legWidth, line);
    legInk(ctx, nearFront, legWidth, line);
    ctx.fillStyle = fur;
    shapes();
    ctx.fill();
    if (s > 0.05) {
      haunch();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(neck.x, neck.y);
    ctx.lineTo(head.x, head.y);
    ctx.strokeStyle = fur;
    ctx.lineWidth = 0.22;
    ctx.stroke();
    // A cream chest and belly along its underside, a saddle over its back
    // and a spot on its rump: markings in the coat, running off its edges.
    const place = (along, across) => [
      body.x + Math.cos(angle) * along - Math.sin(angle) * across,
      body.y + Math.sin(angle) * along + Math.cos(angle) * across,
    ];
    ctx.save();
    shapes();
    ctx.clip();
    ctx.beginPath();
    furEdge([[-0.4, 0.13], [-0.22, 0.115], [-0.04, 0.105], [0.12, 0.08], [0.25, 0.02], [0.33, -0.1], [0.36, -0.22]].map(([a, c]) => place(a, c)), 0.022, 9)
      .forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    [[0.5, -0.22], [0.5, 0.4], [-0.5, 0.4], [-0.5, 0.13]].forEach(([a, c]) => ctx.lineTo(...place(a, c)));
    ctx.closePath();
    ctx.fillStyle = CREAM;
    ctx.fill();
    blob(ctx, ...place(-0.05, -0.15), 0.17, 0.1, angle - 0.08, 15, 0.2, 8);
    ctx.fillStyle = SPOT;
    ctx.fill();
    blob(ctx, ...place(-0.21, -0.075), 0.058, 0.048, angle + 0.4, 8, 0.22, 6);
    ctx.fill();
    drawMud(ctx, p.mud, body, angle);
    drawWet(ctx, p.wet, body, angle);
    ctx.restore();

    // Collar and tag.
    const nx = head.x - neck.x;
    const ny = head.y - neck.y;
    const length = Math.hypot(nx, ny) || 1;
    const ux = nx / length;
    const uy = ny / length;
    const cx = neck.x + nx * 0.5;
    const cy = neck.y + ny * 0.5;
    capsule(ctx, [cx - uy * 0.12, cy + ux * 0.12, cx + uy * 0.12, cy - ux * 0.12], 0.055, COLLAR, line);
    ellipse(ctx, cx + 0.03, cy + 0.075, 0.035, 0.035);
    ink(ctx, TAG, line);

    // The near legs' fur over all that, then the lines that shape them: the
    // front of the thigh (the round of the haunch, sitting) and the elbow.
    const pawColor = mix(CREAM, MUD, p.mud / PAWS_BY);
    legFill(ctx, nearBack, legWidth, fur, pawColor, line);
    legMud(ctx, nearBackPoints, p.mud, MUD);
    // Standing, the front of the thigh comes up out of the leg and round
    // toward the rump; sitting, it is the round of the haunch.
    const thigh = [[0.035, 0.125], [0.07, 0.06], [0.075, -0.01], [0.055, -0.07], [0.02, -0.11]].map(([dx, dy], index) => {
      const a = [0.55, 0.0, -0.55, -1.1, -1.65][index];
      const ex = Math.cos(a) * 0.2 * 0.96;
      const ey = Math.sin(a) * 0.17 * 0.96;
      return [hip.x + lerp(dx, ex * Math.cos(-0.3) - ey * Math.sin(-0.3), s), hip.y + lerp(dy, ex * Math.sin(-0.3) + ey * Math.cos(-0.3), s)];
    });
    crease(ctx, thigh, line * lerp(1.5, 1.8, s), `rgba(59, 53, 96, ${lerp(0.4, 1, s).toFixed(2)})`, lerp(0.45, 0.3, s));
    legFill(ctx, nearFront, legWidth, fur, pawColor, line);
    legMud(ctx, nearFrontPoints, p.mud, MUD);

    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(p.tilt + p.headDown * 0.6);
    drawHead(ctx, p, line);
    ctx.restore();
  }

  // On its back for a belly rub, head to the right.
  function drawRolled(ctx, p, line) {
    const fur = p.fur || FUR;
    const furFar = p.furFar || FUR_FAR;
    const paddle = Math.sin(p.legPhase) * 0.07;
    const wiggle = Math.sin(p.legPhase * 0.5) * 0.03;
    const farPaw = mix(FUR_FAR, MUD_FAR, p.mud / PAWS_BY);
    const legs = {
      farFront: [0.12, -0.36, 0.17, -0.5, 0.21 + paddle, -0.64],
      farBack: [-0.16, -0.36, -0.22, -0.5, -0.21 - paddle, -0.64],
      nearFront: [0.2, -0.36, 0.28, -0.52, 0.29 - paddle, -0.66],
      nearBack: [-0.1, -0.38, -0.12, -0.54, -0.09 + paddle, -0.68],
    };
    limb(ctx, legs.farFront, 0.11, furFar, farPaw, line, true);
    legMud(ctx, legs.farFront, p.mud, MUD_FAR, true);
    limb(ctx, legs.farBack, 0.11, furFar, farPaw, line, true);
    legMud(ctx, legs.farBack, p.mud, MUD_FAR, true);
    drawTail(ctx, { x: -0.33, y: -0.16 }, Math.PI + 0.15 + p.wag * 0.6, line, fur);
    const head = { x: 0.45, y: -0.25 + wiggle };
    const middle = { x: 0, y: -0.24 + wiggle };
    const shapes = (fresh = true) => {
      if (fresh) ctx.beginPath();
      addEllipse(ctx, middle.x, middle.y, 0.37, 0.19, 0, true);
    };
    const nearFront = legParts(legs.nearFront, true);
    const nearBack = legParts(legs.nearBack, true);
    // Body, neck and near legs as one shape: outlines first, then fills.
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 2;
    shapes();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.22, -0.26);
    ctx.lineTo(head.x, head.y);
    ctx.lineWidth = 0.22 + line * 2;
    ctx.stroke();
    legInk(ctx, nearFront, 0.11, line);
    legInk(ctx, nearBack, 0.11, line);
    shapes();
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0.22, -0.26);
    ctx.lineTo(head.x, head.y);
    ctx.strokeStyle = fur;
    ctx.lineWidth = 0.22;
    ctx.stroke();
    // Its cream belly up, the saddle showing underneath.
    ctx.save();
    shapes();
    ctx.clip();
    ctx.beginPath();
    furEdge([[-0.42, -0.25], [-0.26, -0.3], [-0.06, -0.32 + wiggle], [0.14, -0.31 + wiggle], [0.3, -0.27 + wiggle], [0.42, -0.2 + wiggle]], 0.022, 10)
      .forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineTo(0.45, -0.5);
    ctx.lineTo(-0.45, -0.5);
    ctx.closePath();
    ctx.fillStyle = CREAM;
    ctx.fill();
    blob(ctx, -0.04, -0.06 + wiggle, 0.18, 0.08, 0.05, 3, 0.2, 8);
    ctx.fillStyle = SPOT;
    ctx.fill();
    drawMud(ctx, p.mud, middle, 0);
    drawWet(ctx, p.wet, middle, 0);
    ctx.restore();
    // A pink tummy to rub.
    blush(ctx, 0.02, -0.355 + wiggle, 0.07, 0.035, "242, 137, 154", 0.55);
    const pawColor = mix(CREAM, MUD, p.mud / PAWS_BY);
    legFill(ctx, nearFront, 0.11, fur, pawColor, line, shapes);
    legMud(ctx, legs.nearFront, p.mud, MUD, true);
    legFill(ctx, nearBack, 0.11, fur, pawColor, line, shapes);
    legMud(ctx, legs.nearBack, p.mud, MUD, true);
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(-0.55 + wiggle);
    drawHead(ctx, p, line);
    ctx.restore();
  }

  // Mud on its coat (inside the body's outline): a film that dulls it bit
  // by bit, and a splotch at a time.
  function drawMud(ctx, mud, body, angle) {
    if (!(mud > 0)) return;
    ctx.fillStyle = `rgba(138, 90, 53, ${(0.24 * mud).toFixed(3)})`;
    ctx.fillRect(-2, -2, 4, 4);
    const place = (along, across) => ({
      x: body.x + Math.cos(angle) * along - Math.sin(angle) * across,
      y: body.y + Math.sin(angle) * along + Math.cos(angle) * across,
    });
    ctx.fillStyle = MUD_COAT;
    FLECKS.forEach(([along, across, r, from]) => {
      if (mud <= from) return;
      const at = place(along, across);
      ellipse(ctx, at.x, at.y, r, r * 0.8, angle);
      ctx.fill();
    });
    if (!(mud > 0.05)) return;
    const shown = Math.ceil(mud * MUD_SPOTS.length);
    MUD_SPOTS.slice(0, shown).forEach(([along, across, r], index) => {
      const grow = index === shown - 1 ? clamp(mud * MUD_SPOTS.length - index, 0.4, 1) : 1;
      const at = place(along, across);
      // A splat: a blob, two lobes and a couple of drops flung off it.
      for (const [dx, dy, k] of [[0, 0, 1], [0.7, 0.3, 0.55], [-0.6, 0.4, 0.5], [1.35, -0.35, 0.2], [-1.2, -0.45, 0.16]]) {
        ellipse(ctx, at.x + dx * r * grow, at.y + dy * r * grow, r * k * grow, r * k * 0.75 * grow, angle);
        ctx.fill();
      }
    });
  }

  // Splashes of mud up a leg (the points limb() draws), from LEGS_FROM on;
  // they stay inside the leg's own width.
  function legMud(ctx, points, mud, color, up = false) {
    if (!(mud > LEGS_FROM)) return;
    const n = points.length;
    const down = up ? -1 : 1;
    const ax = points[n - 4];
    const ay = points[n - 3];
    const px = points[n - 2];
    const py = points[n - 1] - down * PAW_H * 1.35;
    const along = Math.atan2(ay - py, ax - px);
    const grow = clamp((mud - LEGS_FROM) / 0.3, 0.35, 1);
    ctx.fillStyle = color;
    ellipse(ctx, lerp(px, ax, 0.22), lerp(py, ay, 0.22), 0.05 * grow, 0.036 * grow, along);
    ctx.fill();
    if (mud > LEGS_FROM + 0.25) {
      const more = clamp((mud - LEGS_FROM - 0.25) / 0.25, 0.35, 1);
      ellipse(ctx, lerp(px, ax, 0.58), lerp(py, ay, 0.58), 0.04 * more, 0.03 * more, along);
      ctx.fill();
    }
  }

  // A soaked coat (inside the body's outline): wet shine on it.
  function drawWet(ctx, wet, body, angle) {
    if (!(wet > 0.1)) return;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.8 * wet).toFixed(2)})`;
    ctx.lineWidth = 0.022;
    for (const [along, across, size] of [[-0.14, -0.1, 0.1], [0.12, -0.11, 0.08], [0.0, 0.06, 0.07], [-0.24, 0.06, 0.06]]) {
      const x = body.x + Math.cos(angle) * along - Math.sin(angle) * across;
      const y = body.y + Math.sin(angle) * along + Math.cos(angle) * across;
      ctx.beginPath();
      ctx.ellipse(x, y, size, size * 0.45, angle, Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
    }
  }

  // The tub, behind the puppy (its far rim and the water) or in front (its
  // side, the near rim and the foam). w is its width; its foot is at y = 0.
  function drawTub(ctx, w, front, foam, line) {
    const h = w * 0.42;
    const rim = { y: -h, rx: w * 0.5, ry: w * 0.12 };
    if (!front) {
      ellipse(ctx, 0, rim.y, rim.rx, rim.ry);
      ink(ctx, "#A8DCF3", line);
      ellipse(ctx, 0, rim.y + rim.ry * 0.2, rim.rx * 0.88, rim.ry * 0.7);
      ctx.fillStyle = "#D8F0FB";
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-rim.rx, rim.y);
    ctx.lineTo(-rim.rx * 0.9, -h * 0.2);
    ctx.quadraticCurveTo(-rim.rx * 0.85, 0, -rim.rx * 0.6, 0);
    ctx.lineTo(rim.rx * 0.6, 0);
    ctx.quadraticCurveTo(rim.rx * 0.85, 0, rim.rx * 0.9, -h * 0.2);
    ctx.lineTo(rim.rx, rim.y);
    ctx.ellipse(0, rim.y, rim.rx, rim.ry, 0, 0, Math.PI);
    ctx.closePath();
    ink(ctx, "#7FC3E8", line);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.moveTo(-rim.rx * 0.55, 0);
    ctx.lineTo(-rim.rx * 0.65, h * 0.14);
    ctx.moveTo(rim.rx * 0.55, 0);
    ctx.lineTo(rim.rx * 0.65, h * 0.14);
    ctx.stroke();
    // Foam over the rim, more while it is scrubbed.
    const puffs = 4 + Math.round(foam * 4);
    for (let k = 0; k < puffs; k += 1) {
      const x = -rim.rx * 0.82 + (k / (puffs - 1)) * rim.rx * 1.64;
      const r = w * (0.07 + 0.035 * Math.sin(k * 2.3 + 1)) * (0.8 + foam * 0.4);
      ellipse(ctx, x, rim.y + rim.ry * 0.5 - r * 0.3, r, r * 0.85);
      ink(ctx, "#FFFFFF", line * 0.8);
    }
  }

  // The hose's nozzle, pointing along angle from where it is held, (0, 0),
  // with the hose running down off the stage. n is its size.
  function drawNozzle(ctx, n, angle, line) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(0, n * 0.2, n * 0.12, n * 0.3, n * 0.1, n * 0.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = n * 0.16 + line * 2;
    ctx.stroke();
    ctx.strokeStyle = HOSE;
    ctx.lineWidth = n * 0.16;
    ctx.stroke();
    ctx.save();
    ctx.rotate(angle);
    // The grip, a green band and the spout.
    ctx.beginPath();
    ctx.rect(-n * 0.06, -n * 0.1, n * 0.32, n * 0.2);
    ink(ctx, BRASS, line);
    ctx.beginPath();
    ctx.rect(n * 0.26, -n * 0.11, n * 0.06, n * 0.22);
    ink(ctx, HOSE, line);
    ctx.beginPath();
    ctx.moveTo(n * 0.32, -n * 0.08);
    ctx.lineTo(n * 0.47, -n * 0.05);
    ctx.lineTo(n * 0.47, n * 0.05);
    ctx.lineTo(n * 0.32, n * 0.08);
    ctx.closePath();
    ink(ctx, BRASS_DARK, line);
    ctx.beginPath();
    ctx.moveTo(0, -n * 0.05);
    ctx.lineTo(n * 0.2, -n * 0.05);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = n * 0.03;
    ctx.stroke();
    ctx.restore();
  }

  // The stream along points (stage pixels), flowing (flow, seconds), and,
  // while it is landing, a crown of drops thrown up where it lands.
  function drawWater(ctx, points, width, line, landing, flow) {
    polyline(ctx, points);
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + line * 2;
    ctx.stroke();
    ctx.strokeStyle = WATER;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash([width * 1.4, width * 1.1]);
    ctx.lineDashOffset = -flow * width * 14;
    ctx.strokeStyle = FOAM;
    ctx.lineWidth = width * 0.34;
    ctx.stroke();
    ctx.setLineDash([]);
    if (!landing) return;
    const n = points.length;
    const x = points[n - 2];
    const y = points[n - 1];
    for (let k = 0; k < 6; k += 1) {
      const phase = (flow * 2.4 + k / 6) % 1;
      const turn = -Math.PI / 2 + (k - 2.5) * 0.42;
      const reach = width * (0.6 + phase * 2.6);
      const r = width * 0.32 * (1 - phase * 0.5);
      ellipse(ctx, x + Math.cos(turn) * reach, y + Math.sin(turn) * reach * 0.9 + phase * phase * width * 2.6, r, r);
      ink(ctx, WATER, line * 0.8);
    }
    ellipse(ctx, x, y + width * 0.2, width * 1.1, width * 0.45);
    ink(ctx, FOAM, line * 0.8);
  }

  // A puddle the hose has made; size is half its width.
  function drawPuddle(ctx, size, line) {
    ellipse(ctx, 0, 0, size, size * 0.3);
    ctx.fillStyle = "rgba(127, 195, 232, 0.8)";
    ctx.fill();
    ctx.strokeStyle = "rgba(59, 53, 96, 0.3)";
    ctx.lineWidth = line;
    ctx.stroke();
    ellipse(ctx, -size * 0.25, -size * 0.07, size * 0.35, size * 0.07);
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.fill();
  }

  // The highest a curve from a over b to c (heights) goes.
  function quadTop(a, b, c) {
    const d = a - 2 * b + c;
    const t = d > 0 ? (a - b) / d : -1;
    if (t <= 0 || t >= 1) return Math.min(a, c);
    return (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c;
  }

  // A bone in a mound of earth, dug out (0, an end showing, to 1, all of it
  // up) from a hole that opens as it comes.
  function drawBone(ctx, size, out, line) {
    ellipse(ctx, 0, 0, size * 0.42, size * 0.13);
    ink(ctx, "#9C6236", line);
    ellipse(ctx, 0, -size * 0.02, size * (0.16 + 0.16 * out), size * (0.04 + 0.05 * out));
    ctx.fillStyle = "#5E3A22";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-size, -size * 1.2, size * 2, size * 1.2);
    ctx.clip();
    // End first out of the hole, tipping over as it comes.
    ctx.translate(0, size * lerp(0.22, -0.2, out));
    ctx.rotate(lerp(-1.1, -0.55, out));
    const end = size * 0.32;
    const knob = size * 0.11;
    for (const side of [-1, 1]) {
      for (const k of [-1, 1]) {
        ellipse(ctx, side * end, k * knob * 0.9 - size * 0.18, knob, knob);
        ink(ctx, "#FFF3DC", line);
      }
    }
    ctx.beginPath();
    ctx.rect(-end, -size * 0.18 - knob * 0.75, end * 2, knob * 1.5);
    ink(ctx, "#FFF3DC", line);
    for (const side of [-1, 1]) {
      for (const k of [-1, 1]) {
        ellipse(ctx, side * end, k * knob * 0.9 - size * 0.18, knob - line * 0.6, knob - line * 0.6);
        ctx.fillStyle = "#FFF3DC";
        ctx.fill();
      }
    }
    ctx.restore();
    // The mound's near side, lower as the hole opens.
    ellipse(ctx, 0, size * (0.02 + 0.03 * out), size * 0.42, size * (0.1 - 0.025 * out));
    ctx.fillStyle = "#B07443";
    ctx.fill();
  }

  const POOP = "#8B5A33";
  const POOP_CREASE = "#5E3A22";
  const POOP_SHINE = "rgba(255, 240, 215, 0.6)";
  const CAN = "#6DB487";
  const CAN_DARK = "#4C9268";
  const CAN_LID = "#83C79B";
  const CAN_INSIDE = "#2F4A3B";
  const PAN = "#F2C14E";
  const PAN_DARK = "#D99A2B";
  const STICK = "#4FA3D9";
  const GRIP = "#E8574B";

  // A poop's outline, in halves of its width, sitting on (0, 0): three
  // soft tiers, each a little narrower, and a curl on top.
  const POOP_SHAPE = [
    [-0.98, -0.16], [-0.9, -0.44], [-0.6, -0.58], [-0.72, -0.72], [-0.52, -0.92], [-0.32, -0.98],
    [-0.42, -1.12], [-0.22, -1.32], [0.06, -1.5], [0.16, -1.34], [0.38, -1.14], [0.34, -0.98],
    [0.6, -0.9], [0.72, -0.7], [0.58, -0.58], [0.9, -0.46], [1, -0.2], [0.84, -0.01], [0, 0.04], [-0.8, -0.01],
  ];

  // A poop, `size` wide, sitting on (0, 0). squash (0 to 1) flattens it
  // as it lands; small leaves out its shadow (one in the scooper or
  // dropping into the can).
  function drawPoop(ctx, size, line, squash = 0, small = false) {
    const w = size / 2;
    if (!small) {
      ellipse(ctx, 0, 0, w * 1.1, w * 0.22);
      ctx.fillStyle = SHADOW;
      ctx.fill();
    }
    ctx.save();
    ctx.scale(1 + squash * 0.3, 1 - squash * 0.35);
    smoothShape(ctx, POOP_SHAPE.map(([x, y]) => [x * w, y * w]));
    ink(ctx, POOP, line);
    // Where each tier sits on the one under it.
    crease(ctx, [[-0.62 * w, -0.58 * w], [-0.04 * w, -0.48 * w], [0.58 * w, -0.58 * w]], Math.max(1.2, line * 1.1), POOP_CREASE, 0.3);
    crease(ctx, [[-0.34 * w, -0.98 * w], [0.02 * w, -0.9 * w], [0.36 * w, -0.98 * w]], Math.max(1.1, line), POOP_CREASE, 0.3);
    // A shine up on the left of each tier.
    ctx.strokeStyle = POOP_SHINE;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.2, w * 0.1);
    for (const [x, y, r] of [[-0.42, -0.3, 0.4], [-0.3, -0.74, 0.3], [-0.14, -1.12, 0.18]]) {
      ctx.beginPath();
      ctx.arc(x * w, y * w, r * w, Math.PI * 1.08, Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // The trash can standing on (0, 0), `w` wide. Its lid lifts (open, 0 to
  // 1) on a hinge at its back left; falling: poops dropping in, each this
  // far over the opening (in can widths), smaller as they go in.
  function drawCan(ctx, w, open, line, falling = []) {
    const h = w * 1.1;
    const top = w * 0.5;
    const bottom = w * 0.42;
    const ry = w * 0.12;
    ellipse(ctx, 0, 0, w * 0.6, w * 0.11);
    ctx.fillStyle = SHADOW;
    ctx.fill();
    // The body, a little wider at the top, with a rounded foot.
    ctx.beginPath();
    ctx.moveTo(-top, -h);
    ctx.lineTo(-bottom, -w * 0.08);
    ctx.quadraticCurveTo(-bottom * 0.96, 0, -bottom * 0.8, w * 0.01);
    ctx.quadraticCurveTo(0, w * 0.06, bottom * 0.8, w * 0.01);
    ctx.quadraticCurveTo(bottom * 0.96, 0, bottom, -w * 0.08);
    ctx.lineTo(top, -h);
    ctx.ellipse(0, -h, top, ry, 0, 0, Math.PI);
    ctx.closePath();
    ink(ctx, CAN, line);
    // Upright ridges, and a band near the top.
    for (const k of [-0.5, 0, 0.5]) {
      crease(ctx, [[k * bottom, -w * 0.12], [k * lerp(bottom, top, 0.5), -h * 0.5], [k * top, -h * 0.8]], Math.max(2, w * 0.05), CAN_DARK, 0.15);
    }
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.84, lerp(bottom, top, 0.84), ry * 0.9, 0, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = CAN_DARK;
    ctx.lineWidth = Math.max(2, w * 0.045);
    ctx.stroke();
    // The opening: its rim and the dark inside.
    ellipse(ctx, 0, -h, top, ry);
    ink(ctx, CAN_DARK, line);
    ellipse(ctx, 0, -h + ry * 0.15, top * 0.86, ry * 0.7);
    ctx.fillStyle = CAN_INSIDE;
    ctx.fill();
    for (const above of falling) {
      const t = clamp(above / 0.9, 0, 1);
      if (t <= 0) continue;
      ctx.save();
      ctx.translate(0, -h - above * w + ry * 0.4);
      const shrink = 0.4 + 0.6 * t;
      ctx.scale(shrink, shrink);
      drawPoop(ctx, w * 0.32, line / shrink, 0, true);
      ctx.restore();
    }
    // The lid, turned up from the back left.
    ctx.save();
    ctx.translate(-top - w * 0.04, -h - ry * 0.3);
    ctx.rotate(-open * 1.3);
    ctx.translate(top + w * 0.04, 0);
    ctx.beginPath();
    ctx.ellipse(0, 0, top + w * 0.06, ry * 1.15, 0, 0, Math.PI);
    ctx.lineTo(-top - w * 0.06, -ry * 0.2);
    ctx.ellipse(0, -ry * 0.2, top + w * 0.06, ry * 2.3, 0, Math.PI, 0);
    ctx.closePath();
    ink(ctx, CAN_LID, line);
    ctx.beginPath();
    ctx.ellipse(0, 0, top + w * 0.06, ry * 1.15, 0, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = CAN_DARK;
    ctx.lineWidth = line;
    ctx.stroke();
    // Its handle.
    ctx.beginPath();
    ctx.moveTo(-w * 0.16, -ry * 2.2);
    ctx.bezierCurveTo(-w * 0.16, -ry * 3.6, w * 0.16, -ry * 3.6, w * 0.16, -ry * 2.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = w * 0.07 + line * 2;
    ctx.stroke();
    ctx.strokeStyle = CAN_DARK;
    ctx.lineWidth = w * 0.07;
    ctx.stroke();
    ctx.restore();
  }

  // Where the scooper's handle ends, from its pan's lip, for a scooper `w`
  // wide leaning `lean` (pan widths across) and turned by tilt.
  function scooperTip(w, lean, tilt) {
    const x = lean * w;
    const y = -w * 2.15;
    return { x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt) };
  }

  // The pooper scooper, `w` wide, its pan's lip on (0, 0): the handle goes
  // up from the back of the pan, leaning (lean, in pan widths across), and
  // the whole of it is turned by tilt round the lip. It holds `load` poops.
  function drawScooper(ctx, w, load, lean, tilt, line) {
    ctx.save();
    ctx.rotate(tilt);
    const tip = [lean * w, -w * 2.15];
    const base = [0, -w * 0.4];
    // The handle and its red grip.
    ctx.lineCap = "round";
    for (const [color, width, from, to] of [[STICK, w * 0.12, 0, 0.84], [GRIP, w * 0.2, 0.74, 1]]) {
      ctx.beginPath();
      ctx.moveTo(lerp(base[0], tip[0], from), lerp(base[1], tip[1], from));
      ctx.lineTo(lerp(base[0], tip[0], to), lerp(base[1], tip[1], to));
      ctx.strokeStyle = INK;
      ctx.lineWidth = width + line * 2;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    // The pan's back and floor.
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -w * 0.06);
    ctx.lineTo(-w * 0.44, -w * 0.42);
    ctx.quadraticCurveTo(0, -w * 0.54, w * 0.44, -w * 0.42);
    ctx.lineTo(w * 0.5, -w * 0.06);
    ctx.closePath();
    ink(ctx, PAN, line);
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, -w * 0.3);
    ctx.quadraticCurveTo(0, -w * 0.4, w * 0.44, -w * 0.3);
    ctx.strokeStyle = PAN_DARK;
    ctx.lineWidth = line;
    ctx.stroke();
    // What it holds, sitting in the pan.
    const spots = [[-0.2, -0.1, 0.36], [0.2, -0.11, 0.34], [0, -0.22, 0.32]];
    for (let k = 0; k < Math.min(load, spots.length); k += 1) {
      const [x, y, size] = spots[k];
      ctx.save();
      ctx.translate(x * w, y * w);
      drawPoop(ctx, size * w, line * 0.8, 0, true);
      ctx.restore();
    }
    // Its front lip.
    ctx.beginPath();
    ctx.moveTo(-w * 0.52, -w * 0.13);
    ctx.quadraticCurveTo(0, -w * 0.06, w * 0.52, -w * 0.13);
    ctx.lineTo(w * 0.5, 0);
    ctx.quadraticCurveTo(0, w * 0.06, -w * 0.5, 0);
    ctx.closePath();
    ink(ctx, PAN_DARK, line);
    ctx.restore();
  }

  // Lying in its doorway, facing right: its paws over the step (y = 0) and
  // its head up.
  function drawPeek(ctx, p, line) {
    // nod: 0 with its head up, 1 with its chin down on its paws, asleep.
    const { nod = 0, breath = 0 } = p;
    const chest = () => {
      ctx.beginPath();
      ctx.moveTo(-0.24, 0);
      ctx.bezierCurveTo(-0.26, -0.24, -0.16, -0.4, 0.0, -0.4);
      ctx.bezierCurveTo(0.14, -0.4, 0.22, -0.24, 0.2, 0);
    };
    ctx.save();
    ctx.scale(1, lerp(1, 0.8, nod) + breath * 0.035);
    chest();
    ctx.lineCap = "butt";
    ink(ctx, null, line * 2);
    ctx.lineCap = "round";
    ctx.fillStyle = p.fur || FUR;
    ctx.fill();
    ctx.save();
    chest();
    ctx.clip();
    // The bib, down the front of it.
    ctx.beginPath();
    furEdge([[0.02, -0.42], [-0.03, -0.26], [-0.05, -0.12], [-0.04, 0.02]], 0.022, 5).forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineTo(0.3, 0.02);
    ctx.lineTo(0.3, -0.42);
    ctx.closePath();
    ctx.fillStyle = CREAM;
    ctx.fill();
    ctx.restore();
    capsule(ctx, [-0.12, -0.27, 0.0, -0.235, 0.13, -0.265], 0.055, COLLAR, line);
    ellipse(ctx, 0.03, -0.185, 0.035, 0.035);
    ink(ctx, TAG, line);
    ctx.restore();
    // The far paw, then the near one, each with two toes.
    const paw = mix(CREAM, MUD, p.mud / PAWS_BY);
    for (const x of [lerp(0.13, 0.19, nod), lerp(-0.05, 0, nod)]) {
      ellipse(ctx, x, -PAW_H, 0.085, PAW_H * 1.15);
      ink(ctx, paw, line);
      ctx.beginPath();
      for (const toe of [0.03, 0.055]) {
        ctx.moveTo(x + toe, -0.006);
        ctx.lineTo(x + toe - 0.006, -PAW_H * 0.95);
      }
      ctx.lineWidth = line * 0.8;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(-0.02, lerp(-0.45, -0.235, nod) - breath * 0.012);
    ctx.rotate(p.tilt + nod * 0.06);
    drawHead(ctx, p, line);
    ctx.restore();
  }

  function drawPuppy(ctx, p, unit) {
    if (p.wet > 0) p = { ...p, fur: mix(FUR, FUR_WET, p.wet), furFar: mix(FUR_FAR, FUR_FAR_WET, p.wet) };
    ctx.save();
    ctx.scale(unit * p.face, unit);
    const line = clamp(unit * 0.011, 1.7, 3.2) / unit;
    if (p.peek) drawPeek(ctx, p, line);
    else if (p.rolled) drawRolled(ctx, p, line);
    else drawUpright(ctx, p, line);
    ctx.restore();
  }

  // The dog house's doorway, its step's middle at (x, y).
  function doorPath(ctx, x, y, width) {
    const half = width * DOOR_HALF;
    ctx.beginPath();
    ctx.moveTo(x - half, y);
    ctx.lineTo(x - half, y - width * DOOR_ARCH);
    ctx.arc(x, y - width * DOOR_ARCH, half, Math.PI, 0);
    ctx.lineTo(x + half, y);
    ctx.closePath();
  }

  // The doorway with its light on (glow, 0 to 1) and, when it is in, the
  // puppy: p as for drawPuppy, size its size and rise (0 to 1) how far it
  // has come forward out of the back of the house.
  function drawDoorway(ctx, width, glow, line, p = null, size = 0, rise = 1) {
    doorPath(ctx, 0, 0, width);
    ctx.fillStyle = DOOR_DARK;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const light = ctx.createRadialGradient(0, -width * DOOR_ARCH, 0, 0, -width * DOOR_ARCH, width * 0.42);
    light.addColorStop(0, "#FFDF94");
    light.addColorStop(1, "#D98F52");
    ctx.globalAlpha = glow;
    ctx.fillStyle = light;
    ctx.fillRect(-width, -width, width * 2, width * 2);
    ctx.restore();
    doorPath(ctx, 0, 0, width);
    ink(ctx, null, line);
    if (!p) return;
    ctx.save();
    if (rise < 1) {
      doorPath(ctx, 0, 0, width);
      ctx.clip();
      ctx.globalAlpha = rise;
    }
    // The head and nose reach forward: the whole of it sits in the middle.
    ctx.translate(-p.face * size * 0.03, 0);
    drawPuppy(ctx, { ...p, peek: true }, size * lerp(0.7, 1, rise));
    ctx.restore();
  }

  function drawBall(ctx, radius, spin) {
    const line = clamp(radius * 0.09, 1.5, 2.6);
    ellipse(ctx, 0, 0, radius, radius);
    ink(ctx, BALL, line);
    ctx.save();
    ellipse(ctx, 0, 0, radius, radius);
    ctx.clip();
    ctx.rotate(spin);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.05, radius * 0.38, 0, 0, TAU);
    ctx.lineWidth = radius * 0.22;
    ctx.strokeStyle = "#FFF6DA";
    ctx.stroke();
    ctx.restore();
    ellipse(ctx, 0, 0, radius, radius);
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ellipse(ctx, -radius * 0.38, -radius * 0.4, radius * 0.22, radius * 0.14, -0.6);
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.fill();
  }

  // The bowl, its foot on y = 0, with this much kibble in it.
  function drawBowl(ctx, unit, kibble) {
    const line = clamp(unit * 0.011, 1.7, 3);
    const w = unit * 0.27;
    const h = unit * 0.13;
    ctx.beginPath();
    ctx.moveTo(-w, -h);
    ctx.lineTo(w, -h);
    ctx.quadraticCurveTo(w * 0.95, -h * 0.2, w * 0.78, 0);
    ctx.lineTo(-w * 0.78, 0);
    ctx.quadraticCurveTo(-w * 0.95, -h * 0.2, -w, -h);
    ctx.closePath();
    ink(ctx, "#7FC3E8", line);
    // A bone on the side.
    const bone = unit * 0.05;
    ctx.save();
    ctx.translate(0, -h * 0.48);
    ctx.fillStyle = "#FFF6DA";
    ctx.strokeStyle = INK;
    ctx.lineWidth = line * 0.7;
    ctx.beginPath();
    ctx.roundRect?.(-bone * 1.3, -bone * 0.28, bone * 2.6, bone * 0.56, bone * 0.2);
    if (!ctx.roundRect) ctx.rect(-bone * 1.3, -bone * 0.28, bone * 2.6, bone * 0.56);
    for (const [x, y] of [[-1.3, -0.3], [-1.3, 0.3], [1.3, -0.3], [1.3, 0.3]]) {
      ctx.moveTo(x * bone + bone * 0.3, y * bone);
      ctx.arc(x * bone, y * bone, bone * 0.3, 0, TAU);
    }
    ctx.fill();
    ctx.restore();
    ellipse(ctx, 0, -h, w, h * 0.42);
    ink(ctx, "#A8DCF3", line);
    const mouth = bowlMouth(unit);
    ellipse(ctx, 0, mouth.y, mouth.rx, mouth.ry);
    ctx.fillStyle = "#5BA7CF";
    ctx.fill();
    if (kibble > 0) {
      drawFood(ctx, unit, line, clamp(kibble / KIBBLE, 0, 1));
      // The rim's front edge over the food, so the food is in the bowl.
      ctx.beginPath();
      ctx.ellipse(0, -h, w, h * 0.42, 0, 0, Math.PI);
      ctx.ellipse(0, mouth.y, mouth.rx, mouth.ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fillStyle = "#A8DCF3";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -h, w, h * 0.42, 0, 0, Math.PI);
      ctx.strokeStyle = INK;
      ctx.lineWidth = line;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, mouth.y, mouth.rx, mouth.ry, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.lineWidth = line * 0.55;
      ctx.stroke();
    }
  }

  // The bowl's open top (the dark inside, under its rim), for a bowl of
  // this unit with its foot on y = 0.
  function bowlMouth(unit) {
    const h = unit * 0.13;
    return { y: -h * 0.94, rx: unit * 0.27 * 0.8, ry: h * 0.28 };
  }

  // Where the food is in the bowl, this full (0 to 1): its top, an ellipse
  // on the bowl's open top when about three quarters full, lower in the
  // bowl (so only its front shows, the inside showing behind) when less,
  // and heaped up over the rim (by rise) when more. Seen through the open
  // top, or above it where it is heaped.
  function bowlFood(unit, full) {
    const mouth = bowlMouth(unit);
    const level = clamp(full / 0.72, 0, 1);
    return {
      mouth,
      x: 0,
      y: mouth.y + (1 - level) * mouth.ry * 1.55,
      rx: mouth.rx * lerp(0.88, 1, level),
      ry: mouth.ry * lerp(0.88, 1, level),
      rise: unit * 0.13 * 0.5 * clamp((full - 0.72) / 0.28, 0, 1),
    };
  }

  // Kibble packed into the bowl, back to front so the front pieces lie over
  // the ones behind, on a dark bed that shows between them.
  function drawFood(ctx, unit, line, full) {
    const food = bowlFood(unit, full);
    const { mouth } = food;
    // How high the food's top is over a point (px, py) on its foot: a dome
    // when heaped, flat otherwise.
    const lift = (px, py) => food.rise * Math.max(0, 1 - (px / food.rx) ** 2 - ((py - food.y) / food.ry) ** 2);
    // The food's outline: the front half of its foot, and over it the top
    // of its heap (sampled), all inside the bowl's open top unless heaped.
    const outline = () => {
      ctx.beginPath();
      ctx.ellipse(food.x, food.y, food.rx, food.ry, 0, 0, Math.PI);
      for (let step = 0; step <= 24; step += 1) {
        const px = food.rx * ((2 * step) / 24 - 1);
        const across = Math.sqrt(Math.max(0, 1 - (px / food.rx) ** 2));
        let top = food.y;
        for (let k = 0; k <= 12; k += 1) {
          const py = food.y + food.ry * across * (k / 6 - 1);
          top = Math.min(top, py - lift(px, py));
        }
        ctx.lineTo(px, Math.min(top, food.y - food.ry * across));
      }
      ctx.closePath();
    };
    ctx.save();
    // Below the open top's middle the food stays inside it; above, a heap
    // may stand over the back of the rim.
    ctx.beginPath();
    ctx.ellipse(0, mouth.y, mouth.rx, mouth.ry, 0, 0, TAU);
    ctx.rect(-mouth.rx, mouth.y - unit, mouth.rx * 2, unit);
    ctx.clip("nonzero");
    outline();
    ctx.fillStyle = "#6E4325";
    ctx.fill();
    // The pieces, on a jittered grid over the food's foot, each lifted to
    // the heap's top; the same pieces every time, fewer as it goes down.
    const rng = seeded(5);
    const size = unit * 0.017;
    const pieces = [];
    for (let row = -1; row <= 8; row += 1) {
      for (let column = -12; column <= 12; column += 1) {
        const jx = (rng() - 0.5) * 0.9;
        const jy = (rng() - 0.5) * 0.9;
        const tone = rng();
        const turn = rng() * TAU;
        const px = (column + jx + (row % 2) * 0.5) * size * 1.55;
        const py = food.y - food.ry + (row + jy) * food.ry * 0.27;
        if (((px / food.rx) ** 2 + ((py - food.y) / food.ry) ** 2) > 1.02) continue;
        pieces.push({ x: px, y: py - lift(px, py), tone, turn });
      }
    }
    pieces.sort((a, b) => a.y - b.y);
    ctx.lineWidth = line * 0.5;
    ctx.strokeStyle = INK;
    for (const piece of pieces) {
      ellipse(ctx, piece.x, piece.y, size, size * 0.75, piece.turn);
      ctx.fillStyle = piece.tone < 0.4 ? "#A8693A" : piece.tone < 0.8 ? "#C08048" : "#8F5530";
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintYard(ctx, W, H, geo) {
    const { horizon: hz, unit: L } = geo;
    const rng = seeded(31);
    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, "#BDE6F6");
    sky.addColorStop(1, "#E6F6FB");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, hz);
    // Sun and clouds.
    ellipse(ctx, W * 0.14, hz * 0.28, Math.min(W, hz) * 0.12, Math.min(W, hz) * 0.12);
    ctx.fillStyle = "#FFE6A7";
    ctx.fill();
    const cloud = (x, y, size) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      for (const [dx, dy, r] of [[0, 0, 0.5], [0.45, 0.08, 0.38], [-0.45, 0.1, 0.34], [0.15, -0.25, 0.4]]) {
        ellipse(ctx, x + dx * size, y + dy * size, r * size, r * size * 0.8);
        ctx.fill();
      }
    };
    cloud(W * 0.55, hz * 0.3, Math.min(W * 0.12, hz * 0.3));
    cloud(W * 0.86, hz * 0.18, Math.min(W * 0.08, hz * 0.22));
    // The fence.
    const fenceTop = hz - Math.min(L * 0.55, hz * 0.55);
    const line = clamp(L * 0.01, 1.5, 2.6);
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    for (const y of [fenceTop + (hz - fenceTop) * 0.3, fenceTop + (hz - fenceTop) * 0.72]) {
      ctx.beginPath();
      ctx.rect(-4, y - L * 0.03, W + 8, L * 0.06);
      ink(ctx, "#F3E3C3", line);
    }
    const board = Math.max(22, L * 0.16);
    const gap = board * 0.35;
    for (let x = -board * 0.3; x < W + board; x += board + gap) {
      ctx.beginPath();
      ctx.moveTo(x, hz + 2);
      ctx.lineTo(x, fenceTop + board * 0.4);
      ctx.lineTo(x + board / 2, fenceTop);
      ctx.lineTo(x + board, fenceTop + board * 0.4);
      ctx.lineTo(x + board, hz + 2);
      ctx.closePath();
      ink(ctx, "#FFF6DA", line);
    }
    // Grass, with soft mowing stripes and tufts.
    const grass = ctx.createLinearGradient(0, hz, 0, H);
    const [far, near] = Festive.ground(["#A9DB8B", "#8BCB6F"]);
    grass.addColorStop(0, far);
    grass.addColorStop(1, near);
    ctx.fillStyle = grass;
    ctx.fillRect(0, hz, W, H - hz);
    ctx.beginPath();
    ctx.moveTo(0, hz);
    ctx.lineTo(W, hz);
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
    const stripe = Math.max(40, W * 0.14);
    if (Festive.SNOW) Festive.drifts(ctx, W, hz, H);
    else for (let x = -H; x < W + H; x += stripe * 2) {
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + stripe, H);
      ctx.lineTo(x + stripe + (H - hz) * 0.35, hz);
      ctx.lineTo(x + (H - hz) * 0.35, hz);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(59, 110, 60, 0.45)";
    ctx.lineWidth = line * 0.8;
    for (let index = 0; index < 26; index += 1) {
      const x = rng() * W;
      const y = hz + 10 + rng() * (H - hz - 14);
      const size = 4 + rng() * 5;
      ctx.beginPath();
      ctx.moveTo(x - size, y - size);
      ctx.lineTo(x, y);
      ctx.lineTo(x + size * 0.2, y - size * 1.4);
      ctx.moveTo(x, y);
      ctx.lineTo(x + size, y - size * 0.9);
      ctx.stroke();
    }
    // Flowers along the fence, or snow on it. At Christmas lights on it too,
    // a tree with presents, and candy canes.
    if (Festive.SNOW) {
      for (let x = -board * 0.3; x < W + board; x += board + gap) {
        Festive.cap(ctx, [[x - board * 0.04, fenceTop + board * 0.42], [x + board / 2, fenceTop], [x + board * 1.04, fenceTop + board * 0.42]], board * 0.2, line * 0.7);
      }
    }
    if (Festive.CHRISTMAS) {
      const span = Math.max(130, W / Math.max(2, Math.round(W / 260)));
      for (let x = 0; x < W; x += span) {
        const y = fenceTop + (hz - fenceTop) * 0.3;
        Festive.lights(ctx, x, y, x + span, y, L * 0.07, Math.max(20, L * 0.13), clamp(L * 0.03, 4, 7), Math.round(x / span) * 3);
      }
      Festive.tree(ctx, geo.tree.x, geo.tree.y, geo.tree.h);
      const cane = L * 0.26;
      for (const side of [-1, 1]) Festive.candyCane(ctx, geo.house.x + side * geo.house.width * 0.62, geo.house.y + cane * 0.12, cane, side * 0.08);
    }
    const petals = ["#FFD7DB", "#FFFFFF", "#E3DCFA", "#FFE6A7"];
    for (let index = 0; index < 9 && !Festive.SNOW; index += 1) {
      const x = (index + 0.3 + rng() * 0.4) * (W / 9);
      const y = hz + 6 + rng() * Math.min(26, L * 0.12);
      const r = Math.max(3.5, L * 0.022);
      ctx.fillStyle = petals[index % petals.length];
      for (let k = 0; k < 5; k += 1) {
        const a = (k / 5) * TAU;
        ellipse(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, r * 0.8);
        ctx.fill();
      }
      ellipse(ctx, x, y, r * 0.6, r * 0.6);
      ctx.fillStyle = "#F2C14E";
      ctx.fill();
    }
    // The dog house, back on the right.
    const house = geo.house;
    const hw = house.width;
    const hh = hw * HOUSE_WALL;
    const hx = house.x;
    const hy = house.y;
    ellipse(ctx, hx, hy, hw * 0.62, hw * 0.08);
    ctx.fillStyle = SHADOW;
    ctx.fill();
    ctx.beginPath();
    ctx.rect(hx - hw / 2, hy - hh, hw, hh);
    ink(ctx, "#F0B27A", line);
    ctx.strokeStyle = "rgba(59, 53, 96, 0.25)";
    ctx.lineWidth = line * 0.8;
    for (let k = 1; k < 4; k += 1) {
      ctx.beginPath();
      ctx.moveTo(hx - hw / 2, hy - hh * (k / 4));
      ctx.lineTo(hx + hw / 2, hy - hh * (k / 4));
      ctx.stroke();
    }
    doorPath(ctx, hx, hy, hw);
    ink(ctx, DOOR_DARK, line);
    ctx.beginPath();
    ctx.moveTo(hx - hw * HOUSE_EAVES, hy - hh + hw * 0.02);
    ctx.lineTo(hx, hy - hw * HOUSE_PEAK);
    ctx.lineTo(hx + hw * HOUSE_EAVES, hy - hh + hw * 0.02);
    ctx.lineTo(hx + hw * 0.5, hy - hh + hw * 0.08);
    ctx.lineTo(hx, hy - hh - hw * 0.34);
    ctx.lineTo(hx - hw * 0.5, hy - hh + hw * 0.08);
    ctx.closePath();
    ink(ctx, "#E8574B", line);
    ctx.beginPath();
    ctx.moveTo(hx - hw * 0.5, hy - hh + hw * 0.06);
    ctx.lineTo(hx, hy - hh - hw * 0.34);
    ctx.lineTo(hx + hw * 0.5, hy - hh + hw * 0.06);
    ctx.closePath();
    ink(ctx, "#F0B27A", line);
    const eaves = hy - hh + hw * 0.02;
    const bulb = clamp(hw * 0.03, 3.5, 7);
    Festive.lights(ctx, hx - hw * 0.5, eaves + hw * 0.05, hx, hy - hh - hw * 0.3, -hw * 0.01, hw * 0.13, bulb);
    Festive.lights(ctx, hx, hy - hh - hw * 0.3, hx + hw * 0.5, eaves + hw * 0.05, -hw * 0.01, hw * 0.13, bulb, 2);
    if (Festive.SNOW) Festive.cap(ctx, [[hx - hw * HOUSE_EAVES, eaves - hw * 0.02], [hx, hy - hw * HOUSE_PEAK], [hx + hw * HOUSE_EAVES, eaves - hw * 0.02]], hw * 0.075, line);
    Festive.wreath(ctx, hx, hy - hh - hw * 0.07, hw * 0.12, line);
  }

  // options as for PetKit.board, plus sound: { yip, bark, pant, whine,
  // crunch, pour, boing, squeak, splash, bubble, shake, pop, scoop, point,
  // miss, best, plop, scrape, lid, trash }.
  function create(options) {
    const sound = options.sound || {};
    const play = (name, ...args) => sound[name]?.(...args);
    let geo = null;
    let kit = null;
    let puppySprite;
    let shadowSprite;
    let ballSprite;
    let ballShadowSprite;
    let bowlSprite;
    let tubBackSprite;
    let tubFrontSprite;
    let boneSprite;
    let waterSprite;
    let hoseSprite;
    let hoseButton = null;
    // The dog house's doorway, over the painted one while its light is on.
    let doorSprite;
    let doorGlow = 0;
    // Feed glows a while after a sniff at an empty bowl.
    let feedWantedUntil = 0;
    const random = Math.random;
    // Its care (pet-care.js) and how it looks because of it.
    let care = null;
    let look = null;
    let tendedAt = -Infinity;
    let savedAt = -Infinity;
    const talker = PetTalk.createTalker(random);
    // The bath: a tub out on the grass, and how clean the bath has made it.
    const tub = { shown: false, x: 0, y: 0, foam: 0 };
    // The Bones game and its bone.
    let game = null;
    let resultsUntil = 0;
    // digs of need so far, out how far up it is drawn, rub the finger travel
    // toward the next dig, dugAt the last dig's time.
    const bone = { shown: false, x: 0, y: 0, digs: 0, need: 0, out: 0, rub: 0, dugAt: -Infinity };
    // The last bones' spots (see boneSpot), newest last, kept from game to
    // game.
    const recentBones = [];
    // The hose: out (on) while its button is pressed in, coming up or going
    // down (show, 0 to 1). Each finger on the stage aims it, by pointer id,
    // newest last. The stream grows from the nozzle (head, 0 to 1 along it)
    // and, once the water stops, falls away behind (tail). land is where it
    // lands, swinging after the finger; hitting what it lands on.
    const hose = {
      on: false, show: 0, fingers: new Map(), aim: null, land: { x: 0, y: 0 }, x: 0, angle: -Math.PI / 2,
      spraying: false, head: 0, tail: 0, flow: 0, squirtUntil: 0, lastAt: -Infinity, soundAt: -Infinity,
      splashAt: -Infinity, hitting: null, sprays: 0, washing: false,
    };
    // Puddles where it lands: { sprite, x, y, size, life, fedAt }.
    const puddles = [];
    // Poops on the grass, in care.poops's order, in stage pixels, and ones
    // on their way into the scooper: { sprite, x, y, landedAt }, flying
    // ones also { from, t0 }. Their sprites come from a pool.
    const poopPool = [];
    const yardPoops = [];
    const flyingPoops = [];
    let poopLine = 0;
    // The trash can at the back of the yard: its lid (open, 0 to 1, going
    // to openTo, shut again at shutAt) and the poops dropping into it
    // ({ h: how high over the opening, in can widths, v: speed }).
    let canSprite;
    const can = { x: 0, y: 0, w: 0, open: 0, openTo: 0, shutAt: 0, falling: [], hopAt: -Infinity };
    // The pooper scooper, x and y its pan's lip: resting by the can, held
    // (in the finger `held`, offset from it), flying (fly: { from, to, t0,
    // dur, then, home }) or tipping into the can (dump: { t0, count,
    // dropped, done }). jobs: the poops (and "trash") taps asked for.
    let scooperSprite;
    const scooper = {
      x: 0, y: 0, w: 0, rest: { x: 0, y: 0 }, mode: "rest", held: null, offset: { x: 0, y: 0 },
      fly: null, dump: null, jobs: [], lean: -0.55, swing: 0, lastX: 0, finger: null,
      hopAt: -Infinity, scoopedAt: -Infinity, fullAt: -Infinity, fullSaidAt: -Infinity, trashLine: 0, tidyLine: 0,
    };

    const pup = {
      x: 0, y: 0, face: 1, sit: 1, rolled: false, stride: 0, legPhase: 0,
      hop: 0, hopV: 0, wagPhase: 0, wagAmp: 0.25, wagRate: 5, wag: 0,
      mouth: 0.35, tongue: true, eyes: "open", blinkUntil: 0, nextBlink: 2,
      tilt: 0, tiltTarget: 0, nextTilt: 3, headDown: 0, ear: 0,
      state: "idle", since: 0, target: null, petting: 0, lastStroke: -10,
      nextHeart: 0, nextYip: 0, biteAt: 0, lickUntil: 0, quietSince: 0,
      hasBall: false, lead: null, pantedAt: -Infinity,
      grow: 1, mud: 0, shake: 0, wet: 0, frolic: null,
      // hand: the finger carrying it ({ id, over: over the house, back:
      // where it was }), tuck how much smaller it is over the house, trip
      // the way it is drawn between the grass, a hand and the doorway, and
      // arrived when it got into the house.
      hand: null, tuck: 0, trip: null, arrived: -Infinity,
      // In the house: nod is how far its head has gone down (1: asleep).
      nod: 0, yawned: false, nextSnore: 0,
    };
    const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, held: null, lastBounce: 0 };
    const bowl = { x: 0, y: 0, kibble: 0 };

    function setState(state, target = null) {
      // Each sniff at an empty bowl whines once, however the last one ended.
      if (state === "sniff") pup.whined = false;
      // Into or out of a hand or the house, it is drawn on its way there.
      const off = ["held", "inside"];
      if (state !== pup.state && (off.includes(state) || off.includes(pup.state))) {
        const from = drawnAt();
        if (state !== "held") {
          pup.hand = null;
          Object.assign(pup, state === "inside" ? doorstep() : clampGround(pup.x, pup.y));
        }
        pup.trip = kit.reducedMotion() ? null : { from, start: kit.clock };
        if (state === "inside") pup.arrived = kit.clock + (pup.trip ? TRIP_FOR : 0);
        Object.assign(pup, { nod: 0, yawned: false });
      }
      pup.state = state;
      pup.since = kit.clock;
      pup.target = target;
      kit.note(`puppy ${state}`);
    }

    function bounds() {
      return { left: geo.left, right: geo.right, top: geo.top, bottom: geo.bottom };
    }

    function clampGround(x, y) {
      const b = bounds();
      return { x: clamp(x, b.left, b.right), y: clamp(y, b.top, b.bottom) };
    }

    // Further back is a little smaller.
    function depth(y) {
      return lerp(0.84, 1, clamp((y - geo.top) / Math.max(1, geo.bottom - geo.top), 0, 1));
    }

    // Its size on the stage: further back is smaller, and it grows up.
    function scale() {
      return depth(pup.y) * pup.grow;
    }

    // Where its feet are drawn and how big: where it is, or on the way.
    function drawnAt() {
      const at = {
        x: pup.x,
        y: pup.y - pup.hop,
        s: pup.state === "inside" ? doorScale() : scale() * lerp(1, 0.75, pup.tuck),
      };
      if (!pup.trip) return at;
      const { from, start } = pup.trip;
      const t = smooth((kit.clock - start) / TRIP_FOR);
      return {
        x: lerp(from.x, at.x, t),
        y: lerp(from.y, at.y, t) - Math.sin(t * Math.PI) * geo.unit * 0.12,
        s: lerp(from.s, at.s, t),
      };
    }

    function mouthPoint() {
      const s = scale() * geo.unit;
      const sit = pup.sit;
      let hx = lerp(0.38, 0.22, sit);
      let hy = lerp(-0.74, -0.96, sit);
      hx = lerp(hx, 0.47, pup.headDown);
      hy = lerp(hy, -0.3, pup.headDown);
      const turn = pup.tilt + pup.headDown * 0.6;
      const mx = hx + Math.cos(turn) * 0.2 - Math.sin(turn) * 0.13;
      const my = hy + Math.sin(turn) * 0.2 + Math.cos(turn) * 0.13;
      return { x: pup.x + pup.face * mx * s, y: pup.y - pup.hop + my * s };
    }

    // The panting lasts 1.8 s: quick taps on its tummy do not stack it.
    function pant() {
      if (kit.clock - pup.pantedAt < 1.6) return;
      pup.pantedAt = kit.clock;
      play("pant");
    }

    function hop(power = 1) {
      if (pup.rolled || pup.hop > 1) return;
      pup.hopV = geo.unit * 1.9 * power;
    }

    // Moves toward a point; true once there.
    function runTo(tx, ty, speed, dt) {
      const dx = tx - pup.x;
      const dy = ty - pup.y;
      const distance = Math.hypot(dx, dy);
      if (Math.abs(dx) > geo.unit * 0.04) pup.face = dx > 0 ? 1 : -1;
      const step = speed * dt;
      pup.stride = approach(pup.stride, speed > geo.unit * 1.8 ? 1 : 0.7, 10, dt);
      pup.sit = toward(pup.sit, 0, dt * 6);
      pup.legPhase += (step / geo.unit) * 9;
      if (distance <= step || distance < 1) {
        pup.x = tx;
        pup.y = ty;
        return true;
      }
      pup.x += (dx / distance) * step;
      pup.y += (dy / distance) * step;
      return false;
    }

    function settle(dt, sit = 1) {
      pup.stride = approach(pup.stride, 0, 12, dt);
      if (pup.stride < 0.02) pup.stride = 0;
      pup.sit = toward(pup.sit, sit, dt * 5);
    }

    function happy(seconds = 1.2) {
      pup.wagUntil = kit.clock + seconds;
    }

    function startChase() {
      if (pup.state === "eat" || pup.state === "toBowl") return;
      pup.rolled = false;
      setState("chase");
    }

    function dropBall(kick = 0) {
      if (!pup.hasBall) return;
      pup.hasBall = false;
      ball.held = null;
      const mouth = mouthPoint();
      const ground = clampGround(mouth.x + pup.face * geo.unit * 0.12, pup.y + geo.unit * 0.04);
      ball.x = ground.x;
      ball.y = ground.y;
      ball.z = Math.max(0, pup.y - mouth.y - geo.ballRadius);
      ball.vx = pup.face * kick;
      ball.vy = 0;
      ball.vz = 0;
    }

    function updateBall(dt) {
      if (ball.held !== null) return;
      const g = geo.unit * 9;
      const b = bounds();
      ball.vz -= g * dt;
      ball.z += ball.vz * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        if (ball.vz < -geo.unit * 0.9) {
          if (kit.clock - ball.lastBounce > 0.12) play("boing", clamp(-ball.vz / (geo.unit * 6), 0.2, 1));
          ball.lastBounce = kit.clock;
          ball.vz = -ball.vz * 0.48;
        } else ball.vz = 0;
      }
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      const drag = Math.exp((ball.z > 0 ? -0.3 : -2.4) * dt);
      ball.vx *= drag;
      ball.vy *= drag;
      const r = geo.ballRadius;
      if (ball.x < r) { ball.x = r; ball.vx = Math.abs(ball.vx) * 0.6; }
      if (ball.x > geo.width - r) { ball.x = geo.width - r; ball.vx = -Math.abs(ball.vx) * 0.6; }
      if (ball.y < b.top) { ball.y = b.top; ball.vy = Math.abs(ball.vy) * 0.6; }
      if (ball.y > b.bottom) { ball.y = b.bottom; ball.vy = -Math.abs(ball.vy) * 0.6; }
      // The bowl is in the way: the ball bounces off it, so it never comes
      // to rest on top of it.
      const reachX = geo.unit * 0.27 + r * 0.8;
      const reachY = geo.unit * 0.09 + r * 0.3;
      if (ball.z < geo.unit * 0.13 && Math.abs(ball.x - bowl.x) < reachX && Math.abs(ball.y - bowl.y) < reachY) {
        const side = ball.x >= bowl.x ? 1 : -1;
        const room = side > 0 ? geo.width - r - bowl.x : bowl.x - r;
        ball.x = room >= reachX ? bowl.x + side * reachX : bowl.x - side * reachX;
        const away = ball.x >= bowl.x ? 1 : -1;
        ball.vx = away * Math.max(Math.abs(ball.vx) * 0.6, geo.unit * 0.3);
      }
      ball.spin += (ball.vx / Math.max(1, r)) * dt;
      if (Math.hypot(ball.vx, ball.vy) < 4 && ball.z === 0) {
        ball.vx = 0;
        ball.vy = 0;
      }
    }

    function ballMoving() {
      return ball.held === null && (ball.z > 0.5 || Math.hypot(ball.vx, ball.vy) > geo.unit * 0.2);
    }

    // ---------- Care ----------

    function tend(save = false) {
      const now = kit.now();
      PetCare.advance(care, now);
      look = PetCare.looks(care, now);
      pup.mud = look.levels.mud;
      pup.grow = look.size;
      tendedAt = kit.clock;
      if (save) {
        kit.save(care);
        savedAt = kit.clock;
      }
    }

    function showNeeds() {
      if (!look) return;
      const name = look.need;
      const busyNow = game || ["toTub", "bath", "shake", "eat", "toBowl", "dig", "toBone", "frolic", "toPoop", "poop", "held"].includes(pup.state) || sleepy();
      kit.think(name && !busyNow ? NEED_ICONS[name] : null);
      const help = name && !game ? PetCare.help("puppy", name) : null;
      const wanted = kit.clock < feedWantedUntil ? "feed" : help;
      kit.want(wanted === "feed" || wanted === "bath" || wanted === "game" ? wanted : null);
      kit.showButton("bath", look.shows.mud && !tub.shown);
    }

    function talk() {
      if (!look || kit.talking()) return;
      tend();
      kit.say(PetTalk.next(talker, PetTalk.facts("puppy", look, PetCare.KINDS.puppy.order)));
    }

    // Play fills its wish to play.
    function played(amount) {
      PetCare.relieve(care, "play", amount, kit.now());
    }

    // ---------- Dog house ----------

    function doorstep() {
      return { x: geo.house.x, y: geo.house.y };
    }

    // In its house, from its yawn on.
    function sleepy() {
      return pup.state === "inside" && kit.clock - pup.arrived >= LOOK_OUT;
    }

    // Its size in the doorway.
    function doorScale() {
      return Math.min(DOOR_FITS, scale());
    }

    // The whole house counts, roof and all.
    function overHouse(x, y, margin = 0) {
      const { x: hx, y: hy, width } = geo.house;
      return Math.abs(x - hx) <= width * HOUSE_EAVES + margin && y >= hy - width * HOUSE_PEAK - margin && y <= hy + margin;
    }

    // quiet: put back by a touch that was lost.
    function goInside(quiet = false) {
      dropBall();
      setState("inside");
      // Looking out at the yard.
      const face = geo.house.x > geo.width / 2 ? -1 : 1;
      Object.assign(pup, { face, rolled: false, stride: 0, hop: 0, hopV: 0, petting: 0, lead: null });
      if (quiet) return;
      happy(1.6);
      play("yip");
      play("point", 1);
      kit.float("pet-heart", geo.house.x, geo.house.y - geo.house.width * DOOR_TOP, { drift: 0, rise: 60 });
    }

    // Out it trots, clear of the door so the house can be seen and tapped.
    function comeOut() {
      setState("go", clampGround(lerp(geo.house.x, geo.home.x, 0.6), lerp(geo.top, geo.bottom, 0.35)));
      happy(1.6);
      play("yip");
    }

    function tapHouse() {
      if (pup.state === "inside") {
        comeOut();
        return;
      }
      if (busy() && !["chase", "bring"].includes(pup.state)) return;
      dropBall();
      pup.rolled = false;
      setState("toHouse");
    }

    // A finger moving on the puppy: a pull up picks it up, and a rub that
    // goes well clear of it takes it along. In its house any pull does.
    function pickUp(id, x, y, where, stroking) {
      if (game || hose.on || pup.hand || ball.held !== null && ball.held !== "mouth") return false;
      const inside = pup.state === "inside";
      if (where.inside !== inside || busy() && !["chase", "bring"].includes(pup.state)) return false;
      if (!inside && stroking) {
        const r = puppyRect();
        if (insideEllipse(x, y, r.x, r.y, r.rx * PULL_CLEAR, r.ry * PULL_CLEAR)) return false;
      } else if (!inside) {
        // One being petted is only rubbed.
        if (["petted", "rolled"].includes(pup.state)) return false;
        if (where.y - y <= Math.abs(x - where.x) * PULL_UP) return false;
      }
      dropBall();
      pup.hand = { id, over: false, back: { x: pup.x, y: pup.y, inside } };
      setState("held");
      Object.assign(pup, { rolled: false, hop: 0, hopV: 0, petting: 0, lead: null });
      carryPuppy(x, y);
      return true;
    }

    // Its middle just over the finger, all of it on the stage.
    function carryPuppy(x, y) {
      const s = scale() * geo.unit;
      const nextX = clamp(x, Math.min(s * 0.6, geo.width / 2), Math.max(geo.width - s * 0.6, geo.width / 2));
      if (Math.abs(nextX - pup.x) > 1.5) pup.face = nextX > pup.x ? 1 : -1;
      pup.x = nextX;
      pup.y = clamp(y + s * 0.38, Math.min(s, geo.bottom), geo.bottom);
      pup.hand.over = overHouse(x, y, geo.unit * 0.06);
      pup.quietSince = kit.clock;
    }

    // Let go over the house it goes in, and anywhere else it stands where it
    // is put. A touch that was lost (a palm, the screen dimming) puts it back.
    function putDown(x, y, lifted) {
      const { back } = pup.hand;
      pup.quietSince = kit.clock;
      if (lifted ? overHouse(x, y, Math.max(14, geo.unit * 0.12)) : back.inside) {
        goInside(!lifted);
        return;
      }
      if (!lifted) Object.assign(pup, { x: back.x, y: back.y });
      setState("idle");
      if (!back.inside) return;
      happy(1.6);
      play("yip");
    }

    // ---------- Bath ----------

    function startBath() {
      if (tub.shown || game) return;
      tend();
      if (!look.shows.mud) return;
      dropBall();
      ball.held = null;
      pup.rolled = false;
      const L = geo.unit;
      const spot = clampGround(geo.home.x, lerp(geo.top, geo.bottom, 0.5));
      Object.assign(tub, { shown: true, x: spot.x, y: spot.y + L * 0.02, foam: 0 });
      play("splash");
      setState("toTub", spot);
      showNeeds();
    }

    function endBath() {
      tub.shown = false;
      PetCare.relieve(care, "mud", 1, kit.now());
      tend(true);
    }

    // ---------- Hose ----------

    function nozzleSize() {
      return clamp(geo.unit * 0.75, 84, 190);
    }

    // Where the nozzle waits when nothing aims it.
    function hoseRest() {
      const n = nozzleSize();
      return clamp(geo.width * 0.62, n * 0.6, geo.width - n * 0.6);
    }

    function startHose() {
      if (hose.on || game || !geo) return;
      // The tub goes: the hose does the washing now.
      if (tub.shown) {
        tub.shown = false;
        tend(true);
      }
      if (["toTub", "bath"].includes(pup.state)) {
        hop(0.6);
        setState("idle");
      }
      if (pup.state === "follow") setState("idle");
      pup.lead = null;
      Object.assign(hose, { on: true, aim: null, squirtUntil: 0, lastAt: kit.clock });
      if (hose.show === 0) {
        hose.x = hoseRest();
        hose.angle = -Math.PI / 2;
      }
      play("valve", true);
      hoseButton?.setAttribute("aria-pressed", "true");
      kit.note("hose on");
      showNeeds();
    }

    function endHose() {
      if (!hose.on) return;
      hose.on = false;
      hose.fingers.clear();
      hose.squirtUntil = 0;
      play("valve", false);
      hoseButton?.setAttribute("aria-pressed", "false");
      kit.note("hose off");
    }

    // A finger on the stage while the hose is out: the water goes there.
    function aimHose(id, x, y) {
      const L = geo.unit;
      // Not quite to the edge, so the splash stays on the stage.
      const point = { x: clamp(x, L * 0.1, geo.width - L * 0.1), y: clamp(y, L * 0.25, geo.height) };
      if (!hose.fingers.has(id)) hose.squirtUntil = kit.clock + SQUIRT_FOR;
      hose.fingers.set(id, point);
      hose.lastAt = kit.clock;
      pup.quietSince = kit.clock;
    }

    // The stream: from the nozzle's tip, up and over, to where it lands.
    function hoseArc() {
      const n = nozzleSize();
      const pivot = { x: hose.x, y: geo.height + n * 0.06 + (1 - easeOut(hose.show)) * n * 0.7 };
      const tip = { x: pivot.x + Math.cos(hose.angle) * n * 0.47, y: pivot.y + Math.sin(hose.angle) * n * 0.47 };
      const end = hose.land;
      const lift = clamp(Math.hypot(end.x - tip.x, end.y - tip.y) * 0.4, geo.unit * 0.25, geo.unit * 1.5);
      let cy = Math.min(tip.y, end.y) - lift;
      for (let pass = 0; pass < 3; pass += 1) {
        const top = quadTop(tip.y, cy, end.y);
        if (top >= ARC_TOP) break;
        cy += (ARC_TOP - top) * 2;
      }
      return { pivot, tip, control: { x: lerp(tip.x, end.x, 0.5), y: cy }, end };
    }

    function arcPoint(arc, t) {
      const u = 1 - t;
      return [
        u * u * arc.tip.x + 2 * t * u * arc.control.x + t * t * arc.end.x,
        u * u * arc.tip.y + 2 * t * u * arc.control.y + t * t * arc.end.y,
      ];
    }

    // Where the water reaches the grass.
    function waterGround() {
      return clampGround(hose.land.x, hose.land.y);
    }

    function updateHose(dt, clock) {
      hose.show = toward(hose.show, hose.on ? 1 : 0, dt * 4);
      const aimed = [...hose.fingers.values()];
      if (aimed.length) hose.aim = aimed[aimed.length - 1];
      const wants = hose.on && hose.aim !== null && (aimed.length > 0 || clock < hose.squirtUntil);
      if (wants && !hose.spraying) {
        hose.spraying = true;
        hose.head = 0;
        hose.tail = 0;
        hose.land = { ...hose.aim };
        hose.sprays += 1;
        kit.note("hose spray");
      } else if (!wants && hose.spraying) {
        hose.spraying = false;
        kit.note("hose stop");
      }
      if (hose.spraying) {
        hose.head = toward(hose.head, 1, dt / 0.15);
        hose.lastAt = clock;
        if (clock - hose.soundAt >= 0.24) {
          hose.soundAt = clock;
          play("spray");
        }
      } else if (hose.head > 0) {
        // The last of the water falls away from the nozzle.
        hose.tail = toward(hose.tail, 1, dt / 0.2);
        if (hose.tail >= 1) hose.head = hose.tail = 0;
      }
      hose.flow += dt;
      // The water swings after the finger; the nozzle slides and turns to
      // follow.
      if (hose.aim) {
        const k = 1 - Math.exp(-16 * dt);
        hose.land.x += (hose.aim.x - hose.land.x) * k;
        hose.land.y += (hose.aim.y - hose.land.y) * k;
      }
      const n = nozzleSize();
      const goalX = hose.aim ? clamp(lerp(geo.width * 0.62, hose.aim.x, 0.5), n * 0.6, geo.width - n * 0.6) : hoseRest();
      hose.x = approach(hose.x, goalX, 5, dt);
      let goalAngle = -Math.PI / 2 + (hose.x < geo.width / 2 ? 0.25 : -0.25);
      if (hose.aim && (hose.spraying || hose.head > 0)) {
        const arc = hoseArc();
        goalAngle = clamp(Math.atan2(arc.control.y - arc.tip.y, arc.control.x - arc.tip.x), -Math.PI + 0.35, -0.35);
      }
      hose.angle = approach(hose.angle, goalAngle, 10, dt);
      hose.hitting = null;
      if (hose.spraying && hose.head >= 1) water(dt, clock);
      // Unused a while, it is put away.
      if (hose.on && !hose.spraying && clock - hose.lastAt > HOSE_IDLE) endHose();
      puddles.forEach((one) => {
        if (one.life > 0 && clock - one.fedAt > PUDDLE_KEEPS) one.life = Math.max(0, one.life - dt / PUDDLE_FADE);
      });
    }

    // The water landing: on the puppy it washes it, beside it it splashes
    // it, and wherever it lands a puddle grows. The puppy comes to play.
    function water(dt, clock) {
      const L = geo.unit;
      const s = scale() * L;
      const ground = waterGround();
      // On its body or head, not the grass at its feet.
      const onPuppy = pup.rolled
        ? insideEllipse(hose.land.x, hose.land.y, pup.x, pup.y - s * 0.3, s * 0.5, s * 0.25)
        : insideEllipse(hose.land.x, hose.land.y, pup.x + pup.face * s * 0.05, pup.y - pup.hop - s * 0.48, s * 0.5, s * 0.36);
      const near = !onPuppy && Math.hypot(ground.x - pup.x, (ground.y - pup.y) * 1.6) < s * 0.9;
      hose.hitting = onPuppy ? "puppy" : near ? "near" : "ground";
      if (onPuppy || near) {
        pup.wet = Math.min(1, pup.wet + dt * (onPuppy ? 3 : 1.5));
        const muddy = care.needs.mud;
        if (muddy > 0) {
          PetCare.relieve(care, "mud", dt / (onPuppy ? HOSE_CLEAN_FOR : SPLASH_CLEAN_FOR), kit.now());
          pup.mud = care.needs.mud;
          if (muddy > 0.02 && random() < dt * 9) {
            kit.float("pet-drop muddy", pup.x + (random() - 0.5) * s * 0.6, pup.y - s * (0.15 + random() * 0.3), { drift: (random() - 0.5) * 20, rise: -(25 + random() * 20), ms: 600, size: 9 });
          }
          // Washed clean (not the speck of mud an hour brings, washed off
          // as it comes).
          if (muddy > 0.02) hose.washing = true;
          if (care.needs.mud === 0 && hose.washing) {
            hose.washing = false;
            tend(true);
            happy(2.5);
            kit.note("puppy clean");
            kit.float("pet-heart", pup.x, pup.y - s * 1.1, { drift: 0, rise: 70 });
          }
        }
        if (onPuppy && clock - hose.splashAt > 0.5) {
          hose.splashAt = clock;
          play("splash");
        }
        if (onPuppy && random() < dt * 6) {
          kit.float("pet-drop", hose.land.x + (random() - 0.5) * s * 0.3, hose.land.y, { drift: (random() - 0.5) * 90, rise: 25 + random() * 25, ms: 500, size: 9 });
        }
      }
      // A puddle under the water: the same one grows while the water stays
      // near it; somewhere new starts another (the driest goes).
      const at = onPuppy ? clampGround(pup.x + pup.face * s * 0.05, pup.y + 2) : ground;
      let puddle = puddles.find((one) => one.life > 0 && Math.hypot(one.x - at.x, (one.y - at.y) * 2) < one.size * 0.7 + L * 0.12);
      if (!puddle) {
        puddle = puddles.reduce((driest, one) => (one.life < driest.life ? one : driest));
        Object.assign(puddle, { x: at.x, y: at.y, size: L * 0.1 });
      }
      puddle.size = toward(puddle.size, L * PUDDLE_MOST, dt * L * 0.25);
      puddle.life = 1;
      puddle.fedAt = clock;
      if (canFrolic()) startFrolic();
    }

    // What it drops to come and play in the water: not its dinner or a bath.
    function canFrolic() {
      return !game && !tub.shown && ["idle", "go", "follow", "watch", "chase", "bring", "petted", "rolled", "shake", "sniff", "toHouse", "inside"].includes(pup.state);
    }

    function startFrolic() {
      if (pup.hasBall) dropBall();
      pup.rolled = false;
      pup.lead = null;
      pup.shake = 0;
      const ground = waterGround();
      pup.frolic = { side: pup.x >= ground.x ? 1 : -1, nextLeap: kit.clock + 0.6, leaping: false, stoppedAt: null, leaps: 0 };
      setState("frolic");
    }

    // ---------- Bones ----------

    function startGame() {
      if (game || !geo) return;
      if (tub.shown) endBath();
      endHose();
      resultsUntil = 0;
      kit.gameDone();
      dropBall();
      ball.held = null;
      pup.rolled = false;
      game = { score: 0, nextAt: kit.clock + 0.6, first: true, hint: -1, quietSince: kit.clock };
      kit.gameOn(0);
      kit.say(PetTalk.game("puppy").start);
      kit.note("game start");
      if (!["idle", "go"].includes(pup.state)) setState("idle");
      showNeeds();
    }

    // Where the next bone comes up: anywhere on the grass it fits whole (not
    // only where the puppy itself may stand), clear of the bowl, the ball
    // and the puppy, and well away from the last bone. Of BONE_CHOICES such
    // spots picked at random, the one with the most room from the last
    // twelve bones wins, so the bones fill the yard: every part of it gets
    // its turn, the bit of grass left by the bowl too, and no two bones in
    // a dozen come up at nearly the same spot.
    function boneSpot() {
      const L = geo.unit;
      const area = { left: L * 0.34, right: geo.width - L * 0.34, top: geo.top, bottom: geo.bottom };
      if (area.right < area.left) area.left = area.right = geo.width / 2;
      const reach = Math.max(L * 0.35, 44);
      const dish = bowlRect();
      const body = puppyRect();
      const clear = (x, y) => {
        const tapY = y - L * 0.12;
        if (insideEllipse(x, tapY, dish.x, dish.y, dish.rx + reach, dish.ry + reach)) return false;
        if (insideEllipse(x, tapY, body.x, body.y, body.rx + L * 0.3, body.ry + L * 0.2)) return false;
        if (ball.held === null && Math.hypot(x - ball.x, y - ball.y) < L * 0.45) return false;
        const last = recentBones[recentBones.length - 1];
        if (last && Math.hypot(x - last.x, y - last.y) < L * 0.7) return false;
        return true;
      };
      let best = null;
      for (let tries = 0, found = 0; found < BONE_CHOICES && tries < BONE_CHOICES * 10; tries += 1) {
        const x = lerp(area.left, area.right, random());
        const y = lerp(area.top, area.bottom, random());
        if (!clear(x, y)) continue;
        found += 1;
        const room = recentBones.reduce((near, one) => Math.min(near, Math.hypot(x - one.x, y - one.y)), Infinity);
        if (!best || room > best.room) best = { x, y, room };
      }
      if (best) return { x: best.x, y: best.y };
      // Nowhere clear (a tiny yard): anywhere, never one fixed spot.
      return { x: lerp(area.left, area.right, random()), y: lerp(area.top, area.bottom, random()) };
    }

    function rememberBone(spot) {
      recentBones.push(spot);
      if (recentBones.length > 12) recentBones.shift();
    }

    function spawnBone() {
      const spot = boneSpot();
      rememberBone(spot);
      const need = Math.min(DIGS_MOST, DIGS_FIRST + Math.floor(game.score / 2));
      Object.assign(bone, { shown: true, x: spot.x, y: spot.y, digs: 0, need, out: 0, rub: 0, dugAt: -Infinity });
      // A pause counts from when there is something to dig.
      game.quietSince = kit.clock;
      play("pop");
    }

    // One dig at the bone (a tap, or a rub's worth): earth flies, the bone
    // comes up a step, and the puppy runs over to dig too.
    function digBone() {
      const L = geo.unit;
      bone.digs += 1;
      bone.dugAt = kit.clock;
      game.first = false;
      game.quietSince = kit.clock;
      play("scoop");
      for (let k = 0; k < 3; k += 1) {
        kit.float("pet-dirt", bone.x + (random() - 0.5) * L * 0.3, bone.y - L * 0.06, { drift: (random() - 0.5) * 140, rise: 35 + random() * 35, ms: 500, size: 8 + random() * 4 });
      }
      if (bone.digs >= bone.need) {
        dugUp();
        return;
      }
      if (["toBone", "dig"].includes(pup.state)) return;
      const side = bone.x >= pup.x ? 1 : -1;
      const spot = clampGround(bone.x - side * L * 0.5, bone.y - L * 0.02);
      if (Math.hypot(spot.x - pup.x, spot.y - pup.y) < L * 0.15) {
        pup.face = side;
        setState("dig");
      } else setState("toBone", spot);
    }

    function dugUp() {
      game.score += 1;
      bone.shown = false;
      game.nextAt = kit.clock + 0.35;
      kit.gameScore(game.score);
      play("point", game.score);
      const counted = PetTalk.game("puppy").count[game.score - 1];
      if (counted) kit.say(counted);
      kit.float("pet-bone", bone.x, bone.y - geo.unit * 0.3, { drift: 0, rise: 80, size: 40 });
      // Digging is muddy, and fun.
      PetCare.add(care, "mud", 0.03);
      played(0.15);
      kit.played();
      kit.note(`bone ${game.score}`);
      happy(1.5);
      if (["toBone", "dig"].includes(pup.state)) {
        pup.stride = 0;
        setState("idle");
      }
    }

    function endGame(celebrate) {
      const { score } = game;
      game = null;
      bone.shown = false;
      const isBest = score > care.best;
      if (isBest) care.best = score;
      if (score > 0) played(0.5);
      tend(true);
      kit.showBest(care.best);
      kit.gameOver({ score, best: care.best, isBest, celebrate });
      kit.note(`game over ${score}`);
      if (celebrate) {
        resultsUntil = kit.clock + 2.8;
        play("miss");
        if (isBest && score > 0) {
          play("best");
          kit.say(PetTalk.game("puppy").best);
        } else kit.say(PetTalk.game("puppy").end);
      }
      if (["toBone", "dig"].includes(pup.state)) setState("idle");
      showNeeds();
    }

    function playGame(dt, clock) {
      if (!bone.shown) {
        if (clock >= game.nextAt && ["idle", "go"].includes(pup.state)) spawnBone();
        return;
      }
      // Up it comes, a step a dig.
      bone.out = approach(bone.out, bone.digs / bone.need, 14, dt);
      // Where to dig: from the start until the first dig, and after a pause.
      const quiet = clock - game.quietSince;
      if (game.first || quiet >= DIG_HINT_AFTER) {
        const beat = Math.floor(quiet / 1.1);
        if (beat !== game.hint) {
          game.hint = beat;
          kit.float("pet-ring", bone.x, bone.y - geo.unit * 0.12, { rise: 0, ms: 900, size: geo.unit * 0.6 });
        }
      }
      // The bone stays put however long it waits; only no one digging at
      // all for a while ends the game.
      if (quiet >= DIG_IDLE_END) endGame(true);
    }

    // ---------- Poops ----------

    function saveCare() {
      kit.save(care);
      savedAt = kit.clock;
    }

    // Where poops lie: the grass, clear of the stage's sides.
    function poopArea() {
      const L = geo.unit;
      const area = { left: L * 0.3, right: geo.width - L * 0.3, top: geo.top + L * 0.04, bottom: geo.bottom - L * 0.02 };
      if (area.right < area.left) area.left = area.right = geo.width / 2;
      return area;
    }

    // A place on the stage as saved (fractions across and down the yard),
    // and back.
    function yardSpot(x, y) {
      const area = poopArea();
      return {
        x: area.right > area.left ? (x - area.left) / (area.right - area.left) : 0.5,
        y: area.bottom > area.top ? (y - area.top) / (area.bottom - area.top) : 0.5,
      };
    }

    function stageSpot(spot) {
      const area = poopArea();
      return { x: lerp(area.left, area.right, spot.x), y: lerp(area.top, area.bottom, spot.y) };
    }

    function poopSize(y) {
      return geo.unit * 0.2 * depth(y);
    }

    function takePoopSprite() {
      const free = poopPool.find((one) => !one.used);
      if (!free) return null;
      free.used = true;
      return free.sprite;
    }

    function freePoopSprite(sprite) {
      const one = poopPool.find((entry) => entry.sprite === sprite);
      if (one) one.used = false;
      sprite?.show(false);
    }

    // Where the next poop goes: anywhere on the grass clear of the bowl
    // and the tub, and not hidden behind the puppy or under the ball where
    // they are now; and of 150 such spots picked at random, the one
    // furthest from the poops already there, so they spread over the yard.
    function poopSpot() {
      const L = geo.unit;
      const area = poopArea();
      const dish = bowlRect();
      const body = puppyRect();
      const toy = ball.held === "mouth" ? null : ballRect();
      const clear = (x, y) => {
        if (insideEllipse(x, y - L * 0.06, dish.x, dish.y, dish.rx + L * 0.12, dish.ry + L * 0.1)) return false;
        if (tub.shown && insideEllipse(x, y, tub.x, tub.y, L * 0.7, L * 0.3)) return false;
        const size = poopSize(y);
        const middle = y - size * 0.38;
        if (insideEllipse(x, middle, body.x, body.y, body.rx + size * 0.5, body.ry + size * 0.5)) return false;
        if (toy && Math.hypot(x - toy.x, middle - toy.y) < toy.r + size * 0.5) return false;
        return true;
      };
      let best = null;
      for (let tries = 0, found = 0; found < POOP_CHOICES && tries < POOP_CHOICES * 10; tries += 1) {
        const x = lerp(area.left, area.right, random());
        const y = lerp(area.top, area.bottom, random());
        if (!clear(x, y)) continue;
        found += 1;
        const room = yardPoops.reduce((near, one) => Math.min(near, Math.hypot(x - one.x, y - one.y)), Infinity);
        if (!best || room > best.room) best = { x, y, room };
      }
      return best || { x: lerp(area.left, area.right, random()), y: lerp(area.top, area.bottom, random()) };
    }

    // The poops saved in its care, on the grass for this size of stage.
    function syncPoops() {
      [...yardPoops, ...flyingPoops].forEach((one) => freePoopSprite(one.sprite));
      yardPoops.length = 0;
      flyingPoops.length = 0;
      care.poops.forEach((spot) => {
        const at = stageSpot(spot);
        yardPoops.push({ x: at.x, y: at.y, landedAt: -Infinity, sprite: takePoopSprite() });
      });
    }

    // A waiting poop lands on the grass at (x, y); a fresh one pops.
    function addPoop(x, y, fresh) {
      const area = poopArea();
      const at = { x: clamp(x, area.left, area.right), y: clamp(y, area.top, area.bottom) };
      const spot = yardSpot(at.x, at.y);
      if (!PetCare.placePoop(care, spot.x, spot.y)) return null;
      const one = { x: at.x, y: at.y, landedAt: fresh ? kit.clock : -Infinity, sprite: takePoopSprite() };
      yardPoops.push(one);
      return one;
    }

    // The poops that came while no one was here are on the grass already.
    function placeWaiting() {
      if (!care?.poopsWaiting || !geo) return;
      while (care.poopsWaiting > 0) {
        const spot = poopSpot();
        if (!addPoop(spot.x, spot.y, false)) break;
      }
      kit.note("poops waiting placed");
      saveCare();
    }

    // One came due while someone is here: it goes and does it.
    function canPoop() {
      return care.poopsWaiting > 0 && !game && !tub.shown && !hose.on && ball.held === null && !pup.hasBall;
    }

    function startPoop() {
      const spot = poopSpot();
      const s = scale() * geo.unit;
      // Facing the middle of the yard, so it leaves the poop toward a side.
      const face = spot.x < geo.width / 2 ? 1 : -1;
      pup.rolled = false;
      pup.pottyFace = face;
      setState("toPoop", clampGround(spot.x + face * s * POOP_BEHIND, spot.y));
    }

    // The squat is over: plop, and off it trots.
    function plop() {
      const s = scale() * geo.unit;
      const one = addPoop(pup.x - pup.face * s * POOP_BEHIND, pup.y + s * 0.02, true);
      kit.note("puppy poop");
      if (one) {
        play("plop");
        saveCare();
        const lines = PetTalk.LINES.puppy.pooped;
        if (!kit.talking()) kit.say(lines[poopLine++ % lines.length]);
      }
      hop(0.5);
      happy(1.6);
      setState("go", clampGround(pup.x + pup.face * geo.unit * 0.6, pup.y));
    }

    // The scooper's width where it is (smaller further back), and how high
    // a hint has it hopping.
    function scooperSize(y = scooper.y) {
      return scooper.w * depth(y);
    }

    function scooperLift() {
      if (scooper.mode !== "rest") return 0;
      const t = (kit.clock - scooper.hopAt) / 0.45;
      return t >= 0 && t < 1 ? Math.sin(t * Math.PI) * scooperSize() * 0.3 : 0;
    }

    // How it is turned: tipped into the can, and a wiggle as it scoops.
    function scooperTilt() {
      const clock = kit.clock;
      let tilt = 0;
      const d = scooper.mode === "dump" ? scooper.dump : null;
      if (d) {
        tilt = d.doneAt !== undefined
          ? -DUMP_ANGLE * (1 - clamp((clock - d.doneAt) / 0.25, 0, 1))
          : -DUMP_ANGLE * easeOut(clamp((clock - d.t0) / DUMP_TIP, 0, 1));
      }
      const s = (clock - scooper.scoopedAt) / 0.3;
      if (s >= 0 && s < 1) tilt += Math.sin(s * TAU) * 0.18 * (1 - s);
      return tilt;
    }

    // In front of the puppy (for taps where both are), or behind it.
    function scooperDepth() {
      if (scooper.mode === "rest") return scooper.rest.y;
      if (scooper.mode === "dump") return can.y;
      return Infinity;
    }

    function scooperRect() {
      const w = scooperSize();
      return { x: scooper.x, y: scooper.y - scooperLift() - w * 0.25, rx: Math.max(w * 0.62, 30), ry: Math.max(w * 0.42, 26) };
    }

    function onScooper(x, y) {
      const r = scooperRect();
      if (insideEllipse(x, y, r.x, r.y, r.rx, r.ry)) return true;
      // Or its handle.
      const w = scooperSize();
      const tilt = scooperTilt();
      const top = scooperTip(w, scooper.lean, tilt);
      const ax = scooper.x + w * 0.4 * Math.sin(tilt);
      const ay = scooper.y - scooperLift() - w * 0.4 * Math.cos(tilt);
      const bx = scooper.x + top.x;
      const by = scooper.y - scooperLift() + top.y;
      const along = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / Math.max(1, (bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
      return Math.hypot(x - (ax + (bx - ax) * along), y - (ay + (by - ay) * along)) <= Math.max(w * 0.2, 22);
    }

    function canRect() {
      return { x: can.x, y: can.y - can.w * 0.62, rx: Math.max(can.w * 0.62, 36), ry: Math.max(can.w * 0.75, 40) };
    }

    // A scooper let go here goes into the can.
    function overCan(x, y) {
      const r = canRect();
      return insideEllipse(scooper.x, scooper.y, r.x, r.y, r.rx * 1.25, r.ry * 1.25) || insideEllipse(x, y, r.x, r.y, r.rx * 1.25, r.ry * 1.25);
    }

    function poopRect(one) {
      const size = poopSize(one.y);
      return { x: one.x, y: one.y - size * 0.38, r: Math.max(size * 0.75, 28) };
    }

    // The poop under a finger, the front one if two.
    function poopHit(x, y) {
      let found = null;
      for (const one of yardPoops) {
        const r = poopRect(one);
        if (Math.hypot(x - r.x, y - r.y) <= r.r && (!found || one.y > found.y)) found = one;
      }
      return found;
    }

    // Poops in the pan, as drawn: those still on their way in or already
    // tipped out are not.
    function panLoad() {
      const tipped = scooper.mode === "dump" ? scooper.dump.dropped : 0;
      return clamp(care.scooped - flyingPoops.length - tipped, 0, SCOOP_HOLDS);
    }

    // Poops taps have sent the scooper for, not yet in it.
    function poopsAsked() {
      return scooper.jobs.filter((job) => job !== "trash").length + (scooper.fly?.poop ? 1 : 0);
    }

    function scoopPoop(index) {
      if (!PetCare.scoop(care, index)) return false;
      const [one] = yardPoops.splice(index, 1);
      flyingPoops.push({ ...one, from: { x: one.x, y: one.y }, t0: kit.clock });
      scooper.scoopedAt = kit.clock;
      play("scrape");
      kit.note(`scoop ${care.scooped}`);
      kit.played();
      saveCare();
      return true;
    }

    // Full, and asked for more: the can calls, and now and then Randy says
    // where it goes.
    function scooperFull() {
      if (kit.clock - scooper.fullAt < 1.2) return;
      scooper.fullAt = kit.clock;
      can.hopAt = kit.clock;
      flapLid(0.4, 0.3, true);
      kit.note("scooper full");
      if (kit.clock - scooper.fullSaidAt >= FULL_SAY_EVERY && !kit.talking()) {
        scooper.fullSaidAt = kit.clock;
        const lines = PetTalk.LINES.puppy.trash;
        kit.say(lines[scooper.trashLine++ % lines.length]);
      }
    }

    function flapLid(open, seconds, quiet = false) {
      can.openTo = open;
      can.shutAt = kit.clock + seconds;
      if (!quiet) play("lid");
    }

    // The held scooper's pan scoops up the poops it passes over.
    function scoopUnder() {
      const w = scooperSize();
      for (let k = yardPoops.length - 1; k >= 0; k -= 1) {
        const one = yardPoops[k];
        if (!insideEllipse(one.x, one.y, scooper.x, scooper.y - w * 0.05, w * 0.7, w * 0.5)) continue;
        if (care.scooped >= SCOOP_HOLDS) {
          scooperFull();
          return;
        }
        scoopPoop(k);
      }
    }

    function flyTo(to, then, extra = {}) {
      const from = { x: scooper.x, y: scooper.y };
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      scooper.mode = "fly";
      scooper.held = null;
      scooper.fly = { from, to: { x: to.x, y: to.y }, t0: kit.clock, dur: clamp(distance / (geo.unit * 4.5), 0.22, 0.6), then, ...extra };
    }

    function goRest() {
      if (Math.hypot(scooper.x - scooper.rest.x, scooper.y - scooper.rest.y) < 1) {
        Object.assign(scooper, { mode: "rest", fly: null, x: scooper.rest.x, y: scooper.rest.y });
        return;
      }
      flyTo(scooper.rest, () => { scooper.mode = "rest"; }, { home: true });
    }

    // Busy with something a tap asked for (not just on its way back).
    function scooperBusy() {
      return scooper.mode === "held" || scooper.mode === "dump" || (scooper.mode === "fly" && !scooper.fly.home);
    }

    // The next thing taps asked the scooper for, or back to the can.
    function nextJob() {
      while (scooper.jobs.length) {
        const job = scooper.jobs.shift();
        if (job === "trash") {
          if (care.scooped > 0) {
            startDump();
            return;
          }
          continue;
        }
        if (!yardPoops.includes(job)) continue;
        if (care.scooped >= SCOOP_HOLDS) {
          scooperFull();
          scooper.jobs = scooper.jobs.filter((one) => one === "trash");
          continue;
        }
        flyTo({ x: job.x, y: job.y }, () => {
          const index = yardPoops.indexOf(job);
          if (index >= 0) scoopPoop(index);
          nextJob();
        }, { poop: job });
        return;
      }
      goRest();
    }

    function tapPoop(one) {
      if (!yardPoops.includes(one) || scooper.mode === "held" || scooper.mode === "dump") return;
      if (scooper.jobs.includes(one) || scooper.fly?.poop === one) return;
      if (care.scooped + poopsAsked() >= SCOOP_HOLDS) {
        scooperFull();
        return;
      }
      scooper.jobs.push(one);
      if (!scooperBusy()) nextJob();
    }

    function tapCan() {
      if (scooper.mode === "held" || scooper.mode === "dump") return;
      if (care.scooped + poopsAsked() > 0) {
        if (!scooper.jobs.includes("trash")) scooper.jobs.push("trash");
        if (!scooperBusy()) nextJob();
        return;
      }
      // Nothing to put in: the lid lifts and drops.
      flapLid(0.45, 0.35);
    }

    function tapScooper() {
      if (scooper.mode === "held" || scooper.mode === "dump") return;
      if (care.scooped > 0) {
        tapCan();
        return;
      }
      // Empty: it fetches the nearest poop, or just hops.
      let near = null;
      for (const one of yardPoops) {
        if (!near || Math.hypot(one.x - scooper.x, one.y - scooper.y) < Math.hypot(near.x - scooper.x, near.y - scooper.y)) near = one;
      }
      if (near) tapPoop(near);
      else scooper.hopAt = kit.clock;
    }

    // Up over the can, then tipped so the poops drop in.
    function dumpSpot() {
      const w = scooperSize(can.y);
      return { x: can.x + can.w * 0.32, y: Math.max(can.y - can.w * 1.85, w * 1.5 + 4) };
    }

    function startDump() {
      scooper.jobs = scooper.jobs.filter((job) => job !== "trash");
      flyTo(dumpSpot(), () => {
        scooper.mode = "dump";
        scooper.dump = { t0: kit.clock, count: care.scooped, dropped: 0 };
        can.openTo = 1;
        can.shutAt = 0;
        play("lid");
      });
    }

    // In they go: the lid drops, and a clean yard is cheered.
    function finishDump(quiet = false) {
      const d = scooper.dump;
      d.doneAt = kit.clock;
      d.dropped = d.count;
      const count = PetCare.trash(care, kit.now());
      can.openTo = 0;
      kit.note(`trash ${count}`);
      saveCare();
      if (quiet) return;
      play("trash");
      kit.played();
      tend();
      if (!look.cleaned) return;
      kit.note("yard clean");
      const lines = PetTalk.LINES.puppy.tidy;
      if (!kit.talking()) kit.say(lines[scooper.tidyLine++ % lines.length]);
      for (const side of [-1, 1]) kit.float("pet-heart", can.x + side * can.w * 0.3, can.y - can.w * 1.5, { drift: side * 20, rise: 70 });
      happy(2);
      if (!busy()) {
        hop(0.7);
        play("yip");
      }
    }

    // Picked up where the finger came down (it has moved a little since),
    // flying or resting, then moved to where the finger is now.
    function grabScooper(id, x, y, where) {
      if (game || scooper.mode === "dump") return false;
      const downAt = where && Number.isFinite(where.x) ? where : { x, y };
      scooper.y -= scooperLift();
      scooper.jobs = [];
      scooper.fly = null;
      scooper.mode = "held";
      scooper.held = id;
      scooper.offset = { x: scooper.x - downAt.x, y: scooper.y - downAt.y };
      kit.note("scooper up");
      carryScooper(x, y);
      return true;
    }

    function carryScooper(x, y) {
      const w = scooper.w;
      scooper.x = clamp(x + scooper.offset.x, w * 0.5, geo.width - w * 0.5);
      scooper.y = clamp(y + scooper.offset.y, geo.horizon + w * 0.2, geo.height - w * 0.08);
      scooper.finger = { x, y };
      scoopUnder();
    }

    // Let go over the can, it tips the poops in; anywhere else, it goes
    // back to lean on the can.
    function dropScooper(x, y) {
      scooper.held = null;
      scooper.finger = null;
      if (care.scooped > 0 && overCan(x, y)) startDump();
      else goRest();
    }

    // Everything about the poops settles at once: a tip into the can
    // finishes, poops on their way into the pan are in it, and the scooper
    // leans on the can again.
    function settleScooper() {
      if (scooper.mode === "dump" && scooper.dump.doneAt === undefined) finishDump(true);
      flyingPoops.forEach((one) => freePoopSprite(one.sprite));
      flyingPoops.length = 0;
      Object.assign(scooper, { mode: "rest", held: null, finger: null, fly: null, dump: null, jobs: [], x: scooper.rest.x, y: scooper.rest.y, lean: -0.55, swing: 0 });
      Object.assign(can, { open: 0, openTo: 0, shutAt: 0, falling: [] });
    }

    function updatePoops(dt, clock) {
      if (!care) return;
      // Scooped poops land in the pan.
      for (let k = flyingPoops.length - 1; k >= 0; k -= 1) {
        if (clock - flyingPoops[k].t0 < SCOOP_FLY) continue;
        freePoopSprite(flyingPoops[k].sprite);
        flyingPoops.splice(k, 1);
      }
      // It leans on the can at rest and swings in a finger.
      if (scooper.mode === "held") {
        const vx = dt > 0 ? (scooper.x - scooper.lastX) / dt : 0;
        scooper.swing = approach(scooper.swing, clamp(-vx / (geo.unit * 6), -0.45, 0.45), 8, dt);
      } else scooper.swing = approach(scooper.swing, 0, 8, dt);
      scooper.lastX = scooper.x;
      scooper.lean = approach(scooper.lean, scooper.mode === "rest" ? -0.55 : 0.15 + scooper.swing, 10, dt);
      if (scooper.mode === "fly") {
        const f = scooper.fly;
        const t = clamp((clock - f.t0) / f.dur, 0, 1);
        const along = easeInOut(t);
        const arc = Math.sin(t * Math.PI) * Math.min(Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y) * 0.3, geo.unit * 0.5);
        scooper.x = lerp(f.from.x, f.to.x, along);
        scooper.y = lerp(f.from.y, f.to.y, along) - arc;
        if (t >= 1) {
          scooper.x = f.to.x;
          scooper.y = f.to.y;
          scooper.fly = null;
          scooper.mode = f.home ? "rest" : "wait";
          f.then?.();
        }
      }
      // Arrived with nothing more to do: back to the can.
      if (scooper.mode === "wait") goRest();
      if (scooper.mode === "held" && !can.shutAt) {
        // Held over the can with poop in it, the lid opens for it.
        const finger = scooper.finger || scooper;
        can.openTo = care.scooped > 0 && overCan(finger.x, finger.y) ? 0.55 : 0;
      }
      if (scooper.mode === "dump") {
        const d = scooper.dump;
        const t = clock - d.t0;
        while (d.dropped < d.count && t >= DUMP_TIP + d.dropped * DUMP_EACH) {
          d.dropped += 1;
          can.falling.push({ h: 0.5, v: 0 });
        }
        if (d.doneAt === undefined && d.dropped >= d.count && t >= DUMP_TIP + d.count * DUMP_EACH + 0.2) finishDump();
        else if (d.doneAt !== undefined && clock - d.doneAt >= 0.3) {
          scooper.dump = null;
          scooper.mode = "wait";
          nextJob();
        }
      }
      // What drops into the can, and its lid.
      can.falling.forEach((one) => {
        one.v += 10 * dt;
        one.h -= one.v * dt;
      });
      can.falling = can.falling.filter((one) => one.h > 0);
      if (can.shutAt && clock >= can.shutAt) {
        can.shutAt = 0;
        can.openTo = 0;
      }
      can.open = approach(can.open, can.openTo, 16, dt);
      // Hints, one at a time: the can's lid lifts while the scooper holds
      // poop, and otherwise the scooper hops while poop waits.
      if (!game && !kit.reducedMotion() && scooper.mode === "rest") {
        if (care.scooped > 0) {
          if (clock - can.hopAt >= CAN_HINT_EVERY) {
            can.hopAt = clock;
            flapLid(0.35, 0.28, true);
          }
        } else if (yardPoops.length && clock - scooper.hopAt >= SCOOPER_HINT_EVERY) scooper.hopAt = clock;
      }
    }

    // The can, the scooper and the poops.
    function renderPoops() {
      const L = geo.unit;
      const line = clamp(L * 0.011, 1.7, 3.2);
      const clock = kit.clock;
      const open = q(can.open, 16) / 16;
      const falling = can.falling.map((one) => q(one.h, 24) / 24);
      canSprite.draw(`${q(can.w, 2)}:${open}:${falling.join(",")}`, (ctx) => drawCan(ctx, can.w, open, line, falling));
      const canHop = (clock - can.hopAt) / 0.4;
      const jump = canHop >= 0 && canHop < 1 ? Math.sin(canHop * Math.PI) * can.w * 0.06 : 0;
      canSprite.place(can.x, can.y - jump, Math.round(can.y));
      // Poops on the grass, a fresh one popping out and settling.
      for (const one of yardPoops) {
        if (!one.sprite) continue;
        const size = poopSize(one.y);
        const t = (clock - one.landedAt) / POOP_POP;
        const grow = t >= 1 ? 1 : lerp(0.4, 1, easeOut(clamp(t / 0.25, 0, 1)));
        const squash = t >= 1 ? 0 : t < 0.25 ? 0.6 * (t / 0.25) : 0.6 * Math.cos(((t - 0.25) / 0.75) * Math.PI * 1.5) * (1 - (t - 0.25) / 0.75);
        one.sprite.show(true);
        one.sprite.draw(`${q(size, 2)}:${q(grow, 16)}:${q(squash, 16)}`, (ctx) => drawPoop(ctx, size * grow, line, squash));
        one.sprite.place(one.x, one.y, Math.round(one.y));
      }
      // The scooper.
      const w = scooperSize();
      const lift = scooperLift();
      const load = panLoad();
      const lean = q(scooper.lean, 20) / 20;
      const tilt = q(scooperTilt(), 30) / 30;
      scooperSprite.draw(`${q(w, 1)}:${load}:${lean}:${tilt}`, (ctx) => drawScooper(ctx, w, load, lean, tilt, line));
      const z = scooper.mode === "rest" ? Math.round(scooper.rest.y) + 2 : scooper.mode === "dump" ? Math.round(can.y) + 2 : 950;
      scooperSprite.place(scooper.x, scooper.y - lift, z);
      // Scooped poops hopping into its pan.
      for (const one of flyingPoops) {
        const t = clamp((clock - one.t0) / SCOOP_FLY, 0, 1);
        const x = lerp(one.from.x, scooper.x, t);
        const y = lerp(one.from.y, scooper.y - lift - w * 0.15, t) - Math.sin(t * Math.PI) * L * 0.25;
        const size = lerp(poopSize(one.from.y), w * 0.34, t);
        one.sprite.show(true);
        one.sprite.draw(`${q(size, 2)}:fly`, (ctx) => drawPoop(ctx, size, line, 0, true));
        one.sprite.place(x, y, 951);
      }
    }

    // Each drawing at its biggest and most turned, on a canvas its
    // sprite's size: those that reach the edge (and would be cut off).
    function poopArtCut() {
      const line = clamp(geo.unit * 0.011, 1.7, 3.2);
      const cut = [];
      const test = (name, sprite, paint) => {
        const { width, height, ox, oy, density } = sprite;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width * density);
        canvas.height = Math.round(height * density);
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.setTransform(density, 0, 0, density, ox * density, oy * density);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        paint(ctx);
        const edges = [
          ctx.getImageData(0, 0, canvas.width, 1), ctx.getImageData(0, canvas.height - 1, canvas.width, 1),
          ctx.getImageData(0, 0, 1, canvas.height), ctx.getImageData(canvas.width - 1, 0, 1, canvas.height),
        ];
        const sides = ["top", "bottom", "left", "right"].filter((side, index) => edges[index].data.some((value, at) => at % 4 === 3 && value > 24));
        if (sides.length) cut.push(`${name}: ${sides.join(" ")}`);
      };
      for (const open of [0, 0.35, 0.55, 1]) test(`can open ${open}`, canSprite, (ctx) => drawCan(ctx, can.w, open, line, [0.5, 0.25]));
      for (const lean of [-0.6, 0.6]) {
        for (const tilt of [-DUMP_ANGLE - 0.2, 0, 0.2]) test(`scooper lean ${lean} tilt ${tilt}`, scooperSprite, (ctx) => drawScooper(ctx, scooper.w, SCOOP_HOLDS, lean, tilt, line));
      }
      for (const squash of [-0.6, 0, 0.6]) test(`poop squash ${squash}`, poopPool[0].sprite, (ctx) => drawPoop(ctx, geo.unit * 0.2, line, squash));
      return cut;
    }

    function update(dt, clock) {
      if (!geo) return;
      if (clock - tendedAt >= 1) tend(clock - savedAt >= 30);
      if (game) playGame(dt, clock);
      if (resultsUntil && clock >= resultsUntil) {
        resultsUntil = 0;
        kit.gameDone();
      }
      updateBall(dt);
      updateHose(dt, clock);
      updatePoops(dt, clock);
      const L = geo.unit;
      const stroking = clock - pup.lastStroke < 0.25;

      switch (pup.state) {
        case "idle": {
          settle(dt);
          if (clock >= pup.nextTilt) {
            pup.tiltTarget = pup.tiltTarget ? 0 : (random() < 0.5 ? -0.22 : 0.18);
            pup.nextTilt = clock + 2.5 + random() * 3;
          }
          // The ball lying about for a while: it fetches it itself.
          const ballAway = ball.held === null && !ballMoving() && Math.hypot(ball.x - pup.x, ball.y - pup.y) > L * 0.9;
          if (game) break;
          if (ballAway && clock - pup.quietSince > SELF_FETCH_AFTER && clock - pup.since > SELF_FETCH_AFTER) startChase();
          // Kibble poured while it was busy (a hand holding the ball, a
          // belly rub): dinner once it is free.
          else if (bowl.kibble > 0 && ball.held === null && clock - pup.since > 0.6) goToBowl();
          // A poop come due: off it goes to a clear bit of grass.
          else if (canPoop() && clock - pup.since > 1.5) startPoop();
          break;
        }
        case "go": {
          if (runTo(pup.target.x, pup.target.y, L * 1.7, dt)) {
            setState("idle");
            happy(1.5);
          }
          break;
        }
        case "follow": {
          const lead = pup.lead;
          if (!lead) {
            setState("idle");
            break;
          }
          const dx = lead.x - pup.x;
          const goal = besideLead(lead);
          if (Math.hypot(goal.x - pup.x, goal.y - pup.y) > L * 0.12) runTo(goal.x, goal.y, L * 2, dt);
          else {
            settle(dt, 0.4);
            if (Math.abs(dx) > 2) pup.face = dx > 0 ? 1 : -1;
          }
          happy(0.5);
          break;
        }
        case "watch": {
          // The ball is in a hand: it stands, faces it and bounces.
          settle(dt, 0.15);
          if (Math.abs(ball.x - pup.x) > L * 0.08) pup.face = ball.x > pup.x ? 1 : -1;
          happy(0.5);
          if (clock >= pup.nextYip) {
            pup.nextYip = clock + 2.6 + random();
            hop(0.55);
            play("yip");
          }
          break;
        }
        case "chase": {
          if (ball.held !== null && ball.held !== "mouth") {
            setState("watch");
            break;
          }
          const ahead = ballMoving() ? 0.25 : 0;
          const bx = ball.x + ball.vx * ahead;
          const by = ball.y + ball.vy * ahead;
          const side = bx >= pup.x ? 1 : -1;
          const goal = clampGround(bx - side * L * 0.5, by - L * 0.02);
          runTo(goal.x, goal.y, L * 2.8, dt);
          pup.face = side;
          const mouth = mouthPoint();
          const reach = Math.hypot(mouth.x - ball.x, (pup.y - ball.y) * 1.6);
          if (reach < L * 0.32 && ball.z < L * 0.45) {
            pup.hasBall = true;
            ball.held = "mouth";
            ball.vx = 0;
            ball.vy = 0;
            ball.vz = 0;
            play("squeak");
            const home = clampGround(geo.home.x + (random() - 0.5) * L * 0.6, geo.bottom - L * 0.15);
            setState("bring", home);
          }
          break;
        }
        case "bring": {
          if (runTo(pup.target.x, pup.target.y, L * 2.2, dt)) {
            // Face the middle, drop it and ask for another throw.
            pup.face = pup.x < geo.width / 2 ? 1 : -1;
            dropBall(L * 0.3);
            play("bark");
            hop(0.45);
            happy(2.5);
            played(0.35);
            tend(true);
            pup.quietSince = clock;
            setState("idle");
          }
          break;
        }
        case "toBowl": {
          if (runTo(pup.target.x, pup.target.y, L * 2.2, dt)) {
            pup.face = bowl.x > pup.x ? 1 : -1;
            setState(bowl.kibble > 0 ? "eat" : "sniff");
            pup.biteAt = clock + 0.35;
          }
          break;
        }
        case "eat": {
          settle(dt, 0);
          pup.face = bowl.x > pup.x ? 1 : -1;
          pup.headDown = toward(pup.headDown, 1, dt * 5);
          if (clock >= pup.biteAt && pup.headDown > 0.9) {
            pup.biteAt = clock + BITE_EVERY;
            bowl.kibble -= 1;
            PetCare.relieve(care, "hunger", 1 / KIBBLE, kit.now());
            play("crunch");
            if (bowl.kibble <= 0) {
              bowl.kibble = 0;
              pup.lickUntil = clock + 1.1;
              PetCare.ate(care, kit.now());
              tend(true);
              setState("idle");
              happy(2);
            }
          }
          break;
        }
        case "sniff": {
          // An empty bowl: a sniff, a look and a little whine.
          settle(dt, 0);
          const t = clock - pup.since;
          pup.headDown = toward(pup.headDown, t < 0.9 ? 1 : 0, dt * 4);
          if (t > 0.9 && !pup.whined) {
            pup.whined = true;
            play("whine");
            showWanted();
          }
          if (t > 1.8) setState("idle");
          break;
        }
        case "petted": {
          settle(dt, 1);
          if (stroking) pup.petting += dt;
          if (pup.petting >= ROLL_AFTER) {
            pup.rolled = true;
            pup.sit = 1;
            setState("rolled");
            pant();
          } else if (clock - pup.lastStroke > UNPET_AFTER) setState("idle");
          break;
        }
        case "rolled": {
          pup.legPhase += dt * (stroking ? 14 : 5);
          if (stroking) played(dt * 0.12);
          if (clock - pup.lastStroke > UNROLL_AFTER) {
            pup.rolled = false;
            pup.petting = 0;
            hop(0.5);
            setState("idle");
          }
          break;
        }
        case "toHouse": {
          const door = clampGround(geo.house.x, geo.house.y);
          happy(0.5);
          if (runTo(door.x, door.y, L * 2.4, dt)) goInside();
          break;
        }
        case "inside": {
          // A look out, a yawn, and it sleeps until it is let out or called.
          settle(dt);
          if (!sleepy()) break;
          if (!pup.yawned) {
            pup.yawned = true;
            play("yawn");
          }
          if (clock - pup.arrived >= LOOK_OUT + YAWN_FOR) pup.nod = toward(pup.nod, 1, dt / NOD_FOR);
          if (pup.nod === 1 && clock >= pup.nextSnore) {
            pup.nextSnore = clock + SNORE_EVERY;
            const { x, y, width } = geo.house;
            kit.float("pet-z", x + pup.face * width * DOOR_HALF, y - width * DOOR_TOP * 0.75, { drift: pup.face * 24, rise: 55, ms: 1800, size: Math.max(22, L * 0.17) });
          }
          break;
        }
        case "held": {
          // In a hand, its legs paddling.
          pup.stride = approach(pup.stride, 0.4, 10, dt);
          pup.sit = toward(pup.sit, 0, dt * 6);
          pup.legPhase += dt * 8;
          break;
        }
        case "toTub": {
          if (runTo(pup.target.x, pup.target.y, L * 2, dt)) {
            pup.face = pup.x < geo.width / 2 ? 1 : -1;
            play("splash");
            setState("bath");
          }
          break;
        }
        case "bath": {
          // Sitting in the tub as the bubbles wash it clean.
          settle(dt, 1);
          pup.x = tub.x;
          pup.y = tub.y - L * 0.02;
          tub.foam = approach(tub.foam, stroking ? 1 : 0.3, 3, dt);
          pup.wet = 1;
          PetCare.relieve(care, "mud", dt / BATH_FOR * (stroking ? 2.5 : 1), kit.now());
          pup.mud = care.needs.mud;
          happy(0.5);
          if (random() < dt * (stroking ? 6 : 2)) {
            const s = scale() * L;
            kit.float("pet-bubble", tub.x + (random() - 0.5) * L * 0.9, tub.y - L * 0.45, { drift: (random() - 0.5) * 40, rise: 60 + random() * 40, ms: 1100, size: 10 + random() * 14 });
            if (random() < 0.3) play("bubble");
            if (stroking && random() < 0.4) kit.float("pet-heart", pup.x + (random() - 0.5) * s * 0.4, pup.y - s * 1.1, { drift: (random() - 0.5) * 30, rise: 60 });
          }
          if (care.needs.mud === 0) {
            endBath();
            hop(0.8);
            play("shake");
            setState("shake");
          }
          break;
        }
        case "shake": {
          // Out of the tub, a shake that sprays the water off.
          settle(dt, 0.2);
          const t = clock - pup.since;
          pup.shake = t < SHAKE_FOR ? 1 - t / SHAKE_FOR : 0;
          if (random() < dt * 14 && t < SHAKE_FOR) {
            const s = scale() * L;
            const side = random() < 0.5 ? -1 : 1;
            kit.float("pet-drop", pup.x + side * s * 0.4, pup.y - s * 0.6, { drift: side * (50 + random() * 40), rise: 20 + random() * 30, ms: 600, size: 10 });
          }
          if (t >= SHAKE_FOR) {
            pup.shake = 0;
            // Damp, not soaked.
            pup.wet = Math.min(pup.wet, 0.25);
            happy(2);
            play("yip");
            setState("idle");
          }
          break;
        }
        case "frolic": {
          // Playing in the hose's water: to one side of where it lands, a
          // pause, then a leap through it to the other side, and again.
          const f = pup.frolic;
          if (!hose.spraying) {
            // The water stopped: a look round, then a shake.
            settle(dt, 0.3);
            if (f.stoppedAt === null) f.stoppedAt = clock;
            if (clock - f.stoppedAt > 0.5 && pup.hop === 0) {
              if (pup.wet > 0.3) {
                hop(0.5);
                play("shake");
                setState("shake");
              } else setState("idle");
            }
            break;
          }
          f.stoppedAt = null;
          happy(0.5);
          if (hose.hitting === "puppy" && !f.leaping) {
            // Under the water: it stands in it, faces the hose and bounces.
            settle(dt, 0.2);
            pup.face = hose.x > pup.x ? 1 : -1;
            if (clock >= f.nextLeap) {
              hop(0.55);
              f.nextLeap = clock + 0.8 + random() * 0.8;
              if (random() < 0.5) play("yip");
            }
            break;
          }
          const ground = waterGround();
          const goal = clampGround(ground.x + f.side * L * 0.5, ground.y + L * 0.04);
          if (f.leaping) {
            runTo(goal.x, goal.y, L * 3.4, dt);
            if (pup.hop === 0 && pup.hopV === 0) {
              // Down with a splash.
              f.leaping = false;
              play("splash");
              const s = scale() * L;
              for (const side of [-1, 1]) kit.float("pet-drop", pup.x + side * s * 0.25, pup.y - s * 0.05, { drift: side * (40 + random() * 30), rise: 30 + random() * 20, ms: 500, size: 9 });
            }
          } else if (Math.hypot(goal.x - pup.x, goal.y - pup.y) > L * 0.12) runTo(goal.x, goal.y, L * 2.6, dt);
          else {
            settle(dt, 0.15);
            pup.face = ground.x > pup.x ? 1 : -1;
            if (clock >= f.nextLeap) {
              f.side = -f.side;
              f.leaping = true;
              f.leaps += 1;
              f.nextLeap = clock + 0.7 + random() * 0.7;
              hop(0.95);
              kit.note("puppy leap");
              if (random() < 0.6) play(random() < 0.3 ? "bark" : "yip");
            }
          }
          break;
        }
        case "toPoop": {
          if (runTo(pup.target.x, pup.target.y, L * 1.5, dt)) {
            pup.face = pup.pottyFace || pup.face;
            setState("poop");
          }
          break;
        }
        case "poop": {
          // A squat (eyes screwed up, a little shiver), then plop.
          settle(dt, 0.6);
          if (clock - pup.since >= SQUAT_FOR) plop();
          break;
        }
        case "toBone": {
          if (!bone.shown) {
            setState("idle");
            break;
          }
          if (runTo(pup.target.x, pup.target.y, L * 3, dt)) {
            pup.face = bone.x >= pup.x ? 1 : -1;
            setState("dig");
          }
          break;
        }
        case "dig": {
          // It digs while the digging goes on, then sits by the hole.
          if (!game || !bone.shown || clock - Math.max(bone.dugAt, pup.since) >= DIG_KEEPS) {
            pup.stride = 0;
            setState("idle");
            break;
          }
          // Head down and paws going, earth flying out behind.
          settle(dt, 0);
          pup.headDown = toward(pup.headDown, 1, dt * 6);
          pup.legPhase += dt * 30;
          pup.stride = 0.35;
          if (random() < dt * 18) {
            kit.float("pet-dirt", pup.x - pup.face * scale() * L * 0.2, pup.y - scale() * L * 0.15, { drift: -pup.face * (40 + random() * 50), rise: 30 + random() * 30, ms: 550, size: 9 });
          }
          break;
        }
        default:
          setState("idle");
      }

      // Running about on the grass is muddy, unless it is wet from the hose.
      if (pup.stride > 0.5 && pup.hop === 0 && pup.wet < 0.1 && !hose.spraying && care) PetCare.add(care, "mud", RUN_MUD * dt);
      // It dries off, out of the water.
      if (hose.hitting !== "puppy" && hose.hitting !== "near" && pup.state !== "bath") pup.wet = toward(pup.wet, 0, dt / DRY_FOR);
      if (pup.state !== "frolic") pup.frolic = null;
      if (pup.trip && clock - pup.trip.start >= TRIP_FOR) pup.trip = null;
      pup.tuck = toward(pup.tuck, pup.hand?.over ? 1 : 0, dt * 6);
      // The house's light comes on to show where a carried puppy can go.
      // It dims to a night-light once the puppy is asleep.
      const lit = ["held", "toHouse", "inside"].includes(pup.state);
      doorGlow = pup.nod === 1 ? toward(doorGlow, NIGHT_LIGHT, dt * 0.8) : toward(doorGlow, lit ? 1 : 0, dt * 6);
      if (pup.state !== "eat" && pup.state !== "sniff" && pup.state !== "dig") pup.headDown = toward(pup.headDown, 0, dt * 4);
      // Hop.
      if (pup.hopV || pup.hop > 0) {
        pup.hopV -= L * 9 * dt;
        pup.hop += pup.hopV * dt;
        if (pup.hop <= 0) {
          pup.hop = 0;
          pup.hopV = 0;
        }
      }
      // Tail: fast when happy, petted or excited.
      const excited = (pup.wagUntil || 0) > clock || ["petted", "rolled", "watch", "chase", "bring", "follow", "toBone", "dig", "frolic", "held"].includes(pup.state);
      pup.wagRate = approach(pup.wagRate, excited ? 15 : 5, 4, dt);
      pup.wagAmp = approach(pup.wagAmp, excited ? 0.45 : sleepy() ? 0 : 0.2, 4, dt);
      pup.wagPhase += pup.wagRate * dt;
      pup.wag = Math.sin(pup.wagPhase) * pup.wagAmp;
      // Face: panting, tongue, eyes.
      const panting = pup.stride > 0.3 || excited || pup.lickUntil > clock;
      const open = panting ? 0.55 + Math.sin(clock * 16) * 0.12 : 0.3;
      // Frolicking, it snaps at the drops.
      const snapping = pup.state === "frolic" ? 0.5 + Math.max(0, Math.sin(clock * 9)) * 0.45 : open;
      pup.mouth = pup.hasBall ? 0.55 : pup.state === "eat" ? 0.15 + Math.max(0, Math.sin(clock * 12)) * 0.4 : snapping;
      pup.tongue = !pup.hasBall && pup.state !== "eat";
      if (pup.state === "petted" || pup.state === "rolled" || pup.state === "bath" || pup.state === "poop" || (pup.state === "frolic" && hose.hitting === "puppy")) pup.eyes = "happy";
      else if (clock < pup.blinkUntil) pup.eyes = "shut";
      else pup.eyes = "open";
      if (clock >= pup.nextBlink) {
        pup.blinkUntil = clock + 0.14;
        pup.nextBlink = clock + 2.5 + random() * 3;
      }
      // Sleepy, its mouth opens only for the yawn and its eyes stay shut.
      let yawn = 0;
      if (sleepy()) {
        yawn = Math.sin(clamp((clock - pup.arrived - LOOK_OUT) / YAWN_FOR, 0, 1) * Math.PI);
        Object.assign(pup, { mouth: yawn * 1.3, tongue: false, eyes: "shut" });
      }
      pup.breath = kit.reducedMotion() ? 0 : pup.nod * Math.sin(clock * 1.9);
      const tiltGoal = pup.state === "idle" ? pup.tiltTarget : pup.state === "petted" ? -0.18 : yawn * -0.3;
      pup.tilt = approach(pup.tilt, tiltGoal, 6, dt);
      pup.ear = approach(pup.ear, -pup.stride * 0.6 + (pup.hopV > 0 ? -0.3 : 0) + (sleepy() ? 0 : Math.sin(clock * 3) * 0.04), 8, dt);
      // Hearts while petted.
      if ((pup.state === "petted" || pup.state === "rolled") && stroking && clock >= pup.nextHeart) {
        pup.nextHeart = clock + 0.55;
        const s = depth(pup.y) * L;
        kit.float("pet-heart", pup.x + pup.face * s * 0.2 + (random() - 0.5) * s * 0.3, pup.y - s * (pup.rolled ? 0.7 : 1.15), { drift: (random() - 0.5) * 40, rise: 70 });
      }
    }

    function render() {
      if (!geo) return;
      const L = geo.unit;
      const at = drawnAt();
      const { s } = at;
      const inside = pup.state === "inside";
      const p = {
        face: pup.face, sit: pup.sit, rolled: pup.rolled, stride: pup.stride, legPhase: pup.legPhase,
        wag: pup.wag, mouth: pup.mouth, tongue: pup.tongue, eyes: pup.eyes, tilt: pup.tilt,
        headDown: pup.headDown, ear: pup.ear, mud: pup.mud, wet: pup.wet, nod: pup.nod, breath: pup.breath,
      };
      const moving = pup.stride > 0.02 || pup.rolled;
      // A turn, a blink, rolling over or the tongue is drawn at once; the
      // wag, panting, ears and legs about twenty times a second.
      const quick = [p.face, p.rolled ? 1 : 0, p.tongue ? 1 : 0, p.eyes].join();
      const key = [
        quick, q(s, 40), q(p.sit, 12), moving ? q(p.legPhase % TAU, 4) : 0, q(p.stride, 8),
        q(p.wag, 14), q(p.mouth, 10), q(p.tilt, 25), q(p.headDown, 12), q(p.ear, 14), q(p.mud, 20), q(p.wet, 6),
        q(p.nod, 24), q(p.breath, 8),
      ].join();
      // Once in the house, it is drawn in the doorway.
      const peeking = inside && !pup.trip;
      puppySprite.show(!peeking);
      if (!peeking) puppySprite.draw(key, (ctx) => {
        ctx.scale(s, s);
        drawPuppy(ctx, p, L);
      }, MOTION_GAP, quick);
      renderDoor(peeking ? p : null, s, [quick, key].join());
      const z = pup.state === "held" ? 940 : Math.round(pup.y);
      // A shake after the bath: side to side, quickly.
      const shake = pup.shake > 0 ? Math.sin(kit.clock * 55) * pup.shake * L * s * 0.05 : 0;
      // A little shiver as it squats.
      const strain = pup.state === "poop" ? Math.sin(kit.clock * 38) * L * s * 0.008 : 0;
      puppySprite.place(at.x + shake + strain, at.y, z + 2);
      // The tub's back behind it and its front over its legs.
      tubBackSprite.show(tub.shown);
      tubFrontSprite.show(tub.shown);
      if (tub.shown) {
        // A tub the puppy's size.
        const w = L * (0.55 + 0.5 * pup.grow);
        const line = clamp(L * 0.011, 1.7, 3.2);
        tubBackSprite.draw(String(q(w, 2)), (ctx) => drawTub(ctx, w, false, 0, line));
        tubBackSprite.place(tub.x, tub.y, z + 1);
        tubFrontSprite.draw(`${q(w, 2)}:${q(tub.foam, 4)}`, (ctx) => drawTub(ctx, w, true, tub.foam, line));
        tubFrontSprite.place(tub.x, tub.y, z + 4);
      }
      boneSprite.show(bone.shown);
      if (bone.shown) {
        const size = L * 0.5;
        const out = q(bone.out, 24) / 24;
        boneSprite.draw(`${q(size, 2)}:${out}`, (ctx) => drawBone(ctx, size, out, clamp(L * 0.011, 1.7, 3.2)));
        // A jolt with each dig.
        const jolt = Math.max(0, 1 - (kit.clock - bone.dugAt) * 5) * Math.sin(kit.clock * 45) * L * 0.02;
        boneSprite.place(bone.x + jolt, bone.y, Math.round(bone.y) + 1);
      }
      showNeeds();
      if (look?.need) {
        const r = puppyRect();
        const bubble = clamp(L * 0.3, 46, 66);
        // With no room over its doorway, beside the house, off its face.
        const beside = inside && bubble + 10 > geo.house.y - geo.house.width * DOOR_TOP;
        const x = beside ? geo.house.x - geo.house.width * HOUSE_EAVES - bubble * 0.5 : r.x;
        kit.thinkAt(clamp(x, bubble / 2 + 4, geo.width - bubble / 2 - 4), Math.max(bubble + 10, r.y - r.ry - 4), bubble);
      }
      shadowSprite.draw(`${q(s, 40)}${pup.rolled ? "r" : ""}`, (ctx) => {
        ellipse(ctx, 0, 0, L * s * (pup.rolled ? 0.5 : 0.42), L * s * 0.07);
        ctx.fillStyle = SHADOW;
        ctx.fill();
      });
      shadowSprite.show(!tub.shown && !inside);
      // In a hand, its shadow is on the grass below.
      const ground = pup.state === "held" ? clampGround(pup.x, pup.y + L * 0.25).y : pup.y;
      shadowSprite.place(at.x + pup.face * L * s * 0.04, ground, Math.round(ground));

      // The ball: in the mouth, in a hand, or on the grass.
      const r = geo.ballRadius;
      let bx = ball.x;
      let by = ball.y - ball.z - r;
      let bz = Math.round(ball.y) + 3;
      let bs = depth(ball.y);
      if (ball.held === "mouth") {
        const mouth = mouthPoint();
        bx = mouth.x;
        by = mouth.y;
        bz = z + 3;
        bs = s;
      } else if (ball.held !== null) {
        by = ball.y - r - L * 0.35;
        bz = 950;
      }
      ballSprite.draw(`${q(bs, 40)}:${q(ball.spin % TAU, 3)}`, (ctx) => {
        ctx.scale(bs, bs);
        drawBall(ctx, r, ball.spin);
      });
      ballSprite.place(bx, by, bz);
      const showShadow = ball.held !== "mouth";
      ballShadowSprite.show(showShadow);
      if (showShadow) {
        const lift = ball.held !== null ? L * 0.35 : ball.z;
        const shrink = clamp(1 - lift / (L * 2), 0.45, 1);
        ballShadowSprite.draw(`${q(bs * shrink, 30)}`, (ctx) => {
          ellipse(ctx, 0, 0, r * bs * shrink, r * bs * shrink * 0.32);
          ctx.fillStyle = SHADOW;
          ctx.fill();
        });
        ballShadowSprite.place(ball.x, ball.y - r * 0.05, Math.round(ball.y) + 1);
      }
      bowlSprite.draw(String(bowl.kibble), (ctx) => drawBowl(ctx, L, bowl.kibble));
      bowlSprite.place(bowl.x, bowl.y, Math.round(bowl.y) + 1);
      renderPoops();
      renderHose();
    }

    // The doorway with its light on, and the puppy peeking out of it.
    function renderDoor(p, s, look) {
      const shown = doorGlow > 0 || Boolean(p);
      doorSprite.show(shown);
      if (!shown) return;
      const glow = q(doorGlow, 8) / 8;
      const rise = !p || kit.reducedMotion() ? 1 : q(easeOut((kit.clock - pup.arrived) / PEEK_FOR), 10) / 10;
      const quick = [glow, rise, p ? look.split(",").slice(0, 4) : ""].join();
      doorSprite.draw([quick, p ? look : ""].join(), (ctx) => {
        drawDoorway(ctx, geo.house.width, glow, clamp(geo.unit * 0.01, 1.5, 2.6), p, geo.unit * s, rise);
      }, MOTION_GAP, quick);
      doorSprite.place(geo.house.x, geo.house.y, Math.round(geo.house.y) + 1);
    }

    // The nozzle over everything, the stream from it, and the puddles under
    // everything, fading as they dry.
    function renderHose() {
      const L = geo.unit;
      const line = clamp(L * 0.011, 1.7, 3.2);
      const n = nozzleSize();
      hoseSprite.show(hose.show > 0);
      if (hose.show > 0) {
        hoseSprite.draw(String(q(hose.angle, 40)), (ctx) => drawNozzle(ctx, n, hose.angle, line), MOTION_GAP);
        const arc = hoseArc();
        hoseSprite.place(arc.pivot.x, arc.pivot.y, 960);
      }
      const streaming = hose.head > hose.tail;
      waterSprite.show(streaming);
      if (streaming) {
        const arc = hoseArc();
        const points = [];
        for (let k = 0; k <= 20; k += 1) points.push(...arcPoint(arc, lerp(hose.tail, hose.head, k / 20)));
        const width = clamp(L * 0.07, 7, 18);
        const landing = hose.spraying && hose.head >= 1;
        waterSprite.draw(String(q(hose.flow, 25)), (ctx) => drawWater(ctx, points, width, line, landing, hose.flow), MOTION_GAP);
        waterSprite.place(0, 0, 955);
      }
      puddles.forEach((one) => {
        one.sprite.show(one.life > 0);
        if (one.life <= 0) return;
        one.sprite.draw(String(q(one.size, 0.5)), (ctx) => drawPuddle(ctx, one.size, line));
        one.sprite.place(one.x, one.y, 1);
        const opacity = String(q(Math.min(1, one.life * 1.5), 20) / 20);
        if (one.sprite.canvas.style.opacity !== opacity) one.sprite.canvas.style.opacity = opacity;
      });
    }

    function puppyRect() {
      if (pup.state === "inside") {
        const { x, y, width } = geo.house;
        const ry = width * DOOR_TOP / 2;
        return { x, y: y - ry, rx: Math.max(width * DOOR_HALF * 1.2, 32), ry: Math.max(ry * 1.1, 32) };
      }
      const s = scale() * geo.unit;
      if (pup.rolled) return { x: pup.x, y: pup.y - s * 0.32, rx: Math.max(s * 0.62, 44), ry: Math.max(s * 0.36, 40) };
      return {
        x: pup.x + pup.face * s * 0.1,
        y: pup.y - pup.hop - s * lerp(0.48, 0.58, pup.sit),
        rx: Math.max(s * 0.58, 44),
        ry: Math.max(s * lerp(0.5, 0.6, pup.sit), 44),
      };
    }

    function ballRect() {
      const r = geo.ballRadius;
      if (ball.held === "mouth") {
        const mouth = mouthPoint();
        return { x: mouth.x, y: mouth.y, r: Math.max(r * 1.7, 34) };
      }
      return { x: ball.x, y: ball.y - ball.z - r, r: Math.max(r * 1.9, 36) };
    }

    function bowlRect() {
      return { x: bowl.x, y: bowl.y - geo.unit * 0.09, rx: Math.max(geo.unit * 0.34, 40), ry: Math.max(geo.unit * 0.17, 32) };
    }

    function boneRect() {
      const reach = Math.max(geo.unit * 0.35, 44);
      return { x: bone.x, y: bone.y - geo.unit * 0.12, rx: reach, ry: reach };
    }

    function hit(x, y) {
      if (!geo) return null;
      if (hose.on) return { id: "water", lead: true };
      if (game && bone.shown) {
        const r = boneRect();
        if (insideEllipse(x, y, r.x, r.y, r.rx, r.ry)) return { id: "bone", stroke: true };
      }
      const b = ballRect();
      // A poop in front of the ball (the ball reaches wide for small
      // fingers) is the poop's.
      const poop = game ? null : poopHit(x, y);
      if (ball.held !== "mouth" && Math.hypot(x - b.x, y - b.y) <= b.r && !(poop && poop.y >= ball.y)) return { id: "ball", carry: true };
      const p = puppyRect();
      const onPuppy = insideEllipse(x, y, p.x, p.y, p.rx, p.ry);
      // Where the finger came down, to tell a pull from a rub.
      const puppy = { id: "puppy", stroke: true, carry: true, x, y, inside: pup.state === "inside" };
      // The scooper and the poops, where the puppy isn't in front of them.
      if (!game) {
        // Where the finger came down, so the scooper keeps its place under
        // it once the drag starts.
        if (onScooper(x, y) && (!onPuppy || scooperDepth() >= pup.y)) return { id: "scooper", carry: true, x, y };
        if (poop && (!onPuppy || poop.y >= pup.y)) return { id: "poop", poop };
      }
      if (onPuppy || ball.held === "mouth" && Math.hypot(x - b.x, y - b.y) <= b.r) return puppy;
      if (!game) {
        const c = canRect();
        if (insideEllipse(x, y, c.x, c.y, c.rx, c.ry)) return { id: "can" };
      }
      const w = bowlRect();
      if (insideEllipse(x, y, w.x, w.y, w.rx, w.ry)) return { id: "bowl" };
      if (!game && overHouse(x, y)) return { id: "house" };
      return null;
    }

    function busy() {
      return ["eat", "toBowl", "sniff", "chase", "bring", "toTub", "bath", "shake", "toBone", "dig", "frolic", "toPoop", "poop", "held"].includes(pup.state);
    }

    function goTo(x, y) {
      const target = clampGround(x, y);
      pup.rolled = false;
      setState("go", target);
    }

    function goToBowl() {
      dropBall();
      pup.rolled = false;
      const side = bowl.x < geo.width / 2 ? 1 : -1;
      const target = clampGround(bowl.x + side * geo.unit * 0.58, bowl.y - geo.unit * 0.03);
      setState("toBowl", target);
    }

    function showWanted() {
      feedWantedUntil = kit.clock + 3.5;
    }

    function tap(x, y, where) {
      pup.quietSince = kit.clock;
      const id = where?.id;
      if (game) {
        // In the game, only a dig at the bone counts.
        if (id === "bone" && bone.shown) digBone();
        return;
      }
      if (id === "poop") {
        tapPoop(where.poop);
        return;
      }
      if (id === "scooper") {
        tapScooper();
        return;
      }
      if (id === "can") {
        tapCan();
        return;
      }
      if (id === "house" || id === "puppy" && pup.state === "inside") {
        tapHouse();
        return;
      }
      if (id === "puppy") {
        talk();
        if (pup.state === "rolled") {
          pup.lastStroke = kit.clock;
          pant();
          kit.float("pet-heart", x, y - 20, { drift: 10, rise: 60 });
          return;
        }
        play("yip");
        happy(1.6);
        if (busy()) return;
        hop(1);
        pup.tiltTarget = random() < 0.5 ? -0.25 : 0.25;
        pup.nextTilt = kit.clock + 1.4;
        if (pup.state !== "idle") setState("idle");
        return;
      }
      if (id === "ball") {
        // A kick: away from the finger, with a little bounce.
        const r = geo.ballRadius;
        const dx = ball.x - x || (random() - 0.5);
        const dy = ball.y - r - y;
        const length = Math.hypot(dx, dy) || 1;
        const push = geo.unit * 2.6;
        ball.vx = (dx / length) * push + (random() - 0.5) * geo.unit * 0.6;
        ball.vy = clamp((dy / length) * push * 0.5, -push * 0.4, push * 0.4);
        ball.vz = geo.unit * 2.2;
        play("boing", 0.6);
        if (!busy() || pup.state === "chase") startChase();
        return;
      }
      if (id === "bowl") {
        if (busy() && pup.state !== "chase") return;
        goToBowl();
        return;
      }
      if (busy()) return;
      goTo(x, y);
    }

    function stroke(x, y, where, moved) {
      if (game) {
        // A rub on the bone digs too.
        if (where?.id !== "bone" || !bone.shown) return;
        bone.rub += moved;
        while (bone.shown && bone.rub >= geo.unit * DIG_RUB) {
          bone.rub -= geo.unit * DIG_RUB;
          digBone();
        }
        return;
      }
      if (where?.id !== "puppy" || moved < 0.5) return;
      pup.lastStroke = kit.clock;
      pup.quietSince = kit.clock;
      // In the tub, a stroke scrubs.
      if (pup.state === "bath" || pup.state === "toTub") return;
      if (pup.state === "eat") {
        happy(1);
        return;
      }
      if (busy() || ["rolled", "inside"].includes(pup.state)) return;
      if (pup.state !== "petted") {
        pup.petting = 0;
        setState("petted");
      }
    }

    function grab(id, x, y, where, stroking) {
      if (where?.id === "scooper") return grabScooper(id, x, y, where);
      if (where?.id === "puppy") return pickUp(id, x, y, where, stroking);
      if (game || busy() && !["chase", "bring"].includes(pup.state)) return false;
      pup.hasBall = false;
      pup.rolled = false;
      ball.held = id;
      carry(id, x, y);
      play("squeak");
      pup.nextYip = kit.clock + 0.3;
      setState("watch");
      return true;
    }

    function carry(id, x, y) {
      if (scooper.held === id) {
        carryScooper(x, y);
        return;
      }
      if (pup.hand?.id === id) {
        carryPuppy(x, y);
        return;
      }
      if (ball.held !== id) return;
      const at = clampGround(x, y + geo.ballRadius + geo.unit * 0.35);
      ball.x = clamp(x, geo.ballRadius, geo.width - geo.ballRadius);
      ball.y = at.y;
      ball.z = 0;
    }

    function drop(id, x, y, vx, vy, lifted) {
      if (scooper.held === id) {
        dropScooper(x, y);
        return;
      }
      if (pup.hand?.id === id) {
        putDown(x, y, lifted);
        return;
      }
      if (ball.held !== id) return;
      ball.held = null;
      pup.quietSince = kit.clock;
      const speed = Math.hypot(vx, vy);
      const L = geo.unit;
      ball.z = L * 0.35;
      if (speed < 120) {
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
      } else {
        const limit = L * 7;
        const scale = Math.min(1, limit / speed);
        ball.vx = vx * scale;
        // Up the screen is away across the grass.
        ball.vy = vy * scale * 0.55;
        ball.vz = clamp(speed * scale * 0.35, L * 0.8, L * 3.2);
        play("boing", 0.5);
      }
      startChase();
    }

    function lead(id, x, y) {
      if (hose.on) {
        aimHose(id, x, y);
        return;
      }
      if (game || busy() && pup.state !== "follow") return;
      if (pup.state === "rolled") return;
      pup.lead = { id, x, y };
      pup.quietSince = kit.clock;
      if (pup.state !== "follow") setState("follow");
    }

    // Where a lead takes the puppy: beside the finger, not under it.
    function besideLead(lead) {
      const dx = lead.x - pup.x;
      return clampGround(lead.x - Math.sign(dx || 1) * geo.unit * 0.62, lead.y + geo.unit * 0.05);
    }

    function leadEnd(id) {
      if (hose.fingers.delete(id)) return;
      if (pup.lead?.id !== id) return;
      const last = pup.lead;
      pup.lead = null;
      if (pup.state !== "follow") return;
      // A finger lifted before the puppy got there (a slow tap, or a short
      // rest): it carries on to where the finger was.
      const goal = besideLead(last);
      if (Math.hypot(goal.x - pup.x, goal.y - pup.y) > geo.unit * 0.12) setState("go", goal);
      else setState("idle");
    }

    function action(name) {
      if (!geo) return;
      if (name === "game") {
        startGame();
        return;
      }
      if (game) return;
      if (name === "hose") {
        if (hose.on) endHose();
        else startHose();
        return;
      }
      if (name === "bath") {
        endHose();
        startBath();
        return;
      }
      if (name !== "feed" || tub.shown) return;
      endHose();
      feedWantedUntil = 0;
      bowl.kibble = KIBBLE;
      play("pour");
      pup.quietSince = kit.clock;
      // With the ball or the puppy in a hand, dinner waits.
      if (ball.held !== null && ball.held !== "mouth" || pup.hand) return;
      goToBowl();
    }

    function layout(W, H) {
      const horizon = Math.round(H * (W > H ? 0.3 : 0.34));
      const ground = H - horizon;
      const unit = clamp(Math.min(W * 0.4, ground * 0.62), 90, 280);
      geo = {
        width: W,
        height: H,
        horizon,
        unit,
        ballRadius: unit * 0.12,
        top: horizon + unit * 0.3,
        bottom: H - unit * 0.1,
        left: unit * 0.62,
        right: W - unit * 0.62,
        home: { x: W * 0.5, y: lerp(horizon + unit * 0.3, H - unit * 0.1, 0.55) },
        house: { x: W - Math.max(unit * 0.62, W * 0.14), y: horizon + unit * 0.2, width: unit * 0.9 },
      };
      if (geo.right < geo.left) geo.left = geo.right = W / 2;
      // Where the stage is low, the game's button would hang over the
      // house's door: the house moves in beside it.
      const { house } = geo;
      const corner = kit.button("game")?.getBoundingClientRect();
      const stage = kit.root.getBoundingClientRect();
      if (corner?.width && corner.bottom - stage.top > house.y - house.width * HOUSE_WALL) {
        house.x = Math.min(house.x, corner.left - stage.left - kit.root.clientLeft - 6 - house.width * HOUSE_EAVES);
      }
      // The Christmas tree, between the trash can and the house, or on a
      // tiny phone, with no gap there, on the snow in front.
      const left = Math.max(unit * 0.42, W * 0.1) + unit * 0.34;
      const right = house.x - house.width * HOUSE_EAVES;
      geo.tree = { x: lerp(left, right, W > H ? 0.6 : 0.5), y: horizon + unit * 0.12, h: Math.min(horizon * 0.92, unit * 1.3, (right - left) * 1.5) };
      if (geo.tree.h < 56) geo.tree = { x: W - unit * 0.34, y: horizon + unit * 0.95, h: unit * 0.66 };
      bowl.x = clamp(W * (W > H ? 0.14 : 0.2), unit * 0.4, W - unit * 0.4);
      bowl.y = lerp(geo.top, geo.bottom, 0.94);
      if (!pup.placed) {
        pup.placed = true;
        pup.x = geo.home.x;
        pup.y = geo.home.y;
        ball.x = clamp(W * 0.8, unit * 0.3, W - unit * 0.3);
        ball.y = lerp(geo.top, geo.bottom, 0.8);
      } else {
        pup.trip = null;
        Object.assign(pup, pup.state === "inside" ? doorstep() : clampGround(pup.x, pup.y));
        const b = clampGround(ball.x, ball.y);
        ball.x = clamp(ball.x, geo.ballRadius, W - geo.ballRadius);
        ball.y = b.y;
      }
      can.w = unit * 0.36;
      can.x = clamp(Math.max(unit * 0.42, W * 0.1), can.w * 0.6, W - can.w * 0.6);
      can.y = horizon + unit * 0.16;
      scooper.w = unit * 0.24;
      scooper.rest = { x: can.x + can.w * 0.5 + scooper.w * depth(can.y) * 0.55, y: can.y + unit * 0.03 };
      settleScooper();
      canSprite.size(can.w * 1.8, can.w * 2.5, can.w * 1.08, can.w * 2.35);
      scooperSprite.size(scooper.w * 3.8, scooper.w * 3.3, scooper.w * 2.45, scooper.w * 2.65);
      poopPool.forEach(({ sprite }) => sprite.size(unit * 0.36, unit * 0.27, unit * 0.18, unit * 0.21));
      if (care) syncPoops();
      puppySprite.size(unit * 1.53, unit * 1.52, unit * 0.75, unit * 1.42);
      doorSprite.size(unit * 0.62, unit * 0.62, unit * 0.31, unit * 0.57);
      tubBackSprite.size(unit * 1.2, unit * 0.62, unit * 0.6, unit * 0.58);
      tubFrontSprite.size(unit * 1.2, unit * 0.8, unit * 0.6, unit * 0.62);
      boneSprite.size(unit * 0.62, unit * 0.62, unit * 0.31, unit * 0.48);
      // The stream can go anywhere on the stage; drawn at one pixel a pixel.
      waterSprite.size(W + WATER_MARGIN * 2, H + WATER_MARGIN * 2, WATER_MARGIN, WATER_MARGIN, 1);
      const n = nozzleSize();
      hoseSprite.size(n * 1.4, n * 1.4, n * 0.7, n * 0.7);
      hose.x = clamp(hose.show > 0 ? hose.x : hoseRest(), n * 0.6, Math.max(n * 0.6, W - n * 0.6));
      puddles.forEach((one) => {
        one.sprite.size(unit * PUDDLE_MOST * 2 + 12, unit * PUDDLE_MOST * 0.6 + 12);
        // A new size of stage: the puddles dry up.
        one.life = 0;
      });
      shadowSprite.size(unit * 1.1, unit * 0.2);
      const r = geo.ballRadius;
      ballSprite.size(r * 2 + 8, r * 2 + 8);
      ballShadowSprite.size(r * 2 + 6, r + 4);
      bowlSprite.size(unit * 0.62, unit * 0.32, unit * 0.31, unit * 0.27);
    }

    function posesCutOff() {
      const { width, height, ox, oy, density } = puppySprite;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const cut = [];
      // Standing, walking or sitting, nothing goes into the ground (a leg's
      // end showing under its paw did): the deepest ink below the feet's
      // line, past the outline's own width, in pixels.
      const sunk = [];
      const outline = clamp(geo.unit * 0.011, 1.7, 3.2);
      const ground = Math.ceil((oy + outline + 1) * density);
      const poses = [];
      for (let sit = 0; sit <= 1.0001; sit += 0.1) {
        for (const wag of [-1, -0.5, 0, 0.5, 1]) {
          for (const headDown of [0, 0.5, 1]) {
            // Eating or sniffing, the head comes straight down (no tilt);
            // it is half up again before an idle tilt builds.
            for (const tilt of headDown === 1 ? [-0.1, 0, 0.1] : [-0.25, 0, 0.25]) {
              for (const [stride, legPhase] of [[0, 0], [1, 0], [1, Math.PI / 2], [1, Math.PI], [1, Math.PI * 1.5]]) {
                poses.push({ sit, wag, headDown, tilt, stride, legPhase, rolled: false });
              }
            }
          }
        }
      }
      for (let legPhase = 0; legPhase < TAU; legPhase += TAU / 8) {
        for (const wag of [-1, 0, 1]) poses.push({ sit: 1, wag, headDown: 0, tilt: 0, stride: 0, legPhase, rolled: true });
      }
      for (const pose of poses) {
        const p = { face: 1, mouth: 1, tongue: true, eyes: "open", ear: 0, ...pose };
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(density, 0, 0, density, ox * density, oy * density);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        drawPuppy(ctx, p, geo.unit);
        const edges = [
          ctx.getImageData(0, 0, canvas.width, 1), ctx.getImageData(0, canvas.height - 1, canvas.width, 1),
          ctx.getImageData(0, 0, 1, canvas.height), ctx.getImageData(canvas.width - 1, 0, 1, canvas.height),
        ];
        const sides = ["top", "bottom", "left", "right"].filter((side, index) => edges[index].data.some((value, at) => at % 4 === 3 && value > 24));
        const named = () => Object.fromEntries(Object.entries(pose).map(([key, value]) => [key, typeof value === "number" ? +value.toFixed(2) : value]));
        if (sides.length) cut.push({ sides: sides.join(" "), ...named() });
        if (!pose.rolled && ground < canvas.height) {
          const below = ctx.getImageData(0, ground, canvas.width, canvas.height - ground).data;
          let deepest = -1;
          for (let at = 3; at < below.length; at += 4) if (below[at] > 24) deepest = Math.max(deepest, Math.floor((at - 3) / 4 / canvas.width));
          if (deepest >= 0) sunk.push({ px: +((deepest + 1) / density).toFixed(1), ...named() });
        }
      }
      return { poses: poses.length, cut, sunk };
    }

    // The puppy standing still, drawn at each mud level (and once soaked):
    // how many pixels differ from it clean (by more than a hair) in its legs,
    // coat and head, and by how much in all (0 to 1 a pixel, summed).
    // The food in the bowl at each kibble count, from full to empty, on a
    // canvas the bowl's size (sizes in pixels): food is what differs from
    // the empty bowl. spill: food (brown) outside the bowl's open top, other
    // than a heap over the back of the rim; cover: how much of the open top
    // it hides; overRim: food higher than the rim's top; aboveMouth: food
    // higher than the open top's back edge.
    function bowlDrawn() {
      const { width, height, ox, oy, density } = bowlSprite;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const unit = geo.unit;
      const drawn = (kibble) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(density, 0, 0, density, ox * density, oy * density);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        drawBowl(ctx, unit, kibble);
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      };
      const empty = drawn(0);
      const mouth = bowlMouth(unit);
      const rimTop = -unit * 0.13 * 1.42;
      const edge = 1.5;
      const inside = (x, y, grow) => (x / (mouth.rx + grow)) ** 2 + ((y - mouth.y) / (mouth.ry + grow)) ** 2 <= 1;
      const levels = [];
      for (let kibble = KIBBLE; kibble >= 0; kibble -= 1) {
        const data = drawn(kibble);
        const out = { kibble, food: 0, spill: 0, cover: 0, overRim: 0, aboveMouth: 0 };
        let open = 0;
        let hidden = 0;
        for (let at = 0; at < data.length; at += 4) {
          const index = at / 4;
          const x = (index % canvas.width) / density - ox;
          const y = Math.floor(index / canvas.width) / density - oy;
          const changed = Math.max(...[0, 1, 2, 3].map((c) => Math.abs(data[at + c] - empty[at + c]))) > 24;
          if ((x / (mouth.rx * 0.85)) ** 2 + ((y - mouth.y) / (mouth.ry * 0.85)) ** 2 <= 1) {
            open += 1;
            if (changed) hidden += 1;
          }
          if (!changed || !data[at + 3] || data[at] - data[at + 2] < 30 || data[at] < data[at + 1]) continue;
          out.food += 1;
          if (!inside(x, y, edge) && !(y < mouth.y && Math.abs(x) <= mouth.rx + edge)) out.spill += 1;
          if (y < rimTop) out.overRim += 1;
          if (y < mouth.y - mouth.ry - edge) out.aboveMouth += 1;
        }
        out.cover = +(hidden / Math.max(1, open)).toFixed(3);
        levels.push(out);
      }
      return { kibble: KIBBLE, levels };
    }

    function dirtDrawn(levels = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
      const { width, height, ox, oy, density } = puppySprite;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const unit = geo.unit;
      const pose = { face: 1, sit: 0, rolled: false, stride: 0, legPhase: 0, wag: 0, mouth: 0.3, tongue: true, eyes: "open", tilt: 0, headDown: 0, ear: 0 };
      const drawn = (extra) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(density, 0, 0, density, ox * density, oy * density);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        drawPuppy(ctx, { ...pose, ...extra }, unit);
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      };
      const clean = drawn({ mud: 0, wet: 0 });
      const area = (index) => {
        const x = ((index % canvas.width) / density - ox) / unit;
        const y = (Math.floor(index / canvas.width) / density - oy) / unit;
        if (y > -0.28) return "legs";
        // The head, clear of the body's top (and the mud on it).
        return x > 0.25 && y < -0.62 ? "head" : "coat";
      };
      const compare = (data) => {
        const out = { legs: 0, coat: 0, head: 0, diff: 0 };
        for (let at = 0; at < data.length; at += 4) {
          const change = Math.max(Math.abs(data[at] - clean[at]), Math.abs(data[at + 1] - clean[at + 1]), Math.abs(data[at + 2] - clean[at + 2]));
          if (!clean[at + 3]) continue;
          out.diff += change / 255;
          if (change > 24) out[area(at / 4)] += 1;
        }
        out.diff = Math.round(out.diff);
        return out;
      };
      return {
        levels: levels.map((mud) => ({ mud, ...compare(drawn({ mud, wet: 0 })) })),
        wet: compare(drawn({ mud: 0, wet: 1 })),
      };
    }

    const board = PetKit.board(options, {
      build(theKit) {
        kit = theKit;
        for (let k = 0; k < PUDDLES; k += 1) puddles.push({ sprite: kit.sprite("puddle"), x: 0, y: 0, size: 0, life: 0, fedAt: -Infinity });
        for (let k = 0; k < POOP_MOST + SCOOP_HOLDS; k += 1) {
          const sprite = kit.sprite("poop");
          sprite.show(false);
          poopPool.push({ sprite, used: false });
        }
        canSprite = kit.sprite("trash-can");
        scooperSprite = kit.sprite("scooper");
        shadowSprite = kit.sprite("puppy-shadow");
        doorSprite = kit.sprite("dog-house-door");
        bowlSprite = kit.sprite("puppy-bowl");
        boneSprite = kit.sprite("bone");
        tubBackSprite = kit.sprite("tub-back");
        puppySprite = kit.sprite("puppy");
        tubFrontSprite = kit.sprite("tub-front");
        ballShadowSprite = kit.sprite("ball-shadow");
        ballSprite = kit.sprite("ball");
        waterSprite = kit.sprite("water");
        hoseSprite = kit.sprite("hose");
        [doorSprite, boneSprite, tubBackSprite, tubFrontSprite, waterSprite, hoseSprite, ...puddles.map((one) => one.sprite)].forEach((one) => one.show(false));
        hoseButton = kit.button("hose");
        hoseButton?.setAttribute("aria-pressed", "false");
        care = PetCare.restore("puppy", kit.load(), kit.now());
        kit.showBest(care.best);
      },
      layout,
      paint: (ctx, W, H) => paintYard(ctx, W, H, geo),
      festive: () => ({ trees: [geo.tree] }),
      update,
      render,
      hit,
      tap,
      stroke,
      strokeEnd() {},
      grab,
      carry,
      drop,
      lead,
      leadEnd,
      action,
      wake() {
        // Pleased to see you.
        pup.quietSince = kit.clock;
        pup.since = kit.clock;
        if (geo) {
          // In its house, it is fast asleep.
          if (pup.state === "inside") Object.assign(pup, { arrived: -Infinity, yawned: true, nod: 1 });
          else {
            hop(0.7);
            happy(2);
            play("yip");
          }
          tend(true);
          placeWaiting();
          showNeeds();
        }
      },
      sleep() {
        // Everything settles where it is.
        if (ball.held !== null && ball.held !== "mouth") ball.held = null;
        dropBall();
        ball.z = 0;
        ball.vx = ball.vy = ball.vz = 0;
        pup.rolled = false;
        pup.hop = pup.hopV = 0;
        pup.stride = 0;
        pup.sit = 1;
        pup.headDown = 0;
        pup.lead = null;
        if (pup.state === "eat" || pup.state === "toBowl") bowl.kibble = 0;
        settleScooper();
        // The hose is put away; a bath finishes; a game ends quietly.
        endHose();
        Object.assign(hose, { show: 0, spraying: false, head: 0, tail: 0, aim: null, hitting: null, washing: false });
        puddles.forEach((one) => { one.life = 0; });
        pup.frolic = null;
        if (tub.shown) endBath();
        if (game) endGame(false);
        resultsUntil = 0;
        kit.gameDone();
        pup.shake = 0;
        // In the house, or on its way there, it is in when they come back.
        if (pup.state === "toHouse") Object.assign(pup, { state: "inside", ...doorstep(), face: geo.house.x > geo.width / 2 ? -1 : 1 });
        else if (pup.state !== "inside") pup.state = "idle";
        pup.trip = null;
        pup.tuck = 0;
        feedWantedUntil = 0;
        if (care) kit.save(care);
      },
      check(name, ...args) {
        // As if left alone long enough to fetch the ball itself.
        if (name === "bored") pup.quietSince = pup.since = kit.clock - SELF_FETCH_AFTER - 1;
        // Sets its care as checks need it ({ needs, goodMs, bornAt, best }).
        if (name === "care") {
          const [values] = args;
          Object.assign(care.needs, values.needs || {});
          ["goodMs", "bornAt", "best"].forEach((key) => { if (key in values) care[key] = values[key]; });
          care.updatedAt = kit.now();
          tend(true);
          kit.showBest(care.best);
          return { ...care };
        }
        // Every pose drawn on a canvas the puppy's size: the ones that
        // reach its edge (and would be cut off).
        if (name === "poses") return posesCutOff();
        // How much the dirt changes its drawing at each mud level.
        if (name === "dirt") return dirtDrawn(...args);
        // How the food sits in the bowl at each kibble count.
        if (name === "bowl") return bowlDrawn();
        // This many more poops (as many as the yard has room for), on the
        // grass at once as if they came while no one was here.
        if (name === "poops") {
          const [count = 1] = args;
          const room = POOP_MOST - care.poops.length - care.poopsWaiting;
          care.poopsWaiting += clamp(Math.floor(count), 0, room);
          placeWaiting();
          return yardPoops.length;
        }
        // The next poop due inMs from now (and a meal's, given mealInMs).
        if (name === "poop-due") {
          const [{ inMs = 0, mealInMs = null } = {}] = args;
          care.poopAt = kit.now() + inMs;
          if (mealInMs !== null) care.mealPoopAt = kit.now() + mealInMs;
          tend(true);
          return { waiting: care.poopsWaiting, poopAt: care.poopAt, mealPoopAt: care.mealPoopAt };
        }
        // The can, the scooper and a poop drawn at their most: any that
        // would be cut off at their sprite's edge.
        if (name === "poop-art") return poopArtCut();
        // Where the next n poops would go (none is put there).
        if (name === "poop-spots") return Array.from({ length: args[0] || 1 }, () => poopSpot());
        // A poop put at (x, y) on the stage: its place on the grass, or -1.
        if (name === "poop-at") {
          const [x, y] = args;
          if (care.poops.length + care.poopsWaiting >= POOP_MOST) return -1;
          care.poopsWaiting += 1;
          const one = addPoop(x, y, false);
          saveCare();
          return yardPoops.indexOf(one);
        }
        // What a finger landing at (x, y) on the stage would touch (and
        // which poop, by its place on the grass).
        if (name === "hit") {
          const found = hit(...args);
          return found && { id: found.id, index: found.poop ? yardPoops.indexOf(found.poop) : undefined };
        }
        // The puppy in a pose (as for drawPuppy), zoom times bigger: a
        // canvas, its feet's middle at unit*0.7 from the left, unit*1.3
        // down.
        if (name === "portrait") {
          const [pose, zoom = 3] = args;
          const unit = geo.unit;
          const p = { face: 1, sit: 0, rolled: false, stride: 0, legPhase: 0, wag: 0, mouth: 0, tongue: false, eyes: "open", tilt: 0, headDown: 0, ear: 0, mud: 0, wet: 0, ...pose };
          return PetKit.portrait({ left: -unit * 0.7, top: -unit * 1.3, right: unit * 0.85, bottom: unit * 0.08 }, zoom, (ctx) => drawPuppy(ctx, p, unit));
        }
        // The spots this many bones in a row would come up at, with the
        // puppy, ball and bowl where they are, or with the puppy (and a
        // ball it isn't holding) at home in the middle of the yard when
        // home is set; the game's own record of its last bones and the
        // puppy's place are left as they were. Also the puppy's and the
        // bowl's rects the spots were picked around.
        if (name === "bone-spots") {
          const [count = 90, home = false] = args;
          const kept = recentBones.splice(0);
          const was = { x: pup.x, y: pup.y, ballX: ball.x, ballY: ball.y };
          if (home) {
            pup.x = geo.home.x;
            pup.y = geo.home.y;
            if (ball.held === null) {
              ball.x = geo.home.x;
              ball.y = geo.home.y;
            }
          }
          const spots = [];
          for (let index = 0; index < count; index += 1) {
            const spot = boneSpot();
            rememberBone(spot);
            spots.push({ x: spot.x, y: spot.y });
          }
          const rects = { puppy: puppyRect(), bowl: bowlRect() };
          Object.assign(pup, { x: was.x, y: was.y });
          Object.assign(ball, { x: was.ballX, y: was.ballY });
          recentBones.splice(0, recentBones.length, ...kept);
          return { spots, ...rects };
        }
        return null;
      },
      debug: () => (geo ? {
        state: pup.state,
        puppy: { x: pup.x, y: pup.y, face: pup.face, sit: pup.sit, rolled: pup.rolled, hop: pup.hop, hasBall: pup.hasBall, petting: pup.petting, mud: pup.mud, wet: pup.wet, frolic: pup.frolic && { ...pup.frolic } },
        house: { ...geo.house, glow: doorGlow, inside: pup.state === "inside", asleep: pup.nod === 1, held: pup.state === "held", traveling: Boolean(pup.trip), door: { shown: !doorSprite.canvas.hidden, z: doorSprite.z } },
        ball: { x: ball.x, y: ball.y, z: ball.z, held: ball.held, moving: ballMoving() },
        bowl: { x: bowl.x, y: bowl.y, kibble: bowl.kibble },
        care: care && { needs: { ...care.needs }, best: care.best, goodMs: care.goodMs, bornAt: care.bornAt },
        look: look && { need: look.need, stage: look.stage, size: look.size, shows: { ...look.shows } },
        tub: { ...tub },
        hose: {
          on: hose.on, show: hose.show, spraying: hose.spraying, head: hose.head, tail: hose.tail, sprays: hose.sprays,
          aim: hose.aim && { ...hose.aim }, land: { ...hose.land }, x: hose.x, angle: hose.angle, fingers: hose.fingers.size,
          hitting: hose.hitting, idle: kit.clock - hose.lastAt, tip: hoseArc().tip,
          pressed: hoseButton?.getAttribute("aria-pressed") === "true",
        },
        puddles: puddles.filter((one) => one.life > 0).map((one) => ({ x: one.x, y: one.y, size: one.size, life: one.life })),
        poops: yardPoops.map((one) => ({ x: one.x, y: one.y, size: poopSize(one.y), fresh: kit.clock - one.landedAt < POOP_POP })),
        poopCare: care && {
          count: care.poops.length, waiting: care.poopsWaiting, scooped: care.scooped, poopAt: care.poopAt,
          mealPoopAt: care.mealPoopAt, poopedAt: care.poopedAt, cleanedAt: care.cleanedAt, spots: care.poops.map((one) => ({ ...one })),
        },
        scooper: {
          x: scooper.x, y: scooper.y, mode: scooper.mode, load: panLoad(), jobs: scooper.jobs.length, rest: { ...scooper.rest },
          w: scooperSize(), lean: scooper.lean, tilt: scooperTilt(), lift: scooperLift(), flying: flyingPoops.length,
          z: scooperSprite.z, hidden: scooperSprite.canvas.hidden,
        },
        can: { x: can.x, y: can.y, w: can.w, open: can.open, falling: can.falling.length },
        poopArea: poopArea(),
        game: game && { score: game.score, quiet: kit.clock - game.quietSince, bone: bone.shown ? { x: bone.x, y: bone.y, digs: bone.digs, need: bone.need, out: bone.out } : null },
        rects: {
          puppy: puppyRect(), ball: ballRect(), bowl: bowlRect(), bone: game && bone.shown ? boneRect() : null,
          scooper: scooperRect(), can: canRect(), poops: yardPoops.map(poopRect),
        },
        geo: { ...geo },
      } : {}),
    });
    return board;
  }

  return { create, ROLL_AFTER, UNROLL_AFTER, KIBBLE, SELF_FETCH_AFTER };
})();
if (typeof module !== "undefined") module.exports = Puppy;
