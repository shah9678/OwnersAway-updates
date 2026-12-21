# OwnerAway — complete website (ready to run)

Complete Vite + React project for ownerawayusa.com. Single-page marketing site
with anchor navigation, plus /privacy and /terms pages.

## What's included
- Hero with background photo, badge, play-button CTA
- Problem/Solution, How It Works, stat bar, Services, Industries,
  Owner Concerns, Trust, Founder Story, Meet the Team, comparison table,
  FAQ accordion, pilot application form
- Light/dark theme toggle (saved per visitor, defaults to system preference)
- Logo with large tagline + SM mark (light + dark variants, auto-switching)
- Working application form -> emails via Web3Forms (key already set in src/data.js)
  with revenue range + concern fields and a Terms/Privacy consent line
- Privacy Policy (/privacy) and Terms of Service (/terms) + footer links
- Robust mobile menu navigation (iOS-safe scrolling)
- Social links: LinkedIn / Instagram / Facebook (footer)
- Netlify SPA redirect (public/_redirects) so deep links & refreshes work

## Run it
```bash
npm install
npm run dev
```

## Deploy (Netlify)
Push to the GitHub repo Netlify is connected to. public/_redirects handles
SPA routing. After deploys, test in a private tab (assets cache hard).

## Edit content
Nearly all text lives in src/data.js — nav, hero, steps, services,
industries, team, FAQ, form options, social URLs, and the Web3Forms key.

## Analytics (Google Tag Manager + GA4)
Container `GTM-NCBCLJBB`, GA4 property `G-KKH9J3T42S`. GA4 is configured
inside the GTM container; there is no gtag.js on the site.

- `public/js/analytics.js` (loaded by `index.html` and `public/card/index.html`)
  owns consent, loads GTM **only after a visitor accepts**, and pushes the
  events below. `public/css/analytics.css` styles the consent banner.
- No consent, or "Reject": no Google script is loaded and nothing is sent.
  "Privacy Choices" (footer of every page, and on the card) reopens the choice;
  withdrawing stops tracking and deletes the `_ga*` cookies. The choice is kept
  in `localStorage` (`oa-consent`) and treated as valid for 365 days; an
  expired record may stay in storage until replaced or cleared, but is ignored.
- Global Privacy Control: when `navigator.globalPrivacyControl === true`,
  analytics stays off on every page including `/card/`. GTM and GA4 are not
  loaded, no events or consent pings are sent, an earlier acceptance is
  overridden (the record is rewritten as a denial marked `gpc: true`), the
  `_ga*` cookies are removed with the normal cleanup, and no banner is shown.
  "Privacy Choices" stays available and explains the browser preference, with
  no Accept button. When GPC is later off, the earlier acceptance is **not**
  restored: a record marked `gpc: true` is ignored and the banner asks again
  (a denial the visitor chose themselves is kept). Do Not Track is not read.
  Limits: detection is client-side only and evaluated at page load. Browsers
  that send only the `Sec-GPC` request header and do not expose the property to
  pages are not detected (a static host cannot read request headers; honoring
  the header would need an edge function, which was deliberately not added).
  The property is not exposed by Chromium by default, so tests define it.
- The business card (`/card/`) never shows the banner or reserves space for
  it. It respects a choice already made on the website (accepted: analytics on;
  unknown, rejected, withdrawn, or expired: GTM is not loaded and nothing is
  sent), never grants consent itself, and its discreet "Privacy Choices" link
  opens the settings only when selected.
- Advertising consent is always denied. Do not add Google Ads or Meta Pixel
  tags without updating the consent banner, the Privacy Policy, and
  `public/_headers`.
- dataLayer events: `oa_page_view` (once per real address change, including
  client-side navigation), `apply_click`, `email_click`, `phone_click`,
  `social_click`, and `generate_lead` (fired by `src/components/ApplyForm.jsx`
  only after Web3Forms confirms success, via `src/lib/analytics.js`). Events
  carry only a category/location label, never contact details, link
  destinations, or form values.
