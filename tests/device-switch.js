// Tab-switch delay on a real device, as a child feels it: from a real tap's
// finger lift to the frame that shows the new page, timed by the browser
// itself (Event Timing, the measure behind INP). Synthetic clicks are not
// timed by the browser, so a harness taps for real:
// 1. Load the app, wait a few seconds, run this file in the page.
// 2. For i from 0 to deviceSwitch.steps.length - 1: evaluate
//    deviceSwitch.spot(i), which returns { x, y, dpr } in CSS pixels (device
//    pixels are x * dpr, y * dpr, from the WebView's top left); tap there
//    (down, about 80 ms, up); wait deviceSwitch.waitMs.
// 3. Evaluate JSON.stringify(deviceSwitch.results()).
// Each step reports the page shown after it, the slowest event of its tap
// (Event Timing durations are rounded to 8 ms, and taps under 16 ms are not
// reported, shown as 16), and the click's split: input delay, the app's own
// handling, and the wait from there to the frame. Two rounds: first visits,
// then the same taps again.
(() => {
  "use strict";
  const ROUND = [
    "page:dinosaurs", "page:foods", "page:alphabet", "page:words", "page:lessons", "page:animals",
    "group:games", "page:house", "page:puzzle", "group:pets", "page:turtle", "page:puppy", "page:kittens", "page:horse", "page:barn", "page:fish",
    "group:learn", "group:games", "group:pets", "group:learn",
  ];
  const steps = [...ROUND, ...ROUND];
  const marks = [];
  const entries = [];
  const shown = [];
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        entries.push({
          name: entry.name, id: entry.interactionId, start: entry.startTime, duration: entry.duration,
          processingStart: entry.processingStart, processingEnd: entry.processingEnd,
        });
      }
    }).observe({ type: "event", durationThreshold: 16, buffered: true });
  } catch (_) { /* no Event Timing: results say so */ }
  const keepAwake = setInterval(() => { try { recordInteraction(); } catch (_) { /* not ready */ } }, 1000);

  function spot(index) {
    try { recordInteraction(); } catch (_) { /* not ready */ }
    if (index > 0) shown[index - 1] = document.body.dataset.page;
    marks[index] = performance.now();
    const [kind, name] = steps[index].split(":");
    const box = document.querySelector(`[data-${kind}-target="${name}"]`).getBoundingClientRect();
    return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2), dpr: devicePixelRatio };
  }

  function results() {
    clearInterval(keepAwake);
    shown[steps.length - 1] = document.body.dataset.page;
    const round = (value) => Math.round(value);
    const out = steps.map((step, index) => {
      const from = marks[index] ?? Infinity;
      const to = marks[index + 1] ?? Infinity;
      const mine = entries.filter((entry) => entry.start >= from && entry.start < to);
      const click = mine.find((entry) => entry.name === "click");
      return {
        step,
        round: index < ROUND.length ? 1 : 2,
        shown: shown[index],
        worstMs: mine.length ? Math.max(...mine.map((entry) => entry.duration)) : 16,
        click: click ? {
          inputDelay: round(click.processingStart - click.start),
          handling: round(click.processingEnd - click.processingStart),
          toFrame: round(click.start + click.duration - click.processingEnd),
        } : null,
      };
    });
    return {
      userAgent: navigator.userAgent,
      screen: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      eventTiming: typeof PerformanceEventTiming !== "undefined",
      steps: out,
    };
  }

  window.deviceSwitch = { steps, spot, results, waitMs: 1600 };
})();
