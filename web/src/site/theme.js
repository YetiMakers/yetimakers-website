/** Changes the theme with a circle that opens from the button, and remembers it in a cookie so the server sends it next time. */
export function flipTheme(e) {
  const root = document.documentElement, dark = (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  const set = () => { root.dataset.theme = dark ? 'light' : 'dark'; document.cookie = `theme=${root.dataset.theme}; path=/; max-age=31536000; samesite=lax`; };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return set();
  const r = e?.currentTarget?.getBoundingClientRect?.(), x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : 0;
  root.dataset.flip = '';
  const change = document.startViewTransition(set);
  change.finished.finally(() => delete root.dataset.flip);
  change.ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'cubic-bezier(.16, 1, .3, 1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
}
