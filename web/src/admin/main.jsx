import '@fontsource-variable/geist/index.css';
import './admin.css';
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AlertDialog } from 'radix-ui';
import { flipTheme } from '../site/theme.js';
import { api } from './api.js';
import { Field, Icon, SPRING, unsaved, useAction } from './ui.jsx';
import { Overview, Leads, Apps, AppEditor, Website, Team } from './pages.jsx';

const Palette = lazy(() => import('./Palette.jsx'));

/** The address bar as state. Leaving a page with unsaved changes asks first. */
function usePath() {
  const here = () => location.pathname + location.search;
  const [path, set] = useState(here), [ask, setAsk] = useState(null), now = useRef(path);
  const show = (to) => { now.current = to; set(to); scrollTo(0, 0); };
  const leave = (to) => { unsaved.on = false; setAsk(null); history.pushState(null, '', to); show(to); };
  useEffect(() => {
    const back = () => { if (!unsaved.on) return show(here()); const to = here(); history.pushState(null, '', now.current); setAsk(to); };
    const close = (e) => { if (unsaved.on) e.preventDefault(); };
    addEventListener('popstate', back); addEventListener('beforeunload', close);
    return () => { removeEventListener('popstate', back); removeEventListener('beforeunload', close); };
  }, []);
  return { path, go: (to) => to === now.current ? undefined : unsaved.on ? setAsk(to) : leave(to), ask, stay: () => setAsk(null), leave: () => leave(ask) };
}

const Leaving = ({ ask, stay, leave }) => <AlertDialog.Root open={ask !== null} onOpenChange={(open) => !open && stay()}><AlertDialog.Portal><AlertDialog.Overlay className="palette-shade" /><AlertDialog.Content className="palette ask">
  <AlertDialog.Title>Leave without saving?</AlertDialog.Title><AlertDialog.Description>Your changes on this page are not saved yet.</AlertDialog.Description>
  <div className="row"><AlertDialog.Cancel className="main">Stay here</AlertDialog.Cancel><AlertDialog.Action className="danger" onClick={leave}>Leave without saving</AlertDialog.Action></div></AlertDialog.Content></AlertDialog.Portal></AlertDialog.Root>;

function SignIn({ setup, setupToken, onDone }) {
  const [f, set] = useState({ name: '', email: '', password: '', token: '' });
  const act = useAction();
  const on = (k) => ({ value: f[k], onChange: (e) => set({ ...f, [k]: e.target.value }) });
  const submit = async (e) => { e.preventDefault(); const r = await act.run(() => api('POST', setup ? '/setup' : '/login', f), ''); if (r) onDone(r.user); };
  return <main className="signin"><motion.form onSubmit={submit} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
    <img src="/logo.svg" alt="" width="132" height="80" />
    <h1>{setup ? 'Create the owner account' : 'YetiMakers admin'}</h1>
    {setup && <p>This is the first time the admin is opened. The account you make here can manage everything.</p>}
    {setup && <Field label="Your name" autoComplete="name" required {...on('name')} />}
    <Field label="Email" type="email" autoComplete="username" required {...on('email')} />
    <Field label="Password" type="password" autoComplete={setup ? 'new-password' : 'current-password'} required minLength={setup ? 10 : undefined} hint={setup ? 'At least 10 characters.' : undefined} {...on('password')} />
    {setup && setupToken && <Field label="Setup code" required hint="The SETUP_TOKEN value from the server settings." {...on('token')} />}
    <button className="main" disabled={act.busy}>{act.busy ? 'One moment…' : setup ? 'Create account' : 'Sign in'}</button>{act.note}
  </motion.form></main>;
}

function Admin() {
  const [session, setSession] = useState(null), [failed, setFailed] = useState(''), [palette, setPalette] = useState(null), nav = usePath(); // palette is null until it is first opened
  const load = () => api('GET', '/session').then(setSession, (e) => setFailed(e.message)), signOut = () => api('POST', '/logout').then(load);
  useEffect(() => { load(); addEventListener('signed-out', load); return () => removeEventListener('signed-out', load); }, []);
  const signedIn = !!session?.user;
  useEffect(() => {
    if (!signedIn) return setPalette(null);
    const key = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((v) => !v); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [signedIn]);
  if (!session) return failed ? <p className="note pad" role="alert">{failed}</p> : <div className="wait" role="status"><img src="/logo.svg" alt="Loading" width="132" height="80" /></div>;
  if (!session.user) return <SignIn {...session} onDone={(user) => setSession({ user })} />;
  const { user } = session, owner = user.role === 'owner', { go } = nav, [path, query] = nav.path.split('?');
  const links = [['/admin', 'Overview', 'home'], ['/admin/enquiries', 'Enquiries', 'inbox'], ['/admin/apps', 'Projects', 'cube'], ['/admin/website', 'Website', 'site'], ['/admin/team', owner ? 'Team' : 'My account', 'team']];
  const appId = /^\/admin\/apps\/(new|\d+)$/.exec(path)?.[1], first = Number(new URLSearchParams(query).get('open')) || null;
  const page = appId ? <AppEditor id={appId} go={go} owner={owner} />
    : path === '/admin/enquiries' ? <Leads key={first} first={first} owner={owner} /> : path === '/admin/apps' ? <Apps go={go} />
      : path === '/admin/website' ? <Website /> : path === '/admin/team' ? <Team user={user} /> : <Overview go={go} />;
  const link = (to) => ({ href: to, onClick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(to); } });
  const here = (to) => to === '/admin' ? path === to : path.startsWith(to);
  return <div className="shell">
    <aside><a className="brand" {...link('/admin')}><img src="/logo.svg" alt="" width="53" height="32" />YetiMakers</a>
      <button className="find" onClick={() => setPalette(true)} aria-keyshortcuts="Control+K Meta+K"><Icon name="search" /><span>Search</span><kbd>{/mac/i.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd></button>
      <nav aria-label="Admin">{links.map(([to, label, icon]) => <a key={to} {...link(to)} aria-current={here(to) ? 'page' : undefined}>{here(to) && <motion.i className="lamp" layoutId="lamp" transition={SPRING} />}<Icon name={icon} /><span>{label}</span></a>)}</nav>
      <div className="me"><a href="/" target="_blank" rel="noreferrer"><Icon name="out" /><span>Open the website</span></a><button onClick={flipTheme}><Icon name="theme" /><span>Light or dark</span></button><button onClick={signOut}><Icon name="leave" /><span>Sign out</span></button><p>{user.name}</p></div></aside>
    <AnimatePresence mode="wait" initial={false}><motion.main key={path} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>{page}</motion.main></AnimatePresence>
    <Leaving {...nav} />
    {palette !== null && <Suspense><Palette open={palette} setOpen={setPalette} links={links} go={go} flipTheme={flipTheme} signOut={signOut} /></Suspense>}
  </div>;
}
createRoot(document.getElementById('root')).render(<MotionConfig reducedMotion="user"><Admin /></MotionConfig>);
