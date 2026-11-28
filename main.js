import { initScene } from './scene.js';

const { gsap, ScrollTrigger, Lenis } = window;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);
const navEl = document.getElementById('nav');
gsap.set(navEl, { xPercent: -50 });
gsap.registerPlugin(ScrollTrigger);

/* ---------- Loader ---------- */
const bar = document.getElementById('loaderBar');
const pct = document.getElementById('loaderPct');
let prog = 0;
const setProg = (v) => {
  prog = Math.max(prog, v);
  bar.style.width = prog + '%';
  pct.textContent = String(Math.round(prog)).padStart(3, '0');
};
const fakeTick = setInterval(() => setProg(Math.min(prog + Math.random() * 12, 85)), 120);

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
}
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    lenis ? lenis.scrollTo(el, { offset: -20, duration: 1.4 }) : el.scrollIntoView({ behavior: 'smooth' });
  });
});

/* ---------- 3D scene ---------- */
let scene = null;
try {
  scene = initScene(document.getElementById('scene'), { reduced });
} catch (err) {
  console.warn('WebGL non disponibile', err);
  document.getElementById('scene').style.display = 'none';
}

/* ---------- Split words ---------- */
document.querySelectorAll('.split-words').forEach((el) => {
  el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
});

/* ---------- Intro ---------- */
function intro() {
  clearInterval(fakeTick);
  setProg(100);
  setTimeout(() => document.getElementById('loader').classList.add('is-done'), 350);
  const tl = gsap.timeline({ delay: 0.45, defaults: { ease: 'expo.out' } });
  tl.from('.hero__title .split', { yPercent: 110, duration: 1.5, stagger: 0.12 })
    .to('.hero .reveal-up', { opacity: 1, y: 0, duration: 1.2, stagger: 0.08 }, '-=1.1')
    .from(navEl, { yPercent: -150, opacity: 0, duration: 1.2 }, '-=1.2');
  if (scene) scene.intro();
}
Promise.all([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]).then(intro);

/* ---------- Scroll reveals ---------- */
gsap.utils.toArray('.split-words').forEach((el) => {
  gsap.from(el.querySelectorAll('.w > span'), {
    yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.035,
    scrollTrigger: { trigger: el, start: 'top 85%' },
  });
});
gsap.utils.toArray('.section .reveal-up, .card, .review, .quote, .facts > div, .hours, .map, .contact').forEach((el) => {
  gsap.fromTo(el, { opacity: 0, y: 40 }, {
    opacity: 1, y: 0, duration: 1.1, ease: 'expo.out',
    scrollTrigger: { trigger: el, start: 'top 90%', onEnter: () => el.classList.add('is-in') },
  });
});
gsap.from('.final__title .split', {
  yPercent: 100, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12,
  scrollTrigger: { trigger: '.final', start: 'top 70%' },
});

/* ---------- Counters ---------- */
document.querySelectorAll('.count').forEach((el) => {
  const to = parseFloat(el.dataset.to);
  const dec = parseInt(el.dataset.dec || '0', 10);
  const suf = el.dataset.suffix || '';
  const o = { v: 0 };
  ScrollTrigger.create({
    trigger: el, start: 'top 95%', once: true,
    onEnter: () => gsap.to(o, {
      v: to, duration: 2, ease: 'power3.out',
      onUpdate: () => { el.textContent = o.v.toLocaleString('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; },
    }),
  });
});

/* ---------- Repair steps (sync with 3D explode) ---------- */
const steps = [...document.querySelectorAll('.repair__steps li')];
ScrollTrigger.create({
  trigger: '.repair', start: 'top top', end: 'bottom bottom',
  onUpdate: (self) => {
    const i = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
  },
});

/* ---------- Nav hide/show ---------- */
let lastY = 0, navHidden = false;
ScrollTrigger.create({
  onUpdate: (self) => {
    const y = self.scroll();
    const hide = y > lastY && y > 300;
    if (hide !== navHidden) {
      navHidden = hide;
      gsap.to(navEl, { yPercent: hide ? -160 : 0, duration: 0.6, ease: 'expo.out', overwrite: 'auto' });
    }
    lastY = y;
  },
});

/* ---------- Mobile menu ---------- */
const burger = document.getElementById('burger');
const menu = document.getElementById('mobileMenu');
function closeMenu() { menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); }
burger.addEventListener('click', () => {
  const open = !menu.classList.contains('is-open');
  menu.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', String(open));
});

/* ---------- Cursor + magnetic + tilt ---------- */
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (fine && !reduced) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1,0.4)' });
    const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1,0.4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.3);
      my((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });

  document.querySelectorAll('.tilt').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3' });
    gsap.set(el, { transformPerspective: 1000 });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', px * 100 + '%');
      el.style.setProperty('--my', py * 100 + '%');
      rx((0.5 - py) * 8);
      ry((px - 0.5) * 10);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* ---------- Open now (Europe/Rome) ---------- */
