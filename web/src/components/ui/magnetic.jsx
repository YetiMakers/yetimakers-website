import { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

const SPRING = { stiffness: 220, damping: 16, mass: 0.4 };

/** Leans its content towards the mouse. Touch and keyboard users get the plain control. */
export function Magnetic({ children, pull = 0.28, className }) {
  const box = useRef(null), still = useReducedMotion();
  const x = useSpring(useMotionValue(0), SPRING), y = useSpring(useMotionValue(0), SPRING);
  const move = (e) => {
    if (still || e.pointerType !== 'mouse') return;
    const r = box.current.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * pull); y.set((e.clientY - r.top - r.height / 2) * pull);
  };
  const leave = () => { x.set(0); y.set(0); };
  return <span ref={box} className={className ?? 'inline-flex'} onPointerMove={move} onPointerLeave={leave}><motion.span className="inline-flex" style={{ x, y }}>{children}</motion.span></span>;
}
