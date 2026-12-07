import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import session from 'express-session';
import db from './db.js';
import { hashPassword, verifyPassword } from './password.js';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { PDFDocument } from 'pdf-lib';
import { writeAudit, computeDigest, GENESIS_HASH } from './audit.js';
import * as mupdf from 'mupdf';
import { accountRouter, migrateAccountColumns } from './account.js';
import { SqliteStore } from './sessionStore.js';
import { installAuditTriggers } from './auditTriggers.js';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json());

// only failed logins count; disabled under tests
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 10000 : 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Try again later.' },
});
app.use('/api/auth/login', loginLimiter);

app.use(
    session({
    name: 'trustvault.sid',
    store: new SqliteStore(),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 60 * 1000,
    },
  })
);

// ---------- CSRF check ----------
const CSRF_EXEMPT = ['/auth/login', '/auth/register'];

app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (CSRF_EXEMPT.includes(req.path)) return next();

  const sent = req.get('X-CSRF-Token');
  const expected = req.session.csrfToken;
  if (!expected || !sent || sent !== expected) {
    return res.status(403).json({ message: 'Invalid or missing CSRF token.' });
  }
  next();
});

installAuditTriggers(db);
migrateAccountColumns(db);
app.use('/api', accountRouter(db));

// ---------- helpers ----------
function toUser(row) {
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

function sessionPayload(req, row) {
  return {
    user: toUser(row),
    csrfToken: req.session.csrfToken,
    expiresAt: req.session.cookie.expires?.toISOString(),
  };
}

function logSecurityEvent(req, eventType, severity, email, description) {
  db.prepare(
    `INSERT INTO security_events
       (event_type, severity, actor_email, description, ip_address)
     VALUES (?, ?, ?, ?, ?)`
  ).run(eventType, severity, email ?? null, description, req.ip ?? null);
}

// ---------- auth routes ----------
app.post('/api/auth/register', (req, res) => {
  const { fullName, email, password } = req.body ?? {};

  if (!fullName?.trim() || !email?.trim() || !password) {
    return res
      .status(400)
      .json({ message: 'Full name, email and password are required.' });
  }
  if (password.length < 12) {
    return res
      .status(400)
      .json({ message: 'Password must be at least 12 characters.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(cleanEmail);

  if (existing) {
    return res
      .status(409)
      .json({ message: 'An account with this email already exists.' });
  }

    const result = db
    .prepare(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)'
    )
    .run(fullName.trim(), cleanEmail, hashPassword(password));

      if (
    process.env.ADMIN_EMAIL &&
    cleanEmail === process.env.ADMIN_EMAIL.trim().toLowerCase()
  ) {
    db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(
      result.lastInsertRowid
    );
  }

  const result = db
    .prepare(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)'
    )
    .run(fullName.trim(), cleanEmail, hashPassword(password));

  const row = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(result.lastInsertRowid);

  req.session.userId = row.id;
  req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  req.session.ip = req.ip;
  req.session.userAgent = req.get('user-agent') ?? null;

  res.status(201).json(sessionPayload(req, row));
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email?.trim() || !password) {
    return res
      .status(400)
      .json({ message: 'Email and password are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(cleanEmail);

  if (!row || !verifyPassword(password, row.password_hash)) {
    logSecurityEvent(
      req,
      'failed_login',
      'medium',
      cleanEmail,
      'Failed login attempt: invalid email or password.'
    );
    writeAudit(req, {
      action: 'login',
      status: 'failure',
      detail: 'Invalid email or password',
      actor: { id: row?.id ?? null, email: cleanEmail },
    });
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  if (row.status !== 'active') {
    logSecurityEvent(
      req,
      'unauthorized_access',
      'high',
      cleanEmail,
      'Login attempt on a deactivated account.'
    );

    writeAudit(req, {
      action: 'login',
      status: 'failure',
      detail: 'Account deactivated',
      actor: { id: row.id, email: cleanEmail },
    });
    return res
      .status(403)
      .json({ message: 'This account has been deactivated.' });
  }

  db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(
    row.id
  );
  const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(row.id);

  // new session id after login (prevents session fixation)
  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({ message: 'Could not start session.' });
    }
    req.session.userId = fresh.id;
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    req.session.ip = req.ip;
    req.session.userAgent = req.get('user-agent') ?? null;
    writeAudit(req, { action: 'login', actor: fresh, detail: 'Login successful' });
    res.json(sessionPayload(req, fresh));
  });
});

app.post('/api/auth/logout', (req, res) => {
  const u = req.session.userId
    ? db.prepare('SELECT id, email FROM users WHERE id = ?').get(req.session.userId)
    : null;
  if (u) writeAudit(req, { action: 'logout', actor: u, detail: 'Logout' });

  req.session.destroy(() => {
    res.clearCookie('trustvault.sid');
    res.status(204).end();
  });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Not logged in' });
  }

  const row = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(req.session.userId);

  if (!row || row.status !== 'active') {
    req.session.destroy(() => {});
    return res.status(401).json({ message: 'Not logged in' });
  }

  res.json(sessionPayload(req, row));
});
// ---------- login check (protected routes ki) ----------
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Not logged in' });
  }
  const row = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(req.session.userId);
  if (!row || row.status !== 'active') {
    return res.status(401).json({ message: 'Not logged in' });
  }
  req.user = row;
  next();
}

