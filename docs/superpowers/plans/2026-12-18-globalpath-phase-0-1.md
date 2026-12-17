# GlobalPath Phase 0–1 (Bunyad + Launch) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the first public version of GlobalPath: a fast static visa site for Pakistani passport holders with 10 country hubs, their visit/study/work guides, the Kharcha Planner, the Personal Checklist, Pakistan process guides, Updates, legal pages and AdSense-ready infrastructure.

**Architecture:** Astro static site. All facts live in YAML/Markdown content collections validated by zod schemas; every fact carries `source` + `checked_on`. Pages are generated from the collections. The two tools are small vanilla-TypeScript islands whose maths lives in pure, unit-tested modules under `src/lib/`. Hosting: Cloudflare Pages via GitHub; content editing via Sveltia CMS at `/admin`.

**Tech Stack:** Node 22, Astro 7.5.2 (pin exact), TypeScript, zod (via `astro/zod`), Vitest 5.1.2, Python Playwright + pytest 9 for e2e, `@astrojs/sitemap`, satori 0.67.0 + @resvg/resvg-js 2.6.2 (OG images), Sveltia CMS 5.10.0 (loaded from its CDN in `/admin`), fontsource fonts (Instrument Sans, Unbounded, Noto Nastaliq Urdu 5.3.1).

**Spec:** Claude Doc "GlobalPath visa platform: plan aur phases" — https://claude.ai/artifact/6kc2xNt1EiRcN9dVmM4Tmm (sections: Tools ki tafseel, Data, Traffic aur SEO, Ads, Phases → Phase 0 and Phase 1).

## Global Constraints

- Audience: Pakistani passport holders; currency shown to users is PKR, formatted with lakh grouping: `Rs 6,27,000`.
- Every fact in content has `source` (https URL) and `checked_on` (ISO date). A fact older than **90 days** shows a visible "may be outdated" note and is listed by `npm run check:stale`; it never fails the build.
- Amounts that are not official are marked `estimate: true` and shown with the word "andaza" (Urdu UI) / "estimate" (English UI).
- JavaScript shipped on any content page ≤ **100 KB gzip**; LCP target < **2.5 s** on mobile. No Tailwind runtime, no CDN JS on content pages (fonts are self-hosted via fontsource).
- 3D globe: home page only, lazy-loaded after first paint; never on content pages. (Phase 1 may ship the home without it; the globe is optional polish in Task 9.)
- URL structure (trailing slash, `build.format: 'directory'`): `/`, `/visa/{country}/`, `/visa/{country}/{visit|study|work}/`, `/tools/kharcha-planner/`, `/tools/checklist/`, `/pakistan/{slug}/`, `/updates/{slug}/`, `/ur/…` for Urdu.
- Phase 1 countries (slugs): `uae`, `saudi-arabia`, `qatar`, `uk`, `canada`, `usa`, `australia`, `germany`, `italy`, `turkey`, plus a `schengen` hub page explaining shared Schengen rules.
- Origin cities for the planner (codes): `LHE` Lahore, `KHI` Karachi, `ISB` Islamabad, `PEW` Peshawar, `MUX` Multan, `SKT` Sialkot.
- Travel styles: `budget` (sasta), `standard` (darmiyana), `comfort` (aaram). Planner buffer: **10 %** of subtotal.
- Ads: no ad inside a tool or between form fields; one slot under each tool result; in-article slot every ~3 screens on long guides; mobile anchor via AdSense auto-ads setting; every slot reserves its height (no layout shift). Slots render nothing until `PUBLIC_ADSENSE_CLIENT` is set. Never ask visitors to click ads.
- Legal: no job placement, no paid advice, no "visa guaranteed" wording anywhere. Every work guide shows the warning that working on a visit/Umrah/non-work visa is a punishable offence (BE&OE). Every page footer carries the disclaimer link.
- "Ghalti batayein" (report an error) link: `mailto:worket99.com@gmail.com` with the page URL in the subject.
- Languages: English content in Phase 1; UI strings in English and Urdu (Urdu script, `dir="rtl"`); `/ur/` home page in Urdu; hreflang on pages that have both.
- No personal data leaves the browser in Phase 1.

## Review Focus

