/* 3D map of Poggio Rusco built from real OpenStreetMap data (buildings, streets, railway) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { gsap } = window;
const U = 0.1; // 1 unit = 10 m

export async function initMap3D(root) {
  const canvas = root.querySelector('canvas');
  const data = await fetch('poggio-map.json').then((r) => r.json());
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070f);
  scene.fog = new THREE.Fog(0x05070f, 38, 78);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 300);

  scene.add(new THREE.HemisphereLight(0x8fb0ff, 0x0a0d18, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-30, 50, 20); scene.add(sun);

  /* ground with a soft circular fade */
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(0x0b1020) } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vP; uniform vec3 uC;
      void main(){ vec2 g = abs(fract(vP / 5.) - .5); float grid = 1. - smoothstep(0., .025, min(g.x, g.y));
        vec3 c = uC + vec3(.12,.25,.6) * grid * .08; gl_FragColor = vec4(c, 1.); }`,
  }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  const P = (p) => [p[0] * U, p[1] * U]; // x east, z south

  /* parks */
  const parkGeos = data.park.filter((pts) => pts.length > 3).map((pts) => {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0] * U, -p[1] * U)));
    const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, 0.02, 0); return g;
  });
  if (parkGeos.length) scene.add(new THREE.Mesh(mergeGeometries(parkGeos), new THREE.MeshBasicMaterial({ color: 0x0f2a24 })));

  /* streets as flat ribbons */
  function ribbon(pts, w, y) {
    const pos = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const [x, z] = P(pts[i]), hw = (w * U) / 2;
      pos.push(x - dz * hw, y, z + dx * hw, x + dz * hw, y, z - dx * hw);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  }
  const majors = data.r.filter((r) => r[1] >= 7), minors = data.r.filter((r) => r[1] < 7);
  scene.add(new THREE.Mesh(mergeGeometries(minors.map((r) => ribbon(r[0], r[1], 0.04))), new THREE.MeshBasicMaterial({ color: 0x1f2b4a })));
  if (majors.length) scene.add(new THREE.Mesh(mergeGeometries(majors.map((r) => ribbon(r[0], r[1], 0.05))), new THREE.MeshBasicMaterial({ color: 0x33487c })));
  // railway: dashed light line
  const railMat = new THREE.LineDashedMaterial({ color: 0x5d6888, dashSize: 0.6, gapSize: 0.35 });
  data.rail.forEach((pts) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p[0] * U, 0.08, p[1] * U))), railMat);
    l.computeLineDistances(); scene.add(l);
  });

  /* buildings: real footprints, extruded; heights from OSM when known */
  const hash = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
  let shopPoly = null;
  const inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const geos = [], churchGeos = [];
  data.b.forEach(([pts, h, church], i) => {
    if (inside([0, 0], pts)) { shopPoly = pts; return; }
    const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0] * U, -p[1] * U)));
    const height = (h || 6.5 + hash(i) * 6) * U * (church ? 1.6 : 1);
    const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    // shade by height so roofs read clearly
    const col = new THREE.Color().setHSL(0.62, 0.32, 0.14 + hash(i + 7) * 0.06);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const y = g.attributes.position.getY(k); const f = 0.65 + (y / height) * 0.55; c[k * 3] = col.r * f; c[k * 3 + 1] = col.g * f; c[k * 3 + 2] = col.b * f; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    (church ? churchGeos : geos).push(g);
  });
  scene.add(new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1 })));
  if (churchGeos.length) scene.add(new THREE.Mesh(mergeGeometries(churchGeos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0x1a2240, emissiveIntensity: 0.4 })));

  /* the shop: glowing building, light beam, pulsing ring */
  const shop = new THREE.Group(); scene.add(shop);
  if (shopPoly) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(shopPoly.map((p) => new THREE.Vector2(p[0] * U, -p[1] * U))), { depth: 1.1, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    shop.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2f7bff, emissive: 0x2f7bff, emissiveIntensity: 0.9, roughness: 0.4 })));
  }
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uT; void main(){ float a = (1. - vUv.y) * .55 * (.8 + .2 * sin(uT * 3. + vUv.y * 12.)); gl_FragColor = vec4(vec3(.25,.85,1.) * a, 1.); }`,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 14, 24, 1, true), beamMat); beam.position.y = 7; shop.add(beam);
  const ringMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uT; void main(){ float d = length(vUv - .5) * 2.; float ph = fract(uT * .45);
      float r = exp(-pow((d - ph) * 14., 2.)) * (1. - ph) + exp(-pow((d - fract(ph + .5)) * 14., 2.)) * (1. - fract(ph + .5));
      gl_FragColor = vec4(vec3(.25,.85,1.) * r * step(d, 1.), 1.); }`,
  });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; shop.add(ring);

  /* station pin */
  const st = data.st[0] ? P(data.st[0].p) : [35, -40];
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x8b6bff, emissiveIntensity: 1.2 });
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 20), pinMat); pin.rotation.x = Math.PI; pin.position.set(st[0], 1.2, st[1]); scene.add(pin);

  /* walking route station → shop (computed on the real street graph) */
  const routePts = data.route.map((p) => new THREE.Vector3(p[0] * U, 0.12, p[1] * U));
  const curve = new THREE.CatmullRomCurve3(routePts, false, 'catmullrom', 0.05);
  const routeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uP: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uT, uP; void main(){
        if (vUv.x > uP) discard;
        float dash = step(.45, fract(vUv.x * 60. - uT * 1.5));
        gl_FragColor = vec4(vec3(.55,.45,1.) * (.45 + .55 * dash), 1.); }`,
  });
  const route = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.16, 6, false), routeMat); scene.add(route);
  const walker = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), new THREE.MeshBasicMaterial({ color: 0xd9d0ff })); walker.visible = false; scene.add(walker);

  /* HTML tags pinned to 3D points */
  const tags = [
    { el: root.querySelector('[data-tag="shop"]'), p: new THREE.Vector3(0, 3.2, 0) },
    { el: root.querySelector('[data-tag="station"]'), p: new THREE.Vector3(st[0], 2.4, st[1]) },
  ];
  const v = new THREE.Vector3();

  /* camera: arrives from above, then orbits slowly; drag to rotate */
  const view = { yaw: 0.6, pitch: 1.35, dist: 70, tx: 0, tz: 0 };
  const user = { yaw: 0, tyaw: 0 };
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, id: e.pointerId }; root.classList.add('is-drag'); });
  addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; user.tyaw += (e.clientX - drag.x) * 0.006; drag.x = e.clientX; });
  const up = () => { drag = null; root.classList.remove('is-drag'); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);

  let arrived = false, routeOn = false;
  function arrive() {
    if (arrived) return; arrived = true;
    if (gsap) gsap.to(view, { pitch: 0.82, dist: 34, yaw: 0.25, duration: 2.6, ease: 'power3.inOut' });
    else Object.assign(view, { pitch: 0.82, dist: 34, yaw: 0.25 });
  }
  function playRoute() {
    routeOn = true; root.classList.add('is-route');
    const mid = curve.getPoint(0.5);
    const o = { p: 0 };
    walker.visible = true;
    if (!gsap) { routeMat.uniforms.uP.value = 1; return; }
    gsap.to(view, { tx: mid.x, tz: mid.z, dist: 52, pitch: 0.95, duration: 1.4, ease: 'power2.inOut' });
    gsap.to(o, {
      p: 1, duration: 4.2, delay: 0.6, ease: 'power1.inOut',
      onUpdate: () => { routeMat.uniforms.uP.value = o.p; walker.position.copy(curve.getPoint(o.p)).setY(0.45); },
      onComplete: () => gsap.to(view, { tx: 0, tz: 0, dist: 34, pitch: 0.82, duration: 1.8, ease: 'power2.inOut' }),
    });
  }
  root.querySelector('[data-act="route"]').addEventListener('click', playRoute);

  /* render only while visible */
  let visible = false, raf = 0;
  const clock = new THREE.Clock();
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(canvas); size();
  function frame() {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const t = clock.getElapsedTime();
    user.yaw += (user.tyaw - user.yaw) * 0.08;
    const yaw = view.yaw + user.yaw + t * 0.03;
    const dist = view.dist * (camera.aspect < 0.85 ? 1.3 : 1);
    camera.position.set(view.tx + Math.sin(yaw) * Math.cos(view.pitch) * dist, Math.sin(view.pitch) * dist, view.tz + Math.cos(yaw) * Math.cos(view.pitch) * dist);
    camera.lookAt(view.tx, 0, view.tz);
    beamMat.uniforms.uT.value = t; ringMat.uniforms.uT.value = t; routeMat.uniforms.uT.value = t;
    pin.position.y = 1.2 + Math.sin(t * 2) * 0.2;
    renderer.render(scene, camera);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    tags.forEach(({ el, p }) => {
      v.copy(p).project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px)`;
      el.style.opacity = vis ? (el.dataset.tag === 'station' && !routeOn && !arrived ? 0 : 1) : 0;
    });
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { if (e.intersectionRatio > 0.3) arrive(); if (!raf) frame(); }
  }, { threshold: [0, 0.35] }).observe(canvas);
  frame();
  return { playRoute, routeLen: data.routeLen };
}
