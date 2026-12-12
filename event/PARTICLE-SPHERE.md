# Workshop particle sphere

Adapted from the user-supplied **Particle Sphere — Originkit** React/Three.js component into the existing static workshop page. The supplied Fibonacci distribution, cursor repulsion and returning scatter behavior are retained as concepts in a native Three.js implementation; React and Framer are not required.

- Yellow/gold palette; 1,300 particles on desktop and 700 on small screens, instead of the supplied 10,000 default.
- Broader shell spacing with independent, randomized phase offsets for continuous drifting without jitter.
- Slow rotation, damped mouse repulsion on the near side, click/tap scatter and spring return.
- Frame-time-based motion, capped pixel ratio, one point-cloud draw, and suspension outside the viewport or in a hidden tab.
- Existing pause control and reduced-motion preference stop the simulation. A static dotted sphere appears if WebGL fails.

Preview: http://localhost:4173/event/

Validation: JavaScript syntax checks passed for sphere.js and app.js; the local sphere module returned HTTP 200 and the served workshop HTML references it. Main site/shop content diff was empty. Live browser appearance and frame pacing remain unverified. No push or deployment performed.
