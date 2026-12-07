import db from './db.js';
import { installAuditTriggers, dropAuditTriggers } from './auditTriggers.js';

dropAuditTriggers(db);
db.exec('DELETE FROM audit_log');
db.exec("DELETE FROM sqlite_sequence WHERE name = 'audit_log'");
installAuditTriggers(db);
console.log('audit_log reset');