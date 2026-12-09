document.documentElement.classList.add('js');

// entrances: each section's parts arrive one after another, once
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    io.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('section, footer').forEach((sec) => {
  sec.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.setProperty('--d', `${i * 80}ms`);
    io.observe(el);
  });
});

// seven coaches: same app, different design
const apps = document.querySelector('.apps');
const screen = apps.querySelector('.phone-screen');
const FILES = { nina: 'summit', kenza: 'carbon', jade: 'aura', sam: 'confetti', iris: 'galerie', maya: 'satin', theo: 'sprint' };
Object.values(FILES).forEach((f) => { new Image().src = `img/app-${f}.webp`; });
apps.querySelectorAll('.coach').forEach((btn) => {
  btn.addEventListener('click', () => {
    const c = btn.dataset.c;
    apps.querySelectorAll('.coach').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    apps.dataset.coach = c;
    screen.classList.add('swap');
    setTimeout(() => {
      screen.src = `img/app-${FILES[c]}.webp`;
      screen.alt = (lang === 'en' ? `Home screen of ${btn.textContent}'s app` : `Écran d'accueil de l'app de ${btn.textContent}`);
      screen.classList.remove('swap');
    }, 220);
  });
});

// index filter
const rows = [...document.querySelectorAll('.rows tbody tr')];
document.querySelectorAll('.filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    const f = btn.dataset.f;
    document.querySelectorAll('.filter').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    rows.forEach((r) => {
      const show = f === 'all' || r.dataset.k.split(' ').includes(f);
      r.hidden = !show;
    });
  });
});

// FR / EN: French is in the markup, English in data-en
let lang = 'fr';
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
