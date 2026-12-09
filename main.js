document.documentElement.classList.add('js');

const root = document.documentElement;
const book = document.querySelector('.book');
const spreads = [...document.querySelectorAll('.spread')];
const tabs = [...document.querySelectorAll('.tab')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 901px) and (min-height: 560px)');
const chOrder = tabs.map((t) => t.dataset.ch);
const idx = (id) => spreads.findIndex((s) => s.id === id);

// folios and the contents' page numbers, like a printed book
let folio = 0;
const pageOf = {};
spreads.forEach((s) => {
  if (s.classList.contains('cover')) return;
  s.querySelectorAll(':scope > .page').forEach((p, i) => {
    folio += 1;
    if (i === 0) pageOf[s.id] = folio;
    const n = document.createElement('span');
    n.className = 'folio'; n.setAttribute('aria-hidden', 'true'); n.textContent = folio;
    p.append(n);
  });
});
document.querySelectorAll('.contents a').forEach((a) => {
  const n = document.createElement('span');
  n.className = 'contents-n'; n.textContent = pageOf[a.hash.slice(1)] || '';
  a.append(n);
});

// tabs show the chapter on screen; in the book, chapters already turned move to the left edge
const mark = (ch) => {
  const at = chOrder.indexOf(ch);
  tabs.forEach((t, i) => {
    t.setAttribute('aria-current', String(t.dataset.ch === ch));
    t.classList.toggle('past', at > -1 && i < at);
  });
};

let cur = 0;
let busy = false;
const bookMode = wide.matches;

// in the markup each spread already lists its left page first
if (bookMode) {
  root.classList.add('book-mode');
  book.prepend(document.querySelector('.tabs'));
  document.querySelector('#contact .page-text').append(document.querySelector('.imprint'));
  spreads.forEach((s, i) => {
    const pages = s.querySelectorAll(':scope > .page');
    if (i < spreads.length - 1) pages[1].append(corner('next', i));
    if (i > 0) pages[0].append(corner('prev', i));
  });
  open(Math.max(0, idx(location.hash.slice(1))));
} else {
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) mark(e.target.dataset.ch);
  }, { rootMargin: '-45% 0px -45% 0px' });
  spreads.forEach((s) => seen.observe(s));
}
wide.addEventListener('change', () => location.reload());
addEventListener('hashchange', () => { if (bookMode) { const i = idx(location.hash.slice(1)); goTo(i < 0 ? 0 : i); } });

function corner(dir, i) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = `corner corner-${dir}`;
  b.setAttribute('aria-label', dir === 'next' ? 'Page suivante' : 'Page précédente');
  b.addEventListener('click', () => goTo(i + (dir === 'next' ? 1 : -1)));
  return b;
}

function open(i) {
  spreads.forEach((s, j) => {
    s.classList.toggle('is-open', j === i);
    s.inert = j !== i;
  });
  cur = i;
  mark(spreads[i].dataset.ch);
  history.replaceState(null, '', i === 0 ? location.pathname : `#${spreads[i].id}`);
}

const sides = (s) => [...s.querySelectorAll(':scope > .page')];
const copy = (page) => {
  const c = page.cloneNode(true);
  c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  c.classList.remove('hold');
  c.setAttribute('aria-hidden', 'true');
  return c;
};

// one leaf turns: the page leaving on the front, the page arriving on the back
function turn(from, to, ms) {
  return new Promise((done) => {
    const fwd = to > from;
    const [aL, aR] = sides(spreads[from]), [bL, bR] = sides(spreads[to]);
    const under = document.createElement('div');
    under.className = 'under'; under.style[fwd ? 'left' : 'right'] = '0';
    under.append(copy(fwd ? aL : aR));
    const leaf = document.createElement('div');
    leaf.className = `leaf${fwd ? '' : ' leaf-back'}`;
    leaf.style.setProperty('--turn', `${ms}ms`);
    const front = document.createElement('div'); front.className = 'face recto'; front.append(copy(fwd ? aR : aL));
    const back = document.createElement('div'); back.className = 'face verso'; back.append(copy(fwd ? bL : bR));
    leaf.append(front, back);
    const held = fwd ? bL : bR;
    held.classList.add('hold');
    book.append(under, leaf);
    open(to);
    leaf.getBoundingClientRect(); // style is resolved, so the change below transitions
    leaf.style.transform = `rotateY(${fwd ? -180 : 180}deg)`;
    let finished = false;
    const end = () => {
      if (finished) return; finished = true;
      held.classList.remove('hold'); under.remove(); leaf.remove(); done();
    };
    leaf.addEventListener('transitionend', (e) => { if (e.target === leaf) end(); });
    setTimeout(end, ms + 150);
  });
}