1. A city has no flight data for the chosen origin → planner shows "no fare data from {origin}" for the flight line, totals exclude it and say so; never `NaN`/`Rs 0`. (Task 5 test `flights missing for origin`.)
2. A shared link with edited parameters (`days=-5`, `style=xyz`, `city=nowhere`, `travellers=999`) → values clamp to range or fall back to defaults; page renders. (Task 6 tests in `urlstate.test.ts`.)
3. Content uses a currency absent from `fx.json` → build fails with a message naming the file and currency, instead of showing a wrong PKR figure. (Task 3 test `unknown currency throws`; Task 2 content test `all currencies in fx`.)
4. Facebook/Instagram in-app browsers block `localStorage` → checklist ticks still work for the session; no exception. (Task 8 test `safeStorage falls back to memory`.)
5. A guide fact is older than 90 days → the page shows the outdated note next to that fact and `check:stale` lists it, while the build still succeeds. (Task 2 tests in `freshness.test.ts`; Task 12 script test.)

---

## File Structure

```
astro.config.mjs            site, i18n (en default, ur), sitemap, build.format directory
src/content.config.ts       collections: countries, guides, cities, pakistan, updates + zod schemas
src/content/countries/*.yaml
src/content/guides/{country}-{purpose}.yaml
src/content/cities/{city}.yaml
src/content/pakistan/*.md
src/content/updates/*.md
src/data/fx.json            PKR per 1 unit of each currency + source + checked_on
src/data/documents.yaml     document library (id → titles, how-to)
src/lib/money.ts            toPKR, formatPKR
src/lib/freshness.ts        daysSince, isStale
src/lib/cost.ts             computeTripCost
src/lib/checklist.ts        buildChecklist
src/lib/urlstate.ts         encodeState, decodeState
src/lib/storage.ts          safeStorage
src/lib/i18n.ts             t, dir, otherLangPath
src/i18n/en.json, ur.json   UI strings
src/layouts/Base.astro      head/meta/hreflang/analytics, header, footer, ad script gate
src/components/*.astro      Header, Footer, Picker, AdSlot, Fact, LastVerified, Breadcrumbs, Warning
src/components/tools/       CostPlanner.astro + cost-planner.client.ts, Checklist.astro + checklist.client.ts, sharecard.ts
src/pages/…                 routes listed in Global Constraints + about/privacy/contact/disclaimer, og/[...slug].png.ts
public/admin/index.html, public/admin/config.yml, public/ads.txt, public/robots.txt (generated in Task 11)
scripts/check-stale.mjs, scripts/js-budget.mjs
tests/unit/*.test.ts        Vitest
tests/e2e/conftest.py       serves dist/ on 127.0.0.1:4329, Playwright chromium (swiftshader)
tests/e2e/test_*.py
```

---

### Task 1: Scaffold, design tokens, base layout (Phase 0)

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `src/layouts/Base.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/styles/tokens.css`, `src/styles/base.css`, `src/pages/index.astro`, `tests/e2e/conftest.py`, `tests/e2e/test_smoke.py`, `.gitignore`

**Interfaces:**
- Produces: `Base.astro` props `{ title: string; description: string; lang?: 'en'|'ur'; path: string; altPath?: string; noindex?: boolean; ogImage?: string }`; npm scripts `dev`, `build`, `test` (vitest run), `e2e` (`npm run build && pytest tests/e2e -q`).

- [ ] **Step 1:** `npm create astro@latest` equivalent by hand: `npm i astro@7.5.2 @astrojs/sitemap` and dev deps `vitest@5.1.2 typescript`. Pin exact versions (`save-exact=true` in `.npmrc`). Read the Astro 7 docs for content collections and i18n before Task 2 and note any API differences from this plan in the commit message.
- [ ] **Step 2: Write the failing e2e smoke test** `test_home_renders`: GET `/` returns 200, `<html lang="en">`, `<title>` contains "GlobalPath", header nav has links to `/visa/` hubs area and `/tools/kharcha-planner/`, footer has links `/privacy/`, `/disclaimer/`, and a `mailto:worket99.com@gmail.com` link.
- [ ] **Step 3:** Run `npm run e2e` → FAIL (no build).
- [ ] **Step 4:** Implement tokens (colours carried from the old site: ink `#05161A`, jade `#3DDC97`, saffron `#F4B740`; fonts Unbounded for display, Instrument Sans for body, Noto Nastaliq Urdu for `:lang(ur)`), Base layout, Header, Footer, placeholder home. `conftest.py` starts `python3 -m http.server 4329 -d dist` in a fixture and launches chromium with `--use-gl=swiftshader`.
- [ ] **Step 5:** `npm run e2e` → PASS.
- [ ] **Step 6: Commit** `scaffold astro site with base layout`.

