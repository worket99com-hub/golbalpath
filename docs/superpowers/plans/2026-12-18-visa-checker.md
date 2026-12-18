# Visa chance checker (Phase B) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A file-strength self-check at `/tools/visa-checker/` in English and Roman Urdu, with a Weak / Fair / Strong meter, gaps linked to fixes, and a visible points table.

**Architecture:** One pure scoring module (`src/lib/checker.ts`) holds the points table, money-needed and scoring; one copy module (`src/lib/checker-copy.ts`) holds every English and Roman Urdu string; a client script runs the one-question-at-a-time flow; the page prints the points table server-side.

**Tech Stack:** Astro 7, TypeScript, Vitest, Python Playwright.

**Spec:** `docs/superpowers/specs/2026-12-18-visa-checker-design.md`

## Global Constraints

- Content pages ≤ 100 KB gzip JS; text contrast ≥ 4.5:1; no horizontal overflow at 390 px; reduced motion respected.
- New page: one h1, 50–160 character description, OG image, in sitemap and search.
- No new third-party calls. Answers are never stored, put in the URL, or sent; only the language choice is remembered (`gp-checker-lang`).
- Never a percentage chance; no "guarantee", "approved", "100%", "pakka", "zaroor milega" in any copy. Every result shows "Self-check of your file, not a prediction" (Roman Urdu: "Yeh aap ki file ka self-check hai, prediction nahi").
- Points per purpose total 100; Strong ≥ 70, Fair 45–69, Weak < 45.

## Review Focus

1. Country/purpose with no money figure → money factor left out, score scaled, page says no fixed amount is published (Task 1 unit test).
2. Savings typed with commas, spaces or "Rs" → read as a number; empty or 0 → treated as 0, not an error (Task 3 e2e).
3. Back after a later answer changed earlier branching (e.g. employment changed to unemployed) → the years question disappears and its old answer is ignored (Task 1 unit test with stale `years`).
4. Language switched mid-flow → current question and answers stay, text changes (Task 3 e2e).
5. Schengen (visit only) → purpose step offers only visit (Task 3 e2e).

---

### Task 1: Scoring engine

**Files:** Create `src/lib/checker.ts`, `tests/unit/checker.test.ts`.

**Interfaces — Produces:**
- `type Purpose = 'visit' | 'study' | 'work'`; `type Band = 'weak' | 'fair' | 'strong'`
- `type Answers = { country: string; purpose: Purpose; employment: Employment; years?: 'lt1' | '1to3' | '3plus'; income: 'lt50k' | '50to150k' | '150to400k' | '400kplus'; savingsPKR: number; seasoned: boolean; days?: 7 | 14 | 30; travelled: Travelled; refusals: 'none' | 'one' | 'two_plus'; family: boolean; property: boolean; payer: 'self' | 'family' | 'other'; admission?: 'unconditional' | 'conditional' | 'none'; english?: 'yes' | 'no' | 'not_needed'; jobOffer?: boolean }` (`Employment`, `Travelled` from `constants.ts`)
- `type FactorId = 'funds' | 'seasoned' | 'work' | 'income' | 'travel' | 'refusals' | 'ties' | 'admission' | 'english' | 'job_offer' | 'experience'`
- `type GapId = 'funds_short' | 'funds_recent' | 'no_job' | 'short_job' | 'student_ties' | 'low_income' | 'no_travel' | 'past_refusal' | 'weak_ties' | 'admission' | 'english' | 'job_offer' | 'experience'`
- `type Factor = { id: FactorId; points: number; max: number }`; `type Gap = { id: GapId; factor: FactorId; lost: number; docs: string[] }`; `type NoteId = 'sponsor_docs' | 'third_party' | 'no_fixed_amount'`
- `type CheckerGuide = Pick<Guide, 'country' | 'purpose' | 'fee' | 'funds_rule' | 'refusal_rate' | 'main_city' | 'insurance_required'>`; `type CheckerContext = { guide: CheckerGuide; country: Country; city?: City }`
- `type Result = { factors: Factor[]; score: number; band: Band; neededPKR: number | null; gaps: Gap[]; notes: NoteId[]; refusal?: { rate: number; year: number } }`
- `POINTS` (the table below, exported for the page), `bandFor(score: number): Band`, `neededFunds(a: Answers, ctx: CheckerContext, fx: FX, month: number): number | null`, `scoreFile(a: Answers, ctx: CheckerContext, fx: FX, month: number): Result`, `questionsFor(a: Partial<Answers>): string[]` (ordered question ids that apply), `PAKISTAN_GUIDE: Record<string, string>` (doc id → Pakistan guide path).

