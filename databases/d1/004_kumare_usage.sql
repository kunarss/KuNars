-- Apply to the Productivity database in the target environment.
CREATE TABLE IF NOT EXISTS kumare_usage (
  day TEXT NOT NULL, owner TEXT NOT NULL, used INTEGER NOT NULL,
  PRIMARY KEY(day,owner)
);
