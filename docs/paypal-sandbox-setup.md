# Business Studio — PayPal Sandbox

This guide covers the test environment only. The test Worker is `business-studio-test` and must use the isolated D1 database `business_test`.

## Important: PAYPAL_MODE is not a PayPal variable

`PAYPAL_MODE=sandbox` is a plain-text **Cloudflare Worker environment variable**. It is not a PayPal credential and must not be entered in PayPal Developer Dashboard.

It is already set in `wrangler.test.jsonc`:

- `APP_ENV=test`
- `PAYPAL_MODE=sandbox`

Production uses `PAYPAL_MODE=live`. Keep Sandbox credentials, plan IDs and webhook IDs exclusively on `business-studio-test`.

## Worker secrets

Set these as secrets on the **test Worker** (Cloudflare Workers → `business-studio-test` → Settings → Variables and Secrets):

| Name | Required | Purpose |
|---|---|---|
| `PAYPAL_CLIENT_ID` | Yes | REST app Client ID from the PayPal Developer Dashboard's Sandbox credentials. |
| `PAYPAL_CLIENT_SECRET` | Yes | Secret belonging to that same Sandbox REST app. |
| `PAYPAL_PRO_PLAN_ID` | Yes | PayPal Sandbox billing plan ID for the $4.99/month Pro plan. |
| `PAYPAL_BUSINESS_PLAN_ID` | Yes | PayPal Sandbox billing plan ID for the $9.99/month Business plan. |
| `PAYPAL_WEBHOOK_ID` | For verified webhook events | PayPal webhook ID, created in the Sandbox app after registering the webhook URL below. |

`PAYPAL_PRODUCT_ID` is optional and is only used by the local setup script to reuse an existing PayPal product. It is not needed by the live Worker endpoints.

Do not paste secret values into chat or commit them to Git. Sandbox credentials and plan IDs must never be reused in production.

## PayPal product and plan setup

The repository script creates one PayPal Sandbox product and two monthly plans:

- Pro — USD 4.99 per month.
- Business — USD 9.99 per month.

Run locally with:

```sh
PAYPAL_MODE=sandbox PAYPAL_CLIENT_ID=... PAYPAL_CLIENT_SECRET=... npm run paypal:setup
```

The script prints `PAYPAL_PRODUCT_ID`, `PAYPAL_PRO_PLAN_ID` and `PAYPAL_BUSINESS_PLAN_ID`. Store the plan IDs as Worker secrets listed above. You can pass existing product/plan IDs to the script to reuse them rather than creating duplicates.

## Webhook registration

The server-side webhook endpoint now exists:

`https://businesstest.nexaurenstory.com/api/paypal/webhook`

In the PayPal Developer Dashboard, open the **Sandbox** app and create a webhook using that exact URL. Subscribe to the subscription and payment lifecycle events:

- `BILLING.SUBSCRIPTION.CREATED`
- `BILLING.SUBSCRIPTION.ACTIVATED`
- `BILLING.SUBSCRIPTION.UPDATED`
- `BILLING.SUBSCRIPTION.CANCELLED`
- `BILLING.SUBSCRIPTION.SUSPENDED`
- `BILLING.SUBSCRIPTION.EXPIRED`
- `BILLING.SUBSCRIPTION.PAYMENT.FAILED`
- `PAYMENT.SALE.COMPLETED`

After PayPal creates the webhook, copy its **Webhook ID** into the test Worker secret `PAYPAL_WEBHOOK_ID`. The Worker verifies webhook signatures with PayPal before updating subscription status.

Do not configure a production webhook against this test URL.

## What is implemented

- Authenticated subscription creation for Pro and Business using the PayPal Sandbox API.
- PayPal approval redirect and signed-in account confirmation.
- Server-side ownership check between the Firebase user and PayPal subscription.
- Webhook signature verification and event deduplication.
- Subscription status persistence in D1.
- Self-service cancellation from Plans & Pricing.
- Starter limits enforced server-side: one saved business profile, five saved clients and fifty cloud-saved documents.
- Business-only client and document CSV export endpoints.
- Public calculators remain free and run in the browser.

## Test boundaries

- No live PayPal endpoint is used by the test Worker.
- A plan is not activated just because a user returns from PayPal; the server re-reads the subscription from PayPal and grants entitlements only when the status is `ACTIVE`.
- Webhook processing requires `PAYPAL_WEBHOOK_ID` and a valid PayPal signature.
- The test deployment workflow applies migrations only to `business_test`.
- Before enabling real billing, exercise the full Sandbox checkout, approval return, webhook, cancellation and CSV export flows.
