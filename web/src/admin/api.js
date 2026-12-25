export async function api(method, url, body) {
  const isFile = body instanceof FormData;
  let r;
  try {
    r = await fetch('/api/admin' + url, { method, headers: { 'X-Requested-With': 'yetimakers', ...(body && !isFile && { 'Content-Type': 'application/json' }) }, body: isFile ? body : body && JSON.stringify(body) });
  } catch { throw new Error('Could not reach the server. Check your connection.'); }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && !['/login', '/session'].includes(url)) dispatchEvent(new Event('signed-out'));
  if (!r.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}
export const when = (iso) => iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : 'never';
export const LEAD = { new: 'New', contacted: 'Contacted', won: 'Won', lost: 'Lost' };
export const STATUS = { available: 'Available now', building: 'In development', soon: 'Coming soon' };
export const HEALTH = { unknown: 'Not connected', ok: 'Running', warn: 'Has a problem', down: 'Down' };
