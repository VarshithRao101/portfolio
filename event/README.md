# TRNT BEE Workshop site

Static landing page for the AI & Agentic Innovation Workshop Series 2027.

## Publish

Preview from the `trntbee/` directory with `npm run dev`. Publish with `npx wrangler deploy --config event/wrangler.jsonc` from the `trntbee/` directory. This deploys a distinct `trntbee-event` Worker.

## Registration handling

The page intentionally does **not** process payments or silently store personal data. Its registration form composes an email to the event organiser, which is suitable for the interest-registration phase while the final dates, payment provider, venues and sponsors remain TBA. Before taking paid registrations, connect the form to a payment provider and a secure registration datastore.
