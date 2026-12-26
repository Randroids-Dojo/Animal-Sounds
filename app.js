"use strict";

// Hold duration for the parent escape hatch (✕). Applied to the button's
// CSS transition in init() so the visual fill always matches the trigger.
const HOLD_MS = 1200;
const TAP_SLOP_PX = 12;
const DRAG_SLOP_PX = 4;
const TAP_MAX_MS = 700;
const TAP_ARBITRATION_MS = 90;
const PLAYBACK_CHECK_MS = 250;
const PLAYBACK_BUFFER_MS = 30000;
const MAX_PLAYBACK_MS = 4 * 60 * 1000;
// CSS-pixel contact geometry is optional. These deliberately conservative
// limits reject only contacts much broader than a toddler fingertip.
const BROAD_CONTACT_MAJOR_PX = 70;
const BROAD_CONTACT_AREA_PX2 = 2800;
const SESSION_LIMIT_MS = 15 * 60 * 1000;
const DAILY_LIMIT_MS = 60 * 60 * 1000;
const FIRST_BREAK_MS = 3 * 60 * 60 * 1000;
const MAX_BREAK_MS = 3 * 60 * 60 * 1000;
const IDLE_DIM_MS = 45 * 1000;
// Preserve usage and locks across reloads and app/device restarts.
const SCREEN_TIME_KEY = "animal-sounds-screen-time-v1";
// The hidden reset of today's screen time: one finger on the title and one on
// the Today clock, both held this long. No taps, so it cannot set off a kiosk
// app's own tap-counting gesture, and a child's tapping cannot set it off.
const RESET_HOLD_MS = 30 * 1000;
// How far past the title's and the clock's own boxes a finger may rest.
const RESET_HOLD_PAD_PX = 16;
const PUZZLE_GRID_SIZE = 3;
const PUZZLE_PIECE_COUNT = PUZZLE_GRID_SIZE ** 2;
const PUZZLE_SNAP_MS = 170;
// The completion chime has faded by then, and "You did it!" is showing.
const PUZZLE_NAME_DELAY_MS = 700;
// Picking up and putting down a loose piece, which lies smaller in the tray.
const PUZZLE_RESIZE_MS = 140;
// A carried piece is drawn this much larger than its spot, as if lifted.
const PUZZLE_LIFT_SCALE = 1.06;
// Space between the board and the screen's sides.
const PUZZLE_MARGIN = 8;
// The smallest loose piece the board gives up width for; a toddler's fingertip.
const PUZZLE_MIN_TRAY_PIECE = 48;
const SVG_NS = "http://www.w3.org/2000/svg";
// The pet goldfish lives on, in real time, across reloads and restarts.
const GOLDFISH_KEY = "animal-sounds-goldfish-v1";

// Loaded once at startup; each entry: { name, videoId, image, hue? }
let animals = [];
let dinosaurs = [];
let foods = [];
let robots = [];

const grid = document.getElementById("grid");
const appTitle = document.getElementById("app-title");
const overlay = document.getElementById("overlay");
const shield = document.getElementById("shield");
const loading = document.getElementById("loading");
const loadingImg = document.getElementById("loading-img");
const loadingName = document.getElementById("loading-name");
const closeBtn = document.getElementById("close-btn");
const timeLimit = document.getElementById("time-limit");
const timeLimitTitle = document.getElementById("time-limit-title");
const timeLimitMessage = document.getElementById("time-limit-message");
const idleDim = document.getElementById("idle-dim");
const dailyTime = document.getElementById("daily-time");
const dailyTimeValue = document.getElementById("daily-time-value");
const resetHoldNote = document.getElementById("reset-hold");
const resetHoldValue = document.getElementById("reset-hold-value");
const puzzleBoard = document.getElementById("puzzle-board");
const puzzleTray = document.getElementById("puzzle-tray");
const puzzleScreen = document.getElementById("puzzle-screen");
const puzzleName = document.getElementById("puzzle-name");
const puzzleSuccess = document.getElementById("puzzle-success");
const puzzleCuts = document.getElementById("puzzle-cuts");
const puzzleHueRotate = document.getElementById("puzzle-hue-rotate");
const pageTabs = document.querySelectorAll("[data-page-target]");
const groupTabs = document.querySelectorAll("[data-group-target]");
const pageTabRows = document.querySelectorAll(".page-tab-row");
// Each page belongs to the group whose shelf holds its tab.
const PAGE_GROUPS = Object.fromEntries([...pageTabs].map((tab) => [tab.dataset.pageTarget, tab.closest(".page-tab-row").dataset.group]));
// A group's button opens the page last shown in it, at first its first page.
const groupPages = Object.fromEntries([...pageTabRows].map((row) => [row.dataset.group, row.querySelector("[data-page-target]").dataset.pageTarget]));
const PAGE_SCREENS = { animals: "animal-screen", puzzle: "puzzle-screen", dinosaurs: "dinosaur-screen", foods: "food-screen", alphabet: "alphabet-screen", lessons: "lessons-screen", fish: "fish-screen", words: "words-screen", house: "house-screen", rps: "rps-screen", boards: "boards-screen", puppy: "puppy-screen", turtle: "turtle-screen", kittens: "kittens-screen", horse: "horse-screen", barn: "barn-screen" };
const fishTankElement = document.getElementById("fish-tank");
const wordsScreen = document.getElementById("words-screen");
const houseScreen = document.getElementById("house-screen");
const rpsScreen = document.getElementById("rps-screen");
const boardsScreen = document.getElementById("boards-screen");
const petScreens = [...document.querySelectorAll(".pet-screen")];
// The pages that keep their sounds going: the others suspend the audio.
const LIVE_SOUND_PAGES = ["fish", "words", "house", "rps", "boards", "puppy", "turtle", "kittens", "horse", "barn"];
const HOUSE_KEY = "animal-sounds-house-v1";
const RPS_KEY = "animal-sounds-rps-v1";
const BOARDS_KEY = "animal-sounds-boards-v1";
let playViewport = { width: 0, height: 0, rotation: 0 };

// Reuse the player for consecutive Sounds taps; release its iframe and
// buffers when leaving Sounds. Each selection keeps its own playback guards.
let player = null;
let playerReady = false;
let watchdog = null;
let activePlayback = null;

