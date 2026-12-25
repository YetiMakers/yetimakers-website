import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Router, json } from 'express';
import multer from 'multer';
import { db, getSettings, saveSettings, readApp, logEvent } from './db.js';
import { config, uploadsDir, today } from './config.js';
import * as auth from './auth.js';
import * as v from './validate.js';
import { checkHealth } from './health.js';

export const adminApi = Router();
adminApi.use(json({ limit: '300kb' }));
adminApi.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  // Other sites cannot send this header, which stops forged requests (as does the SameSite cookie).
  if (req.method !== 'GET' && req.get('x-requested-with') !== 'yetimakers') return res.status(403).json({ error: 'Request refused.' });
  next();
});

const loginLimit = auth.rateLimit(10, 15, 'Too many tries. Wait 15 minutes and try again.');
const userCount = () => db.prepare('SELECT count(*) n FROM users').get().n;

adminApi.get('/session', (req, res) => {
  const user = auth.currentUser(req);
  res.json({ user: user ?? null, setup: !user && userCount() === 0, setupToken: config.production });
});
adminApi.post('/setup', loginLimit, async (req, res) => {
  const b = req.body;
  if (userCount()) return res.status(409).json({ error: 'An owner account already exists. Please sign in.' });
  if (config.production && (!config.setupToken || auth.sha256(String(b.token)) !== auth.sha256(config.setupToken)))
    return res.status(403).json({ error: 'The setup code does not match SETUP_TOKEN on the server.' });
  const name = v.text(b.name, 'Name', 80, { required: true }), mail = v.email(b.email);
  const hash = await auth.hashPassword(v.password(b.password));
  // The count is checked again in the insert, in case two people set up at once.
  const r = db.prepare("INSERT INTO users (email,name,role,password) SELECT ?,?,'owner',? WHERE NOT EXISTS (SELECT 1 FROM users)").run(mail, name, hash);
  if (!r.changes) return res.status(409).json({ error: 'An owner account already exists. Please sign in.' });
  auth.startSession(res, r.lastInsertRowid);
  res.json({ user: { id: r.lastInsertRowid, email: mail, name, role: 'owner' } });
});
adminApi.post('/login', loginLimit, async (req, res) => {
  const user = await auth.login(String(req.body.email || '').trim(), String(req.body.password || '').slice(0, 200));
  if (!user) return res.status(401).json({ error: 'That email and password do not match.' });
  auth.startSession(res, user.id);
  res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});
adminApi.post('/logout', (req, res) => { auth.endSession(req, res); res.json({ ok: true }); });

adminApi.use(auth.requireUser);
const { requireOwner } = auth;

adminApi.post('/password', loginLimit, async (req, res) => {
  const row = db.prepare('SELECT password FROM users WHERE id = ?').get(req.user.id);
  if (!await auth.checkPassword(String(req.body.current || ''), row.password)) return res.status(400).json({ error: 'Your current password is not right.' });
  const hash = await auth.hashPassword(v.password(req.body.next));
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, req.user.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(req.user.id);
  auth.startSession(res, req.user.id);
  res.json({ ok: true });
});

// ---------- dashboard
adminApi.get('/dashboard', (req, res) => {
  const days = Array.from({ length: 14 }, (_, i) => today(new Date(Date.now() - (13 - i) * 864e5)));
  const visits = Object.fromEntries(db.prepare('SELECT day, sum(count) n FROM visits WHERE day >= ? GROUP BY day').all(days[0]).map((r) => [r.day, r.n]));
  const byStatus = Object.fromEntries(db.prepare('SELECT status, count(*) n FROM leads GROUP BY status').all().map((r) => [r.status, r.n]));
  res.json({
    visits: days.map((day) => ({ day, count: visits[day] || 0 })),
    leads: byStatus,
    recent: db.prepare('SELECT id, name, company, interest, status, created_at FROM leads ORDER BY id DESC LIMIT 5').all(),
    apps: db.prepare('SELECT * FROM apps ORDER BY sort, id').all().map(readApp),
    events: db.prepare('SELECT e.*, a.name app FROM events e LEFT JOIN apps a ON a.id = e.app_id ORDER BY e.id DESC LIMIT 12').all(),
  });
});

