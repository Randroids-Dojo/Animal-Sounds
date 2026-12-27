"use strict";

// The kiosk black box is off (see kiosk-log.js). A page left open since
// before that can still send reports, so this refuses them all without
// reading them or touching the store. Reports already stored expire 30 days
// after their device's last one; scripts/read-diag.mjs reads or deletes them.
module.exports = function handler(_req, res) {
  return res.status(410).json({ error: "the log is off" });
};
