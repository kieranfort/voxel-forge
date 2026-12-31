// Real cubes (cubes.js: trees, lamps) as a .glb, with the same numbers next to it as every other model has.
import { mesh } from './cubes.js';
export function cubesGlb(cubes, name = 'model') {
  const g = mesh(cubes), n = g.pos.length / 3, pos = new Float32Array(g.pos), nor = new Float32Array(g.nor), col = new Float32Array(n * 3), idx = new Uint32Array(g.idx), min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { col[i * 3 + k] = Math.min(1, g.col[i * 4 + k]); min[k] = Math.min(min[k], pos[i * 3 + k]); max[k] = Math.max(max[k], pos[i * 3 + k]); }
  const mid = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2]; for (let i = 0; i < pos.length; i++) pos[i] -= mid[i % 3]; for (let k = 0; k < 3; k++) { min[k] = Math.fround(min[k] - mid[k]); max[k] = Math.fround(max[k] - mid[k]); }
  for (let k = 0; k < 3; k++) { min[k] = Infinity; max[k] = -Infinity; } for (let i = 0; i < pos.length; i++) { min[i % 3] = Math.min(min[i % 3], pos[i]); max[i % 3] = Math.max(max[i % 3], pos[i]); }
  const parts = [pos, nor, col, idx], views = []; let at = 0; for (const p of parts) { views.push({ buffer: 0, byteOffset: at, byteLength: p.byteLength, target: p === idx ? 34963 : 34962 }); at += p.byteLength; }
  const json = { asset: { version: '2.0', generator: 'Voxel Forge' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }], meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ name: 'cubes', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.92 } }], buffers: [{ byteLength: at }], bufferViews: views,
    accessors: [{ bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min, max }, { bufferView: 1, componentType: 5126, count: n, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: n, type: 'VEC3' }, { bufferView: 3, componentType: 5125, count: idx.length, type: 'SCALAR' }] };
  let text = new TextEncoder().encode(JSON.stringify(json)); if (text.length % 4) { const t = new Uint8Array(Math.ceil(text.length / 4) * 4).fill(32); t.set(text); text = t; }
  const glb = new Uint8Array(28 + text.length + at), d = new DataView(glb.buffer); [0x46546c67, 2, glb.length, text.length, 0x4e4f534a].forEach((x, i) => d.setUint32(i * 4, x, true)); glb.set(text, 20); d.setUint32(20 + text.length, at, true); d.setUint32(24 + text.length, 0x004e4942, true);
  parts.reduce((o, p) => { glb.set(new Uint8Array(p.buffer), o); return o + p.byteLength; }, 28 + text.length);
  return { glb, stats: { cube: Math.min(...cubes.grids.map(q => q.u)), size: [0, 1, 2].map(k => max[k] - min[k]), triangles: idx.length / 3, cubes: cubes.grids.reduce((s, q) => s + q.m.size, 0), pieces: 1, kinds: 1, lights: 0, warnings: [] } };
}