// ---------- database row -> frontend format ----------
function toDocument(row) {
  return {
    id: row.id,
    name: row.name,
    ownerId: row.owner_id,
    ownerEmail: row.owner_email,
    ownerName: row.owner_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    pageCount: row.page_count,
    uploadedAt: row.uploaded_at,
    sharedCount: row.shared_count,
    isShared: row.shared_count > 0,
  };
}

function toAudit(row) {
  return {
    seq: row.seq,
    actorId: row.actor_id,
    actorEmail: row.actor_email,
    action: row.action,
    documentId: row.document_id,
    documentName: row.document_name,
    targetId: row.target_id,
    targetEmail: row.target_email,
    detail: row.detail,
    timestamp: row.timestamp,
    status: row.status,
    previousHash: row.previous_hash,
    digest: row.digest,
  };
}

function toSecurityEvent(row) {
  return {
    id: String(row.id),
    eventType: row.event_type,
    severity: row.severity,
    actorEmail: row.actor_email,
    documentId: row.document_id,
    documentName: row.document_name,
    description: row.description,
    ipAddress: row.ip_address,
    timestamp: row.timestamp,
  };
}

// ---------- dashboard ----------
app.get('/api/dashboard', requireAuth, (req, res) => {
  const uid = req.user.id;
  const count = (sql, ...args) => db.prepare(sql).get(...args).n;

  const totalDocuments = count(
    'SELECT COUNT(*) AS n FROM documents WHERE owner_id = ?',
    uid
  );
  const sharedDocuments = count(
    `SELECT COUNT(DISTINCT s.document_id) AS n
       FROM shares s JOIN documents d ON d.id = s.document_id
      WHERE d.owner_id = ? AND s.status = 'active'`,
    uid
  );
  const sharedWithMe = count(
    "SELECT COUNT(*) AS n FROM shares WHERE recipient_id = ? AND status = 'active'",
    uid
  );
  const activePermissions = count(
    `SELECT COUNT(*) AS n
       FROM shares s JOIN documents d ON d.id = s.document_id
      WHERE d.owner_id = ? AND s.status = 'active'`,
    uid
  );

  const recentDocuments = db
    .prepare(
      `SELECT d.*, u.email AS owner_email, u.full_name AS owner_name,
              (SELECT COUNT(*) FROM shares s
                WHERE s.document_id = d.id AND s.status = 'active') AS shared_count
         FROM documents d JOIN users u ON u.id = d.owner_id
        WHERE d.owner_id = ?
        ORDER BY d.uploaded_at DESC LIMIT 5`
    )
    .all(uid)
    .map(toDocument);

  const recentActivity = db
    .prepare('SELECT * FROM audit_log WHERE actor_id = ? ORDER BY seq DESC LIMIT 10')
    .all(uid)
    .map(toAudit);

  const securityEvents = db
    .prepare(
      'SELECT * FROM security_events WHERE actor_email = ? ORDER BY id DESC LIMIT 5'
    )
    .all(req.user.email)
    .map(toSecurityEvent);

  const activityChart = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const perDay = (action) =>
      count(
        `SELECT COUNT(*) AS n FROM audit_log
          WHERE actor_id = ? AND action = ? AND date(timestamp) = ?`,
        uid,
        action,
        date
      );
    activityChart.push({
      date,
      uploads: perDay('upload'),
      views: perDay('view'),
      downloads: perDay('download'),
      shares: perDay('share'),
    });
  }

  res.json({
    totalDocuments,
    sharedDocuments,
    sharedWithMe,
    activePermissions,
    recentDocuments,
    recentActivity,
    securityEvents,
    activityChart,
  });
});

