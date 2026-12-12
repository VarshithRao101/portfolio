# TRNT BEE sphere hero

## Latest revision

Removed the sync, simulated operations, latency and throughput cards requested in the screenshots, including their data-update work. Yellow/charcoal replaces cyan, including the core shader, lights, bands, gradients and pointer ring. The TRNT BEE backdrop has stronger contrast. The pitch stays at the bottom left on desktop; mobile uses a single reading flow.

Mobile/coarse-pointer geometry uses 120×12 band segments instead of 360×28, retaining 18 bands; the core also uses fewer segments. Pixel ratio is capped at 1.25 on mobile and 1.75 on desktop. Phone glass backgrounds avoid backdrop-filter. Existing offscreen suspension and touch rotation remain.

All ten hero width checks, motion/cleanup tests and touch rotation checks passed. `event/verify-mobile.mjs` additionally passed 30 event page layout checks, both mobile pixel-ratio caps, and zero liquid draw calls while its hero is offscreen. This verifies browser behavior under mobile emulation, not a lag-free guarantee on every physical device. The earlier implementation notes below describe the initial version.

The main homepage hero alone has been replaced with the requested layered Three.js sphere, using the existing brand logo. Existing sections, shop, original CSS and original JS remain unchanged. The old hive canvas is no longer in the hero; its existing script safely skips its absent canvas.

`hero.html` records the installed hero markup; the served markup is in the root `index.html`. Styling is scoped in `sphere-hero.css`. Three.js and its license are vendored locally. `initSphereHero(root, options)` is exported from `sphere-hero.js` and returns `destroy()`. It supports bands, wave, cover, speed, turn, follow, drag, band/sheen/rim/glow colors, core colors and data simulation. Numeric options can also be supplied as section data attributes; explicit options win.

The sync/feed/latency/throughput cards explicitly identify their data as simulated. They do not claim production telemetry. Studio navigation and actions link to existing sections, store and workshop. The demo uses the requested cyan palette; the workshop keeps its yellow theme.

The hero uses one requestAnimationFrame loop for scene, pointer and demo data. It suspends out of view and in hidden tabs. Reduced motion freezes autonomous movement and leaves direct pointer/touch interaction available. Horizontal touch gestures rotate the sphere; vertical page scrolling remains native. `destroy()` cancels animation and listeners, disconnects observers, restores data markup and disposes WebGL resources.

Preview: http://localhost:4173/ . Tests use the event directory's Playwright dependency: `node verify-main-hero.mjs` and `node verify-interaction.mjs` from `event/`. Checks passed at widths 320, 360, 390, 480, 600, 768, 820, 1000, 1100 and 1440: card bounds/overflow, pointer behavior, reduced motion, cleanup, touch rotation and browser runtime errors. Desktop/mobile screenshots inspected. Real-device frame-rate benchmarking is not included.

A comparison against the saved pre-change homepage verified that only the hero and its two asset references changed. No commit, push or deployment was performed.