### Task 2: Content schemas, freshness, fact components

**Files:**
- Create: `src/content.config.ts`, `src/lib/freshness.ts`, `src/components/Fact.astro`, `src/components/LastVerified.astro`, `src/data/documents.yaml`, `src/content/countries/turkey.yaml`, `src/content/guides/turkey-visit.yaml`, `src/content/cities/istanbul.yaml` (fixture values marked `estimate: true` until Task 14 researches them)
- Test: `tests/unit/freshness.test.ts`, `tests/unit/schema.test.ts`, `tests/unit/content.test.ts`

**Interfaces:**
- Produces:
  - `daysSince(checkedOn: string, today: Date): number`; `isStale(checkedOn: string, today: Date, maxDays = 90): boolean`
  - zod schemas exported from `src/content.config.ts`: `money = {amount: number ≥ 0, currency: /^[A-Z]{3}$/}`; `fact(inner) = {value: inner, source: url, checked_on: date string, estimate?: boolean}`;
  - `country = {slug, name_en, name_ur, iso2, currency, region, schengen: boolean, purposes: ('visit'|'study'|'work')[], summary_en, insurance_per_day?: money, official_links: {label_en, url}[]}`
  - `guide = {country, purpose, visa_name, summary_en (≤ 300 chars), fee: fact(money), processing_days: fact({min,max}), apply_where: fact(string), apply_url: url, documents: {id, when?: {employment?: string[], sponsor?: boolean, minor?: boolean, travelled?: string[]}, note_en?}[], steps_en: string[], refusal_tips_en: string[], warnings_en: string[], funds_rule?: fact({kind:'per_day'|'fixed', amount: money}), insurance_required: boolean, refusal_rate?: fact({year, rate}), main_city?: string, faq: {q_en, a_en}[], official_links: {label_en, url}[]}`
  - `city = {slug, country, name_en, name_ur, tiers: Record<'budget'|'standard'|'comfort', {hotel_night: money, food_day: money, transport_day: money}>, attractions_per_person: money, itinerary_en: {day: number, items: string[]}[], flights: Partial<Record<Origin, {low: number, high: number}>> (PKR, return, per person), peak_months: number[], peak_multiplier: number (default 1.2), source, checked_on, estimate?: boolean}`
  - `Fact.astro` props `{ label: string; fact: Fact<unknown>; display: string }` renders value, a source link, and the outdated note when stale.

- [ ] **Step 1: Write failing tests.** `freshness.test.ts`: `daysSince('2026-09-19', new Date('2026-12-18'))` → 90; `isStale('2026-09-19', 2026-12-18)` → false; `isStale('2026-09-18', 2026-12-18)` → true. `schema.test.ts`: guide fixture without `fee.source` → parse fails with path `fee.source`; currency `'eur'` fails. `content.test.ts`: every `currency` used in countries/guides/cities exists in `src/data/fx.json`; every guide `documents[].id` exists in `documents.yaml`; every guide `country` and `main_city` resolve.
- [ ] **Step 2:** `npx vitest run tests/unit` → FAIL.
- [ ] **Step 3:** Implement schemas (collections use the `glob`/`file` loaders), `freshness.ts`, the three fixture files and the components. `content.test.ts` loads YAML with the `yaml` package directly (not via Astro).
- [ ] **Step 4:** `npx vitest run tests/unit` → PASS; `npm run build` passes.
- [ ] **Step 5: Commit** `content schemas with source and freshness on every fact`.

### Task 3: Money and FX

**Files:**
- Create: `src/lib/money.ts`, `src/data/fx.json`
- Test: `tests/unit/money.test.ts`

**Interfaces:**
- Produces: `type Money = {amount: number; currency: string}`; `type FX = {checked_on: string; source: string; pkr_per: Record<string, number>}`; `toPKR(m: Money, fx: FX): number` (rounded to whole rupees; `PKR` passes through); `formatPKR(n: number): string`.

