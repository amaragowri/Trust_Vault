import session from 'express-session';
import db from './db.js';

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    sid        TEXT PRIMARY KEY,
    user_id    INTEGER,
    data       TEXT NOT NULL,
    expires    INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_seen  TEXT NOT NULL DEFAULT (datetime('now')),
    ip_address TEXT,
    user_agent TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`);

function expiryOf(sess) {
  const e = sess.cookie?.expires;
  return e ? new Date(e).getTime() : Date.now() + 30 * 60 * 1000;
}

export class SqliteStore extends session.Store {
  get(sid, cb) {
    try {
      const row = db
        .prepare('SELECT data, expires FROM sessions WHERE sid = ?')
        .get(sid);
      if (!row) return cb(null, null);
      if (row.expires <= Date.now()) {
        db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
        return cb(null, null);
      }
      cb(null, JSON.parse(row.data));
    } catch (err) {
      cb(err);
    }
  }

  set(sid, sess, cb) {
    try {
      db.prepare(
        `INSERT INTO sessions (sid, user_id, data, expires, ip_address, user_agent)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(sid) DO UPDATE SET
           user_id = excluded.user_id,
           data = excluded.data,
           expires = excluded.expires,
           last_seen = datetime('now')`
      ).run(
        sid,
        sess.userId ?? null,
        JSON.stringify(sess),
        expiryOf(sess),
        sess.ip ?? null,
        sess.userAgent ?? null
      );
      cb?.();
    } catch (err) {
      cb?.(err);
    }
  }

  touch(sid, sess, cb) {
    try {
      db.prepare(
        "UPDATE sessions SET expires = ?, last_seen = datetime('now') WHERE sid = ?"
      ).run(expiryOf(sess), sid);
      cb?.();
    } catch (err) {
      cb?.(err);
    }
  }

  destroy(sid, cb) {
    try {
      db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      cb?.();
    } catch (err) {
      cb?.(err);
    }
  }
}

// expired sessions cleanup (every 10 min)
setInterval(() => {
  db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
}, 10 * 60 * 1000).unref();