function romeNow() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, min: parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10) };
}
function updateOpen() {
  const { day, min } = romeNow();
  const slots = day === 6 ? [[510, 750]] : [[510, 750], [900, 1140]];
  const open = day !== 0 && slots.some(([a, b]) => min >= a && min < b);
  const el = document.getElementById('openStatus');
  el.classList.toggle('is-open', open);
  let txt = open ? 'Aperto ora' : 'Chiuso ora';
  if (!open && day !== 0 && day !== 6 && min < 900 && min >= 750) txt = 'Riapre alle 15:00';
  else if (!open && day !== 0 && min < 510) txt = 'Apre alle 08:30';
  el.querySelector('span').textContent = txt;
  document.querySelectorAll('.hours li').forEach((li) => li.classList.toggle('is-today', +li.dataset.d === day));
}
updateOpen();
setInterval(updateOpen, 60000);

/* ---------- Quote → WhatsApp ---------- */
const form = document.getElementById('quoteForm');
const preview = document.getElementById('quotePreview');
const state = { device: 'Smartphone', issue: 'Schermo rotto' };
form.querySelectorAll('.seg').forEach((seg) => {
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    seg.querySelectorAll('button').forEach((x) => x.classList.toggle('is-on', x === b));
    state[seg.dataset.name] = b.dataset.v;
    buildMsg();
    updateEstimate();
  });
});
function buildMsg() {
  const f = new FormData(form);
  const name = (f.get('name') || '').trim();
  const model = (f.get('model') || '').trim();
  const notes = (f.get('notes') || '').trim();
  const msg = `Ciao PoggioTech${name ? ', sono ' + name : ''}! Vorrei un preventivo.\n• Dispositivo: ${state.device}${model ? ' (' + model + ')' : ''}\n• Problema: ${state.issue}${notes ? '\n• Dettagli: ' + notes : ''}`;
  preview.textContent = msg.replace(/\n/g, '  ');
  return msg;
}
form.addEventListener('input', buildMsg);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  window.open('https://wa.me/393500659203?text=' + encodeURIComponent(buildMsg()), '_blank', 'noopener');
});
buildMsg();

/* ---------- Estimate (example values) + highlight the part on the 3D phone ---------- */
const EST = {
  phone: {
    'Schermo rotto': ['1–3 ore', '€ 60–250', 'Sostituzione vetro/display con ricambio di qualità, test touch e luminosità.', 0, 'Vetro + display'],
    'Batteria': ['30–60 min', '€ 40–90', 'Nuova batteria certificata, controllo di carica e stato di salute.', 4, 'Batteria'],
    'Non si accende': ['24–48 ore', 'Dopo la diagnosi', 'Diagnosi su scheda logica, connettori e alimentazione prima di ogni intervento.', 3, 'Scheda logica'],
    'Lento / virus': ['In giornata', '€ 30–60', 'Pulizia, aggiornamenti e controllo app: il telefono torna reattivo.', 3, 'Software / memoria'],
    'Recupero dati': ['2–5 giorni', 'Su preventivo', 'Recupero di foto, chat e documenti, anche da dispositivi danneggiati.', 3, 'Memoria su scheda'],
    'Altro': ['Da valutare', 'Su preventivo', 'Raccontaci il problema: ti diciamo subito cosa si può fare.', -1, 'Da valutare'],
  },
  pc: {
    'Schermo rotto': ['2–5 giorni', '€ 90–250', 'Ordine e sostituzione del pannello originale o compatibile.'],
    'Batteria': ['1–3 giorni', '€ 60–130', 'Batteria nuova e calibrazione.'],
    'Non si accende': ['24–72 ore', 'Dopo la diagnosi', 'Test di alimentatore, scheda madre, RAM e disco.'],
    'Lento / virus': ['In giornata', '€ 40–80', 'Pulizia da virus, ottimizzazione; se serve, upgrade a SSD.'],
    'Recupero dati': ['2–5 giorni', 'Su preventivo', 'Copia sicura dei dati da dischi danneggiati.'],
    'Altro': ['Da valutare', 'Su preventivo', 'Portacelo in negozio o scrivici: lo guardiamo insieme.'],
  },
  printer: ['1–3 giorni', 'Su preventivo', 'Diagnosi, pulizia testine, sostituzione parti usurate e configurazione in rete.'],
};
const estEls = { time: document.querySelector('[data-est="time"]'), price: document.querySelector('[data-est="price"]'), what: document.querySelector('[data-est="what"]') };
const stageCap = document.getElementById('stageCap');
function updateEstimate() {
  const mobileish = state.device === 'Smartphone' || state.device === 'Tablet';
  const row = mobileish ? EST.phone[state.issue] : state.device === 'Stampante' ? EST.printer : EST.pc[state.issue];
  estEls.time.textContent = row[0]; estEls.price.textContent = row[1]; estEls.what.textContent = row[2];
  const part = mobileish ? row[3] : -1;
  stageCap.textContent = mobileish ? (part >= 0 ? 'Pezzo coinvolto · ' + row[4] : 'Da valutare in negozio') : 'Per ' + state.device.toLowerCase() + ': diagnosi al banco';
  if (scene) scene.focusPart(part);
}
updateEstimate();

