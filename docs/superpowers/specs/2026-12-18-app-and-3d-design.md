# GlobalPath: installable app and 3D motion layer — design

Date: 2026-12-18. Builds on v1.0.0 (branch `phase-0-1`).

## Intent

The owner wants GlobalPath to be both a website and a phone app, "high end", "fully animated 3D", with the latest information. The business goal is unchanged: traffic first, ad income from that traffic, a licensed-consultancy tab later. Most visitors are Pakistanis on mid- and low-end Android phones, often on mobile data.

## Goals

- The site installs as an app on Android (and iPhone via Add to Home Screen): own icon, full screen, opens offline for pages and tools already used.
- A clearly 3D, animated first impression, and motion across the site that makes it feel like a premium app.
- Every fact stays sourced and dated; nothing older than 90 days at launch.
- Later (phase B), the same app goes on Google Play.

## Non-goals

- No separate native code base (React Native, Flutter). One code base serves site and app.
- No iPhone App Store release in this work.
- No new countries in this work.

## Anti-goals (failure even if it "works")

- Content pages that load slowly on a budget Android phone or on mobile data. Speed is a Google ranking signal, and ranking is the traffic.
- 3D that blocks reading: text must show before any 3D loads.
- Motion that ignores `prefers-reduced-motion`, data saver, or phones without WebGL.
- Ad code placed where Google's policies forbid it (AdSense is for web pages; apps need the approved WebView or AdMob routes).

## Constraints

- Existing tests, budgets and data rules from v1.0.0 stay: content pages load at most 100 KB gzip JS; facts carry source and `checked_on`; summaries 50–160 characters; Urdu home stays RTL.
- The 3D globe is a lazy chunk whose file name contains `globe` (already excluded from the 100 KB page budget); its own cap is 200 KB gzip.
- Hosting stays static (Cloudflare Pages). No server code in this work.

## Approaches considered

1. **WebGL globe on the home page, CSS 3D and motion everywhere else** (chosen). The home page gets a real 3D, interactive globe; content pages get 3D made with CSS transforms, which costs almost nothing to load. High-end feel where the first impression is made; content pages stay fast for search ranking.
2. **WebGL scene on every page.** Most dramatic, but adds 150 KB+ and GPU work to every page, drains budget phones and slows the pages Google ranks. Works against the traffic goal. Rejected.
3. **Pre-rendered 3D video or Lottie clips.** Looks 3D but costs megabytes of data per page and cannot be interacted with. Rejected.

For the app: installable web app now (approved by the owner), Play Store package of the same app in phase B once the site is live on its domain.

## Design

### A. Installable app (PWA)

- `manifest.webmanifest`: name "GlobalPath", short name "GlobalPath", start URL `/`, display `standalone`, theme `#05161A`, background `#05161A`, icons 192 and 512 px plus a maskable 512 px, generated from the logo; shortcuts to Kharcha planner and Checklist.
- A small hand-written service worker (no framework): precaches the site shell (CSS, fonts, home, planner, checklist, offline page); caches each guide page the visitor opens (stale-while-revalidate, newest 40 kept); falls back to an offline page that lists the guides saved on this phone. Never caches ad or analytics requests.
- "Install app" button in the header, shown only when the browser offers installation; on iPhone Safari it opens a short sheet: Share → Add to Home Screen.
- Checklist ticks and planner inputs already persist in local storage; they keep working offline.

### B. 3D and motion

- **Home globe (WebGL, three.js, lazy).** A dark globe drawn as jade dots for land, with an atmosphere glow; animated flight arcs leave Lahore, Karachi and Islamabad for each destination; destination pins are tappable and set the country in the route picker; slow auto-rotation, drag to turn, pauses when off screen or the tab is hidden. A static SVG poster of the same view shows first and stays in place when the globe is skipped: reduced motion, data saver, no WebGL, or under 2 GB device memory. Loads after the page is idle.
- **Guide hero: 3D passport (CSS).** A green passport-style booklet (generic: no state emblem, no official wording, GlobalPath mark only) opens in 3D and the visa stamp for the country and purpose lands on the page, once on load. Static open passport under reduced motion.
- **Kharcha planner.** Totals count up to their new value; the cost breakdown is a 3D stacked bar (CSS) whose segments resize when inputs change.
- **Page-to-page.** Cross-document View Transitions (CSS only): the hero title and header glide between pages, so the site moves like an app. Browsers without support navigate normally.
- **Country cards.** Depth tilt follows the pointer on desktop only; on touch, a pressed-in depth effect on tap.
- All motion is off under `prefers-reduced-motion`.

### C. Latest information

- All facts were checked between 15 and 18 December 2026. `npm run check:stale` must report nothing at launch.
- The planner and guides keep showing "Last checked" dates and "estimate" tags.

### D. Phase B: Google Play (after the site is live on its domain)

- Package the same app as a Trusted Web Activity (Bubblewrap or PWABuilder), add `/.well-known/assetlinks.json`, prepare the store listing text and screenshots.
- Owner: Play developer account (USD 25 once; new personal accounts must run a 12-tester, 14-day closed test).
- How ads run inside the Play app (AdSense through an approved route or AdMob) is decided then, against Google's policy at that time.

## Verification

- e2e: manifest linked and valid; service worker registers; a visited guide reloads offline; offline page lists saved guides; install button hidden when not installable; globe chunk not requested under reduced motion or data saver; poster always present; globe canvas appears after idle (swiftshader); passport is static under reduced motion; no horizontal overflow at 390 px.
- Budgets: content pages ≤ 100 KB gzip JS; globe chunk ≤ 200 KB gzip.
- Screenshots at 390 and 1280 px, light and reduced-motion.

## Left to the builder

Land dots come from Natural Earth 110m land (public domain), baked at build time into a small array; the globe also runs on the Urdu home. Exact easing curves, arc colours within the ink/jade/saffron palette, the land-dot density, and service-worker cache names.
