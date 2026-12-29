CREATE TABLE IF NOT EXISTS paypal_sandbox_setup (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','failed','completed')),
  product_id TEXT,
  pro_plan_id TEXT,
  business_plan_id TEXT,
  webhook_id TEXT,
  webhook_url TEXT,
  last_error TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  started_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  completed_at TEXT
);

INSERT OR IGNORE INTO paypal_sandbox_setup (id,status)
VALUES (1,'pending');
