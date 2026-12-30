-- One row. Its value changes when visitors may see something new, so old
-- copies of pages are no longer used.
CREATE TABLE rc_page_version (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  value TEXT NOT NULL
);
INSERT INTO rc_page_version (id, value) VALUES (1, 'first');