// ---------- documents ----------
const UPLOAD_DIR = path.resolve(process.env.DATA_DIR ?? '.', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_PAGES = 100;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES },
});

const DOC_SELECT = `
  SELECT d.*, u.email AS owner_email, u.full_name AS owner_name,
         (SELECT COUNT(*) FROM shares s
           WHERE s.document_id = d.id AND s.status = 'active') AS shared_count
    FROM documents d JOIN users u ON u.id = d.owner_id`;

app.post('/api/documents/upload', requireAuth, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      const tooBig = err.code === 'LIMIT_FILE_SIZE';
      return res.status(tooBig ? 413 : 400).json({
        message: tooBig ? 'File is larger than 12 MB.' : 'Upload failed.',
      });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: 'No file was uploaded.' });
    }

    const isPdfName = file.originalname.toLowerCase().endsWith('.pdf');
    const isPdfBytes = file.buffer.subarray(0, 5).toString() === '%PDF-';
    if (!isPdfName || !isPdfBytes) {
      return res.status(400).json({ message: 'Only PDF files are allowed.' });
    }

    let pageCount;
    try {
      const pdf = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
      pageCount = pdf.getPageCount();
    } catch {
      return res.status(400).json({ message: 'This is not a valid PDF file.' });
    }
    if (pageCount > MAX_PAGES) {
      return res
        .status(400)
        .json({ message: `PDF has more than ${MAX_PAGES} pages.` });
    }

    const id = crypto.randomUUID();
    const storedPath = path.join(UPLOAD_DIR, `${id}.pdf`);
    fs.writeFileSync(storedPath, file.buffer);

    db.prepare(
      `INSERT INTO documents
         (id, name, owner_id, size_bytes, page_count, stored_path)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, file.originalname, req.user.id, file.size, pageCount, storedPath);

    writeAudit(req, {
      action: 'upload',
      documentId: id,
      documentName: file.originalname,
      detail: `${pageCount} pages, ${file.size} bytes`,
    });

    const row = db.prepare(`${DOC_SELECT} WHERE d.id = ?`).get(id);
    res.status(201).json(toDocument(row));
  });
});

app.get('/api/documents', requireAuth, (req, res) => {
  const search = String(req.query.search ?? '').trim();
  const sortBy = String(req.query.sortBy ?? 'uploadedAt');
  const sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));

  const sortColumns = {
    name: 'd.name',
    uploadedAt: 'd.uploaded_at',
    sizeBytes: 'd.size_bytes',
    pageCount: 'd.page_count',
  };
  const column = sortColumns[sortBy] ?? 'd.uploaded_at';
  const like = `%${search}%`;

  const total = db
    .prepare(
      'SELECT COUNT(*) AS n FROM documents WHERE owner_id = ? AND name LIKE ?'
    )
    .get(req.user.id, like).n;

  const rows = db
    .prepare(
      `${DOC_SELECT}
        WHERE d.owner_id = ? AND d.name LIKE ?
        ORDER BY ${column} ${sortOrder}
        LIMIT ? OFFSET ?`
    )
    .all(req.user.id, like, limit, (page - 1) * limit);

  res.json({ documents: rows.map(toDocument), total });
});


// ---------- access check ----------
function getAccess(userId, documentId) {
  const doc = db.prepare(`${DOC_SELECT} WHERE d.id = ?`).get(documentId);
  if (!doc) return null;

  if (doc.owner_id === userId) {
    return { doc, isOwner: true, permission: 'download' };
  }

  const share = db
    .prepare(
      `SELECT permission FROM shares
        WHERE document_id = ? AND recipient_id = ? AND status = 'active'`
    )
    .get(documentId, userId);
  if (!share) return null;

  return { doc, isOwner: false, permission: share.permission };
}


// owner OR admin can manage (share / revoke / delete)
function getManageAccess(req) {
  const access = getAccess(req.user.id, req.params.id);
  if (access?.isOwner) return access;
  if (req.user.role === 'admin') {
    const doc = db.prepare(`${DOC_SELECT} WHERE d.id = ?`).get(req.params.id);
    if (doc) return { doc, isOwner: false, isAdmin: true, permission: 'download' };
  }
  return null;
}



function toShare(row) {
  return {
    id: String(row.id),
    documentId: row.document_id,
    documentName: row.document_name,
    recipientId: row.recipient_id,
    recipientEmail: row.recipient_email,
    recipientName: row.recipient_name,
    permission: row.permission,
    status: row.status,
    sharedAt: row.shared_at,
    updatedAt: row.updated_at,
  };
}

// ---------- shared with me ----------
app.get('/api/documents/shared', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT d.*, u.email AS owner_email, u.full_name AS owner_name,
              (SELECT COUNT(*) FROM shares x
                WHERE x.document_id = d.id AND x.status = 'active') AS shared_count,
              s.permission AS share_permission,
              s.shared_at  AS share_shared_at,
              s.status     AS share_status
         FROM shares s
         JOIN documents d ON d.id = s.document_id
         JOIN users u ON u.id = d.owner_id
        WHERE s.recipient_id = ? AND s.status = 'active'
        ORDER BY s.shared_at DESC`
    )
    .all(req.user.id);

  res.json(
    rows.map((r) => ({
      ...toDocument(r),
      permission: r.share_permission,
      sharedAt: r.share_shared_at,
      accessStatus: r.share_status,
    }))
  );
});

