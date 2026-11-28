import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const { gsap, ScrollTrigger } = window;

/* Live screen: lock screen in the hero, diagnostic app while the phone is open */
function makeScreen() {
  const SC = 0.75;
  const c = document.createElement('canvas');
  c.width = 600 * SC; c.height = 1240 * SC;
  const g = c.getContext('2d');
  g.scale(SC, SC);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  // re-uploaded while scrolling: no mipmap regeneration on every upload
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.anisotropy = 1;
  let sig = '', lastDraw = 0;
  const steps = ['Diagnosi', 'Preventivo', 'Intervento', 'Collaudo'];
  const status = ['Scansione componenti…', 'Preventivo pronto · 2 guasti', 'Vetro e batteria…', 'Tutto OK · pronto al ritiro'];

  function wallpaper(dark) {
    const bg = g.createLinearGradient(0, 0, 600, 1240);
    if (dark) { bg.addColorStop(0, '#030712'); bg.addColorStop(1, '#0a1433'); }
    else { bg.addColorStop(0, '#071437'); bg.addColorStop(0.5, '#123a9c'); bg.addColorStop(1, '#3a1f86'); }
    g.fillStyle = bg; g.fillRect(0, 0, 600, 1240);
    if (!dark) for (let i = 0; i < 3; i++) {
      const r = g.createRadialGradient(150 + i * 170, 380 + i * 260, 0, 150 + i * 170, 380 + i * 260, 420);
      r.addColorStop(0, ['rgba(62,230,255,.55)', 'rgba(47,123,255,.5)', 'rgba(139,107,255,.5)'][i]);
      r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r; g.fillRect(0, 0, 600, 1240);
    }
  }
  function chrome() {
    g.fillStyle = 'rgba(255,255,255,.85)'; roundRect(g, 220, 1185, 160, 10, 5); g.fill();
    g.fillStyle = '#000'; roundRect(g, 225, 36, 150, 44, 22); g.fill();
  }
  function lock(now, healed) {
    wallpaper(false);
    g.fillStyle = 'rgba(255,255,255,.95)'; g.textAlign = 'center';
    g.font = '500 30px Inter, sans-serif';
    g.fillText(now.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), 300, 210);
    g.font = '600 190px "Space Grotesk", sans-serif';
    g.fillText(now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }), 300, 390);
    if (healed) {
      g.fillStyle = 'rgba(255,255,255,.12)'; roundRect(g, 60, 820, 480, 170, 40); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '600 34px "Space Grotesk", sans-serif';
      g.fillText('PoggioTech', 100, 885);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '400 26px Inter, sans-serif';
      g.fillText('Riparazione completata ✓', 100, 935);
      g.fillStyle = '#3dffa0'; g.beginPath(); g.arc(495, 875, 10, 0, Math.PI * 2); g.fill();
    }
    chrome();
  }
  function diag(p, step) {
    wallpaper(true);
    const accent = step === 3 ? '#3dffa0' : step === 1 || step === 2 ? '#ffb547' : '#3ee6ff';
    g.textAlign = 'left'; g.fillStyle = '#6aa8ff'; g.font = '500 24px "JetBrains Mono", monospace';
    g.fillText('POGGIOTECH · LAB', 60, 150);
    g.fillStyle = '#eef2ff'; g.font = '600 52px "Space Grotesk", sans-serif';
    g.fillText(steps[step], 60, 215);
    // ring
    const cx = 300, cy = 470, r = 165, pct = Math.round(p * 100);
    g.lineWidth = 22; g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    const grd = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grd.addColorStop(0, '#3ee6ff'); grd.addColorStop(0.5, '#2f7bff'); grd.addColorStop(1, step === 3 ? '#3dffa0' : '#8b6bff');
    g.strokeStyle = grd; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.01, p)); g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '600 110px "Space Grotesk", sans-serif';
    g.fillText(pct + '%', cx, cy + 38);
    g.fillStyle = accent; g.font = '500 24px "JetBrains Mono", monospace';
    g.fillText(status[step].toUpperCase(), cx, cy + 250);
    // checklist
    const items = ['Display', 'Batteria', 'Scheda logica', 'Connettori'];
    items.forEach((it, i) => {
      const y = 840 + i * 78;
      g.fillStyle = 'rgba(255,255,255,.06)'; roundRect(g, 60, y - 46, 480, 62, 18); g.fill();
      g.textAlign = 'left'; g.fillStyle = '#c9d3f0'; g.font = '500 28px Inter, sans-serif'; g.fillText(it, 92, y - 6);
      const bad = (it === 'Batteria' || it === 'Display') && (step === 1 || step === 2);
      const done = step === 3 || (step >= 1 && !bad) || (step === 0 && p > (i + 1) / 5);
      g.textAlign = 'right'; g.font = '600 28px "JetBrains Mono", monospace';
      g.fillStyle = bad ? '#ffb547' : done ? '#3dffa0' : '#5d6888';
      g.fillText(bad ? (step === 2 ? 'SOSTITUZ.' : 'GUASTO') : done ? 'OK ✓' : '…', 510, y - 6);
    });
    chrome();
  }
  return {
    tex,
    update(mode, p, step, healed = true) {
      const now = new Date();
      const pq = Math.round(p * 25) / 25; // 4% steps
      const key = mode === 'lock' ? 'l' + (healed ? 1 : 0) + now.getHours() + ':' + now.getMinutes() : 'd' + step + ':' + pq;
      if (key === sig) return;
      const ms = performance.now();
      const modeChange = sig[0] !== key[0] || sig.split(':')[0] !== key.split(':')[0];
      if (!modeChange && ms - lastDraw < 120) return; // at most ~8 uploads/s within a step
      sig = key; lastDraw = ms;
      mode === 'lock' ? lock(now, healed) : diag(pq, step);
      tex.needsUpdate = true;
    },
  };
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}


/* ---------- geometry helpers ---------- */
const W = 1.5, H = 3.1, R = 0.22;
function rrShape(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
function slab(w, h, d, r, mat) {
  const g = new THREE.ExtrudeGeometry(rrShape(w, h, r), { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 16 });
  g.center();
  return new THREE.Mesh(g, mat);
}
function outline(w = W + 0.06, h = H + 0.06, r = R + 0.02) {
  const outlineMat = new THREE.LineBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0, depthWrite: false });
  const pts = rrShape(w, h, r).getPoints(24).map((p) => new THREE.Vector3(p.x, p.y, 0));
  const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), outlineMat);
  // corner ticks for a "blueprint" feel
  const ticks = [];
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => {
    const x = sx * (w / 2 + 0.08), y = sy * (h / 2 + 0.08);
    ticks.push(x, y, 0, x - sx * 0.18, y, 0, x, y, 0, x, y - sy * 0.18, 0);
  });
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));
  l.add(new THREE.LineSegments(tg, outlineMat));
  return l;
}