/* ---------- Teardown: part card ---------- */
const PARTS = [
  { t: 'Vetro frontale', d: 'Protegge il display e trasmette il tocco. È il pezzo che si rompe più spesso dopo una caduta.', s: ['Crepe o schegge', 'Touch che non risponde in alcune zone', 'Tocchi “fantasma”'], time: 'Spesso in giornata', issue: 'Schermo rotto' },
  { t: 'Display OLED', d: 'Il pannello che crea l’immagine. Se è danneggiato il vetro può essere integro ma lo schermo no.', s: ['Righe o macchie colorate', 'Schermo nero ma il telefono suona', 'Luminosità che sfarfalla'], time: '1–3 ore', issue: 'Schermo rotto' },
  { t: 'Telaio', d: 'La struttura in metallo che tiene tutto insieme, con tasti, altoparlanti e porta di ricarica.', s: ['Tasti duri o che non scattano', 'Porta di ricarica che fa contatto', 'Audio basso o gracchiante'], time: '1–2 giorni', issue: 'Altro' },
  { t: 'Scheda logica', d: 'Il cervello del telefono: processore, memoria, rete. Qui serve una diagnosi accurata prima di intervenire.', s: ['Non si accende', 'Si riavvia da solo', 'Nessun segnale o Wi-Fi'], time: '24–48 ore di diagnosi', issue: 'Non si accende' },
  { t: 'Batteria', d: 'Dopo 2–3 anni perde capacità. Cambiarla è il modo più semplice per ridare vita al telefono.', s: ['Si scarica entro sera', 'Si spegne al 20–30%', 'Scocca che si solleva (batteria gonfia)'], time: '30–60 minuti', issue: 'Batteria' },
  { t: 'Scocca posteriore', d: 'Vetro o alluminio posteriore con le lenti delle fotocamere.', s: ['Vetro posteriore rotto', 'Lente della fotocamera crepata', 'Foto sfocate o con aloni'], time: '1–2 giorni', issue: 'Altro' },
];
const card = document.getElementById('partCard');
const cardEls = { n: card.querySelector('.part-card__n'), t: card.querySelector('.part-card__t'), d: card.querySelector('.part-card__d'), s: card.querySelector('.part-card__s'), time: card.querySelector('.part-card__time') };
let cardIdx = -1;
function showPart(i) {
  cardIdx = i;
  if (i < 0) { card.classList.remove('is-on'); setTimeout(() => { if (cardIdx < 0) card.hidden = true; }, 350); return; }
  const p = PARTS[i];
  cardEls.n.textContent = String(i + 1).padStart(2, '0') + ' / 06';
  cardEls.t.textContent = p.t; cardEls.d.textContent = p.d; cardEls.time.textContent = p.time;
  cardEls.s.replaceChildren(...p.s.map((x) => { const li = document.createElement('li'); li.textContent = x; return li; }));
  card.hidden = false;
  requestAnimationFrame(() => card.classList.add('is-on'));
}
addEventListener('pt:select', (e) => showPart(e.detail.index));
card.querySelector('.part-card__x').addEventListener('click', () => { showPart(-1); if (scene) scene.select(-1); });
card.querySelector('.part-card__cta').addEventListener('click', () => {
  const p = PARTS[cardIdx];
  const pick = (name, v) => form.querySelectorAll(`.seg[data-name="${name}"] button`).forEach((b) => { if (b.dataset.v === v) b.click(); });
  pick('device', 'Smartphone'); pick('issue', p.issue);
  form.elements.notes.value = 'Componente: ' + p.t;
  buildMsg();
  const el = document.getElementById('preventivo');
  lenis ? lenis.scrollTo(el, { offset: -20, duration: 1.6 }) : el.scrollIntoView({ behavior: 'smooth' });
});

