"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/diag.js");

const { PREFIX, MAX_BYTES, KEEP, MAX_DEVICES, TTL_S } = handler.limits;
const STORE = "https://store.example";

// A response stand-in with the status() and json() helpers Vercel adds.
function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
  };
}

// The store: answers each pipeline from `answer` and keeps every call.
function store(answer = (commands) => commands.map(() => ({ result: "OK" }))) {
  const calls = [];
  global.fetch = async (url, options) => {
    const commands = JSON.parse(options.body);
    calls.push({ url, options, commands });
    const reply = answer(commands, calls.length);
    if (reply instanceof Error) return { ok: false, status: 500, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => reply };
  };
  return calls;
}

async function post(body, method = "POST") {
  const res = response();
  await handler({ method, body }, res);
  return res;
}

const report = (fields = {}) => JSON.stringify({ v: 1, device: "k-abc123def4", session: "s1", reason: "dim", events: [], ...fields });

test.beforeEach(() => {
  process.env.KV_REST_API_URL = STORE;
  process.env.KV_REST_API_TOKEN = "token-for-tests";
  process.env.VERCEL_GIT_COMMIT_SHA = "abc123";
});

test.afterEach(() => {
  delete global.fetch;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  delete process.env.VERCEL_GIT_COMMIT_SHA;
});

test("a routine report is kept in the device's routine list, bounded and expiring", async () => {
  const calls = store((commands) => (commands[0][0] === "SISMEMBER"
    ? [{ result: 1 }, { result: 1 }]
    : commands.map(() => ({ result: 1 }))));
  const res = await post(report());
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true, sha: "abc123" });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, `${STORE}/pipeline`);
  assert.equal(calls[0].options.headers.Authorization, "Bearer token-for-tests");
  const list = `${PREFIX}:dev:k-abc123def4:routine`;
  const [add, keepSet, push, trim, expire] = calls[1].commands;
  assert.deepEqual(add, ["SADD", `${PREFIX}:devices`, "k-abc123def4"]);
  assert.deepEqual(keepSet, ["EXPIRE", `${PREFIX}:devices`, TTL_S]);
  assert.equal(push[0], "LPUSH");
  assert.equal(push[1], list);
  const entry = JSON.parse(push[2]);
  assert.equal(entry.sha, "abc123");
  assert.equal(entry.report.reason, "dim");
  assert.ok(Math.abs(entry.receivedAt - Date.now()) < 5000);
  assert.deepEqual(trim, ["LTRIM", list, 0, KEEP - 1]);
  assert.deepEqual(expire, ["EXPIRE", list, TTL_S]);
  assert.ok(list.startsWith("animal-sounds:"), "keys stay under the game's prefix in the shared store");
});

test("boots, suspected locks and errors go to the alerts list", async () => {
  for (const reason of ["boot", "suspect", "error"]) {
    const calls = store((commands) => (commands[0][0] === "SISMEMBER" ? [{ result: 0 }, { result: 0 }] : commands.map(() => ({ result: 1 }))));
    const res = await post(report({ reason }));
    assert.equal(res.statusCode, 200, reason);
    assert.equal(calls[1].commands[2][1], `${PREFIX}:dev:k-abc123def4:alerts`, reason);
  }
});

test("a beacon's text, a raw buffer and a parsed object are all read", async () => {
  for (const body of [report(), Buffer.from(report()), JSON.parse(report())]) {
    const calls = store((commands) => (commands[0][0] === "SISMEMBER" ? [{ result: 1 }, { result: 1 }] : commands.map(() => ({ result: 1 }))));
    assert.equal((await post(body)).statusCode, 200);
    assert.equal(JSON.parse(calls[1].commands[2][2]).report.device, "k-abc123def4");
  }
});

test("bad requests are refused before the store is touched", async () => {
  const calls = store();
  assert.equal((await post(report(), "GET")).statusCode, 405);
  assert.equal((await post("")).statusCode, 413);
  assert.equal((await post(undefined)).statusCode, 413);
  assert.equal((await post(`${report().slice(0, -1)},"pad":"${"x".repeat(MAX_BYTES)}"}`)).statusCode, 413);
  assert.equal((await post("{not json")).statusCode, 400);
  assert.equal((await post(report({ device: "AB" }))).statusCode, 400);
  assert.equal((await post(report({ device: "../../keys" }))).statusCode, 400);
  assert.equal((await post(report({ device: 12345678 }))).statusCode, 400);
  assert.equal((await post("null")).statusCode, 400);
  assert.equal(calls.length, 0);
});

test("without the store's settings it answers 503", async () => {
  const calls = store();
  delete process.env.KV_REST_API_TOKEN;
  assert.equal((await post(report())).statusCode, 503);
  assert.equal(calls.length, 0);
});

test("a new device past the cap is refused; a known one is still kept", async () => {
  let calls = store(() => [{ result: 0 }, { result: MAX_DEVICES }]);
  const refused = await post(report());
  assert.equal(refused.statusCode, 429);
  assert.equal(calls.length, 1, "nothing written");
  calls = store((commands) => (commands[0][0] === "SISMEMBER" ? [{ result: 1 }, { result: MAX_DEVICES }] : commands.map(() => ({ result: 1 }))));
  assert.equal((await post(report())).statusCode, 200);
  assert.equal(calls.length, 2);
});

test("a store failure answers 502 without throwing", async () => {
  store(() => new Error("down"));
  const down = await post(report());
  assert.equal(down.statusCode, 502);
  assert.match(down.body.error, /500/);
  store((commands) => commands.map(() => ({ error: "WRONGTYPE" })));
  const wrong = await post(report());
  assert.equal(wrong.statusCode, 502);
  assert.match(wrong.body.error, /WRONGTYPE/);
});
