"use strict";

// Tap a pet to hear a short line about how it is doing, like fish-talk.js.
// scripts/build-pet-voice.py records these lines in Randy's voice
// in each pet's folder under audio/.
//
// Needs come every other tap, so the child hears them often; in between come
// a need just seen to, how happy it is, its age or size (sharing one turn),
// or a hello. Each fact takes its turn, and each fact's lines are all used
// before any repeats, so no line comes twice in a row. The games count with
// the goldfish's recordings and share its "New high score!".
(function exposePetTalk(globalScope) {
  const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];

  // Lines for one pet. subject: "The puppy is"; born: its first-day line.
  function lines(kind, subject, born, own) {
    const line = (id, text) => ({ id, text, audio: `audio/${kind}/${id}.mp3` });
    const built = Object.fromEntries(Object.entries(own).map(([key, texts]) => [key, texts.map((text, index) => line(`${key}-${index + 1}`, text))]));
    built.age = [
      line("age-today", born),
      ...NUMBERS.slice(0, 6).map((word, index) => line(`age-${index + 1}-day`, `${subject} ${word} ${index ? "days" : "day"} old.`)),
      ...NUMBERS.slice(0, 3).map((word, index) => line(`age-${index + 1}-week`, `${subject} ${word} ${index ? "weeks" : "week"} old.`)),
      ...NUMBERS.slice(0, 11).map((word, index) => line(`age-${index + 1}-month`, `${subject} ${word} ${index ? "months" : "month"} old.`)),
      ...NUMBERS.slice(0, 5).map((word, index) => line(`age-${index + 1}-year`, `${subject} ${word} ${index ? "years" : "year"} old!`)),
      line("age-many-years", `${subject} more than five years old!`),
    ];
    built.game = { start: line("game-start", own.gameStart[0]), end: line("game-end", own.gameEnd[0]) };
    delete built.gameStart;
    delete built.gameEnd;
    return built;
  }

  const LINES = {
    horse: lines("horse", "The horse is", "The horse came home today!", {
      hungry: ["The horse is hungry!", "Let's feed the horse a carrot!", "The horse wants a carrot!"],
      thirsty: ["The horse is thirsty. Tap the water!"],
      drank: ["What a nice cool drink!"],
      dusty: ["The horse is dusty.", "Let's brush the horse!"],
      playful: ["Let's go for a ride!", "The horse wants to play!"],
      ate: ["Crunch, crunch! What a yummy carrot!", "The horse has a full tummy."],
      brushed: ["What a shiny coat!", "The horse loves being brushed."],
      rode: ["That was a fun ride!"],
      happy: ["The horse is happy!", "Look at that long, fluffy tail!"],
      baby: ["A baby horse is called a foal."],
      growing: ["The horse is growing!"],
      grown: ["The horse is all grown up!"],
      hello: ["Hello, horse!", "Look at those little ears!"],
      curious: ["Ears forward! The horse is curious."],
      relaxed: ["Look at those floppy ears. The horse is resting."],
      listening: ["One ear back! The horse is listening to the rider."],
      pooped: ["Oops! The horse made a poop!"],
      cover: ["Cover the poop with shavings!"],
      scoop: ["Now scoop it up!"],
      tidy: ["The stall is all clean!"],
      gameStart: ["Ride to the stars!"],
      gameEnd: ["What a great ride!"],
    }),
    puppy: lines("puppy", "The puppy is", "The puppy was born today!", {
      hungry: ["The puppy is hungry!", "Time to feed the puppy!", "The puppy wants some food."],
      muddy: ["The puppy is all muddy!", "Bath time for the puppy!", "Muddy paws! The puppy needs a bath."],
      playful: ["The puppy wants to play!", "Let's play with the puppy!", "Throw the ball for the puppy!"],
      ate: ["Yum! The puppy just ate.", "The puppy has a full tummy."],
      clean: ["The puppy is nice and clean!", "Splish, splash! What a clean puppy."],
      happy: ["The puppy is happy!", "The puppy loves you!", "Look at the puppy wag its tail!"],
      baby: ["The puppy is a little baby."],
      growing: ["The puppy is growing!"],
      grown: ["The puppy is all grown up!"],
      hello: ["The puppy says woof!", "Hello, puppy!", "Good puppy!"],
      // Said as it poops, and about the poop in the yard, in the scooper,
      // and all cleaned up.
      pooped: ["Uh oh! The puppy made a poop!", "Oops! The puppy pooped!"],
      poopy: ["Scoop up the poop!", "There's poop in the yard!", "Let's clean up the poop!"],
      trash: ["Put the poop in the trash!", "Now put it in the trash can!"],
      tidy: ["The yard is all clean!", "Good job cleaning up!"],
      gameStart: ["Tap the bone!"],
      gameEnd: ["Great digging!"],
    }),
    turtle: lines("turtle", "The turtle is", "The turtle hatched today!", {
      hungry: ["The turtle is hungry!", "Time to feed the turtle!", "The turtle wants some lettuce."],
      chilly: ["The turtle is chilly.", "The turtle wants some sun!", "Let's bring out the sun!"],
      mossy: ["The turtle's shell is mossy.", "Rub the turtle's shell to clean it!"],
      ate: ["Yum! The turtle just ate.", "Crunch, crunch! Yummy lettuce."],
      warm: ["The turtle is nice and warm.", "The turtle loves the sunshine."],
      shiny: ["What a shiny shell!"],
      happy: ["The turtle is happy!", "Slow and steady!"],
      baby: ["The turtle is a little baby."],
      growing: ["The turtle is growing!"],
      grown: ["The turtle is all grown up!"],
      hello: ["Hello, turtle!", "Look at the turtle!", "Peekaboo, turtle!"],
      gameStart: ["Tap the fly!"],
      gameEnd: ["Great catching!"],
    }),
    kittens: lines("kittens", "The kittens are", "The kittens were born today!", {
      hungry: ["The mother cat is hungry!", "Time to feed the mother cat!", "The mother cat wants some food."],
      playful: ["The kittens want to play!", "Let's play with the kittens!", "Roll the yarn for the kittens!"],
      fluffy: ["The mother cat's fur is fluffy.", "Stroke the mother cat to brush her fur!"],
      ate: ["Yum! The mother cat just ate.", "Now there is lots of milk for the kittens."],
      played: ["The kittens had fun!"],
      brushed: ["The mother cat's fur is so soft!"],
      happy: ["The kittens are happy!", "The mother cat loves her kittens.", "Listen to the mother cat purr!"],
      baby: ["The kittens are little babies."],
      growing: ["The kittens are growing!"],
      grown: ["The kittens are all grown up!"],
      hello: ["The kittens say meow!", "Hello, kittens!", "Three little kittens!"],
      gameStart: ["Tap the kitten!"],
      gameEnd: ["Great finding!"],
    }),
  };

  // Each need's line when it shows, and when it was just seen to.
  const NEED_FACTS = {
    horse: { hunger: ["hungry", "ate"], thirst: ["thirsty", "drank"], coat: ["dusty", "brushed"], play: ["playful", "rode"] },
    puppy: { hunger: ["hungry", "ate"], mud: ["muddy", "clean"], play: ["playful", null] },
    turtle: { hunger: ["hungry", "ate"], chill: ["chilly", "warm"], moss: ["mossy", "shiny"] },
    kittens: { hunger: ["hungry", "ate"], play: ["playful", "played"], fluff: ["fluffy", "brushed"] },
  };

  // After the pet's needs, suggest the next step of cleanup.
  const POOP_FACTS = {
    puppy: { poops: "poopy", scooped: "trash", cleaned: "tidy" },
    horse: { poops: "cover", covered: "scoop", cleaned: "tidy" },
  };

  // The games count with the goldfish's recordings.
  const COUNT = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
    "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
  const SHARED = {
    count: COUNT.map((word, index) => ({ id: `count-${index + 1}`, text: `${word}!`, audio: `audio/fish/count-${index + 1}.mp3` })),
    best: { id: "rings-best", text: "New high score!", audio: "audio/fish/rings-best.mp3" },
  };

  function game(kind) {
    return { ...LINES[kind].game, count: SHARED.count, best: SHARED.best };
  }

  // The one age line that fits, in days, then weeks, months and years.
  function ageLine(kind, days) {
    const find = (id) => LINES[kind].age.find((entry) => entry.id === id);
    if (days < 1) return find("age-today");
    if (days < 7) return find(`age-${days}-day`);
    if (days < 28) return find(`age-${Math.floor(days / 7)}-week`);
    if (days < 365) return find(`age-${Math.max(1, Math.min(11, Math.floor(days / 30.44)))}-month`);
    const years = Math.max(1, Math.floor(days / 365.25));
    return find(years > 5 ? "age-many-years" : `age-${years}-year`);
  }

  // The facts true right now, as { key, lines }, needs first, from
  // PetCare.looks() and PetCare's order.
  function facts(kind, look, order) {
    const own = LINES[kind];
    const status = order.filter((name) => look.shows[name]).map((name) => NEED_FACTS[kind][name][0]);
    const about = order
      .filter((name) => look.just[name] && !look.shows[name] && NEED_FACTS[kind][name][1])
      .map((name) => NEED_FACTS[kind][name][1]);
    const poop = POOP_FACTS[kind];
    if (poop) {
      if (poop.covered && look.covered) status.push(poop.covered);
      else if (look.poops > 0) status.push(poop.poops);
      if (poop.scooped && look.scooped > 0) status.push(poop.scooped);
      if (look.cleaned) about.push(poop.cleaned);
    }
    if (!status.length) about.push("happy");
    const self = { key: "self", lines: [ageLine(kind, look.ageDays), own[look.stage][0]] };
    return {
      status: status.map((key) => ({ key, lines: own[key] })),
      about: [...about.map((key) => ({ key, lines: own[key] })), self, { key: "hello", lines: own.hello }],
    };
  }

  function createTalker(random = Math.random) {
    return { taps: 0, statusTurn: 0, aboutTurn: 0, bags: new Map(), last: null, random };
  }

  // The fact's next line: a shuffled bag, refilled when empty, never
  // starting with this fact's last line or the line just said.
  function draw(talker, fact) {
    let bag = talker.bags.get(fact.key);
    const ids = fact.lines.map((entry) => entry.id).join(" ");
    if (!bag || !bag.order.length || bag.ids !== ids) {
      const order = [...fact.lines.keys()];
      for (let index = order.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(talker.random() * (index + 1));
        [order[index], order[swap]] = [order[swap], order[index]];
      }
      const recent = [bag?.last, talker.last];
      if (order.length > 1 && recent.includes(fact.lines[order[0]].id)) order.push(order.shift());
      bag = { ids, order, last: bag?.last };
      talker.bags.set(fact.key, bag);
    }
    const chosen = fact.lines[bag.order.shift()];
    bag.last = chosen.id;
    return chosen;
  }

  // The next thing to say, from facts(). Needs every other tap when any show.
  function next(talker, { status, about }) {
    const statusTurn = status.length && talker.taps % 2 === 0;
    talker.taps += 1;
    let pool = statusTurn ? status : about;
    let turn = statusTurn ? "statusTurn" : "aboutTurn";
    let fact = pool[talker[turn] % pool.length];
    // A fact whose only line was just said gives way to the next fact.
    if (fact.lines.length === 1 && fact.lines[0].id === talker.last) {
      talker[turn] += 1;
      fact = pool[talker[turn] % pool.length];
      if (fact.lines.length === 1 && fact.lines[0].id === talker.last) {
        pool = statusTurn ? about : status.length ? status : about;
        turn = statusTurn ? "aboutTurn" : "statusTurn";
        fact = pool[talker[turn] % pool.length];
      }
    }
    talker[turn] += 1;
    const chosen = draw(talker, fact);
    talker.last = chosen.id;
    return { ...chosen, fact: fact.key };
  }

  // Every line one pet has (its own recordings only), or every pet's.
  function all(kind = null) {
    const kinds = kind ? [kind] : Object.keys(LINES);
    return kinds.flatMap((name) => {
      const { game: own, ...rest } = LINES[name];
      return [...Object.values(rest).flat(), own.start, own.end];
    });
  }

  const api = { LINES, NEED_FACTS, POOP_FACTS, SHARED, game, ageLine, facts, createTalker, next, all };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalScope.PetTalk = api;
})(typeof globalThis === "undefined" ? window : globalThis);
