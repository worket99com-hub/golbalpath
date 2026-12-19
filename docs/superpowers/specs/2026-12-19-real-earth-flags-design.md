# Real Earth, real maps and flags — design

Date: 2026-12-19. Owner's request: "world icon ko real wali design rakho, saray mulkon ka map real wala, har mulk ka chhota flag, aur mulk ke page par background mein halka sa us mulk ka flag."

## Reading of the request (my calls)

- "World icon" = the home page globe and the small globe in the logo. Both become a real Earth (NASA Blue Marble imagery, public domain).
- "Real map" = real country borders on the globe, and a real outline map of each country on its page and its card (from Natural Earth via world-atlas). The landmark scenes stay.
- Small flag next to every country name: country cards (home, all countries), the country and guide page titles, Compare columns, Visa checker country choices.
- Faint flag behind the top of the country page and its visa guides (about 10% strength, fading out), never behind body text.
- Schengen uses the EU flag (most Schengen states are EU members); its map shows the 29 Schengen states.

## Approaches

1. Photo texture + borders on the existing three.js globe (chosen): real look, small code change, texture loads lazily.
2. A globe library (globe.gl): heavier, would replace working code.
3. Shaded vector Earth (no photo): light, but does not look "real".

## Constraints

- Content pages ≤ 100 KB JS gzip; globe chunk ≤ 200 KB; Earth texture ≤ 350 KB (1k version for small screens); flags and maps are static files.
- Text contrast unchanged (flag layer sits under a dark gradient); no horizontal overflow at 390 px; reduced motion and no-WebGL users see a real-Earth poster image.
- Sources and licences: Blue Marble (NASA, public domain, via the three-globe package's example images); flags from flag-icons 7.9.0 (MIT); borders from world-atlas 2 (Natural Earth, public domain). Credited on the About page.
