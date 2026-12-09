"use strict";

// Kiosk black-box reports (see kiosk-log.js), kept in the shared Upstash
// store under the animal-sounds: prefix. A device's alerts (a suspected
// lock, an error, the boot after a restart with the session before it) and
// its routine reports (the app dimming, the screen going off) are kept
// apart, so routine ones never push an alert out. Everything is bounded:
// the shared store holds other games too.
const PREFIX = "animal-sounds:diag:v1";
const MAX_BYTES = 96 * 1024;
const KEEP = 25;
const MAX_DEVICES = 8;
const TTL_S = 30 * 24 * 3600;
const ALERTS = new Set(["boot", "suspect", "error"]);

async function redis(commands) {
  const response = await fetch(`${process.env.KV_REST_API_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!response.ok) throw new Error(`store answered ${response.status}`);
  const results = await response.json();
  const failed = results.find((one) => one.error);
  if (failed) throw new Error(`store: ${failed.error}`);
  return results.map((one) => one.result);
}

function bodyText(body) {
  if (typeof body === "string") return body;
  if (Buffer.isBuffer(body)) return body.toString("utf8");
  if (body && typeof body === "object") return JSON.stringify(body);
  return "";
}

async function handler(req, res) {
  const send = (status, value) => res.status(status).json(value);
  if (req.method !== "POST") return send(405, { error: "POST only" });
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) return send(503, { error: "no store" });
  const text = bodyText(req.body);
  if (!text || text.length > MAX_BYTES) return send(413, { error: "empty or too big" });
  let report;
  try {
    report = JSON.parse(text);
  } catch (_) {
    return send(400, { error: "not JSON" });
  }
  const device = report?.device;
  if (typeof device !== "string" || !/^[a-z0-9-]{6,64}$/.test(device)) return send(400, { error: "bad device" });
  const kind = ALERTS.has(report.reason) ? "alerts" : "routine";
  const devices = `${PREFIX}:devices`;
  const list = `${PREFIX}:dev:${device}:${kind}`;
  const sha = process.env.VERCEL_GIT_COMMIT_SHA || null;
  try {
    const [member, count] = await redis([["SISMEMBER", devices, device], ["SCARD", devices]]);
    if (!member && count >= MAX_DEVICES) return send(429, { error: "too many devices", sha });
    const entry = JSON.stringify({ receivedAt: Date.now(), sha, report });
    await redis([
      ["SADD", devices, device],
      ["EXPIRE", devices, TTL_S],
      ["LPUSH", list, entry],
      ["LTRIM", list, 0, KEEP - 1],
      ["EXPIRE", list, TTL_S],
    ]);
  } catch (error) {
    return send(502, { error: String(error.message || error).slice(0, 120), sha });
  }
  return send(200, { ok: true, sha });
}

module.exports = handler;
module.exports.limits = { PREFIX, MAX_BYTES, KEEP, MAX_DEVICES, TTL_S };
