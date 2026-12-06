-- Run only against the new productivity D1 staging database.
CREATE TABLE IF NOT EXISTS kn_infra_meta (id INTEGER PRIMARY KEY CHECK(id=1), version TEXT NOT NULL);
INSERT OR IGNORE INTO kn_infra_meta (id, version) VALUES (1, 'productivity-1');
