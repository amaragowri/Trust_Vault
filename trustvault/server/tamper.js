import db from './db.js';
import { installAuditTriggers, dropAuditTriggers } from './auditTriggers.js';

const [, , mode, seq] = process.argv;

dropAuditTriggers(db);
if (mode === 'on') {
  db.prepare(
    "UPDATE audit_log SET detail = COALESCE(detail, '') || ' [TAMPERED]' WHERE seq = ?"
  ).run(seq);
} else {
  db.prepare(
    "UPDATE audit_log SET detail = REPLACE(detail, ' [TAMPERED]', '') WHERE seq = ?"
  ).run(seq);
}
installAuditTriggers(db);
console.log('done');