import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, Reorder, motion, useDragControls } from 'motion/react';
import { api, when, LEAD, STATUS, HEALTH } from './api.js';
import { Blocks, Check, Count, Field, Icon, Loading, SaveBar, SPRING, Segments, Sure, useAction, useDirty, useLoad } from './ui.jsx';

const Health = ({ app }) => <span className={'tag ' + app.health}>{HEALTH[app.health]}</span>;

const Face = ({ name }) => <span className="face" aria-hidden="true">{name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase()}</span>;

function Visits({ data }) {
  const [on, setOn] = useState(null), max = Math.max(4, ...data.map((d) => d.count)), total = data.reduce((s, d) => s + d.count, 0);
  const name = (d) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  return <section className="card visits"><div className="head"><h2>Page views</h2><span className="muted">Last 14 days</span></div>
    <p className="total"><Count value={total} /></p>
    <div className="bars" onMouseLeave={() => setOn(null)}>
      {data.map((d, i) => <button key={d.day} type="button" aria-label={`${name(d.day)}: ${d.count} page views`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}><motion.i initial={{ height: 0 }} animate={{ height: `${d.count / max * 100}%` }} transition={{ ...SPRING, delay: i * 0.025 }} /></button>)}
      <AnimatePresence>{on !== null && <motion.span className="tip" aria-hidden="true" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0, left: `${Math.min(88, Math.max(12, (on + 0.5) / data.length * 100))}%` }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}><b>{data[on].count}</b> {name(data[on].day)}</motion.span>}</AnimatePresence>
    </div>
    <p className="axis"><span>{name(data[0].day)}</span><span>Today</span></p></section>;
}

export function Overview({ go }) {
  const { data, error } = useLoad('/dashboard');
  if (!data) return <Loading error={error} shape="overview" />;
  const total = Object.values(data.leads).reduce((a, b) => a + b, 0), fresh = data.leads.new || 0;
  return <><header><h1>{fresh ? `${fresh} ${fresh === 1 ? 'enquiry needs' : 'enquiries need'} an answer` : 'No enquiries waiting'}</h1><button className="main" onClick={() => go('/admin/enquiries')}>Open enquiries</button></header>
    <dl className="figures">{Object.entries(LEAD).map(([k, label]) => <div key={k}><dt><i className={'dot ' + k} />{label}</dt><dd><Count value={data.leads[k] || 0} /></dd></div>)}<div><dt>All enquiries</dt><dd><Count value={total} /></dd></div></dl>
    <div className="cols"><Visits data={data.visits} />
      <section className="card"><h2>Latest enquiries</h2>{data.recent.length ? <ul className="list">{data.recent.map((l) => <li key={l.id}><Face name={l.name} /><div><b>{l.name}</b>{l.company && `, ${l.company}`}<span>{l.interest || 'Not sure yet'}, {when(l.created_at)}</span></div><span className={'tag ' + l.status}>{LEAD[l.status]}</span></li>)}</ul> : <p>Messages from the website form and your connected apps will show here.</p>}</section>
      <section className="card"><h2>Projects</h2><ul className="list">{data.apps.map((a) => <li key={a.id}><div><button className="link" onClick={() => go(`/admin/apps/${a.id}`)}>{a.name}</button><span>{a.health_note || (a.has_key || a.health_url ? 'Waiting for the first report' : 'Open it to connect')}{a.version && `, version ${a.version}`}</span>
        {Object.keys(a.metrics).length > 0 && <span>{Object.entries(a.metrics).map(([k, x]) => `${k}: ${x}`).join(', ')}</span>}</div><Health app={a} /></li>)}</ul></section>
      <section className="card"><h2>Activity</h2>{data.events.length ? <ul className="list log">{data.events.map((e) => <li key={e.id}><div><b>{e.actor}</b> {e.message}{e.app && e.app !== e.actor && !e.message.includes(e.app) && ` (${e.app})`}<span>{when(e.created_at)}</span></div></li>)}</ul> : <p>Nothing has happened yet.</p>}</section></div></>;
}

