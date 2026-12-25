import path from 'node:path';
import Database from 'better-sqlite3';
import { config } from './config.js';
import { apps, settings } from './seed.js';

export const db = new Database(path.join(config.dataDir, 'yetimakers.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Add new migrations at the end; never edit one that has shipped.
const migrations = [
  `CREATE TABLE users (
     id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
     role TEXT NOT NULL CHECK (role IN ('owner','editor')), password TEXT NOT NULL,
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')));
   CREATE TABLE sessions (
     token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at INTEGER NOT NULL);
   CREATE TABLE apps (
     id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
     category TEXT NOT NULL DEFAULT '', tagline TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL DEFAULT '',
     description TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'building' CHECK (status IN ('available','building','soon')),
     scene TEXT NOT NULL DEFAULT 'blocks' CHECK (scene IN ('construction','archery','blocks')),
     features TEXT NOT NULL DEFAULT '[]', images TEXT NOT NULL DEFAULT '[]',
     site_url TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0,
     health_url TEXT NOT NULL DEFAULT '', key_hash TEXT UNIQUE, key_hint TEXT,
     health TEXT NOT NULL DEFAULT 'unknown' CHECK (health IN ('unknown','ok','warn','down')),
     health_note TEXT NOT NULL DEFAULT '', version TEXT NOT NULL DEFAULT '', metrics TEXT NOT NULL DEFAULT '{}',
     last_seen TEXT, updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')));
   CREATE TABLE leads (
     id INTEGER PRIMARY KEY, name TEXT NOT NULL, company TEXT NOT NULL DEFAULT '', contact TEXT NOT NULL,
     interest TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '',
     app_id INTEGER REFERENCES apps(id) ON DELETE SET NULL, source TEXT NOT NULL DEFAULT 'website',
     status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','won','lost')),
     notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')));
   CREATE INDEX leads_created ON leads(created_at);
   CREATE TABLE events (
     id INTEGER PRIMARY KEY, app_id INTEGER REFERENCES apps(id) ON DELETE CASCADE, actor TEXT NOT NULL,
     type TEXT NOT NULL, message TEXT NOT NULL,
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')));
   CREATE INDEX events_created ON events(created_at);
   CREATE TABLE visits (day TEXT NOT NULL, path TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, path));
   CREATE TABLE settings (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL);`,
  // featured projects get their own stop in the 3D scene; every published project is in the work section
  `ALTER TABLE apps ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
   UPDATE apps SET featured = published;`,
];

const version = db.pragma('user_version', { simple: true });
db.transaction(() => {
  for (let i = version; i < migrations.length; i++) db.exec(migrations[i]);
  db.pragma(`user_version = ${migrations.length}`);
  if (version === 0) {
    db.prepare('INSERT INTO settings (id, json) VALUES (1, ?)').run(JSON.stringify(settings));
    const add = db.prepare(`INSERT INTO apps (slug,name,category,tagline,summary,description,status,scene,features,images,published,featured,sort,version)
      VALUES (@slug,@name,@category,@tagline,@summary,@description,@status,@scene,@features,@images,@published,@featured,@sort,@version)`);
    apps.forEach((a, sort) => add.run({ ...a, features: JSON.stringify(a.features), images: JSON.stringify(a.images), sort }));
  }
})();

// Fields added in later versions start with the text from seed.js.
export const getSettings = () => ({ ...settings, ...JSON.parse(db.prepare('SELECT json FROM settings WHERE id = 1').get().json) });
export const saveSettings = (s) => db.prepare('UPDATE settings SET json = ? WHERE id = 1').run(JSON.stringify(s));

export const readApp = (row) => {
  if (!row) return null;
  const { key_hash, ...rest } = row;
  return { ...rest, has_key: !!key_hash, published: !!row.published, featured: !!row.featured, features: JSON.parse(row.features), images: JSON.parse(row.images), metrics: JSON.parse(row.metrics) };
};
export const publishedApps = () => db.prepare('SELECT * FROM apps WHERE published = 1 ORDER BY sort, id').all().map(readApp);

const insertEvent = db.prepare('INSERT INTO events (app_id, actor, type, message) VALUES (?,?,?,?)');
export const logEvent = (actor, type, message, appId = null) => insertEvent.run(appId, actor, type, message);
