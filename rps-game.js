"use strict";

// The Rock, Paper, Scissors tab's rules, kept free of the page so node can
// test them: which shape beats which, a match won by the first to win two
// rounds (two out of three; a round where both show the same shape does not
// count and is played again), the wins counted over every match, how a
// save is checked before it is trusted, and the lines said in Randy's
// voice. rps-board.js draws the hands and runs each round; app.js routes
// taps and sounds to it.
const RpsGame = (() => {
  const VERSION = 1;
  const SHAPES = ["rock", "paper", "scissors"];
  // Each shape beats the one it names: rock blunts scissors, paper wraps
  // rock, scissors cut paper.
  const BEATS = { rock: "scissors", paper: "rock", scissors: "paper" };
  const NAMES = { rock: "Rock", paper: "Paper", scissors: "Scissors" };
  // Rounds a side must win to take the match: two out of three.
  const TO_WIN = 2;

  // Said in Randy's voice (scripts/build-rps-voice.py records them into
  // audio/rps/). The count is said a word to a beat as the fists shake.
  const LINES = [
    { id: "rock", text: "Rock!" },
    { id: "paper", text: "Paper!" },
    { id: "scissors", text: "Scissors!" },
    { id: "shoot", text: "Shoot!" },
    { id: "you-win", text: "You win!" },
    { id: "i-win", text: "I win!" },
    { id: "same", text: "Same! Go again!" },
    { id: "you-won", text: "You won the game!" },
    { id: "i-won", text: "I won the game!" },
    { id: "rock-beats-scissors", text: "Rock beats scissors!" },
    { id: "paper-covers-rock", text: "Paper covers rock!" },
    { id: "scissors-cut-paper", text: "Scissors cut paper!" },
  ].map((line) => ({ ...line, audio: `audio/rps/${line.id}.mp3` }));
  // The four words of the count, one to each shake of the fists.
  const COUNT = ["rock", "paper", "scissors", "shoot"];
  // How a round was won, by the winning shape: said first, then who won
  // ("You win!", "I win!", or the game's line).
  const HOW = { rock: "rock-beats-scissors", paper: "paper-covers-rock", scissors: "scissors-cut-paper" };

  const isShape = (shape) => SHAPES.includes(shape);

  // "you", "me" (the other hand), or "same".
  function outcome(you, me) {
    if (!isShape(you) || !isShape(me)) throw new Error(`Not a shape: ${you} or ${me}`);
    if (you === me) return "same";
    return BEATS[you] === me ? "you" : "me";
  }

  // The other hand's shape, from a random number in [0, 1).
  function pick(random = Math.random) {
    const value = random();
    const index = Math.min(SHAPES.length - 1, Math.max(0, Math.floor(value * SHAPES.length)));
    return SHAPES[Number.isFinite(index) ? index : 0];
  }

  function fresh() {
    return { version: VERSION, match: { you: 0, me: 0 }, totals: { you: 0, me: 0 } };
  }

  // One round. Returns the new state (the old one is left as it was), who
  // won the round, and, when it ended the match, who won that. A finished
  // match is counted in the totals and the next round starts a new one.
  function play(state, you, me) {
    const result = outcome(you, me);
    const next = { version: VERSION, match: { ...state.match }, totals: { ...state.totals } };
    let winner = null;
    if (result !== "same") {
      next.match[result] += 1;
      if (next.match[result] >= TO_WIN) {
        winner = result;
        next.totals[result] += 1;
      }
    }
    return { state: next, round: result, winner, score: { ...next.match } };
  }

  // After a match is won, the round stars clear for the next one.
  function newMatch(state) {
    return { version: VERSION, match: { you: 0, me: 0 }, totals: { ...state.totals } };
  }

  const count = (value) => (Number.isInteger(value) && value >= 0 && value < 1e6 ? value : 0);

  // A save is trusted only as far as it checks out; anything else starts
  // fresh. Only the totals are kept: a match left half played starts over.
  function load(saved) {
    const state = fresh();
    if (!saved || typeof saved !== "object" || saved.version !== VERSION) return state;
    const totals = saved.totals;
    if (totals && typeof totals === "object") {
      state.totals.you = count(totals.you);
      state.totals.me = count(totals.me);
    }
    return state;
  }

  function serialize(state) {
    return { version: VERSION, totals: { you: count(state.totals.you), me: count(state.totals.me) } };
  }

  return { VERSION, SHAPES, BEATS, NAMES, TO_WIN, LINES, COUNT, HOW, outcome, pick, fresh, play, newMatch, load, serialize };
})();
if (typeof module !== "undefined") module.exports = RpsGame;
