# Business Studio — PayPal Live

This is the production billing setup for the Worker `business-studio` and database `business_production`.

## Production credentials

The production Worker uses these three secrets from the PayPal **Live** REST app:

| Secret | Purpose |
|---|---|
| `PAYPAL_CLIENT_ID` | PayPal Live REST app Client ID |
| `PAYPAL_CLIENT_SECRET` | Secret belonging to that same Live app |
| `PAYPAL_WEBHOOK_ID` | ID for the PayPal Live webhook on the production endpoint |

Never put secret values in chat, GitHub source files or commits. Sandbox credentials must never be reused in production.

The production Wrangler variable is `PAYPAL_MODE=live`, which selects `https://api-m.paypal.com`. The test Worker remains on `PAYPAL_MODE=sandbox` and `https://api-m.sandbox.paypal.com`.

## Automatic provisioning

The production deployment workflow applies pending production migrations, deploys the Worker, then runs a protected setup route with a temporary random token. The Worker authenticates against PayPal Live and creates or reuses:

- Business Studio product.
- Pro plan — USD 4.99 per month.
- Business plan — USD 9.99 per month.
- Webhook at `https://business.nexaurenstory.com/api/paypal/webhook`.

The setup checks for an existing webhook on the exact production URL before creating one. It writes `PAYPAL_PRO_PLAN_ID`, `PAYPAL_BUSINESS_PLAN_ID` and the canonical production `PAYPAL_WEBHOOK_ID` to Worker secrets. The temporary provisioning token is deleted at the end of the workflow step.

Webhook events:
- `BILLING.SUBSCRIPTION.CREATED`
- `BILLING.SUBSCRIPTION.ACTIVATED`
- `BILLING.SUBSCRIPTION.UPDATED`
- `BILLING.SUBSCRIPTION.CANCELLED`
- `BILLING.SUBSCRIPTION.SUSPENDED`
- `BILLING.SUBSCRIPTION.EXPIRED`
- `BILLING.SUBSCRIPTION.PAYMENT.FAILED`
- `PAYMENT.SALE.COMPLETED`

## Production safety

- Production uses PayPal Live and `business_production`.
- Test uses PayPal Sandbox and `business_test`.
- The setup endpoint is production-only and requires a SHA-256 fingerprint of a temporary 256-bit random secret.
- Plan access is granted only after the server confirms the PayPal subscription status is `ACTIVE`.
- Webhook signatures are verified before the subscription state is updated.
- The production deployment health check fails unless the Live credentials, two plan IDs, webhook, production D1 schema and temporary-token cleanup are all confirmed.
