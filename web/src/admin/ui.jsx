import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useReducedMotion } from 'motion/react';
import { api } from './api.js';

export const SPRING = { type: 'spring', stiffness: 420, damping: 36 };

const PATHS = {
  home: 'M3 9.5 10 3.500l7 6V16.500H3zM8 16.500V12h4v4.500', inbox: 'M3 11.500 5 4h10l2 7.500V16H3zM3 11.500h4l1 2h4l1-2h4', cube: 'M10 2.500 16.500 6v8L10 17.500 3.500 14V6zM3.500 6 10 9.500 16.500 6M10 9.500v8',
  site: 'M2.500 4h15v12h-15zM2.500 7.500h15M5 5.800h.01', team: 'M7.500 9.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.500 16.500c0-3 2-5 5-5s5 2 5 5M13 3.800a3 3 0 0 1 0 5.400M14.500 11.800c2 .5 3 2.200 3 4.700',
  search: 'M9 3.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11ZM13 13l4 4', theme: 'M10 2.500a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15Zm0 0v15M10 6l5-1M10 10h7.400M10 14l5 1', out: 'M7 4H4v12h12v-3M11 3.500h5.500V9M16 4l-7.500 7.500', leave: 'M8 3.500H3.500v13H8M12.500 6l4 4-4 4M16 10H7.500',
  plus: 'M10 4v12M4 10h12', up: 'm5 12.500 5-5 5 5', down: 'm5 7.500 5 5 5-5', close: 'M5 5l10 10M15 5 5 15', grip: 'M7.500 5h.01M12.500 5h.01M7.500 10h.01M12.500 10h.01M7.500 15h.01M12.500 15h.01',
  phone: 'M4 3h3l1.500 4-2 1.500a10 10 0 0 0 5 5l1.500-2 4 1.500v3a1.500 1.500 0 0 1-1.500 1.500C8.500 17 3 11.500 2.500 4.500A1.500 1.500 0 0 1 4 3Z', chat: 'M3 17l1.200-3.500A7 7 0 1 1 7 16L3 17Z', mail: 'M2.500 5h15v10.500h-15zM3 5.500l7 5.500 7-5.500',
};
export const Icon = ({ name }) => <svg className={'i i-' + name} aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={name === 'grip' ? 2.6 : 1.7} strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>;

export function useLoad(url) {
  const [state, set] = useState({ data: null, error: '' });
  const latest = useRef(0);
  const reload = useCallback(() => {
    const n = ++latest.current;
    return api('GET', url).then((data) => n === latest.current && set({ data, error: '' }), (e) => n === latest.current && set((s) => ({ ...s, error: e.message })));
  }, [url]);
  useEffect(() => { reload(); return () => { latest.current++; }; }, [reload]);
  return { ...state, reload, set: (data) => set({ data, error: '' }) };
}
export const Loading = ({ error, shape }) => error ? <p className="note bad" role="alert">{error}</p>
  : <div className={'bones ' + (shape ?? '')} role="status"><span className="sr">Loading</span><i /><i /><i />{shape && <><i /><i /></>}</div>;

/** A number that counts up to its value. */
export function Count({ value }) {
  const el = useRef(null), from = useRef(0), still = useReducedMotion();
  useEffect(() => {
    const node = el.current;
    if (still) { node.textContent = value; return; }
    const run = animate(from.current, value, { duration: 0.9, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => { node.textContent = Math.round(x).toLocaleString('en-GB'); } });
    from.current = value;
    return () => run.stop();
  }, [value, still]);
  return <span ref={el}>{value}</span>;
}

/** A row of choices with a pill that slides to the chosen one. */
export const Segments = ({ id, label, options, value, onChange }) => <div className="segments" role="group" aria-label={label}>
  {options.map(([k, name]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => value !== k && onChange(k)}>{value === k && <motion.i layoutId={id} transition={SPRING} />}<span>{name}</span></button>)}</div>;

export function Field({ label, hint, as: As = 'input', children, ...p }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label><As id={id} aria-describedby={hint ? id + 'h' : undefined} {...p}>{children}</As>{hint && <p id={id + 'h'} className="hint">{hint}</p>}</div>;
}
export const Check = ({ label, ...p }) => <label className="check"><input type="checkbox" role="switch" {...p} />{label}</label>;

/** Runs an action, showing its result or error next to the button. */
export function useAction() {
  const [s, set] = useState({ busy: false, text: '', bad: false });
  const run = async (fn, done = 'Saved.') => {
    set({ busy: true, text: '', bad: false });
    try { const r = await fn(); set({ busy: false, text: done, bad: false }); return r ?? true; } catch (e) { set({ busy: false, text: e.message, bad: true }); return null; }
  };
  return { run, busy: s.busy, text: s.text, bad: s.bad, clear: () => set({ busy: false, text: '', bad: false }), note: s.text && <motion.span key={s.text} className={'note ' + (s.bad ? 'bad' : 'good')} role="status" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>{s.text}</motion.span> };
}

