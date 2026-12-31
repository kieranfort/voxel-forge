// THE 3D VIEW: one model at a time, shown exactly as the .glb it is saved as (built, written to a .glb in memory and loaded back). The collection's own models
// (models/) are built here, piece by piece, and kept; models from the library or the community only ever in the locked box (box.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import config from '../../forge.config.js';
import { render, variantsOf, library, pieceStore, passes } from '../core/index.js';
import person from './person.js';
import { roomTools } from './room.js';
import { lampUniforms, patchMaterial, buildLamps } from './lamps.js';
import { piecesPanel } from './panel.js';
import { rigPanel } from './rig.js';
import { paperOf, placeOf } from './catalog.js';
import { streetModels, buildStreet } from './streetModels.js';
import { build as inTheBox } from './box.js';
import { $, esc, frame, say } from './kit.js';
import { bestSpot, isRoom } from './inside.js';

const files = import.meta.glob(['/models/**/*.js', '!/models/light/**', '!/models/street/**', '!/models/people/list.js'], { eager: true });   // (light/ and people/list: for scripts only; street/: streetModels.js)
export const models = Object.entries(files)
  .filter(([p]) => !p.split('/').pop().startsWith('_'))
  .map(([p, mod]) => ({ path: p.replace('/models/', '').replace(/\.js$/, ''), def: mod.default }))
  .sort((a, b) => a.path.localeCompare(b.path));
for (const m of models) if (m.def) library.pathOf.set(m.def, m.path);          // (pieces added in the preview name models by path)
library.find = (path) => models.find(m => m.path === path)?.def;