export function Leads({ owner, first }) {
  const [status, setStatus] = useState(''), [q, setQ] = useState(''), [search, setSearch] = useState(''), [open, setOpen] = useState(first);
  useEffect(() => { const t = setTimeout(() => setSearch(q), 250); return () => clearTimeout(t); }, [q]);
  const { data, error, reload } = useLoad(`/leads?status=${status}&q=${encodeURIComponent(search)}`);
  return <><header><h1>Enquiries</h1><a className="btn" href="/api/admin/leads.csv" download>Download as CSV</a></header>
    <div className="row filters"><div className="search"><Icon name="search" /><input type="search" aria-label="Search enquiries" placeholder="Search name, company, message" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Segments id="filter" label="Status" options={[['', 'All'], ...Object.entries(LEAD)]} value={status} onChange={setStatus} /></div>
    {!data ? <Loading error={error} /> : data.length === 0 ? <p className="empty">{status || search ? 'No enquiries match.' : 'No enquiries yet. Messages from the website form and your connected apps will show here.'}</p> :
      <ul className="leads"><AnimatePresence initial={false} mode="popLayout">{data.map((l) => <Lead key={l.id} l={l} open={open === l.id} toggle={() => setOpen(open === l.id ? null : l.id)} reload={reload} owner={owner} />)}</AnimatePresence></ul>}</>;
}
/** Buttons that answer the person straight away, from what they typed as phone or email. */
function Reach({ to }) {
  const mail = /[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/.exec(to)?.[0], phone = /\+?\d[\d\s()-]{6,}\d/.exec(to)?.[0].replace(/[^\d+]/g, '');
  const whatsapp = phone && (phone[0] === '+' ? phone.slice(1) : /^9\d{9}$/.test(phone) ? '977' + phone : ''); // ten digits starting with 9 is a Nepali mobile
  return <div className="row reach">{phone && <a className="btn" href={'tel:' + phone}><Icon name="phone" />Call</a>}{whatsapp && <a className="btn" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"><Icon name="chat" />WhatsApp</a>}{mail && <a className="btn" href={'mailto:' + mail}><Icon name="mail" />Email</a>}</div>;
}
const Lead = ({ ref, l, open, toggle, reload, owner }) => {
  const [notes, setNotes] = useState(l.notes), act = useAction();
  return <motion.li ref={ref} layout="position" className={'card' + (open ? ' open' : '')} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={SPRING}>
    <button className="lead" aria-expanded={open} onClick={toggle}><Face name={l.name} /><span className="who"><b>{l.name}</b>{l.company && <small>{l.company}</small>}</span><span className="about">{l.interest || 'Not sure yet'}</span><span className="muted date">{when(l.created_at)}</span><span className={'tag ' + l.status}>{LEAD[l.status]}</span><Icon name="down" /></button>
    <AnimatePresence initial={false}>{open && <motion.div className="fold" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 36 }}><div className="lead-body">
      <div className="said"><p className="msg">{l.message || 'No message.'}</p><p className="muted">Came from {l.source === 'app' ? `${l.app ?? 'an app'} (connected app)` : 'the website form'}.</p><p><b>{l.contact}</b></p><Reach to={l.contact} /></div>
      <div><p className="label">Where it stands</p><Segments id={'lead' + l.id} label="Change status" options={Object.entries(LEAD)} value={l.status} onChange={(k) => act.run(() => api('PATCH', `/leads/${l.id}`, { status: k }).then(reload), '')} />
        <Field label="Private notes" as="textarea" rows="4" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="row"><button className="main" disabled={act.busy || notes === l.notes} onClick={() => act.run(() => api('PATCH', `/leads/${l.id}`, { notes }).then(reload))}>Save notes</button>{owner && <Sure label="Delete" onYes={() => act.run(() => api('DELETE', `/leads/${l.id}`).then(reload), '')} />}{act.note}</div></div>
    </div></motion.div>}</AnimatePresence></motion.li>;
};

