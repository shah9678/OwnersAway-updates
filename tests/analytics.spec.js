import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addPreviewHosts, headersForContext, PREVIEW_ADDITIONS } from "../scripts/preview-headers.mjs";

// Analytics tests. Every Google/GTM request is intercepted: gtm.js is
// replaced with a stub and all other external hosts are aborted, so nothing
// here reaches Google and the suite can assert exactly what the site would
// send. The production CSP from public/_headers is applied to every page
// (minus upgrade-insecure-requests, which does not apply to http://localhost).

const GA_ID = "G-KKH9J3T42S";
const GTM_URL = "https://www.googletagmanager.com/gtm.js?id=GTM-NCBCLJBB";
const QR_QUERY = "utm_source=gnht&utm_medium=print&utm_campaign=calendar_2027&utm_content=qr_code";
const QR_PATH = `/?${QR_QUERY}`;

const headersFile = readFileSync("public/_headers", "utf8");
const CSP = headersFile
  .split("\n")
  .find((line) => line.trim().startsWith("Content-Security-Policy:"))
  .trim()
  .slice("Content-Security-Policy:".length)
  .trim();
const TEST_CSP = CSP.replace(/;\s*upgrade-insecure-requests/, "");

const PII = {
  name: "Jane Testerson",
  business: "Zebra Widgets LLC",
  email: "jane.testerson@example.com",
  phone: "(775) 555-0142",
  city: "Renoville",
  concern: "Our secret staffing concern",
};
const PII_FRAGMENTS = [
  "Jane", "Testerson", "Zebra", "Widgets", "example.com", "555-0142", "5550142", "Renoville", "secret staffing",
];

// ------------------------------------------------------------------ helpers

async function instrument(page, { web3forms = "success", web3formsResponse = null } = {}) {
  const net = { external: [], formPosts: [], web3forms, web3formsResponse };

  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
    });
    // Keep tests on the page: contact and social links would otherwise try to
    // open mail/phone handlers or external tabs.
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (a && (/^(mailto|tel):/i.test(a.getAttribute("href")) || a.target === "_blank")) e.preventDefault();
    });
  });

  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (url.hostname === "localhost") {
      if (request.resourceType() === "document") {
        const response = await route.fetch();
        await route.fulfill({
          response,
          headers: { ...response.headers(), "content-security-policy": TEST_CSP },
        });
      } else {
        await route.continue();
      }
      return;
    }

    if (url.hostname === "api.web3forms.com") {
      const cors = {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "POST, OPTIONS",
      };
      if (request.method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: cors });
        return;
      }
      net.formPosts.push(request.postDataJSON());
      if (net.web3formsResponse) {
        const { status, body, contentType = "application/json" } = net.web3formsResponse;
        await route.fulfill({
          status,
          headers: cors,
          contentType,
          body: typeof body === "string" ? body : JSON.stringify(body),
        });
        return;
      }
      if (net.web3forms === "network") {
        await route.abort("failed");
        return;
      }
      await route.fulfill({
        status: 200,
        headers: cors,
        contentType: "application/json",
        body: JSON.stringify(
          net.web3forms === "success" ? { success: true } : { success: false, message: "Rejected" },
        ),
      });
      return;
    }

    net.external.push(request.url());
    if (request.url() === GTM_URL) {
      await route.fulfill({
        contentType: "application/javascript",
        body: "window.__gtmStubLoaded = (window.__gtmStubLoaded || 0) + 1;",
      });
      return;
    }
    await route.abort();
  });

  return net;
}

const readDataLayer = (page) =>
  page.evaluate(() =>
    window.dataLayer.map((item) =>
      Object.prototype.toString.call(item) === "[object Arguments]"
        ? { gtag: Array.from(item) }
        : JSON.parse(JSON.stringify(item)),
    ),
  );

const eventsOf = async (page, name) => (await readDataLayer(page)).filter((item) => item.event === name);
const pageViews = (page) => eventsOf(page, "oa_page_view");
const googleRequests = (net) => net.external.filter((u) => /google|gtm/i.test(u));
const isClick = (item) => /_click$/.test(item.event || "");

const banner = (page) => page.getByRole("dialog", { name: "Analytics and privacy choices" });
const accept = (page) => page.getByRole("button", { name: "Accept analytics" });
const reject = (page) => page.getByRole("button", { name: "Reject analytics" });

async function open(page, url = "/", options = {}) {
  const net = await instrument(page, options);
  await page.goto(url, options.referer ? { referer: options.referer } : undefined);
  return net;
}

async function openAccepted(page, url = "/", options = {}) {
  const net = await open(page, url, options);
  await accept(page).click();
  await expect.poll(async () => (await pageViews(page)).length).toBe(1);
  return net;
}

// The card page never shows a banner, so a choice there comes from an earlier
// visit to the website (stored under the same key) or from Privacy Choices.
async function openWithStoredChoice(page, url, choice, { ageDays = 0, version = 1 } = {}) {
  const net = await instrument(page);
  await page.addInitScript(
    (seed) => {
      if (sessionStorage.getItem("__seeded")) return;
      sessionStorage.setItem("__seeded", "1");
      const ts = new Date(Date.now() - seed.ageDays * 24 * 60 * 60 * 1000).toISOString();
      localStorage.setItem("oa-consent", JSON.stringify({ v: seed.version, analytics: seed.choice, ts }));
    },
    { choice, ageDays, version },
  );
  await page.goto(url);
  return net;
}

const privacyChoices = (page) => page.locator("button[data-oa-privacy-choices]");

async function fillRequestForm(page) {
  await page.locator("#fullName").fill(PII.name);
  await page.locator("#businessName").fill(PII.business);
  await page.locator("#email").fill(PII.email);
  await page.locator("#phone").fill(PII.phone);
  await page.locator("#city").fill(PII.city);
  await page.locator("#state").selectOption("NV");
  await page.locator("#businessType").selectOption({ index: 1 });
  await page.locator("#revenue").selectOption({ index: 1 });
  await page.locator("#concern").fill(PII.concern);
  await page.locator("#termsAccepted").check();
}

const submitRequest = (page) => page.locator(".oa-form-card .oa-btn-block");

// The form treats submissions in its first 3 seconds as bots.
const waitForHumanSpeed = (page) => page.waitForTimeout(3300);

const contrast = (page, selector) =>
  page.evaluate((sel) => {
    const parse = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);
    const lum = ([r, g, b]) => {
      const f = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const fg = lum(parse(getComputedStyle(document.querySelector(sel)).color));
    const bg = lum(parse(getComputedStyle(document.querySelector("#oa-ac")).backgroundColor));
    const [hi, lo] = fg > bg ? [fg, bg] : [bg, fg];
    return (hi + 0.05) / (lo + 0.05);
  }, selector);

// ------------------------------------------------------------------ static

test.describe("configuration", () => {
  test("uses GTM only: no gtag.js library, no inline scripts, no ad pixels", () => {
    const sources = ["index.html", "public/card/index.html", "public/js/analytics.js"].map((f) =>
      readFileSync(f, "utf8"),
    );
    for (const source of sources) {
      expect(source).not.toMatch(/googletagmanager\.com\/gtag\/js/);
      expect(source).not.toMatch(/connect\.facebook\.net|fbq\(|googleadservices|doubleclick/);
    }
    for (const file of ["index.html", "public/card/index.html"]) {
      const html = readFileSync(file, "utf8");
      const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/g)];
      expect(inline).toHaveLength(0);
      expect(html).not.toMatch(/googletagmanager|G-KKH9J3T42S|GTM-NCBCLJBB|GTM-NLGDMCHC/);
    }
    expect(sources[2]).toContain('"GTM-NCBCLJBB"');
    expect(sources[2]).not.toContain("GTM-NLGDMCHC");
    expect(sources[2]).toContain('"G-KKH9J3T42S"');
  });

  test("CSP only gains the Google hosts analytics needs", () => {
    const directives = Object.fromEntries(
      CSP.split(";").map((d) => {
        const [name, ...values] = d.trim().split(/\s+/);
        return [name, values];
      }),
    );
    expect(directives["script-src"]).toEqual(["'self'", "https://www.googletagmanager.com"]);
    expect(directives["connect-src"]).toEqual([
      "'self'",
      "https://api.web3forms.com",
      "https://www.googletagmanager.com",
      "https://*.google-analytics.com",
      "https://analytics.google.com",
      "https://*.analytics.google.com",
      "https://www.google.com",
    ]);
    expect(directives["img-src"]).toEqual([
      "'self'",
      "data:",
      "https://www.googletagmanager.com",
      "https://*.google-analytics.com",
    ]);
    expect(directives["default-src"]).toEqual(["'self'"]);
    expect(CSP).not.toMatch(/unsafe-eval/);
    expect(directives["script-src"].join(" ")).not.toMatch(/unsafe-inline/);
    expect(CSP).not.toMatch(/(^|\s)\*(\s|;|$)/);
    expect(directives["frame-ancestors"]).toEqual(["'none'"]);
    expect(directives["object-src"]).toEqual(["'none'"]);
  });

  test("SEO metadata, sitemap and robots are untouched", () => {
    const html = readFileSync("index.html", "utf8");
    expect(html).toMatch(/rel="canonical"\s+id="canonical-link"\s+href="https:\/\/ownerawayusa\.com\/"/);
    expect(html).toContain('content="index, follow, max-image-preview:large');
    expect(html).toContain("/js/canonical-init.js");
    const card = readFileSync("public/card/index.html", "utf8");
    expect(card).toContain('<link rel="canonical" href="https://ownerawayusa.com/card/">');
    expect(card).toContain('<meta name="robots" content="noindex,follow">');
    expect(readFileSync("public/robots.txt", "utf8")).toContain("Sitemap: https://ownerawayusa.com/sitemap.xml");
    expect(readFileSync("public/sitemap.xml", "utf8").match(/<loc>/g)).toHaveLength(4);
  });
});

