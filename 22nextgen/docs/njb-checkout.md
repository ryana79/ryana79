# NJ Loves Ball registration

The event is at /events/nj-loves-ball. With checkout off, families can request event updates. Existing leads are never converted into paid registrations automatically.

## Sandbox setup

1. Compare the forthcoming source archive and schema with this implementation before applying anything to production. Confirm the five divisions, grade eligibility, times, shirt options and approved guardian waiver. Keep the order of divisions stable after accepting registrations.
2. Use a separate Supabase test project. Apply the repository migrations in order, including 20261217000001_nlb_checkout.sql. Supply the existing Supabase environment variables and set NEXT_PUBLIC_SITE_URL to the exact origin without a path.
3. Set NJB_DIVISIONS to a JSON array of five objects. Each has a unique string name and a grades array of integer grade numbers from 2 through 12. Set NJB_WAIVER to the approved plain text. Each purchase stores its accepted text, guardian, acceptance time and separate media choice.
4. Use server-only environment settings for NJB_STRIPE_KEY (sandbox secret) and NJB_WEBHOOK_SECRET (endpoint signing secret). Set NJB_MODE=test on local or isolated preview only. Register /api/njb/webhook for checkout.session.completed and checkout.session.expired in the same sandbox. For local testing, forward both with Stripe CLI and use the CLI signing secret. Use only synthetic athlete information.
5. Verify success, decline, cancel, duplicate delivery, expiration, and delayed webhook delivery in Stripe. Confirm the return page stays pending until a signed payment reaches the database. Browser cancellation leaves a session valid until Stripe expiration. Redeliver any failed events from Stripe. Do not release a bound slot based on the clock. Unbound holds are ignored after five minutes and removed on the next reservation.
6. Verify /admin/registrations/nj-loves-ball?test=1 as an owner or admin, then check the CSV, signed-out denial and ordinary parent denial. Store exports privately. Payment does not create public athlete profiles or change existing consent.
7. Run npm test, npm run typecheck, npm run lint and npm run build. In an isolated multi-connection PostgreSQL instance race requests for slots 50 and 150, verifying one winner for each last slot. Verify no charge is made at a higher price without resubmission. Test expired discount reuse, stale versions, valid and invalid grade assignments, and missing webhook recovery.

## Release boundary

This implementation rejects live keys and Vercel production checkout. A reviewed change is required for live credentials, environment and session checks, webhook mode separation and the event registration status. Before that release, reconcile the archive, complete sandbox acceptance and concurrency testing, review abuse controls, retention, refund and cancellation handling, and configure production webhook monitoring. Refunds and disputes are not synchronized. No Stripe keys belong in client code or source control.
