#!/usr/bin/env node
// Reads the kiosk black-box reports (kiosk-log.js, api/diag.js) from the
// shared Upstash store.
//
//   vercel env pull .env.diag --environment=production   (once; .env* is ignored by git)
//   node scripts/read-diag.mjs                      every device, newest reports
//   node scripts/read-diag.mjs <device>             its alerts and routine reports, as timelines
//   node scripts/read-diag.mjs <device> --alerts    only alerts (boots, suspected locks, errors)
//   node scripts/read-diag.mjs <device> --last 3    the newest 3 of each
//   node scripts/read-diag.mjs <device> --json      the raw reports
//   node scripts/read-diag.mjs --delete <device>    forget a device (a test one)
//
// Options: --env <file> (default .env.diag, or DIAG_ENV). Credentials are
// read from that file or the environment and are never printed.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PREFIX = "animal-sounds:diag:v1";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  if (at < 0) return null;
  const [, value] = args.splice(at, 2);
  return value ?? "";
};
const flag = (name) => {
  const at = args.indexOf(name);
  if (at >= 0) args.splice(at, 1);
  return at >= 0;
};

const envFile = option("--env") || process.env.DIAG_ENV || path.join(root, ".env.diag");
const toDelete = option("--delete");
const last = Number(option("--last")) || 25;
const json = flag("--json");
const onlyAlerts = flag("--alerts");
const onlyRoutine = flag("--routine");
const device = args[0] || null;

function loadEnv(file) {
  if (!fs.existsSync(file)) return {};
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

const env = { ...loadEnv(envFile), ...process.env };
const url = env.KV_REST_API_URL;
const token = toDelete ? env.KV_REST_API_TOKEN : env.KV_REST_API_READ_ONLY_TOKEN || env.KV_REST_API_TOKEN;
if (!url || !token) {
  console.error(`No store settings: KV_REST_API_URL and ${toDelete ? "KV_REST_API_TOKEN" : "KV_REST_API_READ_ONLY_TOKEN or KV_REST_API_TOKEN"} are needed, in ${envFile} or the environment.`);
  console.error("Get them with: vercel env pull .env.diag --environment=production");
  process.exit(2);
}

async function redis(commands) {
  const response = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!response.ok) throw new Error(`store answered ${response.status}`);
  const results = await response.json();
  const failed = results.find((one) => one.error);
  if (failed) throw new Error(`store: ${failed.error}`);
  return results.map((one) => one.result);
}

const listKey = (id, kind) => `${PREFIX}:dev:${id}:${kind}`;
const pad = (value, width) => String(value).padEnd(width);
const clock = (ms) => {
  const date = new Date(ms);
  const two = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3, "0")}`;
};
const time = (ms) => clock(ms).slice(11);
const shortUa = (ua = "") => (ua.match(/Android [\d.]+|iPhone OS [\d_]+|Mac OS X [\d_]+|Windows NT [\d.]+/)?.[0] || "?")
  + " " + (ua.match(/Chrome\/[\d]+/)?.[0] || "") + (/; wv\)/.test(ua) ? " WebView" : "");

// One event as a line, with what to look for called out.
function eventLine(entry, bootAt) {
  const { t, k, ...rest } = entry;
  const at = bootAt ? time(bootAt + t) : `+${(t / 1000).toFixed(3)}s`;
  const notes = [];
  const where = (rest.x ?? null) === null ? "" : `(${rest.x},${rest.y})`;
  const guard = rest.w === undefined ? "" : `waking=${rest.w} down=${rest.dn}`;
  let text;
  if (["pd", "pu", "pc"].includes(k)) {
    if (!rest.ok) notes.push(k === "pd" ? "SWALLOWED" : "stopped");
    if (rest.dp) notes.push("default prevented");
    const extra = [
      rest.tc !== undefined ? `followed=${rest.tc}` : "",
      rest.pq !== undefined ? `queued=${rest.pq}` : "",
      rest.cw !== undefined ? `size=${rest.cw}x${rest.ch}` : "",
      rest.du !== undefined ? `held=${rest.du}ms` : "",
      rest.ag ? `age=${rest.ag}ms` : "",
      rest.p2 ? "extra finger" : "",
    ].filter(Boolean).join(" ");
    text = `${pad(k, 6)} #${rest.id} ${rest.pt} ${where} ${rest.tg || ""}  ${guard} ${extra}`;
  } else if (["ts", "te", "tc"].includes(k)) {
    if (k === "ts" && rest.pd === 0 && rest.n === 1) notes.push("NO POINTER EVENTS");
    if (!rest.ok) notes.push("stopped");
    const extra = [
      rest.pd !== undefined ? `pointerdowns=${rest.pd}` : "",
      rest.rx !== undefined ? `radius=${rest.rx}x${rest.ry}` : "",
      rest.ag ? `age=${rest.ag}ms` : "",
    ].filter(Boolean).join(" ");
    text = `${pad(k, 6)} ids=${rest.ids} on=${rest.n} ${where} ${rest.tg || ""}  ${guard} ${extra}`;
  } else if (k === "ck") {
    if (!rest.ok) notes.push("swallowed");
    text = `${pad(k, 6)} ${where} ${rest.tg || ""} detail=${rest.d}  ${guard}`;
  } else {
    if (k === "suspect" || k === "error") notes.push("!!");
    text = `${pad(k, 6)} ${JSON.stringify(rest)}`;
  }
  return `  ${at}  ${text.replace(/\s+$/, "")}${notes.length ? `   <-- ${notes.join(", ")}` : ""}`;
}

