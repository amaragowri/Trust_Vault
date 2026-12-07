import Database from 'better-sqlite3';

import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR ?? '.';
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, 'trustvault.db'));
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name     TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user',
    status        TEXT NOT NULL DEFAULT 'active',
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    last_login_at TEXT
  );

  CREATE TABLE IF NOT EXISTS documents (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    owner_id    INTEGER NOT NULL REFERENCES users(id),
    mime_type   TEXT NOT NULL DEFAULT 'application/pdf',
    size_bytes  INTEGER NOT NULL,
    page_count  INTEGER NOT NULL,
    stored_path TEXT NOT NULL,
    uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shares (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id  TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    recipient_id INTEGER NOT NULL REFERENCES users(id),
    permission   TEXT NOT NULL DEFAULT 'view',
    status       TEXT NOT NULL DEFAULT 'active',
    shared_at    TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT,
    UNIQUE (document_id, recipient_id)
  );

  CREATE TABLE IF NOT EXISTS audit_log (
    seq           INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_id      INTEGER,
    actor_email   TEXT NOT NULL,
    action        TEXT NOT NULL,
    document_id   TEXT,
    document_name TEXT,
    target_id     INTEGER,
    target_email  TEXT,
    detail        TEXT,
    timestamp     TEXT NOT NULL DEFAULT (datetime('now')),
    status        TEXT NOT NULL DEFAULT 'success',
    previous_hash TEXT NOT NULL,
    digest        TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS security_events (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type    TEXT NOT NULL,
    severity      TEXT NOT NULL,
    actor_email   TEXT,
    document_id   TEXT,
    document_name TEXT,
    description   TEXT NOT NULL,
    ip_address    TEXT,
    timestamp     TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export default db;