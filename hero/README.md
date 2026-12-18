# TRNT BEE interactive homepage

Serve the repository root at `http://127.0.0.1:4173/`. The markup in
`hero.html` mirrors the homepage section in `index.html`.

Phones, tablets and desktop browsers use the same 3D journey. On touchscreens,
swipe vertically to move through the site, drag sideways to swing the hive
or rotate either bee, and hold a finger on the first bee to separate its shell.
The closing letters accept drags in any direction. Swipe outside the letters
to return to the profiles. On short screens, tap Project details to read
the full description alongside the live demo.

`render-profile.js` limits mobile rendering to 760,000 pixels per canvas.
The compact version uses lighter meshes, fewer particle samples, WebP textures
and native touch scrolling. The final scene is prepared in stages during idle
time. Reduced-motion phones and browsers without WebGL use `bee-poster.webp`
and the original inline portfolio without pinned scroll sections.

## Animation

- Drag the hanging hive sideways to swing it. Its suspension point stays
  fixed. On release a damped pendulum brings the hive back to rest.
- `hive-scene.js` handles landing at 21% scroll and takes the camera through
  the entrance into the curved wax cells built by `hive-interior.js`.
  Inside the chamber, a spiral of particles builds the whole bee. The
  points in `portfolio/swarm.js` come from the articulated surfaces,
  including the thin wing membranes, feelers and legs. The same samples
  give the closing bee its shape.
- Move the pointer inside the chamber to guide the bee up, down, left or
  right. From the particle assembly until the eye zoom, drag horizontally
  to spin the bee or vertically to tilt it. Hover separates nearby shell
  pieces. Scrolling blends from the inspected angle to the left profile.
  With no drag the bee turns from
  its right profile through a frontal view. At 80% the camera follows the
  left cornea into a lens that reveals the studio section.
- `bee-sculpture.js` constructs the tapered abdomen, thorax and head from
  polygonal cells with matching fur. The lower abdominal cells have zero
  displacement weight. Each joint and wing uses a local pivot.
- `bee-wing.js` builds four curved membranes and swept veins. The wings
  beat as intact units. `bee-materials.js` shades the compound eyes and
  moves the hair and shell together in response to the cursor.
- The pause button stops idle movement and cursor separation. Deliberate
  scrolling remains available. Reduced motion disables idle animation,
  bounce and flying debris. Rendering stops outside the viewport and in
  hidden tabs. The public teardown hook is `window.trntbeeSphereHero.destroy()`.

## Closing scene

After contact, the camera leaves the left eye and the bee dissolves into
the interactive profile selector at `#connect`. A new scroll past the
profiles starts the timed ending at `#wordmark`. The points sweep into a
pair of wings and assemble on the beveled logo and letters built in
`portfolio/signature.js`. Moving the cursor tilts the metal and releases
a few gold flecks. After the reveal, drag any serif letter to pick it up.
Each letter springs back independently on release. Scrolling up returns
to the profiles. Reduced motion skips the reveal and spring oscillations.

## Checks

From `event/`, with project dependencies and Edge installed, run

```sh
node verify-main-hero.mjs
node verify-mobile-journey.mjs
node verify-formation.mjs
node verify-transformation.mjs
node verify-bee-turn.mjs
node verify-closing.mjs
node verify-wordmark.mjs
node verify-interaction.mjs
```

These checks cover desktop and mobile layouts, touch gestures, the hanging hive, wheel and stage controls,
body scatter, intact wings, manual rotation, left-eye alignment, reverse
scrolling, pause, reduced motion, teardown and re-entry.
