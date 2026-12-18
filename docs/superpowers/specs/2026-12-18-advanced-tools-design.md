# GlobalPath advanced tools — design

Date: 2026-12-18. Builds on v1.2.0 (`main` on GitHub `worket99com-hub/golbalpath`). The owner chose all seven additions.

## Intent

Make GlobalPath the most useful visa resource for Pakistanis, so people come back and share it (traffic, then ads, then licensed consultancy). Every tool stays honest: no guarantees, no paid advice, sources and dates shown.

## The seven additions and how each works

1. **Visa chance checker** (`/tools/visa-checker/`). 8–10 questions (country, purpose, job type and years, monthly income, savings vs. trip cost from the planner data, travel history, previous refusals, family/property ties, who pays). A transparent points table per purpose gives a file-strength meter (Weak / Fair / Strong) and a list of gaps, each linked to the document or guide that fixes it. Shows the country's published refusal rate for context. Always labelled "self-check of your file, not a prediction"; nothing is stored or sent.
2. **Country comparison** (`/tools/compare/`). Pick 2–3 countries and a purpose; one table: fee in rupees, processing time, refusal rate, money to show, 7-day trip cost from Lahore (visit), where to apply, apply link. State in the URL for sharing.
3. **Whole site in Urdu.** Urdu text files beside each guide (summary, steps, tips, warnings, FAQ, document notes) and each Pakistan guide; Urdu routes under `/ur/` for countries, guides, Pakistan guides and tools, RTL, Nastaliq; facts and numbers shared with English. hreflang pairs on every page. Written by Claude, plain everyday Urdu.
4. **Site search** (`/search/` + header button). Pagefind builds a static index after each build; search works on the static host and offline once loaded; English and Urdu indexed separately. Loaded only on the search page.
5. **Today's rupee rate.** The planner, comparison and guide fees fetch the day's rates in the browser from a free, key-less exchange-rate API, cache them for 24 h, and fall back to the checked `fx.json` rates if the call fails. The page says which rate it used and when.
6. **Email alerts.** A signup form (email + countries of interest) posting to the owner's newsletter service (Buttondown, Brevo or Mailchimp free plan). Hidden until the owner adds the form address as `PUBLIC_NEWSLETTER_ACTION`. Privacy page updated. Sending is done by the owner from that service.
7. **Visa interview practice** (`/tools/interview-practice/`). Flashcards for UK visit, US B1/B2, US F-1, Schengen visit, UK/Canada/Australia study: common questions, what the officer is checking, how to answer truthfully with your own facts, and mistakes to avoid. No scripted answers to memorise.

## Order

- **Phase A:** comparison, today's rate, site search, interview practice (independent, quick wins).
- **Phase B:** visa chance checker.
- **Phase C:** whole site in Urdu (largest; content heavy).
- **Phase D:** email alerts (form ships hidden; owner connects a service).

## Constraints

Existing budgets (≤ 100 KB JS per content page), dark theme contrast ≥ 4.5:1, reduced motion, no horizontal overflow at 390 px, every new page has an OG image and appears in the sitemap and search. Third-party calls only: the exchange-rate API (named in the privacy page) and the owner's newsletter service.
