export class Invalid extends Error {}

export const text = (v, label, max, { required = false } = {}) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new Invalid(`${label} is needed.`);
  if (s.length > max) throw new Invalid(`${label} is too long (${max} characters at most).`);
  return s;
};
export const oneOf = (v, label, options) => {
  if (!options.includes(v)) throw new Invalid(`${label} must be one of: ${options.join(', ')}.`);
  return v;
};
export const url = (v, label) => {
  const s = text(v, label, 500);
  if (!s) return '';
  let u;
  try { u = new URL(s); } catch { throw new Invalid(`${label} must be a full address starting with https://`); }
  if (!['https:', 'http:'].includes(u.protocol)) throw new Invalid(`${label} must start with https://`);
  return u.href;
};
export const email = (v) => {
  const s = text(v, 'Email', 200, { required: true });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new Invalid('That email address does not look right.');
  return s.toLowerCase();
};
export const password = (v) => {
  if (typeof v !== 'string' || v.length < 10) throw new Invalid('Use a password of at least 10 characters.');
  if (v.length > 200) throw new Invalid('That password is too long.');
  return v;
};
/** A list of { title, text } blocks. */
export const blocks = (v, label, max = 20) => {
  if (!Array.isArray(v)) throw new Invalid(`${label} must be a list.`);
  if (v.length > max) throw new Invalid(`${label}: ${max} at most.`);
  return v.map((b) => ({ title: text(b?.title, `${label} title`, 120, { required: true }), text: text(b?.text, `${label} text`, 600) }));
};
/** Images may only point at our own files. */
export const images = (v) => {
  if (!Array.isArray(v) || v.length > 12) throw new Invalid('Use 12 images at most.');
  return v.map((i) => {
    if (!/^\/(uploads|products)\/[\w-]+\.(png|jpg|webp)$/.test(i?.src || '')) throw new Invalid('Upload the image first.');
    return { src: i.src, alt: text(i.alt, 'Image description', 200) };
  });
};
