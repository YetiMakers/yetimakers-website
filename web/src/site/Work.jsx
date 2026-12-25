import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { BorderBeam } from '@/components/ui/border-beam';
import { Arrow } from '@/components/ui/hover-link';
import { Picture } from '@/components/ui/picture';
import { Reveal } from '@/components/ui/reveal';
import { at } from './at.js';

const STATUS = { available: 'Available now', building: 'In development', soon: 'Coming soon' };
export const statusLine = (a) => a.category ? `${a.category}, ${STATUS[a.status].toLowerCase()}` : STATUS[a.status];

// Three sample websites we made ourselves. Their businesses are invented, and the page says so.
export const SAMPLES = [
  ['restaurant', 'Restaurant website', 'Menu, opening hours and table requests'],
  ['clinic', 'Clinic website', 'Services, doctors and appointment requests'],
  ['shop', 'Shop website', 'Products, new arrivals and order by message'],
];

/** How many of the six columns each card takes, so that every row is full. */
const spans = (n, per) => Array.from({ length: n }, (_, i) => i < n - (n % per) ? 6 / per : 6 / (n % per));

/** The picture of a web page inside a browser window. The page scrolls as the visitor scrolls. */
function Browser({ src }) {
  const box = useRef(null), { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0.3, 1], ['0%', '-52%']);
  return <span className="browser" ref={box}><span className="bar"><i /><i /><i /></span><span className="page"><Picture src={at(src)} width="900" height="1950" style={{ y }} /></span></span>;
}

function Phones({ images }) {
  const box = useRef(null), { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'end start'] });
  const up = useTransform(scrollYProgress, [0, 1], [70, -50]), down = useTransform(scrollYProgress, [0, 1], [130, -110]);
  return <span className="pic phones-pic" ref={box}>{images.slice(0, 2).map((i, n) => <Picture key={i.src} src={at(i.src)} style={{ y: n ? down : up }} />)}</span>;
}

const Target = () => (
  <span className="pic archery">
    <motion.svg viewBox="0 0 220 24" fill="none" aria-hidden="true" initial={{ x: '160%', y: '-300%', opacity: 0 }} whileInView={{ x: '0%', y: '0%', opacity: 1 }} viewport={{ once: true, amount: 0.8 }} transition={{ duration: 0.35, delay: 0.5, ease: 'easeIn' }}>
      <path d="M2 12h196" stroke="#0b1b23" strokeWidth="5" /><path d="M186 12l14-11h18l-12 11 12 11h-18z" fill="#cfe5e6" stroke="#0b1b23" strokeWidth="3" />
    </motion.svg>
  </span>
);

const picture = (a) => a.images.length ? <Phones images={a.images} /> : a.scene === 'archery' ? <Target /> : <span className={`pic ${a.scene}`} />;

/** A label that travels with the mouse over the work and says what a click does. */
function useCursorLabel() {
  const [label, setLabel] = useState(''), x = useSpring(useMotionValue(0), { stiffness: 500, damping: 40 }), y = useSpring(useMotionValue(0), { stiffness: 500, damping: 40 });
  const on = {
    onPointerMove(e) {
      const text = e.pointerType === 'mouse' ? e.target.closest('[data-label]')?.dataset.label ?? '' : '';
      if (text && !label) { x.jump(e.clientX); y.jump(e.clientY); }
      x.set(e.clientX); y.set(e.clientY); setLabel(text);
    },
    onPointerLeave: () => setLabel(''),
  };
  return [on, <AnimatePresence key="label">{label && <motion.span className="cursor" aria-hidden="true" style={{ x, y }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.18 }}>{label}</motion.span>}</AnimatePresence>];
}

export function Work({ s, apps, ask }) {
  const [show, setShow] = useState('all'), [cursor, label] = useCursorLabel();
  const samples = s.showSamples ? SAMPLES : [], tabs = apps.length && samples.length ? [['all', 'Everything'], ['products', 'Our products'], ['samples', 'Sample websites']] : [];
  const cards = [];
  if (show !== 'samples') spans(apps.length, 2).forEach((span, i) => { const a = apps[i]; cards.push({ key: a.slug, span, href: a.hasPage ? `/products/${a.slug}` : '#contact', ask: a.hasPage ? null : a.slug, pic: picture(a), name: a.name, text: a.tagline, note: statusLine(a) }); });
  if (show !== 'products') spans(samples.length, 3).forEach((span, i) => { const [id, name, text] = samples[i]; cards.push({ key: `sample-${id}`, span, href: `/demos/${id}/`, pic: <Browser src={`/products/sample-${id}-page.webp`} />, name, text, note: 'Sample website' }); });
  return (
    <section id="work" className="work mesh grain"><div className="wide">
      <Reveal className="work-head">
        <div><h2>Our work</h2><p className="lead">{s.showSamples ? 'Products we are building, and sample websites you can open and try. The businesses in the samples are invented.' : 'Products and projects we are building.'}</p></div>
        {tabs.length > 0 && <div className="tabs" role="group" aria-label="Show">{tabs.map(([id, name]) => (
          <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)}>
            {show === id && <motion.span className="tab-pill" layoutId="tab" aria-hidden="true" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}<span className="relative">{name}</span>
          </button>))}</div>}
      </Reveal>
      <ul className="tiles" {...cursor}>
        <AnimatePresence mode="popLayout" initial={false}>
          {cards.map((c, i) => (
            <motion.li key={c.key} layout="position" style={{ '--span': c.span }} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
              <Reveal className="h-full" delay={(i % 3) * 0.08}>
                <a href={at(c.href)} data-label={c.ask ? 'Ask about it' : c.key.startsWith('sample-') ? 'Open the sample' : 'See how it works'} onClick={() => c.ask && ask(c.ask)}>{c.pic}<b>{c.name}</b><span>{c.text}</span><small>{c.note}</small></a>
              </Reveal>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {cards.length === 0 && <p className="empty">Our first projects will appear here soon.</p>}
      {label}
      <Reveal className="next">
        <a href="#contact"><span><b>Your project</b><span>Tell us what you need and get a fixed price in writing.</span></span><span className="next-go"><Arrow /></span></a>
        <BorderBeam size={260} duration={8} borderWidth={3} />
      </Reveal>
    </div></section>
  );
}