/* ---------- premium look: studio lighting, glass glare, cracked glass ---------- */
function studioEnv() {
  // a dark photo studio with softboxes and strip lights: crisp, long reflections on metal and glass
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(24, 14, 24), new THREE.MeshBasicMaterial({ color: 0x070a12, side: THREE.BackSide })));
  const panel = (w, h, color, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(9, 3, 0xffffff, 3.4, [0, 6, 2]);       // overhead softbox
  panel(1.1, 10, 0xe4ecff, 2.6, [-8, 0, 3]);   // left strip
  panel(1.1, 10, 0xffffff, 2.2, [8, 0, -1]);   // right strip
  panel(5, 5, 0xffffff, 1.4, [0, 1, 10]);      // front fill: reflection on the screen glass
  panel(7, 2, 0x3ee6ff, 1.3, [-4, -5, -6]);    // cyan bounce
  panel(7, 2, 0x8b6bff, 1.3, [5, -4, -7]);     // violet bounce
  return s;
}
const SDF_RR = `float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const IMPACT = [0.66, 0.3]; // where the phone was hit (canvas space, 0..1 from top-left)
function crackTexture() {
  const Wc = 512, Hc = 1060, c = document.createElement('canvas'); c.width = Wc; c.height = Hc;
  const g = c.getContext('2d'), r = rng(7);
  const ix = IMPACT[0] * Wc, iy = IMPACT[1] * Hc;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const rays = [];
  const ray = (x, y, a, len, w, depth) => {
    const pts = [[x, y]];
    let d = 0;
    while (d < len) {
      const st = 14 + r() * 26; a += (r() - 0.5) * 0.5; d += st;
      x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push([x, y]);
      if (depth < 2 && r() < 0.07) ray(x, y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), (len - d) * (0.3 + r() * 0.4), w * 0.6, depth + 1);
    }
    // glint pass (wide, faint) then the sharp fracture line, tapering
    for (const [lw, al] of [[w * 3.6, 0.16], [w, 1]]) {
      for (let i = 1; i < pts.length; i++) {
        g.strokeStyle = `rgba(255,255,255,${al * (1 - i / pts.length * 0.55)})`;
        g.lineWidth = Math.max(0.6, lw * (1 - i / pts.length * 0.75));
        g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
      }
    }
    if (depth === 0) rays.push(pts);
  };
  const N = 14;
  for (let i = 0; i < N; i++) ray(ix, iy, (i / N) * Math.PI * 2 + r() * 0.3, 300 + r() * 820, 3.4, 0);
  // spider-web rings joining neighbouring rays
  [3, 6, 10].forEach((k) => {
    rays.forEach((a, i) => {
      const b = rays[(i + 1) % rays.length];
      if (!a[k] || !b[k] || r() < 0.25) return;
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(a[k][0], a[k][1]);
      g.quadraticCurveTo((a[k][0] + b[k][0]) / 2 + (r() - 0.5) * 12, (a[k][1] + b[k][1]) / 2 + (r() - 0.5) * 12, b[k][0], b[k][1]); g.stroke();
    });
  });
  // crushed glass at the impact point
  const core = g.createRadialGradient(ix, iy, 0, ix, iy, 46);
  core.addColorStop(0, 'rgba(255,255,255,.75)'); core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core; g.beginPath(); g.arc(ix, iy, 46, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2, d0 = r() * 34, d1 = d0 + 6 + r() * 16;
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(ix + Math.cos(a) * d0, iy + Math.sin(a) * d0); g.lineTo(ix + Math.cos(a) * d1, iy + Math.sin(a) * d1); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function makeCrack() {
  const w = W - 0.12, h = H - 0.12;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { map: { value: crackTexture() }, uGrow: { value: 0 }, uHeal: { value: 1 }, uImpact: { value: new THREE.Vector2(IMPACT[0], 1 - IMPACT[1]) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform float uGrow, uHeal; uniform vec2 uImpact;
      ${SDF_RR}
      void main(){
        vec2 p = (vUv - .5) * vec2(${w.toFixed(3)}, ${h.toFixed(3)});
        float inside = 1. - smoothstep(-.004, .004, sdRR(p, vec2(${(w / 2).toFixed(3)}, ${(h / 2).toFixed(3)}), ${(R - 0.06).toFixed(3)}));
        float a = texture2D(map, vUv).a;
        // the crack spreads out from the impact point…
        float r = length((vUv - uImpact) * vec2(${(w / h).toFixed(3)}, 1.));
        a *= 1. - smoothstep(uGrow * 1.05 - .06, uGrow * 1.05, r);
        // …and a line of light "re-glazes" the glass from top to bottom
        float line = 1.06 - uHeal * 1.12;
        a *= 1. - smoothstep(line - .012, line + .012, vUv.y);
        float act = step(.002, uHeal) * step(uHeal, .998) * step(.02, uGrow);
        float seam = exp(-abs(vUv.y - line) * 120.) * act;
        vec3 col = vec3(.93, .97, 1.) * a + vec3(.25, .92, 1.) * seam * 2.2;
        gl_FragColor = vec4(col, max(a * .88, seam) * inside);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.renderOrder = 3;
  return m;
}
function makeGlare() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uP: { value: 0.5 }, uO: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uP, uO;
      ${SDF_RR}
      void main(){
        vec2 p = (vUv - .5) * vec2(${W.toFixed(2)}, ${H.toFixed(2)});
        float d0 = sdRR(p, vec2(${(W / 2).toFixed(3)}, ${(H / 2).toFixed(3)}), ${R.toFixed(3)});
        float inside = 1. - smoothstep(-.003, .003, d0);
        float d = vUv.x * .9 + vUv.y * .5 - uP;
        float band = exp(-d * d * 70.) * .32 + exp(-pow(d - .16, 2.) * 500.) * .18;
        float rim = exp(d0 * 60.) * .22;               // bright polished edge of the glass
        gl_FragColor = vec4(vec3(.82, .92, 1.) * (band + rim) * inside * uO, 1.);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
  m.renderOrder = 4;
  return m;
}

/* ---------- materials ---------- */
const M = {
  chip: new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: 0.35, metalness: 0.7 }),
  shield: new THREE.MeshStandardMaterial({ color: 0xc9d2e3, roughness: 0.28, metalness: 1 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd9ad55, roughness: 0.22, metalness: 1 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xc77a3a, roughness: 0.35, metalness: 1 }),
  glow: new THREE.MeshStandardMaterial({ color: 0x2f7bff, emissive: 0x2f7bff, emissiveIntensity: 2.4 }),
  glowG: new THREE.MeshStandardMaterial({ color: 0x3dffa0, emissive: 0x3dffa0, emissiveIntensity: 2 }),
  flex: new THREE.MeshStandardMaterial({ color: 0xc8862e, roughness: 0.5, metalness: 0.3 }),
  lens: new THREE.MeshPhysicalMaterial({ color: 0x030306, roughness: 0, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0 }),
  lensRing: new THREE.MeshStandardMaterial({ color: 0xaab7cf, roughness: 0.18, metalness: 1 }),
  screw: new THREE.MeshStandardMaterial({ color: 0xe0e6f0, roughness: 0.2, metalness: 1 }),
};

function makeOLED(tex) {
  const g = new THREE.Group();
  g.add(slab(W - 0.06, H - 0.06, 0.02, R - 0.03, new THREE.MeshStandardMaterial({ color: 0x0a0b10, roughness: 0.6, metalness: 0.3 })));
  const am = document.createElement('canvas'); am.width = 280; am.height = 600;
  const ag = am.getContext('2d'); ag.fillStyle = '#000'; ag.fillRect(0, 0, 280, 600); ag.fillStyle = '#fff'; roundRect(ag, 0, 0, 280, 600, 34); ag.fill();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.12, H - 0.12),
    new THREE.MeshBasicMaterial({ map: tex, alphaMap: new THREE.CanvasTexture(am), transparent: true, toneMapped: false }));
  screen.position.z = 0.024; g.add(screen);
  // display flex cable hanging from the bottom
  const flex = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.008), M.flex);
  flex.position.set(0.25, -H / 2 + 0.42, -0.028); g.add(flex);
  return g;
}

function makeFrame() {
  const g = new THREE.Group();
  const s = rrShape(W + 0.04, H + 0.04, R + 0.01);
  s.holes.push(rrShape(W - 0.1, H - 0.1, R - 0.05));
  const ring = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 20 }),
    new THREE.MeshStandardMaterial({ color: 0xa9bbdb, metalness: 1, roughness: 0.18 }));
  ring.geometry.center(); g.add(ring);
  // inner midplate
  const plate = slab(W - 0.14, H - 0.14, 0.012, R - 0.06, new THREE.MeshStandardMaterial({ color: 0x6d7a92, metalness: 1, roughness: 0.45 }));
  g.add(plate);
  // buttons
  const btn = new THREE.MeshStandardMaterial({ color: 0xbac8e2, metalness: 1, roughness: 0.15 });
  [[W / 2 + 0.035, 0.75, 0.42], [-W / 2 - 0.035, 0.95, 0.22], [-W / 2 - 0.035, 0.55, 0.32], [-W / 2 - 0.035, 0.18, 0.32]].forEach(([x, y, h]) => {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, h, 4, 10), btn); b.position.set(x, y, 0); g.add(b);
  });
  // speaker grille + usb-c on bottom
  for (let i = 0; i < 6; i++) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 10), M.chip);
    h.position.set(-0.45 + i * 0.06, -H / 2 - 0.02, 0); g.add(h);
  }
  const usb = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 10), M.chip);
  usb.rotation.z = Math.PI / 2; usb.position.set(0, -H / 2 - 0.02, 0); g.add(usb);
  return g;
}

function makeBoard() {
  const g = new THREE.Group();
  // L-shaped logic board (top) + small sub-board (bottom)
  const top = new THREE.Shape();
  top.moveTo(-0.66, 0.15); top.lineTo(0.66, 0.15); top.lineTo(0.66, 1.42); top.quadraticCurveTo(0.66, 1.5, 0.58, 1.5);
  top.lineTo(-0.58, 1.5); top.quadraticCurveTo(-0.66, 1.5, -0.66, 1.42); top.lineTo(-0.66, 0.15);
  const camHole = new THREE.Path(); camHole.absarc(-0.36, 1.08, 0.3, 0, Math.PI * 2, true); top.holes.push(camHole);
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0c3b3a, roughness: 0.5, metalness: 0.35 });
  const pcb = new THREE.Mesh(new THREE.ExtrudeGeometry(top, { depth: 0.03, bevelEnabled: false, curveSegments: 24 }), pcbMat);
  pcb.position.z = -0.015; g.add(pcb);
  const sub = slab(1.1, 0.42, 0.03, 0.06, pcbMat); sub.position.set(0, -1.22, 0); g.add(sub);
  const add = (geo, mat, x, y, z = 0.03) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  // SoC under shield, RAM, PMIC, modem
  add(new THREE.BoxGeometry(0.5, 0.5, 0.05), M.shield, 0.18, 0.62, 0.04);
  add(new THREE.BoxGeometry(0.34, 0.34, 0.03), M.chip, 0.18, 0.62, 0.075);
  add(new THREE.BoxGeometry(0.28, 0.22, 0.05), M.shield, 0.36, 1.18, 0.04);
  add(new THREE.BoxGeometry(0.22, 0.2, 0.04), M.chip, -0.42, 0.42, 0.035);
  add(new THREE.BoxGeometry(0.16, 0.16, 0.03), M.gold, -0.15, 0.3, 0.03);
  for (let i = 0; i < 14; i++) add(new THREE.BoxGeometry(0.035, 0.02, 0.02), Math.random() > 0.5 ? M.copper : M.chip, -0.55 + Math.random() * 1.1, 0.22 + Math.random() * 1.2, 0.025);
  // connectors
  [[-0.5, 0.75], [0.5, 0.3], [-0.2, -1.22], [0.3, -1.22]].forEach(([x, y]) => add(new THREE.BoxGeometry(0.16, 0.07, 0.035), M.gold, x, y, 0.035));
  add(new THREE.SphereGeometry(0.025, 12, 12), M.glow, 0.52, 1.38, 0.04);
  add(new THREE.SphereGeometry(0.02, 12, 12), M.glowG, -0.55, 0.2, 0.04);
  // camera module (sits in the hole)
  const cams = [[-0.49, 1.21, 0.105], [-0.23, 0.95, 0.105], [-0.49, 0.95, 0.06]];
  cams.forEach(([x, y, r]) => {
    const body = add(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.14, 32), M.chip, x, y, -0.02); body.rotation.x = Math.PI / 2;
    const ring = add(new THREE.TorusGeometry(r + 0.01, 0.012, 8, 32), M.lensRing, x, y, -0.09);
    const lens = add(new THREE.CircleGeometry(r, 32), M.lens, x, y, -0.095); lens.rotation.y = Math.PI;
  });
  // flex cable linking boards
  add(new THREE.BoxGeometry(0.16, 1.15, 0.008), M.flex, 0.52, -0.5, 0.0);
  // traces
  const lineMat = new THREE.LineBasicMaterial({ color: 0x3ee6ff, transparent: true, opacity: 0.6 });
  for (let i = 0; i < 18; i++) {
    const pts = []; let x = (Math.random() - 0.5) * 1.1, y = 0.25 + Math.random() * 1.15;
    pts.push(new THREE.Vector3(x, y, 0.017));
    for (let k = 0; k < 3; k++) {
      Math.random() > 0.5 ? (x += (Math.random() - 0.5) * 0.5) : (y += (Math.random() - 0.5) * 0.5);
      x = THREE.MathUtils.clamp(x, -0.6, 0.6); y = THREE.MathUtils.clamp(y, 0.2, 1.45);
      pts.push(new THREE.Vector3(x, y, 0.017));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }
  return g;
}

function makeBattery() {
  const g = new THREE.Group();
  g.add(slab(1.12, 1.85, 0.07, 0.08, new THREE.MeshStandardMaterial({ color: 0x1b1e28, roughness: 0.35, metalness: 0.65 })));
  const c = document.createElement('canvas'); c.width = 256; c.height = 420;
  const x = c.getContext('2d');
  x.fillStyle = '#1b1e28'; x.fillRect(0, 0, 256, 420);
  x.strokeStyle = 'rgba(106,168,255,.35)'; x.lineWidth = 2; x.strokeRect(14, 14, 228, 392);
  x.fillStyle = '#eef2ff'; x.font = '600 34px "Space Grotesk"'; x.textAlign = 'center'; x.fillText('Li-ion', 128, 170);
  x.fillStyle = '#9aa6c7'; x.font = '18px "JetBrains Mono"'; x.fillText('3.85V · 17.1Wh', 128, 205); x.fillText('4450 mAh', 128, 232);
  x.strokeStyle = '#3dffa0'; x.lineWidth = 5; x.strokeRect(83, 270, 80, 34); x.fillStyle = '#3dffa0'; x.fillRect(165, 280, 6, 14); x.fillRect(89, 276, 64, 22);
  x.fillStyle = '#5d6888'; x.font = '13px "JetBrains Mono"'; x.fillText('POGGIOTECH · CERT. CE', 128, 370);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.2 }));
  label.position.z = 0.048; g.add(label);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.01), M.flex); tab.position.set(0.3, 0.98, 0.02); g.add(tab);
  return g;
}

function makeBack() {
  const g = new THREE.Group();
  g.add(slab(W, H, 0.035, R, new THREE.MeshPhysicalMaterial({ color: 0x1846b8, roughness: 0.16, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.7, iridescenceIOR: 1.45 })));
  const bump = slab(0.66, 0.66, 0.04, 0.16, new THREE.MeshPhysicalMaterial({ color: 0x0f2c78, roughness: 0.08, metalness: 0.4, clearcoat: 1 }));
  bump.position.set(-0.36, 1.08, -0.04); g.add(bump);
  [[-0.49, 1.21, 0.11], [-0.23, 0.95, 0.11], [-0.49, 0.95, 0.05]].forEach(([x, y, r]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 10, 40), M.lensRing); ring.position.set(x, y, -0.065); g.add(ring);
    const l = new THREE.Mesh(new THREE.CircleGeometry(r - 0.01, 32), M.lens); l.rotation.y = Math.PI; l.position.set(x, y, -0.062); g.add(l);
  });
  const flash = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), new THREE.MeshBasicMaterial({ color: 0xfff1c9 }));
  flash.rotation.y = Math.PI; flash.position.set(-0.22, 1.22, -0.062); g.add(flash);
  // logo
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '600 40px "Space Grotesk"'; x.textAlign = 'center'; x.fillText('poggiotech', 128, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  logo.rotation.y = Math.PI; logo.position.set(0, -0.2, -0.019); g.add(logo);
  return g;
}

/* ---------- detailed components for the orbit ---------- */
function labelTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function makeSatellites() {
  const parts = [];
  const add = (g, base = 1) => { g.userData.base = base; parts.push(g); return g; };
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };

  // CPU: substrate, gold pads on the sides, nickel heat-spreader with engraving
  {
    const g = new THREE.Group();
    g.add(slab(0.46, 0.46, 0.03, 0.03, new THREE.MeshStandardMaterial({ color: 0x1f6b4a, roughness: 0.5, metalness: 0.2 })));
    for (let i = 0; i < 9; i++) {
      const o = -0.18 + i * 0.045;
      g.add(box(0.025, 0.012, 0.005, M.gold, o, -0.215, 0.018), box(0.025, 0.012, 0.005, M.gold, o, 0.215, 0.018));
      g.add(box(0.012, 0.025, 0.005, M.gold, -0.215, o, 0.018), box(0.012, 0.025, 0.005, M.gold, 0.215, o, 0.018));
    }
    const lid = slab(0.32, 0.32, 0.03, 0.03, new THREE.MeshStandardMaterial({ color: 0x9aa4b4, metalness: 1, roughness: 0.32 }));
    lid.position.z = 0.03; g.add(lid);
    const eng = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshBasicMaterial({ transparent: true, map: labelTex(256, 256, (x, w) => {
      x.fillStyle = 'rgba(40,48,64,.75)'; x.font = '600 46px "Space Grotesk"'; x.textAlign = 'center'; x.fillText('PT-X1', w / 2, 120);
      x.font = '22px "JetBrains Mono"'; x.fillText('8-CORE · 5.2GHz', w / 2, 165);
    }) }));
    eng.position.z = 0.047; g.add(eng);
    add(g, 1.1);
  }
  // RAM stick: green PCB, 8 chips, gold edge contacts, notch
  {
    const g = new THREE.Group();
    g.add(slab(0.95, 0.24, 0.012, 0.015, new THREE.MeshStandardMaterial({ color: 0x0e5a3a, roughness: 0.45, metalness: 0.2 })));
    for (let i = 0; i < 8; i++) g.add(box(0.085, 0.11, 0.014, M.chip, -0.39 + i * 0.111, 0.025, 0.012));
    for (let i = 0; i < 30; i++) if (i !== 17) g.add(box(0.018, 0.04, 0.003, M.gold, -0.44 + i * 0.03, -0.1, 0.008));
    const heat = box(0.92, 0.13, 0.004, new THREE.MeshStandardMaterial({ color: 0x2b3550, metalness: 0.9, roughness: 0.3 }), 0, 0.04, 0.022); g.add(heat);
    add(g, 1.0);
  }
  // M.2 SSD: black PCB, controller + NAND, label, gold key contacts
  {
    const g = new THREE.Group();
    g.add(slab(0.8, 0.22, 0.012, 0.02, new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.4, metalness: 0.3 })));
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.18), new THREE.MeshStandardMaterial({ roughness: 0.6, map: labelTex(512, 150, (x, w, h) => {
      x.fillStyle = '#0d1020'; x.fillRect(0, 0, w, h); const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#3ee6ff'); gr.addColorStop(1, '#8b6bff');
      x.fillStyle = gr; x.fillRect(0, 0, 10, h); x.fillStyle = '#eef2ff'; x.font = '600 44px "Space Grotesk"'; x.fillText('NVMe 2TB', 34, 70);
      x.fillStyle = '#9aa6c7'; x.font = '24px "JetBrains Mono"'; x.fillText('PCIe 4.0 · 7000 MB/s', 34, 112);
    }) }));
    lab.position.set(0.04, 0, 0.018); g.add(lab);
    for (let i = 0; i < 9; i++) g.add(box(0.012, 0.03, 0.003, M.gold, -0.39, -0.08 + i * 0.02, 0.008));
    add(g, 1.0);
  }
  // SIM card with cut corner and contact plate
  {
    const g = new THREE.Group();
    const sh = new THREE.Shape(); sh.moveTo(-0.17, -0.25); sh.lineTo(0.17, -0.25); sh.lineTo(0.17, 0.18); sh.lineTo(0.1, 0.25); sh.lineTo(-0.17, 0.25); sh.lineTo(-0.17, -0.25);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2 }); geo.center();
    g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0x1d3f9e, roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 })));
    const chip = slab(0.18, 0.15, 0.004, 0.025, M.gold); chip.position.set(0, 0.02, 0.012); g.add(chip);
    const lines = new THREE.LineBasicMaterial({ color: 0x6b4f1c });
    [[-0.09, 0.02, 0.09, 0.02], [0, -0.055, 0, 0.095], [-0.09, -0.02, -0.02, -0.02], [0.02, 0.06, 0.09, 0.06]].forEach(([x1, y1, x2, y2]) => {
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, y1, 0.0145), new THREE.Vector3(x2, y2, 0.0145)]), lines));
    });
    add(g, 1.0);
  }
  // Camera module: housing + 2 lenses with rings
  {
    const g = new THREE.Group();
    g.add(slab(0.42, 0.24, 0.07, 0.05, M.chip));
    [-0.1, 0.1].forEach((x) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 10, 32), M.lensRing); ring.position.set(x, 0, 0.045); g.add(ring);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 32), M.lens); lens.position.set(x, 0, 0.042); g.add(lens);
      const glint = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), new THREE.MeshBasicMaterial({ color: 0x6aa8ff })); glint.position.set(x + 0.02, 0.02, 0.043); g.add(glint);
    });
    const flex = box(0.12, 0.25, 0.006, M.flex, 0.12, -0.2, -0.01); g.add(flex);
    add(g, 1.05);
  }
  // USB-C connector
  {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 6, 16), new THREE.MeshStandardMaterial({ color: 0xd9dfe9, metalness: 1, roughness: 0.18 }));
    shell.rotation.z = Math.PI / 2; shell.scale.set(1, 1, 0.45); g.add(shell);
    const tongue = box(0.2, 0.03, 0.02, M.chip, 0, 0, 0.012); g.add(tongue);
    const boot = slab(0.34, 0.16, 0.08, 0.06, new THREE.MeshStandardMaterial({ color: 0x1a1d27, roughness: 0.5 })); boot.position.x = -0.3; g.add(boot);
    add(g, 1.0);
  }
  // Electrolytic capacitor
  {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 28), new THREE.MeshStandardMaterial({ color: 0x1c3fa8, roughness: 0.35, metalness: 0.3 }));
    g.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.006, 28), M.shield); cap.position.y = 0.102; g.add(cap);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0705, 0.0705, 0.2, 28, 1, true, 0, 0.6), new THREE.MeshStandardMaterial({ color: 0xcfd8ea, roughness: 0.5 })); g.add(stripe);
    [-0.025, 0.025].forEach((x) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8), M.screw); leg.position.set(x, -0.17, 0); g.add(leg); });
    g.rotation.x = Math.PI / 2;
    const w = new THREE.Group(); w.add(g); add(w, 1.0);
  }
  // Phone battery (mini)
  {
    const g = new THREE.Group();
    g.add(slab(0.34, 0.56, 0.03, 0.04, new THREE.MeshStandardMaterial({ color: 0x1b1e28, roughness: 0.35, metalness: 0.6 })));
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.5), new THREE.MeshStandardMaterial({ roughness: 0.5, map: labelTex(160, 260, (x, w, h) => {
      x.fillStyle = '#1b1e28'; x.fillRect(0, 0, w, h); x.fillStyle = '#3dffa0'; x.fillRect(16, 16, 8, h - 32);
      x.fillStyle = '#eef2ff'; x.font = '600 30px "Space Grotesk"'; x.fillText('Li-ion', 36, 120); x.fillStyle = '#9aa6c7'; x.font = '16px "JetBrains Mono"'; x.fillText('4450mAh', 36, 150);
    }) }));
    lab.position.z = 0.022; g.add(lab);
    const tab = box(0.12, 0.08, 0.006, M.flex, 0.06, 0.31, 0.005); g.add(tab);
    add(g, 0.95);
  }
  // Two precision screws (Phillips head + thread)
  for (let k = 0; k < 2; k++) {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 24), M.screw); g.add(head);
    const slotMat = new THREE.MeshStandardMaterial({ color: 0x5a6274, metalness: 1, roughness: 0.4 });
    const s1 = box(0.1, 0.012, 0.016, slotMat, 0, 0.018, 0); s1.rotation.x = Math.PI / 2; g.add(s1);
    const s2 = s1.clone(); s2.rotation.z = Math.PI / 2; g.add(s2);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.2, 14), M.screw); shaft.position.y = -0.115; g.add(shaft);
    for (let i = 0; i < 6; i++) { const th = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.006, 6, 18), M.screw); th.rotation.x = Math.PI / 2; th.position.y = -0.04 - i * 0.03; g.add(th); }
    g.rotation.x = Math.PI / 2;
    const w = new THREE.Group(); w.add(g); add(w, 0.9);
  }
  return parts;
}

export function initScene(canvas, { reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // Render scale: capped (retina at 2x was 18ms/frame with bloom), then adapted to the device at runtime
  const PR_MAX = Math.min(devicePixelRatio, 1.25), PR_MIN = Math.min(devicePixelRatio, 0.7);
  let pr = PR_MAX;
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studioEnv(), 0.02).texture;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 10);

  /* Post-processing: bloom makes screens, chips and outlines glow */
  const lowPower = innerWidth < 700;
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pr);
  composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* Background aurora */
  const bgMat = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uScroll: { value: 0 }, uAspect: { value: innerWidth / innerHeight }, uFocus: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime, uScroll, uAspect, uFocus;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.02; a*=.5; } return v; }
      void main(){
        vec2 uv = vUv; uv.x *= uAspect;
        float t = uTime*.04;
        float n = fbm(uv*1.6 + vec2(t, -t*.7 + uScroll*.6));
        float n2 = fbm(uv*2.4 - vec2(t*.6, uScroll*.4) + n);
        vec3 base = vec3(0.012,0.018,0.045);
        float m = smoothstep(.45,.95,n2);
        vec3 col = base + vec3(0.10,0.30,0.95)*m*.35 + vec3(0.45,0.25,0.95)*smoothstep(.55,1.,n)*.22 + vec3(0.15,0.85,1.0)*pow(m,4.)*.18;
        // blueprint grid while the phone is open
        vec2 g = abs(fract(vec2(vUv.x*uAspect, vUv.y)*18.) - .5);
        float grid = (1. - smoothstep(.0, .03, min(g.x, g.y))) * uFocus * .06;
        col += vec3(.3,.7,1.) * grid;
        float vig = smoothstep(1.25,.2,length(vUv-.5)*1.6);
        gl_FragColor = vec4(col*vig, 1.);
      }`,
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bg.frustumCulled = false; bg.renderOrder = -1; scene.add(bg);

  /* Lights */
  scene.add(new THREE.AmbientLight(0x6a7cff, 0.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(3, 4, 5); scene.add(key);
  const rimA = new THREE.PointLight(0x3ee6ff, 30, 20); rimA.position.set(-4, 2, 2); scene.add(rimA);
  const rimB = new THREE.PointLight(0x8b6bff, 30, 20); rimB.position.set(4, -3, 1); scene.add(rimB);
  const mouseLight = new THREE.PointLight(0xbfe6ff, 9, 12, 1.2); mouseLight.position.set(0, 0, 5); scene.add(mouseLight);

  /* Phone */
  const pivot = new THREE.Group(); scene.add(pivot);
  const phone = new THREE.Group(); pivot.add(phone);

  const glass = slab(W, H, 0.03, R, new THREE.MeshPhysicalMaterial({ color: 0x5a7fc0, roughness: 0.02, metalness: 0, transmission: 0, transparent: true, opacity: 0.07, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false }));
  const island = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, 12), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  island.rotation.z = Math.PI / 2; island.position.set(0, H / 2 - 0.13, -0.02); glass.add(island);
  const crack = makeCrack(); crack.position.z = 0.028; glass.add(crack);
  const glare = makeGlare(); glare.position.z = 0.03; glass.add(glare);
  const crackS = { g: 1, h: reduced ? 1 : 0, ig: 1, ih: reduced ? 1 : 0 };

  // layer order: front → back
  const screenUI = makeScreen();
  screenUI.update('lock', 0, 0);
  const layers = [glass, makeOLED(screenUI.tex), makeFrame(), makeBoard(), makeBattery(), makeBack()];
  const baseZ = [0.105, 0.08, 0, -0.02, -0.055, -0.1];
  const spread = [2.3, 1.45, 0.45, -0.45, -1.35, -2.3];
  const diag = [[-0.36, 0.3], [-0.2, 0.18], [0, 0], [0.12, -0.1], [0.26, -0.22], [0.4, -0.34]];
  const outlines = layers.map((l, i) => { const o = outline(); o.position.z = -0.002; l.add(o); return o; });
  layers.forEach((l, i) => { l.position.z = baseZ[i]; phone.add(l); });

  // screws that fly out
  const screws = [];
  [[-0.6, 1.4], [0.6, 1.4], [-0.6, -1.4], [0.6, -1.4], [0.6, 0.1], [-0.6, 0.1], [0, -1.0], [0.1, 1.45]].forEach(([x, y]) => {
    const s = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.018, 16), M.screw);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 10), M.screw); shaft.position.y = -0.045;
    s.add(head, shaft); s.rotation.x = Math.PI / 2;
    s.userData.base = new THREE.Vector3(x, y, 0.03);
    s.userData.dir = new THREE.Vector3(x * 0.7, y * 0.25, 0.9 + Math.random() * 0.5);
    s.userData.spin = 4 + Math.random() * 6;
    s.position.copy(s.userData.base); phone.add(s); screws.push(s);
  });

  // connector guide lines through the stack (corners)
  const guideMat = new THREE.LineDashedMaterial({ color: 0x6aa8ff, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0 });
  const corners = [[-W / 2 + 0.12, H / 2 - 0.12], [W / 2 - 0.12, H / 2 - 0.12], [W / 2 - 0.12, -H / 2 + 0.12], [-W / 2 + 0.12, -H / 2 + 0.12]];
  const guides = corners.map(() => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(layers.length * 3), 3));
    const l = new THREE.Line(geo, guideMat); phone.add(l); return l;
  });

  // diagnostic scan plane
  const scanMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uO: { value: 0 }, uT: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uO, uT;
      void main(){ vec2 d = abs(vUv-.5)*2.; float edge = smoothstep(.9,1.,max(d.x,d.y));
        float lines = .5+.5*sin((vUv.y+uT*.3)*160.);
        float a = (edge*.9 + lines*.08 + .06) * uO * (1.-smoothstep(.98,1.,max(d.x,d.y)));
        gl_FragColor = vec4(vec3(.25,.85,1.), a); }`,
  });
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, H + 0.5), scanMat);
  phone.add(scan);

  /* Soft contact shadow + light pool under the floating phone */
  const radial = (stops) => labelTex(256, 256, (x, w, h) => { const r = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, c]) => r.addColorStop(o, c)); x.fillStyle = r; x.fillRect(0, 0, w, h); });
  const floor = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,.9)'], [0.35, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(62,160,255,.0)'], [0.42, 'rgba(62,190,255,.28)'], [0.6, 'rgba(110,107,255,.12)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  floor.add(pool, shadow); floor.rotation.x = -Math.PI / 2; floor.position.y = -H / 2 - 0.75;
  pivot.add(floor);

  /* Particles */
  const N = innerWidth < 700 ? 900 : 2200;
  const pos = new Float32Array(N * 3), sizes = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = 4 + Math.random() * 9, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7; pos[i * 3 + 2] = r * Math.cos(ph) - 4;
    sizes[i] = Math.random();
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aSize; uniform float uTime; uniform float uPR; varying float vA; varying float vB;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.);
        vB = clamp(abs(-mv.z - 10.) / 7., 0., 1.);            // distance from the focal plane (the phone)
        gl_PointSize = (1.5 + aSize*3.5) * uPR * (8. / -mv.z) * (1. + vB * 2.4);
        vA = .35 + .65*abs(sin(uTime*.8 + aSize*20.));
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; varying float vB; void main(){ float d = length(gl_PointCoord-.5); if(d>.5) discard;
        float soft = 1. - smoothstep(mix(.32, 0., vB), .5, d);  // out-of-focus points become soft discs
        gl_FragColor = vec4(mix(vec3(.4,.7,1.), vec3(.6,.95,1.), vA), soft * vA * mix(.8, .28, vB)); }`,
  });
  const points = new THREE.Points(pGeo, pMat); scene.add(points);

  /* Orbit rings */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x3e8bff, transparent: true, opacity: 0.25 });
  const rings = new THREE.Group();
  [2.4, 2.9].forEach((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 8, 180), ringMat);
    m.rotation.x = Math.PI / 2 + (i ? 0.3 : -0.2); m.rotation.y = i ? 0.4 : -0.3; rings.add(m);
  });
  pivot.add(rings);

  /* Real components riding the two orbit rings, evenly spaced like satellites */
  const sats = makeSatellites();
  const qParent = new THREE.Quaternion(), qWobble = new THREE.Quaternion(), eWobble = new THREE.Euler();
  const ringMeshes = rings.children;
  sats.forEach((part, i) => {
    const ring = ringMeshes[i % 2];
    const n = Math.ceil(sats.length / 2);
    part.userData.r = ring.geometry.parameters.radius;
    part.userData.a0 = (Math.floor(i / 2) / n) * Math.PI * 2 + (i % 2) * 0.5;
    part.userData.sp = i % 2 ? -0.09 : 0.07;
    part.userData.spin = 0.25 + (i % 3) * 0.12;
    ring.add(part);
    // tiny glowing node where the part is "docked" on the ring
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), M.glow);
    node.position.set(0, 0, 0); part.add(node);
  });

  /* Scroll-driven state: deterministic keyframes computed from section positions */
  const isMobile = () => innerWidth < 1020;
  const TAU = Math.PI * 2;
  const P = (m, d) => (isMobile() ? m : d);
  const poses = {
    hero: () => ({ x: P(0.9, 3.0), y: P(-1.3, -0.25), rx: 0.1, ry: -0.55, rz: 0.1, s: P(0.72, 0.88), explode: 0, ringO: 1 }),
    serv: () => ({ x: P(1.5, 3.6), y: P(1.8, 0.6), rx: 0.4, ry: TAU - 0.55, rz: -0.2, s: P(0.5, 0.7), explode: 0, ringO: 0.3 }),
    repIn: () => ({ x: P(0.05, 2.1), y: P(-1.45, -0.1), rx: 0.42, ry: TAU - 0.62, rz: 0.06, s: P(0.5, 0.92), explode: 0, ringO: 0 }),
    repOpen: () => ({ x: P(0.05, 2.1), y: P(-1.45, -0.1), rx: 0.36, ry: TAU - 0.8, rz: 0.06, s: P(0.5, 0.92), explode: 1, ringO: 0 }),
    repHold: () => ({ x: P(0.05, 2.1), y: P(-1.45, -0.1), rx: 0.34, ry: TAU - 0.92, rz: 0.06, s: P(0.5, 0.92), explode: 1, ringO: 0 }),
    cfg: () => ({ x: P(2.6, 7.2), y: P(2.6, 1.8), rx: 0.2, ry: TAU + 0.1, rz: 0.3, s: 0.4, explode: 0, ringO: 0 }),
    quote: () => ({ x: P(1.8, 4.2), y: 1.4, rx: 0.15, ry: TAU + 0.4, rz: 0.4, s: 0.55, explode: 0, ringO: 0.2 }),
    stage: () => {
      const el = document.getElementById('quoteStage');
      if (!el || isMobile() || !el.offsetWidth) return poses.quote();
      // place the phone in the middle of the sticky stage column, sized to it
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z, halfW = halfH * camera.aspect;
      const r = el.getBoundingClientRect(), stickTop = parseFloat(getComputedStyle(el).top) || innerHeight * 0.12;
      const cx = r.left + r.width / 2, cy = stickTop + r.height * 0.4;
      const s = Math.min((r.height * 0.5 / innerHeight) * 2 * halfH / H, (r.width * 0.55 / innerWidth) * 2 * halfW / H * 1.6);
      return { x: (cx / innerWidth * 2 - 1) * halfW, y: -(cy / innerHeight * 2 - 1) * halfH, rx: 0.18, ry: TAU - 0.5, rz: 0.08, s, explode: 0, ringO: 0 };
    },
    final: () => ({ x: P(1.3, 3.9), y: P(1.9, 1.0), rx: 0.1, ry: TAU * 2 - 0.5, rz: 0.1, s: P(0.45, 0.72), explode: 0, ringO: 1 }),
  };
  const top = (sel) => { const el = document.querySelector(sel); return el.getBoundingClientRect().top + scrollY; };
  let keys = [];
  const repRange = { a: 0, b: 1 }, stageRange = { a: 0, b: 1 };
  function buildKeys() {
    const vh = innerHeight;
    const serv = top('#servizi'), rep = top('#riparazioni'), repEl = document.getElementById('riparazioni');
    const repEnd = rep + repEl.offsetHeight - vh;
    const quote = top('#preventivo'), cont = top('#contatti');
    const quoteEnd = quote + document.getElementById('preventivo').offsetHeight;
    const cfg = top('#configuratore'), cfgEnd = cfg + document.getElementById('configuratore').offsetHeight;
    const span = repEnd - rep;
    repRange.a = rep; repRange.b = repEnd;
    stageRange.a = quote - vh * 0.35; stageRange.b = quoteEnd - vh * 0.6;
    keys = [
      [0, poses.hero()], [Math.max(1, serv - vh * 0.9), poses.hero()], [serv, poses.serv()],
      [rep - vh, poses.serv()], [rep, poses.repIn()],
      [rep + span * 0.45, poses.repOpen()], [rep + span * 0.85, poses.repHold()],
      [repEnd + vh * 0.55, poses.cfg()], [Math.max(repEnd + vh * 0.6, cfgEnd - vh * 0.7), poses.cfg()],
      [stageRange.a, poses.stage()], [stageRange.b, poses.stage()],
      [Math.max(stageRange.b + 1, quoteEnd), poses.quote()],
      [Math.max(quoteEnd + 2, cont - vh), poses.quote()], [Math.max(quoteEnd + 3, cont - vh * 0.1), poses.final()],
    ].sort((p, q) => p[0] - q[0]);
  }
  const target = {};
  function sample(y) {
    if (y <= keys[0][0]) return Object.assign(target, keys[0][1]);
    for (let i = 0; i < keys.length - 1; i++) {
      const [ya, a] = keys[i], [yb, b] = keys[i + 1];
      if (y <= yb) {
        let t = (y - ya) / Math.max(1, yb - ya); t = t * t * (3 - 2 * t);
        for (const k in a) target[k] = a[k] + (b[k] - a[k]) * t;
        return target;
      }
    }
    return Object.assign(target, keys[keys.length - 1][1]);
  }
  buildKeys();
  addEventListener('load', buildKeys);
  new ResizeObserver(() => buildKeys()).observe(document.body);
  const S = { ...poses.hero() };
  const intro = { s: 0.001, spin: -Math.PI * 1.5, asm: reduced ? 0 : 1 };

  const labels = [...document.querySelectorAll('.repair__labels .lbl')];
  const v = new THREE.Vector3();

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
  });

  /* Interactive teardown: drag to rotate the open phone, click/tap a part to inspect it */
  const repairEl = document.getElementById('riparazioni');
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const drag = { on: false, id: 0, x: 0, y: 0, lx: 0, ly: 0, moved: false, type: '' };
  const user = { ry: 0, rx: 0, try: 0, trx: 0 };
  let live = false, selected = -1, hover = -1, quoteFocus = -1, hoverPt = null;
  const selAmt = layers.map(() => 0);
  const blocked = (el) => el && el.closest && el.closest('.repair__copy, .part-card, .lbl, a, button, input, textarea, select, .nav, .mobile-menu');
  function pick(cx, cy) {
    ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(layers, true);
    for (const h of hits) {
      if (!h.object.isMesh) continue;
      let o = h.object; while (o && !layers.includes(o)) o = o.parent;
      if (o) return layers.indexOf(o);
    }
    return -1;
  }
  function setSelected(i, silent) {
    if (i === selected) return;
    selected = i;
    labels.forEach((l, k) => l.classList.toggle('is-sel', k === i));
    if (!silent) dispatchEvent(new CustomEvent('pt:select', { detail: { index: i } }));
  }
  addEventListener('pointerdown', (e) => {
    if (!live || e.button > 0 || blocked(e.target)) return;
    if (e.pointerType === 'mouse') e.preventDefault(); // no text selection while dragging
    Object.assign(drag, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, type: e.pointerType });
    repairEl.classList.add('is-dragging');
  });
  addEventListener('pointermove', (e) => {
    if (drag.on && e.pointerId === drag.id) {
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
      if (drag.moved) {
        user.try = THREE.MathUtils.clamp(user.try + (e.clientX - drag.lx) * 0.009, -1.5, 1.5);
        if (drag.type === 'mouse') user.trx = THREE.MathUtils.clamp(user.trx + (e.clientY - drag.ly) * 0.006, -0.6, 0.6);
      }
      drag.lx = e.clientX; drag.ly = e.clientY;
    } else if (live && e.pointerType === 'mouse') hoverPt = [e.clientX, e.clientY];
  });
  const endDrag = (e, cancel) => {
    if (!drag.on || (e && e.pointerId !== drag.id)) return;
    drag.on = false; repairEl.classList.remove('is-dragging');
    if (!cancel && !drag.moved && live) setSelected(pick(e.clientX, e.clientY));
  };
  addEventListener('pointerup', (e) => endDrag(e, false));
  addEventListener('pointercancel', (e) => endDrag(e, true));
  labels.forEach((lbl, i) => lbl.addEventListener('click', () => setSelected(selected === i ? -1 : i)));

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    bgMat.uniforms.uAspect.value = camera.aspect;
    composer.setSize(innerWidth, innerHeight);
    bloom.resolution.set(innerWidth / 2, innerHeight / 2);
  }
  addEventListener('resize', resize);
  const cOut = new THREE.Color(0x5fd8ff), cWarn = new THREE.Color(0xffb547), cOk = new THREE.Color(0x3dffa0), cSel = new THREE.Color(0xffffff), cTmp = new THREE.Color();
  const peek = { v: 0 };

  // QA hooks (used by the performance checks)
  window.__pt = { renderer, composer, bloom, sats, points, scene, screenUI, crack, crackS, layers, camera, get dpr() { return renderer.getPixelRatio(); }, setPR(v) { pr = v; renderer.setPixelRatio(v); composer.setPixelRatio(v); resize(); } };
  const clock = new THREE.Clock();
  let lastFrame = 0, frameAcc = 0, frameN = 0;
  let visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; lastFrame = 0; });
  function tick() {
    requestAnimationFrame(tick);
    if (!visible || window.__ptPause) return;
    const tStart = performance.now();
    const t = clock.getElapsedTime();
    // adaptive resolution: watch the average frame time and trade pixels for smoothness
    const now = performance.now();
    if (lastFrame) {
      const dt = now - lastFrame;
      if (dt < 250) { frameAcc += dt; frameN++; }
      if (frameN >= 90) {
        const avg = frameAcc / frameN; frameAcc = 0; frameN = 0;
        let next = pr;
        if (avg > 19 && pr > PR_MIN) next = Math.max(PR_MIN, pr - 0.15);
        else if (avg < 14 && pr < PR_MAX) next = Math.min(PR_MAX, pr + 0.1);
        if (next !== pr) { pr = next; renderer.setPixelRatio(pr); composer.setPixelRatio(pr); resize(); }
      }
    }
    lastFrame = now;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    sample(reduced ? 0 : scrollY);
    for (const k in target) S[k] += (target[k] - S[k]) * 0.075;
    const e = S.explode;
    const k = e * e * (3 - 2 * e);
    const calm = 1 - k * 0.7; // less mouse wobble while open
    const rp = THREE.MathUtils.clamp((scrollY - repRange.a) / Math.max(1, repRange.b - repRange.a), 0, 1);
    const step = Math.min(3, Math.floor(rp * 4));
    const inRepair = scrollY > repRange.a - innerHeight * 0.4 && scrollY < repRange.b + innerHeight * 0.3;
    const asm = Math.max(k, intro.asm);
    const ak = asm * asm * (3 - 2 * asm);
    // battery swap during "Intervento"
    const swap = step === 2 ? Math.sin(THREE.MathUtils.clamp(rp * 4 - 2, 0, 1) * Math.PI) * k : 0;

    // interactive mode once the phone is fully open in the repair section
    const nowLive = inRepair && k > 0.85;
    if (nowLive !== live) {
      live = nowLive; repairEl.classList.toggle('is-live', live);
      if (!live) { setSelected(-1); hover = -1; repairEl.classList.remove('is-hover'); }
    }
    if (!live) { user.try = 0; user.trx = 0; }
    user.ry += (user.try - user.ry) * 0.12; user.rx += (user.trx - user.rx) * 0.12;
    if (live && hoverPt && !drag.on) {
      const h = pick(hoverPt[0], hoverPt[1]); hoverPt = null;
      if (h !== hover) { hover = h; repairEl.classList.toggle('is-hover', h >= 0); }
    }
    // part highlighted from the quote form: the phone half-opens on the stage
    const inStage = !isMobile() && scrollY > stageRange.a - innerHeight * 0.2 && scrollY < stageRange.b + innerHeight * 0.3;
    const focus = live ? selected : inStage ? quoteFocus : -1;
    peek.v += ((inStage && quoteFocus >= 0 ? 0.62 : 0) - peek.v) * 0.07;
    const kL = Math.max(k, peek.v * peek.v * (3 - 2 * peek.v)); // drives the layer fan
    const akL = Math.max(ak, kL);

    // cracked glass: intro → heals; repair section → spreads on arrival, heals during "Intervento"; quote → shows if "schermo rotto"
    const vh = innerHeight;
    let cg = crackS.ig, ch = crackS.ih;
    if (scrollY > repRange.a - vh * 0.9 && scrollY < repRange.b + vh * 0.5) {
      cg = THREE.MathUtils.clamp((scrollY - (repRange.a - vh * 0.9)) / (vh * 0.7), 0, 1);
      ch = THREE.MathUtils.clamp((rp - 0.5) / 0.2, 0, 1);
    } else if (inStage) { cg = quoteFocus === 0 ? 1 : 0; ch = 0; }
    crackS.g += (cg - crackS.g) * 0.12; crackS.h += (ch - crackS.h) * 0.12;
    if (Math.abs(cg - crackS.g) < 0.002) crackS.g = cg;
    if (Math.abs(ch - crackS.h) < 0.002) crackS.h = ch;
    crack.material.uniforms.uGrow.value = crackS.g;
    crack.material.uniforms.uHeal.value = crackS.h;
    crack.visible = crackS.g > 0.01 && crackS.h < 0.999;
    screenUI.update(inRepair && k > 0.15 ? 'diag' : 'lock', step === 3 ? 1 : (rp * 4) % 1, step, crackS.ih > 0.98);

    // light follows the pointer: moving reflections on glass and metal
    mouseLight.position.set(mouse.x * 4.2, -mouse.y * 2.4, 5);
    mouseLight.intensity = reduced ? 0 : 9;
    const float = reduced ? 0 : Math.sin(t * 0.9) * 0.08 * calm;
    pivot.position.set(S.x + mouse.x * 0.15 * calm, S.y + float - mouse.y * 0.1 * calm, 0);
    pivot.scale.setScalar(S.s * intro.s);
    phone.rotation.set(S.rx + mouse.y * 0.12 * calm + user.rx, S.ry + intro.spin + mouse.x * 0.22 * calm + user.ry, S.rz);
    glare.material.uniforms.uP.value = 0.62 + Math.sin(phone.rotation.y) * 0.75 + Math.sin(phone.rotation.x) * 0.4 + mouse.x * 0.12;
    // floor shadow: only while the phone floats closed (hero/final), shrinks as it bobs up
    const fl = S.ringO * (1 - kL) * intro.s;
    floor.visible = fl > 0.02;
    shadow.material.opacity = 0.75 * fl; pool.material.opacity = 0.7 * fl;
    floor.scale.setScalar(1 - float * 1.6);
    ringMat.opacity = 0.25 * S.ringO;

    // layers: staggered so the stack opens like a fan
    const mob = isMobile() ? 0.8 : 1;
    layers.forEach((l, i) => {
      selAmt[i] += ((focus === i ? 1 : 0) - selAmt[i]) * 0.1;
      const local = THREE.MathUtils.clamp(akL * 1.25 - Math.abs(i - 2.5) * 0.05, 0, 1);
      const kk = local * local * (3 - 2 * local);
      l.position.set(diag[i][0] * kk * mob, diag[i][1] * kk * mob, baseZ[i] + spread[i] * kk * mob);
      l.rotation.y = Math.sin(t * 0.6 + i) * 0.03 * kk;
      l.rotation.z = 0;
      if (i === 4 && swap > 0) { l.position.y += 0.95 * swap * mob; l.position.x += 0.75 * swap * mob; l.rotation.z = -0.35 * swap; }
      // selected part pops out of the stack towards the viewer
      const sa = selAmt[i];
      if (sa > 0.001) {
        // open phone: towards the viewer; half-open on the quote stage: slides out of the stack sideways
        if (live) { l.position.z += 0.55 * sa * mob; l.position.x -= 0.25 * sa * mob; }
        else { l.position.x += 1.25 * sa; l.position.y += 0.15 * sa; l.position.z += 0.25 * sa; }
        l.rotation.y += Math.sin(t * 1.4) * 0.12 * sa;
      }
      l.scale.setScalar(1 + 0.06 * sa);
      // outline colour tells the story of each step
      const warn = !(focus >= 0) && inRepair && ((step === 1 || step === 2) && (i === 0 || i === 4));
      cTmp.copy(focus === i ? cSel : step === 3 && inRepair ? cOk : warn ? cWarn : cOut);
      const om = outlines[i].material;
      om.color.lerp(cTmp, 0.12);
      const base = focus >= 0 ? (focus === i ? 0.95 + 0.05 * Math.sin(t * 5) : 0.14) : warn ? 0.75 + 0.25 * Math.sin(t * 6) : 0.55;
      om.opacity = base * kL;
      outlines[i].traverse((o) => { if (o.material && o !== outlines[i]) o.material = om; });
    });
    glass.material.opacity = 0.07 + 0.1 * kL;

    screws.forEach((s, i) => {
      const d = s.userData;
      s.position.set(d.base.x + d.dir.x * akL * mob, d.base.y + d.dir.y * akL * mob, d.base.z + d.dir.z * akL * 2.2 * mob);
      s.rotation.y = akL * d.spin;
      s.visible = akL > 0.02;
    });

    guides.forEach((g, ci) => {
      const arr = g.geometry.attributes.position.array;
      layers.forEach((l, i) => { arr[i * 3] = l.position.x + corners[ci][0]; arr[i * 3 + 1] = l.position.y + corners[ci][1]; arr[i * 3 + 2] = l.position.z; });
      g.geometry.attributes.position.needsUpdate = true;
      g.computeLineDistances();
    });
    guideMat.opacity = 0.5 * kL * (focus >= 0 ? 0.4 : 1);

    // scan plane sweeps front→back through the open stack
    const sp = (t * 0.35) % 1;
    const zFront = layers[0].position.z + 0.2, zBack = layers[5].position.z - 0.2;
    scan.position.set(THREE.MathUtils.lerp(layers[0].position.x, layers[5].position.x, sp), THREE.MathUtils.lerp(layers[0].position.y, layers[5].position.y, sp), THREE.MathUtils.lerp(zFront, zBack, sp));
    scanMat.uniforms.uO.value = Math.max(0, k - 0.4) * 1.6 * Math.sin(sp * Math.PI) * (step === 0 ? 1 : 0.3);
    scanMat.uniforms.uT.value = t;

    // satellites: glide along their ring, slow self-spin, fade out while the phone is open
    const dv = S.ringO * (1 - k) * intro.s;
    sats.forEach((part) => {
      const d = part.userData;
      part.visible = dv > 0.02;
      if (!part.visible) return;
      const a = d.a0 + t * d.sp;
      part.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0);
      // face the camera (cancel the ring's rotation), then add a gentle showcase tilt
      part.parent.getWorldQuaternion(qParent).invert();
      qWobble.setFromEuler(eWobble.set(Math.sin(t * 0.5 + d.a0) * 0.45, Math.sin(t * d.spin + d.a0 * 2) * 0.7, Math.sin(t * 0.3 + d.a0) * 0.2));
      part.quaternion.copy(qParent).multiply(camera.quaternion).multiply(qWobble);
      part.scale.setScalar(d.base * (isMobile() ? 1.15 : 1.75) * Math.min(1, dv * 1.4));
    });
    rings.rotation.z = t * 0.04;

    points.rotation.y = t * 0.02 + mouse.x * 0.05;
    points.rotation.x = mouse.y * 0.03;
    pMat.uniforms.uTime.value = t;
    bgMat.uniforms.uTime.value = t;
    bgMat.uniforms.uScroll.value = scrollY / innerHeight;
    bgMat.uniforms.uFocus.value = Math.max(k, kL * 0.6);

    // labels anchored on each layer's top-left corner, line pointing to it
    const show = k > 0.6;
    labels.forEach((lbl, i) => {
      const l = layers[i];
      const top = i % 2 === 0;
      lbl.classList.toggle('is-bottom', !top);
      v.set(0, top ? H / 2 + 0.02 : -H / 2 - 0.02, 0);
      l.localToWorld(v);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * innerWidth;
      const y = (-v.y * 0.5 + 0.5) * innerHeight;
      lbl.style.transform = `translate(${x}px, ${y}px)`;
      lbl.style.opacity = show ? Math.min(1, (k - 0.6) * 3) * (selected >= 0 && selected !== i ? 0.45 : 1) : 0;
      const pe = show ? 'auto' : 'none';
      if (lbl.style.pointerEvents !== pe) lbl.style.pointerEvents = pe;
    });

    composer.render();
    if (window.__ptCost) window.__ptCost.push(performance.now() - tStart);
  }
  tick();

  return {
    intro() {
      gsap.to(intro, { s: 1, spin: 0, duration: 2.4, ease: 'expo.out' });
      gsap.to(intro, { asm: 0, duration: 2.2, delay: 0.25, ease: 'power3.inOut' });
      if (!reduced) gsap.to(crackS, { ih: 1, duration: 1.7, delay: 2.2, ease: 'power2.inOut' });
    },
    select(i) { setSelected(i, true); },
    focusPart(i) { quoteFocus = i; },
  };
}