/* ---------- PC configurator + 3D map (loaded when they get close) ---------- */
// Built while the page is idle (after the intro) so the one-off setup never lands in the middle of a scroll;
// if the visitor gets there first, they are built on approach.
function whenNear(el, fn) {
  if (!el) return;
  let done = false;
  const run = () => { if (done) return; done = true; io.disconnect(); fn(); };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) run(); }, { rootMargin: '900px 0px' });
  io.observe(el);
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  setTimeout(() => idle(run, { timeout: 3000 }), 4500);
}
whenNear(document.getElementById('configuratore'), () => import('./config3d.js').then((m) => m.initConfigurator(document.querySelector('.cfg'))).catch((err) => console.warn('Configuratore 3D non disponibile', err)));
const mapEl = document.getElementById('map3d');
whenNear(mapEl, () => import('./map3d.js').then((m) => m.initMap3D(mapEl)).catch((err) => { console.warn('Mappa 3D non disponibile', err); showRealMap(); }));
function showRealMap() {
  if (mapEl.querySelector('iframe')) return;
  const f = document.createElement('iframe');
  f.title = 'Mappa PoggioTech'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
  f.src = 'https://maps.google.com/maps?q=PoggioTech%2C%20Via%20Giacomo%20Matteotti%2049%2C%2046025%20Poggio%20Rusco%20MN&z=16&output=embed';
  mapEl.appendChild(f); mapEl.classList.add('is-real');
}
mapEl.querySelector('[data-act="real"]').addEventListener('click', (e) => {
  if (mapEl.classList.contains('is-real')) { mapEl.classList.remove('is-real'); mapEl.querySelector('iframe').remove(); e.currentTarget.textContent = 'Mappa Google'; }
  else { showRealMap(); e.currentTarget.textContent = 'Mappa 3D'; }
});

/* ---------- Repair tracker (demo data) ---------- */
const TRACK_STEPS = ['Ricevuto', 'Diagnosi', 'In riparazione', 'Collaudo', 'Pronto al ritiro'];
const DEMO = {
  'PT-1024': { device: 'iPhone 13', job: 'Sostituzione batteria', step: 2 },
  'PT-2048': { device: 'HP Pavilion 15', job: 'Pulizia + upgrade SSD', step: 4 },
  'PT-4096': { device: 'Samsung Galaxy S21', job: 'Sostituzione display', step: 1 },
};
const trackForm = document.getElementById('trackForm');
const trackRes = document.getElementById('trackResult');
const trackErr = document.getElementById('trackErr');
function lookup(raw) {
  const code = raw.trim().toUpperCase().replace(/^PT\s?-?\s?/, 'PT-');
  if (!/^PT-\d{4}$/.test(code)) return { code, err: 'Il numero è nel formato PT-1234: lo trovi sulla ricevuta.' };
  if (DEMO[code]) return { code, ...DEMO[code] };
  const n = parseInt(code.slice(3), 10);
  const devices = ['iPhone 12', 'Xiaomi Redmi Note 11', 'Lenovo IdeaPad 3', 'iPad 9', 'Samsung Galaxy A52', 'PC fisso'];
  const jobs = ['Sostituzione vetro', 'Sostituzione batteria', 'Diagnosi scheda', 'Pulizia e ottimizzazione', 'Porta di ricarica', 'Recupero dati'];
  return { code, device: devices[n % devices.length], job: jobs[(n >> 2) % jobs.length], step: n % 5 };
}
function renderTrack(raw) {
  const r = lookup(raw);
  trackErr.hidden = !r.err; trackRes.hidden = !!r.err;
  if (r.err) { trackErr.textContent = r.err; return; }
  trackForm.elements.code.value = r.code;
  const q = (k) => trackRes.querySelector(`[data-t="${k}"]`);
  q('device').textContent = r.device; q('job').textContent = r.job;
  const now = new Date();
  const fmt = (d) => d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
  const eta = new Date(now); eta.setDate(now.getDate() + Math.max(0, 3 - r.step));
  q('eta').textContent = r.step === 4 ? 'Pronto ora' : fmt(eta) + ', 18:00';
  q('steps').replaceChildren(...TRACK_STEPS.map((s, i) => {
    const li = document.createElement('li');
    li.className = i < r.step ? 'is-done' : i === r.step ? 'is-now' : '';
    const d = new Date(now); d.setDate(now.getDate() - (r.step - i));
    li.innerHTML = '<i></i><b></b><span class="mono"></span>';
    li.querySelector('b').textContent = s;
    li.querySelector('span').textContent = i <= r.step ? fmt(d) : 'in attesa';
    return li;
  }));
  q('wa').href = 'https://wa.me/393500659203?text=' + encodeURIComponent(`Ciao PoggioTech, vorrei info sulla riparazione ${r.code} (${r.device}).`);
  trackRes.classList.remove('is-in'); void trackRes.offsetWidth; trackRes.classList.add('is-in');
}
trackForm.addEventListener('submit', (e) => { e.preventDefault(); renderTrack(trackForm.elements.code.value); });
document.querySelectorAll('.track__demo button').forEach((b) => b.addEventListener('click', () => renderTrack(b.dataset.code)));

addEventListener('load', () => ScrollTrigger.refresh());
