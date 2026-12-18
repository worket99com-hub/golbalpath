# Visa chance checker — design (Phase B)

Date: 2026-12-18. Approved by the owner in chat ("complete karo"), with one change: English and Roman Urdu both, the visitor picks.

## Intent

A self-check that tells a Pakistani applicant how strong their visa file looks, where it is weak, and which document or guide fixes each weakness. It brings people back and gets shared. It never predicts an outcome.

## Goals / non-goals / anti-goals

- Goals: 9–12 short questions, one at a time; a Weak / Fair / Strong file-strength meter; a list of gaps, each linked to the guide's documents section (and the Pakistan guide where one exists); the country's published refusal rate for context; a visible points table.
- Non-goals: Nastaliq Urdu (Phase C), saving answers, sharing results by link.
- Anti-goals: a percentage "chance", the words guarantee/approved, any answer leaving the browser or being stored.

## Approaches considered

1. **Points table + bands (chosen).** Transparent, explainable, links each gap to a fix.
2. Percentage chance from refusal rates. Rejected: reads as a prediction or guarantee.
3. Checklist only. Rejected: already exists, shows no weaknesses.

## How it works

- Page `/tools/visa-checker/`; tool text in English and Roman Urdu with a toggle at the top (default English; the chosen language is remembered, answers are not).
- Questions: country; purpose (only purposes with a guide); work status (EMPLOYMENT list) and years in it; monthly income band; money the payer holds now (rupees); has it been in the account 6+ months; trip length (visit); travel history (TRAVELLED list); previous refusals; ties in Pakistan (family, property); who pays (self, family, other). Study adds admission letter and English test; work adds job offer.
- Money needed: visit = planner trip cost for the main city at standard style for the chosen days (raised to a guide's funds rule if it has one); study/work = the guide's funds rule. With no figure, the money factor is left out and the score is scaled over the factors that apply.
- Points per purpose total 100; band Strong ≥ 70, Fair 45–69, Weak < 45. Factors and gaps come from one table that the page also prints.
- Basis: the refusal grounds embassies use: UK Appendix V (V 4.2 genuine visitor, funds), Schengen Visa Code Article 32, US INA 214(b). Linked on the page.
- Rupee amounts use today's rate (Phase A), falling back to checked rates.

## Constraints

Phase A constraints hold: ≤ 100 KB JS, contrast ≥ 4.5:1, no overflow at 390 px, reduced motion, OG image, sitemap, search. No new third-party calls.

## Left to the builder

Exact copy, the meter's look, the card transition.
