import path from 'node:path';
import compression from 'compression';
import express, { json } from 'express';
import multer from 'multer';
import { config, ROOT, uploadsDir, today } from './config.js';
import { db, getSettings, publishedApps, readApp, logEvent } from './db.js';
import { adminApi } from './admin-api.js';
import { appApi } from './app-api.js';
import { rateLimit } from './auth.js';
import { watchHealth } from './health.js';
import * as pages from './pages.js';
import * as v from './validate.js';

const dist = path.join(ROOT, 'dist');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);
app.use((req, res, next) => {
  const inline = req.path.startsWith('/demos/') ? " 'unsafe-inline'" : ''; // the sample sites are single files
  res.set({
    'Content-Security-Policy': `default-src 'self'; script-src 'self'${inline}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self' mailto:; frame-ancestors 'none'`,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    ...(config.production && { 'Strict-Transport-Security': 'max-age=31536000' }),
  });
  next();
});

app.use(compression());
app.use('/api/admin', adminApi);
app.use('/api/v1', appApi);

app.post('/api/contact', rateLimit(6, 60, 'You have sent several messages already. Please call or WhatsApp us instead.'), json({ limit: '20kb' }), (req, res) => {
  const b = req.body ?? {};
  if (b.website) return res.status(201).json({ ok: true }); // hidden field that only bots fill in
  const product = db.prepare('SELECT id, name FROM apps WHERE slug = ? AND published = 1').get(String(b.interest || ''));
  const lead = {
    name: v.text(b.name, 'Your name', 120, { required: true }),
    company: v.text(b.company, 'Company', 160),
    contact: v.text(b.contact, 'A phone number or email', 200, { required: true }),
    interest: product?.name ?? (v.text(b.interest, 'Interest', 80) || 'Not sure yet'),
    message: v.text(b.message, 'Message', 4000),
    app_id: product?.id ?? null,
  };
  db.prepare('INSERT INTO leads (name,company,contact,interest,message,app_id) VALUES (@name,@company,@contact,@interest,@message,@app_id)').run(lead);
  logEvent('Website', 'lead', `new enquiry from ${lead.name}`, lead.app_id);
  res.status(201).json({ ok: true });
});
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

app.use('/uploads', express.static(uploadsDir, { immutable: true, maxAge: '1y', index: false }));
app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', index: false }));
app.use(express.static(dist, { maxAge: '1h', dotfiles: 'ignore' }));

// The theme the visitor chose goes into the page, so the first paint is already right.
const themed = (req, body) => {
  const theme = /(?:^|; )theme=(light|dark)(?:;|$)/.exec(req.get('cookie') || '')?.[1];
  return theme ? body.replace('<html lang="en"', `<html lang="en" data-theme="${theme}"`) : body;
};

// Page views are counted per day and page. Nothing about the visitor is stored.
const countVisit = db.prepare('INSERT INTO visits VALUES (?,?,1) ON CONFLICT(day,path) DO UPDATE SET count = count + 1');
const send = (req, res, body) => {
  if (req.method === 'GET' && !/bot|crawl|spider|preview|monitor/i.test(req.get('user-agent') || 'bot')) countVisit.run(today(), req.path);
  res.set({ 'Cache-Control': 'private, no-cache', Vary: 'Cookie' }).send(themed(req, body));
};
app.get('/', (req, res) => send(req, res, pages.home(getSettings(), publishedApps())));
app.get('/products/:slug', (req, res, next) => {
  const row = db.prepare('SELECT * FROM apps WHERE slug = ? AND published = 1').get(req.params.slug);
  return row ? send(req, res, pages.product(getSettings(), readApp(row), publishedApps())) : next();
});
app.get('/privacy', (req, res) => send(req, res, pages.privacy(getSettings())));
app.get(['/admin', '/admin/*rest'], (req, res) => res.set('Cache-Control', 'no-store').set('X-Robots-Tag', 'noindex').send(themed(req, pages.admin())));
app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api\nSitemap: ${config.siteUrl}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => res.type('xml').send(pages.sitemap(publishedApps())));
app.get('/healthz', (req, res) => { db.prepare('SELECT 1').get(); res.json({ ok: true }); });
app.use((req, res) => res.status(404).send(pages.notFound(getSettings())));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof v.Invalid) return res.status(400).json({ error: err.message });
  if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'That image is over 6 MB.' : 'That upload did not work.' });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'That request could not be read.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

watchHealth();
const server = app.listen(config.port, config.host, () => console.log(`YetiMakers: http://localhost:${server.address().port}   Admin: http://localhost:${server.address().port}/admin`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => server.close(() => { db.close(); process.exit(0); }).closeAllConnections());
