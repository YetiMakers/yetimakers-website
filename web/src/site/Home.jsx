import { useRef } from 'react';
import { motion, useMotionTemplate, useScroll, useTransform } from 'motion/react';
import { Accordion } from '@/components/ui/accordion';
import { BentoCard, BentoGrid } from '@/components/ui/bento-grid';
import { HoverLink } from '@/components/ui/hover-link';
import { MagicCard } from '@/components/ui/magic-card';
import { Magnetic } from '@/components/ui/magnetic';
import { Reveal } from '@/components/ui/reveal';
import { ScrollVelocityContainer, ScrollVelocityRow } from '@/components/ui/scroll-velocity';
import { TextReveal } from '@/components/ui/text-reveal';
import { at } from './at.js';
import { pictureFor } from './service-pictures.jsx';
import { Work, statusLine } from './Work.jsx';

/** The headline rises letter by letter. It is plain CSS, so it plays with the first paint and never waits for a script. */
function Rising({ text }) {
  let n = 0;
  return <><span className="sr-only">{text}</span><span aria-hidden="true">{text.split(' ').map((word, w) => <span key={w}>{w > 0 && ' '}<span className="rise">{[...word].map((c, i) => <span key={i} style={{ '--i': n++ }}>{c}</span>)}</span></span>)}</span></>;
}

const Hero = ({ s }) => (
  <section className="hero" data-stop="hero"><div className="copy">
    <h1><Rising text={s.heroTitle} /></h1>
    <p>{s.heroIntro}</p>
    <div className="actions late"><Magnetic><HoverLink href="#contact">Talk to us</HoverLink></Magnetic><Magnetic><a className="btn glass" href="#work">See our work</a></Magnetic></div>
  </div></section>
);

const Stop = ({ side, id, scene, shot, children }) => (
  <section className={`stop ${side}`} id={id} data-stop={scene} data-shot={shot}><Reveal as="article" className="panel" from={side} duration={0.9} blur={0}>{children}</Reveal></section>
);
const Chips = ({ items }) => <ul className="chips">{items.map((x) => <li key={x}>{x}</li>)}</ul>;

const Stage = ({ s, apps, ask }) => (
  <div className="stage">
    <Hero s={s} />
    <Stop side="left" id="websites" scene="website">
      <h2>{s.websitesTitle}</h2>
      <p className="after">{s.websitesText}</p>
      <Chips items={['New sites', 'Makeovers', 'Bookings', 'Online catalogues', 'Monthly care']} />
      <p className="actions"><HoverLink href={s.showSamples ? '#work' : '#contact'}>{s.showSamples ? 'Try our sample websites' : 'Talk to us'}</HoverLink></p>
    </Stop>
    {apps.filter((a) => a.featured).map((a, i) => (
      <Stop key={a.slug} side={i % 2 ? 'left' : 'right'} id={a.slug} scene={a.scene} shot={at(a.images[0]?.src ?? '')}>
        <p className={`status ${a.status}`}>{statusLine(a)}</p>
        <h2>{a.name}</h2>
        <p className="tagline">{a.tagline}</p>
        <p>{a.summary}</p>
        {a.features.length > 0 && <Chips items={a.features.slice(0, 6).map((f) => f.title)} />}
        <p className="actions">{a.hasPage ? <HoverLink href={at(`/products/${a.slug}`)}>See how it works</HoverLink> : <HoverLink href="#contact" onClick={() => ask(a.slug)}>Ask about it</HoverLink>}</p>
      </Stop>
    ))}
  </div>
);

/** The first and the last card of each group of four are wide, so the rows fill up in a zigzag. */
const wide = (i, n) => i % 4 === 0 || i % 4 === 3 || (i === n - 1 && i % 4 === 2 && n % 2 === 1);