// ---------- document details ----------
app.get('/api/documents/:id', requireAuth, (req, res) => {
  const access = getAccess(req.user.id, req.params.id);
  if (!access) {
    logSecurityEvent(
      req,
      'permission_violation',
      'medium',
      req.user.email,
      `Attempt to open document ${req.params.id} without access.`
    );
    return res.status(404).json({ message: 'Document not found.' });
  }

  const { doc, isOwner, permission } = access;

  const shares = isOwner
    ? db
        .prepare(
          `SELECT s.*, d.name AS document_name,
                  u.email AS recipient_email, u.full_name AS recipient_name
             FROM shares s
             JOIN users u ON u.id = s.recipient_id
             JOIN documents d ON d.id = s.document_id
            WHERE s.document_id = ? AND s.status = 'active'
            ORDER BY s.shared_at DESC`
        )
        .all(doc.id)
        .map(toShare)
    : [];

  const recentAudit = db
    .prepare(
      'SELECT * FROM audit_log WHERE document_id = ? ORDER BY seq DESC LIMIT 10'
    )
    .all(doc.id)
    .map(toAudit);

  res.json({
    ...toDocument(doc),
    permission: isOwner ? undefined : permission,
    shares,
    recentAudit,
  });
});

// ---------- download ----------
app.get('/api/documents/:id/download', requireAuth, (req, res) => {
  const access = getAccess(req.user.id, req.params.id);
  if (!access || access.permission !== 'download') {
    writeAudit(req, {
      action: 'download',
      documentId: req.params.id,
      detail: 'Download denied',
      status: 'denied',
    });
    logSecurityEvent(
      req,
      'permission_violation',
      'high',
      req.user.email,
      `Download denied for document ${req.params.id}.`
    );
    return res.status(403).json({ message: 'You cannot download this document.' });
  }

  const { doc } = access;
  if (!fs.existsSync(doc.stored_path)) {
    return res.status(404).json({ message: 'File is missing on the server.' });
  }

  writeAudit(req, {
    action: 'download',
    documentId: doc.id,
    documentName: doc.name,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(doc.name)}"`
  );
  res.sendFile(path.resolve(doc.stored_path));
});

