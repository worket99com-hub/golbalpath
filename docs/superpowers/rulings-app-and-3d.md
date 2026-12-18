# App and 3D: rulings and deferred minors

Decisions made during the build, each with what it costs if wrong. Copied from the build ledger on 18 Dec 2026.

## Rulings

- Task 2: Ruling: offline page added to the OG image list (SEO test requires an OG image on every page) — cost if wrong: none
- Task 5: Ruling: page-budget exclusion narrowed from any file containing "globe" to lazy chunks _astro/globe-*.js, because Astro names the home loader script after Globe.astro and it must count toward the page budget — cost if wrong: none
- Task 5: Ruling: arcs drawn from LHE or KHI alternately (one per destination) instead of all three origins to every country — 30 arcs read as clutter; ISB still shown as a home dot — cost if wrong: purely visual
- Task 5: Ruling: mobile globe capped at 290 px (plan said 340) so the route picker starts inside the first screen on a 390x844 phone — cost if wrong: smaller globe
- Task 7: Ruling: the total counts up only after the visitor changes something; the first render from a shared link shows the final number at once, so shared links and the WhatsApp text never show a mid-animation total — cost if wrong: none
- Task 7: Ruling: barSegments keys use the existing CostKey type (plan said LineKey, which does not exist) — cost if wrong: none

## Fixed in final review

- slow mobile data (>3 s) on a never-opened page showed the false "You are offline" page — sw-build.test.ts 'a slow network with nothing saved waits for the network' RED→GREEN, suite 142/142 unit, 66/66 e2e
- every deploy (each CMS edit) deleted the guides saved for offline use — sw-build.test.ts 'the pages cache is never deleted' RED→GREEN, suite 142/142 unit, 66/66 e2e

## Deferred minors

- tapping the globe can pick a pin on its hidden far side, because the raycast ignores the globe body
- on phones the 3D passport pushes a guide's fee and facts about 240 px further down
- the eight cost-bar colours were chosen by eye, not run through a colour-blindness check (each is labelled in the list beside it)
- the iPhone install button also shows inside in-app browsers such as WhatsApp's, where Add to Home Screen is not offered
