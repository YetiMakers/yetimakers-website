import { db, logEvent } from './db.js';

/** Opens the app's health link and records whether it answered. */
export async function checkHealth(app) {
  let health = 'ok', note = '';
  try {
    const r = await fetch(app.health_url, { signal: AbortSignal.timeout(8000), redirect: 'manual' });
    await r.body?.cancel();
    if (r.status >= 500) health = 'down'; else if (r.status >= 400) health = 'warn';
    note = `Answered with code ${r.status}`;
  } catch (e) {
    health = 'down';
    note = e.name === 'TimeoutError' ? 'No answer within 8 seconds' : 'Could not be reached';
  }
  setHealth(app, health, note);
}

export function setHealth(app, health, note) {
  db.prepare("UPDATE apps SET health = ?, health_note = ?, last_seen = CASE WHEN ? = 'down' THEN last_seen ELSE strftime('%Y-%m-%dT%H:%M:%SZ','now') END WHERE id = ?")
    .run(health, note, health, app.id);
  if (health !== app.health) logEvent(app.name, 'health', `is now ${{ ok: 'running', warn: 'reporting a problem', down: 'down' }[health]}`, app.id);
}

export function watchHealth(minutes = 5) {
  const all = () => Promise.allSettled(db.prepare("SELECT * FROM apps WHERE health_url <> ''").all().map(checkHealth));
  all();
  setInterval(all, minutes * 60e3).unref();
}
