import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BorderBeam } from '@/components/ui/border-beam';
import { Reveal } from '@/components/ui/reveal';
import { at } from './at.js';
import { tel } from './tel.js';

const post = async (data) => {
  const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!r.ok) throw Object.assign(new Error((await r.json()).error), { known: true });
};
const THANKS = 'Your message has reached us and we will be in touch.';

export function Contact({ s, apps, interest, setInterest }) {
  const [state, setState] = useState({ step: 'write' });
  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget, missing = [...form.elements].find((f) => f.required && !f.value.trim());
    if (missing) {
      setState({ step: 'write', error: missing.name === 'name' ? 'Please tell us your name.' : 'Please leave a phone number or email so we can answer.' });
      return missing.focus();
    }
    setState({ step: 'sending' });
    try {
      await post(Object.fromEntries(new FormData(form)));
      setInterest('');
      setState({ step: 'sent' });
    } catch (err) {
      setState({ step: 'write', error: err.known ? err.message : 'That did not send. Check your connection, or call us.' });
    }
  };
  const sending = state.step === 'sending';
  return (
    <section id="contact" className="contact mesh grain">
      <div className="wide two">
        <Reveal>
          <h2>Tell us about your project</h2>
          <p className="lead">Say it in your own words, in Nepali or English.</p>
          <ul className="ways">
            {s.phone && <li><span>Call</span><a href={tel(s.phone)}>{s.phone}</a></li>}
            {s.whatsapp && <li><span>WhatsApp</span><a href={`https://wa.me/${s.whatsapp}`} rel="noopener">Start a chat</a></li>}
            {s.email && <li><span>Email</span><a href={`mailto:${s.email}`}>{s.email}</a></li>}
            {s.address && <li><span>Office</span>{s.address}</li>}
          </ul>
        </Reveal>
        <Reveal className="form-card" delay={0.12}>
          <AnimatePresence mode="wait" initial={false}>
            {state.step === 'sent' ? (
              <motion.div key="sent" className="sent" role="status" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <svg viewBox="0 0 80 80" width="80" height="80" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <motion.path d="M8 62 32 26l12 16 8-10 20 30z" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} />
                  <motion.path d="m28 58 9 8 16-18" stroke="var(--teal)" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.7 }} />
                </svg>
                <h3>Thank you</h3><p>{THANKS}</p>
                <button className="btn plain" type="button" onClick={() => setState({ step: 'write' })}>Send another message</button>
              </motion.div>
            ) : (
              <motion.form key="form" id="contact-form" action="/api/contact" method="post" noValidate onSubmit={submit} exit={{ opacity: 0, y: -20 }}>
                <label htmlFor="c-name">Your name</label><input id="c-name" name="name" required maxLength="120" autoComplete="name" />
                <label htmlFor="c-company">Company <em>optional</em></label><input id="c-company" name="company" maxLength="160" autoComplete="organization" />
                <label htmlFor="c-contact">Phone or email</label><input id="c-contact" name="contact" required maxLength="200" />
                <label htmlFor="c-interest">What is it about?</label>
                <select id="c-interest" name="interest" value={interest} onChange={(e) => setInterest(e.target.value)}>
                  <option value="">Not sure yet</option><option value="New website">A new website</option><option value="Website makeover">A makeover of my website</option><option value="Custom software">Custom software or an app</option><option value="Care plan">A care plan</option>
                  {apps.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
                </select>
                <label htmlFor="c-message">Message <em>optional</em></label><textarea id="c-message" name="message" rows="4" maxLength="4000" />
                <div className="trap" aria-hidden="true"><label htmlFor="c-website">Leave this empty</label><input id="c-website" name="website" tabIndex="-1" autoComplete="off" /></div>
                <button className="btn" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
                <p className="form-status bad" role="status">{state.error}</p>
                <p className="small">We use this only to answer you. <a href={at('/privacy')}>Privacy</a></p>
              </motion.form>
            )}
          </AnimatePresence>
          <BorderBeam size={220} duration={9} borderWidth={3} />
        </Reveal>
      </div>
    </section>
  );
}
