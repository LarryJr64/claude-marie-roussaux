document.documentElement.classList.add('js');

// thumb tabs follow the chapter on screen
const spreads = [...document.querySelectorAll('.spread')];
const tabs = [...document.querySelectorAll('.tab')];
const mark = (ch) => tabs.forEach((t) => t.setAttribute('aria-current', String(t.dataset.ch === ch)));
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) mark(e.target.dataset.ch);
}, { rootMargin: '-45% 0px -45% 0px' });
spreads.forEach((s) => seen.observe(s));

// arrow keys turn the pages
const current = () => {
  const mid = innerHeight / 2;
  return spreads.findIndex((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; });
};
addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const i = current();
  const next = spreads[Math.max(0, Math.min(spreads.length - 1, (i < 0 ? 0 : i) + step))];
  next.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

// seven coaches: same app, different design
let lang = 'fr';
const apps = document.querySelector('.apps');
const screen = apps.querySelector('.phone-screen');
const FILES = { nina: 'summit', kenza: 'carbon', jade: 'aura', sam: 'confetti', iris: 'galerie', maya: 'satin', theo: 'sprint' };
Object.values(FILES).forEach((f) => { new Image().src = `img/app-${f}.webp`; });
apps.querySelectorAll('.coach').forEach((btn) => {
  btn.addEventListener('click', () => {
    apps.querySelectorAll('.coach').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    screen.classList.add('swap');
    setTimeout(() => {
      screen.src = `img/app-${FILES[btn.dataset.c]}.webp`;
      screen.alt = lang === 'en' ? `Home screen of ${btn.textContent}'s app` : `Écran d'accueil de l'app de ${btn.textContent}`;
      screen.classList.remove('swap');
    }, 200);
  });
});

// FR / EN: French is in the markup, English in data-en
const texts = [...document.querySelectorAll('[data-en]')];
texts.forEach((el) => { el.dataset.fr = el.textContent; });
const langBtn = document.querySelector('.lang');
const setLang = (l) => {
  lang = l;
  document.documentElement.lang = l;
  texts.forEach((el) => { el.textContent = l === 'en' ? el.dataset.en : el.dataset.fr; });
  langBtn.querySelector('.lang-on').textContent = l === 'en' ? 'EN' : 'FR';
  langBtn.querySelector('.lang-off').textContent = l === 'en' ? 'FR' : 'EN';
  langBtn.setAttribute('aria-label', l === 'en' ? 'Passer en français' : 'Switch to English');
  try { localStorage.setItem('lang', l); } catch (_) {}
};
langBtn.addEventListener('click', () => setLang(lang === 'fr' ? 'en' : 'fr'));
const saved = (() => { try { return localStorage.getItem('lang'); } catch (_) { return null; } })();
if (saved === 'en' || (!saved && !navigator.language.startsWith('fr'))) setLang('en');