// SAVED BUILDS: a big building takes seconds to build, so each finished .glb (with its stats) is kept in the browser
// (IndexedDB) under a fingerprint of every model and core source file: opening it again is instant, and any saved
// change makes a new fingerprint (old builds are cleared out at startup).
const sources = { ...import.meta.glob(['/models/**/*.js', '/src/core/**/*.js', '/forge.config.js'], { query: '?raw', import: 'default', eager: true }) };   // (not the layouts: their builds are keyed by them)
const fingerprint = (() => {
  let h1 = 0x811c9dc5, h2 = 7;
  for (const k of Object.keys(sources).sort()) for (const t of [k, sources[k]]) for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 + c, 31) | 0;
  }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
})();
// SAVED PIECES (pieceStore in src/core/index.js): every piece built is also kept, under a hash of its own model file,
// every file it imports (helpers, the models it places) and the core: after a change only the pieces that depend on
// it are built again, the rest come from here. All are read into memory at startup.
const hashOf = (t) => { let h1 = 0x811c9dc5, h2 = 7; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 + c, 31) | 0; } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); };
const coreText = Object.keys(sources).filter(k => !k.startsWith('/models/')).sort().map(k => sources[k]).join('\n');
const closure = new Map();                               // file -> hash of it and all it imports
const resolveFrom = (file, rel) => { const parts = file.split('/'); parts.pop(); for (const p of rel.split('/')) { if (p === '..') parts.pop(); else if (p !== '.') parts.push(p); } return parts.join('/'); };
function hashFile(file, seen = new Set()) {
  if (closure.has(file)) return closure.get(file);
  if (seen.has(file)) return '';
  seen.add(file);
  const text = sources[file] || '';
  const deps = [...text.matchAll(/(?:from|import)\s*'(\.[^']+)'/g)].map(m => resolveFrom(file, m[1])).filter(f => f.startsWith('/models/')).sort();
  const h = hashOf(file + text + deps.map(f => hashFile(f, seen)).join(''));
  closure.set(file, h);
  return h;
}
const coreHash = hashOf(coreText);
const pieces = { mem: new Map(), valid: new Set(), byDef: new Map(), pending: [], loaded: null };
pieces.ready = new Promise(ok => { pieces.loaded = ok; });
for (const m of models) if (m.def) { const h = hashOf(coreHash + hashFile(`/models/${m.path}.js`)); pieces.byDef.set(m.def, h); pieces.valid.add(h); }
models.push(...streetModels);
pieceStore.key = (def) => { const h = pieces.byDef.get(def); return h ? `piece|${h}|${library.pathOf.get(def)}` : null; };
pieceStore.get = (k) => pieces.mem.get(k) || null;
pieceStore.put = (k, val) => { pieces.mem.set(k, val); pieces.pending.push([k, val]); };
async function savePieces() {                            // (after a build: the new pieces written in one go)
  const d = await db, list = pieces.pending.splice(0); if (!d || !list.length) return;
  try { const st = d.transaction('builds', 'readwrite').objectStore('builds'); for (const [k, v] of list) st.put(v, k); } catch { /* full: never mind */ }
}
const db = new Promise((ok) => {
  const q = indexedDB.open('voxel-forge', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('builds');
  q.onsuccess = () => {
    const d = q.result, tx = d.transaction('builds', 'readwrite'), st = tx.objectStore('builds');
    st.openCursor().onsuccess = (e) => {
      const c = e.target.result; if (!c) { pieces.loaded(); return; }
      const k = String(c.key);
      if (k.startsWith('piece|')) { if (pieces.valid.has(k.split('|')[1])) pieces.mem.set(k, c.value); else c.delete(); }   // (pieces of changed models: gone)
      else if (!k.startsWith(fingerprint + '|') && !k.startsWith('thumb|') && !k.startsWith('spot|')) c.delete();
      c.continue();
    };
    ok(d);
  };
  q.onerror = () => { pieces.loaded(); ok(null); };
});
const stash = {
  async get(key) { const d = await db; if (!d) return null; return new Promise(ok => { const q = d.transaction('builds').objectStore('builds').get(fingerprint + '|' + key); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); },
  async put(key, val) { const d = await db; if (!d) return; try { d.transaction('builds', 'readwrite').objectStore('builds').put(val, fingerprint + '|' + key); } catch { /* full: never mind */ } },
  // (pictures are kept under their own model file's text, so changing one model doesn't redraw them all)
  async getRaw(key) { const d = await db; if (!d) return null; return new Promise(ok => { const q = d.transaction('builds').objectStore('builds').get(key); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); },
  async putRaw(key, val) { const d = await db; if (!d) return; try { d.transaction('builds', 'readwrite').objectStore('builds').put(val, key); } catch { /* full */ } },
};

const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.localClippingEnabled = true;
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

const hemi = new THREE.HemisphereLight('#c9d4ff', '#3a2a1e', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe6c2', 2.2);
sun.position.set(3, 6, 4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06;   // (less and the stairs' stepped slopes come out blotchy)
// the sun's shadow covers the whole model shown (a fixed 12 m square cut a big building's ends off: the stairs by its
// side walls fell on the shadow's edge and came out in blotches); a big building gets a bigger shadow map
function fitSun(obj) {
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), r = Math.max(3, box.getSize(new THREE.Vector3()).length() / 2 + 0.5);
  const dir = (studio ? new THREE.Vector3(0.14, 1, 0.2) : new THREE.Vector3(3, 6, 4)).normalize();
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(dir, r + 2); sun.target.updateMatrixWorld();
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 2 * r + 4 });
  sun.shadow.camera.updateProjectionMatrix();
  const size = r > 8 || studio ? 4096 : 2048;
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
}
scene.add(sun);
const fill = new THREE.DirectionalLight('#8fa6ff', 0.5); fill.position.set(-4, 3, -3); scene.add(fill);
// THE MODEL'S OWN LIGHTS (v.light: glTF point lights): every one of them lights its own room at once, through the
// lamp grid in lamps.js (not three.js lights, which would crawl with a hundred). With Lights on, the daylight dims.
const fixtures = [];
const lampsBox = $('#lamps');
function grabLights(obj) {
  fixtures.length = 0; obj.updateMatrixWorld(true);
  const found = []; obj.traverse(o => { if (o.isLight) found.push(o); if (o.isMesh) [].concat(o.material).forEach(patchMaterial); });
  for (const l of found) {
    let when = null; for (let p = l; p && !when; p = p.parent) when = p.userData?.when || null;   // (an upgrade's lights)
    fixtures.push({ p: l.getWorldPosition(new THREE.Vector3()), color: l.color.clone(), intensity: l.intensity, range: l.distance || 8, when }); l.parent.remove(l);
  }
}
// the lamp grid, for the upgrades bought (room.attach and every upgrade switch call this): only the lights and walls shown
function relight() {
  if (!current) return;
  const t = performance.now(), owned = room.owned(), lit = fixtures.filter(f => passes(f.when, owned));
  buildLamps(current, lit, (o) => room.okNode(o));
  if (lit.length) console.info(`lamps: ${lit.length} lights placed in ${Math.round(performance.now() - t)} ms`);
  lighting();
}
// CARS stand in a dark studio (`stage: 'studio'` on the model): one white light from high up in front, black round it, seen from the front corner through a long lens.
// `stage: 'studio 3'`: the same with more light, softer and from all sides, for pale cars (1 = as it is ... 3 = for a white one, whose paint would come out grey otherwise)
let studio = false, extra = 0;
const studioFloor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshLambertMaterial({ color: '#0b0b0d' }));
// soft light from all four sides, so that a car looks good whichever way you turn it (no shadows)
const round = [[1, 0.05, 0.3, 0.3], [-1, 0.05, 0.3, 0.3], [0, 0.05, 1, 0.24], [0, 0.05, -1, 0.3]].map(([x, y, z, power]) => { const l = new THREE.DirectionalLight('#f4f6ff', power); l.userData.power = power; l.position.set(x * 10, y * 10, z * 10); l.visible = false; scene.add(l); return l; });
studioFloor.rotation.x = -Math.PI / 2; studioFloor.position.y = -0.002; studioFloor.receiveShadow = true; studioFloor.visible = false; scene.add(studioFloor);
// DAY: on the paper of its category (catalog.js). NIGHT: a dark room, lit by the model's own lamps; a car in its dark studio. Day or night is asked for each model.
let paper = '#cfd3de', set = '';
function stage(name = set) {
  set = name; const night = lampsBox.checked, [kind, much] = set.split(' '); studio = night && kind === 'studio'; extra = studio ? ((+much || 1) - 1) / 2 : 0;
  studioFloor.visible = studio; for (const l of round) { l.visible = studio; l.intensity = l.userData.power * (1 + 2 * extra); } ground.visible = !studio;
  scene.background = studio ? new THREE.Color('#060609') : null; canvas.parentElement.style.setProperty('--paper', paper); scene.fog = studio ? new THREE.Fog('#060609', 24, 52) : null; canvas.parentElement.classList.toggle('night', night);
  hemi.color.set(studio ? '#eef1ff' : night ? '#c9d4ff' : '#ffffff'); hemi.groundColor.set(studio ? '#14151a' : night ? '#3a2a1e' : '#8c8478').lerp(new THREE.Color('#7c7c84'), extra); sun.color.set(studio ? '#ffffff' : '#ffeed6');
  sun.shadow.normalBias = studio ? 0.012 : 0.06; const fov = studio ? 14 : 40;
  if (camera.fov !== fov && !room.walking()) { const k = Math.tan(camera.fov * Math.PI / 360) / Math.tan(fov * Math.PI / 360); camera.position.sub(controls.target).multiplyScalar(k).add(controls.target); camera.fov = fov; camera.updateProjectionMatrix(); }      // (the same size in the picture through the other lens)
  lighting();
}
function lighting() {
  const on = lampsBox.checked && fixtures.length > 0;
  const day = !lampsBox.checked; const inside = on && rooms;      // (a room is there to be looked at: its corners stay readable beside its own lamps)
  hemi.intensity = inside ? 1.05 : on ? 0.42 : day ? 1.9 : 1.1; sun.intensity = inside ? 0.6 : on ? 0.45 : day ? 2.4 : 2.2; fill.intensity = inside ? 0.35 : on ? 0.15 : 0.5;
  if (studio) { hemi.intensity = 0.6 + 1.6 * extra; sun.intensity = 1.6 - 0.7 * extra; fill.intensity = 0; }
  sun.castShadow = !on || studio;                       // (the sun's shadows mean nothing indoors at night, and cost a pass)
  lampUniforms.forgeOn.value = on ? 1 : 0;
}
lampsBox.addEventListener('change', () => { stage(); fitSun(current); });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.3 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const loader = new GLTFLoader();
const parse = (glb) => new Promise((ok, bad) => loader.parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '', ok, bad));
const shadows = (o) => o.traverse(c => { if (c.isMesh) { c.castShadow = c.material.transparent !== true; c.receiveShadow = true; } });
const dispose = (o) => o.traverse(c => {
  if (!c.isMesh) return;
  c.geometry.dispose();
  for (const m of [].concat(c.userData.own || c.material)) { m.map?.dispose(); m.dispose(); }
});