test.describe("preview-only CSP for Tag Assistant", () => {
  const headers = readFileSync("public/_headers", "utf8");
  const policyOf = (text) =>
    Object.fromEntries(
      text
        .split("\n")
        .find((l) => l.trim().startsWith("Content-Security-Policy:"))
        .trim()
        .slice("Content-Security-Policy:".length)
        .split(";")
        .map((d) => d.trim())
        .filter(Boolean)
        .map((d) => {
          const [name, ...values] = d.split(/\s+/);
          return [name, values];
        }),
    );

  test("production headers and any non-preview context are returned untouched", () => {
    for (const context of ["production", undefined, "", "dev", "branch", "Production"]) {
      expect(headersForContext(headers, context)).toBe(headers);
    }
    expect(readFileSync("package.json", "utf8")).toContain('"build": "vite build && node scripts/preview-headers.mjs"');
  });

  for (const context of ["deploy-preview", "branch-deploy"]) {
    test(`${context} adds exactly Google's documented Tag Assistant hosts and nothing else`, () => {
      const base = policyOf(headers);
      const preview = policyOf(headersForContext(headers, context));

      expect(Object.keys(preview)).toEqual(Object.keys(base));
      for (const [name, values] of Object.entries(base)) {
        const extra = PREVIEW_ADDITIONS[name] || [];
        expect(preview[name]).toEqual([...values, ...extra]);
      }
      expect(PREVIEW_ADDITIONS).toEqual({
        "script-src": ["https://tagmanager.google.com"],
        "style-src": ["https://www.googletagmanager.com", "https://tagmanager.google.com", "https://fonts.googleapis.com"],
        "img-src": ["https://ssl.gstatic.com", "https://www.gstatic.com"],
        "font-src": ["https://fonts.gstatic.com", "data:"],
      });

      const flat = Object.values(preview).flat();
      expect(flat).not.toContain("'unsafe-eval'");
      expect(preview["script-src"]).not.toContain("'unsafe-inline'");
      expect(flat.join(" ")).not.toMatch(/netlify/i);
      // No wildcard beyond those already in the production policy.
      const wildcards = (p) => Object.values(p).flat().filter((v) => v.includes("*")).sort();
      expect(wildcards(preview)).toEqual(wildcards(base));
      // The other directives, and every other header line, are identical.
      for (const name of ["default-src", "connect-src", "frame-ancestors", "base-uri", "form-action", "object-src"]) {
        expect(preview[name]).toEqual(base[name]);
      }
      expect(headersForContext(headers, context).replace(/Content-Security-Policy:.*/, "")).toBe(
        headers.replace(/Content-Security-Policy:.*/, ""),
      );
    });
  }

  test("adding the hosts twice changes nothing, and a malformed headers file fails loudly", () => {
    const once = addPreviewHosts(headers);
    expect(addPreviewHosts(once)).toBe(once);
    expect(() => addPreviewHosts("/*\n  X-Frame-Options: DENY\n")).toThrow(/exactly one/);
    expect(() => addPreviewHosts(headers + "\n  Content-Security-Policy: default-src 'self'\n")).toThrow(/exactly one/);
  });

  test("the build step edits dist/_headers only for preview contexts", () => {
    const dir = mkdtempSync(join(tmpdir(), "oa-headers-"));
    const run = (context) => {
      const file = join(dir, `_headers-${context || "unset"}`);
      writeFileSync(file, headers);
      const env = { ...process.env };
      delete env.CONTEXT;
      if (context) env.CONTEXT = context;
      execFileSync("node", ["scripts/preview-headers.mjs", file], { env });
      return readFileSync(file, "utf8");
    };
    expect(run("production")).toBe(headers);
    expect(run(undefined)).toBe(headers);
    expect(run("deploy-preview")).toBe(headersForContext(headers, "deploy-preview"));
    expect(run("deploy-preview")).not.toBe(headers);
  });
});

// ------------------------------------------------------------------ consent

test.describe("consent", () => {
  test("nothing loads or is sent before a choice, even after interaction", async ({ page }) => {
    const net = await open(page);
    await expect(banner(page)).toBeVisible();

    await page.locator(".oa-header-cta").click();
    await page.waitForTimeout(300);

    expect(googleRequests(net)).toEqual([]);
    expect(await page.evaluate(() => window.__gtmStubLoaded)).toBeUndefined();
    const layer = await readDataLayer(page);
    expect(layer).toHaveLength(1);
    expect(layer[0].gtag.slice(0, 2)).toEqual(["consent", "default"]);
    expect(layer[0].gtag[2]).toEqual({
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
    expect(await page.evaluate((id) => window[`ga-disable-${id}`], GA_ID)).toBe(true);
    expect(await page.context().cookies()).toEqual([]);
  });

  test("Accept loads GTM exactly once, grants analytics only, and never advertising", async ({ page }) => {
    const net = await open(page);
    await accept(page).click();

    await expect.poll(() => page.evaluate(() => window.__gtmStubLoaded)).toBe(1);
    expect(googleRequests(net)).toEqual([GTM_URL]);
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
    await expect(banner(page)).toHaveCount(0);

    const layer = await readDataLayer(page);
    const updates = layer.filter((i) => i.gtag && i.gtag[1] === "update");
    expect(updates).toEqual([{ gtag: ["consent", "update", { analytics_storage: "granted" }] }]);
    expect(JSON.stringify(layer)).not.toMatch(/"ad_(storage|user_data|personalization)":"granted"/);
    expect(await page.evaluate((id) => window[`ga-disable-${id}`], GA_ID)).toBe(false);
    expect(await page.evaluate(() => window.OwnerAwayAnalytics.getConsent())).toBe("granted");
  });

  test("Accept and Reject are equally prominent", async ({ page }) => {
    await open(page);
    const style = (button) =>
      button.evaluate((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return [s.fontSize, s.fontWeight, s.color, s.backgroundColor, s.borderTopWidth, s.borderTopColor, r.width, r.height];
      });
    expect(await style(accept(page))).toEqual(await style(reject(page)));
  });

  test("Reject keeps everything off and is remembered across pages", async ({ page }) => {
    const net = await open(page);
    await reject(page).click();
    await expect(banner(page)).toHaveCount(0);

    await page.reload();
    await expect(banner(page)).toHaveCount(0);
    await page.goto("/card/");
    await expect(banner(page)).toHaveCount(0);

    expect(googleRequests(net)).toEqual([]);
    expect(await page.evaluate(() => window.__gtmStubLoaded)).toBeUndefined();
    expect(await pageViews(page)).toEqual([]);
    expect(await page.evaluate(() => window.OwnerAwayAnalytics.getConsent())).toBe("denied");
  });

  test("an accepted choice carries to the standalone card page", async ({ page }) => {
    await openAccepted(page);
    await page.goto("/card/");
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0]).toMatchObject({ page_path: "/card/", page_title: "Business Card" });
    await expect(banner(page)).toHaveCount(0);
  });

  test("withdrawal stops tracking, clears Google cookies, and keeps unrelated cookies", async ({ page, context, baseURL }) => {
    const net = await openAccepted(page);
    await context.addCookies([
      { name: "_ga", value: "GA1.1.123.456", url: baseURL },
      { name: `_ga_${GA_ID.slice(2)}`, value: "GS1.1.1.1", url: baseURL },
      { name: "unrelated", value: "keep", url: baseURL },
    ]);

    await page.locator(".oa-footer [data-oa-privacy-choices]").click();
    await expect(banner(page)).toBeFocused();
    await expect(banner(page)).toContainText("Analytics is currently on.");
    await reject(page).click();
    await expect(banner(page)).toHaveCount(0);

    expect((await context.cookies()).map((c) => c.name)).toEqual(["unrelated"]);
    expect(await page.evaluate((id) => window[`ga-disable-${id}`], GA_ID)).toBe(true);
    const updates = (await readDataLayer(page)).filter((i) => i.gtag && i.gtag[1] === "update");
    expect(updates.at(-1)).toEqual({ gtag: ["consent", "update", { analytics_storage: "denied" }] });

    const before = (await readDataLayer(page)).length;
    await page.locator(".oa-nav a[href='/faq']").click();
    await page.locator(".oa-header-cta").click();
    await page.waitForTimeout(300);
    expect((await readDataLayer(page)).length).toBe(before);

    await page.reload();
    expect(googleRequests(net)).toEqual([GTM_URL]);
    expect(await page.evaluate(() => window.__gtmStubLoaded)).toBeUndefined();
  });

  test("tracking can be turned back on from Privacy Choices", async ({ page }) => {
    await open(page, "/privacy");
    await reject(page).click();
    await page.locator("button[data-oa-privacy-choices]").last().click();
    await expect(banner(page)).toContainText("Analytics is currently off.");
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0].page_path).toBe("/privacy");
  });

  test("works by keyboard: Tab to Accept, Escape closes preferences and restores focus", async ({ page }) => {
    await open(page);
    // Order: the policy link in the text, then Accept, then Reject.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(accept(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(reject(page)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.__gtmStubLoaded)).toBe(1);

    const control = page.locator(".oa-footer [data-oa-privacy-choices]");
    await control.focus();
    await page.keyboard.press("Enter");
    await expect(banner(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(banner(page)).toHaveCount(0);
    await expect(control).toBeFocused();
  });

  test("choices expire after 12 months and on a version change", async ({ page }) => {
    await instrument(page);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("seeded")) {
        sessionStorage.setItem("seeded", "1");
        const old = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString();
        localStorage.setItem("oa-consent", JSON.stringify({ v: 1, analytics: "granted", ts: old }));
      }
    });
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
    expect(await page.evaluate(() => window.__gtmStubLoaded)).toBeUndefined();

    await page.evaluate(() => {
      localStorage.setItem("oa-consent", JSON.stringify({ v: 99, analytics: "granted", ts: new Date().toISOString() }));
    });
    await page.reload();
    await expect(banner(page)).toBeVisible();
  });

  test("withdrawing in one tab switches tracking off in another", async ({ page, context }) => {
    await openAccepted(page);
    const other = await context.newPage();
    await instrument(other);
    await other.goto("/privacy");
    await expect.poll(() => other.evaluate((id) => window[`ga-disable-${id}`], GA_ID)).toBe(false);

    await page.locator(".oa-footer [data-oa-privacy-choices]").click();
    await reject(page).click();
    await expect.poll(() => other.evaluate((id) => window[`ga-disable-${id}`], GA_ID)).toBe(true);
  });
});

