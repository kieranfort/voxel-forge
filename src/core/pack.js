// THE LAST TOUCH ON A .glb, whatever made it: smaller numbers, another origin, named points, collision boxes for Godot. And a .zip for several files at once.
import { parse } from './shape.js';
function build(json, parts) {                                // parts: the bytes of every buffer view, in their order
  let at = 0; const views = json.bufferViews; parts.forEach((p, i) => { views[i].byteOffset = at; views[i].byteLength = p.byteLength; views[i].buffer = 0; at += p.byteLength + ((4 - (p.byteLength % 4)) % 4); }); json.buffers = [{ byteLength: at }];
  let text = new TextEncoder().encode(JSON.stringify(json)); if (text.length % 4) { const t = new Uint8Array(Math.ceil(text.length / 4) * 4).fill(32); t.set(text); text = t; }
  const out = new Uint8Array(28 + text.length + at), d = new DataView(out.buffer); [0x46546c67, 2, out.length, text.length, 0x4e4f534a].forEach((x, i) => d.setUint32(i * 4, x, true)); out.set(text, 20); d.setUint32(20 + text.length, at, true); d.setUint32(24 + text.length, 0x004e4942, true);
  parts.forEach((p, i) => out.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), 28 + text.length + views[i].byteOffset)); return out;
}
const bytesOf = (glb, json) => { const n = new DataView(glb.buffer, glb.byteOffset, glb.byteLength).getUint32(12, true); return (json.bufferViews || []).map(v => glb.slice(28 + n + (v.byteOffset || 0), 28 + n + (v.byteOffset || 0) + v.byteLength)); };