let current = null, personObj = null, lastSize = null, ticket = 0, sel = null, last = null, mixer = null, active = false, own = false;      // own: a model of this collection, whose room may be changed
export const shown = () => last;                            // what is on show: { m, variant, variants, glb, stats, ms }
function placePerson() { if (personObj && lastSize) personObj.position.set(lastSize[0] / 2 + 0.45, 0, 0); }

// one version of a model as a .glb. m = { path, def } (models/), { path, def, street } or { path, text } (library, community: in the box)
const boxed = new Map();
export async function make(m, variant, mine = () => true) {
  if (m.text != null) {
    const key = `${hashOf(m.text)}@${variant?.id || ''}`; let r = boxed.get(key);
    if (!r) { r = await inTheBox(m.text, variant?.id || ''); boxed.set(key, r); if (boxed.size > 24) boxed.delete(boxed.keys().next().value); }
    return r;
  }
  if (m.street) return buildStreet(m.def, variant);
  const layouts = await fetch(`/forge/layout?model=${encodeURIComponent(m.path)}`).then(r => r.json()).catch(() => null), lay = layouts?.error ? null : layouts; if (!mine()) return null;
  const key = `${m.path}@${variant.id}|${JSON.stringify(lay)}`, kept = await stash.get(key); if (kept || !mine()) return kept;
  await pieces.ready; if (!mine()) return null;
  const t = performance.now(), out = render(m.def, variant, config, m.def.name || m.path, lay); setTimeout(savePieces, 500);
  if (performance.now() - t > 600) stash.put(key, { glb: out.glb, stats: out.stats }); return out;
}

