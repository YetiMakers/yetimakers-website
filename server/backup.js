// npm run backup: copies the database and uploads to data/backups/<time>/ while the site keeps running.
import fs from 'node:fs';
import path from 'node:path';
import { config, uploadsDir } from './config.js';
import { db } from './db.js';

const dir = path.join(config.dataDir, 'backups', new Date().toISOString().slice(0, 19).replace(/:/g, '-'));
fs.mkdirSync(dir, { recursive: true });
await db.backup(path.join(dir, 'yetimakers.db'));
fs.cpSync(uploadsDir, path.join(dir, 'uploads'), { recursive: true });
db.close();
console.log('Saved to', dir);
