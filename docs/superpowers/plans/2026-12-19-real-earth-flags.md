# Real Earth, maps and flags Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Real-Earth globe and logo, real country maps, flags everywhere a country is named, faint flag behind country pages.
**Architecture:** One-off asset scripts write static files to `public/` (textures, poster, logo, maps, borders, flags); `src/lib/flags.ts` maps slugs to files; components render `<img>`s; the globe loads texture and borders by URL from data attributes.
**Spec:** `docs/superpowers/specs/2026-12-19-real-earth-flags-design.md`

## Global Constraints
Budgets as in the spec; every asset path is absolute from site root and passed through `src`/`href`/`data-*` attributes (never built inside JS) so previews can rewrite them; images have width/height; decorative flags/maps have `alt=""`.

## Review Focus
1. No WebGL / reduced motion → poster image shows the real Earth with borders and pins (Task 2 e2e).
2. Texture fails to load → globe still works (plain ocean colour) and no page error (Task 2 e2e with route abort).
3. Long country names with a flag at 390 px → no overflow (Task 3 e2e).
4. Flag layer never lowers heading/text contrast below 4.5:1 (Task 3: existing contrast test + check).
5. Schengen gets the EU flag and a multi-country map (Task 1 unit).

### Task 1: Assets and lookup
Files: `scripts/make-earth-assets.py`, `scripts/make-maps.mjs`, `public/globe/{earth-2k,earth-1k,poster}.webp`, `public/globe/borders.json`, `public/brand/earth-64.webp`, `public/maps/<slug>.svg`, `public/flags/<slug>.svg` + `LICENSE.txt`, `src/lib/flags.ts` (`FLAG_CODE`, `flagSrc(slug): string`, `mapSrc(slug): string`), `tests/unit/flags.test.ts`.
Tests: every country with a guide has a flag and a map file; map files < 15 KB with a `<path`; schengen → `eu`; borders.json has `borders` (array of [lon,lat] lines) and `covered` keyed by slug; textures and poster exist under size limits.
Commit `earth: assets, maps and flags`.

### Task 2: Real globe and logo
Files: `globe-scene.ts` (textured sphere with lights, blue atmosphere, border lines, jade outlines for covered countries; dots removed), `globe-loader.ts` (passes `data-earth-hi/lo`, `data-borders`), `Globe.astro` (poster `<img>` + SVG overlay with borders, arcs, pins), `Header.astro` (logo `<img>`), remove `land-dots.json` and its script/test use. Tests: e2e poster img present; aborted texture → no page error and canvas live; logo img present; globe budget.
Commit `earth: real globe and logo`.

### Task 3: Flags, maps and faint flag background
Files: `src/components/Flag.astro`, `CountryMap.astro`, `GuideHero.astro` (`flag` prop → faint `<img class="flag-bg">`), country hub, guide page, country cards, compare headers, checker options, About credits. Tests: e2e flags present in each place; hub shows map; flag-bg present and `aria-hidden`; no overflow at 390 px; contrast suite green.
Commit `earth: flags and maps on pages`.

### Task 4: Launch
Full unit + e2e + budgets; screenshots 390/1280; merge, push `main`, preview, tag `v1.5.0`.
