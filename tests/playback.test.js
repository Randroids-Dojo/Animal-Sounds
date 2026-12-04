"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function setup({ duration = 6, apiReady = true } = {}) {
  let now = 0;
  let timerId = 0;
  const timers = new Map();
  const elements = new Map();
  const node = () => ({
    tagName: "DIV",
    hidden: true,
    style: {},
    classList: { add() {}, remove() {} },
    addEventListener() {},
    appendChild() {},
    querySelector() { return { setAttribute() {} }; },
  });
  const schedule = (callback, ms, interval = 0) => {
    const id = ++timerId;
    timers.set(id, { callback, at: now + ms, interval });
    return id;
  };
  const player = {
    time: 0,
    duration,
    state: -1,
    stopCalls: 0,
    playCalls: 0,
    loads: [],
    loops: [],
    getCurrentTime() { return this.time; },
    getDuration() { return this.duration; },
    getPlayerState() { return this.state; },
    playVideo() { this.playCalls += 1; },
    stopVideo() { this.stopCalls += 1; },
    setLoop(value) { this.loops.push(value); },
    loadVideoById(videoId) {
      this.loads.push(videoId);
      this.time = 0;
      this.state = -1;
    },
    emit(state) {
      this.state = state;
      this.options.events.onStateChange({ target: this, data: state });
    },
    ready() { this.options.events.onReady({ target: this }); },
  };
  const clips = [];
  const utterances = [];
  const context = vm.createContext({
    document: {
      head: node(),
      // app.js sizes the page from the body once before loading.
      body: { dataset: { page: "animals" }, style: { setProperty() {} } },
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, node());
        return elements.get(id);
      },
      querySelectorAll: () => [],
      createElement: node,
      addEventListener() {},
    },
    window: { addEventListener() {}, innerWidth: 800, innerHeight: 1340 },
    localStorage: { getItem: () => null },
    // Leave the unrelated animal-grid initialization pending. The actual
    // playback code and its API callbacks run unchanged in this context.
    fetch: () => new Promise(() => {}),
    AlphabetCards: require("../alphabet.js"),
    LessonScenes: require("../lessons.js"),
    Jigsaw: require("../jigsaw.js"),
    performance: { now: () => now },
    requestAnimationFrame: callback => schedule(() => callback(now), 16),
    cancelAnimationFrame: id => timers.delete(id),
    SpeechSynthesisUtterance: function(text) { this.text = text; },
    speechSynthesis: { cancel() {}, speak(utterance) { utterances.push(utterance); } },
    Audio: class {
      constructor(src) { this.src = src; this.pauses = 0; this.plays = 0; clips.push(this); }
      pause() { this.pauses += 1; }
      play() { this.plays += 1; return Promise.resolve(); }
      removeAttribute(name) { if (name === "src") this.src = ""; }
      load() {}
    },
    YT: {
      Player: function (_slot, options) { player.options = options; return player; },
      PlayerState: { ENDED: 0, PLAYING: 1, BUFFERING: 3 },
    },
    setTimeout: (callback, ms) => schedule(callback, ms),
    clearTimeout: (id) => timers.delete(id),
    setInterval: (callback, ms) => schedule(callback, ms, ms),
    clearInterval: (id) => timers.delete(id),
  });
  const run = (source) => vm.runInContext(source, context);
  run(fs.readFileSync(require.resolve("../app.js"), "utf8"));
  if (apiReady) context.window.onYouTubeIframeAPIReady();

  return {
    player,
    clips,
    utterances,
    run,
    resolveApi: () => context.window.onYouTubeIframeAPIReady(),
    hidden: () => elements.get("overlay").hidden,
    open: (name = "Horse") => run(`play(${JSON.stringify({ name, videoId: name, image: "animal.svg" })})`),
    async start() {
      await this.open();
      player.ready();
      player.emit(1);
    },
    tick(ms) {
      const until = now + ms;
      while (true) {
        const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
        if (!next || next[1].at > until) break;
        const [id, timer] = next;
        now = timer.at;
        if (timer.interval) timer.at += timer.interval;
        else timers.delete(id);
        timer.callback();
      }
      now = until;
    },
  };
}

test("a normal end returns to the grid and stops the player", async () => {
  const app = setup();
  await app.start();
  app.player.emit(0);
  assert.equal(app.hidden(), true);
  assert.equal(app.player.stopCalls, 1);
});

test("a finished clip returns even when the ended callback is missing", async () => {
  const app = setup();
  await app.start();
  app.player.time = 6;
  app.tick(500);
  assert.equal(app.hidden(), true);
});

