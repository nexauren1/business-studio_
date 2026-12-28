# Business Studio PayPal Sandbox setup

This repository currently contains the PayPal Sandbox product/plan setup script and the D1 subscription tables. It does **not** yet contain the subscription checkout endpoint, PayPal approval redirect, webhook endpoint/signature verification, self-service cancellation, or server-side plan entitlements.

## Environment variables

### Existing Worker variables
- `APP_ENV=test` — already configured in `wrangler.test.jsonc`.
- `PAYPAL_MODE=sandbox` — already configured for the test Worker. Keep production set to `disabled` until live billing has been implemented and approved.
- `FIREBASE_PROJECT_ID` — existing Firebase project identifier; not a PayPal secret.

### Local variables for the setup script
- `PAYPAL_MODE=sandbox`
- `PAYPAL_CLIENT_ID` — PayPal Developer Sandbox REST application client ID.
- `PAYPAL_CLIENT_SECRET` — matching Sandbox REST application secret.
- `PAYPAL_PRODUCT_ID` — optional existing product ID; set it to reuse a product instead of creating another.
- `PAYPAL_PRO_PLAN_ID` — optional existing Pro plan ID; set it to reuse that plan.
- `PAYPAL_BUSINESS_PLAN_ID` — optional existing Business plan ID; set it to reuse that plan.

Run the setup script once after setting the two credentials. It prints the product and monthly plan IDs. Store those IDs in a protected secret manager; do not commit them to Git.

### GitHub Actions deployment secrets
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`

These are used by the test deployment workflow. The workflow deploys the test Worker and applies migrations only to `business_test`.

## Not ready for configuration yet

`PAYPAL_WEBHOOK_ID` is not currently consumed by the application because the webhook route and signature verification are not implemented. Do not create a webhook subscription against a guessed endpoint. The script intentionally no longer prints an endpoint that does not exist.

When checkout and webhook handling are implemented, the Worker will need the relevant PayPal plan IDs, API credentials and webhook ID as protected secrets. Values must be configured separately for Sandbox and Live; never reuse Sandbox credentials in production.

## Current functional boundaries

- The seven new calculators run in the browser and do not store entered values in D1.
- Pricing cards describe the intended Starter, Pro and Business tiers. Paid checkout is currently disabled in the test preview.
- Subscription tables exist in the test D1, but no live subscription state is yet connected to workspace feature limits.
- The Worker must remain on the isolated test database until tests are complete.
