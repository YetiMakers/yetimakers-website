// After Magic UI's "Bento Grid" (MIT, see LICENSE-magicui.md), listed on 21st.dev.
// The text is always readable here: nothing important waits for a hover.
import { cn } from '@/lib/utils';

export const BentoGrid = ({ className, ...props }) => <ul className={cn('bento', className)} {...props} />;

export const BentoCard = ({ name, description, picture, className, children }) => (
  <div className={cn('bento-card group', className)}>
    {picture && <div className="bento-pic" aria-hidden="true">{picture}</div>}
    <div className="bento-text"><h3>{name}</h3><p>{description}</p>{children}</div>
  </div>
);
