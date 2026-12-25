// The command palette (Ctrl K or Cmd K). Built like the shadcn/ui command dialog, on cmdk. It loads when first opened.
import { Command } from 'cmdk';
import { at } from './at.js';
import { SAMPLES } from './Work.jsx';
import { tel } from './tel.js';

export default function Palette({ s, apps, menu, open, setOpen, flipTheme }) {
  const go = (href) => { setOpen(false); location.href = at(href); };
  const Item = ({ to, run, hint, children }) => <Command.Item onSelect={() => { if (run) { setOpen(false); run(); } else go(to); }}>{children}{hint && <small>{hint}</small>}</Command.Item>;
  return (
    <Command.Dialog open={open} onOpenChange={setOpen} label="Search this site" overlayClassName="palette-shade" contentClassName="palette">
      <Command.Input placeholder="Search projects, pages and contacts" />
      <Command.List data-lenis-prevent>
        <Command.Empty>Nothing matches that. Try “work” or “call”.</Command.Empty>
        <Command.Group heading="Go to">{menu.map(([id, name]) => <Item key={id} to={`/#${id}`}>{name}</Item>)}<Item to="/#contact">Talk to us</Item></Command.Group>
        <Command.Group heading="Work">
          {apps.map((a) => <Item key={a.slug} to={a.hasPage ? `/products/${a.slug}` : `/#${a.featured ? a.slug : 'work'}`} hint={a.category}>{a.name}</Item>)}
          {s.showSamples && SAMPLES.map(([id, name]) => <Item key={id} to={`/demos/${id}/`} hint="Sample">{name}</Item>)}
        </Command.Group>
        <Command.Group heading="Contact">
          {s.phone && <Item to={tel(s.phone)} hint={s.phone}>Call us</Item>}
          {s.whatsapp && <Item to={`https://wa.me/${s.whatsapp}`}>WhatsApp</Item>}
          {s.email && <Item to={`mailto:${s.email}`} hint={s.email}>Email us</Item>}
        </Command.Group>
        <Command.Group heading="Display"><Item run={flipTheme}>Switch between light and dark</Item></Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