function localDay(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function freshScreenTime() {
  return { day: localDay(), dailyMs: 0, sessionMs: 0, breakCount: 0, lockedUntil: 0 };
}

function loadScreenTime() {
  try {
    const saved = JSON.parse(localStorage.getItem(SCREEN_TIME_KEY));
    if (saved?.day === localDay() && Number.isFinite(saved.dailyMs) && Number.isFinite(saved.sessionMs)) {
      return {
        day: saved.day,
        dailyMs: Math.max(0, saved.dailyMs),
        sessionMs: Math.max(0, saved.sessionMs),
        breakCount: Math.max(0, Math.floor(saved.breakCount || 0)),
        lockedUntil: Math.max(0, saved.lockedUntil || 0),
      };
    }
  } catch (_) {
    // A private-mode or malformed-storage failure should not break the app.
  }
  return freshScreenTime();
}

let screenTime = loadScreenTime();
// The reset hold in progress: when it began, its two spots and its next tick.
let resetHold = null;
let countingSince = null;
let lastInteractionAt = Date.now();
let puzzleDeck = null;
// This round's picture, and the next one, whose image loads in the meantime.
let currentPuzzle = null;
let upcomingPuzzle = null;
let puzzlePlaced = 0;
// Active drags keyed by pointer ID, so each finger can carry its own piece.
const puzzleDrags = new Map();
let puzzleDragFrame = null;
// Carried copies still sliding into their spots, each with its landing step.
const puzzleSlides = new Set();
const puzzleDragCandidates = new Map();
const puzzleHitAreas = new WeakMap();
let puzzleHitContext = null;
const puzzleDragArtwork = new WeakMap();
let puzzleArtLoad = null;
let puzzleArtReady = Promise.resolve();
const tileTapCandidates = new Map();
let pendingTileTaps = [];
let tileTapTimer = null;
let suppressTouchClicksUntil = 0;
let puzzleCompleting = false;
let puzzleSuccessTimer = null;
let audioContext = null;
// Pointers down, by ID, with their type.
const downPointers = new Map();
const wakePointers = new Set();
let wakingGesture = false;
let suppressWakeClick = false;
let fishTank = null;
// Touches on the water that have moved far enough to lead the fish.
const fishFollowers = new Map();
let fishLeadEndedAt = 0;
let fishTalking = false;
let fishTalkTimer = null;
let petTalking = false;
let petTalkTimer = null;
// The tank's sounds still playing, so leaving the tank can stop them.
const fishSoundNodes = new Set();
let wordBoard = null;
let houseBoard = null;
let rpsBoard = null;
let boardGames = null;
// The play pets' boards, by page.
let petBoards = {};

function saveScreenTime() {
  try {
    localStorage.setItem(SCREEN_TIME_KEY, JSON.stringify(screenTime));
  } catch (_) {
    // The limits still work for this open session when storage is unavailable.
  }
}

function resetScreenTime() {
  screenTime = freshScreenTime();
  countingSince = null;
  timeLimit.hidden = true;
  appTitle.classList.remove("time-locked");
  wakeIdleScreen();
  saveScreenTime();
  renderDailyTime();
}

// Where the title or the clock is on the screen right now. On a sideways
// tablet the Puzzle tab turns the whole page, and these two with it.
function resetHoldSpot(element) {
  const box = element.getBoundingClientRect();
  return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
}

// Which of the two a touch rests on: 0 the title, 1 the clock, -1 neither. A
// finger may sit a little beside the word, but only inside the grip band,
// where touches do nothing else. Where the two margins meet on a very narrow
// phone, a touch belongs to the nearer word, never to both.
function resetHoldSpotAt(touch, spots) {
  const x = touch.clientX;
  const y = touch.clientY;
  if (!inSafeArea(x, y)) return -1;
  let found = -1;
  let nearest = Infinity;
  spots.forEach((spot, index) => {
    if (x < spot.left - RESET_HOLD_PAD_PX || x > spot.right + RESET_HOLD_PAD_PX
      || y < spot.top - RESET_HOLD_PAD_PX || y > spot.bottom + RESET_HOLD_PAD_PX) return;
    const distance = Math.hypot(x - (spot.left + spot.right) / 2, y - (spot.top + spot.bottom) / 2);
    if (distance < nearest) {
      found = index;
      nearest = distance;
    }
  });
  return found;
}

// Exactly two fingers on the screen, one on the title and one on the clock.
// A third touch anywhere, a palm or a belly included, does not count.
function resetHoldHeld(touches, spots) {
  if (touches.length !== 2) return false;
  const first = resetHoldSpotAt(touches[0], spots);
  const second = resetHoldSpotAt(touches[1], spots);
  return first !== -1 && second !== -1 && first !== second;
}

// The countdown goes in the gap between the two words. It is laid out in the
// page's own space, so a turned page's turn is undone for it.
function placeResetHoldNote([title, clock]) {
  const gap = {
    left: Math.min(title.right, clock.right),
    right: Math.max(title.left, clock.left),
    top: Math.min(title.bottom, clock.bottom),
    bottom: Math.max(title.top, clock.top),
  };
  const turn = new DOMMatrixReadOnly(getComputedStyle(document.body).transform);
  const middle = turn.inverse().transformPoint(new DOMPoint((gap.left + gap.right) / 2, (gap.top + gap.bottom) / 2));
  resetHoldNote.style.left = `${middle.x}px`;
  resetHoldNote.classList.remove("brief");
  resetHoldNote.hidden = false;
  // Only the number where the words would not fit, as on a phone.
  const room = Math.max(gap.right - gap.left, gap.bottom - gap.top);
  resetHoldNote.classList.toggle("brief", resetHoldNote.offsetWidth > room - 2 * RESET_HOLD_PAD_PX);
}

function cancelResetHold() {
  if (!resetHold) return;
  clearTimeout(resetHold.tick);
  resetHold = null;
  resetHoldNote.hidden = true;
}

// Counts down between the two fingers, so a parent can see it is working.
function tickResetHold() {
  const left = RESET_HOLD_MS - (performance.now() - resetHold.startedAt);
  if (left <= 0) {
    cancelResetHold();
    resetScreenTime();
    return;
  }
  const seconds = Math.ceil(left / 1000);
  resetHoldValue.textContent = String(seconds);
  resetHold.tick = setTimeout(tickResetHold, left - (seconds - 1) * 1000);
}

// Fingers arriving or leaving decide whether a hold is on. The spots are
// measured only then, so finger moves during play cost nothing here.
function watchResetHold(event) {
  const spots = event.touches.length === 2 ? [resetHoldSpot(appTitle), resetHoldSpot(dailyTime)] : null;
  if (!spots || !resetHoldHeld(event.touches, spots)) {
    cancelResetHold();
    return;
  }
  if (resetHold) return;
  resetHold = { startedAt: performance.now(), spots, fingers: fingerPlaces(event.touches), tick: null };
  placeResetHoldNote(spots);
  tickResetHold();
}

function fingerPlaces(touches) {
  return [...touches].map((touch) => ({ clientX: touch.clientX, clientY: touch.clientY }));
}

// A finger that slides off its spot ends the hold; both must be put down again.
function moveResetHold(event) {
  if (!resetHold) return;
  if (resetHoldHeld(event.touches, resetHold.spots)) resetHold.fingers = fingerPlaces(event.touches);
  else cancelResetHold();
}

// The screen changed size. A turned tablet moves the two spots out from under
// the fingers, which ends the hold; a kiosk that only re-fits its window
// leaves them where they were, and the hold goes on.
function remeasureResetHold() {
  if (!resetHold) return;
  const spots = [resetHoldSpot(appTitle), resetHoldSpot(dailyTime)];
  if (!resetHoldHeld(resetHold.fingers, spots)) {
    cancelResetHold();
    return;
  }
  resetHold.spots = spots;
  placeResetHoldNote(spots);
}

function startOfTomorrow() {
  const tomorrow = new Date();
  tomorrow.setHours(24, 0, 0, 0);
  return tomorrow.getTime();
}

function stopCounting(now = Date.now()) {
  if (countingSince === null) return;
  const elapsed = Math.max(0, now - countingSince);
  screenTime.dailyMs += elapsed;
  screenTime.sessionMs += elapsed;
  countingSince = null;
  saveScreenTime();
}

function startCounting(now = Date.now()) {
  if (!document.hidden && timeLimit.hidden && idleDim.hidden && countingSince === null) countingSince = now;
}

function showIdleDim(now = Date.now()) {
  stopCounting(now);
  // A finger still counted as down after the quiet minute is one whose
  // release was lost (even the browser can think it is still down), so the
  // waking tap starts afresh. A real resting finger then wakes the screen
  // only by a new touch.
  releaseWakeGesture();
  cancelTileTaps();
  cancelPuzzleDrag();
  stopLesson();
  releaseMedia();
  audioContext?.suspend();
  idleDim.hidden = false;
  syncLiveTabs();
  warmUpBoards();
}

function recordInteraction(now = Date.now()) {
  if (!timeLimit.hidden) return;
  lastInteractionAt = now;
  if (!idleDim.hidden) idleDim.hidden = true;
  startCounting(now);
  syncLiveTabs();
}

function wakeIdleScreen(now = Date.now()) {
  lastInteractionAt = now;
  idleDim.hidden = true;
  syncLiveTabs();
}

function consumeWakeEvent(event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

function safeEdge() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-edge")) || 0;
}

// Physical viewport coordinates. The grip band is equally wide on every side,
// so the counter-rotated puzzle surface shares the same band.
function inSafeArea(x, y) {
  const edge = safeEdge();
  return x < edge || y < edge || x >= window.innerWidth - edge || y >= window.innerHeight - edge;
}

function guardWakePointer(event) {
  const down = event.type === "pointerdown";
  // The band itself swallows touches on the pages. Above the dim layer it
  // must also keep a resting grip from waking the screen.
  if (down && inSafeArea(event.clientX, event.clientY)) return;
  const ended = event.type === "pointerup" || event.type === "pointercancel";
  if (down) {
    downPointers.set(event.pointerId, event.pointerType);
    if (!wakingGesture) {
      // A fresh gesture is immediately usable, including a reused mouse ID.
      wakePointers.delete(event.pointerId);
      suppressWakeClick = false;
    }
  }
  if (!idleDim.hidden && event.type !== "pointercancel" && downPointers.has(event.pointerId)) {
    wakingGesture = true;
    wakePointers.clear();
    downPointers.forEach((_, pointerId) => wakePointers.add(pointerId));
    wakeIdleScreen();
  }
  if (wakingGesture && down) wakePointers.add(event.pointerId);
  if (wakingGesture) {
    suppressWakeClick = true;
    consumeWakeEvent(event);
    if (down) {
      // Keep releases aimed at a stable element after the dim layer hides,
      // even if a mouse or finger moves outside its original target.
      try { document.documentElement.setPointerCapture(event.pointerId); } catch (_) {}
    }
  }
  if (ended) {
    downPointers.delete(event.pointerId);
    if (!downPointers.size) wakingGesture = false;
  }
}

function guardWakeClick(event) {
  // Keyboard and assistive clicks report detail 0 and no real position.
  if (event.detail !== 0 && inSafeArea(event.clientX, event.clientY)) {
    consumeWakeEvent(event);
    return;
  }
  const dimmed = !idleDim.hidden;
  if (dimmed) wakeIdleScreen();
  if (dimmed || wakingGesture || wakePointers.has(event.pointerId)
    || (suppressWakeClick && event.detail !== 0)) {
    // WebViews can retarget a delayed compatibility click to a button behind
    // the removed layer. Keep its pointer ID blocked after all fingers lift.
    // Clicks without a pointer (keyboard/assistive tech) can wake the screen
    // too, and their next activation remains available.
    consumeWakeEvent(event);
  }
}

function releaseWakeGesture() {
  downPointers.clear();
  wakingGesture = false;
}

// With no finger left on the screen, no touch pointer is still down, even
// one whose release never reached the page (a WebView can lose one). Left
// in, it kept the wake gesture going forever: the dim's waking tap then
// swallowed every later tap and press on the pages, while the tabs, which
// read touch events, still worked.
function releaseLostTouches(event) {
  if (event.touches.length) return;
  downPointers.forEach((type, pointerId) => {
    if (type === "touch") downPointers.delete(pointerId);
  });
  if (!downPointers.size) wakingGesture = false;
}

function stopPlaybackForLimit() {
  stopLesson();
  releaseMedia();
  audioContext?.suspend();
}

function formatRemaining(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

function renderDailyTime(now = Date.now()) {
  const activeMs = screenTime.dailyMs + (countingSince === null ? 0 : Math.max(0, now - countingSince));
  const totalSeconds = Math.floor(activeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const value = `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  if (dailyTimeValue.value !== value) dailyTimeValue.value = value;
}

function showLimit(now = Date.now()) {
  const dailyLock = screenTime.dailyMs >= DAILY_LIMIT_MS;
  timeLimitTitle.textContent = dailyLock ? "All done for today!" : "Time for a break!";
  timeLimitMessage.textContent = dailyLock
    ? "You have had a full hour of animal sounds. Come back tomorrow."
    : `Come back in ${formatRemaining(screenTime.lockedUntil - now)}.`;
  timeLimit.hidden = false;
  appTitle.classList.add("time-locked");
  cancelTileTaps();
  cancelPuzzleDrag();
  stopPlaybackForLimit();
  syncLiveTabs();
}

function lockForBreak(now = Date.now()) {
  stopCounting(now);
  if (screenTime.dailyMs >= DAILY_LIMIT_MS) {
    screenTime.dailyMs = DAILY_LIMIT_MS;
    screenTime.lockedUntil = startOfTomorrow();
  } else {
    screenTime.sessionMs = 0;
    screenTime.breakCount += 1;
    const duration = Math.min(FIRST_BREAK_MS * (2 ** (screenTime.breakCount - 1)), MAX_BREAK_MS);
    screenTime.lockedUntil = now + duration;
  }
  saveScreenTime();
  showLimit(now);
}

function updateScreenTime(now = Date.now()) {
  if (screenTime.day !== localDay()) {
    screenTime = freshScreenTime();
    countingSince = null;
    timeLimit.hidden = true;
    appTitle.classList.remove("time-locked");
    saveScreenTime();
  }

  if (screenTime.lockedUntil > now) {
    showLimit(now);
    return;
  }

  if (!timeLimit.hidden) {
    if (now >= screenTime.lockedUntil) {
      screenTime.lockedUntil = 0;
      timeLimit.hidden = true;
      appTitle.classList.remove("time-locked");
      saveScreenTime();
      showIdleDim(now);
    } else {
      showLimit(now);
    }
    return;
  }

  if (idleDim.hidden && now - lastInteractionAt >= IDLE_DIM_MS) {
    showIdleDim(now);
    return;
  }
  if (!idleDim.hidden) return;

  if (countingSince !== null) stopCounting(now);
  if (screenTime.dailyMs >= DAILY_LIMIT_MS || screenTime.sessionMs >= SESSION_LIMIT_MS) {
    lockForBreak(now);
  } else {
    startCounting(now);
  }
}

// The IFrame API script calls this global when ready.
const apiReady = new Promise((resolve) => {
  window.onYouTubeIframeAPIReady = resolve;
});

let youtubeApiLoaded = false;
function loadYouTubeApi() {
  if (youtubeApiLoaded) return;
  youtubeApiLoaded = true;
  const tag = document.createElement("script");
  tag.id = "youtube-api";
  tag.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(tag);
}

async function init() {
  closeBtn.style.transitionDuration = HOLD_MS + "ms";
  const [res, dinosaurResponse, foodResponse, robotResponse, alphabetResponse] = await Promise.all(
    ["animals.json", "dinosaurs.json", "foods.json", "robots.json", "alphabet.json"].map((path) => fetch(path)),
  );
  animals = await res.json();
  renderGrid();
  dinosaurs = await dinosaurResponse.json();
  renderGrid(dinosaurs, document.getElementById("dinosaur-grid"));
  foods = await foodResponse.json();
  renderGrid(foods, document.getElementById("food-grid"));
  robots = await robotResponse.json();
  renderAlphabet(await alphabetResponse.json());
  renderLessons();
  createFishTank();
  createWordBoard();
  createHouseBoard();
  createRpsBoard();
  createBoardGames();
  createPetBoards();
  // The header's height, which the puzzle layout uses, settles with the font.
  document.fonts?.ready.then(positionPages);
  // A piece's box is its cell plus room for knobs on every side.
  puzzleScreen.style.setProperty("--piece-span", String((Jigsaw.SIZE + 2 * Jigsaw.PAD) / Jigsaw.SIZE));
  // Some animals have two videos; each still makes one puzzle.
  const puzzleAnimals = animals.filter((animal, index) => animals.findIndex((other) => other.name === animal.name) === index);
  puzzleDeck = PuzzleDeck.create({ animal: puzzleAnimals, dinosaur: dinosaurs, food: foods, robot: robots });
  showPage(document.body.dataset.page);
  showIdleDim();
  updateScreenTime();
  renderDailyTime();
  setInterval(() => {
    updateScreenTime();
    renderDailyTime();
  }, 1000);
}

function hueFilter(animal) {
  return animal.hue ? `hue-rotate(${animal.hue}deg)` : "";
}

// The grids and the Words board show baked bitmaps of their pictures
// (scripts/build-tile-pictures.cjs): Chrome draws an SVG from scratch every
// time its tab is shown again, but only copies a bitmap it has decoded, so
// tabs switch at once. The small one suits the tablet (pixel ratio 1.33),
// the large one phones. (A srcset would give the tablet the large one: Chrome
// rounds 1.33 up to 2x.) A missing bitmap falls back to the picture itself.
function tilePicture(image) {
  const base = image.replace(/^images\//, "images/tiles/").replace(/\.[a-z0-9]+$/i, "");
  return `${base}${(window.devicePixelRatio || 1) > 1.5 ? "@2x" : ""}.webp`;
}

function showTilePicture(img, image) {
  img.onerror = () => {
    img.onerror = null;
    img.src = image;
  };
  img.src = tilePicture(image);
}

const touchLimits = {
  maxDuration: TAP_MAX_MS,
  maxDistance: TAP_SLOP_PX,
  maxMajor: BROAD_CONTACT_MAJOR_PX,
  maxArea: BROAD_CONTACT_AREA_PX2,
};

function pointIsInside(element, x, y) {
  const rect = element.getBoundingClientRect();
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function beginTileTap(event, tile, animal) {
  if (event.pointerType !== "touch") return;
  tileTapCandidates.set(event.pointerId, TouchIntent.beginCandidate(event, { tile, animal }));
}

function updateTileTap(event) {
  const candidate = tileTapCandidates.get(event.pointerId);
  if (candidate) TouchIntent.updateCandidate(candidate, event);
}

function cancelTileTaps() {
  clearTimeout(tileTapTimer);
  tileTapTimer = null;
  pendingTileTaps = [];
  tileTapCandidates.clear();
}

function commitBestTileTap() {
  tileTapTimer = null;
  const candidates = pendingTileTaps;
  pendingTileTaps = [];
  if (
    !candidates.length
    || !overlay.hidden
    || !timeLimit.hidden
    || !["animals", "dinosaurs", "foods", "alphabet", "lessons", "fish", "rps", "boards", "puppy", "turtle", "kittens", "horse", "barn"].includes(document.body.dataset.page)
  ) return;

  const winner = candidates.sort(TouchIntent.compareTapCandidates)[0];
  // A completed intentional tap owns this interaction. Contacts already down
  // (resting palm, belly, or extra fingers) are discarded and cannot trigger
  // later when they lift; a fresh pointerdown is required for the next tap.
  tileTapCandidates.clear();
  recordInteraction();
  play(winner.animal, { x: winner.lastX, y: winner.lastY });
}

function endTileTap(event) {
  const candidate = tileTapCandidates.get(event.pointerId);
  if (!candidate) return;
  tileTapCandidates.delete(event.pointerId);
  TouchIntent.updateCandidate(candidate, event);
  suppressTouchClicksUntil = Date.now() + 800;
  if (event.type !== "pointerup") return;
  if (!pointIsInside(candidate.tile, event.clientX, event.clientY)) return;
  if (!TouchIntent.isPlausibleTap(candidate, event.timeStamp, touchLimits)) return;

  // Keep native page scrolling intact by never canceling pointerdown/move.
  // This stationary pointerup is handled here, so its compatibility click is
  // suppressed by the click guard below.
  event.preventDefault();
  candidate.endedAt = event.timeStamp;
  pendingTileTaps.push(candidate);
  tileTapTimer ||= setTimeout(commitBestTileTap, TAP_ARBITRATION_MS);
}

function renderGrid(entries = animals, container = grid) {
  container.append(...entries.map((animal) => {
    const tile = document.createElement("button");
    tile.className = "tile";
    tile.type = "button";

    const img = document.createElement("img");
    img.loading = "lazy";
    img.decoding = "async";
    showTilePicture(img, animal.image);
    img.alt = "";
    img.style.filter = hueFilter(animal);

    const label = document.createElement("span");
    label.className = animal.name.length > 16 ? "tile-name long-name" : "tile-name";
    label.textContent = animal.name;

    tile.append(img, label);
    bindTileInput(tile, animal);
    return tile;
  }));
}

function bindTileInput(tile, animal) {
  tile.addEventListener("pointerdown", (event) => beginTileTap(event, tile, animal));
  tile.addEventListener("click", (event) => {
    // Touch is resolved from its own pointer ID because browsers may omit a
    // synthetic click while another contact remains down. Preserve mouse,
    // keyboard, and assistive-technology activation.
    if (event.pointerType === "touch") return;
    if (event.detail !== 0 && Date.now() < suppressTouchClicksUntil) return;
    recordInteraction();
    play(animal, { x: event.clientX, y: event.clientY });
  });
}

// A tab answers its own finger's tap: browsers make no click for a tap
// while another finger is down anywhere (a thumb on the grip band, a hand on
// a tile, a piece or a letter being carried), and while a finger scrolls the
// page they send a new finger no pointer events at all, only touch events.
// A child holding the tablet often has a finger down, so touches are read
// as touches. A palm, a slide or a long press opens nothing, as on the
// tiles. Mouse, keyboard and assistive clicks still come as clicks.
const tabTouches = new Map();
let suppressTabClicksUntil = 0;

// A touch as TouchIntent reads a pointer event.
function touchContact(event, touch) {
  return {
    pointerId: touch.identifier,
    clientX: touch.clientX,
    clientY: touch.clientY,
    timeStamp: event.timeStamp,
    width: 2 * (touch.radiusX || 0),
    height: 2 * (touch.radiusY || 0),
  };
}

function bindTabInput(tab, open) {
  tab.addEventListener("touchstart", (event) => {
    for (const touch of event.changedTouches) {
      tabTouches.set(touch.identifier, { tab, open, candidate: TouchIntent.beginCandidate(touchContact(event, touch)) });
    }
  }, { passive: true });
  tab.addEventListener("touchmove", (event) => {
    for (const touch of event.changedTouches) {
      const tap = tabTouches.get(touch.identifier);
      if (tap) TouchIntent.updateCandidate(tap.candidate, touchContact(event, touch));
    }
  }, { passive: true });
  tab.addEventListener("touchend", endTabTouches, { passive: true });
  tab.addEventListener("touchcancel", endTabTouches, { passive: true });
  tab.addEventListener("click", (event) => {
    if (event.pointerType === "touch") return;
    // A WebView that leaves out the click's pointer type still gets no
    // second switch from the click after a touch.
    if (!event.pointerType && event.detail !== 0 && Date.now() < suppressTabClicksUntil) return;
    open();
  });
}

function endTabTouches(event) {
  for (const touch of event.changedTouches) {
    const tap = tabTouches.get(touch.identifier);
    if (!tap) continue;
    tabTouches.delete(touch.identifier);
    suppressTabClicksUntil = Date.now() + 800;
    if (event.type !== "touchend") continue;
    const contact = touchContact(event, touch);
    TouchIntent.updateCandidate(tap.candidate, contact);
    // Nothing behind the dim, a break or a video changes.
    if (!idleDim.hidden || !timeLimit.hidden || !overlay.hidden) continue;
    if (!pointIsInside(tap.tab, contact.clientX, contact.clientY)) continue;
    if (!TouchIntent.isPlausibleTap(tap.candidate, contact.timeStamp, touchLimits)) continue;
    tap.open();
  }
}

function renderAlphabet(groups) {
  const container = document.getElementById("alphabet-grid");
  container.append(...groups.map((group) => {
    const card = AlphabetCards.create(group);
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile alphabet-tile";
    const image = document.createElement("img");
    image.loading = "lazy";
    image.decoding = "async";
    image.alt = "";
    const label = document.createElement("span");
    label.className = "tile-name";
    tile.append(image, label);
    const update = () => {
      const item = card.items[card.index];
      showTilePicture(image, item.image);
      label.textContent = `${card.letter}${card.letter.toLowerCase()} ${item.name}`;
      tile.setAttribute("aria-label", `${card.letter} is for ${item.name}`);
    };
    update();
    bindTileInput(tile, { kind: "alphabet", card, tile, update });
    return tile;
  }));
}

function playAlphabet(entry) {
  const { card, tile, update } = entry;
  const item = card.items[card.index];
  speak(`${card.spokenLetter} is for ${item.spokenName || item.name}`, {
    audioPath: item.audio,
    onEnd: () => {
      AlphabetCards.advance(card);
      update();
    },
    onStop: () => tile.classList.remove("speaking"),
  });
  tile.classList.add("speaking");
}

function shuffled(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapWith = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapWith]] = [result[swapWith], result[index]];
  }
  return result;
}

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

// The whole puzzle picture in jigsaw units: its kind's backdrop, then the
// square picture. Dinosaurs use cutouts made by
// scripts/build-puzzle-dinosaurs.py instead of their tile artwork.
function puzzlePicture(item) {
  const size = Jigsaw.SIZE * PUZZLE_GRID_SIZE;
  const image = svgElement("image", { href: item.puzzleImage || item.image, width: size, height: size });
  if (item.hue) image.setAttribute("filter", "url(#puzzle-hue)");
  const picture = svgElement("g");
  picture.append(svgElement("use", { href: `#puzzle-scene-${item.kind || "animal"}` }), image);
  return picture;
}

// "Build a Horse!", "Build an Owl!", "Build some Rice!"
function puzzleTitle(item) {
  const article = item.article || (/^[aeiou]/i.test(item.name) ? "an" : "a");
  return `Build ${article} ${item.name}!`;
}

// Each piece shows only its own cut of the picture, so placed neighbors
// continue the image across their shared knobs. The picture sits in a
// viewport the size of the piece's box. Without it, Chrome counts the whole
// masked picture as the piece's painted area: a carried piece became a layer
// wider than the screen that was redrawn as it moved, and every seated piece
// repainted most of the screen. The outline and the fingertip margin stay
// outside the viewport, so neither is clipped at a knob's tip.
function puzzlePieceArt(item, index, shape) {
  const { x, y, size } = Jigsaw.pieceBox(index % PUZZLE_GRID_SIZE, Math.floor(index / PUZZLE_GRID_SIZE));
  const viewBox = `${x} ${y} ${size} ${size}`;
  const art = svgElement("svg", { viewBox, "aria-hidden": "true" });
  const frame = svgElement("svg", { class: "piece-frame", x, y, width: size, height: size, viewBox });
  const picture = puzzlePicture(item);
  picture.setAttribute("mask", `url(#puzzle-cut-${index})`);
  frame.append(picture);
  art.append(
    svgElement("path", { class: "piece-hit", d: shape }),
    frame,
    svgElement("path", { class: "piece-edge", d: shape }),
  );
  return art;
}

// Prepare the carried artwork before it is needed. A moving bitmap does not
// ask the tablet to composite SVG masks, nested viewports, or blur filters.
// Keep the SVG on the board so seated neighbors still join without seams.
async function preparePuzzleDragArtwork(item, pieces, signal) {
  const size = seatedPieceSize() * PUZZLE_LIFT_SCALE;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const pictureSize = Jigsaw.SIZE * PUZZLE_GRID_SIZE;
  const svg = svgElement("svg", { viewBox: `0 0 ${pictureSize} ${pictureSize}`, width: pictureSize, height: pictureSize });
  svg.append(document.querySelector("#puzzle-defs > defs").cloneNode(true), puzzlePicture(item));
  // An SVG loaded as an image cannot fetch its own external picture.
  const response = await fetch(item.puzzleImage || item.image, { signal });
  if (!response.ok) throw new Error("Puzzle artwork unavailable");
  const blob = await response.blob();
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  if (signal.aborted) return;
  svg.querySelector("image").setAttribute("href", data);
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  await picture.decode();
  for (const piece of pieces) {
    if (signal.aborted) return;
    const { path, x, y, size: span } = puzzleHitAreas.get(piece);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.ceil(size * density);
    canvas.setAttribute("aria-hidden", "true");
    const context = canvas.getContext("2d");
    const scale = canvas.width / span;
    context.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
    // A small shadow is baked once, rather than blurred during compositing.
    context.fillStyle = "#FFF";
    context.shadowColor = "rgba(59, 53, 96, 0.25)";
    context.shadowOffsetY = 3 * density;
    context.fill(path);
    context.shadowColor = "transparent";
    context.save();
    context.clip(path);
    context.drawImage(picture, 0, 0, pictureSize, pictureSize);
    context.restore();
    context.strokeStyle = "rgba(255, 255, 255, 0.92)";
    context.lineWidth = 3 * span / size;
    context.lineJoin = "round";
    context.stroke(path);
    puzzleDragArtwork.set(piece, canvas);
    // A very early pickup uses the SVG immediately, then switches to the
    // prepared bitmap without delaying or restarting that finger's drag.
    puzzleDrags.forEach((drag) => {
      if (drag.piece !== piece) return;
      canvas.style.cssText = drag.ghost.firstElementChild.style.cssText;
      drag.ghost.replaceChildren(canvas);
    });
    // Spread preparation across tasks so the first round stays interactive.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

// The board shows a faint copy of the picture with every piece's outline.
function renderPuzzleBoard(item, shapes) {
  const size = Jigsaw.SIZE * PUZZLE_GRID_SIZE;
  const guide = svgElement("svg", { class: "puzzle-guide", viewBox: `0 0 ${size} ${size}`, "aria-hidden": "true" });
  const hint = puzzlePicture(item);
  hint.setAttribute("class", "puzzle-hint");
  guide.append(hint, ...shapes.map((shape, index) => svgElement("path", { class: "slot-edge", "data-index": index, d: shape })));
  const slots = shapes.map((_, index) => {
    const slot = document.createElement("div");
    slot.className = "puzzle-slot";
    slot.dataset.index = index;
    return slot;
  });
  puzzleBoard.replaceChildren(guide, ...slots);
}

function resetDraggedPiece(piece) {
  piece.classList.remove("drag-source");
  piece.removeAttribute("aria-grabbed");
}

function removeDragGhost(ghost) {
  ghost.remove();
}

function removeAllDragGhosts() {
  document.querySelectorAll(".puzzle-piece.dragging").forEach((ghost) => ghost.remove());
}

function cancelPuzzleDrag() {
  puzzleDragCandidates.clear();
  cancelAnimationFrame(puzzleDragFrame);
  puzzleDragFrame = null;
  const drags = [...puzzleDrags];
  puzzleDrags.clear();
  drags.forEach(([pointerId, drag]) => rollBackPuzzleDrag(drag, pointerId));
  removeAllDragGhosts();
  puzzleSlides.forEach((land) => land());
}

function rollBackPuzzleDrag({ piece, ghost }, pointerId) {
  if (piece.hasPointerCapture(pointerId)) piece.releasePointerCapture(pointerId);
  removeDragGhost(ghost);
  resetDraggedPiece(piece);
}

// A wrong slot leaves the piece where it was released, with a short shake
// and a red glow that fades. Restarting the class replays it on every miss.
function showPuzzleMismatch(piece) {
  piece.classList.remove("mismatch");
  void piece.offsetWidth;
  piece.classList.add("mismatch");
}

function completePuzzle() {
  if (puzzleCompleting) return;
  puzzleCompleting = true;
  cancelPuzzleDrag();
  playSuccessChime();
  speakAfter(PUZZLE_NAME_DELAY_MS, currentPuzzle.name);
  puzzleScreen.classList.add("puzzle-complete");
  puzzleSuccess.hidden = false;
  puzzleSuccess.classList.remove("playing");
  requestAnimationFrame(() => puzzleSuccess.classList.add("playing"));
  clearTimeout(puzzleSuccessTimer);
  puzzleSuccessTimer = setTimeout(() => {
    puzzleSuccess.classList.remove("playing");
    puzzleSuccess.hidden = true;
    newPuzzle();
  }, 4200);
}

// from is where the dragged piece's box was released, in play coordinates.
// The piece slides the rest of the way into its spot with a click: the copy
// that was carried slides on its own layer, and the seated piece appears
// under it as it lands. Sliding the seated piece itself lifted it onto a new
// layer and redrew the board around it once more when the slide ended.
function placePuzzlePiece(piece, slot, from, drag = null) {
  if (puzzleCompleting || piece.disabled || slot.classList.contains("filled")) {
    drag?.ghost.remove();
    return;
  }
  resetDraggedPiece(piece);
  piece.classList.remove("dropped", "mismatch");
  ["left", "top", "width", "height"].forEach((property) => piece.style.removeProperty(property));
  slot.append(piece);
  slot.classList.add("filled");
  puzzleBoard.querySelector(`.slot-edge[data-index="${piece.dataset.index}"]`)?.classList.add("filled");
  piece.disabled = true;
  piece.classList.add("placed");
  piece.setAttribute("aria-label", "Piece in the right place");
  const slides = Boolean(drag && from && !reducedMotion());
  if (slides) {
    // Not a .dragging ghost any more, so finishing the puzzle leaves it be.
    drag.ghost.className = "puzzle-piece placed sliding";
    piece.classList.add("arriving");
  } else drag?.ghost.remove();
  playSnapSound();
  puzzlePlaced = puzzleBoard.querySelectorAll(".puzzle-slot.filled").length;
  if (puzzlePlaced === PUZZLE_PIECE_COUNT) completePuzzle();
  if (slides) slidePuzzlePiece(piece, from, drag);
}

function slidePuzzlePiece(piece, from, { ghost, offsetX, offsetY }) {
  const to = puzzleRect(piece);
  const land = () => {
    if (!puzzleSlides.delete(land)) return;
    ghost.remove();
    piece.classList.remove("arriving");
  };
  puzzleSlides.add(land);
  const timing = { duration: PUZZLE_SNAP_MS, easing: "cubic-bezier(0.2, 0.9, 0.3, 1.15)" };
  // The resting style is the landing spot, so a late finish never shows the
  // copy anywhere else.
  ghost.style.transform = `translate3d(${to.left}px, ${to.top}px, 0)`;
  ghost.animate([{ transform: `translate3d(${from.left}px, ${from.top}px, 0)` }, { transform: ghost.style.transform }], timing)
    .finished.then(land, land);
  // The lift settles back to the seated size around the grip.
  const art = ghost.firstElementChild;
  ["position", "left", "top", "width", "height"].forEach((property) => art.style.removeProperty(property));
  art.style.transformOrigin = `${offsetX}px ${offsetY}px`;
  art.animate([{ transform: `scale(${PUZZLE_LIFT_SCALE})` }, { transform: "none" }], timing);
}

function reducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;
}

// A seated piece's box, which is also the size a piece is carried at.
function seatedPieceSize() {
  const cell = puzzleRect(puzzleBoard.querySelector(".puzzle-slot")).width;
  return cell * (Jigsaw.SIZE + 2 * Jigsaw.PAD) / Jigsaw.SIZE;
}

// A loose piece goes back to its resting size with the same point of it under
// the finger, and shrinks there unless it is about to shake on a wrong spot.
function leavePuzzlePiece(piece, event, drag, animate) {
  const { offsetX, offsetY, size, rest } = drag;
  const screenRect = puzzleRect(puzzleScreen);
  const point = puzzlePoint(event.clientX, event.clientY);
  const grabX = offsetX * rest / size;
  const grabY = offsetY * rest / size;
  // Keep loose pieces fully clear of the grip band so they stay grabbable.
  const edge = safeEdge();
  const minLeft = Math.max(0, edge - screenRect.left);
  const minTop = Math.max(0, edge - screenRect.top);
  const maxLeft = Math.min(screenRect.width, playViewport.width - edge - screenRect.left) - rest;
  const maxTop = Math.min(screenRect.height, playViewport.height - edge - screenRect.top) - rest;
  const left = Math.min(Math.max(minLeft, point.x - grabX - screenRect.left), maxLeft);
  const top = Math.min(Math.max(minTop, point.y - grabY - screenRect.top), maxTop);
  resetDraggedPiece(piece);
  piece.classList.add("dropped");
  piece.style.left = `${left}px`;
  piece.style.top = `${top}px`;
  piece.style.width = `${rest}px`;
  piece.style.height = `${rest}px`;
  puzzleScreen.append(piece);
  if (animate && rest !== size && !reducedMotion()) {
    const transformOrigin = `${grabX}px ${grabY}px`;
    piece.animate([
      { transformOrigin, transform: `scale(${size / rest})` },
      { transformOrigin, transform: "none" },
    ], { duration: PUZZLE_RESIZE_MS, easing: "ease-out" });
  }
}

function movePuzzlePiece(event) {
  const drag = puzzleDrags.get(event.pointerId);
  if (!drag) {
    const candidate = puzzleDragCandidates.get(event.pointerId);
    if (!candidate) return;
    TouchIntent.updateCandidate(candidate, event);
    if (candidate.maxDistance <= DRAG_SLOP_PX) return;
    if (TouchIntent.looksLikeBroadContact(candidate, touchLimits)) {
      puzzleDragCandidates.delete(event.pointerId);
      return;
    }
    claimPuzzleDrag(candidate, event);
    return;
  }
  const { offsetX, offsetY, startX, startY } = drag;
  if (!drag.moved && Math.hypot(event.clientX - startX, event.clientY - startY) > DRAG_SLOP_PX) {
    drag.moved = true;
    recordInteraction();
  }
  const point = puzzlePoint(event.clientX, event.clientY);
  drag.x = point.x - offsetX;
  drag.y = point.y - offsetY;
  if (puzzleDragFrame === null) puzzleDragFrame = requestAnimationFrame(paintPuzzleDrags);
}

// Only translated: Chrome redraws a moving layer with any scale in it every
// time it moves by a fraction of a pixel.
function positionDragGhost(drag) {
  drag.ghost.style.transform = `translate3d(${drag.x}px, ${drag.y}px, 0)`;
}

// All fingers share one frame callback and use their newest coordinates.
function paintPuzzleDrags() {
  puzzleDragFrame = null;
  puzzleDrags.forEach(positionDragGhost);
}

// A piece lands where its own center is (in play coordinates), not where the
// finger is, so a piece carried by a knob still fits the spot it is shown over.
function puzzleSlotAt(x, y) {
  return [...puzzleBoard.querySelectorAll(".puzzle-slot")].find((slot) => {
    const rect = puzzleRect(slot);
    return x >= rect.left && x < rect.left + rect.width && y >= rect.top && y < rect.top + rect.height;
  }) || null;
}

// Do not depend on native hit-testing of an unpainted SVG path.
// Resolve pickup from the touch coordinates instead, preserving the shape
// and its 8px fingertip margin even when the event targets the tray behind it.
function puzzlePieceAt(clientX, clientY) {
  const point = puzzlePoint(clientX, clientY);
  puzzleHitContext ||= document.createElement("canvas").getContext("2d");
  // Loose pieces are appended after the tray, in their stacking order.
  const pieces = [...puzzleScreen.querySelectorAll(".puzzle-piece:not(:disabled)")].reverse();
  return pieces.find((piece) => {
    const rect = puzzleRect(piece);
    const margin = 8;
    if (!rect.width || !rect.height || point.x < rect.left - margin || point.x > rect.left + rect.width + margin
      || point.y < rect.top - margin || point.y > rect.top + rect.height + margin) return false;
    const { path, x, y, size } = puzzleHitAreas.get(piece);
    const localX = x + (point.x - rect.left) * size / rect.width;
    const localY = y + (point.y - rect.top) * size / rect.height;
    puzzleHitContext.lineWidth = 2 * margin * size / rect.width;
    puzzleHitContext.lineJoin = "round";
    return puzzleHitContext.isPointInPath(path, localX, localY)
      || puzzleHitContext.isPointInStroke(path, localX, localY);
  }) || null;
}

function endPuzzleDrag(event) {
  puzzleDragCandidates.delete(event.pointerId);
  const drag = puzzleDrags.get(event.pointerId);
  if (!drag) return;
  puzzleDrags.delete(event.pointerId);
  if (!puzzleDrags.size) {
    cancelAnimationFrame(puzzleDragFrame);
    puzzleDragFrame = null;
  }
  const { piece, ghost, offsetX, offsetY, size } = drag;
  if (piece.hasPointerCapture(event.pointerId)) piece.releasePointerCapture(event.pointerId);
  const point = puzzlePoint(event.clientX, event.clientY);
  const released = { left: point.x - offsetX, top: point.y - offsetY };
  const slot = puzzleSlotAt(released.left + size / 2, released.top + size / 2);
  if (event.type === "pointerup" && slot && Number(slot.dataset.index) === Number(piece.dataset.index)) {
    placePuzzlePiece(piece, slot, released, drag);
    return;
  }
  removeDragGhost(ghost);
  if (event.type === "pointerup") {
    leavePuzzlePiece(piece, event, drag, !slot);
    if (slot) showPuzzleMismatch(piece);
  } else {
    resetDraggedPiece(piece);
  }
}

function claimPuzzleDrag(candidate, event) {
  const { piece } = candidate;
  puzzleDragCandidates.delete(event.pointerId);
  if (puzzleDrags.has(event.pointerId) || piece.classList.contains("drag-source")
    || piece.disabled || puzzleCompleting) return;
  // Other contacts resting on this piece give it up; contacts on other
  // pieces stay free to start their own drags.
  puzzleDragCandidates.forEach((other, pointerId) => {
    if (other.piece === piece) puzzleDragCandidates.delete(pointerId);
  });
  // The piece is carried at its real size, growing around the finger so the
  // same point of it stays under the fingertip.
  const rect = candidate.rect;
  const size = seatedPieceSize();
  const grow = size / rect.width;
  const start = puzzlePoint(candidate.startX, candidate.startY);
  const offsetX = (start.x - rect.left) * grow;
  const offsetY = (start.y - rect.top) * grow;
  const bitmap = puzzleDragArtwork.get(piece);
  const ghost = piece.cloneNode(!bitmap);
  ghost.className = "puzzle-piece dragging";
  ghost.setAttribute("aria-hidden", "true");
  ghost.style.cssText = piece.style.cssText;
  ghost.style.removeProperty("left");
  ghost.style.removeProperty("top");
  ghost.style.width = `${size}px`;
  ghost.style.height = `${size}px`;
  if (bitmap) {
    bitmap.getAnimations().forEach((animation) => animation.cancel());
    bitmap.style.cssText = "";
    ghost.replaceChildren(bitmap);
  }
  // The lift enlarges the art's layout around the grip rather than scaling
  // it, so the carried layer is drawn once and then only moved.
  const art = ghost.firstElementChild;
  const lift = PUZZLE_LIFT_SCALE - 1;
  Object.assign(art.style, {
    position: "absolute",
    left: `${-lift * offsetX}px`,
    top: `${-lift * offsetY}px`,
    width: `${size * PUZZLE_LIFT_SCALE}px`,
    height: `${size * PUZZLE_LIFT_SCALE}px`,
    transformOrigin: `${offsetX * PUZZLE_LIFT_SCALE}px ${offsetY * PUZZLE_LIFT_SCALE}px`,
  });
  const point = puzzlePoint(event.clientX, event.clientY);
  const drag = {
    piece,
    ghost,
    startX: candidate.startX,
    startY: candidate.startY,
    offsetX,
    offsetY,
    size,
    rest: rect.width,
    moved: event.pointerType === "touch",
    x: point.x - offsetX,
    y: point.y - offsetY,
  };
  puzzleDrags.set(event.pointerId, drag);
  positionDragGhost(drag);
  document.body.append(ghost);
  // Animate the art's growth so it never overrides the ghost's translation.
  if (grow !== 1 && !reducedMotion()) {
    art.animate([{ transform: `scale(${1 / (grow * PUZZLE_LIFT_SCALE)})` }, { transform: "none" }],
      { duration: PUZZLE_RESIZE_MS, easing: "ease-out" });
  }
  piece.setPointerCapture(event.pointerId);
  piece.classList.remove("mismatch");
  piece.classList.add("drag-source");
  piece.setAttribute("aria-grabbed", "true");
  if (event.pointerType === "touch") recordInteraction();
  movePuzzlePiece(event);
}

function beginPuzzleDrag(event) {
  if (event.pointerType !== "touch" && event.pointerType !== "mouse") return;
  if (event.button !== 0 || document.body.dataset.page !== "puzzle" || !idleDim.hidden || !timeLimit.hidden) return;
  if (inSafeArea(event.clientX, event.clientY) || puzzleCompleting) return;
  const piece = puzzlePieceAt(event.clientX, event.clientY);
  if (!piece) return;
  event.preventDefault();
  // Another finger already carries this piece and keeps it.
  if (piece.classList.contains("drag-source")) return;

  const candidate = TouchIntent.beginCandidate(event, {
    piece,
    rect: puzzleRect(piece),
  });
  // Capture on the stable button before movement, rather than relying on
  // implicit capture by an SVG child while waiting for drag intent.
  piece.setPointerCapture(event.pointerId);
  if (event.pointerType === "mouse") claimPuzzleDrag(candidate, event);
  else puzzleDragCandidates.set(event.pointerId, candidate);
}

function createPuzzlePiece(item, index, shape) {
  const piece = document.createElement("button");
  piece.type = "button";
  piece.className = "puzzle-piece";
  piece.dataset.index = index;
  piece.setAttribute("aria-label", "Puzzle piece");
  piece.append(puzzlePieceArt(item, index, shape));
  puzzleHitAreas.set(piece, {
    path: new Path2D(shape),
    ...Jigsaw.pieceBox(index % PUZZLE_GRID_SIZE, Math.floor(index / PUZZLE_GRID_SIZE)),
  });
  piece.addEventListener("animationend", (event) => {
    if (event.animationName === "puzzle-mismatch-glow") piece.classList.remove("mismatch");
  });
  return piece;
}

// picture is for tests; rounds normally deal from the deck.
function newPuzzle(picture = upcomingPuzzle || PuzzleDeck.next(puzzleDeck)) {
  cancelPuzzleDrag();
  puzzleArtLoad?.abort();
  clearTimeout(puzzleSuccessTimer);
  puzzleCompleting = false;
  puzzleScreen.classList.remove("puzzle-complete");
  puzzleSuccess.classList.remove("playing");
  puzzleSuccess.hidden = true;
  currentPuzzle = picture;
  // Load the next picture and this one's name while the child plays.
  upcomingPuzzle = PuzzleDeck.next(puzzleDeck);
  new Image().src = upcomingPuzzle.puzzleImage || upcomingPuzzle.image;
  voiceClip(voicePath(currentPuzzle.name)).preload = "auto";
  puzzlePlaced = 0;
  puzzleScreen.querySelectorAll(".puzzle-piece.dropped").forEach((piece) => piece.remove());
  puzzleName.textContent = puzzleTitle(currentPuzzle);
  // Fresh cuts every round, so the same picture comes apart differently.
  const cuts = Jigsaw.createCuts(PUZZLE_GRID_SIZE, PUZZLE_GRID_SIZE);
  const shapes = [...Array(PUZZLE_PIECE_COUNT).keys()].map((index) =>
    Jigsaw.piecePath(cuts, index % PUZZLE_GRID_SIZE, Math.floor(index / PUZZLE_GRID_SIZE)));
  // Masks rather than clip paths: the stroke lets each piece reach just past
  // its cut, under its neighbor, so pixel snapping can never open a gap.
  puzzleCuts.replaceChildren(...shapes.map((shape, index) => {
    const { x, y, size } = Jigsaw.pieceBox(index % PUZZLE_GRID_SIZE, Math.floor(index / PUZZLE_GRID_SIZE));
    const mask = svgElement("mask", { id: `puzzle-cut-${index}`, maskUnits: "userSpaceOnUse", x, y, width: size, height: size });
    mask.append(svgElement("path", { class: "cut-mask", d: shape }));
    return mask;
  }));
  puzzleHueRotate.setAttribute("values", String(currentPuzzle.hue || 0));
  renderPuzzleBoard(currentPuzzle, shapes);
  puzzleTray.replaceChildren(...shuffled([...shapes.keys()])
    .map((index) => createPuzzlePiece(currentPuzzle, index, shapes[index])));
  if (document.body.dataset.page === "puzzle") positionPages();
  puzzleArtLoad = new AbortController();
  // If an image cannot be prepared, the existing SVG remains playable.
  puzzleArtReady = preparePuzzleDragArtwork(currentPuzzle, [...puzzleTray.children], puzzleArtLoad.signal).catch(() => {});
}

function puzzleAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  audioContext ||= new AudioContext();
  audioContext.resume?.();
  return audioContext;
}

// A short, quiet wooden click as a piece seats itself.
function playSnapSound() {
  if (!puzzleAudio()) return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(900, now);
  oscillator.frequency.exponentialRampToValueAtTime(420, now + 0.06);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.1);
}

function playSuccessChime() {
  if (!puzzleAudio()) return;
  const now = audioContext.currentTime;
  [523.25, 659.25, 783.99].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = now + index * 0.13;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.16, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.58);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.6);
  });
}