// ------------------------------------------------------------------ campaigns

test.describe("campaign attribution", () => {
  test("the printed 2027 calendar QR URL is attributed in full after Accept", async ({ page, baseURL }) => {
    const net = await open(page, QR_PATH);
    expect(googleRequests(net)).toEqual([]);
    expect(await pageViews(page)).toEqual([]);

    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0]).toMatchObject({
      page_location: `${baseURL}/?${QR_QUERY}`,
      page_path: "/",
      referrer_type: "direct",
      page_referrer: "",
    });
  });

  test("campaign tags survive in-site navigation made before the visitor decides", async ({ page, baseURL }) => {
    await open(page, QR_PATH);
    await page.locator(".oa-nav a[href='/services']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/services");
    expect(await page.evaluate(() => location.search)).toBe("");

    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0]).toMatchObject({
      page_location: `${baseURL}/services?${QR_QUERY}`,
      page_path: "/services",
    });

    await page.locator(".oa-nav a[href='/faq']").click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(2);
    expect((await pageViews(page))[1]).toMatchObject({
      page_location: `${baseURL}/faq`,
      page_referrer: `${baseURL}/services`,
    });
  });

  test("rejecting discards campaign tags", async ({ page, baseURL }) => {
    await open(page, QR_PATH);
    await reject(page).click();
    await page.locator(".oa-nav a[href='/faq']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/faq");
    await page.locator(".oa-footer [data-oa-privacy-choices]").click();
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/faq`);
  });

  test("only recognized campaign labels are forwarded; personal data and click IDs are dropped", async ({ page, baseURL }) => {
    await open(
      page,
      "/?utm_source=Facebook&utm_medium=paid_social&utm_campaign=jane@example.com&utm_content=7755550142" +
        "&utm_term=temple%20ad&fbclid=abc123&gclid=zzz&email=jane@example.com&name=Jane",
    );
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/?utm_source=facebook&utm_medium=paid_social`);
    expect(JSON.stringify(await readDataLayer(page))).not.toMatch(/jane|7755550142|fbclid|gclid|abc123|temple/i);
  });

  test("the card page keeps its campaign tags for QR codes on printed cards", async ({ page, baseURL }) => {
    await open(page, "/card/?utm_source=business_card&utm_medium=qr&utm_campaign=pilot");
    await expect(banner(page)).toHaveCount(0);
    await privacyChoices(page).click();
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0]).toMatchObject({
      page_location: `${baseURL}/card/?utm_source=business_card&utm_medium=qr&utm_campaign=pilot`,
      page_path: "/card/",
    });
  });

  for (const [referer, type, sent] of [
    ["https://www.facebook.com/groups/abc?token=secret", "social", "https://www.facebook.com/"],
    ["https://l.instagram.com/?u=https%3A%2F%2Fprivate", "social", "https://l.instagram.com/"],
    ["https://www.google.com/search?q=owneraway+nevada", "search", "https://www.google.com/"],
    ["https://news.example.org/articles/1?session=9", "referral", "https://news.example.org/"],
  ]) {
    test(`referrer ${new URL(referer).hostname} is reduced to its origin as "${type}"`, async ({ page }) => {
      await open(page, "/", { referer });
      await accept(page).click();
      await expect.poll(async () => (await pageViews(page)).length).toBe(1);
      const view = (await pageViews(page))[0];
      expect(view).toMatchObject({ page_referrer: sent, referrer_type: type });
      expect(JSON.stringify(view)).not.toMatch(/secret|private|session|owneraway\+nevada/);
    });
  }
});

// ------------------------------------------------------------------ page views

test.describe("page views", () => {
  test("repeat visits to the same address do not double count", async ({ page }) => {
    await openAccepted(page);
    await page.locator(".oa-header a.oa-logo").click();
    await page.locator(".oa-header a.oa-logo").click();
    await page.evaluate(() => {
      history.replaceState(null, "", "/?x=1");
      history.replaceState(null, "", "/#section");
      location.hash = "#top";
    });
    await page.waitForTimeout(300);
    expect(await pageViews(page)).toHaveLength(1);

    await page.locator(".oa-nav a[href='/faq']").click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(2);
    await page.locator(".oa-nav a[href='/faq']").click();
    await page.waitForTimeout(300);
    expect(await pageViews(page)).toHaveLength(2);
  });

  test("client-side navigation, back and forward each count once", async ({ page }) => {
    await openAccepted(page, "/privacy");
    const paths = async () => (await pageViews(page)).map((v) => v.page_path);

    await page.locator(".oa-header a.oa-logo").click();
    await expect.poll(paths).toEqual(["/privacy", "/"]);
    await page.goBack();
    await expect.poll(paths).toEqual(["/privacy", "/", "/privacy"]);
    await page.goForward();
    await expect.poll(paths).toEqual(["/privacy", "/", "/privacy", "/"]);
  });

  test("reports known labels only, never raw queries or unknown paths", async ({ page, baseURL }) => {
    await open(page, "/does/not/exist?email=jane@example.com&phone=7755550142");
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0]).toMatchObject({
      page_location: `${baseURL}/not-found`,
      page_path: "/not-found",
      page_title: "Page Not Found",
    });
    expect(JSON.stringify(await readDataLayer(page))).not.toMatch(/jane|7755550142|does\/not/);
  });

  test("the card page never reports the founder's name as its title", async ({ page }) => {
    await openWithStoredChoice(page, "/card/", "granted");
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect(JSON.stringify(await readDataLayer(page))).not.toMatch(/Shivam|Shah/);
  });
});

// ------------------------------------------------------------------ engagement

test.describe("engagement events", () => {
  test("apply, email, phone and social clicks send only a category and location", async ({ page }) => {
    const clicks = [];
    const collect = async () => clicks.push(...(await readDataLayer(page)).filter(isClick));

    await openAccepted(page);
    await page.locator(".oa-header-cta").click();
    await page.locator(".oa-footer a[aria-label='OwnerAway on LinkedIn']").click();
    await page.locator(".oa-footer a[aria-label='OwnerAway on Instagram']").click();
    await page.locator(".oa-footer a[aria-label='OwnerAway on Facebook']").click();
    await collect();

    await page.goto("/privacy");
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    await page.locator(".oa-legal a[href^='mailto:']").first().click();
    await collect();

    await page.goto("/card/");
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    await page.locator("a[href^='tel:']").click();
    await page.locator("a[href^='mailto:']").click();
    await collect();

    expect(clicks.map((i) => [i.event, i.link_location, i.social_network].filter(Boolean).join(":"))).toEqual([
      "apply_click:header",
      "social_click:footer:linkedin",
      "social_click:footer:instagram",
      "social_click:footer:facebook",
      "email_click:legal_page",
      "phone_click:card",
      "email_click:card",
    ]);
    expect(JSON.stringify(clicks)).not.toMatch(/inquiry@|7756868696|linkedin\.com|instagram\.com|facebook\.com|mailto:|tel:/);
    for (const click of clicks) {
      expect(Object.keys(click).sort()).toEqual(
        [
          "event", "link_location", "page_location", "page_path", "page_referrer", "page_title",
          ...(click.social_network ? ["social_network"] : []),
        ].sort(),
      );
    }
  });

  test("clicks before consent or after rejection send nothing", async ({ page }) => {
    await open(page);
    await page.locator(".oa-header-cta").click();
    await page.locator(".oa-footer a[aria-label='OwnerAway on LinkedIn']").click();
    await reject(page).click();
    await page.locator(".oa-header-cta").click();
    await page.waitForTimeout(300);
    expect((await readDataLayer(page)).filter((i) => i.event)).toEqual([]);
  });
});