function aimAt([w, h, d]) {
  const r = Math.max(w, h, d, Math.hypot(w, h, d) * 0.72, 0.5) * (isTall() ? 0.8 : 1) * Math.max(1, 1.15 / camera.aspect), k = Math.tan(20 * Math.PI / 180) / Math.tan(camera.fov * Math.PI / 360), y = h / 2 - r * 0.03;
  controls.target.set(0, y, 0); camera.position.set(-r * 0.75 * k, y + r * (isTall() ? 1.0 : 0.55) * k, r * 1.45 * k);
}
const isTall = () => current && isRoom(current);            // (a room: more from above)
// quiet: a rebuild of the room on screen after a door edit: the old scene stays until the new one swaps in
export async function show(m, variantId = '', { keep = false, quiet = false, at = null } = {}) {
  const my = ++ticket, fresh = sel?.path !== m.path, inside = keep && !fresh ? room.pose() : null; if (fresh) room.leaveWalk();
  $('#error').hidden = true; if (!quiet) { $('#busy').hidden = false; if (fresh && current) current.visible = false; await frame(); if (my !== ticket) return null; }
  const t0 = performance.now(); let out, gltf, variants, variant;
  try {
    if (m.text != null) { out = await make(m, { id: variantId }, () => my === ticket); variants = out.about.variants; variant = variants.find(v => v.id === variantId) || variants[0]; }
    else { if (!m.def?.build) throw new Error('This file has no build(v) { ... }.'); variants = variantsOf(m.def); variant = variants.find(v => v.id === variantId) || variants[0]; out = await make(m, variant, () => my === ticket); }
    if (my !== ticket || !out) return null; gltf = await parse(out.glb);
  } catch (e) {
    if (my !== ticket) return null; $('#busy').hidden = true; $('#error').hidden = false; $('#error').textContent = `This model can't be built.\n${e.message}`; if (current) { scene.remove(current); dispose(current); current = null; } sel = last = null; throw e;
  }
  if (my !== ticket) { dispose(gltf.scene); return null; }
  sel = { path: m.path, variant: variant.id };
  if (current) { scene.remove(current); dispose(current); }
  current = gltf.scene; clearTags(); wideSize = null; overlay(); shadows(current); scene.add(current); mixer = null;
  if (m.text != null) current.traverse(o => { for (const k of ['upgrades', 'when', 'piece', 'model', 'opts', 'doors', 'zone']) delete o.userData[k]; });      // (a stranger's words never reach the room tools)
  if (gltf.animations?.length) { mixer = new THREE.AnimationMixer(current); for (const c of gltf.animations) mixer.clipAction(c).play(); }
  paper = m.paper || paperOf(placeOf(m.path).cat); grabLights(current); const look = m.text != null ? out.about.stage : m.def.stage;
  if (fresh) lampsBox.checked = fixtures.length > 5;       // (a room is shown with its lamps on, everything else by day)
  stage(look || ''); fitSun(current);
  const [w, h, d] = lastSize = out.stats.size; placePerson(); if (personObj) personObj.visible = $('#person').checked;
  if (!keep || at?.pose) aimAt(lastSize);
  own = m.text == null && !m.street; if (at && !at.pose) cam.set(at); cutReady(); room.attach(current, sel); rig.attach(current); setLook(looks);      // (after the camera: Edit room starts from where it is)
  last = { m, variant, variants, glb: out.glb, stats: out.stats, ms: Math.round(performance.now() - t0), look };
  if (inside || at?.pose) await room.goInside(0, inside || at.pose); else if (rooms && !at && !room.walking()) await room.goInside(0);      // (a room is shown from the inside)
  if (my === ticket) $('#busy').hidden = true; if (!rooms && fresh) rise = calm() ? 1 : 0; spin(!rooms && fresh && !calm() && !at); return last;
}

// THE CUT. A room seen from above: the two outside walls between you and it are cut away, so you look into it and not at its bare back. And a model that has
// just been opened grows out of the ground (rise 0 to 1). Three planes that every material of the model on show listens to.
const cut = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e6), new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6), new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6)], cutBox = new THREE.Box3(), WALL = 0.42; let rooms = false, rise = 1;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function cutReady() { cutBox.setFromObject(current); rooms = isRoom(current); lighting(); canvas.parentElement.classList.toggle('room', rooms); current.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) m.clippingPlanes = cut; }); }
function cutTick(dt) {
  const p = camera.position, open = rooms && !room.inside(); for (const [i, a] of [[0, 'x'], [1, 'z']]) { const over = p[a] > cutBox.max[a], under = p[a] < cutBox.min[a]; cut[i].normal.set(0, 0, 0)[a] = under ? 1 : -1; cut[i].constant = open && over ? cutBox.max[a] - WALL : open && under ? -(cutBox.min[a] + WALL) : 1e6; }
  if (rise < 1) rise = Math.min(1, rise + dt / 0.9); cut[2].constant = rise < 1 ? cutBox.min.y + (cutBox.max.y - cutBox.min.y + 0.1) * (1 - (1 - rise) ** 3) : 1e6;
}
// HOW IT IS SHOWN: in its colours, as clay (only the shape) or as lines (its triangles)
let looks = 'colour'; const clay = new THREE.MeshStandardMaterial({ color: '#c9c6bf', roughness: 0.9, clippingPlanes: cut }), wires = new THREE.MeshBasicMaterial({ color: '#ffd34d', wireframe: true, transparent: true, opacity: 0.32, clippingPlanes: cut }); patchMaterial(clay);
export function setLook(name) { looks = name; current?.traverse(o => { if (!o.isMesh || o.userData.zone) return; o.userData.own ??= o.material; Object.defineProperty(o.userData, 'own', { enumerable: false }); o.material = name === 'clay' ? clay : name === 'lines' ? wires : o.userData.own; }); }
// it turns by itself until you take hold of it
export function spin(on) { controls.autoRotate = on; controls.autoRotateSpeed = 1.6; $('#spin').setAttribute('aria-pressed', on); }
canvas.addEventListener('pointerdown', () => spin(false)); canvas.addEventListener('wheel', () => spin(false), { passive: true });
export function home() { if (!last) return; if (room.inside()) { room.goInside(0); return; } aimAt(wideSize || last.stats.size); }

