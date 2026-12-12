# Uiverse component adaptations

Source: https://github.com/uiverse-io/galaxy (official Uiverse archive).
Discovery: https://uiverse.io/elements?search=3d

Twenty distinct components adapted into twenty existing workshop placements. These are recoloured and resized adaptations, not twenty unmodified demos. Effects include raised surfaces, inset shadows, glass, pressed buttons and focus feedback; not all are WebGL or perspective-based 3D. Original form semantics, field IDs and actions are preserved. Motion is adapted to the workshop's Premium easing and accessibility requirements.

| # | Placement | Original creator and source |
|---|---|---|
| 1 | WhatsApp field | https://uiverse.io/Yaseen549/cowardly-emu-68 |
| 2 | Hero secondary action | https://uiverse.io/Yaseen549/ordinary-turtle-25 |
| 3 | Name field | https://uiverse.io/garerim/bitter-donkey-79 |
| 4 | Header CTA | https://uiverse.io/sunnyshaikh/stale-bear-45 |
| 5 | Email field | https://uiverse.io/JayRamoliya/loud-rattlesnake-53 |
| 6 | School card | https://uiverse.io/e-coders/calm-stingray-80 |
| 7 | College card | https://uiverse.io/Sujitkavaiya/mighty-pig-81 |
| 8 | Motion control | https://uiverse.io/Mhyar-nsi/tiny-wasp-99 |
| 9 | Explore tracks CTA | https://uiverse.io/JasonMep/modern-dragon-25 |
| 10 | Day one card | https://uiverse.io/martinval9/heavy-rat-60 |
| 11 | Day two card | https://uiverse.io/SharpTH/fluffy-liger-83 |
| 12 | School track CTA | https://uiverse.io/mrtqzbek11/ancient-octopus-81 |
| 13 | Back to top | https://uiverse.io/AnshKaushal/shy-grasshopper-99 |
| 14 | Workshop pass | https://uiverse.io/fanishah/average-panther-44 |
| 15 | College track CTA | https://uiverse.io/Yaseen549/curly-termite-88 |
| 16 | Form progress panel | https://uiverse.io/absoluteSTrange/cowardly-sloth-96 |
| 17 | Prepare email button | https://uiverse.io/felipesntr/yellow-robin-29 |
| 18 | Lunch pass | https://uiverse.io/bhaveshxrawat/happy-lizard-10 |
| 19 | Institution field | https://uiverse.io/ainasoa/pretty-donkey-11 |
| 20 | FAQ disclosure controls | https://uiverse.io/suda-code/unlucky-tiger-39 |

Copyright remains with the respective original creators above. See UIVERSE-LICENSE.txt for the upstream license. The corresponding numbered comments in uiverse.css identify each adaptation.

## Local verification

- Workshop HTML and the new stylesheet both returned HTTP 200 on port 4173.
- `node --check event/app.js` and `node --check event/bee.js` passed.
- Main site and shop content diff check passed without changes.
- Browser automation was unavailable in this chat; visual appearance, mobile layout and animation smoothness still need a browser review.
- No commit, push or deployment was performed.
