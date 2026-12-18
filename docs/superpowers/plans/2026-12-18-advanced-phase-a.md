# GlobalPath advanced tools, Phase A Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add today's rupee rate, a country comparison tool, visa interview practice and site search.

**Architecture:** Pure functions in `src/lib` (unit-tested) feed small client scripts; new static pages under `/tools/`; Pagefind indexes `dist` after the Astro build.

**Tech Stack:** Astro 7, TypeScript, Pagefind 1.6.0 (exact), Vitest, Python Playwright.

**Spec:** `docs/superpowers/specs/2026-12-18-advanced-tools-design.md`

## Global Constraints

- Content pages ≤ 100 KB gzip JS; text contrast ≥ 4.5:1; no horizontal overflow at 390 px; reduced motion respected.
- Every new page: one h1, 50–160 character description, OG image, in sitemap.
- Only third-party call added: `https://open.er-api.com/v6/latest/PKR` (named on the privacy page); any failure falls back to `fx.json`.
- Interview practice gives guidance, never scripted answers or guarantees.

## Review Focus

1. Rate API down, slow or returns junk → tools keep build rates and say so (Task 1 unit tests for parse failure and fetch rejection).
2. Live rate cached forever → cache expires after 24 h (Task 1 unit test).
3. Comparing a country without the chosen purpose → cell says "No guide yet", not an error (Task 2 unit test).
4. Comparison table on a 390 px phone → scrolls inside its box, page does not (Task 2 e2e).
5. Search page offline or Pagefind missing → message, no page error (Task 4 e2e with blocked `/pagefind/`).

---

### Task 1: Today's rupee rate

**Files:** Create `src/lib/live-fx.ts`, `tests/unit/live-fx.test.ts`, `src/components/live-fx.client.ts`. Modify `cost-planner.client.ts`, `CostPlanner.astro` (rate note `[data-rate-note]`), `Fact.astro` (`data-money` attrs on the counted span), guide page (rate note), `src/pages/privacy.astro`.

**Interfaces:**
- `parseRates(json: unknown, currencies: string[]): FX | null` — needs `result === 'success'`, `base_code === 'PKR'`, a positive rate for every currency; `pkr_per[c] = round(1 / rate, 2)`; `checked_on` = UTC date of `time_last_update_unix`; `source = 'https://open.er-api.com'`; returns null otherwise.
- `getLiveFX(fallback: FX, deps: { fetch: typeof fetch; storage: Storage-like; now: number }): Promise<{ fx: FX; live: boolean }>` — cache key `gp-fx-v1` `{ at, fx }`, fresh for 24 h; on any failure returns `{ fx: fallback, live: false }`.

- [ ] **Step 1: Failing unit tests:** parse success (USD 0.0036 → 277.78), missing currency → null, wrong base → null, `result: 'error'` → null; getLiveFX uses fresh cache without fetching, refetches when cache is 25 h old, falls back when fetch rejects and when JSON is junk.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; planner re-renders (no animation) with live FX and fills `[data-rate-note]` ("Rupee amounts use today's rate, <date>" or "Rupee amounts use rates checked <date>"); guide `[data-money]` spans update text and `data-count`.
- [ ] **Step 4: e2e:** `test_planner_uses_live_rate` (route the API to a fixture where USD = 0.004, i.e. Rs 250 per dollar; for New York the hotel line equals nights × USD hotel × 250 and the note says "today's rate"); `test_planner_falls_back_when_api_fails` (route abort → note says "checked"). Run → PASS.
- [ ] **Step 5: Commit** `advanced: today's rupee rate`.

### Task 2: Country comparison

**Files:** Create `src/lib/compare.ts`, `tests/unit/compare.test.ts`, `src/pages/tools/compare.astro`, `src/components/tools/compare.client.ts`, `tests/e2e/test_compare.py`. Modify `og-pages.ts`.

**Interfaces:** `compareRows(slugs: string[], purpose: Purpose, data: CompareData, fx: FX): { key: string; label: string; cells: { text: string; href?: string }[] }[]` with row keys `fee, processing, refusal, funds, trip, apply, guide`; `trip` only for visit (7 days, 1 traveller, standard, from LHE, current month); a missing guide gives "No guide yet" in every cell of that column except the header. `parseCompareQuery(search: string, slugs: string[]): { slugs: string[]; purpose: Purpose }` (2–3 known unique slugs; defaults `uk, germany, usa` + `visit`).

- [ ] **Step 1: Failing tests:** unit for fee text equals `formatPKR(toPKR(fee))`, processing range text, refusal percent, missing guide column, trip only for visit, query parsing (unknown and duplicate slugs dropped, max 3, defaults). e2e: page renders 3 columns by default; changing a select updates URL and table; `?c=uk,qatar&p=study` shows "No guide yet" for Qatar; no page overflow at 390 px.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (SSR default table; client recomputes with live FX). **Step 4:** PASS. **Step 5: Commit** `advanced: country comparison`.

### Task 3: Interview practice

**Files:** Create `src/data/interview.yaml`, schema in `src/content.config.ts` (`interview` collection: `{ id, title_en, intro_en, visa_link, questions: { q_en, checks_en, how_en, avoid_en }[] }`), `src/pages/tools/interview-practice/index.astro`, `[set].astro`, `src/components/tools/flashcards.client.ts`, `tests/unit/interview.test.ts`, `tests/e2e/test_interview.py`. Modify `og-pages.ts`.

Sets: `uk-visit`, `us-visit`, `schengen-visit`, `us-student`, `uk-student`, `canada-student`, `australia-student`; 8–10 questions each.

- [ ] **Step 1: Failing tests:** unit — 7 sets, each 8–10 questions with all four fields non-empty, no text matches `/guarantee|100%|memori[sz]e this answer/i`, every `visa_link` points at an existing guide. e2e — set page lists every question in HTML; flashcard mode: "Show guidance" reveals `checks/how/avoid`, Next/ArrowRight advances, counter reads `2 / N`.
- [ ] **Step 2:** FAIL. **Step 3:** Write the content and pages. **Step 4:** PASS. **Step 5: Commit** `advanced: interview practice`.

### Task 4: Site search and navigation

**Files:** `package.json` (`pagefind` exact; build = `astro build && pagefind --site dist`), `src/pages/search.astro`, `Header.astro` (search link + nav items Compare, Interview), `Home.astro` tools, `src/layouts/Base.astro` (`data-pagefind-body` on main), `tests/e2e/test_search.py`.

- [ ] **Step 1: Failing e2e:** `/search/?q=Germany` lists a result linking to `/visa/germany/`; header has `a[href="/search/"]`; with `/pagefind/**` aborted the page shows "Search is not available right now" and no page error; home lists Compare and Interview practice tools.
- [ ] **Step 2:** FAIL. **Step 3:** Implement with Pagefind UI styled to the dark theme. **Step 4:** PASS + budget. **Step 5: Commit** `advanced: site search`.

### Task 5: Launch checks

- [ ] vitest, e2e, check:budget, check:stale → exit 0; screenshots 390/1280 of compare, interview, search; push `main` to GitHub; update the preview; tag `v1.3.0`.
