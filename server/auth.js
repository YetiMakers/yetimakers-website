import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { db } from './db.js';
import { config } from './config.js';

const scrypt = promisify(crypto.scrypt);
const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const SESSION_DAYS = 14;
const COOKIE = 'yeti_session';

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(password, salt, 32, COST)).toString('hex')}`;
}
export async function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(await scrypt(password, Buffer.from(salt, 'hex'), 32, COST), Buffer.from(hash, 'hex'));
}
// Compared against when the email is unknown, so both cases take the same time.
const decoy = await hashPassword(crypto.randomUUID());

export async function login(email, password) {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const ok = await checkPassword(password, user?.password ?? decoy);
  return ok && user ? user : null;
}

const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: config.production, path: '/' };

export function startSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const maxAge = SESSION_DAYS * 864e5;
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(sha256(token), userId, Date.now() + maxAge);
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge });
}

const readToken = (req) => /(?:^|;\s*)yeti_session=([\w-]+)/.exec(req.headers.cookie || '')?.[1];

export function endSession(req, res) {
  const token = readToken(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  res.clearCookie(COOKIE, cookieOptions);
}
export const currentUser = (req) => {
  const token = readToken(req);
  return token ? db.prepare(`SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha256(token), Date.now()) : undefined;
};

export function requireUser(req, res, next) {
  req.user = currentUser(req);
  if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
  next();
}
export const requireOwner = (req, res, next) =>
  req.user.role === 'owner' ? next() : res.status(403).json({ error: 'Only an owner can do this.' });

/** Simple in-memory limiter: `max` hits per `minutes` for each address. */
export function rateLimit(max, minutes, message) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.until < now) hits.delete(k); }, 60e3).unref();
  return (req, res, next) => {
    const now = Date.now();
    let h = hits.get(req.ip);
    if (!h || h.until < now) hits.set(req.ip, h = { n: 0, until: now + minutes * 60e3 });
    if (++h.n > max) return res.status(429).set('Retry-After', String(Math.ceil((h.until - now) / 1000))).json({ error: message });
    next();
  };
}