**Points (exact):**
- visit: funds by ratio savings/needed ≥1.5 → 25, ≥1 → 18, ≥0.6 → 8, else 0; seasoned 10/0; work: employed or business 3plus 20, 1to3 14, lt1 7; retired 20; student 10; unemployed 0; income 400kplus 10, 150to400k 8, 50to150k 5, lt50k 2; travel schengen_uk_us 15, gcc_asia 9, none 3; refusals none 10, one 4, two_plus 0; ties family 5 + property 5.
- study: admission unconditional 25, conditional 12, none 0; funds 25/18/8/0; seasoned 10/0; english yes or not_needed 15, no 0; travel 10/6/3; refusals 10/4/0; ties 5 if family or property.
- work: job_offer 35/0; experience (employed or business only, else 0) 3plus 20, 1to3 12, lt1 5; funds 15/10/5/0; seasoned 5/0; refusals 10/4/0; travel 10/6/3; ties 5 if family or property.
- `years` counts only for employed/business; `days` only for visit; study/work fields only for their purpose (stale answers ignored).
- Money needed: visit = `computeTripCost({ origin: 'LHE', city: city.slug, days: a.days ?? 14, travellers: 1, style: 'standard', month }, …).totalPKR`, raised to the funds rule (per_day × days, or fixed) if the guide has one; study/work = funds rule in PKR (fixed; per_day × 365); otherwise null → funds factor omitted and note `no_fixed_amount`.
- Score = round(points / max of included factors × 100). A factor is a gap when points/max < 0.6; gaps sorted by points lost, largest first.
- Gap docs: funds_short [bank-statement, bank-certificate] (+ proof-of-funds for study/work); funds_recent [bank-statement, cover-letter]; no_job [sponsor-letter, sponsor-bank-statement]; short_job employed [noc-employer, salary-slips], business [business-registration, ntn-certificate]; student_ties [student-letter]; low_income employed [salary-slips], business [ntn-certificate], else [sponsor-letter]; no_travel [old-passports]; past_refusal [cover-letter]; weak_ties [property-documents, frc, marriage-certificate]; admission [admission-letter]; english [english-test]; job_offer [job-offer]; experience [noc-employer, degree-attested].
- Notes: payer family → sponsor_docs; payer other → third_party.

- [ ] **Step 1: Failing tests** in `tests/unit/checker.test.ts`: `POINTS` max sums to 100 for each purpose; `bandFor` 70→strong, 69→fair, 45→fair, 44→weak; strong UK-visit profile → band strong, no gaps; weak profile (unemployed, Rs 50,000, recent, none, two_plus, no ties) → weak, first gap `funds_short`; savings exactly equal to need → funds 18; guide without funds rule and no city → funds absent, note `no_fixed_amount`, all-max others → score 100; stale `years: 'lt1'` with employment `retired` → work 20; study without admission → gap `admission` with doc `admission-letter`; work without job offer → first gap `job_offer`; payer family → note `sponsor_docs`; refusal context copied from guide; `questionsFor({ purpose: 'visit', employment: 'unemployed' })` has no `years` and has `days`; `questionsFor({ purpose: 'study' })` has `admission` and `english`, no `days`; every gap doc id exists in `documents.yaml`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/checker.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `src/lib/checker.ts`.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5: Commit** `checker: scoring engine`.

### Task 2: Copy in English and Roman Urdu

**Files:** Create `src/lib/checker-copy.ts`, `tests/unit/checker-copy.test.ts`.

