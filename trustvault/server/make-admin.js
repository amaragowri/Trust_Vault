import db from './db.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.log('Usage: node make-admin.js user@example.com');
  process.exit(1);
}
const r = db.prepare("UPDATE users SET role = 'admin' WHERE email = ?").run(email);
console.log(r.changes ? `${email} is now admin` : 'No such user');