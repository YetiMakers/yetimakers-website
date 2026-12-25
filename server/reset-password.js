// npm run reset-password -- you@example.com   (for when you are locked out)
import crypto from 'node:crypto';
import { db } from './db.js';
import { hashPassword } from './auth.js';

const user = db.prepare('SELECT * FROM users WHERE email = ?').get(process.argv[2] ?? '');
if (!user) { console.error('No account with that email. Usage: npm run reset-password -- you@example.com'); process.exit(1); }
const password = crypto.randomBytes(9).toString('base64url');
db.prepare('UPDATE users SET password = ? WHERE id = ?').run(await hashPassword(password), user.id);
db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
console.log(`New password for ${user.email}: ${password}\nSign in, then change it under Team.`);
