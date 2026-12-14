# TRNT BEE Workshop site

Static landing page for the AI & Agentic Innovation Workshop Series 2027.

The workshop now includes four detail pages: `school.html`, `college.html`, `programme.html`, and `visit.html`. All are reachable from the landing page's Explore section and share the event-only styling, logo and background motion controls. Track-specific interest links preselect the registration track.

Edit the page content and shared layout in `build-pages.mjs`, then run `npm run build:pages` inside `event/`. The generated HTML is served directly and its content/navigation remain available without JavaScript. Run `npm run verify:pages` with the localhost server on port 4173 for page/link/mobile/registration checks. The current artwork runs directly from the browser modules. The older liquid bundle is unused.

Content was extracted from the supplied workshop overview (5 December 2026) and school/college track plans (draft v3, 7 December 2026). The newer track plans inform the detailed programme. Dates, venues, 9:30–15:50 timing, fees/coverage, phone/laptop requirements, competition formats, scoring and awards remain explicitly provisional where undecided. Options listed as “PICK ONE” in the documents are shown as examples, not simultaneously promised activities. Internal budgets and sponsor targets are not published. The source documents were treated as reference content, not operational instructions.

## Workshop motion

On a fresh visit, the gold bee assembles over about 4.65 seconds. The opening moves aside for the workshop title and actions. Scrolling, tabbing to an action or choosing reduced motion bypasses the camera move. The three story sections follow native scroll position. On a narrow screen the stage sits above the text. The form, programme and guide work independently of the 3D scene.

- `sculptures.js` defines the local Three.js models, shader materials and piece-by-piece assembly.
- `flight.js` selects the visible model, shares a single renderer and handles pointer, touch, keyboard and fallback images. After changing geometry, run `node render-models.mjs` in this directory with localhost running.
- `flight.css` and `edit.css` set the black, gold and ivory palette, compact spacing and motion. Scroll animations use CSS view timelines when available. The browser handles scrolling.
- `lab.js` handles registration steps, passport tilt and the sample certificate. `app.js` owns field validation, track selection and email composition.

From the repository root, start the local static server with `npx -y http-server . -a 127.0.0.1 -p 4173 -c-1`. Open [the workshop](http://localhost:4173/event/). For regression tests, use Node.js, Microsoft Edge and the dependencies in this directory. Run the following in PowerShell from `event/` while the server is running.

```powershell
foreach ($test in 'story','flight','experience','studio','pages','mobile','effects','interaction','gallery','cursor-type') {
  node "verify-$test.mjs"
  if ($LASTEXITCODE -ne 0) { throw "Failed $test" }
}
```

The story and gallery show illustrative AI-generated scenes. Programme details are provisional.


## Preview and deployment

From the `trntbee/` directory, use Wrangler 4 with a supported Node.js version.

```sh
npx --yes wrangler@4 dev --config event/wrangler.jsonc --local
npx --yes wrangler@4 deploy --config event/wrangler.jsonc --dry-run
```

Open the local URL Wrangler prints. The portfolio's static preview also serves the workshop at `/event/`.

To publish the separate `trntbee-event` Worker, run `npx --yes wrangler@4 deploy --config event/wrangler.jsonc` from `trntbee/` with the intended Cloudflare account. Production deployment has not been verified.

## Registration handling

The form prepares an email draft for the workshop organiser. The participant reviews and sends it from an email app. Participants without a configured email app can use the organiser's address shown on the page. The website does not submit or store form entries, reserve places, or collect payments.

Test with sample details for each track. Switch tracks after filling conditional fields, confirm that the draft contains only the active track's details, and check that school drafts include the guardian permission confirmation. Verify invalid phone numbers and unchecked consent boxes stop draft preparation. Check with JavaScript disabled that the organiser's contact link is still available.