export function Apps({ go }) {
  const { data, error, reload, set } = useLoad('/apps'), act = useAction(), saved = useRef('');
  const ids = (list) => list.map((a) => a.id);
  useEffect(() => { if (data && !saved.current) saved.current = ids(data).join(); }, [data]);
  const save = (list) => { if (ids(list).join() === saved.current) return; saved.current = ids(list).join(); act.run(() => api('POST', '/apps-order', { ids: ids(list) }), 'The new order is on the website.').then((ok) => { if (!ok) { saved.current = ''; reload(); } }); };
  const move = (i, d) => { const list = [...data]; [list[i], list[i + d]] = [list[i + d], list[i]]; set(list); save(list); };
  return <><header><div><h1>Projects</h1><p className="muted">Drag them into the order you want on the website. Featured ones also get their own 3D stop.</p></div><button className="main" onClick={() => go('/admin/apps/new')}><Icon name="plus" />Add a project</button></header>
    <div className="said-so">{act.note}</div>
    {!data ? <Loading error={error} /> : <Reorder.Group as="ul" axis="y" className="apps" values={data} onReorder={set}>{data.map((a, i) => <Project key={a.id} a={a} go={go} first={i === 0} last={i === data.length - 1} move={(d) => move(i, d)} drop={() => save(data)} />)}</Reorder.Group>}</>;
}
function Project({ a, go, first, last, move, drop }) {
  const drag = useDragControls();
  return <Reorder.Item as="li" value={a} className="card" dragListener={false} dragControls={drag} onDragEnd={drop} whileDrag={{ scale: 1.015, zIndex: 2, boxShadow: '0 24px 60px #08161d40' }} transition={SPRING}>
    <span className="grip" aria-hidden="true" onPointerDown={(e) => drag.start(e)}><Icon name="grip" /></span>
    {a.images[0] ? <img src={a.images[0].src} alt="" draggable="false" /> : <div className={'noimg ' + a.scene} aria-hidden="true">{a.name[0]}</div>}
    <div className="what"><h2>{a.name}</h2><p className="muted">{a.tagline}</p><p className="row"><span className={'tag ' + (a.published ? 'ok' : '')}>{a.published ? (a.featured ? 'On the website, featured' : 'On the website') : 'Hidden'}</span><span className="tag">{STATUS[a.status]}</span><Health app={a} /></p></div>
    <div className="row acts"><button className="icon" disabled={first} aria-label={`Move ${a.name} up`} onClick={() => move(-1)}><Icon name="up" /></button><button className="icon" disabled={last} aria-label={`Move ${a.name} down`} onClick={() => move(1)}><Icon name="down" /></button><button onClick={() => go(`/admin/apps/${a.id}`)}>Edit</button></div></Reorder.Item>;
}

