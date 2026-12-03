/* Register the Palette Studio service worker. */
(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").then(function (reg) {
      /* Ask the browser to check for a newer worker on every load. */
      if (reg && reg.update) reg.update().catch(function () {});
    }).catch(function () {
      /* Offline support is an enhancement; never block the app. */
    });
  });
  /* When a newer worker takes over an already-controlled page, reload once so
     the visitor is not left on a stale build. The first visit has no
     controller and must not reload. */
  var refreshing = false;
  var hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
})();