function showPage(page) {
  if (!PAGE_SCREENS[page]) return;
  const changed = document.body.dataset.page !== page;
  cancelTileTaps();
  if (page !== "puzzle") cancelPuzzleDrag();
  document.body.dataset.page = page;
  // The tabs first, so the header is final before a new puzzle measures it.
  const group = PAGE_GROUPS[page];
  groupPages[group] = page;
  document.body.dataset.group = group;
  groupTabs.forEach((tab) => {
    tab.setAttribute("aria-pressed", String(tab.dataset.groupTarget === group));
  });
  pageTabRows.forEach((row) => {
    row.hidden = row.dataset.group !== group;
  });
  pageTabs.forEach((tab) => {
    tab.setAttribute("aria-pressed", String(tab.dataset.pageTarget === page));
  });
  document.querySelectorAll(".app-screen").forEach((screen) => {
    screen.hidden = screen.id !== PAGE_SCREENS[page];
    // The attribute, not the property: browsers from before inert keep the
    // attribute otherwise, and the stylesheet hides inert screens.
    screen.toggleAttribute("inert", screen.hidden);
  });
  if (changed) {
    stopLesson();
    releaseMedia();
    window.scrollTo(0, 0);
    // Installed browsers may support a native lock. FreeKiosk's WebView does
    // not, so the portrait play surface below also works without this API.
    try {
      if (page === "puzzle") window.screen?.orientation?.lock?.("portrait")?.catch(() => {});
      else window.screen?.orientation?.unlock?.();
    } catch (_) { /* The portrait surface remains available. */ }
  }
  // Back from another page after a finished puzzle, a new one. Tapping
  // Games or Puzzle on the puzzle itself leaves its celebration and name be.
  if (page === "puzzle" && puzzleDeck && (!currentPuzzle || (changed && puzzleCompleting))) newPuzzle();
  if (page !== "puzzle") {
    clearTimeout(puzzleSuccessTimer);
    puzzleScreen.classList.remove("puzzle-complete");
    puzzleSuccess.classList.remove("playing");
    puzzleSuccess.hidden = true;
    if (!LIVE_SOUND_PAGES.includes(page)) audioContext?.suspend();
  }
  positionPages();
  syncLiveTabs();
}