// OTHER FORMS OF THE MODEL ON SHOW (forms.js: fewer cubes, damaged, another colour). items: [{ glb, name }]; one = in its place, several = in a row with their names, lod = distances: one place, and which of them you see depends on
// how far away you are. The camera stays, unless a row is put up or taken down. The model itself is put back with put([{ glb: shown().glb }])
let turnNo = 0, wideSize = null, tags = [], lodOn = null;
export async function put(items, { lod = null } = {}) {
  const my = ticket, me = ++turnNo, roots = await Promise.all(items.map(i => parse(i.glb).then(g => g.scene))); if (my !== ticket || me !== turnNo || !last) { roots.forEach(dispose); return false; }
  clearTags(); let root = roots[0], wide = null;
  if (lod) { root = new THREE.LOD(); roots.forEach((r, i) => root.addLevel(r, lod[i], 0.03)); lodOn = { root, names: items.map(i => i.name), at: -1 }; }
  else if (roots.length > 1) {
    root = new THREE.Group(); const box = new THREE.Box3(), sizes = roots.map(r => box.setFromObject(r).getSize(new THREE.Vector3())), gap = Math.max(...sizes.map(s => Math.max(s.x, s.z * 0.6))) * 0.28, each = roots.length > 4 ? Math.ceil(roots.length / 2) : roots.length, deep = Math.max(...sizes.map(s => s.z)), long = (k) => sizes.slice(k, k + each).reduce((n, s) => n + s.x + gap, -gap), all = Math.max(long(0), each < roots.length ? long(each) : 0); let x = 0, z = 0;
    roots.forEach((r, i) => { if (i % each === 0) { x = -long(i) / 2; z = each < roots.length ? (i ? -1 : 1) * (deep + gap * 1.5) / 2 : 0; } box.setFromObject(r); r.position.z += z; r.position.x += x - box.min.x; x += sizes[i].x + gap; root.add(r); const el = document.createElement('span'); el.className = 'tag3d'; el.textContent = items[i].name; canvas.parentElement.append(el); tags.push({ el, at: new THREE.Vector3(x - gap - sizes[i].x / 2, sizes[i].y, z) }); }); wide = [all, Math.max(...sizes.map(s => s.y)), each < roots.length ? deep * 2 + gap * 1.5 : deep]; farAs(all * 5);
  }
  else if (items[0].size && items[0].size.some((s, k) => s > last.stats.size[k] * 1.25)) { wide = items[0].size; farAs(Math.max(...wide) * 5); }
  const before = wideSize; if (current) { scene.remove(current); dispose(current); } current = root; mixer = null; shadows(root); scene.add(root); grabLights(root); fitSun(root); cutReady(); setLook(looks); relight(); wideSize = wide; if (wide ? !before || Math.abs(before[0] / wide[0] - 1) > 0.25 : before) aimAt(wide || last.stats.size);
  if (roots.length === 1) rig.attach(root); return true;
}
const clearTags = () => { for (const t of tags) t.el.remove(); tags = []; lodOn = null; $('#lodSay').hidden = true; };
function tagTick() {
  const r = canvas.getBoundingClientRect(), v = new THREE.Vector3(); for (const t of tags) { v.copy(t.at).project(camera); t.el.style.transform = `translate(${((v.x + 1) / 2 * r.width).toFixed(1)}px, ${((1 - v.y) / 2 * r.height - 12).toFixed(1)}px) translate(-50%, -100%)`; }
  if (lodOn) { const at = lodOn.root.getCurrentLevel(), d = Math.round(camera.position.distanceTo(lodOn.root.position)); if (at !== lodOn.at || d !== lodOn.d) { lodOn.at = at; lodOn.d = d; const s = $('#lodSay'); s.hidden = false; s.textContent = `${lodOn.names[at]}, ${d} m away`; } }
}
// which cube you point at: { at, on } in cm (at = in the cube you see, on = in the free place before it)
const ray = new THREE.Raycaster(); export function pick(e) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); const h = current && !tags.length && ray.intersectObject(current, true)[0]; if (!h) return null; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld), p = (d) => h.point.clone().addScaledVector(n, d).multiplyScalar(100).toArray(); return (cube) => ({ at: p(-cube / 250), on: p(cube / 250) }); }
// boxes and points drawn over the model (what a game bumps into, where things are fastened)
let extra3d = null; export function overlay({ boxes = [], points = [] } = {}) {
  if (extra3d) { scene.remove(extra3d); extra3d.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); extra3d = null; } if (!boxes.length && !points.length) return; extra3d = new THREE.Group();
  for (const b of boxes) { const s = b.min.map((x, k) => b.max[k] - x), g = new THREE.BoxGeometry(...s), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#5fd9a4', transparent: true, opacity: 0.13, depthWrite: false })), l = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: '#7df0bd' })); for (const o of [m, l]) { o.position.set(...b.min.map((x, k) => x + s[k] / 2)); extra3d.add(o); } }
  const r = Math.max(...(last?.stats.size || [1])) / 60; for (const p of points) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(r), new THREE.MeshBasicMaterial({ color: '#ffd34d', depthTest: false })); m.position.set(...p.at); m.renderOrder = 9; extra3d.add(m); } scene.add(extra3d);
}
export const farAs = (m) => { camera.far = Math.max(200, m); camera.updateProjectionMatrix(); };