**Interfaces — Produces:** `type Lang = 'en' | 'ru'`; `COPY: Record<Lang, CheckerCopy>` where `CheckerCopy = { ui: Record<UiKey, string>; questions: Record<QuestionId, { q: string; hint?: string; options?: Record<string, string> }>; factors: Record<FactorId, string>; gaps: Record<GapId, { what: string; fix: string }>; notes: Record<NoteId, string>; bands: Record<Band, string> }`; `QuestionId` = the ids `questionsFor` returns: `country, purpose, employment, years, income, savings, seasoned, days, travelled, refusals, ties, payer, admission, english, jobOffer`; `UiKey` includes `next, back, see_result, start_again, step_of, disclaimer, needed, have, refusal_context, why_points, lang_en, lang_ru, your_file, fixes`. `fill(template: string, vars: Record<string, string>): string` for `{x}` placeholders.

- [ ] **Step 1: Failing tests:** both languages have identical keys at every level (ui, questions and their option keys, factors, gaps, notes, bands); option keys match the values `Answers` allows; no copy contains guarantee, approved, 100%, pakka, "zaroor milega" (case-insensitive); `disclaimer` equals the Global Constraints wording; `fill('{a} / {b}', { a: '2', b: '9' })` → `2 / 9`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (plain everyday Roman Urdu; English terms people use, such as bank statement, NOC, refusal, stay as they are). **Step 4:** PASS.
- [ ] **Step 5: Commit** `checker: English and Roman Urdu copy`.

### Task 3: Page and question flow

**Files:** Create `src/pages/tools/visa-checker.astro`, `src/components/tools/checker.client.ts`, `tests/e2e/test_checker.py`.

**Interfaces — Consumes:** Task 1 (`scoreFile`, `questionsFor`, `POINTS`, `PAKISTAN_GUIDE`, `CheckerGuide`), Task 2 (`COPY`, `fill`), `liveFX()` from `live-fx.client.ts`, `safeStorage()`.
**Produces:** DOM hooks `[data-checker]` (root, `data-checker` JSON with countries, trimmed guides, main cities, doc titles), `[data-lang] button[value=en|ru]`, `[data-step]` (current card, `data-q` = question id), `[data-next]`, `[data-back]`, `[data-progress]`, `[data-result]`, `[data-band]` (text = band label), `[data-gaps] a`, `[data-disclaimer]`, `[data-restart]`.

- [ ] **Step 1: Failing e2e** `tests/e2e/test_checker.py`: strong UK-visit walk-through ends with `[data-band]` "Strong" and disclaimer visible; weak walk-through ends "Weak" and a gap link to `/visa/uk/visit/#documents`; Back keeps the earlier answer selected; switching to Roman Urdu mid-flow keeps the step and shows Roman Urdu text, and stays Roman Urdu after reload; savings "Rs 2,50,000" reads as 250000 (result "have" line shows Rs 2,50,000); Schengen offers only the visit purpose; after a full run the URL has no query, localStorage holds only `gp-checker-lang`/`gp-fx-v1`, and no request left 127.0.0.1 except open.er-api.com; no horizontal overflow at 390 px; page lists the points table (`table.points`) server-side.
- [ ] **Step 2:** FAIL. **Step 3:** Implement the page (hero, language toggle, tool, points table from `POINTS`, sources: gov.uk Appendix V, EU Visa Code Art. 32, travel.state.gov visa denials; `<noscript>` note) and the client (one card per question, CSS 3D slide between cards, progress bar, Next disabled until answered, Enter = Next; result meter fills to the score, band text, needed vs have, ✓/✗ factor list, gaps with doc titles and links, notes, refusal context, Start again). **Step 4:** PASS + `npm run check:budget`.
- [ ] **Step 5: Commit** `checker: page and flow`.

### Task 4: Wiring and launch

**Files:** `Header.astro` (nav "Visa checker"/"ویزا چیکر"), `Home.astro` + `src/i18n/*.json` (`tool.checker.title/text`, first tool card), `src/lib/og-pages.ts`, `tests/e2e/test_search.py` (home lists checker).

- [ ] Failing assertion → wire → full vitest, e2e, check:budget, check:stale exit 0; screenshots 390/1280; commit `checker: navigation`; merge to master; push `main`; update preview; tag `v1.4.0`.