const EMPTY = { slug: '', name: '', category: '', tagline: '', summary: '', description: '', status: 'building', scene: 'blocks', features: [], images: [], site_url: '', health_url: '', published: false, featured: false };
export function AppEditor({ id, go, owner }) {
  const isNew = id === 'new', [a, set] = useState(isNew ? EMPTY : null), [error, setError] = useState(''), act = useAction(), file = useRef(), [over, setOver] = useState(false), dirty = useDirty(a, isNew);
  useEffect(() => { if (!isNew) api('GET', `/apps/${id}`).then((x) => { set(x); dirty.saved(x); }, (e) => setError(e.message)); }, [id]);
  if (!a) return <Loading error={error} />;
  const edit = (patch) => { act.clear(); set((x) => ({ ...x, ...patch })); };
  const on = (k) => ({ value: a[k], onChange: (e) => edit({ [k]: e.target.value }) });
  const slugOf = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const save = async (e) => { e.preventDefault(); const r = await act.run(() => api(isNew ? 'POST' : 'PUT', isNew ? '/apps' : `/apps/${id}`, a), a.published ? 'Saved. The website is updated.' : 'Saved. It is hidden from the website.'); if (!r) return; dirty.saved(r); if (isNew) go(`/admin/apps/${r.id}`); else set(r); };
  const upload = (f) => { if (!f) return; const d = new FormData(); d.append('image', f); act.run(async () => { const r = await api('POST', '/images', d); set((x) => ({ ...x, images: [...x.images, { src: r.src, alt: '' }] })); }, 'Picture added. Save to publish it.'); };
  return <><header><h1>{isNew ? 'New project' : a.name}</h1><div className="row">{!isNew && a.published && <a className="btn" href={a.features.length || a.description ? `/products/${a.slug}` : '/#work'} target="_blank" rel="noreferrer">See it live<Icon name="out" /></a>}<button onClick={() => go('/admin/apps')}>Back to projects</button></div></header>
    <form className="edit" onSubmit={save}>
      <section className="card"><h2>What visitors see</h2>
        <div className="pair"><Field label="Name" required value={a.name} onChange={(e) => edit({ name: e.target.value, ...(isNew && a.slug === slugOf(a.name) && { slug: slugOf(e.target.value) }) })} /><Field label="Web address" required hint={`/products/${a.slug || 'your-project'}`} {...on('slug')} /></div>
        <Field label="Headline" maxLength="120" {...on('tagline')} />
        <Field label="Short description" as="textarea" rows="3" maxLength="400" hint="Shown on the home page." {...on('summary')} />
        <Field label="Full description" as="textarea" rows="6" hint="Shown on the project's own page. Leave an empty line between paragraphs." {...on('description')} />
        <div className="pair"><Field label="Status" as="select" {...on('status')}>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Field>
          <Field label="3D scene" as="select" {...on('scene')}><option value="construction">Tower and crane</option><option value="archery">Archery target</option><option value="blocks">Building blocks (any project)</option></Field></div>
        <div className="pair"><div><Field label="Kind of project" list="kinds" hint="Such as Website, App or Business system." {...on('category')} /><datalist id="kinds"><option value="Website" /><option value="Online shop" /><option value="App" /><option value="Business system" /></datalist></div><Field label="Link to open it" type="url" placeholder="https://" hint="Adds an open button to its page." {...on('site_url')} /></div>
        <Check label="Show this project on the website" checked={a.published} onChange={(e) => edit({ published: e.target.checked })} />
        <Check label="Feature it with its own 3D stop" checked={a.featured} onChange={(e) => edit({ featured: e.target.checked })} /></section>
      <section className="card"><h2>Pictures</h2><p>The first picture appears on the phone in the 3D scene. Tall phone screenshots work best.</p>
        <div className="pics"><AnimatePresence mode="popLayout" initial={false}>{a.images.map((im, i) => <motion.figure layout key={im.src} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={SPRING}><img src={im.src} alt="" /><input aria-label={`Describe picture ${i + 1}`} placeholder="Describe the picture" value={im.alt} onChange={(e) => edit({ images: a.images.map((x, j) => j === i ? { ...x, alt: e.target.value } : x) })} />
          <div className="row">{i > 0 && <button type="button" onClick={() => edit({ images: [im, ...a.images.filter((_, j) => j !== i)] })}>Make first</button>}<button type="button" onClick={() => edit({ images: a.images.filter((_, j) => j !== i) })}>Remove</button></div></motion.figure>)}</AnimatePresence>
          <button type="button" className={'drop' + (over ? ' over' : '')} onClick={() => file.current.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files[0]); }}><Icon name="plus" /><b>Add a picture</b><span>or drop it here</span></button></div>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = ''; }} /></section>
      <section className="card"><Blocks label="Features" one="Feature" value={a.features} onChange={(features) => edit({ features })} /></section>
      <section className="card"><h2>Connection</h2>{isNew ? <p>Save the project first, then connect it here.</p> : <Connection a={a} set={set} on={on} owner={owner} />}</section>
      {!isNew && owner && <section className="card danger-zone"><div><h2>Delete this project</h2><p className="muted">It disappears from the website and the admin. This cannot be undone.</p></div><Sure label="Delete project" onYes={async () => { if (await act.run(() => api('DELETE', `/apps/${id}`))) { dirty.saved(a); go('/admin/apps'); } }} /></section>}
      <SaveBar show={isNew || dirty.now} act={act} label={isNew ? 'Create project' : 'Save changes'} undo={!isNew && (() => { act.clear(); set(dirty.back()); })} />
    </form></>;
}
function Connection({ a, set, on, owner }) {
  const [key, setKey] = useState(''), act = useAction();
  const refresh = (r) => set((x) => ({ ...x, health: r.health, health_note: r.health_note, last_seen: r.last_seen }));
  return <>
    <p className="row"><Health app={a} /><span>{a.health_note}{a.last_seen && ` Last heard from ${when(a.last_seen)}.`}</span></p>
    <Field label="Health check link" type="url" placeholder="https://your-app.com/health" hint="We open this link every 5 minutes to see that the app is up." {...on('health_url')} />
    {a.health_url && <button type="button" disabled={act.busy} onClick={() => act.run(() => api('POST', `/apps/${a.id}/check`).then(refresh), 'Checked.')}>Check now</button>}
    <h3>Connection key</h3><p>With a key, the app can send its enquiries, news and status here. The steps are in docs/connect-an-app.md.</p>
    {key ? <div className="key"><code>{key}</code><p>Copy it now. For safety it is not shown again.</p></div> : <p>{a.has_key ? `A key ending in ${a.key_hint} is in use.` : 'No key yet.'}</p>}
    {owner && <div className="row"><button type="button" onClick={() => act.run(async () => { const r = await api('POST', `/apps/${a.id}/key`); setKey(r.key); set((x) => ({ ...x, has_key: true, key_hint: r.key.slice(-4) })); }, '')}>{a.has_key ? 'Replace the key' : 'Make a key'}</button>
      {a.has_key && <Sure label="Remove the key" ask="Yes, disconnect" onYes={() => act.run(async () => { await api('DELETE', `/apps/${a.id}/key`); setKey(''); set((x) => ({ ...x, has_key: false, key_hint: null })); }, 'Key removed.')} />}</div>}{act.note}</>;
}