function positionPages() {
  const puzzle = document.body.dataset.page === "puzzle";
  const landscape = window.innerWidth > window.innerHeight;
  const orientation = window.screen?.orientation;
  const reverse = orientation?.type === "landscape-secondary"
    || (!orientation?.type && window.orientation === -90);
  const rotation = puzzle && landscape ? (reverse ? -90 : 90) : 0;
  const width = rotation ? window.innerHeight : window.innerWidth;
  const height = rotation ? window.innerWidth : window.innerHeight;
  if (rotation !== playViewport.rotation || width !== playViewport.width || height !== playViewport.height) {
    cancelPuzzleDrag();
  }
  playViewport = { width, height, rotation };
  document.body.dataset.portraitRotation = String(rotation);
  // A short, wide screen (a phone turned sideways) keeps the groups and
  // the pages in one row, leaving the height to the page.
  document.body.dataset.tabRows = width > height && height < 600 ? "one" : "two";
  document.body.style.setProperty("--play-width", `${width}px`);
  document.body.style.setProperty("--play-height", `${height}px`);
  if (puzzle && currentPuzzle) layoutPuzzle(document.querySelector(".topbar").offsetHeight);
  if (document.body.dataset.page === "words") wordBoard?.resize();
  if (document.body.dataset.page === "house") houseBoard?.resize();
  if (document.body.dataset.page === "rps") rpsBoard?.resize();
  if (document.body.dataset.page === "boards") boardGames?.resize();
  petBoards[document.body.dataset.page]?.resize();
}

// The board spans the portrait play surface less a small margin, and the tray
// of loose pieces takes the height that is left above the bottom grip band.
// Spacing comes from the stylesheet, so this follows any change there.
function layoutPuzzle(headerHeight) {
  const frame = parseFloat(getComputedStyle(puzzleBoard).borderLeftWidth) || 0;
  const tray = getComputedStyle(puzzleTray);
  const boardTop = headerHeight + puzzleBoard.offsetTop;
  const between = puzzleTray.offsetTop - puzzleBoard.offsetTop - puzzleBoard.offsetHeight;
  const fit = Jigsaw.fitLayout({
    width: playViewport.width,
    height: playViewport.height - safeEdge() - boardTop - between,
    grid: PUZZLE_GRID_SIZE,
    margin: PUZZLE_MARGIN,
    band: safeEdge(),
    frame,
    gap: parseFloat(tray.columnGap) || 0,
    padding: parseFloat(tray.paddingLeft) || 0,
    minPiece: PUZZLE_MIN_TRAY_PIECE,
  });
  // Seated pieces reach about 1.5 px past their cuts, under their neighbors.
  const cell = (fit.board - 2 * frame) / PUZZLE_GRID_SIZE;
  puzzleScreen.style.setProperty("--cut-bleed", String(3 * Jigsaw.SIZE / cell));
  puzzleScreen.style.setProperty("--board-size", `${fit.board}px`);
  puzzleScreen.style.setProperty("--tray-piece", `${fit.piece}px`);
  puzzleScreen.style.setProperty("--tray-columns", String(fit.columns));
}

// Pointer events and hit testing use the physical viewport. Drag ghosts and
// loose pieces use the portrait body's coordinates, including in WebViews
// that cannot prevent Android from rotating the window itself.
function puzzlePoint(x, y) {
  if (playViewport.rotation === 90) return { x: y, y: window.innerWidth - x };
  if (playViewport.rotation === -90) return { x: window.innerHeight - y, y: x };
  return { x, y };
}

function puzzleRect(element) {
  const rect = element.getBoundingClientRect();
  const start = puzzlePoint(rect.left, rect.top);
  const end = puzzlePoint(rect.right, rect.bottom);
  return {
    left: Math.min(start.x, end.x),
    top: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  };
}

// Recordings of Randy saying each animal's name, e.g. audio/guinea-pig.mp3,
// cached in a small LRU so long kiosk sessions cannot retain every recording.
const VOICE_CACHE_LIMIT = 4;
const voiceClips = new Map();
let currentClip = null;
let speechRequest = 0;
let speechCleanup = null;
let speechTimer = null;
let currentUtterance = null;

function stopFallbackSpeech() {
  // Avoid starting Android's speech service when recordings suffice.
  if (!currentUtterance) return;
  currentUtterance = null;
  try { speechSynthesis.cancel(); } catch (_) {}
}

function releaseClip(clip) {
  clip.pause();
  clip.onended = null;
  clip.removeAttribute("src");
  clip.load();
}

function releaseMedia() {
  stopSpeech();
  stopLetter();
  closePlayer();
  const oldPlayer = player;
  player = null;
  playerReady = false;
  try { oldPlayer?.destroy(); } catch (_) {}
  if (document.getElementById("yt-slot")?.tagName !== "DIV") {
    const slot = document.createElement("div");
    slot.id = "yt-slot";
    document.querySelector(".player-frame").replaceChildren(slot);
  }
  currentClip = null;
  voiceClips.forEach(releaseClip);
  voiceClips.clear();
}

function stopSpeech() {
  clearTimeout(speechTimer);
  speechRequest += 1;
  if (currentClip) {
    currentClip.pause();
    currentClip.onended = null;
  }
  speechCleanup?.();
  speechCleanup = null;
  stopFallbackSpeech();
}

function voicePath(name) {
  return `audio/${name.toLowerCase().replace(/\s+/g, "-")}.mp3`;
}

function voiceClip(source) {
  let clip = voiceClips.get(source);
  if (!clip) {
    clip = new Audio(source);
  }
  voiceClips.delete(source);
  voiceClips.set(source, clip);
  if (voiceClips.size > VOICE_CACHE_LIMIT) {
    const [oldestSource, oldestClip] = voiceClips.entries().next().value;
    voiceClips.delete(oldestSource);
    releaseClip(oldestClip);
  }
  return clip;
}

function speak(name, { audioPath, onEnd, onStop } = {}) {
  stopSpeech();
  const request = speechRequest;
  speechCleanup = onStop || null;
  let finished = false;
  const finish = () => {
    if (request !== speechRequest || finished) return;
    finished = true;
    speechCleanup?.();
    speechCleanup = null;
    onEnd?.();
  };
  const fail = () => {
    if (request !== speechRequest || finished) return;
    finished = true;
    speechCleanup?.();
    speechCleanup = null;
  };
  const clip = voiceClip(audioPath || voicePath(name));
  currentClip = clip;
  clip.currentTime = 0;
  clip.onended = finish;
  clip.play()?.catch(() => {
    if (request === speechRequest) speakFallback(name, finish, fail);
  });
}

// Waits for a celebration sound first. Anything that stops speech before then,
// such as leaving the page or a screen-time lock, cancels the name too.
function speakAfter(delay, name) {
  stopSpeech();
  speechTimer = setTimeout(() => speak(name), delay);
}

function speakFallback(name, onEnd, onError) {
  try {
    stopFallbackSpeech();
    const utterance = new SpeechSynthesisUtterance(name);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    currentUtterance = utterance;
    const finish = (callback) => {
      if (currentUtterance !== utterance) return;
      currentUtterance = null;
      callback?.();
    };
    utterance.onend = () => finish(onEnd);
    utterance.onerror = () => finish(onError);
    speechSynthesis.speak(utterance);
  } catch (_) {
    currentUtterance = null;
    onError?.();
    // Keep the current card when neither recording nor speech is available.
  }
}

let activeLesson = null;
let lessonAnimation = null;

function renderLessons() {
  const container = document.getElementById("lesson-grid");
  container.append(...LessonScenes.lessons.map(lesson => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    const scene = document.createElement("span");
    scene.className = "lesson-art";
    scene.setAttribute("aria-hidden", "true");
    scene.innerHTML = LessonScenes.markup(lesson.id);
    const label = document.createElement("span");
    label.className = "tile-name";
    label.textContent = lesson.name;
    tile.append(scene, label);
    bindTileInput(tile, { ...lesson, scene });
    return tile;
  }));
}

function stopLesson() {
  if (lessonAnimation !== null) cancelAnimationFrame(lessonAnimation);
  lessonAnimation = null;
  if (activeLesson) {
    stopSpeech();
    activeLesson.scene.innerHTML = LessonScenes.markup(activeLesson.id);
  }
  activeLesson = null;
}

function playLesson(lesson) {
  stopLesson();
  activeLesson = lesson;
  speak(lesson.name, { audioPath: lesson.audio });
  const lessonClip = currentClip;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;
  const started = performance.now();
  const update = (now) => {
    if (activeLesson !== lesson) return;
    const elapsed = lessonClip === currentClip && lessonClip.readyState >= 2 && !lessonClip.error && (!lessonClip.paused || lessonClip.ended)
      ? (lessonClip.ended ? lesson.duration : lessonClip.currentTime) : (now - started) / 1000;
    const state = LessonScenes.frame(lesson.id, Math.min(lesson.duration, elapsed), reduced);
    LessonScenes.paint(lesson.scene, lesson.id, state);
    lessonAnimation = state.done ? null : requestAnimationFrame(update);
  };
  update(started);
}

