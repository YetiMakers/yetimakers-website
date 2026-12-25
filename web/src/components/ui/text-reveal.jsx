// After Magic UI's "Text Reveal" (MIT, see LICENSE-magicui.md), listed on 21st.dev.
// Each word lights up as the visitor scrolls. The pale words stay readable, and screen readers get one plain sentence.
import { useRef } from 'react';
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from 'motion/react';

function Word({ children, progress, range }) {
  const color = useTransform(progress, range, [0, 100]);
  const mixed = useMotionTemplate`color-mix(in srgb, var(--text) ${color}%, var(--faint))`;
  return <motion.span style={{ color: mixed }}>{children}</motion.span>;
}

export function TextReveal({ children, className }) {
  const box = useRef(null), { scrollYProgress } = useScroll({ target: box, offset: ['start 0.9', 'end 0.45'] });
  const still = useReducedMotion(), words = children.split(' ');
  if (still) return <p className={className} ref={box}>{children}</p>;
  return (
    <p className={className} ref={box}>
      {words.map((w, i) => <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>{w}{i < words.length - 1 ? ' ' : ''}</Word>)}
    </p>
  );
}