- [ ] **Step 1: Failing tests:** `toPKR({amount: 90, currency:'EUR'}, {pkr_per:{EUR:300}})` → 27000; PKR passthrough; `toPKR({amount:1,currency:'JPY'}, fx)` throws `Unknown currency JPY in fx.json`; `formatPKR(627000)` → `'Rs 6,27,000'`; `formatPKR(1234567)` → `'Rs 12,34,567'`; `formatPKR(0)` → `'Rs 0'`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (`Intl.NumberFormat('en-IN')` for grouping). `fx.json` starts from the old site's 15 Dec 2026 rates (SAR 74.37, AED 75.97, GBP 358.15, USD 276.80, EUR 299.35, CAD 192.30, AUD 180.20, QAR 75.90) plus TRY researched in Task 14, with source URL. **Step 4:** Run → PASS. **Step 5: Commit** `money helpers with lakh formatting`.

### Task 4: Country hub and guide pages

**Files:**
- Create: `src/pages/visa/index.astro`, `src/pages/visa/[country]/index.astro`, `src/pages/visa/[country]/[purpose].astro`, `src/components/Breadcrumbs.astro`, `src/components/AdSlot.astro`, `src/components/Warning.astro`
- Test: `tests/e2e/test_guides.py`

**Interfaces:**
- Consumes: collections and `Fact.astro` (Task 2), `toPKR`/`formatPKR` (Task 3).
- Produces: `AdSlot.astro` props `{ kind: 'result'|'in-article'; minHeight: number }`.

- [ ] **Step 1: Failing e2e** `test_turkey_visit_guide`: `/visa/turkey/visit/` shows the visa name, the fee in PKR (`Rs `) with a source link, processing days, "Last verified" with a date, the official apply link, sections in this order: summary, documents, kharcha (planner mount point `#kharcha-planner`), timeline, refusal tips, official links, FAQ; breadcrumb JSON-LD present; `/visa/turkey/` lists only purposes in the country's `purposes`; `/visa/turkey/work/` returns 404 when `work` is not listed. `test_work_warning`: a work guide fixture page contains the BE&OE warning text.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `getStaticPaths` from collections; in-article AdSlot after the documents section and after refusal tips; Warning component on every `purpose === 'work'` page. **Step 4:** Run → PASS. **Step 5: Commit** `country hubs and guide pages from content`.

### Task 5: Cost engine

**Files:**
- Create: `src/lib/cost.ts`
- Test: `tests/unit/cost.test.ts`

**Interfaces:**
- Consumes: `toPKR` (Task 3), `city`/`guide`/`country` types (Task 2).
- Produces:
  - `type Origin = 'LHE'|'KHI'|'ISB'|'PEW'|'MUX'|'SKT'`; `type Style = 'budget'|'standard'|'comfort'`
  - `type TripInput = {origin: Origin; city: string; days: number; travellers: number; style: Style; month: number}`
  - `type CostLine = {key: 'visa'|'flights'|'hotel'|'food'|'transport'|'attractions'|'insurance'|'buffer'; pkr: number; range?: [number, number]; missing?: boolean}`
  - `computeTripCost(input, city, guide, country, fx) → {lines: CostLine[]; subtotalPKR: number; totalPKR: number; perPersonPKR: number; fundsPKR: number | null; flightsMissing: boolean}`
- Rules: nights = max(days − 1, 1); rooms = ceil(travellers / 2); flights = midpoint of `{low, high}` × travellers with `range`; peak month multiplies hotel and flights by `peak_multiplier`; insurance only when `guide.insurance_required` and `country.insurance_per_day` exists; buffer = round(10 % of subtotal); `fundsPKR` = `per_day` → amount × days × travellers, `fixed` → amount × travellers, none → null.

- [ ] **Step 1: Failing tests** with fixture `fx {EUR: 300}`, city standard tier hotel 50 EUR, food 20 EUR, transport 5 EUR, attractions 30 EUR, flights `LHE {low:150000, high:210000}`, peak_months `[7]`, guide fee 90 EUR, insurance_required true, country insurance 1 EUR/day:
  - `standard trip`: `{origin:'LHE', days:5, travellers:2, style:'standard', month:3}` → visa 54000, flights 360000 (range [300000, 420000]), hotel 60000, food 60000, transport 15000, attractions 18000, insurance 3000, subtotal 570000, buffer 57000, total 627000, perPerson 313500.
  - `peak month`: same with month 7 → hotel 72000, flights 432000.
  - `flights missing for origin`: origin `PEW` → flights line `{pkr: 0, missing: true}`, `flightsMissing: true`, total excludes flights, no NaN anywhere.
  - `three travellers need two rooms`: travellers 3 → hotel uses 2 rooms.
  - `funds rule per_day 100 EUR`: fundsPKR = 100 × 300 × 5 × 2 = 300000.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. **Step 5: Commit** `trip cost engine`.

