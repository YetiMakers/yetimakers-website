import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { MagicCard } from '@/components/ui/magic-card';
import { Picture } from '@/components/ui/picture';
import { Reveal } from '@/components/ui/reveal';
import { at } from './at.js';
import { statusLine } from './Work.jsx';

export function Product({ a }) {
  const top = useRef(null), { scrollYProgress } = useScroll({ target: top, offset: ['start start', 'end start'] });
  const left = useTransform(scrollYProgress, [0, 1], [0, -90]), right = useTransform(scrollYProgress, [0, 1], [0, -190]);
  return (
    <>
      <section className="p-hero mesh grain" ref={top}><div className="wide two">
        <div>
          <p className={`status ${a.status}`}>{statusLine(a)}</p><h1>{a.name}</h1><p className="tagline">{a.tagline}</p>
          {(a.description || a.summary).split(/\n\s*\n/).filter(Boolean).map((p) => <p key={p}>{p}</p>)}
          <p className="actions"><a className="btn" href="#contact">{a.status === 'available' ? 'Book a demo' : 'Ask about it'}</a>{a.site_url && <a className="btn plain" href={a.site_url} rel="noopener">Open the app</a>}</p>
        </div>
        {a.images.length > 0 && <div className="phones">{a.images.slice(0, 2).map((i, n) => <motion.img key={i.src} src={at(i.src)} alt={i.alt} style={{ y: n ? right : left }} />)}</div>}
      </div></section>
      {a.features.length > 0 && <section className="services"><div className="wide"><h2>What it takes care of</h2>
        <ul className="cards">{a.features.map((f, i) => <Reveal as="li" key={f.title} delay={(i % 4) * 0.07}><MagicCard className="card" gradientSize={260}><div className="card-in"><h3>{f.title}</h3><p>{f.text}</p></div></MagicCard></Reveal>)}</ul>
      </div></section>}
      {a.images.length > 2 && <section className="gallery"><div className="wide"><h2>More screens</h2><div className="shots">{a.images.slice(2).map((i, n) => <Reveal key={i.src} delay={(n % 4) * 0.07}><Picture src={at(i.src)} alt={i.alt} /></Reveal>)}</div></div></section>}
    </>
  );
}
