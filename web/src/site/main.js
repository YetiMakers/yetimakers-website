import '@fontsource/poppins/400.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import './site.css';

// menu
const menu = document.querySelector('.menu'), nav = document.getElementById('nav');
const setMenu = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

// contact form
const form = document.getElementById('contact-form');
if (form) {
  const status = form.querySelector('.form-status'), button = form.querySelector('button');
  document.addEventListener('click', (e) => {
    const slug = e.target.closest?.('[data-interest]')?.dataset.interest;
    if (slug) form.elements.interest.value = slug;
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const missing = [...form.elements].find((f) => f.required && !f.value.trim());
    status.className = 'form-status';
    if (missing) {
      status.classList.add('bad');
      status.textContent = missing.name === 'name' ? 'Please tell us your name.' : 'Please leave a phone number or email so we can answer.';
      return missing.focus();
    }
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const body = await r.json();
      if (!r.ok) throw Object.assign(new Error(body.error), { known: true });
      form.reset();
      status.classList.add('good');
      status.textContent = 'Thank you. Your message has reached us and we will be in touch.';
    } catch (err) {
      status.classList.add('bad');
      status.textContent = err.known ? err.message : 'That did not send. Check your connection, or call us.';
    }
    button.disabled = false;
  });
}

// The 3D scene loads after the words are on screen. Without WebGL the painted picture stays.
const canvas = document.getElementById('scene');
if (canvas && !navigator.connection?.saveData) {
  const load = () => import('./scene.js').then((m) => m.start(canvas)).catch((e) => console.warn('3D scene is off:', e.message));
  'requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 200);
}