### Task 6: Kharcha Planner UI and URL state

**Files:**
- Create: `src/lib/urlstate.ts`, `src/components/tools/CostPlanner.astro`, `src/components/tools/cost-planner.client.ts`, `src/pages/tools/kharcha-planner.astro`
- Modify: `src/pages/visa/[country]/[purpose].astro` (mount planner on visit guides with `main_city`)
- Test: `tests/unit/urlstate.test.ts`, `tests/e2e/test_planner.py`

**Interfaces:**
- Consumes: `computeTripCost` (Task 5), `formatPKR`.
- Produces: `decodeState(search: string, cities: string[]): TripInput`; `encodeState(s: TripInput): string` (keys `o,c,d,t,s,m`). Defaults: origin LHE, first city, days 5, travellers 1, style standard, current month. Clamps: days 1–60, travellers 1–10, month 1–12; unknown enum/city → default. `CostPlanner.astro` props `{ cities: CityData[]; guides: GuideData[]; countries: CountryData[]; fx: FX; initialCity?: string }` — data serialized into a `<script type="application/json">`, never fetched.

- [ ] **Step 1: Failing unit tests:** round-trip encode/decode; `?d=-5&t=999&s=xyz&c=nowhere&m=13` → days 1, travellers 10, style standard, first city, month default.
- [ ] **Step 2: Failing e2e** `test_planner_updates_and_persists`: on `/tools/kharcha-planner/`, set days 7 → total text changes and URL contains `d=7`; reload → days still 7; result block shows each line with "estimate" marking where `estimate: true`; the result AdSlot sits after the result, not inside the form; `test_planner_on_guide`: `/visa/turkey/visit/` planner preselects Istanbul. `test_planner_no_fare`: choose PEW → flight line says no fare data and no "NaN" text anywhere on page.
- [ ] **Step 3:** Run → FAIL. **Step 4:** Implement island (form inputs: origin select, city select, days, travellers, style segmented control, month select; live recompute on `input`; `history.replaceState` with `encodeState`). Next-step links under the result: Checklist for that guide, Pakistan guides. **Step 5:** Run → PASS. **Step 6: Commit** `kharcha planner with shareable url state`.

### Task 7: Share card

**Files:**
- Create: `src/components/tools/sharecard.ts`
- Modify: `cost-planner.client.ts` (buttons "Card download", "WhatsApp par bhejein")
- Test: `tests/e2e/test_sharecard.py`

**Interfaces:**
- Produces: `drawShareCard(canvas: HTMLCanvasElement, d: {title: string; lines: {label: string; value: string}[]; total: string; url: string}): void` — draws 1080×1080 in site colours; `shareText(d): string` for `https://wa.me/?text=`.

- [ ] **Step 1: Failing e2e:** clicking "Card download" produces a PNG download 1080×1080 (read via `page.expect_download`, check PNG header and size with Python `struct`); WhatsApp link href starts with `https://wa.me/?text=` and contains the total and the page URL with state.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; uses `navigator.share({files})` when available, else download. **Step 4:** Run → PASS. **Step 5: Commit** `shareable result card`.

### Task 8: Personal Checklist

**Files:**
- Create: `src/lib/checklist.ts`, `src/lib/storage.ts`, `src/components/tools/Checklist.astro`, `src/components/tools/checklist.client.ts`, `src/pages/tools/checklist.astro`, `src/styles/print.css`
- Modify: guide page (embed checklist in documents section)
- Test: `tests/unit/checklist.test.ts`, `tests/unit/storage.test.ts`, `tests/e2e/test_checklist.py`

**Interfaces:**
- Produces: `type Profile = {employment: 'employed'|'business'|'student'|'unemployed'|'retired'; sponsor: boolean; minor: boolean; travelled: 'none'|'gcc_asia'|'schengen_uk_us'}`; `buildChecklist(p: Profile, docs: Guide['documents'], lib: DocumentLibrary): {id: string; title_en: string; title_ur: string; note_en?: string}[]` (keeps guide order; a rule matches when every key present in `when` matches); `safeStorage(): {get(k): string|null; set(k, v): void}` (try/catch, memory fallback).