test("a short that loops without an ended event is stopped on its first rewind", async () => {
  const app = setup();
  await app.start();
  app.player.time = 5.5;
  app.tick(500);
  assert.equal(app.hidden(), false);
  app.player.time = 0.1;
  app.player.emit(1);
  app.tick(500);
  assert.equal(app.hidden(), true);
});

test("buffering and repeated playing events cannot extend the completion deadline", async () => {
  const app = setup();
  await app.start();
  for (let index = 0; index < 40 && !app.hidden(); index += 1) {
    app.player.emit(3);
    app.player.emit(1);
    app.tick(1000);
  }
  assert.equal(app.hidden(), true);
});

test("late metadata still supplies a completion deadline", async () => {
  const app = setup({ duration: 0 });
  await app.start();
  app.tick(1000);
  app.player.duration = 6;
  app.tick(500);
  app.tick(37000);
  assert.equal(app.hidden(), true);
});

test("unavailable metadata cannot leave playback open forever", async () => {
  const app = setup({ duration: 0 });
  await app.start();
  app.tick(4 * 60 * 1000);
  assert.equal(app.hidden(), true);
});

test("brief buffering preserves the full clip", async () => {
  const app = setup();
  await app.start();
  app.player.time = 2;
  app.tick(2000);
  app.player.emit(3);
  app.tick(10000);
  assert.equal(app.hidden(), false);
  app.player.emit(1);
  app.player.time = 5.5;
  app.tick(500);
  assert.equal(app.hidden(), false);
  app.player.emit(0);
  assert.equal(app.hidden(), true);
});

test("closing clears old playback timers before reusing the player", async () => {
  const app = setup();
  await app.start();
  app.tick(5000);
  app.run("closePlayer()");
  app.player.duration = 60;
  await app.open("Rabbit");
  app.player.emit(1);
  app.tick(32000);
  assert.equal(app.hidden(), false);
  app.player.emit(0);
  assert.equal(app.hidden(), true);
});

test("looping is disabled when creating and reusing the player", async () => {
  const app = setup();
  await app.start();
  assert.equal(app.player.options.playerVars.loop, 0);
  assert.equal(app.player.loops.at(-1), false);
  app.player.emit(0);
  await app.open("Rabbit");
  assert.deepEqual(app.player.loads, ["Rabbit"]);
  assert.equal(app.player.loops.at(-1), false);
});

test("a late ready event cannot restart a closed clip", async () => {
  const app = setup();
  await app.open();
  app.run("closePlayer()");
  app.player.ready();
  assert.equal(app.player.playCalls, 0);
});

test("only the latest selection starts after the API loads late", async () => {
  const app = setup({ apiReady: false });
  const first = app.open("Horse");
  app.run("closePlayer()");
  const second = app.open("Rabbit");
  app.resolveApi();
  await Promise.all([first, second]);
  assert.equal(app.player.options.videoId, "Rabbit");
  assert.deepEqual(app.player.loads, []);
});

test("closing marks the overlay closed before stopVideo emits another end", async () => {
  const app = setup();
  await app.start();
  app.player.stopVideo = () => {
    app.player.stopCalls += 1;
    if (app.player.stopCalls < 3) app.player.emit(0);
  };
  app.player.emit(0);
  assert.equal(app.player.stopCalls, 1);
});


test("every dinosaur speaks its full name without opening or creating a video", async () => {
  const app = setup({ apiReady: false });
  const dinosaurs = require("../dinosaurs.json");
  assert.ok(dinosaurs.some((dinosaur) => dinosaur.name === "Tyrannosaurus Rex"));
  for (const dinosaur of dinosaurs) {
    assert.ok(fs.existsSync(require("node:path").join(__dirname, "..", dinosaur.image)));
    await app.run(`play(${JSON.stringify(dinosaur)})`);
    const audio = `audio/${dinosaur.name.toLowerCase().replace(/\s+/g, "-")}.mp3`;
    assert.equal(app.clips.at(-1).src, audio);
    assert.ok(fs.statSync(require("node:path").join(__dirname, "..", audio)).size > 0);
    assert.equal(app.hidden(), true);
    assert.equal(app.run("activePlayback"), null);
    assert.equal(app.player.options, undefined);
  }
});

