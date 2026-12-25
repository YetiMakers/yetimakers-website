// The API our own applications use to report to the YetiMakers admin. See docs/connect-an-app.md.
import { Router, json } from 'express';
import { db, logEvent } from './db.js';
import { sha256, rateLimit } from './auth.js';
import { setHealth } from './health.js';
import * as v from './validate.js';

export const appApi = Router();
appApi.use(rateLimit(300, 5, 'Too many requests.'), json({ limit: '50kb' }));
appApi.use((req, res, next) => {
  const key = /^Bearer (\S+)$/.exec(req.get('authorization') || '')?.[1];
  req.app_ = key && db.prepare('SELECT * FROM apps WHERE key_hash = ?').get(sha256(key));
  return req.app_ ? next() : res.status(401).json({ error: 'Missing or wrong connection key.' });
});

appApi.post('/leads', (req, res) => {
  const b = req.body ?? {};
  const contact = [b.contact, b.phone, b.email].filter((x) => typeof x === 'string' && x.trim()).join(', ');
  const r = db.prepare("INSERT INTO leads (name,company,contact,interest,message,app_id,source) VALUES (?,?,?,?,?,?,'app')").run(
    v.text(b.name, 'name', 120, { required: true }), v.text(b.company, 'company', 160),
    v.text(contact, 'contact, phone or email', 300, { required: true }), req.app_.name, v.text(b.message, 'message', 4000), req.app_.id);
  logEvent(req.app_.name, 'lead', `sent a new enquiry from ${b.name.trim()}`, req.app_.id);
  res.status(201).json({ id: r.lastInsertRowid });
});
appApi.post('/events', (req, res) => {
  logEvent(req.app_.name, 'app', v.text(req.body?.message, 'message', 300, { required: true }), req.app_.id);
  res.status(201).json({ ok: true });
});
appApi.post('/status', (req, res) => {
  const b = req.body ?? {};
  const health = v.oneOf(b.status, 'status', ['ok', 'warn', 'down']);
  const metrics = Object.entries(b.metrics && typeof b.metrics === 'object' ? b.metrics : {}).slice(0, 8)
    .filter(([, n]) => ['number', 'string'].includes(typeof n)).map(([k, n]) => [k.slice(0, 40), typeof n === 'string' ? n.slice(0, 40) : n]);
  setHealth(req.app_, health, v.text(b.note, 'note', 200));
  db.prepare('UPDATE apps SET version = CASE WHEN @version = \'\' THEN version ELSE @version END, metrics = @metrics WHERE id = @id')
    .run({ version: v.text(b.version, 'version', 40), metrics: JSON.stringify(Object.fromEntries(metrics)), id: req.app_.id });
  res.json({ ok: true });
});
appApi.use((req, res) => res.status(404).json({ error: 'Not found.' }));
