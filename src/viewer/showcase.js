// THE LIVE EXAMPLE on the front page: one van, and what can be made of it. It is the real thing: the same worker, the same recipes and the same counted numbers as beside every model. It starts when you scroll to it and stands still when you don't see it.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { $, esc, fillIcons } from './kit.js';
import { helper } from './helper.js';
import { make, models } from './view.js';
import { DAMAGE, PAINTS } from '../core/wear.js';
import { LEVELS } from '../core/simpler.js';
import { variantsOf } from '../core/index.js';
const paint = (id) => { const p = PAINTS.find(x => x.id === id) || PAINTS[0]; return { main: p.main, second: p.second, third: p.third }; }, look = (l) => (r) => { r.look = { ...r.look, ...l }; };
const ROWS = [
  ['Detail', [['Ultra', () => {}], ...LEVELS.map(l => [l.name, (r) => { r.times = l.times; }])]],
  ['Damage', [['Clean', () => {}], ...['light', 'heavy', 'abandoned'].map(id => { const d = DAMAGE.find(x => x.id === id); return [d.name, look(d.set)]; })]],
  ['Looks', [['Its own', () => {}], ...['yellow', 'teal', 'red'].filter(id => PAINTS.some(p => p.id === id)).map(id => [PAINTS.find(p => p.id === id).name, look({ colours: paint(id) })]), ['Snow', look({ snow: 0.75 })], ['Wood', look({ stuff: 'wood' })]]],
  ['Shape', [['As it is', () => {}], ['Long', (r) => { r.size = { x: 1, y: 1, z: 1.35 }; }], ['Tall', (r) => { r.size = { x: 1, y: 1.3, z: 1 }; }], ['Short', (r) => { r.size = { x: 1, y: 1, z: 0.8 }; }]]],
];
export function showcase(el) {
  const m = ['cars/freighter_van', 'cars/hauler_pickup', 'cars/metro_sedan'].map(p => models.find(x => x.path === p && !x.error)).find(Boolean); if (!m) { el.hidden = true; return; }
  const name = m.def?.name || 'model', at = ROWS.map(() => 0);
  el.innerHTML = `<div class="shText"><h2>One model, ready for every scene</h2><p>This is one ${esc(name.toLowerCase())}. Press something: it is worked out here and now, and the numbers are counted from the result.</p>
    ${ROWS.map(([t, list], i) => `<div class="shRow"><span id="sh${i}">${t}</span><div class="versions" role="group" aria-labelledby="sh${i}">${list.map(([n], k) => `<button type="button" class="chip" data-r="${i}" data-k="${k}" aria-pressed="${!k}">${esc(n)}</button>`).join('')}</div></div>`).join('')}
    <a class="btn main" href="#${m.path}" data-icon="cube"><span>Open it</span></a></div>
    <div class="shStage"><canvas aria-label="${esc(name)} in 3D. Drag to turn it."></canvas><p class="shWait">Building it</p><dl aria-live="polite"><div><dt>Triangles</dt><dd></dd></div><div><dt>Cubes you see</dt><dd></dd></div><div><dt>File</dt><dd></dd></div></dl></div>`; fillIcons(el);
  const canvas = $('canvas', el), dds = el.querySelectorAll('dd'), work = helper(() => { opened = null; }); let opened = null, up = null, now = null, turn = 0, seen = false;
  const begin = () => {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100), controls = new OrbitControls(camera, canvas); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true; controls.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; controls.autoRotateSpeed = 0.9; controls.maxPolarAngle = 1.5; controls.addEventListener('start', () => { controls.autoRotate = false; });
    scene.add(new THREE.HemisphereLight('#e4e9ff', '#4a3a2c', 1.7)); const sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.position.set(5, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 }); sun.shadow.normalBias = 0.05; scene.add(sun);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.ShadowMaterial({ opacity: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const d = 12.4 * Math.max(1, 1.2 / camera.aspect), v = camera.position.clone().sub(controls.target); if (v.length() < 0.1) v.set(0.75, 0.42, 1); camera.position.copy(controls.target).add(v.setLength(d)); }; controls.target.set(0, 0.95, 0); camera.position.copy(controls.target); size(); new ResizeObserver(size).observe(canvas);
    up = { scene, renderer, run: (on) => renderer.setAnimationLoop(on ? () => { controls.update(); renderer.render(scene, camera); } : null) };
  };
  const show = async () => {
    const my = ++turn; el.classList.add('working'); try {
      opened ??= (async () => { const r = await make(m, variantsOf(m.def)[0]); await work({ do: 'open', glb: r.glb, cube: 100 / r.stats.level.res, seams: true }); })(); await opened; if (my !== turn) return;
      const recipe = { size: { x: 1, y: 1, z: 1 }, look: { seed: 4 }, times: 1 }; ROWS.forEach(([, list], i) => list[at[i]][1](recipe)); const f = await work({ do: 'form', recipe, name }); if (my !== turn) return;
      const g = await new GLTFLoader().parseAsync(f.glb.buffer.slice(f.glb.byteOffset, f.glb.byteOffset + f.glb.byteLength), ''); if (my !== turn) return; g.scene.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
      if (now) { up.scene.remove(now); now.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); } now = g.scene; up.scene.add(now); $('.shWait', el)?.remove();
      [f.stats.triangles.toLocaleString('en-US'), f.stats.cubes.toLocaleString('en-US'), f.stats.bytes > 1e6 ? `${(f.stats.bytes / 1048576).toFixed(1)} MB` : `${Math.round(f.stats.bytes / 1024)} KB`].forEach((t, i) => { dds[i].textContent = t; });
    } catch { opened = null; } finally { if (my === turn) el.classList.remove('working'); }
  };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b || !up) return; at[b.dataset.r] = +b.dataset.k; for (const x of el.querySelectorAll(`[data-r="${b.dataset.r}"]`)) x.setAttribute('aria-pressed', x === b); show(); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !up) { begin(); show(); } if (e.isIntersecting !== seen) { seen = e.isIntersecting; up?.run(seen); } }, { root: null, rootMargin: '60px' }).observe(el);
}