// one model built on its own, ready to stand in a room (pieces added in the preview)
async function buildPiece(path, opts) {
  const m = models.find(x => x.path === path); if (!m) return null;
  const g = (await parse(render(m.def, { id: '', opts }, config, m.def.name || path).glb)).scene;
  const lights = []; g.traverse(o => { if (o.isLight) lights.push(o); if (o.isMesh) [].concat(o.material).forEach(patchMaterial); });
  for (const l of lights) l.removeFromParent();          // (its light joins the lamps when the room is next loaded)
  shadows(g); g.userData.modelName = m.def.name;
  return g;
}


// PICTURES for the gallery and the pieces panel: drawn once by a small second renderer on see-through ground, then kept as files (pictures/, src/server/api.mjs).
// Two for each model: a still one, and a sheet of TURN small ones all the way round it, which a card plays while the mouse is on it. A ROOM is taken from the inside.
const PIC = 480, TURN = 24, SMALL = 288, thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setSize(PIC, PIC, false); thumbR.shadowMap.enabled = true; thumbR.shadowMap.type = THREE.PCFSoftShadowMap;
const thumbScene = new THREE.Scene(), thumbCam = new THREE.PerspectiveCamera(22, 1, 0.01, 400), thumbHemi = new THREE.HemisphereLight('#ffffff', '#8c8478', 1.9), thumbSun = new THREE.DirectionalLight('#fff0d8', 2.5), thumbGround = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.42 }));
thumbSun.castShadow = true; thumbSun.shadow.mapSize.set(2048, 2048); thumbSun.shadow.normalBias = 0.05; thumbGround.rotation.x = -Math.PI / 2; thumbGround.receiveShadow = true;
thumbScene.add(thumbHemi, thumbSun, thumbSun.target, thumbGround);
const toBlob = (c, q) => new Promise(ok => c.toBlob(ok, 'image/webp', q)), sized = (n) => { if (thumbR.domElement.width !== n) thumbR.setSize(n, n, false); };
// aim(i) turns the camera to picture i of TURN; -> the sheet, 6 across and 4 down
async function sheet(aim) { sized(SMALL); const c = document.createElement('canvas'); c.width = SMALL * 6; c.height = SMALL * 4; const g = c.getContext('2d'); for (let i = 0; i < TURN; i++) { aim(i); thumbR.render(thumbScene, thumbCam); g.drawImage(thumbR.domElement, (i % 6) * SMALL, Math.floor(i / 6) * SMALL); } return toBlob(c, 0.72); }
export async function draw(glb, { quality = 0.86, size = PIC, turn = false, still = true, sides = false } = {}) {
  const g = (await parse(glb)).scene; if (isRoom(g)) return drawRoom(g, { quality, size, turn });
  const off = []; g.traverse(o => { if (o.isLight) off.push(o); if (o.userData.zone) o.visible = false; if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } }); off.forEach(l => l.removeFromParent());
  thumbScene.add(g); g.updateMatrixWorld(true); daylight(true); thumbCam.fov = 22;
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), dim = b.getSize(new THREE.Vector3()), r = Math.max(0.03, dim.length() / 2), flat = dim.y < Math.max(dim.x, dim.z) * 0.3 && dim.x > 6;
  const first = Math.atan2(-0.62, 1), up = flat ? 0.94 : 0.36, look = (a, e) => { thumbCam.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(r * 9).add(c); thumbCam.lookAt(c); thumbCam.updateMatrixWorld(true); }, aim = (i) => look(first + i / TURN * 2 * Math.PI, Math.atan(up));
  const views = sides ? SIDES.map(([, a, e]) => () => look(a, e)) : Array.from({ length: TURN }, (_, i) => () => aim(i));
  // as big as fits from every side: the corners of its box, as the camera sees them all the way round
  thumbCam.near = r; thumbCam.far = r * 30; thumbCam.zoom = 1; thumbCam.updateProjectionMatrix(); let k = 0.01; const p = new THREE.Vector3();
  for (const at of views) { at(); for (let i = 0; i < 8; i++) { p.set(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z).project(thumbCam); k = Math.max(k, Math.abs(p.x), Math.abs(p.y)); } } thumbCam.zoom = 0.86 / k; thumbCam.updateProjectionMatrix();
  thumbGround.scale.setScalar(r * 14); thumbGround.position.set(c.x, b.min.y - r * 0.002, c.z); thumbSun.target.position.copy(c); thumbSun.position.copy(c).addScaledVector(new THREE.Vector3(0.55, 1.25, 0.6).normalize(), r * 4);
  Object.assign(thumbSun.shadow.camera, { left: -r * 1.7, right: r * 1.7, top: r * 1.7, bottom: -r * 1.7, near: r * 0.5, far: r * 9 }); thumbSun.shadow.camera.updateProjectionMatrix(); thumbSun.shadow.normalBias = r * 0.012;
  if (sides) { const n = 400, page = document.createElement('canvas'), x = page.getContext('2d'); page.width = n * 3; page.height = n * 2; x.fillStyle = '#b9bcc4'; x.fillRect(0, 0, n * 3, n * 2); x.font = '600 20px sans-serif'; sized(n); views.forEach((at, i) => { at(); thumbR.render(thumbScene, thumbCam); const X = (i % 3) * n, Y = Math.floor(i / 3) * n; x.drawImage(thumbR.domElement, X, Y); x.fillStyle = '#14151a'; x.fillText(SIDES[i][0], X + 14, Y + 28); x.fillStyle = '#8d919c'; x.fillRect(X, Y, n, 1); x.fillRect(X, Y, 1, n); }); thumbScene.remove(g); dispose(g); return page.toDataURL('image/jpeg', 0.88); }
  let one = null, all = null; if (still) { sized(size); aim(0); thumbR.render(thumbScene, thumbCam); one = await toBlob(thumbR.domElement, quality); } if (turn) all = await sheet(aim); thumbScene.remove(g); dispose(g); return turn ? { one, all } : one;
}
// ALL SIDES of a model on one picture, for people and for the AI that made it (look.js): name, turned by, looked down from
const SIDES = [['Front', 0, 0.1], ['Right side', Math.PI / 2, 0.1], ['Corner', -0.6, 0.45], ['Back', Math.PI, 0.1], ['Left side', -Math.PI / 2, 0.1], ['From above', 0, 1.55]];
export const pictureNow = (glb) => { const job = line.then(() => draw(glb)); line = job.catch(() => {}); return job; };
export const sidesOf = (glb) => { const job = line.then(() => draw(glb, { sides: true })); line = job.catch(() => {}); return job; };      // (in the line: one small renderer for all)
const daylight = (day) => { thumbHemi.intensity = day ? 1.9 : 0.85; thumbSun.visible = thumbGround.visible = day; };
// how much there is to see: the changes of colour from dot to dot in a very small picture, less for what is black or burnt out
const LOOK = 40, eyeTarget = new THREE.WebGLRenderTarget(LOOK, LOOK), dots = new Uint8Array(LOOK * LOOK * 4);
const lookFrom = (f) => { stand(f, 0); thumbR.setRenderTarget(eyeTarget); thumbR.render(thumbScene, thumbCam); thumbR.readRenderTargetPixels(eyeTarget, 0, 0, LOOK, LOOK, dots); thumbR.setRenderTarget(null); let s = 0; for (let y = 0; y < LOOK - 1; y++) for (let x = 0; x < LOOK - 1; x++) { const i = (y * LOOK + x) * 4, l = dots[i] + dots[i + 1] + dots[i + 2]; let d = 0; for (let q = 0; q < 3; q++) d += Math.abs(dots[i + q] - dots[i + 4 + q]) + Math.abs(dots[i + q] - dots[i + LOOK * 4 + q]); const spread = Math.max(dots[i], dots[i + 1], dots[i + 2]) - Math.min(dots[i], dots[i + 1], dots[i + 2]); s += l < 24 ? -6 : Math.min(60, d) + spread * 0.25; } return Math.max(1, s / 1000); };
const stand = (f, turned) => { thumbCam.position.fromArray(f.p); thumbCam.rotation.set(-0.09, f.yaw + turned, 0, 'YXZ'); thumbCam.updateMatrixWorld(true); };
// a room with its own lamps on, in the small renderer; the lamps on the big screen are put back afterwards. fn() draws at once, without waiting for anything
function lit(g, fn) {
  const before = Object.fromEntries(Object.entries(lampUniforms).map(([k, u]) => [k, u.value?.clone && !u.value.isTexture ? u.value.clone() : u.value])), lights = [], day = thumbHemi.intensity;
  g.updateMatrixWorld(true); let all = new Set(); g.traverse(o => { if (o.userData.upgrades) all = new Set(o.userData.upgrades.map(u => u.id)); }); g.traverse(o => { const u = o.userData; if (u.zone || u.when && !passes(u.when, all)) o.visible = false; if (o.isLight) lights.push(o); if (o.isMesh) [].concat(o.material).forEach(patchMaterial); });
  const list = lights.map(l => { let when = null; for (let p = l; p && !when; p = p.parent) when = p.userData?.when || null; const f = { p: l.getWorldPosition(new THREE.Vector3()), color: l.color.clone(), intensity: l.intensity, range: l.distance || 8, when }; l.removeFromParent(); return f; }).filter(f => passes(f.when, all));
  lampUniforms.forgeLights.value = lampUniforms.forgeGrid.value = null; thumbScene.add(g); daylight(false); thumbCam.fov = 72; thumbCam.zoom = 1; thumbCam.near = 0.05; thumbCam.far = 120; thumbCam.updateProjectionMatrix();
  try { buildLamps(g, list, (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }); lampUniforms.forgeOn.value = list.length ? 1 : 0; if (!list.length) thumbHemi.intensity = 1.9; return fn(); }
  finally { thumbScene.remove(g); thumbHemi.intensity = day; lampUniforms.forgeLights.value?.dispose(); lampUniforms.forgeGrid.value?.dispose(); for (const [k, v] of Object.entries(before)) { if (v?.isVector3) lampUniforms[k].value.copy(v); else lampUniforms[k].value = v; } }
}
async function drawRoom(g, { quality, size, turn }) {
  const two = document.createElement('canvas'), pages = document.createElement('canvas');
  lit(g, () => {
    const f = bestSpot(g, 0, lookFrom); if (!f) return; const copy = (c, n, i) => c.getContext('2d').drawImage(thumbR.domElement, (i % 6) * n, Math.floor(i / 6) * n);
    two.width = two.height = size; sized(size); stand(f, 0); thumbR.render(thumbScene, thumbCam); copy(two, size, 0); if (!turn) return;
    pages.width = SMALL * 6; pages.height = SMALL * 4; sized(SMALL); for (let i = 0; i < TURN; i++) { stand(f, -i / TURN * 2 * Math.PI); thumbR.render(thumbScene, thumbCam); copy(pages, SMALL, i); }
  }); dispose(g); const one = await toBlob(two, quality); return turn ? { one, all: await toBlob(pages, 0.72) } : one;
}
// where to stand in the room on show (storey k), found once for each room and remembered
const spots = new Map();
async function spotIn(m, variant, glb, k) {
  const key = `spot|${m.path}@${variant}|${markOf(m)}|${k}`; if (spots.has(key)) return spots.get(key); let f = await stash.getRaw(key);
  if (!f) { const g = (await parse(glb)).scene; f = lit(g, () => bestSpot(g, k, lookFrom)); dispose(g); if (f) stash.putRaw(key, f); } spots.set(key, f); return f;
}
let kept = null; const fresh = new Map(), going = new Map();
export const pictures = () => (kept ??= fetch('/forge/pictures').then(r => r.json()).catch(() => ({})));
const LOOKS = 'm3';                                        // (another way of taking the pictures: all are taken again)
export const markOf = (m) => LOOKS + (m.text != null ? hashOf(m.text) : m.street ? hashOf(sourceText(m.file)) : hashFile(`/models/${m.path}.js`));
const street = import.meta.glob('/models/street/*.js', { query: '?raw', import: 'default', eager: true }), sourceText = (f) => street[f] || '';
// -> { url, old }: old = it shows an earlier look of the model, thumb() draws a new one
export async function pictureOf(m) { const all = await pictures(); return fresh.has(m.path) && fresh.get(m.path).mark === markOf(m) ? { url: fresh.get(m.path).url, turn: fresh.get(m.path).turn } : all[m.path] ? { url: `/pictures/${m.path}.webp?${all[m.path]}`, turn: all[m.path] === markOf(m) ? `/pictures/${m.path}.turn.webp?${all[m.path]}` : null, old: all[m.path] !== markOf(m) } : null; }
let line = Promise.resolve();
export async function thumb(path) {
  const m = typeof path === 'string' ? models.find(x => x.path === path) : path, have = await pictureOf(m); if (have && !have.old) return have.url;
  if (going.has(m.path)) return going.get(m.path);
  const job = line.then(async () => { const v = m.text != null ? { id: '' } : variantsOf(m.def)[0], out = await make(m, v), { one, all } = await draw(out.glb, { turn: true }), mark = markOf(m), url = URL.createObjectURL(one); fresh.set(m.path, { url, turn: URL.createObjectURL(all), mark }); const at = `/forge/picture?model=${encodeURIComponent(m.path)}&hash=${mark}`; fetch(`${at}&turn=1`, { method: 'POST', body: all }).then(() => fetch(at, { method: 'POST', body: one })).catch(() => {}); if (m.path.startsWith('mine/')) try { fetch(`${at}&sides=1`, { method: 'POST', body: await (await fetch(await draw(out.glb, { sides: true }))).blob() }).catch(() => {}); } catch { /* only its AI app would look at it */ } return url; }).finally(() => going.delete(m.path));
  line = job.catch(() => {}); going.set(m.path, job); return job;
}

