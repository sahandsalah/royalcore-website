-- ROYALCORE's own tables. DATABASE.md, section 5, explains every column.

CREATE TABLE rc_inquiries (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL
    CHECK (kind IN ('general', 'demo', 'quotation', 'product', 'notify')),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_progress', 'closed')),
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  phone TEXT CHECK (phone IS NULL OR length(trim(phone)) BETWEEN 1 AND 40),
  email TEXT CHECK (email IS NULL OR length(trim(email)) BETWEEN 3 AND 254),
  company TEXT CHECK (company IS NULL OR length(company) <= 160),
  subject TEXT NOT NULL CHECK (length(trim(subject)) BETWEEN 1 AND 200),
  message TEXT NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 5000),
  product_group TEXT,
  locale TEXT NOT NULL CHECK (locale IN ('en', 'ar', 'ckb')),
  admin_note TEXT CHECK (admin_note IS NULL OR length(admin_note) <= 5000),
  email_sent_at TEXT,
  submit_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (phone IS NOT NULL OR email IS NOT NULL)
);

CREATE INDEX rc_inquiries_status_created
  ON rc_inquiries (status, created_at DESC);
CREATE INDEX rc_inquiries_product
  ON rc_inquiries (product_group) WHERE product_group IS NOT NULL;

CREATE TABLE rc_activity (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT,
  action TEXT NOT NULL CHECK (length(action) BETWEEN 1 AND 80),
  target_type TEXT,
  target_id TEXT,
  detail TEXT CHECK (detail IS NULL OR length(detail) <= 500),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX rc_activity_created ON rc_activity (created_at DESC);
CREATE INDEX rc_activity_target ON rc_activity (target_type, target_id);
