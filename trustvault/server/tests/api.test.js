import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';
import Database from 'better-sqlite3';

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 5055;
const BASE = `http://localhost:${PORT}`;
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'trustvault-test-'));
const ENV = {
  ...process.env,
  PORT: String(PORT),
  SESSION_SECRET: 'test-session-secret',
  AUDIT_KEY: 'test-audit-key',
  NODE_ENV: 'test',
};
let server;

function startServer() {
  server = spawn('node', [path.join(SERVER_DIR, 'index.js')], {
    cwd: WORK, // db + uploads are created relative to cwd
    env: ENV,
    stdio: 'ignore',
  });
  return waitUp();
}
async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(`${BASE}/api/auth/me`);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error('server did not start');
}
function stopServer() {
  return new Promise((resolve) => {
    server.once('exit', resolve);
    server.kill();
  });
}
function runScript(file, ...args) {
  return spawnSync('node', [path.join(SERVER_DIR, file), ...args], {
    cwd: WORK,
    env: ENV,
    encoding: 'utf8',
  });
}

class Client {
  cookie = '';
  csrf = '';
  async call(method, url, body, headers = {}) {
    const h = { ...headers };
    if (this.cookie) h.Cookie = this.cookie;
    if (this.csrf) h['X-CSRF-Token'] = this.csrf;
    let payload = body;
    if (body && !(body instanceof FormData)) {
      h['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(BASE + url, { method, headers: h, body: payload });
    const set = res.headers.getSetCookie?.() ?? [];
    const sid = set.find((c) => c.startsWith('trustvault.sid='));
    if (sid) this.cookie = sid.split(';')[0];
    return res;
  }
  async json(method, url, body) {
    const res = await this.call(method, url, body);
    let data = null;
    try { data = await res.json(); } catch {}
    return { status: res.status, data };
  }
  async register(name, email) {
    const r = await this.json('POST', '/api/auth/register', {
      fullName: name, email, password: 'a-very-long-password-1',
    });
    assert.equal(r.status, 201);
    this.csrf = r.data.csrfToken;
    return r.data.user;
  }
  async login(email, password = 'a-very-long-password-1') {
    const r = await this.json('POST', '/api/auth/login', { email, password });
    if (r.status === 200) this.csrf = r.data.csrfToken;
    return r;
  }
}

async function makePdf(pages = 2) {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pages; i++) pdf.addPage([300, 300]);
  return Buffer.from(await pdf.save());
}
async function uploadPdf(client, name = 'doc.pdf', pages = 2) {
  const form = new FormData();
  form.append('file', new Blob([await makePdf(pages)], { type: 'application/pdf' }), name);
  const res = await client.call('POST', '/api/documents/upload', form);
  return { status: res.status, data: await res.json() };
}

let amara, ravi, siva, doc;

before(async () => {
  await startServer();
  amara = new Client();
  ravi = new Client();
  siva = new Client();
  await amara.register('Amara', 'amara@test.com');
  await ravi.register('Ravi', 'ravi@test.com');
  await siva.register('Siva', 'siva@test.com');
  const r = runScript('make-admin.js', 'siva@test.com');
  assert.match(r.stdout, /is now admin/);
  doc = (await uploadPdf(amara, 'amara-secret.pdf', 2)).data;
});

after(async () => {
  await stopServer();
  fs.rmSync(WORK, { recursive: true, force: true });
});

// ---------- Authentication / CSRF ----------
test('G1: unauthenticated requests are rejected', async () => {
  const anon = new Client();
  assert.equal((await anon.json('GET', '/api/documents')).status, 401);
  assert.equal((await anon.json('GET', '/api/dashboard')).status, 401);
});

test('G1: wrong password is rejected, correct password works', async () => {
  const c = new Client();
  assert.equal((await c.login('amara@test.com', 'wrong-password-123')).status, 401);
  assert.equal((await c.login('amara@test.com')).status, 200);
});

test('G1: state-changing request without CSRF token is blocked', async () => {
  const c = new Client();
  await c.login('amara@test.com');
  c.csrf = '';
  const r = await c.json('DELETE', `/api/documents/${doc.id}`);
  assert.equal(r.status, 403);
});

// ---------- Access control ----------
test('G1: user with no share cannot open, preview or download', async () => {
  assert.equal((await ravi.json('GET', `/api/documents/${doc.id}`)).status, 404);
  assert.equal((await ravi.call('GET', `/api/documents/${doc.id}/preview/0`)).status, 404);
  assert.equal((await ravi.call('GET', `/api/documents/${doc.id}/download`)).status, 403);
});

test('G4: non-owner cannot manage shares', async () => {
  const r = await ravi.json('POST', `/api/documents/${doc.id}/shares`, {
    email: 'siva@test.com', permission: 'view',
  });
  assert.equal(r.status, 404);
});

test('G2+G3: view share allows preview but not download; upgrade allows download; revoke removes access', async () => {
  let r = await amara.json('POST', `/api/documents/${doc.id}/shares`, {
    email: 'ravi@test.com', permission: 'view',
  });
  assert.equal(r.status, 201);

  assert.equal((await ravi.call('GET', `/api/documents/${doc.id}/preview/0`)).status, 200);
  assert.equal((await ravi.call('GET', `/api/documents/${doc.id}/download`)).status, 403);

  r = await amara.json('PATCH', `/api/documents/${doc.id}/shares/ravi@test.com`, {
    permission: 'download',
  });
  assert.equal(r.status, 200);
  assert.equal((await ravi.call('GET', `/api/documents/${doc.id}/download`)).status, 200);

  r = await amara.json('DELETE', `/api/documents/${doc.id}/shares/ravi@test.com`);
  assert.equal(r.status, 204);
  assert.equal((await ravi.call('GET', `/api/documents/${doc.id}/preview/0`)).status, 404);
  assert.equal((await ravi.call('GET', `/api/documents/${doc.id}/download`)).status, 403);
});

test('G1: upload rejects non-PDF files', async () => {
  const form = new FormData();
  form.append('file', new Blob(['hello'], { type: 'text/plain' }), 'x.pdf');
  const res = await amara.call('POST', '/api/documents/upload', form);
  assert.equal(res.status, 400);
});

// ---------- Admin override ----------
test('G4: admin can share, revoke and delete another user\'s document', async () => {
  const d = (await uploadPdf(amara, 'for-admin.pdf', 1)).data;
  let r = await siva.json('POST', `/api/documents/${d.id}/shares`, {
    email: 'ravi@test.com', permission: 'view',
  });
  assert.equal(r.status, 201);
  assert.equal((await siva.json('DELETE', `/api/documents/${d.id}/shares/ravi@test.com`)).status, 204);
  assert.equal((await siva.json('DELETE', `/api/documents/${d.id}`)).status, 204);
});

test('G4: normal user cannot delete someone else\'s document', async () => {
  assert.equal((await ravi.json('DELETE', `/api/documents/${doc.id}`)).status, 404);
});

// ---------- Audit log ----------
test('G5: opening many pages logs exactly one view entry', async () => {
  const d = (await uploadPdf(amara, 'views.pdf', 3)).data;
  for (const p of [0, 1, 2]) {
    assert.equal((await amara.call('GET', `/api/documents/${d.id}/preview/${p}`)).status, 200);
  }
  const r = await amara.json('GET', `/api/audit?documentId=${d.id}&action=view`);
  assert.equal(r.data.total, 1);
});

test('G5: login success, failure and logout are audited', async () => {
  const c = new Client();
  await c.login('ravi@test.com', 'wrong-password-123');
  await c.login('ravi@test.com');
  await c.call('POST', '/api/auth/logout');
  const r = await siva.json('GET', '/api/audit?actor=ravi@test.com&limit=100');
  const rows = r.data.entries.filter((e) => e.action === 'login' || e.action === 'logout');
  assert.ok(rows.some((e) => e.action === 'login' && e.status === 'failure'));
  assert.ok(rows.some((e) => e.action === 'login' && e.status === 'success'));
  assert.ok(rows.some((e) => e.action === 'logout'));
});

test('G5: audit chain verifies as valid', async () => {
  const r = await siva.json('GET', '/api/audit/verify');
  assert.equal(r.data.chainStatus, 'valid');
  assert.equal(r.data.integrityFailures, 0);
});

test('G5: audit_log rows cannot be updated or deleted (append-only triggers)', () => {
  const db = new Database(path.join(WORK, 'trustvault.db'));
  assert.throws(() => db.prepare("UPDATE audit_log SET detail = 'x' WHERE seq = 1").run(), /append-only/);
  assert.throws(() => db.prepare('DELETE FROM audit_log WHERE seq = 1').run(), /append-only/);
  db.close();
});

test('G5: tampering with an entry is detected, restoring it is valid again', async () => {
  runScript('tamper.js', 'on', '1');
  let r = await siva.json('GET', '/api/audit/verify');
  assert.equal(r.data.chainStatus, 'broken');
  assert.ok(r.data.brokenSequences.includes(1));

  runScript('tamper.js', 'off', '1');
  r = await siva.json('GET', '/api/audit/verify');
  assert.equal(r.data.chainStatus, 'valid');
});

// ---------- Sessions ----------
test('G1: session survives a server restart (stored in SQLite)', async () => {
  const c = new Client();
  await c.login('amara@test.com');
  assert.equal((await c.json('GET', '/api/auth/me')).status, 200);

  await stopServer();
  await startServer();

  assert.equal((await c.json('GET', '/api/auth/me')).status, 200);
});