export const room = roomTools({
  scene, camera, controls, canvas, $, buildPiece, canEdit: () => own,
  onReset: (quiet = false) => last && show(last.m, last.variant.id, { keep: true, quiet }).catch(() => {}),
  onUpgrades: () => relight(), spotOf: (k) => (last ? spotIn(last.m, last.variant.id, last.glb, k) : null),
  onWalk: (on) => { if (personObj) personObj.visible = !on && $('#person').checked; },
});
const rig = rigPanel({ $ });                                // (turning parts and paint: rig.js)
piecesPanel({ models, $, thumb, variantsOf, onAdd: (path, opts) => { const at = room.floorAt(); if (at) room.addPiece(path, { opts, at }); } });
if (import.meta.env.DEV) window.__forge = { rig, room, camera, scene, controls, renderer, lampUniforms, shown, models, thumb, draw, pictureOf };       // (for checking the page from the console)

parse(render(person, variantsOf(person)[0], config, 'person').glb).then(g => {
  personObj = g.scene; shadows(personObj); scene.add(personObj); personObj.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(patchMaterial); });
  personObj.visible = $('#person').checked; placePerson();
});
$('#person').addEventListener('change', (e) => { if (personObj) personObj.visible = e.target.checked; });

export const cam = { get: () => ({ p: camera.position.toArray(), t: controls.target.toArray() }), set: (c) => { camera.position.fromArray(c.p); controls.target.fromArray(c.t); } };
function size() { const r = canvas.parentElement.getBoundingClientRect(); if (!r.width || !r.height) return; renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); }
new ResizeObserver(size).observe(canvas.parentElement);
// only while the model page is open: the gallery costs nothing
export function run(on) { if (on === active) return; active = on; if (!on) room.leaveWalk(); else size(); clock.getDelta(); }
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  if (!active) return; const dt = clock.getDelta(); mixer?.update(dt); rig.tick(dt);
  if (!room.tick(dt)) controls.update(dt); cutTick(dt); renderer.render(scene, camera); tagTick();
});
