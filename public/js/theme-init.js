// Loaded synchronously at the top of <head> (before first paint) so the
// page never flashes the wrong theme. Kept as a file rather than an inline
// script so the Content-Security-Policy in public/_headers can allow only
// scripts from this site ('self') with no per-script hashes to maintain.
//
// Theme: a visitor's explicit choice (saved when they click the toggle)
// wins; otherwise follow the device's light/dark setting, live.
(function () {
  var root = document.documentElement;
  var mq = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)");
  var saved = function () {
    try { var s = localStorage.getItem("oa-theme"); return s === "light" || s === "dark" ? s : null; }
    catch (e) { return null; }
  };
  var apply = function () {
    root.setAttribute("data-theme", saved() || (mq && mq.matches ? "light" : "dark"));
  };
  apply();
  if (mq) {
    var onChange = function () { if (!saved()) apply(); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
})();