// ------------------------------------------------------------------ leads

test.describe("lead tracking", () => {
  test("a confirmed submission records one generate_lead with no personal data", async ({ page }) => {
    const net = await openAccepted(page, "/apply");
    await fillRequestForm(page);
    await waitForHumanSpeed(page);
    await submitRequest(page).click();

    await expect(page.locator(".oa-form-success")).toBeVisible();
    expect(net.formPosts).toHaveLength(1);
    expect(net.formPosts[0]).toMatchObject({ fullName: PII.name, email: PII.email, businessName: PII.business });

    const leads = await eventsOf(page, "generate_lead");
    expect(leads).toHaveLength(1);
    expect(Object.keys(leads[0]).sort()).toEqual(
      ["event", "lead_type", "page_location", "page_path", "page_referrer", "page_title"].sort(),
    );
    expect(leads[0].lead_type).toBe("pilot_request");

    const everything = JSON.stringify(await readDataLayer(page)) + net.external.join("\n");
    for (const fragment of PII_FRAGMENTS) expect(everything).not.toContain(fragment);
  });

  test("the form still works when analytics is rejected, and sends nothing", async ({ page }) => {
    const net = await open(page, "/apply");
    await reject(page).click();
    await fillRequestForm(page);
    await waitForHumanSpeed(page);
    await submitRequest(page).click();

    await expect(page.locator(".oa-form-success")).toBeVisible();
    expect(net.formPosts).toHaveLength(1);
    expect((await readDataLayer(page)).filter((i) => i.event)).toEqual([]);
    expect(googleRequests(net)).toEqual([]);
  });

  test("validation errors are not leads", async ({ page }) => {
    const net = await openAccepted(page, "/apply");
    await submitRequest(page).click();
    await expect(page.locator(".oa-err").first()).toBeVisible();
    expect(net.formPosts).toHaveLength(0);
    expect(await eventsOf(page, "generate_lead")).toEqual([]);
  });

  for (const mode of ["failure", "network"]) {
    test(`a ${mode === "failure" ? "rejected" : "failed"} submission is not a lead`, async ({ page }) => {
      const net = await openAccepted(page, "/apply", { web3forms: mode });
      await fillRequestForm(page);
      await waitForHumanSpeed(page);
      await submitRequest(page).click();

      await expect(page.locator(".oa-form-error")).toBeVisible();
      expect(net.formPosts).toHaveLength(1);
      expect(await eventsOf(page, "generate_lead")).toEqual([]);
    });
  }

  test("honeypot (bot) submissions are not leads and send nothing", async ({ page }) => {
    const net = await openAccepted(page, "/apply");
    await fillRequestForm(page);
    await page.locator("#botcheck").evaluate((el) => el.click());
    await submitRequest(page).click();

    await expect(page.locator(".oa-form-success")).toBeVisible();
    expect(net.formPosts).toHaveLength(0);
    expect(await eventsOf(page, "generate_lead")).toEqual([]);
  });

  // A submission counts (success screen and generate_lead) only when the HTTP
  // status is OK AND Web3Forms reports success:true. Every other combination
  // must show the existing error, keep the form, and record no lead.
  const responses = [
    [400, false, false],
    [500, false, false],
    [400, true, false],
    [500, true, false],
    [200, false, false],
    [200, true, true],
  ];
  for (const [status, success, accepted] of responses) {
    test(`HTTP ${status} with success:${success} ${accepted ? "is a confirmed lead" : "is not a lead and shows the error"}`, async ({ page }) => {
      const body = success ? { success: true } : { success: false, message: "Rejected" };
      const net = await openAccepted(page, "/apply", { web3formsResponse: { status, body } });
      await fillRequestForm(page);
      await waitForHumanSpeed(page);
      await submitRequest(page).click();

      if (accepted) {
        await expect(page.locator(".oa-form-success")).toBeVisible();
        await expect(page.locator(".oa-form-error")).toHaveCount(0);
        expect(net.formPosts).toHaveLength(1);
        expect(await eventsOf(page, "generate_lead")).toHaveLength(1);
        return;
      }

      await expect(page.locator(".oa-form-error")).toBeVisible();
      await expect(page.locator(".oa-form-error")).toContainText("something went wrong");
      await page.waitForTimeout(400);
      await expect(page.locator(".oa-form-success")).toHaveCount(0);
      // The visitor keeps what they typed and can retry.
      await expect(page.locator("#fullName")).toHaveValue(PII.name);
      expect(net.formPosts).toHaveLength(1);
      expect(await eventsOf(page, "generate_lead")).toEqual([]);
    });
  }

  test("HTTP 500 with a non-JSON body keeps the existing error handling and is not a lead", async ({ page }) => {
    const net = await openAccepted(page, "/apply", {
      web3formsResponse: { status: 500, contentType: "text/html", body: "<html><body>Internal Server Error</body></html>" },
    });
    await fillRequestForm(page);
    await waitForHumanSpeed(page);
    await submitRequest(page).click();

    await expect(page.locator(".oa-form-error")).toBeVisible();
    await expect(page.locator(".oa-form-success")).toHaveCount(0);
    expect(net.formPosts).toHaveLength(1);
    expect(await eventsOf(page, "generate_lead")).toEqual([]);
  });
});

// ------------------------------------------------------------------ refinements

test.describe("legal document versions", () => {
  test("Terms and Accessibility keep their dates; only the Privacy Policy shows the new one", async ({ page }) => {
    await open(page, "/terms");
    await reject(page).click();
    await expect(page.locator(".oa-legal-date")).toHaveText("Last updated: December 2, 2026");
    await page.goto("/accessibility");
    await expect(page.locator(".oa-legal-date")).toHaveText("Last updated: December 2, 2026");
    await page.goto("/privacy");
    await expect(page.locator(".oa-legal-date")).toHaveText("Last updated: December 20, 2026");
  });

  test("form submissions record each document's own version", async ({ page }) => {
    const net = await open(page, "/apply");
    await reject(page).click();
    await fillRequestForm(page);
    await waitForHumanSpeed(page);
    await submitRequest(page).click();
    await expect(page.locator(".oa-form-success")).toBeVisible();
    expect(net.formPosts[0]).toMatchObject({ termsVersion: "2026-12-02", privacyVersion: "2026-12-20" });
  });
});

test.describe("Privacy Policy wording", () => {
  const policyText = async (page) => {
    await open(page, "/privacy");
    await expect(page.locator(".oa-legal h1")).toHaveText("Privacy Policy");
    return (await page.locator(".oa-legal").innerText()).replace(/\s+/g, " ");
  };

  test("keeps all 17 sections, the SMS disclosures and the contact details", async ({ page }) => {
    await open(page, "/privacy");
    const headings = await page.locator(".oa-legal h2").allInnerTexts();
    expect(headings).toHaveLength(17);
    headings.forEach((h, i) => expect(h.startsWith(`${i + 1}. `)).toBe(true));
    const text = await policyText(page);
    for (const kept of [
      "Text messages (SMS) are optional.",
      "reply STOP to any message to stop receiving texts",
      "reply HELP to any message",
      "We do not sell, rent, or share your mobile phone number",
      "inquiry@ownerawayusa.com",
      "Global Privacy Control (GPC) signal",
    ]) {
      expect(text).toContain(kept);
    }
    await expect(page.locator(".oa-legal button[data-oa-privacy-choices]")).toBeVisible();
  });

  test("states the 365-day consent validity, expired-preference storage, and the logo session-storage entry", async ({ page }) => {
    const text = await policyText(page);
    expect(text).toContain("We treat an analytics choice as valid for up to 365 days, after which we ask again");
    expect(text).toContain("An expired preference may remain in your browser storage until it is replaced or you clear it");
    expect(text).not.toContain("up to 12 months");
    expect(text).toContain("oa-logo-intro");
    expect(text).toContain("session storage");
    expect(text).toContain("functional browser-session preference, not analytics or advertising");
  });

  test("describes referrers, page paths, retention and the disabled Google features precisely", async ({ page }) => {
    const text = await policyText(page);
    expect(text).toContain("External referring websites are reduced to their origin");
    expect(text).toContain("sanitized page path");
    expect(text).toContain("which may be retained");
    expect(text).toContain("retain user-level and event-level data for 14 months");
    expect(text).toContain("aggregated statistical reports may be retained longer");
    expect(text).toContain("disabled advertising features, remarketing, advertising personalization, and Google Signals");
    // No absolute claim about what Google can recognize.
    expect(text).not.toMatch(/recognizes your browser only on our website/);
    expect(text).not.toMatch(/no longer than 14 months/);
    // Consent-based Google Analytics is stated plainly next to the no-advertising-trackers statement.
    expect(text).toContain("and we do not use advertising trackers or cross-site behavioral tracking technologies");
    expect(text).toContain("We use Google Analytics only with your consent");
    expect(text).not.toMatch(/and We /);
  });

  test("describes the business card consent behavior", async ({ page }) => {
    const text = await policyText(page);
    expect(text).toContain("does not automatically display a consent banner");
    expect(text).toContain("only if a valid acceptance preference already exists in the same browser");
    expect(text).toContain("within the last 365 days");
    expect(text).toContain("explicitly accept through “Privacy Choices” on that page");
  });

  test("describes the implemented Global Privacy Control behavior and its limits", async ({ page }) => {
    const text = await policyText(page);
    for (const stated of [
      "If your browser exposes a Global Privacy Control (GPC) signal to our website, we keep optional analytics off on every page, including the digital business card",
      "we do not load Google Tag Manager or Google Analytics",
      "we do not send analytics events",
      "we ignore any earlier acceptance",
      "we delete the Google Analytics cookies this website set",
      "we do not accept an analytics choice",
      "we do not restore your earlier acceptance; we ask again before analytics can run",
      "Normal use of the website, including the request form, is unaffected",
      "navigator.globalPrivacyControl",
      "only when a page loads",
      "A browser that sends GPC only as a Sec-GPC request header, without making it available to web pages, may not be detected",
      "a change to your browser setting applies the next time you load a page",
      "Our Do Not Track behavior described above is unchanged",
    ]) {
      expect(text, stated).toContain(stated);
    }
    const gpcText = text.slice(
      text.indexOf("If your browser exposes a Global Privacy Control"),
      text.indexOf("Our Do Not Track behavior described above is unchanged"),
    );
    expect(gpcText.length).toBeGreaterThan(500);
    expect(gpcText).not.toMatch(/guarantee|fully compliant|ensures compliance|compliance with/i);
  });

  test("storage and cookie names have a space or punctuation on both sides", async ({ page }) => {
    const text = await policyText(page);
    for (const name of ["oa-theme", "oa-consent", "oa-logo-intro", "_ga_KKH9J3T42S", "utm_source", "Sec-GPC"]) {
      const glued = new RegExp(`[A-Za-z:,.]${name}|${name}[A-Za-z]`);
      expect(text, `"${name}" must not run into the surrounding words`).not.toMatch(glued);
      expect(text).toContain(name);
    }
    expect(text).toMatch(/(^|[\s(])_ga and _ga_KKH9J3T42S\)/);
  });
});