async function play(animal, point = null) {
  if (!overlay.hidden || !timeLimit.hidden) return;
  if (animal.kind === "fish") {
    playFish(animal.action, point);
    return;
  }
  if (animal.kind === "pet") {
    petBoards[animal.page]?.action(animal.action);
    return;
  }
  if (animal.kind === "rps") {
    rpsBoard?.choose(animal.shape);
    return;
  }
  if (animal.kind === "boards") {
    boardGames?.tap(animal.game, animal.target);
    return;
  }
  if (animal.kind === "lesson") {
    playLesson(animal);
    return;
  }
  if (animal.kind === "alphabet") {
    playAlphabet(animal);
    return;
  }
  if (animal.kind === "dinosaur" || animal.kind === "food") {
    speak(animal.name);
    return;
  }

  const playback = { videoId: animal.videoId, started: false, lastTime: 0, duration: 0 };
  activePlayback = playback;
  loadingImg.src = animal.image;
  loadingImg.style.filter = hueFilter(animal);
  loadingName.textContent = animal.name;
  loading.hidden = false;
  overlay.hidden = false;

  speak(animal.name);

  // If the video never reaches PLAYING (embed blocked, network down,
  // endless ad weirdness), bail back to the grid.
  armWatchdog(20000);
  // These guards survive repeated PLAYING/BUFFERING events. Shorts must
  // return to the grid even when YouTube loops without sending ENDED.
  playback.limit = setTimeout(closePlayer, MAX_PLAYBACK_MS);
  playback.check = setInterval(checkPlayback, PLAYBACK_CHECK_MS);

  loadYouTubeApi();
  await apiReady;
  if (activePlayback !== playback) return; // closed or replaced while loading

  if (player) {
    if (playerReady) {
      player.setLoop(false);
      player.loadVideoById(animal.videoId);
    }
    return;
  }

  player = new YT.Player("yt-slot", {
    videoId: animal.videoId,
    playerVars: {
      autoplay: 1,
      loop: 0,
      playsinline: 1,
      controls: 0,
      disablekb: 1,
      fs: 0,
      rel: 0,
      iv_load_policy: 3,
    },
    events: {
      onReady: (e) => {
        if (player !== e.target) {
          try { e.target.stopVideo(); } catch (_) {}
          return;
        }
        playerReady = true;
        e.target.setLoop(false);
        if (!activePlayback) {
          e.target.stopVideo();
        } else if (activePlayback === playback) {
          e.target.playVideo();
        } else {
          e.target.loadVideoById(activePlayback.videoId);
        }
      },
      onStateChange: (e) => {
        if (player !== e.target) return;
        if (!activePlayback) {
          if (e.data === YT.PlayerState.PLAYING) {
            try { e.target.stopVideo(); } catch (_) {}
          }
          return;
        }
        if (e.data === YT.PlayerState.PLAYING) {
          activePlayback.started = true;
          clearTimeout(watchdog);
          loading.hidden = true;
          checkPlayback();
        } else if (e.data === YT.PlayerState.BUFFERING) {
          armWatchdog(PLAYBACK_BUFFER_MS);
        } else if (e.data === YT.PlayerState.ENDED) {
          if (activePlayback.started) closePlayer();
        }
      },
      onError: (e) => { if (player === e.target) closePlayer(); },
    },
  });
}

function checkPlayback() {
  const playback = activePlayback;
  if (!playback?.started || !playerReady) return;

  let state, currentTime, duration;
  try {
    state = player.getPlayerState();
    currentTime = player.getCurrentTime();
    duration = player.getDuration();
  } catch (_) {
    // The fixed maximum still closes playback if the iframe stops responding.
    return;
  }

  if (state === YT.PlayerState.ENDED) {
    closePlayer();
    return;
  }
  if (state !== YT.PlayerState.PLAYING) return;

  // Metadata can arrive after PLAYING. Set this deadline once per selection;
  // restarting the short must never grant it another full playback window.
  if (!playback.duration && Number.isFinite(duration) && duration > 0) {
    playback.duration = duration;
    playback.deadline = setTimeout(closePlayer, duration * 1000 + PLAYBACK_BUFFER_MS);
  }
  if (!Number.isFinite(currentTime) || currentTime < 0) return;
  if (
    (playback.duration > 0 && currentTime >= playback.duration)
    // The shield prevents seeking. A substantial backwards jump is a replay,
    // while small timestamp corrections during buffering are harmless.
    || currentTime + 1 < playback.lastTime
  ) {
    closePlayer();
    return;
  }
  playback.lastTime = currentTime;
}

function armWatchdog(ms) {
  clearTimeout(watchdog);
  watchdog = setTimeout(closePlayer, ms);
}

function closePlayer() {
  // Stop events can arrive synchronously. Invalidate this selection first so
  // they cannot re-enter closePlayer or revive a canceled API request.
  overlay.hidden = true;
  const playback = activePlayback;
  activePlayback = null;
  loading.hidden = true;
  clearTimeout(watchdog);
  clearTimeout(playback?.limit);
  clearTimeout(playback?.deadline);
  clearInterval(playback?.check);
  if (player) {
    try { player.stopVideo(); } catch (_) { /* not ready yet */ }
  }
  stopSpeech();
}

// Parent escape hatch: the ✕ only works when held for HOLD_MS,
// so stray toddler taps do nothing.
let holdTimer = null;

function startHold(e) {
  e.preventDefault();
  closeBtn.classList.add("holding");
  holdTimer = setTimeout(() => {
    closeBtn.classList.remove("holding");
    closePlayer();
  }, HOLD_MS);
}

function cancelHold() {
  closeBtn.classList.remove("holding");
  clearTimeout(holdTimer);
}

closeBtn.addEventListener("pointerdown", startHold);
closeBtn.addEventListener("pointerup", cancelHold);
closeBtn.addEventListener("pointerleave", cancelHold);
closeBtn.addEventListener("pointercancel", cancelHold);

// Swallow taps on the video and any long-press context menus.
shield.addEventListener("pointerdown", (e) => e.preventDefault());
// The reset hold is watched from every touch on the screen, so it works in the
// grip band and over the idle and time-limit layers.
["touchstart", "touchend", "touchcancel"].forEach((type) => {
  document.addEventListener(type, watchResetHold, { capture: true, passive: true });
});
document.addEventListener("touchmove", moveResetHold, { capture: true, passive: true });
window.addEventListener("resize", remeasureResetHold);
// On the break and dimmed screens the fingers rest on those layers, not on the
// grip band. Like the band, the layers let no resting or drifting finger turn
// into a browser pan or pinch, which would take the touches away from the page.
[timeLimit, idleDim].forEach((layer) => {
  layer.addEventListener("touchmove", (event) => {
    if (event.cancelable) event.preventDefault();
  }, { passive: false });
});
// This capture guard must run before the normal tile and puzzle handlers.
// Waking removes the visual dim immediately, but consumes the entire gesture.
["pointerdown", "pointermove", "pointerup", "pointercancel"].forEach((type) => {
  document.addEventListener(type, guardWakePointer, { capture: true, passive: false });
});
document.addEventListener("click", guardWakeClick, { capture: true });
["touchend", "touchcancel"].forEach((type) => {
  document.addEventListener(type, releaseLostTouches, { capture: true, passive: true });
});
window.addEventListener("blur", releaseWakeGesture);
document.addEventListener("contextmenu", (e) => e.preventDefault());
// Fingers sliding along the grip band alone must not scroll the page. The
// band keeps the page's touch-action, because touch-action: none there would
// also stop another finger from scrolling while a hand holds the tablet.
const safeBands = [...document.querySelectorAll("#safe-area > div")];
safeBands.forEach((band) => {
  band.addEventListener("touchmove", (event) => {
    if ([...event.touches].every((touch) => safeBands.includes(touch.target))) event.preventDefault();
  }, { passive: false });
});
// Observe contacts at document level so native scrolling can cancel tile
// candidates, and so each puzzle finger that demonstrates drag intent keeps
// its own piece while resting contacts are ignored.
puzzleScreen.addEventListener("pointerdown", beginPuzzleDrag);
document.addEventListener("pointermove", (event) => {
  updateTileTap(event);
  movePuzzlePiece(event);
  moveFishFollower(event);
  wordBoard?.pointerMove(event);
  houseBoard?.pointerMove(event);
  Object.values(petBoards).forEach((board) => board.pointerMove(event));
}, { capture: true });
document.addEventListener("pointerup", (event) => {
  endTileTap(event);
  endPuzzleDrag(event);
  endFishFollower(event);
  wordBoard?.pointerEnd(event);
  houseBoard?.pointerEnd(event);
  Object.values(petBoards).forEach((board) => board.pointerEnd(event));
}, { capture: true });
document.addEventListener("pointercancel", (event) => {
  endTileTap(event);
  endPuzzleDrag(event);
  endFishFollower(event);
  wordBoard?.pointerEnd(event);
  houseBoard?.pointerEnd(event);
  Object.values(petBoards).forEach((board) => board.pointerEnd(event));
}, { capture: true });
fishTankElement.addEventListener("pointerdown", beginFishFollower);
wordsScreen.addEventListener("pointerdown", beginWordDrag);
houseScreen.addEventListener("pointerdown", beginHouseDrag);
petScreens.forEach((screen) => screen.addEventListener("pointerdown", beginPetTouch));
pageTabs.forEach((tab) => bindTabInput(tab, () => showPage(tab.dataset.pageTarget)));
groupTabs.forEach((tab) => bindTabInput(tab, () => showPage(groupPages[tab.dataset.groupTarget])));
document.addEventListener("lostpointercapture", (event) => {
  wordBoard?.lostCapture(event);
  houseBoard?.lostCapture(event);
  const candidate = puzzleDragCandidates.get(event.pointerId);
  if (candidate && event.target === candidate.piece) puzzleDragCandidates.delete(event.pointerId);
  const drag = puzzleDrags.get(event.pointerId);
  // SVG hit paths have implicit touch capture. Moving capture from that path
  // to its button is expected; only losing the button's capture cancels it.
  if (!drag || event.target !== drag.piece) return;
  puzzleDragCandidates.delete(event.pointerId);
  puzzleDrags.delete(event.pointerId);
  rollBackPuzzleDrag(drag, event.pointerId);
  if (!puzzleDrags.size) {
    cancelAnimationFrame(puzzleDragFrame);
    puzzleDragFrame = null;
  }
}, { capture: true });
window.addEventListener("resize", positionPages);
window.screen?.orientation?.addEventListener("change", positionPages);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancelResetHold();
    releaseWakeGesture();
    stopLesson();
    cancelTileTaps();
    cancelPuzzleDrag();
    releaseMedia();
    audioContext?.suspend();
    stopCounting();
    syncLiveTabs();
  } else if (timeLimit.hidden) showIdleDim();
});

// ---------- Pet goldfish ----------

function loadGoldfish() {
  try {
    return JSON.parse(localStorage.getItem(GOLDFISH_KEY));
  } catch (_) {
    return null;
  }
}

function saveGoldfish(state) {
  try {
    localStorage.setItem(GOLDFISH_KEY, JSON.stringify(state));
  } catch (_) {
    // The fish still lives for this open session when storage is unavailable.
  }
}

function createFishTank() {
  const feedButton = document.getElementById("fish-feed");
  const waterButton = document.getElementById("fish-water");
  const ringsButton = document.getElementById("fish-rings");
  fishTank = FishTank.create({
    root: fishTankElement,
    feedButton,
    waterButton,
    ringsButton,
    screen: document.getElementById("fish-screen"),
    load: loadGoldfish,
    save: saveGoldfish,
    sound: fishSounds,
    festiveSound: petSounds.festive,
    say: sayForFish,
    talking: () => fishTalking,
    reducedMotion,
  });
  bindTileInput(feedButton, { kind: "fish", action: "feed" });
  bindTileInput(waterButton, { kind: "fish", action: "water" });
  bindTileInput(ringsButton, { kind: "fish", action: "rings" });
  bindTileInput(fishTankElement, { kind: "fish", action: "tap" });
}

// A line from the tank, in Randy's voice. Anything that stops speech (another
// line, leaving the tab, dimming) ends it; the timer covers a recording that
// never reports its end.
function sayForFish(line) {
  clearTimeout(fishTalkTimer);
  fishTalking = true;
  fishTalkTimer = setTimeout(() => { fishTalking = false; }, 8000);
  speak(line.text, {
    audioPath: line.audio,
    onStop: () => {
      clearTimeout(fishTalkTimer);
      fishTalking = false;
    },
  });
}

// The tank animates only while it is on screen and awake.
function syncFishTank() {
  if (!fishTank) return;
  const showing = document.body.dataset.page === "fish" && idleDim.hidden && timeLimit.hidden
    && overlay.hidden && !document.hidden;
  if (showing) fishTank.activate();
  else {
    fishFollowers.clear();
    fishTank.deactivate();
    // The puzzle keeps the audio running, so the drain cannot play on there.
    fishSoundNodes.forEach((node) => {
      try { node.stop(); } catch (_) {}
    });
    fishSoundNodes.clear();
  }
}

function playFish(action, point) {
  if (!fishTank?.active) return;
  if (action === "feed") fishTank.feed();
  else if (action === "water") fishTank.changeWater();
  else if (action === "rings") fishTank.startRings();
  // A mouse click that ends a lead is not also a tap.
  else if (point && Date.now() - fishLeadEndedAt > 300) fishTank.tap(point.x, point.y);
}

// A finger moving across the water leads the fish; a resting one does not.
function beginFishFollower(event) {
  if (event.pointerType !== "touch" && event.pointerType !== "mouse") return;
  if (event.button !== 0 || !fishTank?.active || inSafeArea(event.clientX, event.clientY)) return;
  fishFollowers.set(event.pointerId, TouchIntent.beginCandidate(event));
}

function moveFishFollower(event) {
  const candidate = fishFollowers.get(event.pointerId);
  if (!candidate) return;
  TouchIntent.updateCandidate(candidate, event);
  // Past a tap's slop, so a touch is a tap or a lead, never both.
  if (candidate.maxDistance <= TAP_SLOP_PX) return;
  if (TouchIntent.looksLikeBroadContact(candidate, touchLimits)) {
    // A lead that flattens into a palm lets the fish go.
    dropFishFollower(event.pointerId);
    return;
  }
  // A long, continuous lead is play too, so it must not dim the screen.
  if (!candidate.leading || event.timeStamp - candidate.creditedAt > 1000) {
    candidate.leading = true;
    candidate.creditedAt = event.timeStamp;
    recordInteraction();
  }
  fishTank.follow(event.clientX, event.clientY);
}

function dropFishFollower(pointerId) {
  const candidate = fishFollowers.get(pointerId);
  if (!candidate) return;
  fishFollowers.delete(pointerId);
  if (!candidate.leading) return;
  fishLeadEndedAt = Date.now();
  if (![...fishFollowers.values()].some((other) => other.leading)) fishTank.release();
}

function endFishFollower(event) {
  dropFishFollower(event.pointerId);
}

let noiseBuffer = null;

// Short, quiet sounds, made on the spot like the puzzle's click.
function fishTone(type, from, to, duration, volume, delay = 0) {
  const oscillator = tone(type, from, to, duration, volume, delay);
  if (oscillator) trackFishSound(oscillator);
}

function tone(type, from, to, duration, volume, delay = 0) {
  if (!puzzleAudio()) return null;
  const start = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
  return oscillator;
}

function fishNoise(duration, volume, details = {}) {
  const source = noise(duration, volume, details);
  if (source) trackFishSound(source);
}

// A second of white noise, made once.
function makeNoiseBuffer() {
  if (noiseBuffer && noiseBuffer.sampleRate === audioContext.sampleRate) return;
  noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
}

// Shaped noise: water, crunches, purrs. Returns its source.
function noise(duration, volume, { delay = 0, filter = "lowpass", frequency = 800, q = 1, wobble = 0 } = {}) {
  if (!puzzleAudio()) return null;
  makeNoiseBuffer();
  const start = audioContext.currentTime + delay;
  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const shape = audioContext.createBiquadFilter();
  shape.type = filter;
  shape.frequency.value = frequency;
  shape.Q.value = q;
  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.25, duration / 4));
  gain.gain.setValueAtTime(volume, start + duration * 0.7);
  gain.gain.linearRampToValueAtTime(0.0001, start + duration);
  source.connect(shape).connect(gain).connect(audioContext.destination);
  if (wobble) {
    // A gurgle: the filter bobs up and down.
    const lfo = audioContext.createOscillator();
    const depth = audioContext.createGain();
    lfo.frequency.value = wobble;
    depth.gain.value = frequency * 0.6;
    lfo.connect(depth).connect(shape.frequency);
    lfo.start(start);
    lfo.stop(start + duration);
  }
  source.start(start);
  source.stop(start + duration);
  return source;
}

