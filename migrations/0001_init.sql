-- Editable site content. One row per blog post, event, product, club item or gallery image.
CREATE TABLE entries (
  id TEXT PRIMARY KEY,
  collection TEXT NOT NULL,
  slug TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX entries_by_collection ON entries (collection, position);
CREATE UNIQUE INDEX entries_slug ON entries (collection, slug);

-- Bumped on every write so each Worker isolate knows when its cached copy is stale.
CREATE TABLE content_versions (
  collection TEXT PRIMARY KEY,
  version INTEGER NOT NULL
);
INSERT INTO content_versions (collection, version) VALUES
  ('blogs', 1), ('events', 1), ('products', 1), ('club', 1), ('gallery', 1);

CREATE TABLE admin_users (
  email TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Only the SHA-256 of a session token is stored.
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX login_attempts_by_time ON login_attempts (created_at);