// ---------- delete ----------
app.delete('/api/documents/:id', requireAuth, (req, res) => {
  const access = getManageAccess(req);
  if (!access) {
    logSecurityEvent(
      req,
      'permission_violation',
      'high',
      req.user.email,
      `Delete denied for document ${req.params.id}.`
    );
    return res.status(404).json({ message: 'Document not found.' });
  }

  const { doc } = access;

  db.prepare('DELETE FROM documents WHERE id = ?').run(doc.id);
  fs.rmSync(doc.stored_path, { force: true });

  writeAudit(req, {
    action: 'delete',
    documentId: doc.id,
    documentName: doc.name,
  });

  res.status(204).end();
});
// ---------- protected page preview ----------
app.get('/api/documents/:id/preview/:page', requireAuth, (req, res) => {
  const access = getAccess(req.user.id, req.params.id);
  if (!access) {
    logSecurityEvent(
      req,
      'permission_violation',
      'medium',
      req.user.email,
      `Preview denied for document ${req.params.id}.`
    );
    return res.status(404).json({ message: 'Document not found.' });
  }

  const { doc } = access;
  const pageIndex = Number.parseInt(req.params.page, 10);
  if (
    !Number.isInteger(pageIndex) ||
    pageIndex < 0 ||
    pageIndex >= doc.page_count
  ) {
    return res.status(404).json({ message: 'Page not found.' });
  }
  if (!fs.existsSync(doc.stored_path)) {
    return res.status(404).json({ message: 'File is missing on the server.' });
  }

  try {
    const bytes = fs.readFileSync(doc.stored_path);
    const pdf = mupdf.Document.openDocument(bytes, 'application/pdf');
    const page = pdf.loadPage(pageIndex);
    const pixmap = page.toPixmap(
      mupdf.Matrix.scale(1.5, 1.5),
      mupdf.ColorSpace.DeviceRGB,
      false,
      true
    );
    const png = Buffer.from(pixmap.asPNG());

    // one 'view' per user per document per 10 minutes (not per page)
    const recent = db
      .prepare(
        `SELECT 1 FROM audit_log
          WHERE actor_id = ? AND document_id = ? AND action = 'view'
            AND timestamp > datetime('now', '-10 minutes')
          LIMIT 1`
      )
      .get(req.user.id, doc.id);
    if (!recent) {
      writeAudit(req, {
        action: 'view',
        documentId: doc.id,
        documentName: doc.name,
        detail: `Viewed document (${doc.page_count} pages)`,
      });
    }
    res.set({
      'Content-Type': 'image/png',
      'Cache-Control': 'private, no-store',
    });
    res.send(png);
  } catch (err) {
    console.error('Preview failed:', err);
    res.status(500).json({ message: 'Could not render this page.' });
  }
});

// ---------- sharing ----------
const PERMISSIONS = ['view', 'download'];

const SHARE_SELECT = `
  SELECT s.*, d.name AS document_name,
         u.email AS recipient_email, u.full_name AS recipient_name
    FROM shares s
    JOIN documents d ON d.id = s.document_id
    JOIN users u ON u.id = s.recipient_id`;

// Only the owner can manage shares. Returns the document or null.
function getOwnedDocument(req, res) {
  const access = getManageAccess(req);
  if (!access) {
    logSecurityEvent(
      req,
      'permission_violation',
      'high',
      req.user.email,
      `Share management denied for document ${req.params.id}.`
    );
    res.status(404).json({ message: 'Document not found.' });
    return null;
  }
  return access.doc;
}