- Campaign links: only values in the `UTM_ALLOWED` list at the top of
  `public/js/analytics.js` are forwarded, and what is sent is the list entry,
  never the visitor's text (so a name, email, or phone number in a link cannot
  reach GA4). Matching ignores case. **Register a new campaign in that list
  (and deploy) before printing or publishing a link that uses it**; an unlisted
  value is dropped, leaving the visit attributed only by the values that are
  listed. Registered today:
  - `utm_source`: gnht, facebook, instagram, linkedin, google, business_card,
    flyer, merchandise
  - `utm_medium`: print, qr, organic_social, paid_social, cpc
  - `utm_campaign`: calendar_2027, pilot
  - `utm_content`: qr_code, flyer, card, post, ad
  - `utm_term`, `utm_id`: none (not used)

  The printed QR URL
  `?utm_source=gnht&utm_medium=print&utm_campaign=calendar_2027&utm_content=qr_code`
  must keep working: do not remove those four entries.
- Before a visitor decides, the campaign lives in memory only. To survive a
  full page load without storing anything, links to our own pages (and the
  section-link fallback in `src/lib/scrollTo.js`) carry the recognized tags in
  the URL as they are used. This does not cover typing a URL, bookmarks, or
  links not clicked from the page. After a choice nothing is carried.
- With analytics on, the address bar is cleaned to the page plus recognized
  tags (the hash is kept), so Google's own automatic events cannot read
  anything else from the URL. Google's tag otherwise sends the raw URL, title
  and referrer on events it creates itself, so `analytics.js` pushes a global
  `gtag('set', {page_location, page_title, page_referrer})` before every page
  view, and a network gate drops Google collection requests whenever analytics
  is not granted (verified: `ga-disable` alone let an Enhanced Measurement
  `scroll` through after withdrawal).
- The Privacy Policy has its own version (`PRIVACY_VERSION` in `src/data.js`);
  Terms and Accessibility use `LEGAL_VERSION`.
- New routes: add them to `ROUTES` in `public/js/analytics.js` (unknown paths
  are reported as `/not-found`), alongside `src/App.jsx` and `public/_redirects`.
- Tests: `npm run test:analytics` (Playwright; builds the site and serves it
  with `vite preview`; Google is stubbed, nothing is sent). If no Playwright
  browser is installed, run `npx playwright install chromium` or set
  `PW_CHANNEL=msedge` / `PW_CHANNEL=chrome`. An opt-in suite exercises Google's
  real `gtag.js` with every collection request intercepted and discarded:
  `LIVE_GOOGLE_TAG=1 npx playwright test tests/google-tag.live.spec.js`.
- GA4 must have **Enhanced measurement turned off** (Admin > Data streams >
  web stream). Left on, GA4 sends its own `page_view`/`scroll` events using the
  raw URL and referrer, which the site cannot override.
- Hosting: production is served by Netlify (`public/_headers` and
  `public/_redirects` are Netlify files). The CSP allows only the Google hosts
  analytics needs; GTM must not use Custom HTML or Custom JavaScript tags.
- Tag Assistant preview: it needs a few extra Google hosts. `npm run build`
  runs `scripts/preview-headers.mjs`, which adds exactly those hosts (Google's
  documented "Preview Mode" list) to `dist/_headers` only for Netlify deploy
  previews and branch deploys (`CONTEXT=deploy-preview|branch-deploy`).
  Production and local builds keep `public/_headers` unchanged. While
  connected, the page address keeps `gtm_debug`, `gtm_auth` and `gtm_preview`
  (plain-token values only); they never enter an analytics payload.
- Rollback: pause or roll back the GTM container version (stops all
  collection immediately), or revert the analytics commit and redeploy.

## Notes
- Legal pages are templates — have an attorney review before heavy promotion.
- Founder/team photos: currently initials placeholders; swap to <img> with
  the provided .oa-avatar-img class when you have headshots.
