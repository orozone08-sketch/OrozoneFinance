CREATE TABLE import_batches (
 id TEXT PRIMARY KEY,
 dataset TEXT NOT NULL CHECK(dataset IN ('expenses','income')),
 filename TEXT NOT NULL,
 imported_count INTEGER NOT NULL,
 skipped_count INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

ALTER TABLE expenses ADD COLUMN import_batch_id TEXT;
ALTER TABLE income ADD COLUMN import_batch_id TEXT;

CREATE INDEX expenses_import_batch_idx ON expenses(import_batch_id);
CREATE INDEX income_import_batch_idx ON income(import_batch_id);