- [ ] **Step 1: Failing unit tests:** employed profile includes `noc-employer` and `salary-slips` and excludes `ntn-certificate`; business includes `ntn-certificate`; `sponsor: true` adds `sponsor-letter` and `sponsor-bank-statement`; `minor: true` adds `frc` and `parents-consent`; unknown doc id throws `Unknown document id`; `safeStorage falls back to memory` when `localStorage.setItem` throws.
- [ ] **Step 2: Failing e2e:** answer 4 profile questions → list renders; tick 2 items → reload keeps ticks; "PDF save" calls `window.print` (stubbed) and print CSS hides header/footer/ads; WhatsApp link contains the item titles.
- [ ] **Step 3:** Run → FAIL. **Step 4:** Implement. **Step 5:** Run → PASS. **Step 6: Commit** `personal checklist with print and share`.

### Task 9: Home picker, i18n and Urdu home

**Files:**
- Create: `src/lib/i18n.ts`, `src/i18n/en.json`, `src/i18n/ur.json`, `src/components/Picker.astro`, `src/pages/ur/index.astro`
- Modify: `src/pages/index.astro`, `Base.astro` (hreflang, `dir`)
- Test: `tests/unit/i18n.test.ts`, `tests/e2e/test_home.py`

**Interfaces:**
- Produces: `t(key: string, lang: 'en'|'ur'): string` (throws in dev on missing key; `ur.json` must have every `en.json` key — unit test); `dir(lang): 'ltr'|'rtl'`.

- [ ] **Step 1: Failing tests:** key parity en/ur; e2e: picking Turkey + Visit navigates to `/visa/turkey/visit/`; a purpose not offered for a country is disabled; `/ur/` has `lang="ur" dir="rtl"`, `link rel=alternate hreflang="en"` and `"ur"` on both homes; home ships ≤ 100 KB gzip JS excluding the lazy globe chunk.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Optional: port the old site's globe as a lazy chunk loaded after `requestIdleCallback`, skipped when `prefers-reduced-motion` or `navigator.connection.saveData`. **Step 4:** Run → PASS. **Step 5: Commit** `home picker and urdu home`.

### Task 10: Pakistan guides, Agent Check, Updates

**Files:**
- Create: `src/pages/pakistan/index.astro`, `src/pages/pakistan/[slug].astro`, `src/pages/updates/index.astro`, `src/pages/updates/[slug].astro`, `src/pages/updates/rss.xml.ts`, schemas for `pakistan` (`title_en, summary_en, fee?: fact(money), time?: fact(string), apply_url, steps_en[], source, checked_on`) and `updates` (`title_en, date, country?, source, summary_en`)
- Test: `tests/e2e/test_pakistan_updates.py`

- [ ] **Step 1: Failing e2e:** `/pakistan/` lists guides; a guide page shows steps, fee with source, last verified; `/pakistan/agent-check/` exists and links to the BE&OE licensed OEP search; `/updates/` lists newest first; RSS validates as XML with ≥ 1 item.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement with one fixture each. **Step 4:** Run → PASS. **Step 5: Commit** `pakistan guides and updates`.

### Task 11: SEO, legal pages, analytics and ads gates

**Files:**
- Create: `src/pages/about.astro`, `privacy.astro`, `contact.astro`, `disclaimer.astro`, `src/pages/og/[...slug].png.ts`, `src/pages/robots.txt.ts`, `public/ads.txt` (placeholder line commented until the publisher id exists), `src/lib/seo.ts`
- Modify: `astro.config.mjs` (sitemap), `Base.astro`
- Test: `tests/unit/seo.test.ts`, `tests/e2e/test_seo.py`

**Interfaces:**
- Produces: `buildMeta({title, description, path, lang, altPath}) → {title, description, canonical, alternates: {lang, href}[]}` with `site = 'https://globalpath.pk'` read from `astro.config.mjs` (`SITE` env overrides).

