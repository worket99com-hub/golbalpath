# GlobalPath premium pass — design

Date: 2026-12-18. Builds on v1.1.0 (branch `app-and-3d`). Approved by the owner in chat ("haan").

## Intent

The owner asked for a more premium site and chose all four directions: the whole site dark and cinematic, an own 3D picture for every country, more animation, and better type and spacing. They also want ready-to-upload HTML files. Goals from earlier specs hold: traffic first (fast pages, readable guides), ads later.

## Goals

- Every page uses the dark, cinematic look of the home hero, with readable body text (WCAG AA, 4.5:1).
- Every country has an original, layered illustration of a landmark scene that moves in depth with pointer and scroll, shown on its country page and each of its guides.
- Sections reveal on scroll, money facts count up when they come into view, card grids enter in a short stagger.
- A fluid, magazine-like type scale with a narrower reading column and more space between sections.
- A zip of the built HTML site the owner can drag onto Netlify or Cloudflare Pages.

## Non-goals and anti-goals

- No WebGL outside the home globe; no photos (licences, weight).
- No hidden content without JavaScript: reveal effects only apply once scripts run; no-JS and reduced-motion visitors see everything at once.
- Printing stays black on white.
- No national emblems, flags or religious sites in the scenes.

## Approaches

1. **Layered SVG scenes with CSS 3D parallax** (chosen): original drawings in 3–4 layers moved by a tiny script; a few KB each, crisp, fast on budget phones.
2. three.js landmark models per country: heavy, breaks the 100 KB page budget. Rejected.
3. Photographs: licensing and data cost. Rejected.

## Design

- **Theme tokens:** page `#061A1E`, glass cards `rgba(255,255,255,.04)` with a jade hairline `rgba(61,220,151,.16)` and backdrop blur, text `#E3F1EC`, muted `#9DBDB4`, headings `#FFFFFF`, links `#6EE7B7`, saffron accents. Inputs dark. Warnings on a saffron-tinted dark panel. A soft jade glow at the top of main content.
- **Scenes:** Turkey (domes and minarets over the Bosphorus), UAE (Burj Khalifa skyline and dunes), UK (Elizabeth Tower and Thames), Canada (CN Tower, lake, pines), Saudi Arabia (Riyadh towers over dunes and palms), Germany (Brandenburg Gate), Italy (Colosseum and cypresses), Schengen (old-town rooftops and Alps), USA (Statue of Liberty and skyline), Australia (Harbour Bridge and harbour), Qatar (dhow and Doha skyline). Layers: sky glow, far, landmark, near. Pointer moves layers on desktop; scroll moves them everywhere; static under reduced motion.
- **Motion:** `[data-reveal]` sections rise 18 px and fade in once; `[data-count]` money facts count up (600 ms) when first seen below the fold; country and tool cards stagger 60 ms apart.
- **Type:** fluid steps (h1 up to 3.6 rem), body 1.0625 rem / 1.7, reading column 40 rem, section gaps doubled.

## Verification

- Contrast check of body text, labels and links on home, a guide, the planner, the checklist and a Pakistan guide: ≥ 4.5:1.
- Print media renders a white page with dark text.
- Every country slug has a scene; scenes render on hubs and guides; layers move after scroll/pointer; static under reduced motion.
- Reveal: sections visible after scrolling; nothing hidden with reduced motion or without JavaScript.
- Existing budgets, overflow and e2e suites stay green.
