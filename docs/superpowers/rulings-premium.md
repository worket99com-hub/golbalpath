# Premium pass: rulings and deferred minors

## Rulings

- Task 1: Ruling: WhatsApp buttons changed from #1FAF5A to #117A43 — white text on the old green was 2.86:1, below the 4.5:1 rule — cost if wrong: slightly darker brand green
- Task 1: Ruling: contrast test widened to estimate tags and bold values (it missed the old brown estimate tag on dark) — cost if wrong: none
- Task 1: Ruling: Chromium intermittently reports "Transition was aborted because of invalid state" (no script frame) when a new service worker activates during a navigation; the page still loads, only the glide is skipped. The e2e error collector ignores that one message, the worker now registers 2.5 s after load to make the overlap rarer, and clients.claim() was dropped — cost if wrong: an unrelated InvalidStateError with the same text would be ignored by tests
- Task 3: Ruling: Turkey's scene shows Galata Tower and a Bosphorus bridge instead of the domes and minarets mentioned in chat, because the design rules out religious sites — cost if wrong: owner may have expected a mosque skyline
- Task 3: Ruling: Australia uses the Harbour Bridge rather than the Opera House (the Opera House image is commercially restricted) — cost if wrong: less instantly recognisable
- Task 3: Ruling: added a horizon glow in each scene's accent colour; without it the dark silhouettes vanished into the dark hero — cost if wrong: none
- Task 4: Ruling: no-JS safety is tested with JavaScript disabled (the motion code is inlined into the page, so blocking one script file cannot be simulated); hidden states exist only after the script adds html.motion-on, so no timeout is needed — cost if wrong: none

## Deferred minors

- the sticky header's backdrop blur may cost scroll smoothness on low-end phones (it is barely visible at 93% opacity)
- every scene draws a moon glow whose position is fixed; on some widths it sits close to the passport on guide pages
- the Urdu home has no country scene (scenes are on English country and guide pages only)
