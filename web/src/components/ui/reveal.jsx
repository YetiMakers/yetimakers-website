// After Magic UI's "Blur Fade" (MIT, see LICENSE-magicui.md), listed on 21st.dev.
// The original hides content until JavaScript runs. This one sends it visible and only hides what is
// still below the screen once the page is running, so slow phones and search engines always get the words.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const FROM = { up: { y: 36 }, left: { x: -56 }, right: { x: 56 }, rise: { y: 160 } };

export function Reveal({ as = 'div', from = 'up', delay = 0, blur = 6, duration = 0.65, ...props }) {
  const ref = useRef(null), seen = useInView(ref, { once: true, margin: '0px 0px -70px' });
  const [waiting, setWaiting] = useState(false), still = useReducedMotion();
  useBeforePaint(() => {
    if (!still && ref.current.getBoundingClientRect().top > innerHeight * 0.9) setWaiting(true);
  }, []);
  const Tag = motion[as], hide = waiting && !seen;
  return <Tag ref={ref} data-reveal="" initial={false} animate={hide ? 'hidden' : 'shown'} {...props} variants={{
    hidden: { opacity: 0, filter: `blur(${blur}px)`, ...FROM[from], transition: { duration: 0 } },
    shown: { opacity: 1, filter: 'blur(0px)', x: 0, y: 0, transition: { duration, delay, ease: [0.16, 1, 0.3, 1] }, transitionEnd: { filter: 'none' } },
  }} />;
}