// ---------- apps
const appById = (id) => db.prepare('SELECT * FROM apps WHERE id = ?').get(id);
adminApi.param('app', (req, res, next, id) => {
  req.app_ = appById(id);
  return req.app_ ? next() : res.status(404).json({ error: 'That project no longer exists.' });
});
const appFields = (b) => {
  const slug = v.text(b.slug, 'Web address', 60, { required: true });
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new v.Invalid('Web address: use small letters, numbers and single dashes.');
  return {
    slug,
    name: v.text(b.name, 'Name', 80, { required: true }),
    category: v.text(b.category, 'Kind of project', 60),
    tagline: v.text(b.tagline, 'Headline', 120),
    summary: v.text(b.summary, 'Short description', 400),
    description: v.text(b.description, 'Full description', 4000),
    status: v.oneOf(b.status, 'Status', ['available', 'building', 'soon']),
    scene: v.oneOf(b.scene, '3D scene', ['construction', 'archery', 'blocks']),
    features: JSON.stringify(v.blocks(b.features ?? [], 'Features', 24)),
    images: JSON.stringify(v.images(b.images ?? [])),
    site_url: v.url(b.site_url, 'App link'),
    health_url: v.url(b.health_url, 'Health check link'),
    published: b.published ? 1 : 0,
    featured: b.featured ? 1 : 0,
  };
};
const saveApp = (sql, params) => {
  try { return db.prepare(sql).run(params); } catch (e) {
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE') throw new v.Invalid('Another project already uses that web address.');
    throw e;
  }
};
adminApi.get('/apps', (req, res) => res.json(db.prepare('SELECT * FROM apps ORDER BY sort, id').all().map(readApp)));
adminApi.get('/apps/:app', (req, res) => res.json(readApp(req.app_)));
adminApi.post('/apps', (req, res) => {
  const f = appFields(req.body), keys = Object.keys(f);
  const r = saveApp(`INSERT INTO apps (${keys}, sort) VALUES (${keys.map((k) => '@' + k)}, (SELECT coalesce(max(sort),0)+1 FROM apps))`, f);
  logEvent(req.user.name, 'app', `added ${f.name}`, r.lastInsertRowid);
  res.status(201).json(readApp(appById(r.lastInsertRowid)));
});
adminApi.put('/apps/:app', (req, res) => {
  const f = appFields(req.body);
  saveApp(`UPDATE apps SET ${Object.keys(f).map((k) => `${k}=@${k}`)}, updated_at=strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id=@id`, { ...f, id: req.app_.id });
  logEvent(req.user.name, 'app', `edited ${f.name}`, req.app_.id);
  res.json(readApp(appById(req.app_.id)));
});
adminApi.delete('/apps/:app', requireOwner, (req, res) => {
  db.prepare('DELETE FROM apps WHERE id = ?').run(req.app_.id);
  logEvent(req.user.name, 'app', `deleted ${req.app_.name}`);
  res.json({ ok: true });
});
adminApi.post('/apps-order', (req, res) => {
  if (!Array.isArray(req.body.ids)) throw new v.Invalid('Send the list of apps in order.');
  const set = db.prepare('UPDATE apps SET sort = ? WHERE id = ?');
  db.transaction(() => req.body.ids.forEach((id, i) => set.run(i, Number(id))))();
  res.json({ ok: true });
});
adminApi.post('/apps/:app/key', requireOwner, (req, res) => {
  const key = 'yeti_' + crypto.randomBytes(24).toString('base64url');
  db.prepare('UPDATE apps SET key_hash = ?, key_hint = ? WHERE id = ?').run(auth.sha256(key), key.slice(-4), req.app_.id);
  logEvent(req.user.name, 'key', 'made a new connection key', req.app_.id);
  res.json({ key }); // shown once; only its hash is kept
});
adminApi.delete('/apps/:app/key', requireOwner, (req, res) => {
  db.prepare('UPDATE apps SET key_hash = NULL, key_hint = NULL WHERE id = ?').run(req.app_.id);
  logEvent(req.user.name, 'key', 'removed the connection key', req.app_.id);
  res.json({ ok: true });
});
adminApi.post('/apps/:app/check', async (req, res) => {
  if (!req.app_.health_url) throw new v.Invalid('Add a health check link first, then save.');
  await checkHealth(req.app_);
  res.json(readApp(appById(req.app_.id)));
});

// ---------- images
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 6 * 1024 * 1024, files: 1 } });
const imageType = (b) =>
  b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png'
    : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg'
      : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;
adminApi.post('/images', upload.single('image'), async (req, res) => {
  const type = req.file && imageType(req.file.buffer);
  if (!type) throw new v.Invalid('Choose a PNG, JPG or WebP image.');
  const name = `${crypto.randomUUID()}.${type}`;
  await fs.writeFile(path.join(uploadsDir, name), req.file.buffer);
  res.status(201).json({ src: `/uploads/${name}` });
});