// Only what you see: a car carries its dented panels and broken windows along, hidden, and only a program that knows about them hides them. Any other would show all of them at once, so they (and empty zones) are left out.
export function seen(glb) {
  const { json } = parse(glb), out = (n) => n.extras?.zone || n.extras?.state?.level; if (!json.nodes.some(out)) return glb; const J = structuredClone(json), all = bytesOf(glb, json), keep = new Map(), nodes = [], meshes = new Map(), accs = new Map(), views = new Map(), M = [], A = [], V = [], parts = [];
  const once = (map, list, i, make) => { if (i == null) return undefined; if (!map.has(i)) { map.set(i, list.length); list.push(null); list[map.get(i)] = make(i); } return map.get(i); }, view = (i) => once(views, V, i, k => { parts[views.get(k)] = all[k]; return { ...J.bufferViews[k] }; }), acc = (i) => once(accs, A, i, k => ({ ...J.accessors[k], bufferView: view(J.accessors[k].bufferView) }));
  const mesh = (i) => once(meshes, M, i, k => ({ ...J.meshes[k], primitives: J.meshes[k].primitives.map(p => ({ ...p, attributes: Object.fromEntries(Object.entries(p.attributes).map(([n, a]) => [n, acc(a)])), ...(p.indices != null ? { indices: acc(p.indices) } : {}) })) }));
  const node = (i) => once(keep, nodes, i, k => { const n = { ...J.nodes[k] }; if (n.mesh != null) n.mesh = mesh(n.mesh); if (n.extras?.state) { n.extras = { ...n.extras }; delete n.extras.state; } if (n.children) { n.children = n.children.filter(c => !out(J.nodes[c])).map(node); if (!n.children.length) delete n.children; } return n; });
  for (const s of J.scenes) s.nodes = s.nodes.filter(i => !out(J.nodes[i])).map(node); for (const im of J.images || []) if (im.bufferView != null) im.bufferView = view(im.bufferView); Object.assign(J, { nodes, meshes: M, accessors: A, bufferViews: V }); delete J.animations; return build(J, parts);
}
// The same triangles in fewer bytes. Places and directions as whole numbers (KHR_mesh_quantization: three.js, Babylon, Godot, Unity's glTFast and Blender read it), colours in two bytes. What the graphics card has to draw stays the same: this is about
// loading and memory, not about speed.
export function pack(glb) {
  const { json, read } = parse(glb), parts = bytesOf(glb, json), done = new Map(), J = structuredClone(json); if (J.extensionsRequired?.includes('KHR_mesh_quantization')) return glb;
  const set = (acc, arr, type, comp, more) => { const a = J.accessors[acc], v = a.bufferView; parts[v] = new Uint8Array(arr.buffer); J.bufferViews[v] = { buffer: 0, target: 34962, ...more.view }; J.accessors[acc] = { bufferView: v, componentType: comp, count: a.count, type, ...more.acc }; };
  J.meshes?.forEach((m, mi) => { if (m.primitives.some(p => p.attributes.NORMAL == null)) return;      // (collision boxes: a few numbers, left as they are)
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of m.primitives) { const a = json.accessors[p.attributes.POSITION]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a.min[k]); hi[k] = Math.max(hi[k], a.max[k]); } }
    const mid = lo.map((x, k) => (x + hi[k]) / 2), step = Math.max(...hi.map((x, k) => x - lo[k]), 1e-6) / 2 / 32000; done.set(mi, { mid, step });
    for (const p of m.primitives) {
      const A = p.attributes, P = read(A.POSITION), n = P.length / 3, q = new Int16Array(n * 4), mn = [32767, 32767, 32767], mx = [-32767, -32767, -32767]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const x = Math.round((P[i * 3 + k] - mid[k]) / step); q[i * 4 + k] = x; if (x < mn[k]) mn[k] = x; if (x > mx[k]) mx[k] = x; } set(A.POSITION, q, 'VEC3', 5122, { view: { byteStride: 8 }, acc: { min: mn, max: mx } });
      const N = read(A.NORMAL), b = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) b[i * 4 + k] = Math.round(N[i * 3 + k] * 127); set(A.NORMAL, b, 'VEC3', 5120, { view: { byteStride: 4 }, acc: { normalized: true } });
      if (A.COLOR_0 != null && json.accessors[A.COLOR_0].componentType === 5126) { const C = read(A.COLOR_0), w = C.length / n, c = new Uint16Array(n * 4).fill(65535); for (let i = 0; i < n; i++) for (let k = 0; k < Math.min(4, w); k++) c[i * 4 + k] = Math.round(Math.max(0, Math.min(1, C[i * w + k])) * 65535); set(A.COLOR_0, c, 'VEC4', 5123, { view: {}, acc: { normalized: true } }); }
      const I = json.accessors[p.indices]; if (I.componentType === 5125 && n < 65536) { const v = I.bufferView; parts[v] = new Uint8Array(Uint16Array.from(read(p.indices)).buffer); J.accessors[p.indices] = { bufferView: v, componentType: 5123, count: I.count, type: 'SCALAR' }; }
    }
  });
  // (a mesh in whole numbers needs a node of its own that brings it back to its size)
  const count = J.nodes.length; for (let i = 0; i < count; i++) { const n = J.nodes[i]; if (n.mesh == null || !done.has(n.mesh)) continue; const { mid, step } = done.get(n.mesh); J.nodes.push({ name: `${n.name || 'mesh'}_shape`, mesh: n.mesh, translation: mid, scale: [step, step, step] }); delete n.mesh; n.children = [...(n.children || []), J.nodes.length - 1]; }
  J.extensionsUsed = [...new Set([...(J.extensionsUsed || []), 'KHR_mesh_quantization'])]; J.extensionsRequired = [...new Set([...(J.extensionsRequired || []), 'KHR_mesh_quantization'])]; return build(J, parts);
}
// move: [x, y, z] metres, everything is shifted by it (the origin goes the other way); points: [{ name, at }] become empty nodes; boxes: [{ part, min, max }] become Godot's "-colonly" nodes
export function finish(glb, { move = null, points = [], boxes = null, extras = null } = {}) {
  if (!move?.some(x => x) && !points.length && !boxes?.length && !extras) return glb; const { json } = parse(glb), J = structuredClone(json), parts = bytesOf(glb, json), scene = J.scenes[J.scene || 0], add = [];
  for (const p of points) add.push(J.nodes.push({ name: p.name, translation: p.at, extras: { point: true } }) - 1);
  if (boxes?.length) {
    const P = [], I = []; for (let q = 0; q < 8; q++) P.push(q & 1 ? 0.5 : -0.5, q & 2 ? 0.5 : -0.5, q & 4 ? 0.5 : -0.5); I.push(0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5);
    const view = (a, target) => { J.bufferViews.push({ buffer: 0, target }); parts.push(new Uint8Array(a.buffer)); return J.bufferViews.length - 1; }, pos = J.accessors.push({ bufferView: view(new Float32Array(P), 34962), componentType: 5126, count: 8, type: 'VEC3', min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] }) - 1, idx = J.accessors.push({ bufferView: view(new Uint16Array(I), 34963), componentType: 5123, count: 36, type: 'SCALAR' }) - 1, mesh = J.meshes.push({ name: 'collision', primitives: [{ attributes: { POSITION: pos }, indices: idx }] }) - 1;
    boxes.forEach((b, i) => add.push(J.nodes.push({ name: `${b.part}_${i + 1}-colonly`, mesh, translation: b.min.map((x, k) => (x + b.max[k]) / 2), scale: b.min.map((x, k) => Math.max(0.001, b.max[k] - x)) }) - 1));
  }
  const root = J.nodes.push({ name: scene.name || J.nodes[scene.nodes[0]].name || 'model', children: [...scene.nodes, ...add], ...(move?.some(x => x) ? { translation: move } : {}), ...(extras ? { extras } : {}) }) - 1; scene.nodes = [root]; return build(J, parts);
}
export const ORIGINS = [{ id: 'ground', name: 'Middle, on the ground' }, { id: 'middle', name: 'The very middle' }, { id: 'corner', name: 'Back left corner' }];
export const originMove = (id, size) => (id === 'middle' ? [0, -size[1] / 2, 0] : id === 'corner' ? [size[0] / 2, 0, size[2] / 2] : [0, 0, 0]);

