"use strict";

// The kiosk's black box. On the tablet the buttons on the pages have locked
// up while the tabs kept working, and FreeKiosk's WebView cannot be
// inspected, so this records what reaches the page and sends it home:
// - every pointer, touch and click (no moves), as it arrives and whether it
//   got through: only the wake guard stops events, so one that never reaches
//   the window again was swallowed by it. Each comes with the guard's state;
// - the dim, the break screen, the video, page changes, the page hidden or
//   shown, focus, errors and play() calls;
// - suspected locks: a lone new touch that brings no pointer events (the
//   browser has stopped sending them), a lone finger's taps swallowed with
//   the screen awake, and a touch held down far too long.
// The last events are kept in localStorage, so the session before a restart
// goes home with the next boot. Reports go to api/diag (api/diag.js; read
// them with scripts/read-diag.mjs). Automated browsers record but do not
// send, unless localStorage "animal-sounds-kiosk-log-send" is "1".
(function kioskLog(global) {
  if (typeof window === "undefined" || global.kioskLog) return;
  const STORE = "animal-sounds-kiosk-log-v1";
  const DEVICE_STORE = "animal-sounds-device-v1";
  const FORCE_SEND = "animal-sounds-kiosk-log-send";
  const ENDPOINT = "api/diag";
  const KEEP = 400;
  const SEND = 300;
  const SAVE_EVERY_MS = 10000;
  const BOOT_REPORT_AFTER_MS = 4000;
  const BEACON_BYTES = 60 * 1024;
  const MAX_BYTES = 90 * 1024;
  const STREAK = 3;
  const STREAK_WITHIN_MS = 30000;
  const LONG_TOUCH_MS = 60000;
  const ALERT_GAP_MS = 120000;
  // Each kind of alert is sent at most this often and this many times a
  // session, so a long lock or a noisy error cannot push the first, most
  // telling report out of the store's short list.
  const MAX_SENDS_EACH = 4;
  const WAKE_GRACE_MS = 1500;
  const KINDS = {
    pointerdown: "pd", pointerup: "pu", pointercancel: "pc",
    touchstart: "ts", touchend: "te", touchcancel: "tc", click: "ck",
  };

  const started = performance.now();
  const bootAt = Date.now();
  const session = randomId(8);
  const events = [];
  const counts = { pointermove: 0, touchmove: 0, inputs: 0 };
  const arrived = new WeakMap();
  // Touch identifiers on the screen, with when each was first seen.
  const held = new Map();
  const heldReported = new Set();
  const streaks = { missing: [], swallowed: [] };
  const lastAlertAt = {};
  let changed = false;
  let pendingDowns = 0;
  let lastDown = null;
  let lastWakeAt = -Infinity;
  let sentInputs = 0;
  const alertsSent = {};
  let shaAtBoot = null;
  // When each pointer went down, on the events' own clock.
  const downStamps = new Map();

  function randomId(length) {
    const letters = "abcdefghijklmnopqrstuvwxyz0123456789";
    const bytes = new Uint8Array(length);
    try { crypto.getRandomValues(bytes); } catch (_) { bytes.forEach((_, k) => { bytes[k] = Math.floor(Math.random() * 256); }); }
    return [...bytes].map((byte) => letters[byte % letters.length]).join("");
  }

  function read(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }

  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (_) { /* full or blocked */ }
  }

  function safe(fn) {
    return (...args) => {
      try { fn(...args); } catch (_) { /* never in the way of the app */ }
    };
  }

  let device = read(DEVICE_STORE);
  if (!/^[a-z0-9-]{6,64}$/.test(device || "")) {
    device = `k-${randomId(10)}`;
    write(DEVICE_STORE, device);
  }
  const sending = !navigator.webdriver || read(FORCE_SEND) === "1";

  // The session before this one, as last saved (most often the one a
  // restart ended).
  let previous = null;
  try {
    const saved = JSON.parse(read(STORE) || "null");
    if (saved && Array.isArray(saved.events)) previous = saved;
  } catch (_) { /* a broken save is dropped */ }

  function clock() {
    return Math.round(performance.now() - started);
  }

  function note(k, fields = {}) {
    const entry = { t: clock(), k, ...fields };
    events.push(entry);
    if (events.length > KEEP + 100) events.splice(0, events.length - KEEP);
    changed = true;
    return entry;
  }

  // A short name for what an event landed on: its button, tile or named
  // element, and the page it is on.
  const MARKS = ["data-page-target", "data-group-target", "data-pet-action", "data-game", "data-index"];
  function describe(target) {
    if (target === document) return "document";
    if (target === window) return "window";
    if (!(target instanceof Element)) return "";
    const element = target.closest("button, a, .tile, [id]") || target;
    let text = element.tagName.toLowerCase();
    if (element.id) text += `#${element.id}`;
    const mark = MARKS.find((name) => element.hasAttribute(name));
    if (mark) text += `[${mark.slice(5)}=${element.getAttribute(mark)}]`;
    if (!element.id && element.classList.length) text += `.${element.classList[0]}`;
    const screen = element.closest(".app-screen");
    if (screen && screen !== element) text = `${screen.id.replace(/-screen$/, "")}>${text}`;
    return text.slice(0, 60);
  }

  // The wake guard in app.js, read by name (null before app.js has run).
  function guard() {
    try { return { w: wakingGesture ? 1 : 0, dn: downPointers.size }; } catch (_) { return {}; }
  }

  const dimElement = document.getElementById("idle-dim");
  const limitElement = document.getElementById("time-limit");
  const overlayElement = document.getElementById("overlay");

  function awake() {
    return Boolean(dimElement?.hidden !== false && limitElement?.hidden !== false);
  }

  function appState() {
    const get = (fn) => { try { return fn(); } catch (_) { return null; } };
    return {
      page: document.body?.dataset.page || null,
      dim: dimElement ? !dimElement.hidden : null,
      limit: limitElement ? !limitElement.hidden : null,
      video: overlayElement ? !overlayElement.hidden : null,
      playing: get(() => Boolean(activePlayback)),
      waking: get(() => wakingGesture),
      down: get(() => [...downPointers.keys()]),
      wakePointers: get(() => wakePointers.size),
      suppressClick: get(() => suppressWakeClick),
      tileTaps: get(() => tileTapCandidates.size),
      pendingTaps: get(() => pendingTileTaps.length),
      puzzleDrags: get(() => puzzleDrags.size),
      idleMs: get(() => Date.now() - lastInteractionAt),
      visible: document.visibilityState,
      focused: get(() => document.hasFocus()),
      held: [...held.entries()].map(([id, since]) => [id, Date.now() - since]),
    };
  }

  function markers() {
    return { lostTouchFix: typeof releaseLostTouches === "function" };
  }

  function payload(reason, extra, limit) {
    const report = {
      v: 1, device, session, bootAt, sentAt: Date.now(), reason,
      ua: navigator.userAgent,
      screen: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, o: screen.orientation?.type || null },
      shaAtBoot, markers: markers(), state: appState(), counts: { ...counts },
      events: events.slice(-SEND),
    };
    if (extra) report.extra = extra;
    if (reason === "boot" && previous) report.prev = { ...previous, events: previous.events.slice(-SEND) };
    let text = JSON.stringify(report);
    // Too big: the oldest events go first, the session before this one's
    // before this one's.
    while (text.length > limit) {
      const list = report.prev?.events.length > 20 ? report.prev.events : report.events;
      if (list.length <= 20) break;
      list.splice(0, Math.ceil(list.length / 4));
      text = JSON.stringify(report);
    }
    return text;
  }

  function send(reason, extra = null, unloading = false) {
    if (!sending) return;
    const body = payload(reason, extra, unloading ? BEACON_BYTES : MAX_BYTES);
    sentInputs = counts.inputs;
    if (unloading && navigator.sendBeacon) {
      navigator.sendBeacon(ENDPOINT, body);
      return;
    }
    fetch(ENDPOINT, { method: "POST", body, keepalive: body.length < BEACON_BYTES, headers: { "Content-Type": "text/plain" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((answer) => {
        if (answer?.sha && !shaAtBoot) {
          shaAtBoot = answer.sha;
          note("served", { sha: answer.sha.slice(0, 12) });
        }
      })
      .catch(() => {});
  }

  // Sent only when something was touched since the last report.
  function routine(reason, unloading = false) {
    if (counts.inputs === sentInputs) return;
    send(reason, null, unloading);
  }

  function raise(reason, extra) {
    const key = extra?.detector || reason;
    const at = Date.now();
    note(reason, extra);
    if ((alertsSent[key] || 0) >= MAX_SENDS_EACH || at - (lastAlertAt[key] ?? -Infinity) < ALERT_GAP_MS) return;
    lastAlertAt[key] = at;
    alertsSent[key] = (alertsSent[key] || 0) + 1;
    // Once the event that raised it has finished, so it is recorded whole.
    setTimeout(safe(() => send(reason, extra)), 0);
  }

  function save() {
    if (!changed) return;
    changed = false;
    write(STORE, JSON.stringify({ session, bootAt, savedAt: Date.now(), shaAtBoot, events: events.slice(-SEND) }));
  }

  // ---------- Input ----------

  function arrive(event, fields) {
    counts.inputs += event.type === "pointerdown" || event.type === "touchstart" || event.type === "click" ? 1 : 0;
    // How old the event is on arrival: a stale or skewed clock would fail
    // every tap's time limit.
    const age = Math.round(performance.now() - event.timeStamp);
    const entry = note(KINDS[event.type], { ...fields, ...(age ? { ag: age } : {}), tg: describe(event.target), ...guard() });
    arrived.set(event, entry);
    return entry;
  }

  // The event reached the window again: nothing stopped it.
  function through(event) {
    const entry = arrived.get(event);
    if (!entry) return;
    entry.ok = 1;
    if (event.defaultPrevented) entry.dp = 1;
    if (event.pointerType === "touch") {
      // The tile taps app.js is following, and those waiting to be played.
      try {
        entry.tc = tileTapCandidates.size;
        entry.pq = pendingTileTaps.length;
      } catch (_) { /* before app.js */ }
    }
  }

  function onPointer(event) {
    const down = event.type === "pointerdown";
    const fields = {
      id: event.pointerId,
      pt: (event.pointerType || "?").slice(0, 1),
      ...(event.isPrimary ? {} : { p2: 1 }),
      x: Math.round(event.clientX),
      y: Math.round(event.clientY),
    };
    // Contact size (broad contacts are refused) and how long it was down.
    if (down) {
      fields.cw = Math.round(event.width);
      fields.ch = Math.round(event.height);
      downStamps.set(event.pointerId, event.timeStamp);
    } else if (downStamps.has(event.pointerId)) {
      fields.du = Math.round(event.timeStamp - downStamps.get(event.pointerId));
      downStamps.delete(event.pointerId);
    }
    const entry = arrive(event, fields);
    if (down && event.pointerType === "touch") {
      pendingDowns += 1;
      lastDown = entry;
    }
  }

  function trackHeld(event) {
    const on = new Set([...event.touches].map((touch) => touch.identifier));
    for (const id of held.keys()) {
      if (!on.has(id)) {
        held.delete(id);
        heldReported.delete(id);
      }
    }
    on.forEach((id) => { if (!held.has(id)) held.set(id, Date.now()); });
  }

  function bump(name, t, why) {
    const recent = streaks[name].filter((at) => t - at <= STREAK_WITHIN_MS);
    recent.push(t);
    streaks[name] = recent;
    if (recent.length < STREAK) return;
    streaks[name] = [];
    raise("suspect", { detector: name, why });
  }

  // A lone new finger: did its pointerdown come, and did it get through?
  function checkTap(event, entry) {
    if (event.changedTouches.length !== 1 || event.touches.length !== 1) return;
    if (pendingDowns === 0) {
      bump("missing", entry.t, "a lone finger's touches bring no pointer events");
      return;
    }
    streaks.missing = [];
    if (lastDown && !lastDown.ok && awake() && entry.t - lastWakeAt > WAKE_GRACE_MS) {
      bump("swallowed", entry.t, "a lone finger's taps are swallowed with the screen awake");
    } else {
      streaks.swallowed = [];
    }
  }

  function onTouch(event) {
    const first = event.changedTouches[0];
    const fields = {
      ids: [...event.changedTouches].map((touch) => touch.identifier).join(","),
      n: event.touches.length,
      x: first ? Math.round(first.clientX) : null,
      y: first ? Math.round(first.clientY) : null,
    };
    if (event.type === "touchstart") {
      fields.pd = pendingDowns;
      if (first) {
        fields.rx = Math.round(first.radiusX);
        fields.ry = Math.round(first.radiusY);
      }
    }
    const entry = arrive(event, fields);
    trackHeld(event);
    if (event.type !== "touchstart") return;
    checkTap(event, entry);
    pendingDowns = 0;
    for (const [id, since] of held) {
      if (Date.now() - since > LONG_TOUCH_MS && !heldReported.has(id)) {
        heldReported.add(id);
        raise("suspect", { detector: "held", why: `touch ${id} has been down ${Math.round((Date.now() - since) / 1000)} s` });
      }
    }
  }

  function onClick(event) {
    arrive(event, { id: event.pointerId ?? null, d: event.detail, x: Math.round(event.clientX), y: Math.round(event.clientY) });
  }

  const CAPTURE = { capture: true, passive: true };
  const BUBBLE = { passive: true };
  ["pointerdown", "pointerup", "pointercancel"].forEach((type) => {
    window.addEventListener(type, safe(onPointer), CAPTURE);
    window.addEventListener(type, safe(through), BUBBLE);
  });
  ["touchstart", "touchend", "touchcancel"].forEach((type) => {
    window.addEventListener(type, safe(onTouch), CAPTURE);
    window.addEventListener(type, safe(through), BUBBLE);
  });
  window.addEventListener("click", safe(onClick), CAPTURE);
  window.addEventListener("click", safe(through), BUBBLE);
  window.addEventListener("pointermove", () => { counts.pointermove += 1; }, CAPTURE);
  window.addEventListener("touchmove", () => { counts.touchmove += 1; }, CAPTURE);

  // ---------- Screens and life ----------

  function watchHidden(element, name, changedTo) {
    if (!element) return;
    let shown = !element.hidden;
    new MutationObserver(safe(() => {
      if (!element.hidden === shown) return;
      shown = !element.hidden;
      note(name, { on: shown ? 1 : 0, ...guard() });
      changedTo?.(shown);
    })).observe(element, { attributes: true, attributeFilter: ["hidden"] });
  }
  watchHidden(dimElement, "dim", (shown) => {
    if (shown) routine("dim");
    else lastWakeAt = clock();
  });
  watchHidden(limitElement, "break");
  watchHidden(overlayElement, "video");
  let page = document.body?.dataset.page;
  if (document.body) {
    new MutationObserver(safe(() => {
      if (document.body.dataset.page === page) return;
      page = document.body.dataset.page;
      note("page", { to: page });
    })).observe(document.body, { attributes: true, attributeFilter: ["data-page"] });
  }

  document.addEventListener("visibilitychange", safe(() => {
    note("visible", { on: document.hidden ? 0 : 1, ...guard() });
    if (!document.hidden) return;
    save();
    routine("hidden", true);
  }));
  window.addEventListener("pagehide", safe(() => {
    note("pagehide");
    save();
  }));
  window.addEventListener("pageshow", safe((event) => note("pageshow", { back: event.persisted ? 1 : 0 })));
  window.addEventListener("blur", safe(() => note("blur", guard())));
  window.addEventListener("focus", safe(() => note("focus")));
  window.addEventListener("online", safe(() => note("online")));
  window.addEventListener("offline", safe(() => note("offline")));
  let resizedAt = -Infinity;
  window.addEventListener("resize", safe(() => {
    if (clock() - resizedAt < 1000) return;
    resizedAt = clock();
    note("resize", { w: innerWidth, h: innerHeight });
  }));
  window.addEventListener("error", safe((event) => {
    const error = {
      message: String(event.message || "").slice(0, 200),
      at: `${String(event.filename || "").split("/").pop()}:${event.lineno}:${event.colno}`,
      stack: String(event.error?.stack || "").slice(0, 600),
    };
    // Another site's script (YouTube's player) reports no details; noted only.
    if (!event.lineno && /^Script error\.?$/.test(error.message)) {
      note("error", { ...error, opaque: 1 });
      return;
    }
    raise("error", error);
  }));
  window.addEventListener("unhandledrejection", safe((event) => {
    const reason = event.reason;
    raise("error", { message: String(reason?.message || reason).slice(0, 200), stack: String(reason?.stack || "").slice(0, 600), rejection: 1 });
  }));

  // Wraps one of app.js's global functions so each call is noted first.
  function wrap(name, describeCall) {
    const original = global[name];
    if (typeof original !== "function" || original.kioskLogged) return;
    const logged = function kioskLogged(...args) {
      try { note(...describeCall(...args)); } catch (_) { /* logging only */ }
      return original.apply(this, args);
    };
    logged.kioskLogged = true;
    global[name] = logged;
  }

  // The tile taps app.js settled on (it drops them behind a video or a
  // break), and what it was asked to play: each tap that got through to a
  // tile, a pet's button or a board.
  document.addEventListener("DOMContentLoaded", safe(() => {
    wrap("commitBestTileTap", () => {
      let waiting = null;
      try { waiting = pendingTileTaps.length; } catch (_) { /* not there */ }
      return ["commit", { n: waiting, page: document.body.dataset.page, video: overlayElement?.hidden === false ? 1 : 0, brk: limitElement?.hidden === false ? 1 : 0 }];
    });
    wrap("play", (animal) => {
      const what = animal?.name || animal?.action || animal?.shape || animal?.game || "";
      return ["play", { what: `${animal?.kind || "video"}:${what}`.slice(0, 40), video: overlayElement?.hidden === false ? 1 : 0, brk: limitElement?.hidden === false ? 1 : 0 }];
    });
  }));

  note("boot", { prevSession: previous?.session || null, sending: sending ? 1 : 0 });
  setInterval(safe(() => (global.requestIdleCallback || setTimeout)(safe(save))), SAVE_EVERY_MS);
  setTimeout(safe(() => send("boot")), BOOT_REPORT_AFTER_MS);

  global.kioskLog = { events, device, session, state: appState, markers, payload, send, save, limits: { STREAK, LONG_TOUCH_MS, ALERT_GAP_MS } };
})(typeof globalThis === "undefined" ? window : globalThis);