test.describe("campaign validation", () => {
  const hostile = [
    ["a person's name", "jane_smith", "jane"],
    ["a name with a space", "Jane Smith", "Jane"],
    ["an email address", "jane@example.com", "jane@"],
    ["a phone number", "7755550142", "7755550142"],
    ["a near-miss of a real value", "calendar_20277", "20277"],
    ["a real value with a suffix", "calendar_2027_jane", "jane"],
    ["markup", "<script>alert(1)</script>", "alert"],
    ["an encoded newline", "calendar_2027%0Ajane", "jane"],
    ["a URL", "https://evil.example/x", "evil"],
    ["a very long value", "a".repeat(500), "aaaaaaaaaa"],
    ["an empty value", "", ""],
  ];
  for (const [label, value, needle] of hostile) {
    test(`${label} is dropped from every campaign field`, async ({ page, baseURL }) => {
      const query = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id"]
        .map((k) => `${k}=${value}`)
        .join("&");
      await open(page, `/?${query}`);
      await accept(page).click();
      await expect.poll(async () => (await pageViews(page)).length).toBe(1);
      expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/`);
      expect(await page.evaluate(() => location.search)).toBe("");
      if (needle) expect(JSON.stringify(await readDataLayer(page))).not.toContain(needle);
    });
  }

  test("matching ignores case and emits only the registered spelling", async ({ page, baseURL }) => {
    await open(page, "/?utm_source=GNHT&utm_medium=Print&utm_campaign=CALENDAR_2027&utm_content=Qr_Code");
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/?${QR_QUERY}`);
  });

  test("with repeated parameters only the first value counts", async ({ page, baseURL }) => {
    await open(page, "/?utm_source=jane&utm_source=gnht&utm_medium=print&utm_medium=cpc");
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/?utm_medium=print`);
  });

  for (const [source, medium] of [
    ["facebook", "organic_social"], ["facebook", "paid_social"], ["instagram", "organic_social"],
    ["linkedin", "paid_social"], ["google", "cpc"], ["business_card", "qr"], ["flyer", "print"],
    ["merchandise", "qr"], ["gnht", "print"],
  ]) {
    test(`documented convention ${source} / ${medium} is accepted`, async ({ page, baseURL }) => {
      await open(page, `/?utm_source=${source}&utm_medium=${medium}`);
      await accept(page).click();
      await expect.poll(async () => (await pageViews(page)).length).toBe(1);
      expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/?utm_source=${source}&utm_medium=${medium}`);
    });
  }
});

test.describe("campaign carry-over before a decision", () => {
  const storageSnapshot = (page) =>
    page.evaluate(() => ({
      local: localStorage.length,
      // The site's own logo-intro flag (src/components/Logo.jsx) is the only
      // sessionStorage entry; no campaign data may be stored.
      session: Object.keys(sessionStorage).filter((k) => k !== "oa-logo-intro"),
      sessionValues: Object.values(sessionStorage).filter((v) => v !== "1"),
      cookie: document.cookie,
      name: window.name,
    }));

  test("the QR campaign survives a full page load with no storage and no requests", async ({ page, baseURL }) => {
    const net = await open(page, QR_PATH);
    await page.locator(".oa-legal-links a[href='/privacy']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/privacy");
    await expect(banner(page)).toBeVisible();
    expect(await page.evaluate(() => location.search)).toBe(`?${QR_QUERY}`);

    expect(await storageSnapshot(page)).toEqual({ local: 0, session: [], sessionValues: [], cookie: "", name: "" });
    expect(googleRequests(net)).toEqual([]);
    expect(await pageViews(page)).toEqual([]);

    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/privacy?${QR_QUERY}`);
  });

  test("it also survives the banner's own policy link", async ({ page }) => {
    await open(page, QR_PATH);
    await banner(page).getByRole("link", { name: "Privacy Policy" }).click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/privacy");
    expect(await page.evaluate(() => location.search)).toBe(`?${QR_QUERY}`);
  });

  test("it survives from the card page to the website", async ({ page }) => {
    await open(page, `/card/?${QR_QUERY}`);
    await page.locator("a[href='/privacy']").last().click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/privacy");
    expect(await page.evaluate(() => location.search)).toBe(`?${QR_QUERY}`);
  });

  test("section links that fall back to a full page load carry it too", async ({ page, baseURL }) => {
    await open(page, `/privacy?${QR_QUERY}`);
    await page.locator(".oa-footer a[href='/faq']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/faq");
    expect(await page.evaluate(() => location.search)).toBe(`?${QR_QUERY}`);

    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/faq?${QR_QUERY}`);
  });

  test("in-page links are left exactly as they were", async ({ page }) => {
    await open(page, QR_PATH);
    const link = page.locator(".oa-nav a[href='/faq']");
    await link.click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/faq");
    expect(await page.evaluate(() => location.search)).toBe("");
    await expect(link).toHaveAttribute("href", "/faq");
  });

  test("only recognized tags are carried, never other parameters", async ({ page }) => {
    await open(page, `/?email=jane@example.com&fbclid=zzz&${QR_QUERY}&utm_term=jane`);
    await page.locator(".oa-legal-links a[href='/privacy']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/privacy");
    expect(await page.evaluate(() => location.search)).toBe(`?${QR_QUERY}`);
  });

  test("nothing is carried once the visitor has chosen", async ({ page }) => {
    await open(page, QR_PATH);
    await reject(page).click();
    await page.locator(".oa-legal-links a[href='/privacy']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/privacy");
    expect(await page.evaluate(() => location.search)).toBe("");

    await page.evaluate(() => localStorage.clear());
    await page.goto(QR_PATH);
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    await page.locator(".oa-legal-links a[href='/privacy']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/privacy");
    expect(await page.evaluate(() => location.search)).toBe("");
  });
});

