# Content template (every country task follows this)

1. Open the official pages with WebFetch: the country's embassy or consulate in Pakistan, its official visa centre (VFS Global, TLScontact, Gerry's, BLS, Anatolia), and its government immigration site. A search snippet is not a source.
2. Every value gets `source` = the page actually opened and `checked_on` = the day it was opened.
3. Official amounts (visa fees, required funds, processing times) come only from official pages. If an official page cannot be opened, leave the field as an estimate (`estimate: true`) with the best available source and say so in the ledger.
4. Costs that no government publishes (hotel, food, local transport, tickets, flights) are `estimate: true`, with the page the estimate came from.
5. No fact from memory. No approval odds beyond published refusal statistics. No "guaranteed" wording.
6. Summaries are 50–160 characters and say the single most useful thing (visa type, where to apply, fee).
7. Work guides: name the legal route (employer-sponsored permit, points system), the Protector of Emigrants step, and never suggest working on a visit visa.
8. After filling: `npx vitest run && npm run e2e`, then `npm run check:stale` must list nothing.
