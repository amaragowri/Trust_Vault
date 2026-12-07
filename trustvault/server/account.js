import crypto from 'node:crypto';
import { Router } from 'express';
import { hashPassword, verifyPassword } from './password.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Adds the settings columns once. Safe to call on every start. */
export function migrateAccountColumns(db) {
  const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!cols.includes('security_notifications')) {
    db.exec('ALTER TABLE users ADD COLUMN security_notifications INTEGER NOT NULL DEFAULT 1');
  }
  if (!cols.includes('session_timeout_minutes')) {
    db.exec('ALTER TABLE users ADD COLUMN session_timeout_minutes INTEGER NOT NULL DEFAULT 30');
  }
}

export function toUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

function toSettings(row) {
  return {
    securityNotifications: !!row.security_notifications,
    sessionTimeoutMinutes: row.session_timeout_minutes,
    supportsSessionTimeoutConfig: true,
    // flip to true in Step 14 when sessions live in SQLite
    supportsOtherSessionRevocation: false,
  };
}

export function accountRouter(db) {
  const router = Router();

  const getUser = db.prepare('SELECT * FROM users WHERE id = ?');

  // Session + status check on every request (G1: server-side authorisation).
  function requireAuth(req, res, next) {
    const row = req.session?.userId ? getUser.get(req.session.userId) : null;
    if (!row || row.status !== 'active') {
      return res.status(401).json({ message: 'Not logged in' });
    }
    req.user = row;
    next();
  }

  // Header token must match the session token on every state-changing call.
  function requireCsrf(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const sent = Buffer.from(String(req.get('x-csrf-token') ?? ''));
    const want = Buffer.from(String(req.session?.csrfToken ?? ''));
    if (!want.length || sent.length !== want.length || !crypto.timingSafeEqual(sent, want)) {
      return res.status(403).json({ message: 'Invalid or missing CSRF token.' });
    }
    next();
  }

  router.use(['/profile', '/security/password', '/security/settings'], requireAuth, requireCsrf);

  router.get('/profile', (req, res) => res.json(toUser(req.user)));

  router.patch('/profile', (req, res) => {
    const { fullName, email } = req.body ?? {};
    const name = typeof fullName === 'string' ? fullName.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (name.length < 2 || name.length > 120) {
      return res.status(400).json({ message: 'Full name must be 2 to 120 characters.' });
    }
    if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254) {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }
    try {
      db.prepare('UPDATE users SET full_name = ?, email = ? WHERE id = ?').run(name, cleanEmail, req.user.id);
    } catch (e) {
      if (String(e.code).startsWith('SQLITE_CONSTRAINT')) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }
      throw e;
    }
    res.json(toUser(getUser.get(req.user.id)));
  });

  router.post('/security/password', (req, res, next) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }
    if (newPassword.length < 12 || newPassword.length > 256) {
      return res.status(400).json({ message: 'New password must be 12 to 256 characters.' });
    }

    let ok = false;
    try { ok = verifyPassword(currentPassword, req.user.password_hash); } catch { ok = false; }
    // 400, not 401: the client treats any 401 as "session expired" and logs the user out.
    if (!ok) return res.status(400).json({ message: 'Current password is incorrect.' });
    if (newPassword === currentPassword) {
      return res.status(400).json({ message: 'New password must be different from the current one.' });
    }

    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.user.id);

    // New session id after a credential change (prevents session fixation).
    // Keep the CSRF token so the open tab keeps working.
    const { userId, csrfToken } = req.session;
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = userId;
      req.session.csrfToken = csrfToken;
      req.session.save((e) => (e ? next(e) : res.status(204).end()));
    });
  });

  router.get('/security/settings', (req, res) => res.json(toSettings(req.user)));

  router.patch('/security/settings', (req, res) => {
    const { securityNotifications, sessionTimeoutMinutes } = req.body ?? {};
    const sets = [];
    const vals = [];

    if (securityNotifications !== undefined) {
      if (typeof securityNotifications !== 'boolean') {
        return res.status(400).json({ message: 'securityNotifications must be true or false.' });
      }
      sets.push('security_notifications = ?');
      vals.push(securityNotifications ? 1 : 0);
    }
    if (sessionTimeoutMinutes !== undefined) {
      if (!Number.isInteger(sessionTimeoutMinutes) || sessionTimeoutMinutes < 5 || sessionTimeoutMinutes > 480) {
        return res.status(400).json({ message: 'Session timeout must be 5 to 480 minutes.' });
      }
      sets.push('session_timeout_minutes = ?');
      vals.push(sessionTimeoutMinutes);
    }
    if (sets.length) {
      db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...vals, req.user.id);
    }
    const row = getUser.get(req.user.id);
    req.session.cookie.maxAge = row.session_timeout_minutes * 60 * 1000;
    res.json(toSettings(row));
  });

  return router;
}