test.describe("addresses are cleaned before Google can see them", () => {
  test("unrecognized parameters are removed; recognized tags and the hash stay", async ({ page, baseURL }) => {
    await open(page, "/privacy?email=jane@example.com&fbclid=zzz&utm_source=gnht#texts");
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect(await page.evaluate(() => location.search + location.hash)).toBe("?utm_source=gnht#texts");
    expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/privacy?utm_source=gnht`);

    await page.evaluate(() => history.pushState(null, "", "/terms?email=jane@example.com"));
    await expect.poll(async () => (await pageViews(page)).length).toBe(2);
    expect(await page.evaluate(() => location.search)).toBe("");
    expect(JSON.stringify(await readDataLayer(page))).not.toMatch(/jane|email=|fbclid/);
  });

  test("the address is left alone while analytics is off", async ({ page }) => {
    await open(page, "/privacy?foo=bar");
    await reject(page).click();
    await page.reload();
    expect(await page.evaluate(() => location.search)).toBe("?foo=bar");
    await expect(page.locator(".oa-legal h1")).toHaveText("Privacy Policy");
  });

  test("Tag Assistant parameters survive the cleaning, before GTM loads, and never reach a payload", async ({ page, baseURL }) => {
    await instrument(page);
    const addressWhenGtmRequested = [];
    page.on("request", (r) => {
      if (r.url() === GTM_URL) addressWhenGtmRequested.push(page.url());
    });
    await page.goto(
      "/?email=jane@example.com&gtm_debug=1234567890123&gtm_auth=Ab_c-123&gtm_preview=env-5&gtm_foo=bar&fbclid=z&utm_source=gnht",
    );
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);

    expect(await page.evaluate(() => location.search)).toBe(
      "?utm_source=gnht&gtm_debug=1234567890123&gtm_auth=Ab_c-123&gtm_preview=env-5",
    );
    // GTM reads these from the address when it loads, so they must already be there.
    expect(addressWhenGtmRequested).toHaveLength(1);
    expect(addressWhenGtmRequested[0]).toContain("gtm_debug=1234567890123");
    expect(addressWhenGtmRequested[0]).toContain("gtm_preview=env-5");
    expect(addressWhenGtmRequested[0]).not.toMatch(/email|fbclid|gtm_foo/);

    expect((await pageViews(page))[0].page_location).toBe(`${baseURL}/?utm_source=gnht`);
    const everything = JSON.stringify(await readDataLayer(page));
    expect(everything).not.toMatch(/1234567890123|Ab_c-123|env-5|gtm_debug|gtm_auth|gtm_preview|jane|fbclid/);
  });

  test("the preview parameters are also kept on later pages and never put into events", async ({ page }) => {
    await open(page, "/?gtm_debug=1234567890123");
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    await page.evaluate(() => history.pushState(null, "", "/terms?gtm_debug=987654321&email=jane@example.com"));
    await expect.poll(async () => (await pageViews(page)).length).toBe(2);
    expect(await page.evaluate(() => location.search)).toBe("?gtm_debug=987654321");
    await page.locator(".oa-header-cta").click();
    await page.waitForTimeout(300);
    expect(JSON.stringify(await readDataLayer(page))).not.toMatch(/gtm_debug|987654321|1234567890123|jane/);
  });

  test("anything that is not a plain token is dropped", async ({ page }) => {
    await open(page, `/?gtm_debug=%3Cscript%3E&gtm_auth=a@b.c&gtm_preview=${"a".repeat(65)}`);
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect(await page.evaluate(() => location.search)).toBe("");
  });

  test("before a choice the parameters are left alone and are never carried to other pages", async ({ page }) => {
    await open(page, `/?gtm_debug=1234567890123&${QR_QUERY}`);
    expect(await page.evaluate(() => location.search)).toBe(`?gtm_debug=1234567890123&${QR_QUERY}`);
    await page.locator(".oa-legal-links a[href='/privacy']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/privacy");
    expect(await page.evaluate(() => location.search)).toBe(`?${QR_QUERY}`);
  });
});

test.describe("automatic GA4 events use sanitized context", () => {
  test("a global set precedes every page view and carries only sanitized values", async ({ page, baseURL }) => {
    await open(page, "/privacy?email=jane@example.com&utm_source=gnht", {
      referer: "https://www.facebook.com/groups/abc?token=secret",
    });
    expect((await readDataLayer(page)).filter((i) => i.gtag && i.gtag[0] === "set")).toEqual([]);

    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    await page.locator(".oa-header a.oa-logo").click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(2);

    const layer = await readDataLayer(page);
    layer.forEach((item, i) => {
      if (item.event !== "oa_page_view") return;
      expect(layer[i - 1]).toEqual({
        gtag: ["set", { page_location: item.page_location, page_title: item.page_title, page_referrer: item.page_referrer }],
      });
    });
    const sets = layer.filter((i) => i.gtag && i.gtag[0] === "set").map((i) => i.gtag[1]);
    expect(sets.at(-1)).toEqual({ page_location: `${baseURL}/`, page_title: "Home", page_referrer: `${baseURL}/privacy` });
    expect(JSON.stringify(sets)).not.toMatch(/jane|token|secret|email|groups/);
    expect(sets[0].page_referrer).toBe("https://www.facebook.com/");
  });
});

test.describe("withdrawal", () => {
  const fireGoogleTransports = (page) =>
    page.evaluate(async () => {
      const race = (promise) => Promise.race([promise, new Promise((resolve) => setTimeout(resolve, 400))]);
      navigator.sendBeacon("https://www.google-analytics.com/g/collect?v=2&n=beacon");
      await race(fetch("https://analytics.google.com/g/collect?v=2&n=fetch", { method: "POST", mode: "no-cors" }).catch(() => {}));
      await race(
        new Promise((resolve) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "https://www.google-analytics.com/g/collect?v=2&n=xhr");
          xhr.onloadend = resolve;
          xhr.send("x");
        }),
      );
      new Image().src = "https://www.google-analytics.com/g/collect?v=2&n=img";
      // Control: an allowed, non-Google request must still go through.
      await race(fetch("https://api.web3forms.com/ping", { mode: "no-cors" }).catch(() => {}));
      await new Promise((resolve) => setTimeout(resolve, 300));
    });

  test("every Google collection transport is dropped after withdrawal, other requests are not", async ({ page }) => {
    const net = await openAccepted(page);
    await fireGoogleTransports(page);
    expect(net.external.filter((u) => /collect/.test(u))).toHaveLength(4);
    expect(net.formPosts).toHaveLength(1);

    await page.locator(".oa-footer [data-oa-privacy-choices]").click();
    await reject(page).click();
    net.external.length = 0;
    await fireGoogleTransports(page);
    expect(net.external).toEqual([]);
    expect(net.formPosts).toHaveLength(2);
  });

  test("they are dropped before any choice too", async ({ page }) => {
    const net = await open(page);
    await fireGoogleTransports(page);
    expect(net.external).toEqual([]);
    expect(net.formPosts).toHaveLength(1);
  });
});


// ------------------------------------------------------------------ appearance

for (const theme of ["light", "dark"]) {
  test(`banner text and buttons meet WCAG AA contrast (${theme} theme)`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("oa-theme", t), theme);
    await open(page);
    for (const selector of [".oa-ac__title", ".oa-ac__text", ".oa-ac__btn", ".oa-ac__link"]) {
      expect(await contrast(page, selector)).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test.describe("business card (/card/) has no banner and never grants consent itself", () => {
  const cardIsClean = async (page) => {
    await expect(banner(page)).toHaveCount(0);
    await expect(page.locator("#oa-ac, .oa-ac")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.classList.contains("oa-ac-open"))).toBe(false);
    expect(await page.evaluate(() => getComputedStyle(document.body).paddingBottom)).toBe("0px");
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue("--oa-ac-height"))).toBe("");
  };

  test("first visit: no banner, pop-up, overlay or reserved spacing, and nothing is sent", async ({ page }) => {
    const net = await open(page, "/card/");
    await cardIsClean(page);
    await page.waitForTimeout(500);
    await cardIsClean(page);

    expect(googleRequests(net)).toEqual([]);
    expect(await page.evaluate(() => window.__gtmStubLoaded)).toBeUndefined();
    expect((await readDataLayer(page)).filter((i) => i.event)).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
    // Visiting the card must never record a choice on the visitor's behalf.
    expect(await page.evaluate(() => localStorage.getItem("oa-consent"))).toBeNull();
    expect(await page.evaluate(() => window.OwnerAwayAnalytics.getConsent())).toBeNull();
  });

  test("it respects an earlier acceptance on the website", async ({ page }) => {
    const net = await openWithStoredChoice(page, "/card/", "granted");
    await expect.poll(() => page.evaluate(() => window.__gtmStubLoaded)).toBe(1);
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect((await pageViews(page))[0]).toMatchObject({ page_path: "/card/", page_title: "Business Card" });
    expect(googleRequests(net)).toEqual([GTM_URL]);
    await cardIsClean(page);
  });

  test("the choice is shared with the website both ways (accept on the site, then the card)", async ({ page }) => {
    await openAccepted(page, "/");
    await page.goto("/card/");
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    await cardIsClean(page);
  });

  for (const [label, choice, options] of [
    ["rejected", "denied", {}],
    ["expired (over 12 months old)", "granted", { ageDays: 400 }],
    ["recorded under an outdated version", "granted", { version: 99 }],
  ]) {
    test(`a ${label} choice keeps GTM unloaded and silent, still without a banner`, async ({ page }) => {
      const net = await openWithStoredChoice(page, "/card/", choice, options);
      await page.waitForTimeout(600);
      await cardIsClean(page);
      expect(googleRequests(net)).toEqual([]);
      expect(await page.evaluate(() => window.__gtmStubLoaded)).toBeUndefined();
      expect((await readDataLayer(page)).filter((i) => i.event)).toEqual([]);
    });
  }

  test("a choice withdrawn on the website switches the card off", async ({ page }) => {
    const net = await openAccepted(page, "/");
    await page.locator(".oa-footer [data-oa-privacy-choices]").click();
    await reject(page).click();
    await page.goto("/card/");
    await page.waitForTimeout(600);
    await cardIsClean(page);
    expect(googleRequests(net)).toEqual([GTM_URL]); // only the earlier accepted visit
    expect(await page.evaluate(() => window.__gtmStubLoaded)).toBeUndefined();
  });

  test("Privacy Choices opens settings only when selected, and accepting there starts tracking", async ({ page }) => {
    const net = await open(page, "/card/");
    await expect(privacyChoices(page)).toBeVisible();
    await expect(banner(page)).toHaveCount(0);

    await privacyChoices(page).click();
    await expect(banner(page)).toBeFocused();
    await expect(banner(page)).toContainText("Analytics is currently off.");
    expect(googleRequests(net)).toEqual([]);

    await accept(page).click();
    await expect(banner(page)).toHaveCount(0);
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect(googleRequests(net)).toEqual([GTM_URL]);
    await expect(privacyChoices(page)).toBeFocused();
    await cardIsClean(page);
  });

  test("Privacy Choices can reject or close without any tracking", async ({ page }) => {
    const net = await open(page, "/card/");
    await privacyChoices(page).click();
    await page.keyboard.press("Escape");
    await cardIsClean(page);
    await privacyChoices(page).click();
    await reject(page).click();
    await cardIsClean(page);
    expect(await page.evaluate(() => window.OwnerAwayAnalytics.getConsent())).toBe("denied");
    expect(googleRequests(net)).toEqual([]);
  });

  test("the settings panel is readable on the dark card", async ({ page }) => {
    await open(page, "/card/");
    await privacyChoices(page).click();
    for (const selector of [".oa-ac__title", ".oa-ac__text", ".oa-ac__btn"]) {
      expect(await contrast(page, selector)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("the card's own features are intact", async ({ page }) => {
    // Browsers with the Web Share API open the native sheet; force the card's
    // own fallback panel (copy link / QR code) so it can be exercised.
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
    await open(page, "/card/");
    await expect(page.locator("h1")).toHaveText("Shivam Shah");
    await expect(page.locator("a[href='./shivam-shah.vcf']")).toBeVisible();
    await expect(page.locator("#share-card")).toBeVisible();
    await expect(page.locator(".showcase img")).toBeVisible();
    await expect(page.locator("a[href='tel:+17756868696']")).toBeVisible();
    await expect(page.locator("a[href='mailto:inquiry@ownerawayusa.com']")).toBeVisible();
    await page.locator("#share-card").click();
    await expect(page.locator("#share-panel")).toBeVisible();
    await page.locator("#show-qr").click();
    await expect(page.locator("#share-qr img.qr")).toBeVisible();
    await cardIsClean(page);
  });
});

test.describe("Global Privacy Control (navigator.globalPrivacyControl === true)", () => {
  // Chromium does not expose the property, so tests define it. sessionStorage
  // `__gpcOff` lets a test switch the signal off for later page loads.
  async function openWithGpc(page, url, { seed = null, gpc = true, options = {} } = {}) {
    const net = await instrument(page, options);
    await page.addInitScript(
      (arg) => {
        if (arg.gpc !== null && sessionStorage.getItem("__gpcOff") !== "1") {
          Object.defineProperty(navigator, "globalPrivacyControl", { value: arg.gpc, configurable: true });
        }
        if (arg.seed && !sessionStorage.getItem("__seeded")) {
          sessionStorage.setItem("__seeded", "1");
          localStorage.setItem(
            "oa-consent",
            JSON.stringify({ v: 1, analytics: arg.seed, ts: new Date().toISOString() }),
          );
        }
      },
      { gpc, seed },
    );
    await page.goto(url);
    return net;
  }

  const storedRecord = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("oa-consent")));
  const seedCookies = (page) =>
    page.context().addCookies([
      { name: "_ga", value: "GA1.1.111.222", domain: "localhost", path: "/" },
      { name: "_ga_KKH9J3T42S", value: "GS2.1.s1", domain: "localhost", path: "/" },
      { name: "oa_unrelated", value: "keep", domain: "localhost", path: "/" },
    ]);
  const cookieNames = async (page) => (await page.context().cookies()).map((c) => c.name).sort();

  const nothingGoogle = async (page, net) => {
    expect(googleRequests(net)).toEqual([]);
    expect(await page.evaluate(() => window.__gtmStubLoaded)).toBeUndefined();
    expect((await readDataLayer(page)).filter((i) => i.event)).toEqual([]);
    expect(await page.evaluate(() => window.dataLayer.filter((i) => i && i[0] === "consent" && i[1] === "update").length)).toBe(0);
  };

  const explanation = async (page) => {
    await privacyChoices(page).click();
    await expect(banner(page)).toBeVisible();
    await expect(banner(page)).toContainText("Global Privacy Control (GPC) signal");
    await expect(banner(page)).toContainText("cannot be turned on while the signal is active");
    await expect(banner(page)).toContainText("we will ask you again");
    await expect(accept(page)).toHaveCount(0);
    await expect(reject(page)).toHaveCount(0);
    await expect(banner(page).getByRole("link", { name: "Privacy Policy" })).toBeVisible();
  };

  test("first visit: no banner, GTM stays unloaded, nothing is sent or stored", async ({ page }) => {
    const net = await openWithGpc(page, "/");
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForTimeout(500);
    await expect(banner(page)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.classList.contains("oa-ac-open"))).toBe(false);
    await nothingGoogle(page, net);
    expect(await page.context().cookies()).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem("oa-consent"))).toBeNull();
  });

  test("Privacy Choices stays available and explains the browser preference, with no Accept option", async ({ page }) => {
    const net = await openWithGpc(page, "/");
    await explanation(page);
    await expect(banner(page)).toContainText("Analytics is currently off.");
    await banner(page).getByRole("button", { name: "Close" }).click();
    await expect(banner(page)).toHaveCount(0);
    await expect(privacyChoices(page).first()).toBeFocused();

    await privacyChoices(page).click();
    await page.keyboard.press("Escape");
    await expect(banner(page)).toHaveCount(0);
    await nothingGoogle(page, net);
  });

  test("previously granted consent is overridden: record marked denied, GA cookies cleared, nothing sent", async ({ page }) => {
    await seedCookies(page);
    const net = await openWithGpc(page, "/", { seed: "granted" });
    await expect.poll(() => storedRecord(page).then((r) => r.analytics)).toBe("denied");
    expect((await storedRecord(page)).gpc).toBe(true);
    expect(await page.evaluate(() => window.OwnerAwayAnalytics.getConsent())).toBe("denied");
    expect(await cookieNames(page)).toEqual(["oa_unrelated"]);
    await page.waitForTimeout(500);
    await expect(banner(page)).toHaveCount(0);
    await nothingGoogle(page, net);
  });

  test("a previously denied choice is left exactly as the visitor made it", async ({ page }) => {
    const net = await openWithGpc(page, "/", { seed: "denied" });
    await page.waitForTimeout(400);
    const record = await storedRecord(page);
    expect(record.analytics).toBe("denied");
    expect(record.gpc).toBeUndefined();
    await expect(banner(page)).toHaveCount(0);
    await nothingGoogle(page, net);
  });

  test("analytics cookie cleanup uses the existing mechanism and only touches Google Analytics cookies", async ({ page }) => {
    await seedCookies(page);
    expect(await cookieNames(page)).toEqual(["_ga", "_ga_KKH9J3T42S", "oa_unrelated"]);
    await openWithGpc(page, "/");
    await expect.poll(() => cookieNames(page)).toEqual(["oa_unrelated"]);
  });

  test("business card: no banner, no GTM, cookies cleared, Privacy Choices explains", async ({ page }) => {
    await seedCookies(page);
    const net = await openWithGpc(page, "/card/", { seed: "granted" });
    await expect.poll(() => storedRecord(page).then((r) => r.analytics)).toBe("denied");
    await page.waitForTimeout(500);
    await expect(banner(page)).toHaveCount(0);
    expect(await cookieNames(page)).toEqual(["oa_unrelated"]);
    await nothingGoogle(page, net);
    await expect(page.locator("h1")).toHaveText("Shivam Shah");
    await explanation(page);
  });

  test("business card first visit with GPC records nothing and sends nothing", async ({ page }) => {
    const net = await openWithGpc(page, "/card/");
    await page.waitForTimeout(500);
    await expect(banner(page)).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("oa-consent"))).toBeNull();
    await nothingGoogle(page, net);
  });

  test("acceptance cannot override an active GPC signal, including one written by another tab", async ({ page, context }) => {
    const net = await openWithGpc(page, "/");
    await explanation(page);

    const other = await context.newPage();
    const otherNet = await instrument(other);
    await other.addInitScript(() => {
      Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    });
    await other.goto("/");
    await other.evaluate(() =>
      localStorage.setItem("oa-consent", JSON.stringify({ v: 1, analytics: "granted", ts: new Date().toISOString() })),
    );
    await expect.poll(() => storedRecord(page).then((r) => r.analytics)).toBe("denied");
    expect((await storedRecord(page)).gpc).toBe(true);
    await other.waitForTimeout(300);
    await nothingGoogle(page, net);
    await nothingGoogle(other, otherNet);
    await other.close();
  });

  test("a stored acceptance written while GPC is active is overridden on the next load", async ({ page }) => {
    const net = await openWithGpc(page, "/");
    await page.evaluate(() =>
      localStorage.setItem("oa-consent", JSON.stringify({ v: 1, analytics: "granted", ts: new Date().toISOString() })),
    );
    await page.reload();
    await expect.poll(() => storedRecord(page).then((r) => r.analytics)).toBe("denied");
    expect((await storedRecord(page)).gpc).toBe(true);
    await nothingGoogle(page, net);
  });

  test("when GPC is turned off later, the earlier acceptance is not restored and a fresh choice is required", async ({ page }) => {
    const net = await openWithGpc(page, "/", { seed: "granted" });
    await expect.poll(() => storedRecord(page).then((r) => r.gpc)).toBe(true);
    await nothingGoogle(page, net);

    await page.evaluate(() => sessionStorage.setItem("__gpcOff", "1"));
    await page.reload();
    await expect(banner(page)).toBeVisible();
    await expect(accept(page)).toBeVisible();
    expect(await page.evaluate(() => window.OwnerAwayAnalytics.getConsent())).toBeNull();
    await page.waitForTimeout(400);
    await nothingGoogle(page, net);

    // The card must not treat the overridden acceptance as valid either.
    await page.goto("/card/");
    await page.waitForTimeout(500);
    await expect(banner(page)).toHaveCount(0);
    await nothingGoogle(page, net);

    // Only a fresh, explicit acceptance resumes analytics.
    await page.goto("/");
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect(await page.evaluate(() => window.__gtmStubLoaded)).toBe(1);
    expect((await storedRecord(page)).gpc).toBeUndefined();
  });

  test("a denial the visitor chose themselves survives GPC being turned off", async ({ page }) => {
    const net = await openWithGpc(page, "/", { seed: "denied" });
    await page.evaluate(() => sessionStorage.setItem("__gpcOff", "1"));
    await page.reload();
    await page.waitForTimeout(400);
    await expect(banner(page)).toHaveCount(0);
    expect(await page.evaluate(() => window.OwnerAwayAnalytics.getConsent())).toBe("denied");
    await nothingGoogle(page, net);
  });

  test("zero Google requests across navigation, links and engagement under GPC", async ({ page }) => {
    const net = await openWithGpc(page, "/", { seed: "granted" });
    await page.locator(".oa-nav a[href='/faq']").click();
    await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/faq");
    await page.goBack();
    await page.mouse.wheel(0, 2000);
    for (const selector of ["a[href^='mailto:']", "a[href^='tel:']", "a[href*='linkedin.com']", "a[href*='facebook.com']", "a[href*='instagram.com']"]) {
      const link = page.locator(selector).first();
      if (await link.count()) await link.click({ force: true });
    }
    await page.goto("/apply");
    await page.goto("/not-a-page");
    await page.waitForTimeout(700);
    await nothingGoogle(page, net);
    expect(net.external.filter((u) => /collect|google|gtm|analytics/i.test(u))).toEqual([]);
  });

  test("Google transports are dropped under GPC while other requests still work", async ({ page }) => {
    const net = await openWithGpc(page, "/");
    await page.evaluate(async () => {
      navigator.sendBeacon("https://www.google-analytics.com/g/collect?v=2");
      new Image().src = "https://www.google-analytics.com/g/collect?v=2&n=img";
      await fetch("https://analytics.google.com/g/collect?v=2", { method: "POST", mode: "no-cors" }).catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(googleRequests(net)).toEqual([]);
  });

  test("the request form works normally with GPC on and sends nothing to Google", async ({ page }) => {
    const net = await openWithGpc(page, "/apply");
    await expect(banner(page)).toHaveCount(0);
    await fillRequestForm(page);
    await waitForHumanSpeed(page);
    await submitRequest(page).click();
    await expect(page.locator(".oa-form-success")).toBeVisible();
    expect(net.formPosts).toHaveLength(1);
    expect(net.formPosts[0]).toMatchObject({ fullName: PII.name, email: PII.email });
    await nothingGoogle(page, net);
  });

  test("validation still works with GPC on", async ({ page }) => {
    const net = await openWithGpc(page, "/apply");
    await submitRequest(page).click();
    await expect(page.locator(".oa-err").first()).toBeVisible();
    expect(net.formPosts).toHaveLength(0);
    await nothingGoogle(page, net);
  });

  test("a QR campaign visit under GPC sends nothing and never stores campaign data", async ({ page }) => {
    const net = await openWithGpc(page, QR_PATH);
    await page.waitForTimeout(500);
    await nothingGoogle(page, net);
    expect(await page.evaluate(() => Object.keys(localStorage))).not.toContain("oa-campaign");
    expect(await page.evaluate(() => location.search)).toBe(`?${QR_QUERY}`);
  });

  for (const [label, gpc] of [["absent", null], ["false", false]]) {
    test(`GPC ${label}: the normal banner, acceptance and withdrawal are unchanged`, async ({ page }) => {
      const net = await openWithGpc(page, "/", { gpc });
      await expect(banner(page)).toBeVisible();
      await accept(page).click();
      await expect.poll(async () => (await pageViews(page)).length).toBe(1);
      expect(googleRequests(net)).toEqual([GTM_URL]);
      expect((await storedRecord(page)).gpc).toBeUndefined();

      await page.locator(".oa-footer [data-oa-privacy-choices]").click();
      await expect(accept(page)).toBeVisible();
      await expect(reject(page)).toBeVisible();
      await reject(page).click();
      expect(await page.evaluate(() => window.OwnerAwayAnalytics.getConsent())).toBe("denied");
    });
  }

  test("Do Not Track alone changes nothing: the banner still appears and acceptance works", async ({ page }) => {
    const net = await instrument(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
    });
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
    await accept(page).click();
    await expect.poll(async () => (await pageViews(page)).length).toBe(1);
    expect(googleRequests(net)).toEqual([GTM_URL]);
  });

  test("GPC explanation panel is readable (WCAG AA contrast)", async ({ page }) => {
    await openWithGpc(page, "/");
    await privacyChoices(page).click();
    for (const selector of [".oa-ac__title", ".oa-ac__text", ".oa-ac__btn", ".oa-ac__link"]) {
      expect(await contrast(page, selector)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test("banner does not block navigation or the request form", async ({ page }) => {
  await open(page);
  await page.locator(".oa-nav a[href='/faq']").click();
  await expect.poll(() => page.evaluate(() => location.pathname)).toBe("/faq");
  await page.locator("#apply").scrollIntoViewIfNeeded();
  await submitRequest(page).click();
  await expect(page.locator(".oa-err").first()).toBeVisible();
  await expect(banner(page)).toBeVisible();
});

for (const size of [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 393, height: 851 },
]) {
  test.describe(`mobile ${size.width}x${size.height}`, () => {
    test.use({ viewport: size, isMobile: true, hasTouch: true });

    test("banner fits, has 44px targets and does not hide the page end", async ({ page }) => {
      await open(page, "/");
      const box = await banner(page).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      // Compact: at most 30% of the screen (it was ~45% before the refinement).
      expect(box.height).toBeLessThanOrEqual(size.height * 0.3);
      await expect(page.locator(".oa-ac__title")).toBeHidden();

      for (const button of [accept(page), reject(page)]) {
        const b = await button.boundingBox();
        expect(b.height).toBeGreaterThanOrEqual(44);
        expect(b.width).toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const lastBottom = await page.evaluate(() => document.querySelector(".oa-footer-bottom").getBoundingClientRect().bottom);
      expect(lastBottom).toBeLessThanOrEqual(box.y + 1);
    });

    test("the card shows no banner, keeps its full height, and has a tappable Privacy Choices link", async ({ page }) => {
      await open(page, "/card/");
      await expect(banner(page)).toHaveCount(0);
      expect(await page.evaluate(() => getComputedStyle(document.body).paddingBottom)).toBe("0px");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      const link = await privacyChoices(page).boundingBox();
      expect(link.height).toBeGreaterThanOrEqual(44);
      await privacyChoices(page).tap();
      await expect(banner(page)).toBeVisible();
      const box = await banner(page).boundingBox();
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
    });

    test("preferences panel stays compact and its three controls fit and stay equal", async ({ page }) => {
      await open(page);
      await reject(page).click();
      await page.locator("button[data-oa-privacy-choices]").last().tap();
      await expect(banner(page)).toContainText("Analytics is currently off.");
      const box = await banner(page).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      expect(box.height).toBeLessThanOrEqual(size.height * 0.4);
      const a = await accept(page).boundingBox();
      const r = await reject(page).boundingBox();
      expect(a.width).toBeCloseTo(r.width, 0);
      expect(a.height).toBeCloseTo(r.height, 0);
      expect(a.height).toBeGreaterThanOrEqual(44);
      const close = await banner(page).getByRole("button", { name: "Close" }).boundingBox();
      expect(close.height).toBeGreaterThanOrEqual(36);
    });

    test("tapping Accept works and removes the banner and its page padding", async ({ page }) => {
      await open(page);
      await accept(page).tap();
      await expect(banner(page)).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.classList.contains("oa-ac-open"))).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    test("the mobile menu still opens with the banner showing", async ({ page }) => {
      await open(page);
      await page.getByRole("button", { name: "Open menu" }).tap();
      await expect(page.locator("#mobile-nav")).toBeVisible();
    });
  });
}
