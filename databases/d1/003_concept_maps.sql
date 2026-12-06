-- Apply to the productivity D1 database. Existing account and community data live in Supabase.
CREATE TABLE IF NOT EXISTS kn_concept_maps (
  owner_id TEXT NOT NULL,
  id TEXT NOT NULL,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
  body TEXT NOT NULL CHECK(length(body) <= 60000),
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, id)
);
CREATE INDEX IF NOT EXISTS kn_concept_maps_recent ON kn_concept_maps(owner_id, updated_at DESC, id);

-- One counter per notebook owner. Mutations and counters commit or roll back together.
CREATE TABLE IF NOT EXISTS kn_map_write_window (
  owner_id TEXT PRIMARY KEY,
  minute INTEGER NOT NULL,
  writes INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS kn_map_created AFTER INSERT ON kn_concept_maps BEGIN
  INSERT INTO kn_map_write_window VALUES (NEW.owner_id, unixepoch()/60, 1)
  ON CONFLICT(owner_id) DO UPDATE SET minute=excluded.minute,
    writes=CASE WHEN minute=excluded.minute THEN writes+1 ELSE 1 END;
  SELECT CASE WHEN writes>45 THEN RAISE(ABORT,'kn_concept_maps_busy') END
    FROM kn_map_write_window WHERE owner_id=NEW.owner_id;
END;
CREATE TRIGGER IF NOT EXISTS kn_map_edited AFTER UPDATE ON kn_concept_maps BEGIN
  INSERT INTO kn_map_write_window VALUES (NEW.owner_id, unixepoch()/60, 1)
  ON CONFLICT(owner_id) DO UPDATE SET minute=excluded.minute,
    writes=CASE WHEN minute=excluded.minute THEN writes+1 ELSE 1 END;
  SELECT CASE WHEN writes>45 THEN RAISE(ABORT,'kn_concept_maps_busy') END
    FROM kn_map_write_window WHERE owner_id=NEW.owner_id;
END;