function trackFishSound(node) {
  fishSoundNodes.add(node);
  node.onended = () => fishSoundNodes.delete(node);
}

const fishSounds = {
  gulp: () => {
    fishTone("sine", 520, 170, 0.1, 0.13);
    fishTone("sine", 380, 220, 0.06, 0.06, 0.09);
  },
  bubble: () => {
    fishTone("sine", 320, 980, 0.11, 0.08);
    fishTone("sine", 420, 1200, 0.09, 0.06, 0.13);
  },
  plip: () => fishTone("sine", 1300, 620, 0.07, 0.06),
  sprinkle: () => {
    for (let index = 0; index < 5; index += 1) {
      fishNoise(0.035, 0.07, { delay: 0.1 + index * 0.09, filter: "bandpass", frequency: 5200, q: 3 });
    }
  },
  happy: () => {
    fishTone("sine", 660, 664, 0.14, 0.06);
    fishTone("sine", 880, 884, 0.2, 0.06, 0.12);
  },
  // Through a ring: a chime that climbs a scale as the score goes up.
  ring: (score) => {
    const steps = [0, 2, 4, 5, 7, 9, 11, 12];
    const frequency = 587.33 * 2 ** (steps[(score - 1) % steps.length] / 12);
    fishTone("sine", frequency, frequency * 1.01, 0.22, 0.1);
    fishTone("sine", frequency * 2, frequency * 2.02, 0.16, 0.04, 0.05);
  },
  // Time ran out: a soft, falling note, not a buzzer.
  miss: () => fishTone("triangle", 392, 262, 0.35, 0.07),
  best: () => [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => fishTone("sine", frequency, frequency, 0.3, 0.08, 0.35 + index * 0.12)),
  drain: () => fishNoise(1.3, 0.09, { filter: "lowpass", frequency: 700, wobble: 9 }),
  fill: () => fishNoise(1.6, 0.06, { filter: "bandpass", frequency: 1600, q: 0.7 }),
};

// ---------- Words ----------

function createWordBoard() {
  // Some animals have two videos; each is still one word.
  const pictures = [...animals, ...foods, ...robots];
  wordBoard = WordBoard.create({
    screen: wordsScreen,
    words: WordGame.wordsFrom(pictures),
    band: safeEdge,
    dragSlop: DRAG_SLOP_PX,
    touchLimits,
    sound: wordSounds,
    // The puzzle's chime, then the word in Randy's voice once it fades.
    celebrate: (name) => {
      playSuccessChime();
      speakAfter(PUZZLE_NAME_DELAY_MS, name);
    },
    preload: (name) => { voiceClip(voicePath(name)).preload = "auto"; },
    picture: showTilePicture,
    played: () => recordInteraction(),
    reducedMotion,
  });
}

// The board animates only while it is on screen and awake.
function syncWordBoard() {
  if (!wordBoard) return;
  const showing = document.body.dataset.page === "words" && idleDim.hidden && timeLimit.hidden
    && overlay.hidden && !document.hidden;
  if (showing) wordBoard.activate();
  else wordBoard.deactivate();
}

function syncLiveTabs() {
  syncFishTank();
  syncWordBoard();
  syncHouseBoard();
  syncRpsBoard();
  syncBoardGames();
  syncPetBoards();
}

function beginWordDrag(event) {
  if (event.pointerType !== "touch" && event.pointerType !== "mouse") return;
  if (event.button !== 0 || document.body.dataset.page !== "words" || !idleDim.hidden || !timeLimit.hidden) return;
  if (inSafeArea(event.clientX, event.clientY)) return;
  wordBoard?.pointerDown(event);
}

const wordSounds = {
  // Plastic picked up off the table.
  pickup: () => {
    tone("triangle", 1250, 900, 0.04, 0.035);
  },
  // Plastic knocking plastic, louder the harder they hit.
  bump: (volume) => {
    const pitch = 640 + Math.random() * 160;
    tone("triangle", pitch, pitch * 0.6, 0.05, volume);
    tone("sine", pitch * 2.4, pitch * 1.8, 0.025, volume * 0.35);
  },
  // The puzzle's wooden click as a letter slots in.
  seat: playSnapSound,
  // A soft, low "no" for the wrong slot.
  miss: () => tone("triangle", 330, 220, 0.18, 0.06),
  // The letter's name, just after the click; returns how long it takes.
  letter: (char) => sayLetter(char),
  preloadLetters: (chars) => chars.forEach(loadLetter),
  stopLetter: () => stopLetter(),
};

// ---------- House ----------

function createHouseBoard() {
  houseBoard = HouseBoard.create({
    screen: houseScreen,
    band: safeEdge,
    dragSlop: DRAG_SLOP_PX,
    touchLimits,
    sound: houseSounds,
    played: () => recordInteraction(),
    reducedMotion,
    // The house is saved on this device; without storage it lasts the visit.
    load: () => localStorage.getItem(HOUSE_KEY),
    save: (text) => localStorage.setItem(HOUSE_KEY, text),
  });
}

// Words and House draw a little of what they will show, off screen, so
// their first opening is not slow: the graphics chip builds its drawing
// programs the first time it meets each kind of drawing, which took the
// tablet up to three seconds. Only while the dim shows (as the app starts,
// or the next time it dims), so no one at play waits on it; one at a time,
// each in its own idle moment.
const boardWarmUps = [
  () => {
    const screen = playScreenRect();
    return wordBoard?.warmUp(screen.width, screen.height);
  },
  () => houseBoard?.warmUp(playScreenRect()),
];
let warmingUp = false;

function warmUpBoards() {
  if (warmingUp || !boardWarmUps.length || idleDim.hidden) return;
  warmingUp = true;
  const later = (task) => (window.requestIdleCallback ? requestIdleCallback(task, { timeout: 3000 }) : setTimeout(task, 1500));
  later(() => {
    if (idleDim.hidden) {
      warmingUp = false;
      return;
    }
    Promise.resolve(boardWarmUps.shift()()).catch(() => {}).then(() => {
      warmingUp = false;
      warmUpBoards();
    });
  });
}

// Where a game tab's screen sits: under the header, to the window's edges.
function playScreenRect() {
  const top = document.getElementById("page-viewport").getBoundingClientRect().top;
  return new DOMRect(0, top, innerWidth, Math.max(0, innerHeight - top));
}

// The house animates only while it is on screen and awake.
function syncHouseBoard() {
  if (!houseBoard) return;
  const showing = document.body.dataset.page === "house" && idleDim.hidden && timeLimit.hidden
    && overlay.hidden && !document.hidden;
  if (showing) houseBoard.activate();
  else houseBoard.deactivate();
}

function beginHouseDrag(event) {
  if (event.pointerType !== "touch" && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
  if (event.button !== 0 || document.body.dataset.page !== "house" || !idleDim.hidden || !timeLimit.hidden) return;
  if (inSafeArea(event.clientX, event.clientY)) return;
  houseBoard?.pointerDown(event);
}

// Quiet sounds made on the spot, like the puzzle's click. Nothing buzzes.
const houseSounds = {
  pickup: () => tone("sine", 520, 780, 0.06, 0.04),
  // The puzzle's wooden click as a thing settles into its home.
  snap: playSnapSound,
  // A soft slide back for a thing let go somewhere else.
  miss: () => tone("sine", 320, 250, 0.16, 0.03),
  // The sponge squeaks over the crumbs.
  wipe: () => {
    tone("triangle", 1500, 1900, 0.05, 0.016);
    tone("sine", 2400, 2000, 0.04, 0.01, 0.03);
  },
  wash: () => [0, 1, 2, 3, 4, 5].forEach((i) => tone("sine", 600 + i * 90, 1100 + i * 90, 0.07, 0.03, i * 0.13)),
  pair: () => {
    tone("sine", 659.25, 659.25, 0.14, 0.06);
    tone("sine", 880, 880, 0.22, 0.06, 0.12);
  },
  room: playSuccessChime,
  house: () => {
    playSuccessChime();
    [783.99, 1046.5, 1318.5].forEach((frequency, index) => tone("sine", frequency, frequency, 0.32, 0.08, 0.5 + index * 0.13));
  },
  basket: () => tone("triangle", 260, 200, 0.12, 0.05),
  // Everything in the room sweeping back to where it was.
  again: () => {
    tone("sine", 880, 330, 0.38, 0.05);
    tone("triangle", 660, 250, 0.32, 0.025, 0.04);
  },
  // Each star as it pops up, a step higher.
  star: (index) => {
    const pitch = [783.99, 987.77, 1174.66][index] || 1174.66;
    tone("sine", pitch, pitch, 0.28, 0.07);
    tone("sine", pitch * 2, pitch * 2, 0.16, 0.025, 0.02);
  },
  step: () => tone("sine", 440, 520, 0.05, 0.03),
};

// ---------- Rock, Paper, Scissors ----------

function createRpsBoard() {
  rpsBoard = RpsBoard.create({
    screen: rpsScreen,
    sound: rpsSounds,
    // The games won are saved on this device; without storage they last
    // the visit.
    load: () => JSON.parse(localStorage.getItem(RPS_KEY)),
    save: (state) => localStorage.setItem(RPS_KEY, JSON.stringify(state)),
    reducedMotion,
  });
  // A choice is tapped as a tile is: a palm, a slide or a long press
  // chooses nothing.
  rpsScreen.querySelectorAll("[data-rps-shape]").forEach((button) => {
    bindTileInput(button, { kind: "rps", shape: button.dataset.rpsShape });
  });
}

// The hands move only while the page is on screen and awake; leaving calls
// off a round whose hands have not opened yet.
function syncRpsBoard() {
  if (!rpsBoard) return;
  const showing = document.body.dataset.page === "rps" && idleDim.hidden && timeLimit.hidden
    && overlay.hidden && !document.hidden;
  if (showing) {
    if (!rpsBoard.active) {
      loadRpsClips();
      // Wake the audio now, so it is running by the first tap.
      puzzleAudio();
    }
    rpsBoard.activate();
  } else rpsBoard.deactivate();
}

// The lines in Randy's voice (audio/rps/), decoded once each and played
// through Web Audio at the moment the round sets, so the count keeps to the
// beat. A line still loading is left out; one that failed is tried again
// the next time the page opens.
const rpsClipBuffers = new Map();
// Everything scheduled for the round being played, so leaving can stop it.
const rpsNodes = new Set();
// The last lines played, for checks: when each is heard and ends (page
// time), and whether leaving cut it off.
const rpsVoices = [];
// Sounds waiting for the audio to wake.
const rpsWaiting = [];

// Sets a sound `delay` seconds from now: `play(delay, lag)` sets it on the
// audio clock. The sound is set early by the time the device takes to play
// it out loud (`lag`), so it is heard when the hands move. The audio clock
// stands still while the audio sleeps (other pages, a dim, a hidden page)
// and takes a moment to start again, so a sound set while it wakes waits for
// it and is then set for the moment it was meant for; one whose moment has
// passed is left out.
function rpsAt(delay, play) {
  const context = puzzleAudio();
  if (!context) return;
  if (context.state === "running") {
    const lag = rpsLag(context);
    play(Math.max(0, delay - lag), lag);
    return;
  }
  rpsWaiting.push({ due: performance.now() + delay * 1000, play });
  context.resume?.().then(playWaitingRps).catch(() => {});
}

function rpsLag(context) {
  return Math.min(0.2, Math.max(0, context.outputLatency || context.baseLatency || 0));
}

function playWaitingRps() {
  const context = audioContext;
  if (!context || context.state !== "running") return;
  const lag = rpsLag(context);
  rpsWaiting.splice(0).forEach(({ due, play }) => {
    const left = (due - performance.now()) / 1000 - lag;
    if (left > -0.03) play(Math.max(0, left), lag);
  });
}

function loadRpsClips() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioContext ||= new AudioContext();
  const context = audioContext;
  RpsGame.LINES.forEach((line) => {
    if (rpsClipBuffers.has(line.id)) return;
    rpsClipBuffers.set(line.id, null);
    fetch(line.audio)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(`No recording of ${line.id}`))))
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => rpsClipBuffers.set(line.id, buffer))
      .catch(() => rpsClipBuffers.delete(line.id));
  });
}

function trackRps(node) {
  if (!node) return;
  rpsNodes.add(node);
  node.addEventListener("ended", () => rpsNodes.delete(node));
}

const rpsSounds = {
  // A line `delay` seconds from now. `most` (seconds) fades it out by then,
  // so a word of the count is done when the next one starts (the
  // recordings are made short enough, so this is only a guard).
  line: (id, delay, most = 0) => {
    const buffer = rpsClipBuffers.get(id);
    if (buffer) rpsAt(delay, (wait, lag) => rpsVoice(id, buffer, wait, lag, most));
  },
  // The fists landing on each word.
  thump: (delay) => rpsAt(delay, (wait) => {
    trackRps(tone("sine", 190, 70, 0.13, 0.16, wait));
    trackRps(noise(0.06, 0.05, { delay: wait, filter: "lowpass", frequency: 420 }));
  }),
  // The hands opening.
  open: (delay) => rpsAt(delay, (wait) => trackRps(tone("triangle", 520, 980, 0.1, 0.06, wait))),
  // A star won, a step higher for the second.
  star: (count, delay) => rpsAt(delay, (wait) => {
    const frequency = [659.25, 783.99, 987.77][Math.max(0, count - 1)] || 987.77;
    trackRps(tone("sine", frequency, frequency * 1.01, 0.24, 0.09, wait));
    trackRps(tone("sine", frequency * 2, frequency * 2.02, 0.16, 0.035, wait + 0.05));
  }),
  // My round or my game: soft, not sad.
  lose: (delay) => rpsAt(delay, (wait) => trackRps(tone("triangle", 392, 294, 0.3, 0.06, wait))),
  // The same shape: two even notes.
  same: (delay) => rpsAt(delay, (wait) => [0, 0.16].forEach((step) => trackRps(tone("sine", 523.25, 523.25, 0.12, 0.05, wait + step)))),
  // The child's game.
  cheer: (delay) => rpsAt(delay, (wait) => [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => trackRps(tone("sine", frequency, frequency, 0.3, 0.08, wait + index * 0.12)))),
  // How the round was won: a snip of the scissors' blades, the rock's
  // bonk on the scissors, the paper's rustle as it wraps the rock.
  snip: (delay) => rpsAt(delay, (wait) => {
    trackRps(noise(0.07, 0.07, { delay: wait, filter: "bandpass", frequency: 4200, q: 2.5 }));
    trackRps(tone("square", 2400, 1600, 0.035, 0.025, wait));
  }),
  bonk: (delay) => rpsAt(delay, (wait) => {
    trackRps(tone("sine", 260, 85, 0.22, 0.2, wait));
    trackRps(noise(0.08, 0.07, { delay: wait, filter: "lowpass", frequency: 500 }));
  }),
  wrap: (delay) => rpsAt(delay, (wait) => trackRps(noise(0.42, 0.05, { delay: wait, filter: "bandpass", frequency: 2600, q: 0.7, wobble: 7 }))),
  stop: () => {
    rpsWaiting.length = 0;
    rpsNodes.forEach((node) => {
      try { node.stop(); } catch (_) { /* Already ended. */ }
    });
    rpsNodes.clear();
  },
};

// Plays a line `wait` seconds from now, heard `lag` seconds after that.
function rpsVoice(id, buffer, wait, lag, most) {
  const context = audioContext;
  const start = context.currentTime + wait;
  const length = most ? Math.min(buffer.duration, most) : buffer.duration;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  if (length < buffer.duration) {
    gain.gain.setValueAtTime(1, start + length - 0.04);
    gain.gain.linearRampToValueAtTime(0.0001, start + length);
  }
  source.connect(gain).connect(context.destination);
  source.start(start);
  source.stop(start + length);
  // When it is heard, and when it is over (page time).
  const startsAt = performance.now() + (wait + lag) * 1000;
  const voice = { id, startsAt, endsAt: startsAt + length * 1000, lag, length, full: buffer.duration, cut: false };
  source.addEventListener("ended", () => { voice.endedAt = performance.now(); });
  voice.stop = () => {
    const now = performance.now();
    voice.cut = now >= voice.startsAt && now < voice.endsAt - 20;
    voice.called = now < voice.startsAt;
    try { source.stop(); } catch (_) { /* Already ended. */ }
  };
  rpsNodes.add(voice);
  source.addEventListener("ended", () => rpsNodes.delete(voice));
  rpsVoices.push(voice);
  if (rpsVoices.length > 40) rpsVoices.shift();
}

// ---------- Board Games ----------

