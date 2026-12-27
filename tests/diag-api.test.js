"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/diag.js");

test("every report is refused and the store is never touched", async () => {
  process.env.KV_REST_API_URL = "https://store.example";
  process.env.KV_REST_API_TOKEN = "token-for-tests";
  let calls = 0;
  const realFetch = global.fetch;
  global.fetch = async () => { calls += 1; throw new Error("the store was called"); };
  try {
    const old = JSON.stringify({ v: 1, device: "k-abc123def4", session: "s1", reason: "boot", events: [] });
    for (const [method, body] of [["POST", old], ["POST", JSON.parse(old)], ["POST", ""], ["GET", undefined]]) {
      const res = {
        status(code) { this.statusCode = code; return this; },
        json(value) { this.body = value; return this; },
      };
      await handler({ method, body }, res);
      assert.equal(res.statusCode, 410);
      assert.deepEqual(res.body, { error: "the log is off" });
    }
    assert.equal(calls, 0);
  } finally {
    global.fetch = realFetch;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
  }
});