app.get('/api/users/lookup', requireAuth, (req, res) => {
  const email = String(req.query.email ?? '').trim().toLowerCase();
  const row = db
    .prepare(
      "SELECT id, email, full_name FROM users WHERE email = ? AND status = 'active'"
    )
    .get(email);
  if (!row) {
    return res
      .status(404)
      .json({ message: 'No active user found with this email.' });
  }
  res.json({ id: row.id, email: row.email, fullName: row.full_name });
});

app.get('/api/documents/:id/shares', requireAuth, (req, res) => {
  const doc = getOwnedDocument(req, res);
  if (!doc) return;
  const rows = db
    .prepare(`${SHARE_SELECT} WHERE s.document_id = ? ORDER BY s.shared_at DESC`)
    .all(doc.id);
  res.json(rows.map(toShare));
});

app.post('/api/documents/:id/shares', requireAuth, (req, res) => {
  const doc = getOwnedDocument(req, res);
  if (!doc) return;

  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const permission = req.body?.permission;
  if (!email || !PERMISSIONS.includes(permission)) {
    return res
      .status(400)
      .json({ message: 'A valid email and permission (view or download) are required.' });
  }

  const recipient = db
    .prepare("SELECT * FROM users WHERE email = ? AND status = 'active'")
    .get(email);
  if (!recipient) {
    return res
      .status(404)
      .json({ message: 'No active user found with this email.' });
  }
    if (recipient.id === doc.owner_id) {
        return res.status(400).json({ message: 'The owner already has access.' });
  }

  const existing = db
    .prepare('SELECT * FROM shares WHERE document_id = ? AND recipient_id = ?')
    .get(doc.id, recipient.id);

  if (existing && existing.status === 'active') {
    return res
      .status(409)
      .json({ message: 'This document is already shared with this user.' });
  }

  if (existing) {
    // re-share after a revoke: reuse the old row
    db.prepare(
      `UPDATE shares
          SET permission = ?, status = 'active',
              shared_at = datetime('now'), updated_at = NULL
        WHERE id = ?`
    ).run(permission, existing.id);
  } else {
    db.prepare(
      'INSERT INTO shares (document_id, recipient_id, permission) VALUES (?, ?, ?)'
    ).run(doc.id, recipient.id, permission);
  }

  writeAudit(req, {
    action: 'share',
    documentId: doc.id,
    documentName: doc.name,
    targetId: recipient.id,
    targetEmail: recipient.email,
    detail: `Granted ${permission} access`,
  });

  const row = db
    .prepare(`${SHARE_SELECT} WHERE s.document_id = ? AND s.recipient_id = ?`)
    .get(doc.id, recipient.id);
  res.status(201).json(toShare(row));
});

