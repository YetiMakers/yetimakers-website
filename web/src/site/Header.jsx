import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Magnetic } from '@/components/ui/magnetic';
import { at } from './at.js';
import { tel } from './tel.js';
import { flipTheme } from './theme.js';

const Palette = lazy(() => import('./Palette.jsx'));
const SPRING = { type: 'spring', stiffness: 420, damping: 36 };
const Icon = ({ d }) => <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const ICONS = {
  search: 'M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM13 13l4 4',
  theme: 'M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm0 0v15M10 6l5-1M10 10h7.4M10 14l5 1',
  work: 'M3 5.5h14v10H3zM3 8.500h14',
  call: 'M4 3h3l1.500 4L6.500 8.500a10 10 0 0 0 5 5L13 11.500l4 1.500v3a1.500 1.500 0 0 1-1.500 1.500C8.500 17 3 11.500 2.500 4.500A1.500 1.500 0 0 1 4 3Z',
  chat: 'M3 17l1.200-3.500A7 7 0 1 1 7 16L3 17Z',
  mail: 'M2.500 5h15v10.500h-15zM3 5.500l7 5.500 7-5.500',
};

/** The id of the section in the middle of the screen. */
function useCurrentSection(ids) {
  const [current, setCurrent] = useState('');
  useEffect(() => {
    const watch = new IntersectionObserver((entries) => entries.forEach((e) => setCurrent((now) => e.isIntersecting ? e.target.id : now === e.target.id ? '' : now)), { rootMargin: '-45% 0px -54% 0px' });
    ids.split(' ').forEach((id) => { const el = document.getElementById(id); if (el) watch.observe(el); });
    return () => watch.disconnect();
  }, [ids]);
  return current;
}

/** On phones the ways to reach us stay under the thumb, between the first screen and the contact form. */
function Dock({ s, hidden }) {
  const [past, setPast] = useState(false), { scrollY } = useScroll();
  useEffect(() => { const check = (y) => setPast(y > innerHeight * 0.7); check(scrollY.get()); return scrollY.on('change', check); }, [scrollY]);
  const items = [[at('/#work'), 'Work', 'work'], s.phone && [tel(s.phone), 'Call', 'call'], s.whatsapp && [`https://wa.me/${s.whatsapp}`, 'WhatsApp', 'chat'], [at('/#contact'), 'Message', 'mail']].filter(Boolean);
  return (
    <AnimatePresence>
      {past && !hidden && (
        <motion.nav className="dock" aria-label="Quick contact" initial={{ y: 110 }} animate={{ y: 0 }} exit={{ y: 110 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
          {items.map(([href, name, icon]) => <motion.a key={name} href={href} whileTap={{ scale: 0.88 }}><Icon d={ICONS[icon]} />{name}</motion.a>)}
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

export function Header({ s, apps, home }) {
  const [open, setOpen] = useState(false), [over, setOver] = useState(null), [palette, setPalette] = useState(null); // null: not loaded yet
  const { scrollYProgress } = useScroll(), line = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  const menu = [['services', 'Services'], ['work', 'Our work'], s.packages.length && ['packages', 'Packages'], ['how', 'How we work'], s.faqs.length && ['questions', 'Questions']].filter(Boolean);
  const current = useCurrentSection([...menu.map(([id]) => id), 'contact'].join(' ')), lit = over ?? current;
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setPalette((v) => !v); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  return (
    <>
      <header className="top">
        <a className="brand" href={at('/')} aria-label={`${s.company} home`}><img src={at('/logo.svg')} alt="" width="66" height="40" />{s.company}</a>
        <nav id="nav" aria-label="Main" className={open ? 'open' : ''} onClick={(e) => e.target.closest('a') && setOpen(false)} onPointerLeave={() => setOver(null)}>
          {menu.map(([id, name]) => (
            <a key={id} href={at(`/#${id}`)} aria-current={current === id ? 'location' : undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(id)}>
              {lit === id && <motion.span className="lamp" layoutId="lamp" aria-hidden="true" transition={SPRING} />}
              <span className="relative">{name}</span>
            </a>
          ))}
          <a className="btn only-small" href={at('/#contact')}>Talk to us</a>
        </nav>
        <div className="tools">
          <button className="tool" type="button" aria-label="Search this site" aria-keyshortcuts="Control+K Meta+K" title="Search (Ctrl K)" onClick={() => setPalette(true)}><Icon d={ICONS.search} /></button>
          <button className="tool" type="button" aria-label="Switch between light and dark" title="Light or dark" onClick={flipTheme}><Icon d={ICONS.theme} /></button>
          <Magnetic className="only-large"><a className="btn" href={at('/#contact')}>Talk to us</a></Magnetic>
          <button className="tool menu" type="button" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
        </div>
        {home && <motion.span className="progress" aria-hidden="true" style={{ scaleX: line }} />}
      </header>
      {home && <Dock s={s} hidden={current === 'contact' || open} />}
      {palette !== null && <Suspense><Palette s={s} apps={apps} menu={menu} open={palette} setOpen={setPalette} flipTheme={flipTheme} /></Suspense>}
    </>
  );
}
