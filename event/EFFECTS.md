# Workshop effects

## Fur refinement

Fur length reduced from 54 to 42, with density reduced from 45 to 38 on mobile and 85 to 72 on desktop. The larger size and slow rotation remain. This release includes the previously local text-mask and full-page pointer-color changes. The Originkit source is still byte-for-byte unchanged; tuning is supplied through wrapper props.

## Larger, slower sphere and full-page pointer colors

Hero size is now 900 on desktop / 850 on mobile, with rotation speed 12 and hover strength 16. The supplied Originkit source remains unchanged. The shared interaction module now moves three softly tinted discs across all five workshop pages, using its existing animation loop. The overlay ignores pointer events, preserves readable content, stops after settling, and is disabled for touch, reduced motion and the motion-pause control. It does not change the main site or shop. Responsive rendering and offscreen checks passed; these updates remain local until the next requested push.

## Pointer-mask section and larger hero

The workshop now includes a scoped adaptation of the supplied three-circle text-mask demo after its image gallery. HTML/CSS and a demand-driven requestAnimationFrame loop replace Pug/SCSS/GSAP. The mask uses yellow, ivory and charcoal, retains the native cursor, and remains static on touch devices or under pause/reduced motion. Pointer-follow, reduced-motion fallback and responsive checks passed.

Furry Helix Ribbon size is now 730 (previously 549), with speed and hover strength reduced to 24 (previously 36). The supplied component itself remains unchanged. Hero rendering, 30 mobile layouts, pixel-budget and offscreen suspension checks passed. These latest changes are local and have not been pushed.

## Current hero: Furry Helix Ribbon

The workshop hero now mounts `components/originkit/ui/furry-helix-ribbon.tsx`, copied byte-for-byte from the user-supplied Originkit export. MCP was unavailable; no replacement was recreated. SHA-256 matches the supplied file: `DC65816B63833A775C7615B27DE18F376151246D272F3C9BCBFFE288BD2F9208`.

The wrapper supplies grey/ivory fur, a yellow core, speed 36, and fur density 45 on mobile / 85 on desktop. Motion pause is wired through speed and hover props. The source's own adaptive quality, reduced-motion handling, WebGL context recovery and offscreen suspension are preserved. The earlier liquid implementation remains as unused source. Desktop/mobile screenshots and effect tests passed; the main-site sphere is unchanged by this replacement.

## Image and motion refinement

Six generated illustrations now appear in 18 placements, served as lazy-loaded responsive WebP files (see IMAGE-NOTES.md). Pointer link-hover state now stays in the interaction module rather than mutating the body class on every movement. This prevents unrelated observers from restarting particle/shader work. The background observer only restarts for a real pause-state change. The redundant legacy hero tilt loop is bypassed for the liquid hero. New scroll entrances use opacity and translation without animated blur. Physical-device frame rates remain unmeasured.

## Mobile rendering update

The local workshop liquid variant now suspends drawing outside the viewport, in hidden tabs, or while frozen. Mobile render pixel ratio is capped at 1.25 (desktop 1.5); small/coarse-pointer devices use at most 110 background particles and omit card tilt and costly backdrop blur. The installed original component remains unchanged. Build, page/effect regressions and interaction tests passed. Mobile layout tests cover all five event pages at widths 320, 360, 390, 480, 600 and 768. Instrumented WebGL confirmed zero liquid draw calls after scrolling the hero out of view. Physical-device frame-rate tests have not been performed.

## Scroll and pointer interactions

`interaction.js` and `interaction.css` add a short-lived golden pointer trail with a following ring, hover highlights, one-time section entrances, detail-page reading progress and slight scroll-linked hero movement. Native pointer and scrolling remain available. Motion pause, reduced motion and touch screens suppress the pointer trail; reduced motion finishes decorative section entrances. Content remains visible if JavaScript fails. Shared detail-page templates load the same interaction module.

Verification: `verify-interaction.mjs` checked rendered trail pixels, pause behavior and scroll-linked movement. `verify-pages.mjs` and `verify-effects.mjs` passed after integration. The main site's separately requested hero update is documented in `../hero/README.md`; the shop and other main-site sections remain unchanged.

## Current revision

The hero now imports `workshop-liquid.tsx`, a local variant of the installed component with a continuous asymmetric morph-keyframe loop. The original `one-glossy-liquid.tsx` remains unchanged. A persistent second-harmonic deformation removes the former circular resets; smooth interpolation blends rounded folds, petal forms and elongated silhouettes. Speed is 50, up from 35, with low bloom and glow retained.

Workshop typography uses Lucida Bright when installed, with Palatino/Book Antiqua/Georgia serif fallbacks. Controls retain their legible sans-serif fonts. Decorative card glyphs and heavy offset shadows have been removed in favor of restrained borders and consistent corners. Build, browser runtime/motion checks and mobile overflow checks passed; desktop/mobile screenshots inspected. Main-site/shop diff remained empty. No push or deployment.

The notes below record previous iterations and the outstanding Marble Avalanche download limit.

The actual Originkit One Glossy Liquid source was installed by its CLI under `components/originkit/ui/one-glossy-liquid.tsx`. It remains unchanged. `liquid-entry.tsx` mounts it in the existing hero and supplies its yellow/grey palette, brighter glow, speed 100 and responsive dimensions through props. No API credential is required at runtime or included in source.

`background-particles.js` replaces the former hero particle sphere with a fixed workshop-wide canvas. Particles have thicker bright yellow cores and glow. They travel at 25 CSS pixels per second with periodically randomized, smoothly changing headings. Motion pause, reduced-motion preferences and hidden tabs stop particle updates.

Build from this directory: `npm ci`, then `npm run build`. The parent static server serves the output at http://localhost:4173/event/ . React and scoped Tailwind utilities are bundled locally; the main site and shop do not load these assets.

Verification: `node verify-effects.mjs` uses headless Microsoft Edge against the running local server. Passed: changing liquid frames, background canvas presence, paused particle pixels, fixed background, 390px mobile overflow check, and no JavaScript runtime errors. Desktop and mobile screenshots were also inspected. This is functional verification, not a frame-rate benchmark on physical devices.

Only workshop files changed in this update; nothing was committed, pushed or deployed. The former sphere.js and bee.js remain unreferenced historical source files. PARTICLE-SPHERE.md describes the earlier, superseded hero effect.

## Latest visual tuning

Hero speed is now 35 (previously 100), exposure 95, bloom 20, and glow 22. An external wrapper cycles through circular and rounded 3/4/5/6/8/2-lobed silhouettes, switching lobe counts when deformation approaches zero. These are liquid geometric forms, not exact polyhedral models. The installed component source remains unchanged.

Background density is now up to 390 particles, with smaller dimmer dots and approximately 20% four-point stars. Speed remains constant at 25 CSS pixels/second. UI surfaces and their border gutters are excluded from drawing. The build and Edge verification script passed after these adjustments; desktop screenshot inspected.

Marble Avalanche remains blocked: no Originkit MCP tool is connected, and the official CLI returned the account's daily fetch limit (3/3), reporting a reset in about 12 hours 48 minutes at the time of the request. No component file was downloaded and no substitute or empty footer section was added. Once the original source is available, mount it inside a bounded box immediately after the existing footer.