app.patch('/api/documents/:id/shares/:email', requireAuth, (req, res) => {
  const doc = getOwnedDocument(req, res);
  if (!doc) return;

  const email = req.params.email.trim().toLowerCase();
  const permission = req.body?.permission;
  if (!PERMISSIONS.includes(permission)) {
    return res
      .status(400)
      .json({ message: 'Permission must be view or download.' });
  }

  const share = db
    .prepare(
      `${SHARE_SELECT} WHERE s.document_id = ? AND u.email = ? AND s.status = 'active'`
    )
    .get(doc.id, email);
  if (!share) {
    return res.status(404).json({ message: 'Active share not found.' });
  }

  db.prepare(
    "UPDATE shares SET permission = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(permission, share.id);

  writeAudit(req, {
    action: 'permission_change',
    documentId: doc.id,
    documentName: doc.name,
    targetId: share.recipient_id,
    targetEmail: share.recipient_email,
    detail: `${share.permission} -> ${permission}`,
  });

  const fresh = db
    .prepare(`${SHARE_SELECT} WHERE s.id = ?`)
    .get(share.id);
  res.json(toShare(fresh));
});

app.delete('/api/documents/:id/shares/:email', requireAuth, (req, res) => {
  const doc = getOwnedDocument(req, res);
  if (!doc) return;

  const email = req.params.email.trim().toLowerCase();
  const share = db
    .prepare(
      `${SHARE_SELECT} WHERE s.document_id = ? AND u.email = ? AND s.status = 'active'`
    )
    .get(doc.id, email);
  if (!share) {
    return res.status(404).json({ message: 'Active share not found.' });
  }

  db.prepare(
    "UPDATE shares SET status = 'revoked', updated_at = datetime('now') WHERE id = ?"
  ).run(share.id);

  writeAudit(req, {
    action: 'revoke',
    documentId: doc.id,
    documentName: doc.name,
    targetId: share.recipient_id,
    targetEmail: share.recipient_email,
    detail: `Revoked ${share.permission} access`,
  });

  res.status(204).end();
});

app.get('/api/permissions', requireAuth, (req, res) => {
  const search = String(req.query.search ?? '').trim();
  const status = ['active', 'revoked'].includes(req.query.status)
    ? req.query.status
    : null;
  const permission = PERMISSIONS.includes(req.query.permission)
    ? req.query.permission
    : null;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));

  const where = ['d.owner_id = ?'];
  const args = [req.user.id];
  if (search) {
    where.push('(u.email LIKE ? OR d.name LIKE ?)');
    args.push(`%${search}%`, `%${search}%`);
  }
  if (status) {
    where.push('s.status = ?');
    args.push(status);
  }
  if (permission) {
    where.push('s.permission = ?');
    args.push(permission);
  }
  const whereSql = where.join(' AND ');

  const total = db
    .prepare(
      `SELECT COUNT(*) AS n
         FROM shares s
         JOIN documents d ON d.id = s.document_id
         JOIN users u ON u.id = s.recipient_id
        WHERE ${whereSql}`
    )
    .get(...args).n;

  const rows = db
    .prepare(
      `${SHARE_SELECT} WHERE ${whereSql}
        ORDER BY s.shared_at DESC LIMIT ? OFFSET ?`
    )
    .all(...args, limit, (page - 1) * limit);

  res.json({ permissions: rows.map(toShare), total });
});

// ---------- audit logs ----------
// Admin sees everything. A normal user sees entries where they acted,
// were the target, or that concern a document they own.
function auditScope(user) {
  if (user.role === 'admin') return { sql: '1 = 1', args: [] };
  return {
    sql: `(actor_id = ? OR target_id = ?
           OR document_id IN (SELECT id FROM documents WHERE owner_id = ?))`,
    args: [user.id, user.id, user.id],
  };
}

app.get('/api/audit', requireAuth, (req, res) => {
  const scope = auditScope(req.user);
  const where = [scope.sql];
  const args = [...scope.args];

  const { action, documentId, actor, from, to } = req.query;
  if (action) {
    where.push('action LIKE ?');
    args.push(`%${String(action)}%`);
  }
  if (documentId) {
    where.push('(document_id = ? OR document_name LIKE ?)');
    args.push(String(documentId), `%${String(documentId)}%`);
  }
  if (actor) {
    where.push('actor_email LIKE ?');
    args.push(`%${String(actor)}%`);
  }
  if (from) {
    where.push('date(timestamp) >= date(?)');
    args.push(String(from));
  }
  if (to) {
    where.push('date(timestamp) <= date(?)');
    args.push(String(to));
  }

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const whereSql = where.join(' AND ');

  const total = db
    .prepare(`SELECT COUNT(*) AS n FROM audit_log WHERE ${whereSql}`)
    .get(...args).n;

  const rows = db
    .prepare(
      `SELECT * FROM audit_log WHERE ${whereSql}
        ORDER BY seq DESC LIMIT ? OFFSET ?`
    )
    .all(...args, limit, (page - 1) * limit);

  res.json({ entries: rows.map(toAudit), total });
});

