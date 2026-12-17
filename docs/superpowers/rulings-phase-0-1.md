# Phase 0-1: rulings and deferred minors

Decisions made during the build, each with what it costs if wrong. Copied from the build ledger on 18 Dec 2026.

## Rulings

- - T2 content test needs src/data/fx.json, which T3 creates. Ruling: T2 creates fx.json with the currencies fixtures use; T3 adds money.ts and completes rates — avoids a red test across tasks — cost if wrong: none.
- - T3 says TRY "researched in Task 14"; Turkey is Task 13. Ruling: TRY rate added when Turkey content is researched (Task 13); fixtures before that avoid TRY — cost if wrong: none.
- Task 2: Ruling: schemas live in src/lib/schemas.ts (content.config.ts imports them) — astro:content cannot load in Vitest — cost if wrong: none
- Task 2: Ruling: fx.json rates marked estimate:true with SBP source placeholder; TRY 5.73 from investing.com snapshot — verified properly in Task 13 — cost if wrong: planner PKR off by a few percent until then
- Task 4: Ruling: hubs link only purposes that both the country lists and a guide exists for — avoids 404 links while content fills in — cost if wrong: none
- Task 4: Ruling: AdSlot always renders a hidden [data-ad-slot] container when PUBLIC_ADSENSE_CLIENT is unset — keeps placement testable with zero layout cost — cost if wrong: none
- Task 4: Ruling: documents.yaml loaded as a `documents` content collection (file loader) — Vite cannot import YAML directly — cost if wrong: none
- Task 6: Ruling: decodeState(search, cities, currentMonth, preferredCity?) — month and guide city must be injectable for deterministic tests and guide preselect — cost if wrong: none
- Task 6: Ruling: out-of-range month falls back to current month instead of clamping — matches the plan test — cost if wrong: none
- Task 6: Ruling: planner only lists cities whose country has a visit guide (visa fee needed); first load does not rewrite the URL, only user changes do — cost if wrong: none
- Task 6: Ruling: e2e default timeout set to 5s — a missing element must fail fast instead of hanging the suite — cost if wrong: none
- Task 8: Ruling: checklist embedded in every guide (fixed guide) and the full document list kept in a <details> under it — guide keeps all documents visible for SEO while the tool personalises — cost if wrong: none
- Task 8: Ruling: added unit test for a throwing localStorage getter (found by e2e) — Facebook in-app browser case — cost if wrong: none
- Task 9: Ruling: 3D globe not ported in Phase 1 (plan marks it optional) — keeps home JS near zero for slow mobile networks — cost if wrong: less visual flair until added later
- Task 9: Ruling: fixed Astro scoped-CSS loss on JS-rendered planner/checklist rows (found by screenshot) with layout e2e tests — cost if wrong: none
- Task 10: Ruling: agent check links BE&OE "Performance of OEPs" licence list (https://beoe.gov.pk/index.php/performance-of-oeps) and its news page; updates schema adds source_name for display — cost if wrong: link may move; Task 23 rechecks
- Task 11: Ruling: summary_en limited to 50-160 chars in guide/pakistan/update schemas — summaries double as meta descriptions; the schema now enforces what the SEO test checks — cost if wrong: writers must keep summaries short
- Task 11: Ruling: analytics/ad presence tested through the pure thirdPartyScripts(env) (unit) plus absence in the default build (e2e), not a second build with env — cost if wrong: Base template wiring of present scripts is untested end-to-end
- Task 11: Ruling: ad units need PUBLIC_ADSENSE_CLIENT plus PUBLIC_ADSENSE_SLOT_RESULT / PUBLIC_ADSENSE_SLOT_INARTICLE; ids validated by regex before reaching HTML — cost if wrong: none
- Task 12: Ruling: shared enums moved to zod-free src/lib/constants.ts — browser bundles were pulling zod (guide page JS 28.6 KB to 4.8 KB gzip) — cost if wrong: none
- Task 12: Ruling: scripts import src/lib/freshness.ts directly (Node 22 type stripping) — one freshness rule for site and report — cost if wrong: needs Node >= 22.18 on Cloudflare (set NODE_VERSION=22)
- Task 13: Ruling: Turkey fee table is a scanned PDF on the official Anatolia site; fee PKR 52,200 (single entry, 3 months, Feb 2026 embassy table) taken from a secondary report and marked estimate — cost if wrong: fee off until owner checks the PDF at the centre
- Task 13: Ruling: student visa fee shown as the same table amount with a warning to confirm — no official student fee found — cost if wrong: wrong fee shown with an estimate tag
- Task 13: Ruling: Istanbul city costs from BudgetYourTrip (2023 averages) scaled into 3 tiers, all estimate; ISB fares omitted (no source) so the planner shows "no fare data" for Islamabad — cost if wrong: Islamabad users see no flight line
- Task 14: Ruling: home e2e now checks UAE study (not offered) instead of visit, since UAE visit content exists — cost if wrong: none
- Task 14: Ruling: plan groups Tasks 14-22 under one heading, so task scripts cannot find them; completion lines for 14-22 are written by hand in the same format — cost if wrong: none
- Task 17: Ruling: done before Tasks 15-16 (UK has the highest value audience) — order only — cost if wrong: none
- Task 17: Ruling: guide page now renders funds_rule ("Money to show") and refusal_rate facts, tested in test_refusal_rate_and_funds_facts_render — the plan listed both fields but no task displayed them — cost if wrong: none
- Task 17: Ruling: UK student money-to-show uses the outside-London 9-month figure (GBP 10,827) with a warning naming the London rate — one number needed for the fact — cost if wrong: London students under-read the amount if they skip the warning
- Task 18: Ruling: Canada fees shown as visa fee plus CAD 85 biometrics (visit 185, study 235, work 240) — the applicant pays both — cost if wrong: none
- Task 18: Ruling: Canada processing times are estimates from CIC News / ProPakistani reports of IRCC data (IRCC tool is dynamic) — cost if wrong: times drift weekly; stale check catches at 90 days
- Task 15: Ruling: Saudi visit guide has no main_city — no city cost source could be opened (BudgetYourTrip and Numbeo refused) — page says a cost estimate is coming; cost if wrong: no planner for Saudi until a source is found
- Task 15: Ruling: Saudi work fee 0 (employer issues and pays) and worker-side costs (Wafid, Takamol USD 85, Tasheer) from secondary sources marked estimate — cost if wrong: small fee drift
- Task 21: Ruling: Germany embassy page still says Schengen fee EUR 60; used EUR 90 from the Federal Foreign Office and EU Regulation 2024/1415 — cost if wrong: none, EU fee is binding
- Task 21: Ruling: Schengen hub is a 'schengen' country (iso2 EU) with one visit guide; refusal rates 2025 from Minute Mirror report of EU data (Pakistan 45.9%, Germany 24.2%, Italy 39.2%) — cost if wrong: rates drift yearly
- Task 21: Ruling: Berlin tiers raised from BudgetYourTrip 2020 averages for inflation, all estimate; LHE fares only (Turkish Airlines page) — cost if wrong: planner off by 10-20%
- Task 22: Ruling: Italy study fee EUR 50 marked estimate (checklist PDF gives no fee); funds EUR 10,179.85 from Embassy Islamabad checklist — cost if wrong: small fee drift
- Task 22: Ruling: Rome fares from Etihad/Air Arabia fare pages (Air Arabia one-way doubled) — cost if wrong: fares drift; marked estimate
- Task 19: Ruling: US 'processing_days' holds the interview wait (165-380 days visit, 60-150 study) from AbroadMate's summary of State Department wait times on 24 Nov 2026, marked estimate — cost if wrong: waits change monthly; FAQ points to the live tool
- Task 19: Ruling: USD 250 Visa Integrity Fee shown as a warning, not in the fee — guides report it is not yet collected in Pakistan — cost if wrong: a USD 250 underestimate if collection starts
- Task 20: Ruling: Australia fees from 1 July 2026 (600 AUD 250, 500 AUD 2,500, 482 AUD 4,015) from IDP, Study Australia and a law-firm table; CSIT AUD 79,423 (post-July sources; March projections said 79,499) — cost if wrong: small threshold drift
- Task 16: Ruling: Qatar visit fee 0 (free visa on arrival restored late 2026, after 31 Mar 2026 suspension) and insurance QAR 50/month modelled as QAR 1.67/day — cost if wrong: rules changed twice in 2026; warning says check before flying
- Task 16: Ruling: Qatar work fee 0 for the worker (employer pays by law) marked estimate — cost if wrong: small
- Task 23: Ruling: Passport fee uses DGIP's own table (Rs 9,000 36p/5y normal); several news sites quote lower old-passport rates — cost if wrong: none, DGIP is the authority
- Task 23: Ruling: Protector (Rs 9,200) and MOFA (Rs 3,000) fees come from Pakistan Observer reports of BE&OE/MOFA notices; the page's 'Official source' link stays the government site — cost if wrong: small fee drift
- Task 23: Ruling: Police certificate fee fact is Islamabad's official Rs 1,000; provinces differ and are explained in the steps — cost if wrong: Punjab users may pay a different amount
- Task 23: Ruling: Polio page has no fee fact (no official fee source found) — cost if wrong: none
- Task 24: Ruling: page count was 57 before; added 4 real news updates (Qatar VOA restored, Australia fees, Italy centre closures, MOFA online) to reach 61 — real content, not filler — cost if wrong: none
- Task 24: Ruling: screenshots found sideways scroll on /ur/ (skip link at left:-9999 in RTL) and planner pages (long city select); fixed with clip-path skip link and min-width:0 select, pinned by test_no_horizontal_overflow_on_mobile — cost if wrong: none
- Final: Ruling: Schengen insurance priced at PKR 400/day (estimate from Hellosafe and Adamjee tables: PKR 3,500-5,500 for 15 days); Turkey and UAE show 'Required, not included' until priced — cost if wrong: small over/under-estimate on Schengen trips

## Deferred minors

- Sveltia CMS loads from unpkg (version pinned) without an SRI hash
- Schengen hub page has no planner and no links to the Germany and Italy guides
- unit content tests check guide summaries only; Pakistan and update summary limits are caught at build, not in vitest
- header nav row scrolls sideways at 390 px with no visual hint that more links exist
- most new cities have fares only from Lahore (plus Karachi for Rome/Doha); other origins show 'no fare data'