async function goTo(target) {
  if (!bookMode) { spreads[target]?.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' }); return; }
  target = Math.max(0, Math.min(spreads.length - 1, target));
  if (busy || target === cur) return;
  busy = true;
  const steps = Math.abs(target - cur);
  const ms = reduce.matches ? 1 : steps > 1 ? 420 : 700;
  while (cur !== target) await turn(cur, cur + Math.sign(target - cur), ms);
  busy = false;
  const h = spreads[cur].querySelector('h1, h2');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}

// every in-book link turns pages instead of scrolling
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || !bookMode) return;
  const i = a.hash === '#top' ? 0 : idx(a.hash.slice(1));
  if (i < 0) return;
  e.preventDefault();
  goTo(i);
});

addEventListener('keydown', (e) => {
  if (!bookMode || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, textarea, .jar')) return;
  const step = { ArrowRight: 1, ArrowLeft: -1, PageDown: 1, PageUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  goTo(cur + step);
});

// wheel and trackpad: one page per gesture
let wheelSum = 0, wheelAt = 0;
addEventListener('wheel', (e) => {
  if (!bookMode) return;
  const now = performance.now();
  if (now - wheelAt > 260) wheelSum = 0;
  wheelAt = now;
  if (busy || Math.abs(wheelSum) > 1000) return;
  wheelSum += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (Math.abs(wheelSum) > 60) { const d = Math.sign(wheelSum); wheelSum = 9999 * d; goTo(cur + d); }
}, { passive: true });

// swipe on tablets
let sx = null;
book.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !e.target.closest('.jar')) sx = e.clientX; });
book.addEventListener('pointerup', (e) => {
  if (sx === null || !bookMode) return;
  const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 50) goTo(cur + (dx < 0 ? 1 : -1));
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
    }, 250);
  });
});

// the jar turns under the finger; it drifts slowly on its own until touched
const jar = document.querySelector('.jar');
if (jar) {
  const N = 48, img = jar.querySelector('.jar-img');
  const src = (i) => `img/bocal/f${String(i + 1).padStart(2, '0')}.webp`;
  let frame = 0, loaded = false, drag = null, idle = !reduce.matches;
  const show = (f) => { frame = ((Math.round(f) % N) + N) % N; img.src = src(frame); };
  const load = () => { if (loaded) return; loaded = true; for (let i = 0; i < N; i++) new Image().src = src(i); };
  if (!bookMode) new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }).observe(jar);
  jar.addEventListener('pointerdown', (e) => { load(); idle = false; drag = { x: e.clientX, f: frame }; jar.setPointerCapture(e.pointerId); e.stopPropagation(); });
  jar.addEventListener('pointermove', (e) => { if (drag) show(drag.f - (e.clientX - drag.x) / 9); });
  const stop = (e) => { drag = null; e.stopPropagation(); };
  jar.addEventListener('pointerup', stop);
  jar.addEventListener('pointercancel', stop);
  jar.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); idle = false; load(); show(frame + d * 2);
  });
  let last = 0;
  const drift = (t) => {
    if (!idle) return;
    const shown = bookMode ? jar.closest('.spread').classList.contains('is-open') : true;
    if (shown && bookMode) load();
    if (loaded && shown && t - last > 140) { last = t; show(frame + 1); }
    requestAnimationFrame(drift);
  };
  requestAnimationFrame(drift);
}

// FR / EN: French is in the markup, English in data-en
const texts = [...document.querySelectorAll('[data-en]')];
texts.forEach((el) => { el.dataset.fr = el.textContent; });
const labelled = [...document.querySelectorAll('[data-en-label]')];
labelled.forEach((el) => { el.dataset.frLabel = el.getAttribute('aria-label'); });
const langBtn = document.querySelector('.lang');
const setLang = (l) => {
  lang = l;
  root.lang = l;
  texts.forEach((el) => { el.textContent = l === 'en' ? el.dataset.en : el.dataset.fr; });
  labelled.forEach((el) => el.setAttribute('aria-label', l === 'en' ? el.dataset.enLabel : el.dataset.frLabel));
  langBtn.querySelector('.lang-on').textContent = l === 'en' ? 'EN' : 'FR';
  langBtn.querySelector('.lang-off').textContent = l === 'en' ? 'FR' : 'EN';
  langBtn.setAttribute('aria-label', l === 'en' ? 'Passer en français' : 'Switch to English');
  document.querySelectorAll('.corner').forEach((c) => {
    const next = c.classList.contains('corner-next');
    c.setAttribute('aria-label', l === 'en' ? (next ? 'Next page' : 'Previous page') : (next ? 'Page suivante' : 'Page précédente'));
  });
  try { localStorage.setItem('lang', l); } catch (_) {}
};
langBtn.addEventListener('click', () => setLang(lang === 'fr' ? 'en' : 'fr'));
const saved = (() => { try { return localStorage.getItem('lang'); } catch (_) { return null; } })();
if (saved === 'en' || (!saved && !navigator.language.startsWith('fr'))) setLang('en');
