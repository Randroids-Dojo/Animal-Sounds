"use strict";

// An animated sing-along, clocked by the recording. One finite show has
// five verses. Pick a singer for the next verse or let the band take turns.
const BarnSong = (() => {
  const { q, MOTION_GAP } = PetKit;
  const beatSeconds = 0.35; // scripts/build-barn-song.py includes one pickup beat
  const calls = { pig: "oink", sheep: "baa", cow: "moo", duck: "quack", hen: "cluck" };
  const kinds = Object.keys(calls);

  function lyrics(kind) {
    const cry = calls[kind];
    const a = kind === "pig" ? "an" : "a";
    const intro = ["Old MacDonald had a farm", 0, 1, 4, 5, 6];
    const refrain = ["E I E I O!", 0, 1, 2, 3, 4];
    return [
      [0, intro], [8, refrain],
      [15.5, ["And on his farm", 0, 0.5, 1.5, 2.5]],
      [19, ["he had a " + kind, 0, 1, 2, 3]], [24, refrain],
      [31, ["With " + a + " " + cry + " " + cry + " here", 0, 0.5, 1, 2, 3]],
      [35, ["and " + a + " " + cry + " " + cry + " there", 0, 0.5, 1, 2, 3]],
      [40, ["Here " + a + " " + cry + ", there " + a + " " + cry, 0, 0.5, 1, 2, 2.5, 3]],
      [44, ["Everywhere " + a + " " + cry + " " + cry, 0, 1.5, 2, 3]],
      [48, intro], [56, refrain],
    ];
  }

  function create(kit, call, onStop) {
    const words = kit.root.querySelector(".barn-lyrics");
    const yardLabel = kit.root.getAttribute("aria-label");
    const singer = kit.sprite("barn-singer");
    const chorus = [kit.sprite("barn-left"), kit.sprite("barn-right")];
    const icons = kinds.map((kind) => {
      const sprite = kit.sprite("barn-choice-" + kind);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "barn-touch";
      button.setAttribute("aria-label", "Sing with the " + kind);
      button.addEventListener("click", () => { kit.played(); choose(kind); });
      kit.root.append(button);
      return { kind, sprite, button };
    });
    let show = null;
    let stage;
    let beat = 0;
    let lineIndex = -1;
    let wordIndex = -1;
    let lastBeat = -1;

    function visible(on) {
      kit.root.setAttribute("aria-label", on
        ? "Old MacDonald. Tap the singer to hear its call. Choose an animal at the bottom for the next verse."
        : yardLabel);
      singer.show(on);
      chorus.forEach((part) => part.show(false));
      words.hidden = !on;
      for (const icon of icons) {
        icon.sprite.show(on);
        icon.button.hidden = !on;
      }
    }
    visible(false);

    function layout(w, h) {
      const cell = Math.min(w / 5, h * 0.234 + 12);
      const floor = h - cell;
      const s = Math.min(w / 246, floor / 317);
      stage = { x: w / 2, y: floor * 0.67, s };
      singer.size(240*s + 4, 216*s + 4, 120*s + 2, 135*s + 2);
      chorus.forEach((part) => part.size(66*s + 4, 66*s + 4));
      icons.forEach((icon, i) => {
        icon.x = w / 2 + (i - 2) * cell;
        icon.y = h - cell * 0.54;
        icon.radius = cell / 2;
        icon.sprite.size(cell * 1.24, cell * 1.24);
        Object.assign(icon.button.style, { top: (icon.y - cell / 2) + "px", left: (icon.x - cell / 2) + "px",
          width: cell + "px", height: cell + "px" });
      });
      words.style.fontSize = Math.min(w / 12, h / 8.5, 56) + "px";
      if (show) captions(true);
    }

    function captions(resize = false) {
      let i = 0;
      while (i + 1 < show.lines.length && beat >= show.lines[i+1][0]) i++;
      const [start, [text, ...offsets]] = show.lines[i];
      if (lineIndex !== i || resize) {
        lineIndex = i;
        wordIndex = -1;
        words.replaceChildren();
        words.setAttribute("aria-label", text);
        for (const word of text.split(" ")) {
          const span = document.createElement("span");
          span.textContent = word;
          words.append(span);
        }
        // One measurement when a new line arrives. No layout on each beat.
        words.style.transform = "none";
        const fit = Math.min(1, (kit.width - 10) / words.offsetWidth);
        words.style.transform = "translateX(-50%) scale(" + fit + ")";
      }
      let word = 0;
      while (word + 1 < offsets.length && beat >= start + offsets[word + 1]) word++;
      if (word === wordIndex) return;
      words.children[wordIndex]?.classList.remove("sung");
      words.children[word].classList.add("sung");
      wordIndex = word;
    }

    function changeVerse() {
      beat = -1;
      lineIndex = -1;
      lastBeat = -1;
      show.lines = lyrics(show.kind);
      show.waiting = kit.clock;
      show.elapsed = 0;
      show.bump = -2;
      captions();
      kit.note("verse " + show.kind);
      const audio = show.audio;
      audio.src = "audio/barn/" + show.kind + ".mp3";
      audio.volume = 0.82;
      const attempt = ++show.attempt;
      audio.play().catch(() => {
        // A fast skip or a tab switch can reject the previous play().
        if (show?.audio === audio && show.attempt === attempt) unavailable();
      });
    }

    function start(kind) {
      kit.button("song").querySelector("span").textContent = "Old MacDonald";
      kit.button("song").setAttribute("aria-label", "Sing Old MacDonald");
      show = { kind, verse: 1, queued: null, attempt: 0, audio: new Audio() };
      visible(true);
      changeVerse();
    }

    function choose(kind) {
      if (!show) return;
      call(kind, true);
      if (kind === show.kind) show.bump = kit.clock;
      else {
        show.queued = kind;
        kit.note("queue " + kind);
      }
      const icon = icons.find((one) => one.kind === kind);
      note(icon.x, icon.y, icon.radius * 0.74);
    }

    function next() {
      if (!show) return;
      if (show.verse >= kinds.length && !show.queued) {
        stop();
        return;
      }
      show.verse++;
      show.kind = show.queued || kinds[(kinds.indexOf(show.kind) + 1) % kinds.length];
      show.queued = null;
      kit.played();
      changeVerse();
      kit.repaint();
    }

    function stop() {
      if (!show) return;
      const { audio } = show;
      show = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      visible(false);
      onStop();
      kit.note("song stopped");
    }

    function unavailable() {
      kit.note("song unavailable");
      stop();
      const button = kit.button("song");
      const label = button.querySelector("span");
      label.textContent = "Try again";
      button.setAttribute("aria-label", "Try Old MacDonald again");
    }

    function note(x, y, size) {
      if (kit.reducedMotion()) return;
      kit.float("barn-note", x, y, { size, rise: size * 2, drift: size * (Math.random() - 0.5), ms: 810 });
    }

    function update() {
      const audio = show.audio;
      if (audio.ended) {
        next();
        return;
      }
      if (audio.currentTime > show.elapsed) show.waiting = kit.clock;
      show.elapsed = audio.currentTime;
      if (audio.error || kit.clock - show.waiting > 8) {
        unavailable();
        return;
      }
      beat = audio.currentTime / beatSeconds - 1;
      captions();
      const n = Math.floor(beat);
      if (n !== lastBeat && n >= 0) {
        lastBeat = n;
        const { x, y, s } = stage;
        if (n < 31 || n >= 48) note(x + (n % 2 ? 87 : -87) * s, y - 37 * s, 25 * s);
      }
    }

    // Two little backing singers pop up on "here" and "there", trading
    // the animal calls. Their own small drawings can be reused each beat.
    function singBack(x, y, s, reduced) {
      chorus.forEach((part, i) => {
        const here = beat >= (i ? 36 : 32) && beat < 48;
        part.show(here);
        if (!here) return;
        const answering = (beat < 40 ? beat < 35 : Math.floor(beat / 2) % 2 === 0) === (i === 0);
        const mouth = answering && beat % 1 < 0.65;
        const side = i ? 1 : -1;
        const hop = reduced || !answering ? 0 : Math.sin(beat * Math.PI) ** 2;
        part.draw(show.kind + mouth, (c) => {
          c.scale(s, s);
          PetArt.oval(c, 0, 0, 29, 29, mouth ? "#FFE06D" : "#FFFAE5", 2.5);
          const facing = ["hen", "sheep"].includes(show.kind) ? side : -side;
          c.scale(facing * 0.28, 0.28);
          BarnArt.animal(c, { kind: show.kind, baby: true, mouth, hop: 0, tilt: 0, dip: 0, swing: 0, sway: 0 });
        });
        part.place(x + side * 87 * s, y - (81 + 9 * hop) * s, 2);
      });
    }

    function render() {
      const { x, y, s } = stage;
      const reduced = kit.reducedMotion();
      singBack(x, y, s, reduced);
      const bounce = Math.max(0, Math.sin(beat * Math.PI)) ** 2;
      const jump = Math.max(0, 1 - (kit.clock - show.bump) / 0.4);
      const hop = reduced ? 0 : Math.max(jump, bounce * (beat >= 31 && beat < 48 ? 1 : 0.51));
      const sway = reduced ? 0 : Math.sin(beat * Math.PI);
      const blink = beat % 8 > 6.1 && beat % 8 < 6.5;
      const mouth = jump > 0.45 || (beat >= 0 && beat < 62.5 && beat % 1 < 0.67 && beat % 8 < 7.2);
      const quick = [show.kind, mouth, blink].join("/");
      singer.draw([quick, q(hop, 15), q(sway, 12)].join("/"), (c) => {
        c.scale(s, s);
        BarnArt.animal(c, { kind: show.kind, mouth, blink, hop, dip: 0, tilt: sway * 0.12, swing: sway, sway });
      }, MOTION_GAP, quick);
      singer.place(x, y, 3);
      for (const icon of icons) {
        const selected = show.kind === icon.kind;
        const queued = show.queued === icon.kind;
        icon.sprite.draw([selected, queued].join("/"), (c) => {
          icon.button.setAttribute("aria-pressed", String(queued));
          const scale = icon.radius / 58;
          c.scale(scale, scale);
          BarnArt.medallion(c, icon.kind, selected, queued);
        });
        icon.sprite.place(icon.x, icon.y - (queued ? icon.radius * 0.15 : 0), 4);
      }
    }

    function hit(x, y) {
      for (const a of icons) {
        if (Math.abs(a.x - x) <= a.radius && Math.abs(a.y - y) <= a.radius * 1.23) return { id: "choose", kind: a.kind };
      }
      return { id: "sing", kind: show.kind };
    }

    return {
      get active() { return Boolean(show); },
      start, stop, next, update, render, layout, hit,
      tap: (target) => { if (target?.kind) choose(target.kind); },
      paint: (c, w, h) => BarnArt.stage(c, w, h, stage, show.verse - 1),
      debug: () => show && ({
        kind: show.kind, queued: show.queued, verse: show.verse, time: show.audio.currentTime,
        line: lineIndex, word: wordIndex, playing: !show.audio.paused, icons: icons.map(({ x, y, kind }) => ({ x, y, kind })),
      }),
    };
  }

  return { create };
})();
