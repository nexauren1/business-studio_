CREATE TABLE IF NOT EXISTS business_subscriptions (
  id TEXT PRIMARY KEY,
  firebase_uid TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
  paypal_subscription_id TEXT NOT NULL UNIQUE,
  paypal_plan_id TEXT NOT NULL,
  plan_key TEXT NOT NULL CHECK (plan_key IN ('pro', 'business')),
  status TEXT NOT NULL CHECK (status IN ('APPROVAL_PENDING', 'APPROVED', 'ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED', 'PAYMENT_FAILED')),
  payer_email TEXT,
  started_at TEXT,
  next_billing_time TEXT,
  last_payment_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_business_subscriptions_owner_status
  ON business_subscriptions(firebase_uid, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS paypal_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);