function summary(events) {
  const awakeSwallowed = events.filter((entry) => entry.k === "pd" && !entry.ok).length;
  const lone = events.filter((entry) => entry.k === "ts" && entry.n === 1 && entry.pd === 0).length;
  const plays = events.filter((entry) => entry.k === "play").length;
  const touches = events.filter((entry) => entry.k === "ts").length;
  return `${touches} touches, ${plays} plays, ${awakeSwallowed} pointerdowns swallowed, ${lone} lone touches without pointer events`;
}

function printReport({ receivedAt, sha, report }) {
  const r = report;
  console.log(`\n=== ${r.reason}${r.extra?.detector ? ` (${r.extra.detector})` : ""}  sent ${clock(r.sentAt || receivedAt)}  received ${clock(receivedAt)}`);
  console.log(`    session ${r.session} booted ${clock(r.bootAt)}  ${shortUa(r.ua)}  ${r.screen?.w}x${r.screen?.h}@${r.screen?.dpr} ${r.screen?.o || ""}`);
  console.log(`    page code at boot ${r.shaAtBoot?.slice(0, 12) || "?"}  endpoint now ${sha?.slice(0, 12) || "?"}  markers ${JSON.stringify(r.markers)}`);
  if (r.extra) console.log(`    extra ${JSON.stringify(r.extra)}`);
  console.log(`    state ${JSON.stringify(r.state)}`);
  console.log(`    counts ${JSON.stringify(r.counts)}  |  ${summary(r.events || [])}`);
  if (r.prev) {
    console.log(`  --- the session before: ${r.prev.session}, booted ${clock(r.prev.bootAt)}, last saved ${clock(r.prev.savedAt)}  |  ${summary(r.prev.events)}`);
    r.prev.events.forEach((entry) => console.log(eventLine(entry, r.prev.bootAt)));
    console.log("  --- this session");
  }
  (r.events || []).forEach((entry) => console.log(eventLine(entry, r.bootAt)));
}

async function main() {
  const devicesKey = `${PREFIX}:devices`;
  if (toDelete) {
    if (!/^[a-z0-9-]{6,64}$/.test(toDelete)) throw new Error("not a device ID");
    const [removed, alerts, routine] = await redis([
      ["SREM", devicesKey, toDelete],
      ["DEL", listKey(toDelete, "alerts")],
      ["DEL", listKey(toDelete, "routine")],
    ]);
    console.log(`Forgot ${toDelete}: ${removed} device entry, ${alerts + routine} lists.`);
    return;
  }
  if (!device) {
    const [ids] = await redis([["SMEMBERS", devicesKey]]);
    if (!ids.length) {
      console.log("No devices have reported.");
      return;
    }
    for (const id of ids.sort()) {
      const [alertCount, routineCount, newestAlert, newestRoutine] = await redis([
        ["LLEN", listKey(id, "alerts")],
        ["LLEN", listKey(id, "routine")],
        ["LINDEX", listKey(id, "alerts"), 0],
        ["LINDEX", listKey(id, "routine"), 0],
      ]);
      console.log(`${id}: ${alertCount} alerts, ${routineCount} routine reports`);
      for (const raw of [newestAlert, newestRoutine].filter(Boolean)) {
        const { receivedAt, report } = JSON.parse(raw);
        console.log(`  newest ${pad(report.reason + (report.extra?.detector ? ` (${report.extra.detector})` : ""), 22)} ${clock(receivedAt)}  ${shortUa(report.ua)}  page=${report.state?.page}  waking=${report.state?.waking}  down=${JSON.stringify(report.state?.down)}  fix=${report.markers?.lostTouchFix}`);
      }
    }
    return;
  }
  const kinds = onlyAlerts ? ["alerts"] : onlyRoutine ? ["routine"] : ["alerts", "routine"];
  const lists = await redis(kinds.map((kind) => ["LRANGE", listKey(device, kind), 0, last - 1]));
  const entries = lists.flat().map((raw) => JSON.parse(raw)).sort((a, b) => a.receivedAt - b.receivedAt);
  if (json) {
    console.log(JSON.stringify(entries, null, 2));
    return;
  }
  if (!entries.length) console.log(`Nothing from ${device}.`);
  entries.forEach(printReport);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
