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

addEventListener('load', () => ScrollTrigger.refresh());
