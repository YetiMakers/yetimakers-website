import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/** An image with a shimmering skeleton in its place until it has arrived. */
export function Picture({ className, alt = '', ...props }) {
  const img = useRef(null), [loading, setLoading] = useState(false);
  useEffect(() => { if (!img.current.complete) setLoading(true); }, []);
  const done = () => setLoading(false);
  return <motion.img ref={img} className={cn(loading && 'skeleton', className)} alt={alt} loading="lazy" decoding="async" onLoad={done} onError={done} {...props} />;
}
