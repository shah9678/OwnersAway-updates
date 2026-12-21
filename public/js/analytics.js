// OwnerAway analytics bootstrap: consent, Google Tag Manager loading, and a
// privacy-safe dataLayer. Loaded (deferred) by index.html and card/index.html,
// so the React site and the standalone /card/ page share one implementation.
// A file rather than an inline script because the CSP in public/_headers
// blocks inline scripts.
//
// How it works
//  - Nothing is sent to Google, and no Google script is loaded, until the
//    visitor accepts analytics (basic consent mode). Rejecting, or never
//    choosing, keeps the site completely free of Google requests.
//  - GA4 (G-KKH9J3T42S) is configured inside the GTM container. This file
//    never loads gtag.js. The local gtag() below only pushes commands onto
//    dataLayer in the format GTM/Google tags read.
//  - Only the events and parameters built in this file reach dataLayer: page
//    views, apply/email/phone/social clicks, and successful leads. Page URLs
//    are rebuilt from an allow-list; contact destinations and form values are
//    never read.
//  - A Global Privacy Control signal (navigator.globalPrivacyControl === true)
//    keeps analytics off everywhere: see gpcActive() and applyGpc() below.
//  - Google's tag adds the raw page URL, title and referrer to every event it
//    sends on its own (user_engagement, scroll, ...). Verified against the real
//    library: only a global `set` overrides them, so sanitized values are
//    pushed with `gtag('set', ...)` on every page view, the address bar is
//    cleaned before GTM loads, and a network gate drops Google collection
//    requests whenever analytics is not granted (e.g. after withdrawal).
(function () {
  "use strict";

  var GTM_ID = "GTM-NCBCLJBB";
  var GA_ID = "G-KKH9J3T42S";
  var CONSENT_KEY = "oa-consent";
  var CONSENT_VERSION = 1;
  var CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
  var GA_DISABLE_KEY = "ga-disable-" + GA_ID;

  // Real addresses and the label reported for each. Anything else is reported
  // as /not-found so a mistyped or hostile URL never reaches analytics.
  var ROUTES = {
    "/": { path: "/", title: "Home" },
    "/how": { path: "/how", title: "Home: How It Works" },
    "/services": { path: "/services", title: "Home: Services" },
    "/industries": { path: "/industries", title: "Home: Industries" },
    "/team": { path: "/team", title: "Home: Team" },
    "/trust": { path: "/trust", title: "Home: Safeguards" },
    "/faq": { path: "/faq", title: "Home: FAQ" },
    "/apply": { path: "/apply", title: "Home: Request Coverage" },
    "/privacy": { path: "/privacy", title: "Privacy Policy" },
    "/terms": { path: "/terms", title: "Terms of Service" },
    "/accessibility": { path: "/accessibility", title: "Accessibility" },
    "/card": { path: "/card/", title: "Business Card" }
  };
  var NOT_FOUND = { path: "/not-found", title: "Page Not Found" };

  // Campaign tagging allow-list. A value is forwarded only if, after
  // lower-casing, it exactly equals an entry below, and what is forwarded is
  // the entry itself, never the visitor-supplied text. That makes it
  // impossible for a crafted or mis-merged link (a name, email, phone number,
  // ID) to reach analytics. Add new campaigns here (and in the README
  // conventions) before printing or publishing a link that uses them;
  // an unlisted value is simply dropped.
  var UTM_ALLOWED = {
    utm_source: ["gnht", "facebook", "instagram", "linkedin", "google", "business_card", "flyer", "merchandise"],
    utm_medium: ["print", "qr", "organic_social", "paid_social", "cpc"],
    utm_campaign: ["calendar_2027", "pilot"],
    utm_content: ["qr_code", "flyer", "card", "post", "ad"],
    utm_term: [],
    utm_id: []
  };
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id"];

  var SOCIAL_HOSTS = { "linkedin.com": "linkedin", "instagram.com": "instagram", "facebook.com": "facebook" };
  var SEARCH_HOSTS = ["google", "bing", "duckduckgo", "yahoo", "ecosia", "brave", "baidu", "yandex", "startpage", "qwant"];
  var SOCIAL_REFERRERS = [
    "facebook.com", "fb.com", "instagram.com", "linkedin.com", "lnkd.in", "t.co", "twitter.com", "x.com",
    "youtube.com", "youtu.be", "reddit.com", "pinterest.com", "tiktok.com", "whatsapp.com"
  ];

  // ---------------------------------------------------------------- helpers

  function normalizePath(pathname) {
    var p = String(pathname || "/").replace(/\/index\.html$/i, "/");
    p = p.replace(/\/{2,}/g, "/").toLowerCase();
    if (p.length > 1 && p.charAt(p.length - 1) === "/") p = p.slice(0, -1);
    return p || "/";
  }

  function routeInfo(pathname) {
    return ROUTES[normalizePath(pathname)] || NOT_FOUND;
  }

  function allowedCampaignValue(key, raw) {
    var allowed = UTM_ALLOWED[key] || [];
    var v = String(raw == null ? "" : raw).trim().toLowerCase();
    for (var i = 0; i < allowed.length; i++) {
      if (allowed[i] === v) return allowed[i];
    }
    return "";
  }

  function cleanCampaign(search) {
    var out = null;
    var params;
    try {
      params = new URLSearchParams(search || "");
    } catch (e) {
      return null;
    }
    UTM_KEYS.forEach(function (key) {
      var value = allowedCampaignValue(key, params.get(key));
      if (value) {
        out = out || {};
        out[key] = value;
      }
    });
    return out;
  }

  function campaignQuery(campaign) {
    return UTM_KEYS.filter(function (k) { return campaign[k]; })
      .map(function (k) { return k + "=" + encodeURIComponent(campaign[k]); })
      .join("&");
  }

  function hostMatches(host, domain) {
    return host === domain || host.slice(-(domain.length + 1)) === "." + domain;
  }

  function parseUrl(value) {
    try {
      var u = new URL(value, window.location.href);
      return u.protocol === "http:" || u.protocol === "https:" ? u : null;
    } catch (e) {
      return null;
    }
  }

  // Referrers are reduced to an origin (or, for our own site, a known route)
  // so query strings and paths on other sites are never forwarded.
  function cleanReferrer(referrer) {
    if (!referrer) return "";
    var u = parseUrl(referrer);
    if (!u) return "";
    if (u.host === window.location.host) return u.origin + routeInfo(u.pathname).path;
    return u.origin + "/";
  }

  function classifyReferrer(referrer) {
    if (!referrer) return "direct";
    var u = parseUrl(referrer);
    if (!u) return "direct";
    var host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (u.host === window.location.host) return "internal";
    var i;
    for (i = 0; i < SOCIAL_REFERRERS.length; i++) {
      if (hostMatches(host, SOCIAL_REFERRERS[i])) return "social";
    }
    for (i = 0; i < SEARCH_HOSTS.length; i++) {
      if (host.indexOf(SEARCH_HOSTS[i] + ".") === 0 || host.indexOf("." + SEARCH_HOSTS[i] + ".") !== -1) return "search";
    }
    return "referral";
  }

  // ---------------------------------------------------------------- state

  var state = {
    enabled: false,
    // True once the visitor has chosen (now or on an earlier visit).
    decided: false,
    gtmRequested: false,
    lastPath: null,
    lastLocation: "",
    lastReferrer: "",
    // Held in memory only until the visitor decides; never written to storage.
    campaign: cleanCampaign(window.location.search),
    campaignSent: false,
    referrer: document.referrer || ""
  };

  window.dataLayer = window.dataLayer || [];
  // Not gtag.js: Google tags only understand commands pushed as `arguments`.
  function gtag() {
    window.dataLayer.push(arguments);
  }

  // Safety net: if any Google tag ever loads without consent, it stays silent.
  window[GA_DISABLE_KEY] = true;
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied"
  });

  // ------------------------------------------------------------ consent store

  // Global Privacy Control, detected only through the browser-side property
  // navigator.globalPrivacyControl === true, evaluated when a page loads.
  // Limits: a browser that sends GPC only as the Sec-GPC request header, and
  // does not expose the property to web pages, is not detected (this static
  // site cannot read request headers), and a change to the browser setting
  // takes effect on the next page load.
  function gpcActive() {
    try {
      return window.navigator.globalPrivacyControl === true;
    } catch (e) {
      return false;
    }
  }

  function readConsent() {
    try {
      var saved = JSON.parse(window.localStorage.getItem(CONSENT_KEY));
      if (!saved || saved.v !== CONSENT_VERSION) return null;
      if (saved.analytics !== "granted" && saved.analytics !== "denied") return null;
      var age = Date.now() - new Date(saved.ts).getTime();
      if (!(age >= 0 && age < CONSENT_MAX_AGE_MS)) return null;
      // A denial written only because GPC overrode an earlier acceptance is
      // not the visitor's own choice: once GPC is off, ask again.
      if (saved.gpc === true && !gpcActive()) return null;
      return saved.analytics;
    } catch (e) {
      return null;
    }
  }

  function writeConsent(choice, viaGpc) {
    try {
      var record = { v: CONSENT_VERSION, analytics: choice, ts: new Date().toISOString() };
      if (viaGpc) record.gpc = true;
      window.localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
    } catch (e) {
      /* Storage blocked: the choice applies to this page view only. */
    }
  }

  // ------------------------------------------------------------ GA cookies

  function clearAnalyticsCookies() {
    var host = window.location.hostname;
    var parts = host.split(".");
    var domains = [""];
    var i;
    for (i = 0; i < parts.length - 1; i++) {
      domains.push("; domain=" + parts.slice(i).join("."));
      domains.push("; domain=." + parts.slice(i).join("."));
    }
    document.cookie.split(";").forEach(function (pair) {
      var name = pair.split("=")[0].trim();
      if (!/^(_ga|_gid|_gat)(_|$)/.test(name)) return;
      domains.forEach(function (domain) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + domain;
      });
    });
  }

  // ------------------------------------------------------------ network gate

  // `ga-disable` stops Google's own events but, verified against the real
  // library, not Enhanced Measurement events such as `scroll`, which still
  // went out after withdrawal. Once Google's code is loaded it cannot be
  // unloaded, so this gate (installed before it loads) drops any request to
  // Google's collection endpoints whenever analytics is not granted.
  function isCollectUrl(value) {
    var u = parseUrl(String(value));
    if (!u) return false;
    var host = u.hostname.toLowerCase();
    if (hostMatches(host, "google-analytics.com") || hostMatches(host, "analytics.google.com")) return true;
    if (hostMatches(host, "google.com")) return /^\/(ccm|g|pagead)\//.test(u.pathname);
    if (host === "www.googletagmanager.com") return /^\/(a|g\/collect)$/.test(u.pathname);
    return false;
  }

  function installNetworkGate() {
    var blocked = function (url) {
      try {
        return !state.enabled && isCollectUrl(url);
      } catch (e) {
        return false;
      }
    };

    if (typeof navigator.sendBeacon === "function") {
      var beacon = navigator.sendBeacon;
      navigator.sendBeacon = function (url) {
        return blocked(url) ? true : beacon.apply(navigator, arguments);
      };
    }
    if (typeof window.fetch === "function" && typeof window.Response === "function") {
      var nativeFetch = window.fetch;
      window.fetch = function (input) {
        var url = input && input.url ? input.url : input;
        if (blocked(url)) return Promise.resolve(new window.Response(null, { status: 204 }));
        return nativeFetch.apply(this, arguments);
      };
    }
    if (window.XMLHttpRequest) {
      var open = window.XMLHttpRequest.prototype.open;
      var send = window.XMLHttpRequest.prototype.send;
      window.XMLHttpRequest.prototype.open = function (method, url) {
        this.__oaUrl = url;
        return open.apply(this, arguments);
      };
      window.XMLHttpRequest.prototype.send = function () {
        if (blocked(this.__oaUrl)) return undefined;
        return send.apply(this, arguments);
      };
    }
    var srcDescriptor = window.HTMLImageElement && Object.getOwnPropertyDescriptor(window.HTMLImageElement.prototype, "src");
    if (srcDescriptor && srcDescriptor.set) {
      Object.defineProperty(window.HTMLImageElement.prototype, "src", {
        configurable: true,
        enumerable: srcDescriptor.enumerable,
        get: srcDescriptor.get,
        set: function (value) {
          if (blocked(value)) return;
          srcDescriptor.set.call(this, value);
        }
      });
    }
  }

  // ------------------------------------------------------------ tracking

  function loadGtm() {
    if (state.gtmRequested) return;
    state.gtmRequested = true;
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(GTM_ID);
    document.head.appendChild(script);
  }

  // Tag Assistant attaches to a page through these parameters (gtm_debug on the
  // page address, gtm_auth / gtm_preview for the preview environment), and
  // Google's container script reads them from the address when it loads.
  // They are kept, only when the value is a plain token, so cleaning the
  // address never breaks preview mode. They exist only in the address bar:
  // every URL placed in dataLayer or in a Google `set` is rebuilt from the
  // route plus recognized campaign tags, and carried-over links use campaign
  // tags only, so these values never reach an analytics payload.
  var GTM_PREVIEW_KEYS = ["gtm_debug", "gtm_auth", "gtm_preview"];

  function previewQuery(search) {
    var parts = [];
    var params;
    try {
      params = new URLSearchParams(search || "");
    } catch (e) {
      return parts;
    }
    GTM_PREVIEW_KEYS.forEach(function (key) {
      var value = params.get(key);
      if (value && /^[A-Za-z0-9_-]{1,64}$/.test(value)) parts.push(key + "=" + value);
    });
    return parts;
  }

  // Keeps the address bar to the page itself plus recognized campaign tags
  // (and the preview parameters above), so the raw URL Google's tag reads for
  // its own automatic events can never carry anything else (an email in a
  // query string, a click ID, ...). The hash is kept: Google does not send it
  // and the site uses it for anchors.
  function cleanAddress() {
    var search = window.location.search;
    if (!search) return;
    var campaign = cleanCampaign(search);
    var parts = campaign ? [campaignQuery(campaign)] : [];
    parts = parts.concat(previewQuery(search));
    var clean = parts.length ? "?" + parts.join("&") : "";
    if (clean === search) return;
    try {
      nativeReplaceState.call(window.history, window.history.state, "", window.location.pathname + clean + window.location.hash);
    } catch (e) {
      /* leave the address alone if the browser refuses */
    }
  }

  // Global (not per-event) values: `set` is the only mechanism that also
  // reaches the events Google's tag sends by itself.
  function setGoogleContext(location, title, referrer) {
    gtag("set", { page_location: location, page_title: title, page_referrer: referrer });
  }

  function pageContext() {
    var info = routeInfo(window.location.pathname);
    return {
      page_location: window.location.origin + info.path,
      page_path: info.path,
      page_title: info.title,
      page_referrer: state.lastReferrer
    };
  }

  function push(eventName, params) {
    if (!state.enabled) return;
    var payload = pageContext();
    payload.event = eventName;
    Object.keys(params || {}).forEach(function (k) { payload[k] = params[k]; });
    window.dataLayer.push(payload);
  }

  // One page_view per change of real address. Hash-only and query-only changes
  // are ignored, and repeats of the same address (StrictMode, logo clicks,
  // replaceState calls) are dropped.
  function trackPageView() {
    if (!state.enabled) return;
    cleanAddress();
    var info = routeInfo(window.location.pathname);
    if (info.path === state.lastPath) return;

    var landing = state.lastPath === null;
    var location = window.location.origin + info.path;
    var referrer;
    var referrerType;
    if (landing) {
      referrer = cleanReferrer(state.referrer);
      referrerType = classifyReferrer(state.referrer);
    } else {
      referrer = state.lastLocation;
      referrerType = "internal";
    }

    // The campaign tags ride on the first view after consent only; GA4 keeps
    // them for the whole session. They are rebuilt from the allow-list, so
    // this also covers visitors whose address lost its query string while
    // they decided.
    if (state.campaign && !state.campaignSent) {
      location += "?" + campaignQuery(state.campaign);
      state.campaignSent = true;
    }

    state.lastPath = info.path;
    state.lastLocation = window.location.origin + info.path;
    state.lastReferrer = referrer;
    setGoogleContext(location, info.title, referrer);
    window.dataLayer.push({
      event: "oa_page_view",
      page_location: location,
      page_path: info.path,
      page_title: info.title,
      page_referrer: referrer,
      referrer_type: referrerType
    });
  }

  function enable() {
    // An active GPC signal always wins: nothing below (GTM, GA4, events,
    // consent updates) may run while it is on.
    if (state.enabled || gpcActive()) return;
    state.enabled = true;
    state.lastPath = null;
    state.campaignSent = false;
    state.campaign = state.campaign || cleanCampaign(window.location.search);
    window[GA_DISABLE_KEY] = false;
    gtag("consent", "update", { analytics_storage: "granted" });
    cleanAddress();
    var info = routeInfo(window.location.pathname);
    setGoogleContext(window.location.origin + info.path, info.title, cleanReferrer(state.referrer));
    loadGtm();
    trackPageView();
  }

  function disable() {
    var wasEnabled = state.enabled;
    state.enabled = false;
    state.campaign = null;
    state.campaignSent = false;
    state.lastPath = null;
    window[GA_DISABLE_KEY] = true;
    if (wasEnabled) gtag("consent", "update", { analytics_storage: "denied" });
    clearAnalyticsCookies();
  }

  function applyConsent(choice) {
    state.decided = true;
    if (choice === "granted") enable();
    else disable();
  }

  // GPC is active: analytics stays off and is never loaded, an earlier
  // acceptance is overridden (and marked, so it cannot silently come back
  // when GPC is switched off), and any Google Analytics cookies are removed
  // with the same cleanup used for withdrawal. A stored denial is left as the
  // visitor made it; an expired record is ignored as usual.
  function applyGpc() {
    if (readConsent() === "granted") writeConsent("denied", true);
    applyConsent("denied");
  }

  // ------------------------------------------------------------ SPA routing

  var nativeReplaceState = window.history.replaceState;

  function watchNavigation() {
    var check = function () {
      try { trackPageView(); } catch (e) { /* analytics must never break navigation */ }
    };
    ["pushState", "replaceState"].forEach(function (method) {
      var original = window.history[method];
      if (typeof original !== "function") return;
      window.history[method] = function () {
        var result = original.apply(this, arguments);
        check();
        return result;
      };
    });
    window.addEventListener("popstate", check);
  }

  // ------------------------------------------------------------ campaign carry-over

  // While the visitor has not decided, a campaign (e.g. from the printed QR
  // code) lives only in memory, which a full page load would erase. Rather
  // than store anything, links to our own pages carry the recognized campaign
  // tags in the URL at the moment they are used, exactly as the QR code did.
  // Nothing is stored or transmitted; the URL is the only carrier.
  function campaignHref(href) {
    if (state.decided || !state.campaign) return null;
    var u = parseUrl(href);
    if (!u || u.host !== window.location.host) return null;
    var key = normalizePath(u.pathname);
    if (!ROUTES[key]) return null;
    if (key === normalizePath(window.location.pathname)) return null;
    for (var i = 0; i < UTM_KEYS.length; i++) {
      if (u.searchParams.has(UTM_KEYS[i])) return null;
    }
    return u.pathname + "?" + campaignQuery(state.campaign) + u.hash;
  }

  function watchCampaignLinks() {
    var decorate = function (event, restoreAfter) {
      try {
        if (state.decided || !state.campaign || !event.target || !event.target.closest) return;
        var anchor = event.target.closest("a[href]");
        if (!anchor || anchor.hasAttribute("download")) return;
        var original = anchor.getAttribute("href");
        var next = campaignHref(original);
        if (!next) return;
        anchor.setAttribute("href", next);
        window.setTimeout(function () { anchor.setAttribute("href", original); }, restoreAfter);
      } catch (e) {
        /* never block a link */
      }
    };
    document.addEventListener("click", function (e) { decorate(e, 0); }, true);
    document.addEventListener("auxclick", function (e) { decorate(e, 0); }, true);
    document.addEventListener("contextmenu", function (e) { decorate(e, 15000); }, true);
  }

  // ------------------------------------------------------------ click events

  function linkLocation(el) {
    if (normalizePath(window.location.pathname) === "/card") return "card";
    var spots = [
      [".oa-mobile-nav", "mobile_menu"],
      [".oa-topbar", "topbar"],
      [".oa-header", "header"],
      [".oa-hero", "hero"],
      [".oa-footer", "footer"],
      [".oa-apply", "request_section"],
      [".oa-legal", "legal_page"],
      [".oa-notfound", "not_found"]
    ];
    for (var i = 0; i < spots.length; i++) {
      if (el.closest(spots[i][0])) return spots[i][1];
    }
    return "page";
  }

  // Classification reads only the link's scheme/host/path. The destination
  // itself (address, number, URL) is never placed in an event.
  function classifyLink(anchor) {
    var raw = (anchor.getAttribute("href") || "").trim().toLowerCase();
    if (raw.indexOf("mailto:") === 0) return { name: "email_click" };
    if (raw.indexOf("tel:") === 0) return { name: "phone_click" };
    var u = parseUrl(anchor.href);
    if (!u) return null;
    var host = u.hostname.toLowerCase();
    for (var domain in SOCIAL_HOSTS) {
      if (Object.prototype.hasOwnProperty.call(SOCIAL_HOSTS, domain) && hostMatches(host, domain)) {
        return { name: "social_click", extra: { social_network: SOCIAL_HOSTS[domain] } };
      }
    }
    if (u.host === window.location.host && normalizePath(u.pathname) === "/apply") return { name: "apply_click" };
    return null;
  }

  function watchClicks() {
    document.addEventListener("click", function (event) {
      try {
        if (!state.enabled || !event.target || !event.target.closest) return;
        var anchor = event.target.closest("a[href]");
        if (!anchor) return;
        var hit = classifyLink(anchor);
        if (!hit) return;
        var params = { link_location: linkLocation(anchor) };
        if (hit.extra) Object.keys(hit.extra).forEach(function (k) { params[k] = hit.extra[k]; });
        push(hit.name, params);
      } catch (e) {
        /* analytics must never break a link */
      }
    }, true);
  }

  // ------------------------------------------------------------ consent UI

  var ui = { panel: null, opener: null, live: null, resizer: null };

  function announce(message) {
    if (!ui.live) {
      ui.live = document.createElement("div");
      ui.live.className = "oa-ac-live";
      ui.live.setAttribute("role", "status");
      ui.live.setAttribute("aria-live", "polite");
      document.body.appendChild(ui.live);
    }
    ui.live.textContent = "";
    window.setTimeout(function () { ui.live.textContent = message; }, 50);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function syncOffset() {
    if (!ui.panel) return;
    document.documentElement.style.setProperty("--oa-ac-height", ui.panel.offsetHeight + "px");
  }

  function closePanel(restoreFocus) {
    if (!ui.panel) return;
    if (ui.resizer) window.removeEventListener("resize", ui.resizer);
    ui.resizer = null;
    ui.panel.parentNode.removeChild(ui.panel);
    ui.panel = null;
    document.documentElement.classList.remove("oa-ac-open");
    document.documentElement.style.removeProperty("--oa-ac-height");
    if (restoreFocus && ui.opener && document.contains(ui.opener)) ui.opener.focus();
    ui.opener = null;
  }

  function choose(choice, fromPreferences) {
    // Defensive: the GPC panel offers no Accept button, but never let a
    // programmatic acceptance override an active GPC signal.
    if (choice === "granted" && gpcActive()) return;
    writeConsent(choice);
    applyConsent(choice);
    closePanel(fromPreferences);
    announce(choice === "granted" ? "Analytics turned on." : "Analytics turned off.");
  }

  function openPanel(preferences) {
    if (ui.panel) {
      if (preferences) ui.panel.focus();
      return;
    }
    ui.opener = preferences ? document.activeElement : null;

    var panel = el("div", "oa-ac");
    panel.id = "oa-ac";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-label", "Analytics and privacy choices");
    panel.setAttribute("tabindex", "-1");

    // The title is visible on wide screens only (the dialog keeps its
    // accessible name from aria-label) to keep the mobile banner compact.
    var gpc = gpcActive();
    var body = el("div", "oa-ac__body");
    body.appendChild(el("p", "oa-ac__title", "Analytics and privacy choices"));
    var text = el("p", "oa-ac__text");
    text.appendChild(document.createTextNode(
      gpc
        ? "Your browser is sending a Global Privacy Control (GPC) signal, so analytics is turned off " +
          "on every page of this site and cannot be turned on while the signal is active. " +
          "If you turn the signal off in your browser, we will ask you again before analytics can run. "
        : "Allow Google Analytics to count visits? It never gets your name, email, phone, " +
          "or form entries. Ad cookies stay off. "
    ));
    var policy = el("a", "oa-ac__link", "Privacy Policy");
    policy.href = "/privacy";
    text.appendChild(policy);
    text.appendChild(document.createTextNode("."));
    body.appendChild(text);
    if (preferences) {
      body.appendChild(el("p", "oa-ac__status", state.enabled ? "Analytics is currently on." : "Analytics is currently off."));
    }
    panel.appendChild(body);

    var actions = el("div", "oa-ac__actions");
    if (gpc) {
      // No Accept option while GPC is active; only a way to dismiss the notice.
      var dismiss = el("button", "oa-ac__btn", "Close");
      dismiss.type = "button";
      dismiss.addEventListener("click", function () { closePanel(true); });
      actions.appendChild(dismiss);
      panel.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closePanel(true);
      });
    } else {
      var accept = el("button", "oa-ac__btn", "Accept analytics");
      accept.type = "button";
      accept.setAttribute("data-oa-consent", "granted");
      var reject = el("button", "oa-ac__btn", "Reject analytics");
      reject.type = "button";
      reject.setAttribute("data-oa-consent", "denied");
      [accept, reject].forEach(function (button) {
        button.addEventListener("click", function () {
          choose(button.getAttribute("data-oa-consent"), preferences);
        });
        actions.appendChild(button);
      });
      if (preferences) {
        var close = el("button", "oa-ac__close", "Close");
        close.type = "button";
        close.addEventListener("click", function () { closePanel(true); });
        actions.appendChild(close);
        panel.addEventListener("keydown", function (event) {
          if (event.key === "Escape") closePanel(true);
        });
      }
    }
    panel.appendChild(actions);

    // First in the document so keyboard and screen-reader users meet the
    // choice before the page content; it is positioned at the viewport edge.
    document.body.insertBefore(panel, document.body.firstChild);
    ui.panel = panel;
    document.documentElement.classList.add("oa-ac-open");
    syncOffset();
    ui.resizer = syncOffset;
    window.addEventListener("resize", ui.resizer);
    if (preferences) panel.focus();
  }

  function watchPrivacyControls() {
    document.addEventListener("click", function (event) {
      var control = event.target && event.target.closest && event.target.closest("[data-oa-privacy-choices]");
      if (!control) return;
      event.preventDefault();
      openPanel(true);
    });
  }

  // A decision made in another tab applies here too (including withdrawal).
  // While GPC is active, another tab's acceptance is never applied.
  function watchOtherTabs() {
    window.addEventListener("storage", function (event) {
      if (event.key !== CONSENT_KEY) return;
      if (gpcActive()) {
        applyGpc();
        closePanel(false);
        return;
      }
      var choice = readConsent();
      if (choice) {
        applyConsent(choice);
        closePanel(false);
      }
    });
  }

  // ------------------------------------------------------------ public API

  window.OwnerAwayAnalytics = {
    // Call only after the existing flow confirms a submission was accepted.
    trackLead: function () {
      try {
        push("generate_lead", { lead_type: "pilot_request" });
      } catch (e) {
        /* analytics must never affect the form */
      }
    },
    // For code that navigates with window.location: returns the path with the
    // pending campaign tags appended, or the path unchanged.
    carryCampaign: function (path) {
      try {
        return campaignHref(path) || path;
      } catch (e) {
        return path;
      }
    },
    openPreferences: function () { openPanel(true); },
    getConsent: function () { return readConsent(); }
  };

  // ------------------------------------------------------------ start

  // The standalone business card (/card/) never shows the consent banner: it
  // is reached from a tap or scan and should stay clean. It honors a choice
  // already made on the website, never grants consent by itself, and offers
  // the "Privacy Choices" link, which opens the settings only when selected.
  function isCardPage() {
    return normalizePath(window.location.pathname) === "/card";
  }

  function start() {
    installNetworkGate();
    watchNavigation();
    watchClicks();
    watchCampaignLinks();
    watchPrivacyControls();
    watchOtherTabs();
    // GPC applies identically to the website and /card/: analytics stays off,
    // there is no banner to obstruct the page, and the Privacy Choices control
    // explains why. Do Not Track is not read, as before.
    if (gpcActive()) {
      applyGpc();
      return;
    }
    var saved = readConsent();
    if (saved === "granted") {
      applyConsent("granted");
    } else if (saved === "denied") {
      applyConsent("denied");
    } else if (!isCardPage()) {
      openPanel(false);
    }
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