const PARTS = ['First screen', 'Websites stop', 'Company and contact', 'Services', 'Packages', 'How we work', 'Questions'];
const partId = (name) => 'part-' + name.toLowerCase().replace(/ /g, '-');
export function Website() {
  const { data: s, error, set } = useLoad('/settings'), act = useAction(), dirty = useDirty(s), [part, setPart] = useState(PARTS[0]), ready = !!s;
  useEffect(() => { if (s && !dirty.back()) dirty.saved(s); }, [s]);
  useEffect(() => {
    if (!ready) return;
    const watch = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setPart(e.target.dataset.part)), { rootMargin: '-15% 0px -75% 0px' });
    document.querySelectorAll('[data-part]').forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [ready]);
  if (!s) return <Loading error={error} />;
  const edit = (p) => { act.clear(); set({ ...s, ...p }); }, on = (k) => ({ value: s[k], onChange: (e) => edit({ [k]: e.target.value }) });
  const at = (name) => ({ className: 'card', id: partId(name), 'data-part': name });
  const list = (name, one, key, hint) => <section {...at(name)}><Blocks label={name} one={one} hint={hint} value={s[key]} onChange={(x) => edit({ [key]: x })} /></section>;
  return <><header><h1>Website</h1><a className="btn" href="/" target="_blank" rel="noreferrer">Open the website<Icon name="out" /></a></header>
    <div className="parted"><nav className="parts" aria-label="Parts of the website">{PARTS.map((name) => <a key={name} href={'#' + partId(name)} aria-current={part === name ? 'true' : undefined} onClick={(e) => { e.preventDefault(); document.getElementById(partId(name)).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }}>{part === name && <motion.i layoutId="part" transition={SPRING} />}{name}</a>)}</nav>
      <form className="edit" onSubmit={async (e) => { e.preventDefault(); const r = await act.run(() => api('PUT', '/settings', s), 'Saved. The website is updated.'); if (r) { dirty.saved(r); set(r); } }}>
        <section {...at('First screen')}><h2>First screen</h2><Field label="Main headline" required maxLength="90" {...on('heroTitle')} /><Field label="Introduction" as="textarea" rows="3" maxLength="400" {...on('heroIntro')} /><Field label="Search description" as="textarea" rows="2" maxLength="300" hint="The text Google shows under your link." {...on('metaDescription')} /></section>
        <section {...at('Websites stop')}><h2>Websites stop</h2><p className="muted">The first 3D stop, with the browser window.</p><Field label="Headline" required maxLength="90" {...on('websitesTitle')} /><Field label="Text" as="textarea" rows="3" maxLength="400" {...on('websitesText')} /></section>
        <section {...at('Company and contact')}><h2>Company and contact</h2><p className="muted">Anything left empty is hidden on the website.</p>
          <div className="pair"><Field label="Company name" required {...on('company')} /><Field label="Address" {...on('address')} /></div><div className="pair"><Field label="Phone" {...on('phone')} /><Field label="WhatsApp" hint="Numbers only, with country code." {...on('whatsapp')} /></div><Field label="Email" type="email" {...on('email')} />
          <Check label="Show the three sample websites" checked={s.showSamples} onChange={(e) => edit({ showSamples: e.target.checked })} /></section>
        {list('Services', 'Service', 'services')}{list('Packages', 'Package', 'packages', 'First line: who it is for. Each line after that is one thing included.')}{list('How we work', 'Step', 'steps')}{list('Questions', 'Question', 'faqs')}
        <SaveBar show={dirty.now} act={act} label="Save changes" undo={() => { act.clear(); set(dirty.back()); }} />
      </form></div></>;
}

