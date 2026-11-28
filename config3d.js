/* 3D gaming-PC configurator: pick parts, watch them get installed in the case, send the build on WhatsApp */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const { gsap } = window;

export const OPTIONS = {
  cpu: [
    { label: '6 core', sub: 'Gaming 1080p, studio' },
    { label: '8 core', sub: 'Gaming + streaming' },
    { label: '12+ core', sub: 'Editing, 3D, rendering' },
  ],
  gpu: [
    { label: 'Classe 1080p', sub: '2 ventole', fans: 2, len: 1.12, thick: 0.15 },
    { label: 'Classe 1440p', sub: '3 ventole', fans: 3, len: 1.36, thick: 0.2 },
    { label: 'Classe 4K', sub: '3 ventole, 3,5 slot', fans: 3, len: 1.52, thick: 0.27 },
  ],
  ram: [{ label: '16 GB', sticks: 2 }, { label: '32 GB', sticks: 2 }, { label: '64 GB', sticks: 4 }],
  ssd: [{ label: '1 TB' }, { label: '2 TB' }, { label: '4 TB' }],
  cool: [{ label: 'Aria' }, { label: 'Liquido 240' }, { label: 'Liquido 360' }],
  led: [
    { label: 'Ciano', c: 0x3ee6ff }, { label: 'Viola', c: 0x8b6bff }, { label: 'Rosso', c: 0xff3b5c },
    { label: 'Verde', c: 0x3dffa0 }, { label: 'Bianco', c: 0xe8f0ff }, { label: 'Spento', c: 0x000000 },
  ],
};
const NAMES = { cpu: 'Processore', gpu: 'Scheda video', ram: 'RAM', ssd: 'SSD NVMe', cool: 'Raffreddamento', led: 'LED' };