- [ ] **Step 1: Failing tests:** canonical is absolute with trailing slash; every built HTML page has one `<h1>`, a meta description 50–160 chars, `og:image` pointing to `/og/…png` that exists in `dist`; `sitemap-index.xml` lists guide URLs; `robots.txt` references the sitemap; GA4 and AdSense scripts are absent when `PUBLIC_GA4_ID`/`PUBLIC_ADSENSE_CLIENT` are unset and present when set; privacy page names AdSense cookies and Google's consent message for EEA/UK visitors.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; OG images 1200×630 via satori with the self-hosted fonts. **Step 4:** Run → PASS. **Step 5: Commit** `seo, legal pages, analytics and ad gates`.

### Task 12: Edit panel and stale-fact report

**Files:**
- Create: `public/admin/index.html`, `public/admin/config.yml`, `scripts/check-stale.mjs`, `scripts/js-budget.mjs`, `docs/owner-setup.md`
- Test: `tests/unit/check-stale.test.ts`

**Interfaces:**
- Produces: `npm run check:stale` prints `file — field — checked_on — N days` for each fact > 90 days, exits 0; `npm run check:budget` fails if any `dist/**/index.html` page loads > 100 KB gzip JS (excluding the lazy globe chunk).

- [ ] **Step 1: Failing test:** `check-stale` on a fixture dir with one fact at 120 days prints that line and exits 0.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; Sveltia `config.yml` exposes countries, guides, cities, pakistan, updates, fx with the same fields as the schemas (backend `github`, repo placeholder `OWNER/globalpath`). `docs/owner-setup.md` lists owner steps in Roman Urdu: domain, Cloudflare Pages Git connection, GitHub OAuth for the panel, GA4, Search Console, AdSense. **Step 4:** Run → PASS; `npm run build && npm run check:budget` passes. **Step 5: Commit** `edit panel config and content health scripts`.

### Task 13: Content template and first country (Turkey)

**Files:**
- Modify: `src/content/countries/turkey.yaml`, `src/content/guides/turkey-visit.yaml`, `src/content/cities/istanbul.yaml`, `src/data/fx.json`
- Create: `src/content/guides/turkey-study.yaml`, `docs/content-template.md`

- [ ] **Step 1:** Write `docs/content-template.md`: for each country, fetch the official pages (embassy, consulate, VFS/TLS, government immigration site) with WebFetch; every value gets `source` = the page actually opened and `checked_on` = today; amounts not stated officially get `estimate: true` and a source for the estimate; no fact from memory; no claims about approval odds beyond published refusal statistics.
- [ ] **Step 2:** Research and fill Turkey (visit, study) and Istanbul costs per the template; replace all Task 2 fixture values.
- [ ] **Step 3:** `npx vitest run && npm run e2e` → PASS; `npm run check:stale` lists nothing.
- [ ] **Step 4: Commit** `turkey content from official sources`.

### Tasks 14–22: Remaining countries (one task each)

Same steps as Task 13 for: 14 `uae` (visit, work; city Dubai), 15 `saudi-arabia` (visit, work; city Riyadh), 16 `qatar` (visit, work; city Doha), 17 `uk` (visit, study, work; city London), 18 `canada` (visit, study, work; city Toronto), 19 `usa` (visit, study; city New York), 20 `australia` (visit, study, work; city Sydney), 21 `germany` (visit, study, work; city Berlin), 22 `italy` (visit, study, work; city Rome). Each work guide includes the BE&OE warning (enforced by Task 4 test). Task 21 also creates the `schengen` hub content shared by Germany and Italy.

### Task 23: Pakistan process guides content

- [ ] **Step 1:** Research and write: passport (DGIP), police character certificate (Punjab, Sindh, KP, Islamabad), Protector of Emigrants (BE&OE), HEC degree attestation, MOFA attestation, polio vaccination certificate, agent check (BE&OE OEP licence search). Same template rules.
- [ ] **Step 2:** `npm run e2e` → PASS. **Step 3: Commit** `pakistan process guides`.

### Task 24: Launch verification

- [ ] **Step 1:** `npx vitest run && npm run e2e && npm run check:budget && npm run check:stale` → all pass, stale list empty.
- [ ] **Step 2:** Count built pages: `find dist -name index.html | wc -l` ≥ 60.
- [ ] **Step 3:** Screenshot home, one guide, planner, checklist at 390 px and 1280 px and review for overflow and Urdu rendering.
- [ ] **Step 4: Commit** `phase 1 launch checks`; tag `v1.0.0`.