// a .zip without squeezing (a .glb hardly gets smaller): [{ name, data: Uint8Array | string }] -> Uint8Array
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function zip(files) {
  const enc = new TextEncoder(), list = files.map(f => { const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data; let c = 0xffffffff; for (let i = 0; i < data.length; i++) c = TABLE[(c ^ data[i]) & 255] ^ (c >>> 8); return { name: enc.encode(f.name), data, crc: (c ^ 0xffffffff) >>> 0 }; });
  const total = list.reduce((n, f) => n + 76 + f.name.length * 2 + f.data.length, 22), out = new Uint8Array(total), d = new DataView(out.buffer), day = new Date(), date = ((day.getFullYear() - 1980) << 9) | ((day.getMonth() + 1) << 5) | day.getDate(), time = (day.getHours() << 11) | (day.getMinutes() << 5); let at = 0;
  const head = (f, o) => { d.setUint16(o, 20, true); d.setUint16(o + 2, 0x800, true); d.setUint16(o + 6, time, true); d.setUint16(o + 8, date, true); d.setUint32(o + 10, f.crc, true); d.setUint32(o + 14, f.data.length, true); d.setUint32(o + 18, f.data.length, true); d.setUint16(o + 22, f.name.length, true); };
  for (const f of list) { f.at = at; d.setUint32(at, 0x04034b50, true); head(f, at + 4); out.set(f.name, at + 30); out.set(f.data, at + 30 + f.name.length); at += 30 + f.name.length + f.data.length; } const start = at;
  for (const f of list) { d.setUint32(at, 0x02014b50, true); d.setUint16(at + 4, 20, true); head(f, at + 6); d.setUint32(at + 42, f.at, true); out.set(f.name, at + 46); at += 46 + f.name.length; } d.setUint32(at, 0x06054b50, true); d.setUint16(at + 8, list.length, true); d.setUint16(at + 10, list.length, true); d.setUint32(at + 12, at - start, true); d.setUint32(at + 16, start, true); return out;
}