test("repeat dinosaur taps restart the recording and new names stop the old one", async () => {
  const app = setup();
  const [first, second] = require("../dinosaurs.json");
  await app.run(`play(${JSON.stringify(first)})`);
  app.clips[0].currentTime = 0.5;
  await app.run(`play(${JSON.stringify(first)})`);
  assert.equal(app.clips.length, 1);
  assert.equal(app.clips[0].plays, 2);
  assert.equal(app.clips[0].currentTime, 0);
  const pauses = app.clips[0].pauses;
  await app.run(`play(${JSON.stringify(second)})`);
  assert.ok(app.clips[0].pauses > pauses);
  assert.equal(app.clips[1].plays, 1);
});

test("a canceled recording failure cannot speak after another name or screen-time lock", async () => {
  const app = setup();
  app.run("globalThis.fallbacks = []; speakFallback = (name) => fallbacks.push(name)");
  await app.run('speak("Triceratops")');
  app.clips[0].play = () => Promise.reject(new Error("missing recording"));
  app.run('speak("Triceratops"); speak("Stegosaurus")');
  await Promise.resolve();
  assert.equal(app.run("fallbacks.length"), 0);
  app.run('speak("Triceratops"); stopPlaybackForLimit()');
  await Promise.resolve();
  assert.equal(app.run("fallbacks.length"), 0);
});

test("a finished puzzle speaks its animal's name once the chime has faded", async () => {
  const animals = require("../animals.json");
  for (const animal of animals) {
    const audio = `audio/${animal.name.toLowerCase().replace(/\s+/g, "-")}.mp3`;
    assert.ok(fs.statSync(require("node:path").join(__dirname, "..", audio)).size > 0, `${animal.name} has a recording`);
  }
  const app = setup({ apiReady: false });
  const finish = (animal) => app.run(`puzzleCompleting = false; currentPuzzle = ${JSON.stringify(animal)}; completePuzzle()`);
  finish({ name: "Guinea Pig", image: "images/guinea-pig.svg" });
  app.tick(699);
  assert.equal(app.clips.length, 0, "the chime plays alone first");
  app.tick(1);
  assert.equal(app.clips.at(-1).src, "audio/guinea-pig.mp3");
  assert.equal(app.clips.at(-1).plays, 1);

  // Leaving the puzzle, a screen-time lock, or another name cancels it.
  for (const stop of ["stopSpeech()", "stopPlaybackForLimit()", 'speak("Horse")']) {
    const before = app.clips.reduce((count, clip) => count + clip.plays, 0);
    finish({ name: "Lion", image: "images/lion.svg" });
    app.tick(300);
    app.run(stop);
    app.tick(1000);
    const lion = app.clips.find((clip) => clip.src === "audio/lion.mp3");
    assert.equal(lion?.plays ?? 0, 0, `${stop} cancels the name`);
    assert.equal(app.clips.reduce((count, clip) => count + clip.plays, 0), before + (stop.startsWith("speak") ? 1 : 0));
  }
});

test("foods start with Tomato and Potato and only speak their names", async () => {
  const app = setup({ apiReady: false });
  const foods = require("../foods.json");
  assert.deepEqual(foods.slice(0, 2).map(food => food.name), ["Tomato", "Potato"]);
  for (const food of foods) {
    assert.ok(fs.existsSync(require("node:path").join(__dirname, "..", food.image)));
    await app.run(`play(${JSON.stringify(food)})`);
    const audio = `audio/${food.name.toLowerCase().replace(/\s+/g, "-")}.mp3`;
    assert.equal(app.clips.at(-1).src, audio);
    assert.ok(fs.statSync(require("node:path").join(__dirname, "..", audio)).size > 0);
    assert.equal(app.hidden(), true);
    assert.equal(app.run("activePlayback"), null);
    assert.equal(app.player.options, undefined);
  }
});


test("alphabet cards change only after their complete phrase ends", async () => {
  const app = setup({ apiReady: false });
  const group = require("../alphabet.json")[0];
  app.run(`globalThis.entry = {kind: "alphabet", card: AlphabetCards.create(${JSON.stringify(group)}), tile: {classList: {add() {}, remove() {}}}, update() { this.updated = true; }}; globalThis.updates = 0; entry.update = () => updates++`);
  await app.run("play(entry)");
  assert.equal(app.clips[0].src, "audio/alphabet/a-alligator-us.mp3");
  assert.equal(app.run("entry.card.index"), 0);
  assert.equal(app.hidden(), true);
  assert.equal(app.player.options, undefined);
  app.clips[0].onended();
  assert.notEqual(app.run("entry.card.index"), 0);
  assert.equal(app.run("updates"), 1);
  app.clips[0].onended();
  assert.equal(app.run("updates"), 1, "duplicate ended events must not skip items");
});