export const Team = ({ user }) => <><header><h1>{user.role === 'owner' ? 'Team' : 'My account'}</h1></header><div className="edit">{user.role === 'owner' && <People user={user} />}<Password /></div></>;
function People({ user }) {
  const blank = { name: '', email: '', password: '', role: 'editor' }, { data, error, reload } = useLoad('/users'), [f, set] = useState(blank), act = useAction();
  const on = (k) => ({ value: f[k], onChange: (e) => set({ ...f, [k]: e.target.value }) });
  return <><section className="card"><h2>People</h2>{!data ? <Loading error={error} /> : <ul className="list people">{data.map((u) => <li key={u.id}><Face name={u.name} /><div><b>{u.name}</b><span>{u.email}</span></div><span className="tag">{u.role === 'owner' ? 'Owner' : 'Editor'}</span>{u.id !== user.id && <Sure label="Remove" ask="Yes, remove" onYes={() => act.run(() => api('DELETE', `/users/${u.id}`).then(reload), 'Removed.')} />}</li>)}</ul>}</section>
    <form className="card" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => api('POST', '/users', f), 'Added. Give them the password in person or by phone.')) { set(blank); reload(); } }}><h2>Add someone</h2>
      <div className="pair"><Field label="Name" required {...on('name')} /><Field label="Email" type="email" required autoComplete="off" {...on('email')} /></div><div className="pair"><Field label="First password" required minLength="10" autoComplete="off" hint="At least 10 characters. They can change it here." {...on('password')} />
        <Field label="Role" as="select" hint="Editors can answer enquiries and edit apps and text. Owners can also delete, make keys and manage people." {...on('role')}><option value="editor">Editor</option><option value="owner">Owner</option></Field></div>
      <div className="row"><button className="main" disabled={act.busy}>Add person</button>{act.note}</div></form></>;
}
function Password() {
  const [f, set] = useState({ current: '', next: '' }), act = useAction();
  return <form className="card" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => api('POST', '/password', f), 'Password changed. Other devices are signed out.')) set({ current: '', next: '' }); }}><h2>Change my password</h2>
    <div className="pair"><Field label="Current password" type="password" autoComplete="current-password" required value={f.current} onChange={(e) => set({ ...f, current: e.target.value })} /><Field label="New password" type="password" autoComplete="new-password" minLength="10" required value={f.next} onChange={(e) => set({ ...f, next: e.target.value })} /></div>
    <div className="row"><button className="main" disabled={act.busy}>Change password</button>{act.note}</div></form>;
}
