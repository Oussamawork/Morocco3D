-- The D1 database "rabat-visitors" (EU). Set the key's fingerprint by hand; never commit the key.
CREATE TABLE IF NOT EXISTS totals (day TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, kind, name)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
