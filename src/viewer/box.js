// THE LOCKED BOX. Models are little programs, and some were written by strangers or by an AI. So a model is never run in this page (which may read and write
// files) nor in Node, but in here: a frame of no origin (sandbox without allow-same-origin) whose rules (CSP) let nothing in or out, and in it a worker that is
// thrown away afterwards. All that comes back is a finished .glb and its numbers, and even that is looked at before it is used (checked()).
//   build(text, variant) -> { glb, stats, about }      text = the model's file; it may import 'voxel-forge/parts' and nothing else
// The models in models/ are this collection's own code, as trusted as the tool itself: those are built in the page (view.js), in pieces, and are kept.
import config from '../../forge.config.js';
import { reading } from '../core/inspect.js';
import { readCard } from '../core/card.js';
const core = import.meta.glob(['/src/core/*.js', '/models/_parts.js'], { query: '?raw', import: 'default', eager: true });

const WORKER = String.raw`
let files = {}; const urls = new Map();
const near = (from, to) => { if (to === 'voxel-forge/parts') return '/models/_parts.js'; if (to[0] === '/') return to; if (to[0] !== '.') return null; const p = from.split('/'); p.pop(); for (const s of to.split('/')) { if (s === '..') p.pop(); else if (s !== '.') p.push(s); } return p.join('/'); };
function link(path, way = []) {
  if (urls.has(path)) return urls.get(path); if (way.includes(path)) throw new Error('Files that use each other: ' + path); if (files[path] == null) throw new Error('There is no file ' + path);
  const text = files[path].replace(/((?:^|[;\n}])\s*(?:import|export)\b[^'";]*?(?:\bfrom\s*)?)(['"])([^'"\n]+)\2/g, (all, a, q, to) => { if (!/\bfrom\s*$|^[;\n}\s]*import\s*$/.test(a)) return all; const f = near(path, to); if (!f || files[f] == null) throw new Error('This model asks for "' + to + '", which is not here. Only "voxel-forge/parts" can be imported.'); return a + q + link(f, [...way, path]) + q; });
  const url = URL.createObjectURL(new Blob([text], { type: 'text/javascript' })); urls.set(path, url); return url;
}
onmessage = async ({ data }) => {
  try {
    for (const k in data.files) if (files[k] == null) files[k] = data.files[k];
    const core = await import(link('/src/core/index.js')); const def = (await import(link(data.entry))).default; if (def?.detail === 'low' && def.relief === undefined && Object.isExtensible(def)) def.relief = false; let glb, stats, variants;
    if (!def) throw new Error('The file has no "export default { ... }".');
    if (typeof def.build !== 'function') throw new Error('The model has no build(v) { ... }.');
    variants = core.variantsOf(def); const v = variants.find(x => x.id === data.variant) || variants[0]; ({ glb, stats } = core.render(def, v, data.config, String(def.name || 'model'), null));
    if (!stats.triangles) throw new Error('The model is empty: build(v) drew no cubes.');
    postMessage({ ok: true, glb, stats, about: { name: String(def.name || ''), stage: String(def.stage || ''), detail: String(def.detail || ''), variants: variants.slice(0, 40).map(x => ({ id: String(x.id), label: String(x.label || x.id) })) } }, [glb.buffer]);
  } catch (e) { postMessage({ ok: false, error: String(e && e.message || e).slice(0, 600), where: String(e && e.stack || '').split('\n').slice(0, 4).join('\n').slice(0, 900) }); }
};
onunhandledrejection = (e) => { e.preventDefault(); postMessage({ ok: false, error: String(e.reason && e.reason.message || e.reason).slice(0, 600) }); };
`;
const FRAME = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:"><script>
let source = null;
const make = () => new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));      // (a plain worker: a frame of no origin may not start a module one)
addEventListener('message', (e) => {
  if (e.source !== parent) return; const m = e.data; if (m.worker) { source = m.worker; return; }
  const w = make();
  let over = false; const end = (r, move) => { if (over) return; over = true; clearTimeout(t); w.onmessage = w.onerror = null; w.terminate(); parent.postMessage({ id: m.id, r }, '*', move || []); };
  const t = setTimeout(() => end({ ok: false, error: 'It took too long to build, so it was stopped.' }), m.ms);
  w.onmessage = (x) => { const r = x.data; if (r && r.ok && r.glb instanceof Uint8Array) end(r, [r.glb.buffer]); else end({ ok: false, error: String(r && r.error || 'It did not work.'), where: String(r && r.where || '') }); };
  w.onerror = (x) => { x.preventDefault(); end({ ok: false, error: x.message || 'The model could not be read.' }); };
  w.postMessage(m.work);
});
parent.postMessage({ ready: true }, '*');
<\/script>`;

const wait = new Map(); let next = 1, frame = null, ready = null;
function open() {
  if (ready) return ready;
  frame = Object.assign(document.createElement('iframe'), { title: 'Where models are built', tabIndex: -1 }); frame.setAttribute('sandbox', 'allow-scripts'); frame.setAttribute('aria-hidden', 'true'); frame.className = 'box'; frame.srcdoc = FRAME;
  ready = new Promise(ok => addEventListener('message', (e) => {
    if (e.source !== frame.contentWindow) return;
    if (e.data?.ready) { frame.contentWindow.postMessage({ worker: WORKER }, '*'); ok(); return; }
    const w = wait.get(e.data?.id); if (!w) return; wait.delete(e.data.id); w(e.data.r);
  }));
  document.body.append(frame); return ready;
}
const text = (s, n = 80) => String(s ?? '').slice(0, n), num = (x) => (Number.isFinite(+x) ? +x : 0);
// what came out of the box: a .glb that asks for nothing from outside, and plain numbers and words
function checked(r) {
  const g = r.glb, d = new DataView(g.buffer, g.byteOffset, g.byteLength); if (g.byteLength < 28 || d.getUint32(0, true) !== 0x46546c67) throw new Error('What came out is not a 3D model.');
  if (g.byteLength > 80e6) throw new Error('The model is too big.');
  const json = JSON.parse(new TextDecoder().decode(g.subarray(20, 20 + d.getUint32(12, true))));
  if ([...(json.buffers || []), ...(json.images || [])].some(x => x.uri != null)) throw new Error('The model asks for something from outside.');
  const s = r.stats || {}, a = r.about || {};
  return { glb: g, about: { name: text(a.name), stage: text(a.stage, 20), detail: text(a.detail, 20), variants: (Array.isArray(a.variants) ? a.variants : []).slice(0, 40).map(v => ({ id: /^[\w\-]*$/.test(v?.id) ? v.id : '', label: text(v?.label, 40) })) },
    stats: { size: [0, 1, 2].map(k => num(s.size?.[k])), triangles: num(s.triangles), cubes: num(s.cubes), pieces: num(s.pieces), kinds: num(s.kinds), lights: num(s.lights), faults: (Array.isArray(s.faults) ? s.faults : []).slice(0, 12).map(f => ({ id: text(f?.id, 20), weight: num(f?.weight), text: text(f?.text, 160), tell: text(f?.tell, 900) })), level: s.level ? { name: text(s.level.name, 20), res: num(s.level.res) } : null, warnings: (Array.isArray(s.warnings) ? s.warnings : []).slice(0, 30).map(w => text(w, 240)) } };
}
export async function build(text1, variant = '', ms = 45000) {
  await open(); const id = next++, plain = JSON.parse(JSON.stringify({ detail: config.detail, budget: config.budget, inspect: { kind: readCard(text1).card?.category || 'things' } }));
  const r = await new Promise(ok => { wait.set(id, ok); frame.contentWindow.postMessage({ id, ms, work: { files: { ...core, '/library/model.js': String(text1) }, entry: '/library/model.js', variant, config: plain } }, '*'); });
  if (!r.ok) throw Object.assign(new Error(text(r.error, 600)), { where: text(r.where, 900) });
  const out = checked(r); out.stats.faults.push(...reading(readCard(text1).code)); return out;
}
