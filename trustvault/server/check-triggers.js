import db from './db.js';
import { installAuditTriggers } from './auditTriggers.js';

installAuditTriggers(db);

for (const sql of [
  "UPDATE audit_log SET detail = 'x' WHERE seq = 1",
  'DELETE FROM audit_log WHERE seq = 1',
]) {
  try {
    db.prepare(sql).run();
    console.log('NOT BLOCKED:', sql);
  } catch (e) {
    console.log('BLOCKED:', e.message);
  }
}