/* ---------- small helpers ---------- */
const rb = (w, h, d, r, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const bx = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function initConfigurator(root) {
  const canvas = root.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  /* ---------- materials ---------- */
  const M = {
    case: new THREE.MeshStandardMaterial({ color: 0x0d1018, metalness: 0.7, roughness: 0.38 }),
    caseEdge: new THREE.MeshStandardMaterial({ color: 0x1b2130, metalness: 0.9, roughness: 0.25 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x8fb4ff, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }),
    pcb: new THREE.MeshStandardMaterial({ color: 0x12151d, roughness: 0.55, metalness: 0.4 }),
    sink: new THREE.MeshStandardMaterial({ color: 0x2a303e, metalness: 1, roughness: 0.3 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xb8c3d6, metalness: 1, roughness: 0.22 }),
    black: new THREE.MeshStandardMaterial({ color: 0x07080c, metalness: 0.5, roughness: 0.45 }),
    shroud: new THREE.MeshStandardMaterial({ color: 0x1a1e29, metalness: 0.8, roughness: 0.3 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc77a3a, metalness: 1, roughness: 0.25 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd9ad55, metalness: 1, roughness: 0.25 }),
    blade: new THREE.MeshStandardMaterial({ color: 0x0f1118, metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide }),
    sleeve: new THREE.MeshStandardMaterial({ color: 0x151925, roughness: 0.7, metalness: 0.1 }),
    led: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x3ee6ff, emissiveIntensity: 2.6, toneMapped: false }),
  };

  /* ---------- the case (front faces +x, tempered glass faces +z) ---------- */
  const pc = new THREE.Group(); scene.add(pc);
  const CW = 2.2, CH = 2.4, CD = 1.05;
  const shell = new THREE.Group(); pc.add(shell);
  const back = bx(CW, CH, 0.04, M.case); back.position.z = -CD / 2; shell.add(back);
  const meshTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#0b0e15'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2636';
    for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 ? 5 : 0; x < w; x += 10) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  });
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping; meshTex.repeat.set(3, 3);
  const meshMat = new THREE.MeshStandardMaterial({ map: meshTex, metalness: 0.6, roughness: 0.5 });
  const top = bx(CW, 0.04, CD, meshMat); top.position.y = CH / 2; shell.add(top);
  const bottom = bx(CW, 0.04, CD, M.case); bottom.position.y = -CH / 2; shell.add(bottom);
  const front = bx(0.05, CH, CD, meshMat); front.position.x = CW / 2; shell.add(front);
  const rear = bx(0.04, CH, CD, M.case); rear.position.x = -CW / 2; shell.add(rear);
  // glass panel with a thin metal frame
  const glass = bx(CW - 0.04, CH - 0.04, 0.02, M.glass); glass.position.z = CD / 2; glass.renderOrder = 5; shell.add(glass);
  [[CW, 0.03, 0, CH / 2], [CW, 0.03, 0, -CH / 2], [0.03, CH, CW / 2, 0], [0.03, CH, -CW / 2, 0]].forEach(([w, h, x, y]) => {
    const e = bx(w, h, 0.03, M.caseEdge); e.position.set(x, y, CD / 2); shell.add(e);
  });
  // feet
  [[-0.8, 0.35], [0.8, 0.35], [-0.8, -0.35], [0.8, -0.35]].forEach(([x, z]) => { const f = rb(0.22, 0.06, 0.12, 0.02, M.black); f.position.set(x, -CH / 2 - 0.05, z); shell.add(f); });
  // PSU shroud with a lit logo
  const shroudTex = canvasTex(512, 96, (g, w, h) => {
    g.fillStyle = '#141824'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9d4ee'; g.font = '600 40px "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.fillText('POGGIOTECH', w / 2, 60);
    g.fillStyle = '#3d4660'; g.font = '16px "JetBrains Mono", monospace'; g.fillText('ASSEMBLATO E TESTATO IN NEGOZIO', w / 2, 84);
  });
  const shroud = bx(CW - 0.1, 0.42, CD - 0.08, M.shroud); shroud.position.set(0, -CH / 2 + 0.23, -0.02); pc.add(shroud);
  const shroudFace = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.22), new THREE.MeshStandardMaterial({ map: shroudTex, metalness: 0.4, roughness: 0.5 }));
  shroudFace.position.set(0.15, -CH / 2 + 0.23, CD / 2 - 0.059); pc.add(shroudFace);

  /* ---------- motherboard ---------- */
  const mbTex = canvasTex(512, 600, (g, w, h) => {
    g.fillStyle = '#10131b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(80,120,190,.18)'; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { Math.random() > 0.5 ? (x += (Math.random() - 0.5) * 140) : (y += (Math.random() - 0.5) * 140); g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(200,215,240,.35)'; g.font = '14px "JetBrains Mono", monospace'; g.fillText('PT-Z790 · ATX', 300, 560);
  });
  const mb = new THREE.Group(); mb.position.set(-0.2, 0.25, -CD / 2 + 0.04); pc.add(mb);
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.65, 0.03), [M.pcb, M.pcb, M.pcb, M.pcb, new THREE.MeshStandardMaterial({ map: mbTex, roughness: 0.6, metalness: 0.3 }), M.pcb]);
  mb.add(board);
  const vrm1 = rb(0.62, 0.16, 0.12, 0.02, M.sink); vrm1.position.set(-0.22, 0.68, 0.07); mb.add(vrm1);
  const vrm2 = rb(0.16, 0.6, 0.12, 0.02, M.sink); vrm2.position.set(-0.62, 0.36, 0.07); mb.add(vrm2);
  const io = rb(0.2, 0.5, 0.18, 0.03, M.shroud); io.position.set(-0.62, 0.42, 0.12); mb.add(io);
  const chipset = rb(0.36, 0.3, 0.06, 0.02, M.sink); chipset.position.set(0.32, -0.45, 0.04); mb.add(chipset);
  const socket = bx(0.32, 0.32, 0.03, M.alu); socket.position.set(-0.15, 0.3, 0.03); mb.add(socket);
  // RAM slots
  for (let i = 0; i < 4; i++) { const sl = bx(0.03, 0.62, 0.03, M.black); sl.position.set(0.25 + i * 0.07, 0.28, 0.03); mb.add(sl); }
  // PCIe slot + M.2 slot
  const pcie = bx(0.95, 0.04, 0.03, M.alu); pcie.position.set(-0.1, -0.18, 0.03); mb.add(pcie);
  // 24-pin cable sleeve sweeping in from the shroud
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.75, -1.0, -0.2), new THREE.Vector3(0.8, -0.4, 0.05), new THREE.Vector3(0.62, 0.1, -0.35), new THREE.Vector3(0.55, 0.3, -0.45),
  ]), 40, 0.05, 10, false), M.sleeve);
  pc.add(cable);

  /* ---------- reusable fan ---------- */
  const fans = [];
  function fan(size = 0.36, ring = true) {
    const g = new THREE.Group();
    const frame = rb(size, size, 0.07, 0.03, M.black); g.add(frame);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(size * 0.46, 40), new THREE.MeshBasicMaterial({ color: 0x020305 }));
    hole.position.z = 0.036; g.add(hole);
    const rotor = new THREE.Group(); rotor.position.z = 0.04; g.add(rotor);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.14, size * 0.14, 0.03, 24), M.black); hub.rotation.x = Math.PI / 2; rotor.add(hub);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.32, size * 0.13), M.blade);
      const a = (i / 7) * Math.PI * 2;
      b.position.set(Math.cos(a) * size * 0.27, Math.sin(a) * size * 0.27, 0); b.rotation.set(0.5, 0, a + 0.4); rotor.add(b);
    }
    if (ring) { const r = new THREE.Mesh(new THREE.TorusGeometry(size * 0.46, 0.012, 8, 48), M.led); r.position.z = 0.04; g.add(r); }
    g.userData.rotor = rotor; fans.push(g);
    return g;
  }
  // front intake ×3 (behind the mesh, facing into the case) + rear exhaust
  for (let i = 0; i < 3; i++) { const f = fan(0.42); f.rotation.y = -Math.PI / 2; f.position.set(CW / 2 - 0.08, 0.68 - i * 0.5, 0); pc.add(f); }
  const rearFan = fan(0.36); rearFan.rotation.y = Math.PI / 2; rearFan.position.set(-CW / 2 + 0.07, 0.62, -0.1); pc.add(rearFan);
  // light inside the case tinted like the LEDs
  const glow = new THREE.PointLight(0x3ee6ff, 6, 4, 1.5); glow.position.set(0.2, 0.2, 0.2); pc.add(glow);
  const fill = new THREE.DirectionalLight(0xffffff, 1.2); fill.position.set(3, 4, 5); scene.add(fill);
  scene.add(new THREE.AmbientLight(0x5868a0, 0.35));

  /* ---------- swappable parts ---------- */
  function buildCPU(i) {
    // visible only during the install animation (the cooler sits on top)
    const g = new THREE.Group();
    const sub = bx(0.26, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0x1f6b4a, roughness: 0.5 })); g.add(sub);
    const ihs = rb(0.2, 0.2, 0.03, 0.01, M.alu); ihs.position.z = 0.02; g.add(ihs);
    const t = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#aeb8ca'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a4255'; x.font = '600 20px "Space Grotesk"'; x.textAlign = 'center'; x.fillText('PT-X', 64, 56); x.font = '16px "JetBrains Mono"'; x.fillText(OPTIONS.cpu[i].label.toUpperCase(), 64, 86); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.35 })); lab.position.z = 0.037; g.add(lab);
    g.position.set(-0.35, 0.55, -CD / 2 + 0.09);
    return g;
  }
  function buildCooler(i) {
    const g = new THREE.Group();
    const sx = -0.35, sy = 0.55, sz = -CD / 2 + 0.1;
    if (i === 0) {
      // air tower: fin stack + copper heat pipes + fan
      const fins = new THREE.Group();
      for (let k = 0; k < 26; k++) { const f = bx(0.5, 0.012, 0.42, M.alu); f.position.y = -0.3 + k * 0.024; fins.add(f); }
      fins.position.set(sx, sy, sz + 0.32); g.add(fins);
      for (let k = 0; k < 4; k++) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 12), M.copper);
        pipe.position.set(sx - 0.15 + k * 0.1, sy, sz + 0.32); g.add(pipe);
      }
      const capT = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#1a1e29'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9d4ee'; x.font = '600 26px "Space Grotesk"'; x.textAlign = 'center'; x.fillText('POGGIOTECH', w / 2, 42); });
      const cap = rb(0.52, 0.03, 0.44, 0.01, new THREE.MeshStandardMaterial({ map: capT, metalness: 0.7, roughness: 0.3 })); cap.position.set(sx, sy + 0.34, sz + 0.32); g.add(cap);
      const f = fan(0.42); f.rotation.y = Math.PI / 2; f.position.set(sx + 0.3, sy, sz + 0.32); g.add(f);
    } else {
      // AIO: pump block with lit ring + radiator on top + tubes
      const pump = new THREE.Group(); pump.position.set(sx, sy, sz + 0.08); g.add(pump);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.1, 40), M.black); body.rotation.x = Math.PI / 2; pump.add(body);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.014, 10, 48), M.led); ring.position.z = 0.052; pump.add(ring);
      const capT = canvasTex(256, 256, (x, w, h) => { const r = x.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, '#1c2233'); r.addColorStop(1, '#07090e'); x.fillStyle = r; x.fillRect(0, 0, w, h); x.fillStyle = '#e9efff'; x.font = '600 46px "Space Grotesk"'; x.textAlign = 'center'; x.fillText('PT', 128, 120); x.font = '22px "JetBrains Mono"'; x.fillStyle = '#7d8bb0'; x.fillText('LIQUID', 128, 160); });
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.135, 40), new THREE.MeshStandardMaterial({ map: capT, metalness: 0.3, roughness: 0.25 })); cap.position.z = 0.053; pump.add(cap);
      const n = i === 1 ? 2 : 3, len = n * 0.43 + 0.12;
      const rad = new THREE.Group(); rad.position.set(0.95 - len / 2 - 0.06, CH / 2 - 0.12, 0); g.add(rad);
      const core = bx(len, 0.06, 0.42, M.sink); rad.add(core);
      for (let k = 0; k < n; k++) { const f = fan(0.4); f.rotation.x = Math.PI / 2; f.position.set(-len / 2 + 0.27 + k * 0.43, -0.07, 0); rad.add(f); }
      [-0.05, 0.05].forEach((dz, k) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx + 0.16, sy + 0.04 - k * 0.08, sz + 0.1),
          new THREE.Vector3(sx + 0.45, sy + 0.25, sz + 0.35 + dz),
          new THREE.Vector3(rad.position.x + len / 2 - 0.05, CH / 2 - 0.35, 0.12 + dz),
          new THREE.Vector3(rad.position.x + len / 2 - 0.02, CH / 2 - 0.15, dz),
        ]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.032, 10, false), M.sleeve));
      });
    }
    return g;
  }
  function buildGPU(i) {
    const o = OPTIONS.gpu[i];
    const g = new THREE.Group();
    // vertical mount: fans face the glass
    const body = rb(o.len, 0.5, o.thick, 0.03, M.shroud); g.add(body);
    const plate = rb(o.len - 0.02, 0.48, 0.02, 0.01, M.alu); plate.position.z = -o.thick / 2 - 0.01; g.add(plate);
    const strip = bx(o.len * 0.7, 0.02, 0.02, M.led); strip.position.set(-o.len * 0.08, 0.25, o.thick / 2 - 0.02); g.add(strip);
    const accent = bx(o.len * 0.92, 0.012, 0.012, M.led); accent.position.set(0, -0.245, o.thick / 2 - 0.005); g.add(accent);
    const step = o.len / o.fans;
    for (let k = 0; k < o.fans; k++) {
      const f = fan(Math.min(0.42, step * 0.92), i === 2);
      f.position.set(-o.len / 2 + step * (k + 0.5), 0, o.thick / 2 + 0.005); g.add(f);
    }
    const t = canvasTex(256, 48, (x, w, h) => { x.fillStyle = '#1a1e29'; x.fillRect(0, 0, w, h); x.fillStyle = '#dfe6f7'; x.font = '600 24px "Space Grotesk"'; x.textAlign = 'left'; x.fillText(['PT 1080', 'PT 1440', 'PT 4K ULTRA'][i], 10, 33); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.094), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.5 }));
    lab.rotation.x = -Math.PI / 2; lab.position.set(o.len / 2 - 0.3, 0.252, 0); g.add(lab);
    g.position.set(-0.15 + (o.len - 1.36) * 0.4, -0.38, 0.12);
    return g;
  }
  function buildRAM(i) {
    const o = OPTIONS.ram[i];
    const g = new THREE.Group();
    const slots = o.sticks === 4 ? [0, 1, 2, 3] : [1, 3];
    slots.forEach((s) => {
      const st = new THREE.Group();
      const pcb = bx(0.02, 0.6, 0.12, new THREE.MeshStandardMaterial({ color: 0x0f3a2a, roughness: 0.5 })); st.add(pcb);
      const spreader = rb(0.04, 0.6, 0.15, 0.01, i === 0 ? M.sink : M.shroud); spreader.position.z = 0.04; st.add(spreader);
      if (i > 0) { const bar = bx(0.042, 0.58, 0.03, M.led); bar.position.z = 0.13; st.add(bar); }
      st.position.set(0.05 + s * 0.07, 0.53, -CD / 2 + 0.13);
      g.add(st);
    });
    return g;
  }
  function buildSSD(i) {
    const g = new THREE.Group();
    const stick = bx(0.42, 0.11, 0.015, new THREE.MeshStandardMaterial({ color: 0x0f3a2a, roughness: 0.5 })); g.add(stick);
    const sink = rb(0.4, 0.1, 0.03, 0.008, M.sink); sink.position.z = 0.02; g.add(sink);
    const t = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#2a303e'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9efff'; x.font = '600 26px "Space Grotesk"'; x.textAlign = 'left'; x.fillText('NVMe ' + OPTIONS.ssd[i].label, 14, 42); x.fillStyle = '#3ee6ff'; x.fillRect(214, 22, 26, 20); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.09), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.5 })); lab.position.z = 0.036; g.add(lab);
    g.position.set(-0.4, 0.0, -CD / 2 + 0.08);
    return g;
  }
  const builders = { cpu: buildCPU, cool: buildCooler, gpu: buildGPU, ram: buildRAM, ssd: buildSSD };
  const state = { cpu: 1, gpu: 1, ram: 1, ssd: 1, cool: 1, led: 0 };
  const parts = {};
  function disposeGroup(g) {
    g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    const idx = fans.indexOf(g); if (idx >= 0) fans.splice(idx, 1);
    g.traverse((o) => { const k = fans.indexOf(o); if (k >= 0) fans.splice(k, 1); });
  }
  function install(key, animate) {
    const old = parts[key];
    const g = builders[key](state[key]);
    parts[key] = g; pc.add(g);
    if (!animate || !gsap) { if (old) { pc.remove(old); disposeGroup(old); } return; }
    const end = g.position.clone();
    g.position.add(new THREE.Vector3(0, 0, 1.6)); g.rotation.x = -0.25;
    gsap.to(g.position, { z: end.z, duration: 0.9, ease: 'back.out(1.4)', delay: old ? 0.2 : 0 });
    gsap.to(g.rotation, { x: 0, duration: 0.9, ease: 'power3.out', delay: old ? 0.2 : 0 });
    if (old) gsap.to(old.position, { z: old.position.z + 1.8, duration: 0.45, ease: 'power2.in', onComplete: () => { pc.remove(old); disposeGroup(old); } });
  }
  ['cool', 'gpu', 'ram', 'ssd'].forEach((k) => install(k, false));
  function setLED(i) {
    const c = new THREE.Color(OPTIONS.led[i].c);
    const off = OPTIONS.led[i].c === 0;
    if (gsap) gsap.to(M.led.emissive, { r: c.r, g: c.g, b: c.b, duration: 0.6 }); else M.led.emissive.copy(c);
    glow.color.set(off ? 0x445577 : c); glow.intensity = off ? 1.2 : 6;
  }

  /* ---------- camera: slow orbit, drag to rotate, focus on the part being changed ---------- */
  const view = { yaw: 0.62, pitch: 0.2, dist: 6.6, tx: 0, ty: 0.05, tz: 0 };
  const FOCUS = {
    cpu: { yaw: 0.35, pitch: 0.2, dist: 5.2, tx: -0.35, ty: 0.55, tz: -0.2 },
    cool: { yaw: 0.45, pitch: 0.28, dist: 6.2, tx: -0.1, ty: 0.6, tz: 0 },
    gpu: { yaw: 0.42, pitch: 0.05, dist: 5.6, tx: -0.1, ty: -0.38, tz: 0.1 },
    ram: { yaw: 0.3, pitch: 0.2, dist: 5, tx: 0.15, ty: 0.55, tz: -0.3 },
    ssd: { yaw: 0.3, pitch: 0.1, dist: 4.6, tx: -0.4, ty: 0.0, tz: -0.3 },
    led: { yaw: 0.62, pitch: 0.2, dist: 6.6, tx: 0, ty: 0.05, tz: 0 },
  };
  const user = { yaw: 0, tyaw: 0 };
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, id: e.pointerId }; canvas.classList.add('is-drag'); });
  addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; user.tyaw = THREE.MathUtils.clamp(user.tyaw + (e.clientX - drag.x) * 0.006, -1.2, 1.2); drag.x = e.clientX; });
  const up = () => { drag = null; canvas.classList.remove('is-drag'); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  function focusOn(key) {
    if (!gsap) return Object.assign(view, FOCUS[key]);
    gsap.to(view, { ...FOCUS[key], duration: 1.2, ease: 'power3.inOut' });
    gsap.to(user, { tyaw: 0, duration: 0.8 });
    clearTimeout(focusOn.t);
    focusOn.t = setTimeout(() => gsap.to(view, { ...FOCUS.led, duration: 1.6, ease: 'power2.inOut' }), 3800);
  }

  /* ---------- UI ---------- */
  const out = {
    bars: root.querySelectorAll('[data-bar]'),
    price: root.querySelector('[data-price]'),
    list: root.querySelector('[data-summary]'),
    wa: root.querySelector('[data-wa]'),
  };
  function scores() {
    const { cpu: c, gpu: g, ram: r, cool: q } = state;
    return {
      p1080: Math.min(99, 72 + g * 11 + c * 4),
      p1440: Math.min(97, 48 + g * 21 + c * 4),
      p4k: Math.min(95, 22 + g * 34 + c * 3),
      edit: Math.min(98, 34 + c * 22 + r * 10 + g * 4),
      quiet: Math.max(30, Math.min(95, 56 + q * 15 - g * 9)),
    };
  }
  function refresh() {
    const s = scores();
    out.bars.forEach((b) => { b.style.setProperty('--w', s[b.dataset.bar] + '%'); b.querySelector('b').textContent = s[b.dataset.bar]; });
    const base = 690 + [0, 130, 340][state.cpu] + [0, 260, 780][state.gpu] + [0, 60, 190][state.ram] + [0, 70, 230][state.ssd] + [0, 60, 120][state.cool];
    const round = (v) => Math.round(v / 10) * 10;
    out.price.textContent = `€ ${round(base * 0.92).toLocaleString('it-IT')}–${round(base * 1.08).toLocaleString('it-IT')}`;
    out.list.innerHTML = Object.keys(NAMES).map((k) => `<li><span>${NAMES[k]}</span><b>${OPTIONS[k][state[k]].label}</b></li>`).join('');
    const msg = 'Ciao PoggioTech! Vorrei un preventivo per un PC gaming su misura:\n' + Object.keys(NAMES).map((k) => `• ${NAMES[k]}: ${OPTIONS[k][state[k]].label}`).join('\n');
    out.wa.href = 'https://wa.me/393500659203?text=' + encodeURIComponent(msg);
  }
  root.querySelectorAll('[data-opt]').forEach((seg) => {
    const key = seg.dataset.opt;
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const i = +b.dataset.i;
      seg.querySelectorAll('button').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      if (state[key] === i) return;
      state[key] = i;
      if (key === 'led') setLED(i);
      else if (key === 'cpu') {
        // lift the cooler, drop the new CPU in, put the cooler back
        const cpu = buildCPU(i); pc.add(cpu);
        const cool = parts.cool;
        const end = cpu.position.z; cpu.position.z += 1.4;
        if (gsap) {
          gsap.to(cool.position, { z: 1.2, duration: 0.5, ease: 'power2.in' });
          gsap.to(cpu.position, { z: end, duration: 0.7, delay: 0.45, ease: 'back.out(1.2)' });
          gsap.to(cool.position, { z: 0, duration: 0.7, delay: 1.25, ease: 'power3.out', onComplete: () => { pc.remove(cpu); disposeGroup(cpu); } });
        }
      } else install(key, true);
      focusOn(key);
      refresh();
    });
  });
  refresh();

  /* ---------- render only while on screen ---------- */
  let visible = false, raf = 0;
  const clock = new THREE.Clock();
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(canvas);
  size();
  const tgt = new THREE.Vector3();
  function frame() {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const t = clock.getElapsedTime(), dt = Math.min(clock.getDelta(), 0.05);
    user.yaw += (user.tyaw - user.yaw) * 0.08;
    const yaw = view.yaw + user.yaw + Math.sin(t * 0.25) * 0.12;
    const dist = view.dist * (camera.aspect < 0.9 ? 1.35 : 1);
    tgt.set(view.tx, view.ty, view.tz);
    camera.position.set(tgt.x + Math.sin(yaw) * Math.cos(view.pitch) * dist, tgt.y + Math.sin(view.pitch) * dist, tgt.z + Math.cos(yaw) * Math.cos(view.pitch) * dist);
    camera.lookAt(tgt);
    fans.forEach((f, i) => { f.userData.rotor.rotation.z -= dt * (9 + (i % 3)); });
    renderer.render(scene, camera);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { clock.getDelta(); frame(); }
  }, { rootMargin: '100px' }).observe(canvas);
  frame();
  return { state };
}