/** Which form has changes that are not saved yet. The admin asks before leaving such a page. */
export const unsaved = { on: false };
export function useDirty(value, always = false) {
  const [base, setBase] = useState(null), text = value && JSON.stringify(value), kept = useRef(null), touched = useRef(text);
  const now = always ? text !== touched.current : base !== null && text !== base;
  useEffect(() => { unsaved.on = now; return () => { unsaved.on = false; }; }, [now]);
  return { now, saved: (v) => { kept.current = v; unsaved.on = false; setBase(JSON.stringify(v)); }, back: () => kept.current };
}

/** Rises from the bottom when there is something to save, and stays a moment to confirm. Ctrl S or Cmd S saves too. */
export function SaveBar({ show, act, label, undo }) {
  const [linger, setLinger] = useState(false), button = useRef(null), up = show || act.busy || linger;
  useEffect(() => { if (!act.text) return setLinger(false); setLinger(true); if (act.bad) return; const t = setTimeout(() => setLinger(false), 3200); return () => clearTimeout(t); }, [act.text, act.bad]);
  useEffect(() => {
    const key = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (show && !button.current?.disabled) button.current?.click(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [show]);
  return <div className="dockbar"><AnimatePresence>{up && <motion.div className="savebar" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={SPRING}>
    {act.note || <span className="muted">{act.busy ? 'Saving…' : 'Not saved yet'}</span>}<span className="row">{undo && show && <button type="button" onClick={undo}>Undo changes</button>}{(show || act.busy) && <button ref={button} className="main" disabled={act.busy}>{label}</button>}</span></motion.div>}</AnimatePresence></div>;
}

/** A delete button that asks once more before it acts. */
export function Sure({ label, ask = 'Yes, delete', onYes }) {
  const [open, setOpen] = useState(false);
  return <AnimatePresence mode="popLayout" initial={false}>{open
    ? <motion.span key="ask" className="row" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}><button type="button" className="danger" onClick={() => { setOpen(false); onYes(); }}>{ask}</button><button type="button" autoFocus onClick={() => setOpen(false)}>Keep</button></motion.span>
    : <motion.button key="label" type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => setOpen(true)}>{label}</motion.button>}</AnimatePresence>;
}

let nextId = 0;
export function Blocks({ label, one, hint, value, onChange }) {
  // Each row keeps its own id, so rows glide when they move instead of swapping their text.
  const ids = useRef([]);
  if (ids.current.length !== value.length) ids.current = value.map(() => ++nextId);
  const change = (v, order) => { ids.current = order; onChange(v); };
  const set = (i, k, x) => onChange(value.map((b, j) => j === i ? { ...b, [k]: x } : b));
  const swap = (list, i, d) => { const v = [...list]; [v[i], v[i + d]] = [v[i + d], v[i]]; return v; };
  const move = (i, d) => change(swap(value, i, d), swap(ids.current, i, d));
  return <fieldset className="blocks"><legend>{label}</legend>{hint && <p className="muted">{hint}</p>}
    <AnimatePresence initial={false} mode="popLayout">{value.map((b, i) => <motion.div layout="position" className="block" key={ids.current[i]} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }} transition={SPRING}>
      <span className="num" aria-hidden="true">{i + 1}</span>
      <div><input aria-label={`${one} ${i + 1} title`} value={b.title} placeholder="Title" onChange={(e) => set(i, 'title', e.target.value)} />
        <textarea aria-label={`${one} ${i + 1} text`} rows="2" value={b.text} placeholder="Text" onChange={(e) => set(i, 'text', e.target.value)} /></div>
      <div className="acts"><button type="button" className="icon" aria-label={`Move ${one.toLowerCase()} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" /></button><button type="button" className="icon" aria-label={`Move ${one.toLowerCase()} ${i + 1} down`} disabled={i === value.length - 1} onClick={() => move(i, 1)}><Icon name="down" /></button><button type="button" className="icon" aria-label={`Remove ${one.toLowerCase()} ${i + 1}`} onClick={() => change(value.filter((_, j) => j !== i), ids.current.filter((_, j) => j !== i))}><Icon name="close" /></button></div>
    </motion.div>)}</AnimatePresence>
    <button type="button" onClick={() => change([...value, { title: '', text: '' }], [...ids.current, ++nextId])}><Icon name="plus" />Add {one.toLowerCase()}</button>
  </fieldset>;
}
