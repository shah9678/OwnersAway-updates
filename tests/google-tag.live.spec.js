import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

// Opt-in integration test against Google's REAL gtag.js library.
//
//   PowerShell:  $env:LIVE_GOOGLE_TAG='1'; npx playwright test tests/google-tag.live.spec.js
//
// It fetches https://www.googletagmanager.com/gtag/js (a script file) and
// nothing else from Google: every collection request is intercepted, recorded
// and discarded, so no data is ever sent to Google Analytics. The GTM
// container itself is replaced by a tiny emulator that loads gtag.js and maps
// our dataLayer events to GA4 events, which is what the container's tags do.
// The production CSP from public/_headers is enforced throughout.
//
// What this proves, against the real library:
//  - automatic events (user_engagement, ...) carry the sanitized page
//    location, title and referrer, not the raw ones;
//  - after withdrawal no further request reaches Google, including the
//    Enhanced Measurement `scroll` event that `ga-disable` alone lets through.
test.skip(!process.env.LIVE_GOOGLE_TAG, "Opt-in: set LIVE_GOOGLE_TAG=1");

const REAL_ID = "G-KKH9J3T42S";
const SCRATCH_ID = "G-ZZZZZZZZZZ";

const CSP = readFileSync("public/_headers", "utf8")
  .split("\n")
  .find((line) => line.trim().startsWith("Content-Security-Policy:"))
  .trim()
  .slice("Content-Security-Policy:".length)
  .trim()
  .replace(/;\s*upgrade-insecure-requests/, "");

const emulator = (id) => `(function () {
  var ID = ${JSON.stringify(id)};
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
  document.head.appendChild(s);
  function gtag() { dataLayer.push(arguments); }
  gtag("js", new Date());
  gtag("config", ID, { send_page_view: false });
  function handle(m) {
    if (!m || Object.prototype.toString.call(m) === "[object Arguments]") return;
    if (m.event === "oa_page_view") {
      gtag("event", "page_view", { page_location: m.page_location, page_referrer: m.page_referrer, page_title: m.page_title });
    } else if (/_click$|^generate_lead$/.test(m.event || "")) {
      gtag("event", m.event, { link_location: m.link_location, social_network: m.social_network });
    }
  }
  for (var i = 0; i < dataLayer.length; i++) handle(dataLayer[i]);
  var push = dataLayer.push;
  dataLayer.push = function () {
    var r = push.apply(dataLayer, arguments);
    for (var i = 0; i < arguments.length; i++) handle(arguments[i]);
    return r;
  };
})();`;

async function boot(page, id, url, options = {}) {
  const hits = [];
  const requests = [];
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.route("**/*", async (route) => {
    const request = route.request();
    const u = new URL(request.url());
    if (u.hostname === "localhost") {
      if (request.resourceType() === "document") {
        const response = await route.fetch();
        await route.fulfill({ response, headers: { ...response.headers(), "content-security-policy": CSP } });
      } else {
        await route.continue();
      }
      return;
    }
    if (u.hostname === "www.googletagmanager.com" && u.pathname === "/gtm.js") {
      await route.fulfill({ contentType: "application/javascript", body: emulator(id) });
      return;
    }
    if (u.hostname === "www.googletagmanager.com" && u.pathname === "/gtag/js") {
      await route.continue();
      return;
    }
    requests.push(request.url());
    if (/\/g\/collect/.test(u.pathname)) {
      const p = u.searchParams;
      hits.push({ en: p.get("en"), dl: p.get("dl"), dt: p.get("dt"), dr: p.get("dr"), body: request.postData() || "" });
    }
    await route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto(url, options.referer ? { referer: options.referer } : undefined);
  return { hits, requests };
}

const hide = (page) =>
  page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("pagehide"));
  });

const show = (page) =>
  page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });

test("every hit the real Google tag sends, including automatic ones, uses sanitized context", async ({ page, baseURL }) => {
  const { hits } = await boot(page, SCRATCH_ID, "/privacy?email=jane@example.com&fbclid=zzz&utm_source=gnht", {
    referer: "https://www.facebook.com/groups/abc?token=secret",
  });
  await page.getByRole("button", { name: "Accept analytics" }).click();
  // The real library batches and delays its sends, so allow generous time.
  await expect.poll(() => hits.length, { timeout: 15_000 }).toBeGreaterThan(0);

  await page.locator(".oa-header a.oa-logo").click();
  await expect.poll(() => hits.some((h) => h.dl === `${baseURL}/`), { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(1500);
  await hide(page);
  await page.waitForTimeout(1500);

  const events = hits.map((h) => h.en).concat(hits.flatMap((h) => [...h.body.matchAll(/(?:^|&|\n)en=([^&\n]+)/g)].map((m) => m[1])));
  expect(events).toContain("page_view");
  expect(events).toContain("user_engagement");

  for (const hit of hits) {
    expect(hit.dl).toMatch(new RegExp(`^${baseURL}/(privacy(\\?utm_source=gnht)?)?$`));
    expect(["Privacy Policy", "Home"]).toContain(hit.dt);
    expect(["https://www.facebook.com/", `${baseURL}/privacy`, null, ""]).toContain(hit.dr);
    expect(JSON.stringify(hit)).not.toMatch(/jane|email|fbclid|token|secret|groups/);
  }
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
});

test("after withdrawal no further request reaches Google, even Enhanced Measurement events", async ({ page }) => {
  const { hits, requests } = await boot(page, REAL_ID, "/privacy");
  await page.getByRole("button", { name: "Accept analytics" }).click();
  await expect.poll(() => hits.length).toBeGreaterThan(0);
  await page.waitForTimeout(1500);

  await page.locator(".oa-footer [data-oa-privacy-choices]").click();
  await page.getByRole("button", { name: "Reject analytics" }).click();
  await page.waitForTimeout(500);
  const before = requests.length;

  await page.mouse.wheel(0, 2000);
  await hide(page);
  await page.waitForTimeout(1200);
  await show(page);
  await page.locator(".oa-header a.oa-logo").click();
  await hide(page);
  await page.waitForTimeout(1500);

  expect(requests.slice(before)).toEqual([]);
});