// ---------- audit verification ----------
// Re-computes every hash from the first entry to the last.
function runVerification() {
  const rows = db.prepare('SELECT * FROM audit_log ORDER BY seq ASC').all();
  let expectedPrevious = GENESIS_HASH;
  const broken = [];
  const statusBySeq = new Map();

  for (const r of rows) {
    const linkOk = r.previous_hash === expectedPrevious;
    const hashOk =
      computeDigest({
        previousHash: r.previous_hash,
        actorId: r.actor_id,
        actorEmail: r.actor_email,
        action: r.action,
        documentId: r.document_id,
        documentName: r.document_name,
        targetId: r.target_id,
        targetEmail: r.target_email,
        detail: r.detail,
        timestamp: r.timestamp,
        status: r.status,
      }) === r.digest;

    const ok = linkOk && hashOk;
    if (!ok) broken.push(r.seq);
    statusBySeq.set(r.seq, ok ? 'verified' : 'failed');
    expectedPrevious = r.digest;
  }

  return {
    total: rows.length,
    broken,
    statusBySeq,
    headHash: rows.length ? expectedPrevious : '',
  };
}

function verificationResponse(req) {
  const { total, broken, statusBySeq, headHash } = runVerification();
  const scope = auditScope(req.user);
  const visible = db
    .prepare(
      `SELECT * FROM audit_log WHERE ${scope.sql} ORDER BY seq DESC LIMIT 200`
    )
    .all(...scope.args);

  return {
    totalEntries: total,
    verifiedEntries: total - broken.length,
    integrityFailures: broken.length,
    chainStatus:
      total === 0 ? 'unverified' : broken.length === 0 ? 'valid' : 'broken',
    lastVerifiedAt: new Date().toISOString(),
    headHash,
    brokenSequences: broken,
    entries: visible.map((r) => ({
      ...toAudit(r),
      integrityStatus: statusBySeq.get(r.seq),
    })),
  };
}

app.get('/api/audit/verify', requireAuth, (req, res) => {
  res.json(verificationResponse(req));
});

app.post('/api/audit/verify', requireAuth, (req, res) => {
  const result = verificationResponse(req);
  writeAudit(req, {
    action: 'audit_verify',
    detail: `${result.totalEntries} entries checked, ${result.integrityFailures} failures`,
    status: result.integrityFailures === 0 ? 'success' : 'failure',
  });
  res.json(result);
});

// ---------- security events ----------
app.get('/api/security/events', requireAuth, (req, res) => {
  const where = [];
  const args = [];

  if (req.user.role !== 'admin') {
    where.push('actor_email = ?');
    args.push(req.user.email);
  }

  const { search, eventType, severity, from, to } = req.query;
  if (search) {
    where.push(
      '(description LIKE ? OR actor_email LIKE ? OR document_name LIKE ?)'
    );
    const like = `%${String(search)}%`;
    args.push(like, like, like);
  }
  if (eventType) {
    where.push('event_type = ?');
    args.push(String(eventType));
  }
  if (['low', 'medium', 'high', 'critical'].includes(severity)) {
    where.push('severity = ?');
    args.push(severity);
  }
  if (from) {
    where.push('date(timestamp) >= date(?)');
    args.push(String(from));
  }
  if (to) {
    where.push('date(timestamp) <= date(?)');
    args.push(String(to));
  }

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = db
    .prepare(`SELECT COUNT(*) AS n FROM security_events ${whereSql}`)
    .get(...args).n;

  const rows = db
    .prepare(
      `SELECT * FROM security_events ${whereSql}
        ORDER BY id DESC LIMIT ? OFFSET ?`
    )
    .all(...args, limit, (page - 1) * limit);

  res.json({ events: rows.map(toSecurityEvent), total });
});

// ---------- serve built frontend (production) ----------
const CLIENT_DIST = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')),
  '../../client/dist'
);
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ message: 'Not found.' });
    }
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

app.listen(process.env.PORT ?? 5000, () => {
  console.log(`Server running on http://localhost:${process.env.PORT ?? 5000}`);
});