// Loaded at the end of <head> (after the canonical/og:url tags exist) so
// crawlers that don't run the app still see the right canonical URL
// (homepage for section paths like /faq). A file rather than an inline script for the
// Content-Security-Policy in public/_headers (see theme-init.js).
(function () {
  var baseUrl = "https://ownerawayusa.com";
  var path = window.location.pathname;

  if (path.length > 1 && path.endsWith("/")) {
    path = path.slice(0, -1);
  }

  var canonicalUrl = path === "/" ? baseUrl + "/" : baseUrl + path;

  // Homepage section addresses (/faq, /how, ...) show the homepage scrolled
  // to a section, so they point search engines to the homepage. Keep this
  // list in sync with NAV in src/data.js (plus /apply).
  var sections = ["/how", "/services", "/industries", "/team", "/trust", "/faq", "/apply"];
  if (sections.indexOf(path) !== -1) {
    canonicalUrl = baseUrl + "/";
  }

  var canonical = document.getElementById("canonical-link");
  if (canonical) {
    canonical.setAttribute("href", canonicalUrl);
  }

  var ogUrl = document.getElementById("og-url");
  if (ogUrl) {
    ogUrl.setAttribute("content", canonicalUrl);
  }
})();