// ---------- enquiries
const leadList = 'SELECT l.*, a.name app FROM leads l LEFT JOIN apps a ON a.id = l.app_id';
adminApi.get('/leads', (req, res) => {
  const status = ['new', 'contacted', 'won', 'lost'].includes(req.query.status) ? req.query.status : null;
  const q = `%${String(req.query.q || '').slice(0, 100).replace(/[\\%_]/g, '\\$&')}%`;
  res.json(db.prepare(`${leadList} WHERE (@status IS NULL OR l.status = @status)
    AND (l.name || ' ' || l.company || ' ' || l.contact || ' ' || l.message) LIKE @q ESCAPE '\\' ORDER BY l.id DESC LIMIT 300`).all({ status, q }));
});
adminApi.get('/leads.csv', (req, res) => {
  const cols = ['created_at', 'name', 'company', 'contact', 'interest', 'app', 'source', 'status', 'message', 'notes'];
  // A leading = + - @ would run as a formula in Excel; phone numbers (+977...) are left alone.
  const cell = (s) => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s) && !/^\+[\d\s-]+$/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const rows = db.prepare(`${leadList} ORDER BY l.id DESC`).all();
  res.type('text/csv').attachment(`yetimakers-enquiries-${today()}.csv`)
    .send('\ufeff' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n'));
});
adminApi.patch('/leads/:id', (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'That enquiry no longer exists.' });
  const status = req.body.status === undefined ? lead.status : v.oneOf(req.body.status, 'Status', ['new', 'contacted', 'won', 'lost']);
  const notes = req.body.notes === undefined ? lead.notes : v.text(req.body.notes, 'Notes', 4000);
  db.prepare('UPDATE leads SET status = ?, notes = ? WHERE id = ?').run(status, notes, lead.id);
  if (status !== lead.status) logEvent(req.user.name, 'lead', `marked ${lead.name} as ${status}`, lead.app_id);
  res.json(db.prepare(`${leadList} WHERE l.id = ?`).get(lead.id));
});
adminApi.delete('/leads/:id', requireOwner, (req, res) => {
  db.prepare('DELETE FROM leads WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ---------- website text
adminApi.get('/settings', (req, res) => res.json(getSettings()));
adminApi.put('/settings', (req, res) => {
  const b = req.body;
  const s = {
    company: v.text(b.company, 'Company name', 60, { required: true }),
    heroTitle: v.text(b.heroTitle, 'Main headline', 90, { required: true }),
    heroIntro: v.text(b.heroIntro, 'Introduction', 400),
    metaDescription: v.text(b.metaDescription, 'Search description', 300),
    websitesTitle: v.text(b.websitesTitle, 'Websites headline', 90, { required: true }),
    websitesText: v.text(b.websitesText, 'Websites text', 400),
    email: b.email ? v.email(b.email) : '',
    phone: v.text(b.phone, 'Phone', 40),
    whatsapp: v.text(b.whatsapp, 'WhatsApp', 20).replace(/\D/g, ''),
    address: v.text(b.address, 'Address', 160),
    showSamples: !!b.showSamples,
    services: v.blocks(b.services, 'Services', 12),
    packages: v.blocks(b.packages, 'Packages', 6),
    steps: v.blocks(b.steps, 'Steps', 8),
    faqs: v.blocks(b.faqs, 'Questions'),
  };
  saveSettings(s);
  logEvent(req.user.name, 'website', 'edited the website text');
  res.json(s);
});

// ---------- team
adminApi.get('/users', requireOwner, (req, res) => res.json(db.prepare('SELECT id, email, name, role, created_at FROM users ORDER BY id').all()));
adminApi.post('/users', requireOwner, async (req, res) => {
  const u = { email: v.email(req.body.email), name: v.text(req.body.name, 'Name', 80, { required: true }), role: v.oneOf(req.body.role, 'Role', ['owner', 'editor']) };
  const hash = await auth.hashPassword(v.password(req.body.password));
  try { db.prepare('INSERT INTO users (email,name,role,password) VALUES (?,?,?,?)').run(u.email, u.name, u.role, hash); } catch (e) {
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE') throw new v.Invalid('Someone already uses that email.');
    throw e;
  }
  logEvent(req.user.name, 'team', `added ${u.name}`);
  res.status(201).json({ ok: true });
});
adminApi.delete('/users/:id', requireOwner, (req, res) => {
  if (Number(req.params.id) === req.user.id) throw new v.Invalid('You cannot remove your own account.');
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});
adminApi.use((req, res) => res.status(404).json({ error: 'Not found.' }));
