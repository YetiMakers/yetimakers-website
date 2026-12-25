import { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { at } from './at.js';
import { Contact } from './Contact.jsx';
import { Header } from './Header.jsx';
import { Home } from './Home.jsx';
import { Product } from './Product.jsx';
import { tel } from './tel.js';

const Footer = ({ s, year }) => (
  <footer className="foot">
    <div className="wide">
      <img src={at('/logo.svg')} alt="" width="165" height="100" />
      <p className="foot-name">{s.company}</p>
      <address>{s.address && <span>{s.address}</span>}{s.phone && <a href={tel(s.phone)}>{s.phone}</a>}{s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}</address>
      <nav aria-label="Footer"><a href={at('/#services')}>Services</a><a href={at('/#work')}>Our work</a><a href={at('/#contact')}>Contact</a><a href={at('/privacy')}>Privacy</a></nav>
      <p className="small">© {year} {s.company}</p>
    </div>
  </footer>
);

const Privacy = ({ s }) => (
  <section className="text"><div className="wide"><h1>Privacy</h1>
    <h2>When you send us a message</h2><p>We keep your name, company, phone or email and what you wrote, so that we can answer you. We do not sell it or pass it to advertisers.</p>
    <h2>When you browse</h2><p>We count how many times each page is opened on each day. We do not store who opened it, and we set no advertising or tracking cookies.</p>
    <h2>To see or delete your message</h2><p>Write to {s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : 'us through the contact form'} and we will do it.</p>
  </div></section>
);

const Missing = () => (
  <section className="text"><div className="wide"><h1>Nothing up here but snow</h1><p>This page does not exist, or it has moved.</p><p className="actions"><a className="btn" href={at('/')}>Go to the home page</a></p></div></section>
);

/** Eased wheel scrolling on computers. Phones keep their own, and people who ask for less motion get none. */
function useSmoothScroll() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    let lenis, snap, gone = false;
    Promise.all([import('lenis'), import('lenis/snap')]).then(([{ default: Lenis }, { default: Snap }]) => {
      if (gone) return;
      lenis = new Lenis({ autoRaf: true, lerp: 0.11, anchors: true });
      // the 3D stops settle in the middle of the screen when the visitor stops close to one
      snap = new Snap(lenis, { type: 'proximity', distanceThreshold: '22%', debounce: 260 });
      document.querySelectorAll('.stop').forEach((el) => snap.addElement(el, { align: ['center'] }));
    });
    return () => { gone = true; snap?.destroy(); lenis?.destroy(); };
  }, []);
}

/** True when the device draws 3D with its graphics chip. Without one it would stutter, so the painted picture stays. */
function canDraw3D() {
  if (new URLSearchParams(location.search).has('frame')) return true; // making the preview pictures
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  const name = gl?.getExtension('WEBGL_debug_renderer_info') && gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl && !/swiftshader|llvmpipe|basic render/i.test(name || '');
}

/** The mountain behind the home page. It loads after the words are on screen, when the browser has nothing else to do. */
function Mountain() {
  const canvas = useRef(null);
  useEffect(() => {
    if (navigator.connection?.saveData) return;
    const load = () => canDraw3D() && import('./scene.js').then((m) => m.start(canvas.current)).catch((e) => console.warn('3D scene is off:', e.message));
    const whenIdle = () => 'requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300);
    document.readyState === 'complete' ? whenIdle() : addEventListener('load', whenIdle, { once: true });
  }, []);
  return <canvas id="scene" ref={canvas} aria-hidden="true" />;
}

export function Site({ page, s, apps = [], app, year }) {
  const [interest, setInterest] = useState(app?.slug ?? ''), home = page === 'home';
  useSmoothScroll();
  const contact = <Contact s={s} apps={apps} interest={interest} setInterest={setInterest} />;
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#main">Skip to content</a>
      <Header s={s} apps={apps} home={home} />
      <main id="main">
        {home && <><Mountain /><Home s={s} apps={apps} ask={setInterest}>{contact}</Home></>}
        {page === 'product' && <><Product a={app} />{contact}</>}
        {page === 'privacy' && <Privacy s={s} />}
        {page === 'missing' && <Missing />}
      </main>
      <Footer s={s} year={year} />
    </MotionConfig>
  );
}
