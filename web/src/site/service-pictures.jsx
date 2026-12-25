// Small moving pictures for the service cards. A picture is chosen by words in the service's title,
// so it follows when services are renamed or reordered in the admin; other services show text only.
import { useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { AnimatedBeam } from '@/components/ui/animated-beam';
import { AnimatedList } from '@/components/ui/animated-list';
import { Picture } from '@/components/ui/picture';
import { Marquee } from '@/components/ui/marquee';
import { at } from './at.js';
import { SAMPLES } from './Work.jsx';

/** Our own sample websites, drifting past. */
const Screens = () => (
  <div className="screens">
    {[false, true].map((reverse) => (
      <Marquee key={String(reverse)} vertical reverse={reverse} pauseOnHover repeat={2} className="h-full [--duration:46s] [--gap:18px] p-0">
        {(reverse ? [...SAMPLES].reverse() : SAMPLES).map(([id]) => <Picture key={id} src={at(`/products/sample-${id}.webp`)} width="900" height="600" />)}
      </Marquee>
    ))}
  </div>
);

/** A tired page and its new version, with a divider that follows the pointer. */
function Makeover() {
  const [cut, setCut] = useState(52);
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); setCut(Math.min(92, Math.max(8, (e.clientX - r.left) / r.width * 100))); };
  return (
    <div className="makeover" onPointerMove={move} onPointerLeave={() => setCut(52)}>
      <div className="old"><b>WELCOME TO OUR HOMEPAGE</b><u>Home</u> | <u>About</u> | <u>Click here</u><p>Best viewed on a computer. Page under construction. Last updated long ago.</p><hr /><p>Call for price. Call for hours. Call for address.</p></div>
      <motion.div className="new" initial={false} animate={{ clipPath: `inset(0 0 0 ${cut}%)` }} transition={{ type: 'spring', stiffness: 260, damping: 32 }}><Picture src={at('/products/sample-clinic.webp')} /></motion.div>
      <motion.i initial={false} animate={{ left: `${cut}%` }} transition={{ type: 'spring', stiffness: 260, damping: 32 }} />
    </div>
  );
}

const Note = ({ title, text }) => <div className="note"><i /><span><b>{title}</b>{text}</span></div>;
function Requests() {
  const box = useRef(null), seen = useInView(box, { once: true, amount: 0.6 });
  const notes = [['Price question', 'From the product page'], ['Table for four', 'Friday, 7:00 pm'], ['Appointment request', 'Monday morning'], ['New order', '2 items, pick up in store']];
  return <div className="requests" ref={box}>{seen && <AnimatedList delay={1100} className="gap-3">{notes.map(([t, x]) => <Note key={t} title={t} text={x} />)}</AnimatedList>}</div>;
}

const Pin = () => (
  <svg className="map" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" fill="none">
    <path d="M-10 60 130 90 250 40 420 70M-10 170 110 150 240 190 420 150M90-10 130 90 110 150 150 240M250-10V40l-10 150 20 50M340-10 330 62 350 160 340 230" stroke="var(--paper)" strokeWidth="11" /><path d="M-10 118C90 96 160 142 230 118s120-26 190-6" stroke="#5fa9b5" strokeWidth="15" />
    {[0, 1].map((i) => <motion.circle key={i} cx="196" cy="112" stroke="var(--teal)" strokeWidth="2" initial={{ r: 8, opacity: 0 }} animate={{ r: [8, 74], opacity: [0.8, 0] }} transition={{ duration: 3, delay: i * 1.5, repeat: Infinity, ease: 'easeOut' }} />)}
    <motion.g initial={{ y: -70, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.3 }}><path d="M196 114c-16-20-24-31-24-44a24 24 0 0 1 48 0c0 13-8 24-24 44Z" fill="var(--text)" /><circle cx="196" cy="70" r="9" fill="var(--paper)" /></motion.g>
  </svg>
);

/** What our systems do: what the team enters on a phone is checked, then lands in the books. */
function Flow() {
  const box = useRef(null), a = useRef(null), b = useRef(null), c = useRef(null), d = useRef(null), e = useRef(null);
  return (
    <div className="flow" ref={box}>
      <div><span className="node" ref={a}>Stock</span><span className="node" ref={b}>Cash</span><span className="node" ref={c}>Staff</span></div>
      <div><span className="node big" ref={d}>Checked</span></div>
      <div><span className="node" ref={e}>Reports</span></div>
      <AnimatedBeam containerRef={box} fromRef={a} toRef={d} curvature={-30} duration={4} /><AnimatedBeam containerRef={box} fromRef={b} toRef={d} duration={4} delay={0.6} /><AnimatedBeam containerRef={box} fromRef={c} toRef={d} curvature={30} duration={4} delay={1.2} /><AnimatedBeam containerRef={box} fromRef={d} toRef={e} duration={4} delay={1.8} />
    </div>
  );
}

const Care = () => (
  <ul className="care">{['Updates', 'Backups', 'Security checks', 'Content changes'].map((x, i) => (
    <li key={x}><svg viewBox="0 0 28 28" width="28" height="28" fill="none"><circle cx="14" cy="14" r="13" fill="var(--teal)" /><motion.path d="m8 14.5 4 4 8-9" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, amount: 1 }} transition={{ duration: 0.45, delay: 0.4 + i * 0.35 }} /></svg>{x}</li>
  ))}</ul>
);

const PICTURES = [[/makeover|redesign/i, Makeover], [/booking|enquir|order/i, Requests], [/local|found|search|google/i, Pin], [/system|software|app/i, Flow], [/care|maint/i, Care], [/website/i, Screens]];
export const pictureFor = (title) => { const Picture = PICTURES.find(([words]) => words.test(title))?.[1]; return Picture && <Picture />; };
