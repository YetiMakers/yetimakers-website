import fs from 'node:fs';
import path from 'node:path';
import { ROOT, config } from './config.js';

for (const f of ['dist/.vite/manifest.json', 'dist-server/entry-server.js']) if (!fs.existsSync(path.join(ROOT, f))) {
  console.error('The website has not been built yet. Run: npm run build');
  process.exit(1);
}
const { render } = await import('../dist-server/entry-server.js'); // the React pages in web/src/site

// ---------- small HTML helpers: everything put into html`` is escaped unless it is already html``
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const put = (x) => x instanceof Safe ? x.s : Array.isArray(x) ? x.map(put).join('') : x === false || x == null ? '' : escape(x);
const html = (parts, ...values) => new Safe(parts.reduce((out, p, i) => out + put(values[i - 1]) + p));
const jsonScript = (type, o, id) => new Safe(`<script type="${type}"${id ? ` id="${id}"` : ''}>${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`);

let manifest;
const asset = (entry) => {
  if (!manifest || !config.production) manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/.vite/manifest.json')));
  const m = manifest[entry], shared = (m.imports || []).flatMap((k) => manifest[k].css || []);
  const font = Object.values(manifest).find((x) => /geist-latin-wght-normal/.test(x.file))?.file;
  return new Safe([...(font ? [`<link rel="preload" as="font" type="font/woff2" href="/${font}" crossorigin>`] : []), ...[...shared, ...(m.css || [])].map((c) => `<link rel="stylesheet" href="/${c}">`)].join('') + `<script type="module" src="/${m.file}"></script>`);
};

const layout = ({ title, description, url = '/', className, ld, body, data }) => '<!doctype html>' + html`<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${config.siteUrl}${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
<meta property="og:url" content="${config.siteUrl}${url}"><meta property="og:image" content="${config.siteUrl}/og.jpg"><meta property="og:site_name" content="${data.s.company}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A yeti hammering a snowy mountain ridge at night">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${config.siteUrl}/og.jpg">
<meta name="theme-color" content="#08161d"><meta name="color-scheme" content="light dark"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
${ld && jsonScript('application/ld+json', ld)}${asset('src/site/main.jsx')}
</head>
<body class="${className}">
<div id="root">${body}</div>
${jsonScript('application/json', data, 'data')}
</body></html>`;

const hasPage = (a) => a.features.length > 0 || !!a.description;

// The browser gets this data too, to take over the page, so only public fields go in.
const pick = (o, keys) => Object.fromEntries(keys.split(' ').map((k) => [k, o[k]]));
const publicApp = (a) => ({ ...pick(a, 'slug name category status scene tagline summary description features images site_url featured'), hasPage: hasPage(a) });
const publicSettings = (s) => pick(s, 'company heroTitle heroIntro websitesTitle websitesText email phone whatsapp address showSamples services packages steps faqs');

const page = (s, props, head) => {
  const data = { s: publicSettings(s), year: new Date().getFullYear(), ...props };
  return layout({ ...head, className: props.page === 'home' ? 'home' : 'inner', body: new Safe(render(data)), data });
};

export const home = (s, apps) => page(s, { page: 'home', apps: apps.map(publicApp) }, {
  title: `${s.company}: ${s.heroTitle.replace(/\.$/, '')}`, description: s.metaDescription,
  ld: { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ProfessionalService', '@id': `${config.siteUrl}/#company`, name: s.company, url: config.siteUrl, description: s.metaDescription, logo: `${config.siteUrl}/favicon.svg`, image: `${config.siteUrl}/og.jpg`, email: s.email || undefined, telephone: s.phone || undefined, address: s.address || undefined, makesOffer: s.services.map((x) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: x.title, description: x.text } })) },
    { '@type': 'WebSite', name: s.company, url: config.siteUrl, publisher: { '@id': `${config.siteUrl}/#company` } },
    ...(s.faqs.length ? [{ '@type': 'FAQPage', mainEntity: s.faqs.map((x) => ({ '@type': 'Question', name: x.title, acceptedAnswer: { '@type': 'Answer', text: x.text } })) }] : []),
  ] },
});
export const product = (s, a, apps) => page(s, { page: 'product', app: publicApp(a), apps: apps.map(publicApp) }, { title: `${a.name} by ${s.company}`, description: a.summary || a.tagline, url: `/products/${a.slug}`,
  ld: { '@context': 'https://schema.org', '@graph': [
    { '@type': 'SoftwareApplication', name: a.name, description: a.summary || a.tagline, applicationCategory: a.category || undefined, url: `${config.siteUrl}/products/${a.slug}`, publisher: { '@type': 'Organization', name: s.company, url: config.siteUrl } },
    { '@type': 'BreadcrumbList', itemListElement: [[s.company, '/'], [a.name, `/products/${a.slug}`]].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: config.siteUrl + u })) },
  ] } });
export const privacy = (s) => page(s, { page: 'privacy' }, { title: `Privacy at ${s.company}`, description: `What ${s.company} keeps when you use this website.`, url: '/privacy' });
export const notFound = (s) => page(s, { page: 'missing' }, { title: `Page not found | ${s.company}`, description: '' });

export const admin = () => '<!doctype html>' + html`<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>YetiMakers admin</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">${asset('src/admin/main.jsx')}</head><body><div id="root"></div></body></html>`;

export const sitemap = (apps) => '<?xml version="1.0" encoding="UTF-8"?>' + html`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...apps.filter((a) => hasPage(a)).map((a) => `/products/${a.slug}`), '/privacy'].map((u) => html`<url><loc>${config.siteUrl}${u}</loc></url>`)}</urlset>`;
