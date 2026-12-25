// Built on the shadcn/ui accordion (Radix). The answers stay in the page when closed, so search engines can read them.
import { Accordion as Radix } from 'radix-ui';

export const Accordion = ({ items }) => (
  <Radix.Root className="accordion" type="single" collapsible>
    {items.map((x) => (
      <Radix.Item key={x.title} value={x.title} className="accordion-item">
        <Radix.Header><Radix.Trigger>{x.title}<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 3v14M3 10h14" /></svg></Radix.Trigger></Radix.Header>
        <Radix.Content forceMount className="accordion-content"><div><p>{x.text}</p></div></Radix.Content>
      </Radix.Item>
    ))}
  </Radix.Root>
);
