// Quick search in the admin (Ctrl K or Cmd K), on cmdk like the one on the website. It loads when first opened.
import { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { api, LEAD } from './api.js';
import { Icon } from './ui.jsx';

export default function Palette({ open, setOpen, links, go, flipTheme, signOut }) {
  const [found, setFound] = useState({ apps: [], leads: [] });
  useEffect(() => { if (open) Promise.all([api('GET', '/apps'), api('GET', '/leads?status=&q=')]).then(([apps, leads]) => setFound({ apps, leads: leads.slice(0, 60) }), () => {}); }, [open]);
  const Item = ({ icon, run, hint, value, children }) => <Command.Item value={value} onSelect={() => { setOpen(false); run(); }}><Icon name={icon} /><span>{children}</span>{hint && <small>{hint}</small>}</Command.Item>;
  return <Command.Dialog open={open} onOpenChange={setOpen} label="Search the admin" overlayClassName="palette-shade" contentClassName="palette">
    <Command.Input placeholder="Search pages, projects and enquiries" />
    <Command.List>
      <Command.Empty>Nothing matches that.</Command.Empty>
      <Command.Group heading="Go to">{links.map(([to, name, icon]) => <Item key={to} icon={icon} run={() => go(to)}>{name}</Item>)}</Command.Group>
      <Command.Group heading="Projects">{found.apps.map((a) => <Item key={a.id} icon="cube" value={`${a.name} project ${a.id}`} hint={a.category} run={() => go(`/admin/apps/${a.id}`)}>{a.name}</Item>)}<Item icon="plus" run={() => go('/admin/apps/new')}>Add a project</Item></Command.Group>
      {found.leads.length > 0 && <Command.Group heading="Enquiries">{found.leads.map((l) => <Item key={l.id} icon="inbox" value={`${l.name} ${l.company} ${l.contact} enquiry ${l.id}`} hint={LEAD[l.status]} run={() => go(`/admin/enquiries?open=${l.id}`)}>{l.name}{l.company && `, ${l.company}`}</Item>)}</Command.Group>}
      <Command.Group heading="More"><Item icon="out" run={() => open_('/')}>Open the website</Item><Item icon="theme" run={flipTheme}>Switch between light and dark</Item><Item icon="leave" run={signOut}>Sign out</Item></Command.Group>
    </Command.List>
  </Command.Dialog>;
}
const open_ = (url) => window.open(url, '_blank', 'noreferrer');
