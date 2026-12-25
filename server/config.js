import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (fs.existsSync(path.join(ROOT, '.env'))) process.loadEnvFile(path.join(ROOT, '.env'));

const env = process.env;
export const config = {
  port: Number(env.PORT || 4000),
  host: env.HOST || '127.0.0.1',
  production: env.NODE_ENV === 'production',
  // Public address, for links in the sitemap and social previews.
  siteUrl: (env.SITE_URL || `http://localhost:${env.PORT || 4000}`).replace(/\/$/, ''),
  // Needed to create the first admin account in production.
  setupToken: env.SETUP_TOKEN || '',
  // Number of reverse proxies in front of the app (nginx, Cloudflare...). 0 = none.
  trustProxy: Number(env.TRUST_PROXY || 0),
  dataDir: path.resolve(ROOT, env.DATA_DIR || 'data'),
  timeZone: env.TIME_ZONE || 'Asia/Kathmandu',
};
export const uploadsDir = path.join(config.dataDir, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

/** Today's date (YYYY-MM-DD) in the company's time zone. */
export const today = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: config.timeZone }).format(d);
