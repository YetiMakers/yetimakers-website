// After Magic UI's "Interactive Hover Button" (MIT, see LICENSE-magicui.md), listed on 21st.dev.
// Changed to a link, in the shape and colours of the site's other buttons.
import { cn } from '@/lib/utils';

export const Arrow = () => <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9h12M10 4l5 5-5 5" /></svg>;

export const HoverLink = ({ children, className, ...props }) => (
  <a className={cn('hover-link group', className)} {...props}>
    <span className="flex items-center gap-3">
      <span aria-hidden="true" className="size-2 rounded-full bg-teal transition-transform duration-500 group-hover:scale-[100] group-focus-visible:scale-[100]" />
      <span className="relative transition duration-300 group-hover:translate-x-10 group-hover:opacity-0 group-focus-visible:translate-x-10 group-focus-visible:opacity-0">{children}</span>
    </span>
    <span aria-hidden="true" className="absolute inset-0 flex -translate-x-8 items-center justify-center gap-2 text-white opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">{children}<Arrow /></span>
  </a>
);
