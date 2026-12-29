-- Example inquiries for the browser tests. The contact form comes in Phase 8.
INSERT INTO rc_inquiries (id, kind, name, phone, subject, message, locale, submit_key, created_at)
VALUES
  ('test-1', 'demo', 'Example visitor one', '+9647500000001', 'Test Product', 'Private words one', 'ckb', 'k1', '2026-12-01T10:00:00.000Z'),
  ('test-2', 'quotation', 'Example visitor two', '+9647500000002', 'Online shop', 'Private words two', 'ar', 'k2', '2026-12-02T10:00:00.000Z');