test("interrupted alphabet phrases do not change cards", async () => {
  const app = setup();
  app.run(`globalThis.entry = {kind: "alphabet", card: AlphabetCards.create(${JSON.stringify(require("../alphabet.json")[0])}), tile: {classList: {add() {}, remove() {}}}, update() {}}`);
  await app.run("play(entry)");
  const ended = app.clips[0].onended;
  app.run('speak("Tomato")');
  ended();
  assert.equal(app.run("entry.card.index"), 0);
  await app.run("play(entry)");
  const stopped = app.clips[0].onended;
  app.run("stopPlaybackForLimit()");
  stopped();
  assert.equal(app.run("entry.card.index"), 0);
});

test('Y and Z fallback speech use Why and Zee with US English', async () => {
  for (const [letter, spoken] of [['Y', 'Why'], ['Z', 'Zee']]) {
    const app = setup({apiReady: false});
    const group = require('../alphabet.json').find(group => group.letter === letter);
    app.run(`globalThis.entry = {kind:'alphabet',card:AlphabetCards.create(${JSON.stringify(group)}),tile:{classList:{add(){},remove(){}}},update(){}}`);
    await app.run('play(entry)');
    app.clips[0].play = () => Promise.reject(new Error("missing recording"));
    await app.run("play(entry)");
    await Promise.resolve();
    assert.equal(app.utterances[0].text, `${spoken} is for ${group.items[0].name}`);
    assert.equal(app.utterances[0].lang, 'en-US');
  }
});

test('lesson taps animate the same card, restart, finish in five seconds and cancel on limits', async () => {
  const app = setup({apiReady: false});
  app.run('globalThis.lesson = {...LessonScenes.lessons[1],scene:document.getElementById("inline-test-art")}');
  await app.run('play(lesson)');
  assert.equal(app.clips[0].src, 'audio/lessons/wash-hands.mp3');
  assert.equal(app.player.options, undefined);
  app.tick(2000);
  assert.equal(app.run('activeLesson.scene === lesson.scene'), true);
  await app.run('play(lesson)');
  assert.ok(app.clips[0].pauses >= 1);
  app.tick(4990);
  assert.notEqual(app.run('lessonAnimation'), null);
  app.tick(30);
  assert.equal(app.run('lessonAnimation'), null);
  await app.run('play({...LessonScenes.lessons[0],scene:lesson.scene})');
  assert.equal(app.clips.at(-1).src, 'audio/lessons/chicken-wing.mp3');
  app.run('stopPlaybackForLimit()');
  app.tick(6000);
  assert.equal(app.run('activeLesson'), null);
  assert.equal(app.run('lessonAnimation'), null);
  assert.ok(app.run('lesson.scene.innerHTML.includes("<svg")'));
});

test('Alphabet Banana uses the requested pronunciation without changing its display name', async () => {
  const app = setup({apiReady: false});
  const group = require('../alphabet.json').find(group => group.letter === 'B');
  const banana = group.items.find(item => item.name === 'Banana');
  assert.equal(banana.spokenName, 'bah-NAN-uh');
  app.run(`globalThis.entry = {kind:'alphabet',card:AlphabetCards.create(${JSON.stringify({...group,items:[banana]})}),tile:{classList:{add(){},remove(){}}},update(){}}`);
  await app.run('play(entry)');
  assert.equal(app.clips[0].src, 'audio/alphabet/b-banana-us-v3.mp3');
  app.clips[0].play = () => Promise.reject(new Error('missing recording'));
  await app.run('play(entry)');
  await Promise.resolve();
  assert.equal(app.utterances[0].text, 'Bee is for bah-NAN-uh');
  assert.equal(app.run('entry.card.items[0].name'), 'Banana');
});

test('lesson animation follows audio time and stopping the lesson stops its effects', async () => {
  const app = setup({apiReady: false});
  app.run('globalThis.lesson = {...LessonScenes.lessons[0],scene:document.getElementById("inline-test-art")}');
  await app.run('play(lesson)');
  const clip=app.clips[0];
  clip.readyState=4;
  clip.paused=false;
  clip.currentTime=1;
  app.tick(6000);
  assert.notEqual(app.run('lessonAnimation'),null,'a delayed audio start must not desynchronize the animation');
  clip.currentTime=5;
  clip.ended=true;
  app.tick(32);
  assert.equal(app.run('lessonAnimation'),null);
  const pauses=clip.pauses;
  app.run('stopLesson()');
  assert.ok(clip.pauses>pauses);
});
