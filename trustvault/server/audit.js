import 'dotenv/config';
import crypto from 'node:crypto';
import db from './db.js';

const AUDIT_KEY = process.env.AUDIT_KEY;
if (!AUDIT_KEY) throw new Error('AUDIT_KEY missing in .env');
export const GENESIS_HASH = '0'.repeat(64);

// Same formula is used when writing AND when verifying
export function computeDigest(e) {
  const payload = [
    e.previousHash,
    e.actorId ?? '',
    e.actorEmail,
    e.action,
    e.documentId ?? '',
    e.documentName ?? '',
    e.targetId ?? '',
    e.targetEmail ?? '',
    e.detail ?? '',
    e.timestamp,
    e.status,
  ].join('|');

  return crypto.createHmac('sha256', AUDIT_KEY).update(payload).digest('hex');
}

export function writeAudit(
  req,
  {
    action,
    documentId = null,
    documentName = null,
    targetId = null,
    targetEmail = null,
    detail = null,
    status = 'success',
    actor: actorOverride = null,
  }
) {
  const actor = actorOverride ?? req.user ?? null;
  const last = db
    .prepare('SELECT digest FROM audit_log ORDER BY seq DESC LIMIT 1')
    .get();

  const entry = {
    previousHash: last?.digest ?? GENESIS_HASH,
    actorId: actor?.id ?? null,
    actorEmail: actor?.email ?? 'anonymous',
    action,
    documentId,
    documentName,
    targetId,
    targetEmail,
    detail,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    status,
  };
  const digest = computeDigest(entry);

  db.prepare(
    `INSERT INTO audit_log
       (actor_id, actor_email, action, document_id, document_name,
        target_id, target_email, detail, timestamp, status,
        previous_hash, digest)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entry.actorId,
    entry.actorEmail,
    entry.action,
    entry.documentId,
    entry.documentName,
    entry.targetId,
    entry.targetEmail,
    entry.detail,
    entry.timestamp,
    entry.status,
    entry.previousHash,
    digest
  );
}