const Services = ({ s }) => (
  <section id="services" className="services"><div className="wide">
    <Reveal><h2>What we do</h2></Reveal>
    <TextReveal className="statement">From a three-page website to the system that runs your whole company.</TextReveal>
    <BentoGrid>
      {s.services.map((x, i) => <Reveal as="li" key={x.title} className={wide(i, s.services.length) ? 'wide-card' : ''} delay={(i % 2) * 0.1}><BentoCard name={x.title} description={x.text} picture={pictureFor(x.title)} /></Reveal>)}
    </BentoGrid>
  </div></section>
);

/** The services in very large type. It drifts by itself and speeds up with the visitor's scrolling. */
const Band = ({ s }) => (
  <div className="band" aria-hidden="true"><ScrollVelocityContainer>
    {[1, -1].map((d) => <ScrollVelocityRow key={d} baseVelocity={2} direction={d}>{(d > 0 ? s.services : [...s.services].reverse()).map((x) => <span key={x.title} data-text={x.title}><i /></span>)}</ScrollVelocityRow>)}
  </ScrollVelocityContainer></div>
);

/** The heading stays while the packages slide over each other like a deck of cards. */
const Packages = ({ s }) => (
  <section id="packages" className="packages"><div className="wide split">
    <div className="stay"><Reveal><h2>Pick a starting point</h2><p className="lead">We confirm a fixed price after a short, free chat about your business.</p></Reveal></div>
    <ul className="deck">
      {s.packages.map((p, i) => {
        const [who, ...items] = p.text.split('\n').map((x) => x.trim()).filter(Boolean);
        return (
          <li key={p.title} style={{ '--n': i }}><MagicCard className="card" gradientSize={360}><div className="card-in">
            <div><h3>{p.title}</h3><p>{who}</p><a className="btn" href="#contact">Get a free quote</a></div>
            <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>
          </div></MagicCard></li>
        );
      })}
    </ul>
  </div></section>
);

/** Each step is a slab of the mountain. It climbs into place as the visitor scrolls the pinned section. */
function Step({ x, i, count, progress }) {
  const start = 0.08 + i * (0.72 / count), y = useTransform(progress, [start, start + 0.72 / count], ['115%', '0%']);
  return <motion.li style={{ '--n': i, y }}><h3>{x.title}</h3><p>{x.text}</p></motion.li>;
}
function How({ s }) {
  const box = useRef(null), { scrollYProgress } = useScroll({ target: box, offset: ['start 0.65', 'end end'] });
  const rest = useTransform(scrollYProgress, [0.1, 0.95], [100, 0]), clipPath = useMotionTemplate`inset(-4px ${rest}% -4px 0)`;
  return (
    <section id="how" className="how grain" ref={box}><div className="pin"><div className="wide">
      <h2>What you can hold us to</h2>
      <motion.svg className="ridge" viewBox="0 0 1240 300" preserveAspectRatio="none" fill="none" aria-hidden="true" style={{ clipPath }}><path d="M0 294 110 250 190 268 330 196 420 216 560 138 640 160 800 78 880 98 1040 34 1110 50 1240 4" stroke="#7fe3e6" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></motion.svg>
      <ol className="climb" style={{ '--count': s.steps.length }}>{s.steps.map((x, i) => <Step key={x.title} x={x} i={i} count={s.steps.length} progress={scrollYProgress} />)}</ol>
    </div></div></section>
  );
}

const Questions = ({ s }) => (
  <section id="questions" className="faq"><div className="wide split">
    <div className="stay"><Reveal><h2>Questions people ask first</h2></Reveal></div>
    <Reveal delay={0.1}><Accordion items={s.faqs} /></Reveal>
  </div></section>
);

export const Home = ({ s, apps, ask, children }) => (
  <>
    <Stage s={s} apps={apps} ask={ask} />
    <div className="ground">
      <Services s={s} />
      <Band s={s} />
      <Work s={s} apps={apps} ask={ask} />
      {s.packages.length > 0 && <Packages s={s} />}
      <How s={s} />
      {s.faqs.length > 0 && <Questions s={s} />}
      {children}
    </div>
  </>
);
