// Loaded at the end of <head> (after the canonical/og:url tags exist) so
// crawlers that don't run the app still see the right canonical URL for
// section paths like /faq. A file rather than an inline script for the
// Content-Security-Policy in public/_headers (see theme-init.js).
(function () {
  var baseUrl = "https://ownerawayusa.com";
  var path = window.location.pathname;

  if (path.length > 1 && path.endsWith("/")) {
    path = path.slice(0, -1);
  }

  var canonicalUrl = path === "/" ? baseUrl + "/" : baseUrl + path;

  var canonical = document.getElementById("canonical-link");
  if (canonical) {
    canonical.setAttribute("href", canonicalUrl);
  }

  var ogUrl = document.getElementById("og-url");
  if (ogUrl) {
    ogUrl.setAttribute("content", canonicalUrl);
  }
})();