function createBoardGames() {
  boardGames = BoardGames.create({
    screen: boardsScreen,
    sound: boardSounds,
    // Every game is saved on this device move by move; without storage the
    // games last the visit.
    load: () => JSON.parse(localStorage.getItem(BOARDS_KEY)),
    save: (state) => localStorage.setItem(BOARDS_KEY, JSON.stringify(state)),
    // A square, a column or a button is tapped as a tile is: a palm, a slide
    // or a long press plays nothing.
    bindTap: (element, { game, target }) => bindTileInput(element, { kind: "boards", game, target }),
    touchLimits,
    reducedMotion,
  });
}

// The computer thinks only while the page is on screen and awake.
function syncBoardGames() {
  if (!boardGames) return;
  const showing = document.body.dataset.page === "boards" && idleDim.hidden && timeLimit.hidden
    && overlay.hidden && !document.hidden;
  if (showing) {
    if (!boardGames.active) {
      loadBoardClips();
      // Wake the audio now, so it is running by the first tap.
      puzzleAudio();
    }
    boardGames.activate();
  } else boardGames.deactivate();
}

// "X wins!" and the rest in Randy's voice (audio/boards/, and two of the
// Rock, Paper, Scissors lines), decoded once each. A line still loading is
// left out; one that failed is tried again the next time the page opens.
const boardClipBuffers = new Map();
const boardNodes = new Set();

function loadBoardClips() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioContext ||= new AudioContext();
  const context = audioContext;
  BoardGames.LINES.forEach((line) => {
    if (boardClipBuffers.has(line.id)) return;
    boardClipBuffers.set(line.id, null);
    fetch(line.audio)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(`No recording of ${line.id}`))))
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => boardClipBuffers.set(line.id, buffer))
      .catch(() => boardClipBuffers.delete(line.id));
  });
}

function trackBoard(node) {
  if (!node) return;
  boardNodes.add(node);
  node.addEventListener("ended", () => boardNodes.delete(node));
}

// Each sound is set as Rock, Paper, Scissors' are (rpsAt), so one made while
// the audio wakes plays when it is running, at the moment it was meant for.
// Leaving the tab calls off a sound still waiting for the audio; the other
// tab's waiting sounds are left alone.
let boardSoundsFrom = 0;
function boardAt(delay, play) {
  const from = boardSoundsFrom;
  rpsAt(delay, (...args) => {
    if (from === boardSoundsFrom) play(...args);
  });
}

const boardSounds = {
  // A mark on the Tic-Tac-Toe board: X a bright tick, O a round note.
  mark: (side) => boardAt(0, (wait) => {
    if (side === "x") trackBoard(tone("triangle", 740, 980, 0.09, 0.07, wait));
    else trackBoard(tone("sine", 440, 560, 0.14, 0.09, wait));
  }),
  // A disc dropped: it lands `seconds` from now with a clack.
  drop: (seconds) => {
    boardAt(0, (wait) => trackBoard(noise(Math.max(0.05, seconds * 0.8), 0.018, { delay: wait, filter: "bandpass", frequency: 1400, q: 0.8 })));
    boardAt(seconds, (wait) => {
      trackBoard(tone("sine", 320, 140, 0.12, 0.13, wait));
      trackBoard(noise(0.04, 0.05, { delay: wait, filter: "bandpass", frequency: 2200, q: 1.5 }));
    });
  },
  // A checker slid one square.
  slide: () => boardAt(0, (wait) => {
    trackBoard(noise(0.16, 0.03, { delay: wait, filter: "lowpass", frequency: 900 }));
    trackBoard(tone("sine", 300, 260, 0.08, 0.05, wait + 0.15));
  }),
  // A checker jumped and taken.
  take: () => boardAt(0, (wait) => {
    trackBoard(tone("sine", 360, 520, 0.1, 0.07, wait + 0.1));
    trackBoard(tone("triangle", 660, 330, 0.18, 0.06, wait + 0.2));
  }),
  // A checker crowned.
  crown: () => boardAt(0, (wait) => [783.99, 987.77, 1318.51].forEach((frequency, index) => trackBoard(tone("sine", frequency, frequency, 0.18, 0.06, wait + 0.25 + index * 0.08)))),
  // A checker picked up.
  pick: () => boardAt(0, (wait) => trackBoard(tone("sine", 600, 760, 0.07, 0.05, wait))),
  // A tap that cannot be played: soft and low.
  nope: () => boardAt(0, (wait) => trackBoard(tone("triangle", 230, 190, 0.12, 0.05, wait))),
  // The computer switched on (up) or off (down).
  toggle: (on) => boardAt(0, (wait) => {
    trackBoard(tone("sine", on ? 523.25 : 783.99, on ? 783.99 : 523.25, 0.14, 0.07, wait));
  }),
  // A game started again.
  reset: () => boardAt(0, (wait) => {
    trackBoard(noise(0.22, 0.025, { delay: wait, filter: "lowpass", frequency: 1200 }));
    trackBoard(tone("sine", 700, 350, 0.22, 0.05, wait));
  }),
  // The computer's win: soft, not sad.
  lose: () => boardAt(0, (wait) => trackBoard(tone("triangle", 392, 294, 0.3, 0.06, wait))),
  win: () => boardAt(0, (wait) => [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => trackBoard(tone("sine", frequency, frequency, 0.3, 0.08, wait + index * 0.12)))),
  tie: () => boardAt(0, (wait) => [0, 0.16].forEach((step) => trackBoard(tone("sine", 523.25, 523.25, 0.12, 0.05, wait + step)))),
  // A line `delay` seconds from now.
  line: (id, delay) => {
    const buffer = boardClipBuffers.get(id);
    if (!buffer) return;
    boardAt(delay, (wait) => {
      const context = audioContext;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.start(context.currentTime + wait);
      trackBoard(source);
    });
  },
  stop: () => {
    boardSoundsFrom += 1;
    boardNodes.forEach((node) => {
      try { node.stop(); } catch (_) { /* Already ended. */ }
    });
    boardNodes.clear();
  },
};

// ---------- Pets ----------

// Each play pet is saved on this device, like the goldfish (pet-care.js).
const PET_KEYS = { puppy: "animal-sounds-puppy-v1", turtle: "animal-sounds-turtle-v1", kittens: "animal-sounds-kittens-v1", horse: "animal-sounds-horse-v1" };

// A pet's recorded line (pet-talk.js), as the fish's are said.
function sayForPet(line) {
  clearTimeout(petTalkTimer);
  petTalking = true;
  petTalkTimer = setTimeout(() => { petTalking = false; }, 8000);
  speak(line.text, {
    audioPath: line.audio,
    onStop: () => {
      clearTimeout(petTalkTimer);
      petTalking = false;
    },
  });
}

function createPetBoards() {
  const shared = {
    touchLimits,
    dragSlop: DRAG_SLOP_PX,
    played: () => recordInteraction(),
    reducedMotion,
    festiveSound: petSounds.festive,
    say: sayForPet,
    talking: () => petTalking,
  };
  const screen = (page) => document.getElementById(`${page}-screen`);
  // Without storage a pet lasts the visit.
  const saved = (page) => ({
    load: () => JSON.parse(localStorage.getItem(PET_KEYS[page])),
    save: (state) => localStorage.setItem(PET_KEYS[page], JSON.stringify(state)),
  });
  petBoards = {
    puppy: Puppy.create({ ...shared, ...saved("puppy"), screen: screen("puppy"), sound: petSounds.puppy }),
    turtle: Turtle.create({ ...shared, ...saved("turtle"), screen: screen("turtle"), sound: petSounds.turtle }),
    kittens: Kittens.create({ ...shared, ...saved("kittens"), screen: screen("kittens"), sound: petSounds.kittens }),
    horse: Horse.create({ ...shared, ...saved("horse"), screen: screen("horse"), sound: petSounds.horse }),
    barn: Barn.create({ ...shared, screen: screen("barn"), sound: petSounds.barn }),
  };
  petScreens.forEach((one) => {
    const page = one.id.replace(/-screen$/, "");
    one.querySelectorAll("[data-pet-action]").forEach((button) => {
      bindTileInput(button, { kind: "pet", page, action: button.dataset.petAction });
    });
  });
  // The recordings load once the app has started, not while it starts
  // (or at once, if a pet's page is opened first).
  if (window.requestIdleCallback) requestIdleCallback(loadPetClips, { timeout: 4000 });
  else setTimeout(loadPetClips, 2000);
}

// Each pet moves only while its page is on screen and awake.
function syncPetBoards() {
  const awake = idleDim.hidden && timeLimit.hidden && overlay.hidden && !document.hidden;
  Object.entries(petBoards).forEach(([page, board]) => {
    if (awake && document.body.dataset.page === page) {
      loadPetClips();
      board.activate();
    } else board.deactivate();
  });
}

function beginPetTouch(event) {
  if (event.pointerType !== "touch" && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
  if (event.button !== 0 || !idleDim.hidden || !timeLimit.hidden) return;
  if (inSafeArea(event.clientX, event.clientY)) return;
  petBoards[document.body.dataset.page]?.pointerDown(event);
}

// Recordings in audio/pets/ (see PETS_CREDITS.md), decoded once each. A
// sound with no recording, or one still loading, is made on the spot; one
// that failed to load is tried again the next time it is wanted.
const PET_CLIPS = [
  "puppy-yip", "puppy-bark", "puppy-pant", "puppy-whine", "turtle-munch", "frog-ribbit",
  "kitten-mew-1", "kitten-mew-2", "kitten-mew-3", "cat-purr", "horse-neigh",
  "barn-pig", "barn-piglet", "barn-cow", "barn-sheep", "barn-hen", "barn-duck",
];
const petClipBuffers = new Map();
let petClipsAsked = false;

function loadPetClips() {
  if (petClipsAsked) return;
  petClipsAsked = true;
  // Santa's bells, only while he visits (festive.js).
  if (Festive.CHRISTMAS) PET_CLIPS.push("jingle-bells");
  PET_CLIPS.forEach(loadPetClip);
}

function loadPetClip(name) {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext || petClipBuffers.has(name)) return;
  audioContext ||= new AudioContext();
  const context = audioContext;
  petClipBuffers.set(name, null);
  fetch(`audio/pets/${name}.mp3`)
    .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(`No recording of ${name}`))))
    .then((data) => context.decodeAudioData(data))
    .then((buffer) => petClipBuffers.set(name, buffer))
    .catch(() => petClipBuffers.delete(name));
}

// Plays a recording if it is ready; returns its source, or null.
function playPetClip(name, { rate = 1, volume = 1, delay = 0, loop = false } = {}) {
  if (!petClipBuffers.has(name) && PET_CLIPS.includes(name)) loadPetClip(name);
  const buffer = petClipBuffers.get(name);
  if (!buffer || !puzzleAudio()) return null;
  const start = audioContext.currentTime + delay;
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  source.loop = loop;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(audioContext.destination);
  source.start(start);
  source.gainNode = gain;
  return source;
}

