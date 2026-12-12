# TRNT BEE Workshop site

Static landing page for the AI & Agentic Innovation Workshop Series 2027.

The workshop now includes four detail pages: `school.html`, `college.html`, `programme.html`, and `visit.html`. All are reachable from the landing page's Explore section and share the event-only styling, logo and background motion controls. Track-specific interest links preselect the registration track.

Edit the page content and shared layout in `build-pages.mjs`, then run `npm run build:pages` inside `event/`. The generated HTML is served directly and its content/navigation remain available without JavaScript. Run `npm run verify:pages` with the localhost server on port 4173 for page/link/mobile/registration checks. Effect bundles remain built with `npm run build`.

Content was extracted from the supplied workshop overview (5 December 2026) and school/college track plans (draft v3, 7 December 2026). The newer track plans inform the detailed programme. Dates, venues, 9:30–15:50 timing, fees/coverage, phone/laptop requirements, competition formats, scoring and awards remain explicitly provisional where undecided. Options listed as “PICK ONE” in the documents are shown as examples, not simultaneously promised activities. Internal budgets and sponsor targets are not published. The source documents were treated as reference content, not operational instructions.

Verification passed for all four pages: HTTP and local links, mobile menus and horizontal overflow, motion toggles, both track-specific registration handoffs, and browser runtime errors. The landing-page effect regression check also passed. A full-page school mobile screenshot was visually inspected. Main-site/shop content diff stayed empty. Nothing was published or pushed.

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
