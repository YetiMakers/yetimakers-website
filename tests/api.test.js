// Runs the real server on a temporary database. Needs `npm run build` first.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const PORT = 4711, base = `http://127.0.0.1:${PORT}`, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yeti-'));
let server, cookie = '';
const call = async (method, url, body, headers = {}) => {
  const r = await fetch(base + url, { method, headers: { 'content-type': 'application/json', 'x-requested-with': 'yetimakers', cookie, ...headers }, body: body && JSON.stringify(body) });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch { /* a page */ }
  return { status: r.status, json, text, cookie: r.headers.get('set-cookie') };
};
const admin = (m, u, b, h) => call(m, '/api/admin' + u, b, h);

before(async () => {
  server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT, DATA_DIR: dir, NODE_ENV: 'test' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', () => no(new Error('server stopped'))); });
});
after(() => { server.kill(); fs.rmSync(dir, { recursive: true, force: true }); });

test('visitors: pages, enquiry form and bot trap', async () => {
  const home = await call('GET', '/');
  assert.equal(home.status, 200);
  assert.match(home.text, /Construction ERP/); assert.match(home.text, /Archery/);
  assert.equal((await call('GET', '/products/construction-erp')).status, 200);
  assert.equal((await call('GET', '/products/none')).status, 404);
  assert.equal((await call('POST', '/api/contact', { name: 'Asha', contact: '' })).status, 400);
  assert.equal((await call('POST', '/api/contact', { name: 'Asha', contact: '98', interest: 'construction-erp', message: '<script>x</script>' })).status, 201);
  assert.equal((await call('POST', '/api/contact', { name: 'Bot', contact: 'x', website: 'spam' })).status, 201);
});
test('the admin is closed until someone signs in', async () => {
  for (const u of ['/dashboard', '/leads', '/leads.csv', '/apps', '/settings', '/users']) assert.equal((await admin('GET', u)).status, 401, u);
});
test('first owner, only once; forged requests are refused', async () => {
  const me = { name: 'Owner', email: 'owner@example.com', password: 'a long password' };
  assert.equal((await admin('POST', '/setup', me, { 'x-requested-with': '' })).status, 403);
  assert.equal((await admin('POST', '/setup', { ...me, password: 'short' })).status, 400);
  const r = await admin('POST', '/setup', me);
  assert.equal(r.status, 200); assert.match(r.cookie, /HttpOnly/); assert.match(r.cookie, /SameSite=Strict/);
  cookie = r.cookie.split(';')[0];
  assert.equal((await admin('POST', '/setup', me)).status, 409);
  assert.equal((await admin('POST', '/login', { email: me.email, password: 'wrong' })).status, 401);
});
test('enquiries: listed, searched, updated and exported', async () => {
  const { json } = await admin('GET', '/leads');
  assert.equal(json.length, 1, 'the bot message is not kept'); assert.equal(json[0].app, 'Construction ERP');
  assert.equal((await admin('GET', '/leads?q=%25')).json.length, 0);
  assert.equal((await admin('PATCH', `/leads/${json[0].id}`, { status: 'contacted', notes: '=1+1' })).json.status, 'contacted');
  assert.match((await admin('GET', '/leads.csv')).text, /"'=1\+1"/);
});
test('apps: a new one appears on the site only when published, and text is escaped', async () => {
  const app = { slug: 'test-app', name: 'Test <b>App</b>', status: 'soon', scene: 'blocks', features: [{ title: 'One', text: '' }], images: [], published: false };
  const { json, status } = await admin('POST', '/apps', app);
  assert.equal(status, 201); assert.doesNotMatch((await call('GET', '/')).text, /test-app/);
  assert.equal((await call('GET', '/products/test-app')).status, 404);
  assert.equal((await admin('POST', '/apps', app)).status, 400);
  assert.equal((await admin('PUT', `/apps/${json.id}`, { ...app, site_url: 'javascript:alert(1)' })).status, 400);
  assert.equal((await admin('PUT', `/apps/${json.id}`, { ...app, images: [{ src: 'https://evil.example/x.png' }] })).status, 400);
  assert.equal((await admin('PUT', `/apps/${json.id}`, { ...app, published: true })).status, 200);
  const page = (await call('GET', '/')).text;
  assert.match(page, /test-app/); assert.doesNotMatch(page, /data-stop="blocks"/, 'not featured, so no 3D stop'); assert.doesNotMatch(page, /<b>App/);
});
test('connected apps: key, enquiries, status and disconnecting', async () => {
  const { key } = (await admin('POST', '/apps/1/key')).json, auth = { authorization: `Bearer ${key}`, cookie: '' };
  assert.equal((await call('POST', '/api/v1/leads', { name: 'x', phone: '1' }, { cookie: '' })).status, 401);
  assert.equal((await call('POST', '/api/v1/leads', { name: 'Site lead', phone: '9800000000' }, auth)).status, 201);
  assert.equal((await call('POST', '/api/v1/status', { status: 'ok', version: '2.0', metrics: { 'Active sites': 3 } }, auth)).status, 200);
  const app = (await admin('GET', '/apps/1')).json;
  assert.equal(app.health, 'ok'); assert.equal(app.version, '2.0'); assert.deepEqual(app.metrics, { 'Active sites': 3 }); assert.equal(app.key_hash, undefined);
  await admin('DELETE', '/apps/1/key');
  assert.equal((await call('POST', '/api/v1/events', { message: 'hi' }, auth)).status, 401);
});
test('health check notices an app that is up, then down', async () => {
  const up = http.createServer((q, r) => r.end('ok')); await new Promise((r) => up.listen(0, '127.0.0.1', r));
  const app = (await admin('GET', '/apps/1')).json;
  await admin('PUT', '/apps/1', { ...app, health_url: `http://127.0.0.1:${up.address().port}/` });
  assert.equal((await admin('POST', '/apps/1/check')).json.health, 'ok');
  up.closeAllConnections(); await new Promise((r) => up.close(r));
  assert.equal((await admin('POST', '/apps/1/check')).json.health, 'down');
});
test('images: only real pictures are accepted', async () => {
  const send = async (bytes) => { const d = new FormData(); d.append('image', new Blob([bytes]), 'a.png'); return fetch(base + '/api/admin/images', { method: 'POST', headers: { cookie, 'x-requested-with': 'yetimakers' }, body: d }); };
  assert.equal((await send('<svg onload=alert(1)>')).status, 400);
  const ok = await send(Buffer.from('89504e470d0a1a0a0000', 'hex')); assert.equal(ok.status, 201);
  assert.equal((await fetch(base + (await ok.json()).src)).headers.get('content-type'), 'image/png');
});
test('website text can be edited', async () => {
  const s = (await admin('GET', '/settings')).json;
  assert.equal((await admin('PUT', '/settings', { ...s, heroTitle: 'Hello from the test' })).status, 200);
  assert.match((await call('GET', '/')).text, /Hello from the test/);
});
test('editors cannot manage people, keys or deletions', async () => {
  assert.equal((await admin('POST', '/users', { name: 'Ed', email: 'ed@example.com', password: 'another password', role: 'editor' })).status, 201);
  const owner = cookie; cookie = (await admin('POST', '/login', { email: 'ed@example.com', password: 'another password' })).cookie.split(';')[0];
  assert.equal((await admin('GET', '/users')).status, 403); assert.equal((await admin('POST', '/apps/1/key')).status, 403);
  assert.equal((await admin('DELETE', '/apps/1')).status, 403); assert.equal((await admin('GET', '/leads')).status, 200);
  await admin('POST', '/logout'); assert.equal((await admin('GET', '/leads')).status, 401); cookie = owner;
});
test('guessing passwords is stopped', async () => {
  let last; for (let i = 0; i < 12; i++) last = await admin('POST', '/login', { email: 'owner@example.com', password: 'guess' + i });
  assert.equal(last.status, 429);
});