// A voice: an oscillator following a pitch curve (pairs of [share of the
// time, frequency]) through a few vowel-like filters. Barks, mews, trills.
function petVoice({ type = "sawtooth", curve, duration, volume, delay = 0, formants = [[1500, 2, 1]], vibrato = 0, depth = 0, attack = 0.012 }) {
  if (!puzzleAudio()) return;
  const start = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  oscillator.type = type;
  curve.forEach(([at, frequency], index) => {
    if (index === 0) oscillator.frequency.setValueAtTime(frequency, start);
    else oscillator.frequency.exponentialRampToValueAtTime(frequency, start + at * duration);
  });
  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.setValueAtTime(volume, start + duration * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  formants.forEach(([frequency, q, level]) => {
    const band = audioContext.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = frequency;
    band.Q.value = q;
    const mix = audioContext.createGain();
    mix.gain.value = level;
    oscillator.connect(band).connect(mix).connect(gain);
  });
  gain.connect(audioContext.destination);
  if (vibrato) {
    const lfo = audioContext.createOscillator();
    const amount = audioContext.createGain();
    lfo.frequency.value = vibrato;
    amount.gain.value = depth;
    lfo.connect(amount).connect(oscillator.frequency);
    lfo.start(start);
    lfo.stop(start + duration + 0.02);
  }
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

// A purr: low rumbling noise pulsing about 25 times a second. Returns a
// stop function that fades it out.
function petPurr({ volume = 0.12, rate = 25, cutoff = 260, length = null } = {}) {
  if (!puzzleAudio()) return () => {};
  const start = audioContext.currentTime;
  makeNoiseBuffer();
  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const shape = audioContext.createBiquadFilter();
  shape.type = "lowpass";
  shape.frequency.value = cutoff;
  shape.Q.value = 2;
  const pulse = audioContext.createGain();
  pulse.gain.value = 0.5;
  const lfo = audioContext.createOscillator();
  lfo.frequency.value = rate;
  const swing = audioContext.createGain();
  swing.gain.value = 0.5;
  lfo.connect(swing).connect(pulse.gain);
  const level = audioContext.createGain();
  level.gain.setValueAtTime(0.0001, start);
  level.gain.linearRampToValueAtTime(volume, start + 0.25);
  source.connect(shape).connect(pulse).connect(level).connect(audioContext.destination);
  source.start(start);
  lfo.start(start);
  let stopped = false;
  const stop = () => {
    if (stopped || !audioContext) return;
    stopped = true;
    const now = audioContext.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setValueAtTime(level.gain.value, now);
    level.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    source.stop(now + 0.4);
    lfo.stop(now + 0.4);
  };
  if (length) setTimeout(stop, length * 1000);
  return stop;
}

let stopMotherPurr = null;

// Every pet's game sounds, as the rings': a chime that climbs a scale with
// each point, a soft falling note when time runs out, and a little fanfare
// for a new best.
const petGameSounds = {
  point: (score) => {
    const steps = [0, 2, 4, 5, 7, 9, 11, 12];
    const frequency = 587.33 * 2 ** (steps[(score - 1) % steps.length] / 12);
    tone("sine", frequency, frequency * 1.01, 0.22, 0.1);
    tone("sine", frequency * 2, frequency * 2.02, 0.16, 0.04, 0.05);
  },
  miss: () => tone("triangle", 392, 262, 0.35, 0.07),
  best: () => [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => tone("sine", frequency, frequency, 0.3, 0.08, 0.35 + index * 0.12)),
};

// Every sound is quiet and short; none of them buzz.
const petSounds = {
  // Santa's bells as he flies by (festive.js), or the tune's first notes.
  // Returns what stops them.
  festive: {
    jingle: () => {
      const clip = playPetClip("jingle-bells", { volume: 0.4 });
      if (clip) return clip;
      const notes = [0, 0.25, 0.5, 1, 1.25, 1.5].map((at) => tone("triangle", 659.25, 659.25, 0.2, 0.06, at));
      return { stop: () => notes.forEach((note) => note?.stop()) };
    },
    // Paper tearing, and out pops what was in it.
    unwrap: () => {
      noise(0.3, 0.07, { filter: "bandpass", frequency: 2700, wobble: 24 });
      tone("sine", 420, 1000, 0.12, 0.08, 0.24);
      [1046.5, 1318.5, 1568, 2093].forEach((hz, i) => tone("sine", hz, hz, 0.22, 0.03, 0.3 + i * 0.06));
    },
    // A stocking shaken, its little bells ringing, and out pops a treat.
    stocking: () => {
      [0, 0.09, 0.18].forEach((at, i) => [2637, 3136, 3951].forEach((hz) => tone("sine", hz * (1 + i * 0.01), hz, 0.12, 0.02, at)));
      tone("sine", 520, 1250, 0.12, 0.08, 0.24);
      [1318.5, 1760, 2637].forEach((hz, i) => tone("sine", hz, hz, 0.22, 0.03, 0.3 + i * 0.07));
    },
  },
  barn: {
    call: (kind, singing) => {
      const clip = playPetClip(`barn-${kind}`, { volume: singing ? 0.35 : 0.7 });
      if (clip) return clip;
      const root = { cow: 125, pig: 116, piglet: 150, hen: 455, duck: 295, sheep: 325 }[kind];
      const long = kind === "cow" || kind === "sheep";
      for (let i = 0; i < (long ? 1 : 2); i++) {
        petVoice({ curve: [[0, root], [0.36, root * 1.6], [1, root * 0.85]],
          volume: 0.16, duration: long ? 0.8 : 0.19, delay: i * 0.24,
          formants: [[kind === "cow" ? 380 : 810, 3, 1], [1720, 4, 0.48]],
          vibrato: 12, depth: long ? 24 : 10 });
      }
    },
    snip: () => noise(0.12, 0.09, { filter: "bandpass", frequency: 3200, wobble: 19 }),
    mud: () => {
      [155, 94, 235].forEach((hz, i) => tone("sine", hz, hz * 0.4, 0.14, 0.14, i * 0.06));
      noise(0.22, 0.07, { frequency: 840, wobble: 12 });
    },
    rain: () => noise(1.6, 0.065, { filter: "bandpass", frequency: 2600, wobble: 7 }),
    // Dry hay picked up or tossed, and a cow's slow munch of it.
    rustle: () => noise(0.26, 0.045, { filter: "bandpass", frequency: 3400, wobble: 26 }),
    munch: () => {
      if (playPetClip("turtle-munch", { rate: 0.82, volume: 0.7 })) return;
      noise(0.16, 0.08, { filter: "bandpass", frequency: 1300, wobble: 15 });
    },
    bell: (n) => petGameSounds.point(n),
    splash: () => petSounds.horse.splash(),
    hatch: () => [0, 0.16, 0.37].forEach((t) => tone("sine", 1150, 1960, 0.095, 0.045, t)),
  },
  horse: {
    sip: () => {
      tone("sine", 340, 170, 0.13, 0.11);
      tone("sine", 480, 880, 0.1, 0.05, 0.09);
      noise(0.19, 0.03, { frequency: 1200, wobble: 12 });
    },
    jump: () => {
      tone("sine", 270, 780, 0.26, 0.065);
      noise(0.21, 0.032, { filter: "bandpass", frequency: 1450 });
    },
    // A long, soft breath out as it lies down.
    sigh: () => {
      noise(0.75, 0.05, { filter: "lowpass", frequency: 640, wobble: 13 });
      tone("sine", 210, 120, 0.5, 0.03, 0.05);
    },
    land: () => {
      tone("sine", 166, 75, 0.14, 0.1);
      noise(0.11, 0.05, { frequency: 1000 });
    },
    splash: () => {
      noise(0.32, 0.075, { filter: "bandpass", frequency: 1600, wobble: 14 });
      [450, 750, 580].forEach((hz, i) => tone("sine", hz, hz * 1.6, 0.08, 0.055, i * 0.063));
    },
    rainbow: () => [659, 784, 988, 1319, 1568].forEach((hz, i) => tone("sine", hz, hz, 0.26, 0.056, 0.09 * (i + 1))),
    neigh: () => {
      const clip = playPetClip("horse-neigh", { volume: 0.37 });
      if (clip) return clip;
      petVoice({ curve: [[0, 355], [0.22, 930], [0.45, 750], [0.74, 490], [1, 265]], duration: 0.95,
        volume: 0.17, vibrato: 9, depth: 78, attack: 0.08, formants: [[960, 2.8, 1], [2240, 4, 0.5]] });
      noise(0.28, 0.03, { delay: 0.55, filter: "lowpass", frequency: 1400, wobble: 11 });
    },
    hoof: (high) => {
      const pitch = high ? 510 : 395;
      tone("sine", pitch, pitch * 0.52, 0.066, 0.075);
      tone("triangle", pitch * 1.6, pitch, 0.04, 0.022, 0.018);
      noise(0.056, 0.045, { filter: "bandpass", frequency: 950, q: 1.8 });
    },
    brush: () => noise(0.22, 0.034, { filter: "highpass", frequency: 2600, wobble: 6 }),
    crunch: () => petSounds.puppy.crunch(),
    plop: () => petSounds.puppy.plop(),
    cover: () => noise(0.4, 0.05, { filter: "bandpass", frequency: 1500, q: 0.8, wobble: 18 }),
    scoop: () => petSounds.puppy.scrape(),
    tip: () => petSounds.puppy.trash(),
  },
  puppy: {
    yip: () => {
      if (playPetClip("puppy-yip", { volume: 0.8 })) return;
      petVoice({ curve: [[0, 760], [0.3, 1350], [1, 820]], duration: 0.15, volume: 0.32, formants: [[1600, 2.2, 1], [3100, 3, 0.4]] });
    },
    bark: () => {
      if (playPetClip("puppy-bark", { volume: 0.8 })) return;
      [0, 0.24].forEach((delay) => {
        petVoice({ curve: [[0, 430], [0.25, 720], [1, 380]], duration: 0.17, volume: 0.36, delay, formants: [[1100, 2, 1], [2400, 3, 0.45]] });
        noise(0.07, 0.05, { delay, filter: "bandpass", frequency: 1300, q: 1.2 });
      });
    },
    yawn: () => {
      petVoice({ type: "triangle", curve: [[0, 520], [0.35, 820], [1, 260]], duration: 0.85, volume: 0.24, formants: [[800, 1.5, 1]], attack: 0.1 });
    },
    pant: () => {
      if (playPetClip("puppy-pant", { volume: 0.6 })) return;
      for (let index = 0; index < 6; index += 1) noise(0.09, 0.035, { delay: index * 0.17, filter: "bandpass", frequency: index % 2 ? 1500 : 2100, q: 1 });
    },
    whine: () => {
      if (playPetClip("puppy-whine", { volume: 0.6 })) return;
      petVoice({ type: "triangle", curve: [[0, 900], [0.45, 1250], [1, 720]], duration: 0.62, volume: 0.28, formants: [[1200, 1.5, 1]], vibrato: 7, depth: 30, attack: 0.05 });
    },
    crunch: () => {
      for (let index = 0; index < 3; index += 1) noise(0.035, 0.07, { delay: index * 0.045 + Math.random() * 0.02, filter: "highpass", frequency: 2200 + Math.random() * 1200, q: 0.7 });
    },
    pour: () => {
      for (let index = 0; index < 12; index += 1) {
        const pitch = 1900 + Math.random() * 1500;
        tone("triangle", pitch, pitch * 0.7, 0.025, 0.035, index * 0.045 + Math.random() * 0.03);
      }
    },
    boing: (strength = 1) => {
      tone("sine", 260, 470, 0.12, 0.05 * strength);
      tone("sine", 140, 90, 0.08, 0.06 * strength);
    },
    squeak: () => {
      tone("sine", 1700, 2400, 0.08, 0.045);
      tone("sine", 2300, 1600, 0.09, 0.04, 0.08);
    },
    // Into the tub, and the bubbles in it.
    splash: () => noise(0.35, 0.05, { filter: "bandpass", frequency: 1800, q: 0.7 }),
    bubble: () => tone("sine", 500 + Math.random() * 500, 1400 + Math.random() * 600, 0.06, 0.03),
    // A shake that sprays the water off.
    shake: () => noise(0.7, 0.04, { filter: "highpass", frequency: 2400, wobble: 14 }),
    // The hose's tap turned on (up) or off (down), and its spray: a short
    // hiss, made again and again while the water runs.
    valve: (on) => {
      tone("sine", on ? 700 : 1100, on ? 1100 : 600, 0.12, 0.04);
      noise(0.14, 0.025, { delay: 0.04, filter: "highpass", frequency: 3200 });
    },
    spray: () => noise(0.36, 0.03, { filter: "bandpass", frequency: 2400 + Math.random() * 700, q: 0.45 }),
    // A bone pokes up, and each dig at it scoops out a little earth.
    pop: () => tone("sine", 300, 700, 0.09, 0.05),
    scoop: () => noise(0.07, 0.06, { filter: "lowpass", frequency: 800 + Math.random() * 300 }),
    // A poop lands (a soft, wet plop), the scooper scrapes one up, the
    // trash can's lid lifts, and the poops thud in and the lid clanks shut.
    plop: () => {
      tone("sine", 260, 85, 0.13, 0.09);
      noise(0.06, 0.035, { filter: "lowpass", frequency: 600 });
      tone("sine", 520, 880, 0.05, 0.025, 0.1);
    },
    scrape: () => {
      noise(0.12, 0.045, { filter: "bandpass", frequency: 2300 + Math.random() * 400, q: 1.4 });
      tone("triangle", 700, 1050, 0.07, 0.025, 0.08);
    },
    lid: () => tone("triangle", 820, 1150, 0.07, 0.03),
    trash: () => {
      tone("sine", 150, 70, 0.16, 0.08);
      noise(0.08, 0.03, { filter: "lowpass", frequency: 500 });
      tone("triangle", 1180, 1120, 0.28, 0.03, 0.12);
      tone("triangle", 1770, 1700, 0.2, 0.015, 0.12);
    },
  },
  turtle: {
    hide: () => {
      tone("sine", 520, 170, 0.18, 0.06);
      tone("triangle", 240, 160, 0.06, 0.05, 0.13);
    },
    knock: () => {
      tone("triangle", 300, 200, 0.05, 0.05);
      tone("triangle", 300, 200, 0.05, 0.05, 0.1);
    },
    peek: () => tone("sine", 380, 760, 0.14, 0.05),
    munch: () => {
      if (playPetClip("turtle-munch", { volume: 0.7 })) return;
      noise(0.06, 0.06, { filter: "bandpass", frequency: 1900, q: 0.9 });
      noise(0.05, 0.05, { delay: 0.1, filter: "bandpass", frequency: 2600, q: 0.9 });
    },
    drop: () => noise(0.1, 0.035, { filter: "highpass", frequency: 2800 }),
    rustle: () => noise(0.4, 0.03, { filter: "bandpass", frequency: 2600, q: 0.8 }),
    // The frog: its "ribbit", and a drop of water as it lands on a pad.
    ribbit: () => {
      if (playPetClip("frog-ribbit", { volume: 0.7 })) return;
      [[0, 0.2], [0.27, 0.11]].forEach(([delay, duration]) => {
        petVoice({ type: "square", curve: [[0, 520], [1, 440]], duration, volume: 0.12, delay, formants: [[1500, 3, 1], [2600, 4, 0.4]], vibrato: 38, depth: 90 });
      });
    },
    plip: () => tone("sine", 700, 1500, 0.07, 0.045),
    // The sun comes out: a warm rising chime.
    sun: () => [392, 523.25, 659.25].forEach((frequency, index) => tone("sine", frequency, frequency * 1.005, 0.4, 0.05, index * 0.1)),
    // A fly buzzing in, or away.
    buzz: () => tone("sawtooth", 210, 240, 0.35, 0.012),
    // The frog's tongue: a quick thwip.
    snap: () => tone("triangle", 900, 260, 0.08, 0.05),
    // Moss all gone: a sparkle.
    shiny: () => [1318.5, 1568, 2093].forEach((frequency, index) => tone("sine", frequency, frequency, 0.18, 0.035, index * 0.07)),
    happy: () => {
      tone("sine", 660, 990, 0.12, 0.05);
      tone("sine", 880, 1320, 0.14, 0.045, 0.1);
    },
    step: () => tone("triangle", 190, 140, 0.04, 0.012),
  },
  kittens: {
    // The mother's dinner set down, and eaten.
    bowl: () => {
      tone("triangle", 1400, 1380, 0.08, 0.04);
      tone("triangle", 1800, 1780, 0.1, 0.03, 0.06);
    },
    munch: () => noise(0.06, 0.05, { filter: "bandpass", frequency: 2200, q: 0.9 }),
    // The yarn rolling, and a paw on it.
    roll: () => noise(0.6, 0.025, { filter: "lowpass", frequency: 500, wobble: 6 }),
    bat: () => tone("sine", 420, 300, 0.06, 0.04),
    // A kitten pops up out of its basket.
    pop: () => tone("sine", 360, 820, 0.1, 0.05),
    // Fur brushed smooth: a sparkle.
    shiny: () => [1318.5, 1568, 2093].forEach((frequency, index) => tone("sine", frequency, frequency, 0.18, 0.035, index * 0.07)),
    mew: (index, pitch = 1) => {
      if (playPetClip(`kitten-mew-${index + 1}`, { volume: 0.75 })) return;
      petVoice({ curve: [[0, 620 * pitch], [0.35, 1080 * pitch], [1, 720 * pitch]], duration: 0.42, volume: 0.3, formants: [[950 * pitch, 3, 1], [2500 * pitch, 5, 0.5]], vibrato: 6, depth: 18, attack: 0.03 });
    },
    yawn: (index, pitch = 1) => {
      if (playPetClip("kitten-yawn", { rate: pitch, volume: 0.6 })) return;
      petVoice({ type: "triangle", curve: [[0, 900 * pitch], [0.35, 1300 * pitch], [1, 520 * pitch]], duration: 0.6, volume: 0.2, formants: [[1100 * pitch, 1.5, 1]], attack: 0.06 });
    },
    purr: (on) => {
      stopMotherPurr?.();
      stopMotherPurr = null;
      if (!on) return;
      const clip = playPetClip("cat-purr", { loop: true, volume: 0.0001 });
      if (clip) {
        const now = audioContext.currentTime;
        clip.gainNode.gain.setValueAtTime(0.0001, now);
        clip.gainNode.gain.linearRampToValueAtTime(0.7, now + 0.25);
        stopMotherPurr = () => {
          const at = audioContext.currentTime;
          clip.gainNode.gain.cancelScheduledValues(at);
          clip.gainNode.gain.setValueAtTime(clip.gainNode.gain.value, at);
          clip.gainNode.gain.linearRampToValueAtTime(0.0001, at + 0.35);
          clip.stop(at + 0.4);
        };
        return;
      }
      stopMotherPurr = petPurr();
    },
    kittenPurr: () => {
      const clip = playPetClip("cat-purr", { rate: 1.25, volume: 0.35 });
      if (clip) {
        const now = audioContext.currentTime;
        clip.gainNode.gain.setValueAtTime(0.35, now + 0.8);
        clip.gainNode.gain.linearRampToValueAtTime(0.0001, now + 1.1);
        clip.stop(now + 1.15);
        return;
      }
      petPurr({ volume: 0.06, rate: 30, cutoff: 340, length: 1 });
    },
    trill: () => {
      petVoice({ curve: [[0, 380], [0.5, 640], [1, 540]], duration: 0.3, volume: 0.28, formants: [[800, 3, 1], [1900, 4, 0.4]], vibrato: 28, depth: 40, attack: 0.02 });
    },
  },
};
// Each pet's game sounds the same.
Object.values(petSounds).forEach((set) => Object.assign(set, petGameSounds));

// ---------- Letter names ----------
// The Words tab says each letter's name as it seats. The 26 recordings in
// audio/letters/ (scripts/build-letter-voice.py) are decoded once each and
// played through Web Audio, so a name starts with the click and neither
// waits behind nor cuts off the word's own name. Letters seated in quick
// succession are named one after another, each in full.
const LETTER_AFTER_CLICK_S = 0.06;
const LETTER_GAP_S = 0.05;
const letterBuffers = new Map();
// Names playing or waiting their turn, and when the last of them ends (in
// the audio context's time).
const letterQueue = new Set();
let letterQueueEnd = 0;
// The last few names played, for checks: when each started, how long it
// is, and whether it was cut off.
const letterVoices = [];

function loadLetter(char) {
  if (!letterBuffers.has(char)) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const entry = { buffer: null, loading: null };
    letterBuffers.set(char, entry);
    if (!AudioContext) entry.loading = Promise.resolve(null);
    else {
      // Decoding works while the context is still waiting for a touch.
      audioContext ||= new AudioContext();
      const context = audioContext;
      entry.loading = fetch(`audio/letters/${char.toLowerCase()}.mp3`)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(`No recording of ${char}`))))
        .then((data) => context.decodeAudioData(data))
        .then((buffer) => {
          entry.buffer = buffer;
          return buffer;
        })
        .catch(() => {
          // Try again next time it is wanted.
          letterBuffers.delete(char);
          return null;
        });
    }
  }
  return letterBuffers.get(char);
}

// Leaving the tab, dimming or a break silences every name, playing or
// waiting.
function stopLetter() {
  const now = performance.now();
  letterQueue.forEach((voice) => {
    voice.cut = now < voice.endsAt;
    try { voice.source.stop(); } catch (_) { /* Already ended. */ }
  });
  letterQueue.clear();
  letterQueueEnd = 0;
}

// Plays a name right after the click, or after the name before it.
// Returns how many seconds from now it will have finished.
function playLetter(char, buffer) {
  const context = puzzleAudio();
  if (!context) return 0;
  const start = Math.max(context.currentTime + LETTER_AFTER_CLICK_S, letterQueueEnd + LETTER_GAP_S);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  const wait = start - context.currentTime;
  const voice = { char, source, startedAt: performance.now() + wait * 1000, duration: buffer.duration, cut: false };
  voice.endsAt = voice.startedAt + buffer.duration * 1000;
  source.onended = () => {
    voice.endedAt = performance.now();
    letterQueue.delete(voice);
  };
  source.start(start);
  letterQueueEnd = start + buffer.duration;
  letterQueue.add(voice);
  letterVoices.push(voice);
  if (letterVoices.length > 30) letterVoices.shift();
  return wait + buffer.duration;
}

// Returns about how long until the name is finished, so the board can wait
// for it.
function sayLetter(char) {
  const entry = loadLetter(char);
  if (entry.buffer) return playLetter(char, entry.buffer);
  // Still loading, as on a very first round: say it if it comes in time.
  const asked = performance.now();
  entry.loading.then((buffer) => {
    if (buffer && performance.now() - asked < 400 && wordBoard?.active) playLetter(char, buffer);
  });
  return 0.6;
}

// Before the pictures load, so a sideways phone starts with its one row.
positionPages();
init();
