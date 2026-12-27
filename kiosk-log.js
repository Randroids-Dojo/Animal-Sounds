"use strict";

// The kiosk's black box is off. It used to record touches and send them to
// api/diag, from every browser that opened the app and not only the tablet it
// was written for. Nothing is recorded or sent now, and what an earlier visit
// saved is cleared. The log itself is in git, at 815c754.
(function clearKioskLog() {
  if (typeof window === "undefined") return;
  for (const key of ["animal-sounds-kiosk-log-v1", "animal-sounds-device-v1", "animal-sounds-kiosk-log-send"]) {
    try { localStorage.removeItem(key); } catch (_) { /* storage blocked */ }
  }
})();
