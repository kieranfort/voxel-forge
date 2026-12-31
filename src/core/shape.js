// ANY FINISHED MODEL AS CUBES AGAIN. Cars, buildings, trees and library models are each made in their own way, but all of them end as a .glb. So the other forms
// of a model (simpler.js: fewer, bigger cubes for far away; wear.js: damage, dirt, snow) start from that .glb: it is read back into one grid of cubes, changed there and
// meshed again. The model itself is never touched, and no program of a stranger runs here: a .glb is only numbers.
//   readShape(glb, { cube, states }) -> { cell (cm), bodies: [Body] }      a Body = one grid: everything that moves together (the car, each of its wheels)
//   Body: { name, joints, dims, min (cm), id (0 air, 1 inside, never seen, n + 2 = looks[n]), looks }
//   writeShape(shape, name) -> { glb, stats }
import { toGlb } from './glb.js';
const srgb = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055), lin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const HEX = (c) => `#${c.map(x => Math.round(255 * Math.max(0, Math.min(1, srgb(x)))).toString(16).padStart(2, '0')).join('')}`;
export const MOST = 26e6;                                   // cubes in one grid, air and all: more is not worth the wait

// ---- READING
export function parse(glb) {
  const d = new DataView(glb.buffer, glb.byteOffset, glb.byteLength); if (glb.byteLength < 28 || d.getUint32(0, true) !== 0x46546c67) throw new Error('That is not a 3D model.');
  const n = d.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + n))), bin = 28 + n;
  const read = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], at = glb.byteOffset + bin + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(glb.buffer.slice(at, at + a.count * size * T.BYTES_PER_ELEMENT)); };
  return { json, read };
}
const mul = (A, B) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c] + (c === 3 ? A[r * 4 + 3] : 0); return o; };
const ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function placed(n) {
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y - z * w) * b, 2 * (x * z + y * w) * c, t[0], 2 * (x * y + z * w) * a, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z - x * w) * c, t[1], 2 * (x * z - y * w) * a, 2 * (y * z + x * w) * b, (1 - 2 * (x * x + y * y)) * c, t[2]];
}
const kindOf = (m) => (m.extensions?.KHR_materials_emissive_strength || m.emissiveFactor?.some(x => x > 0) ? (m.alphaMode === 'BLEND' ? 'beam' : 'glow') : m.alphaMode === 'BLEND' ? 'glass' : m.extras?.paint ? 'paint' : /^gloss/.test(m.name || '') ? 'gloss' : (m.pbrMetallicRoughness?.metallicFactor ?? 0) > 0.2 ? 'metal' : 'matte');

// states: { part: level }, for a car's damage and windows (none: whole)
export function readShape(glb, { cube, states = {} } = {}) {
  const { json, read } = parse(glb), groups = new Map(), lights = [], mats = (json.materials || [{}]).map(m => ({ kind: kindOf(m), base: m.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1], slot: m.extras?.paint, slotHex: m.extras?.color, strength: m.extensions?.KHR_materials_emissive_strength?.emissiveStrength || 1.5, glow: m.emissiveFactor, metal: m.pbrMetallicRoughness?.metallicFactor || 0 }));
  const top = {}; for (const n of json.nodes) { const s = n.extras?.state; if (s) top[s.part] = Math.max(top[s.part] || 0, s.level); }
  const visit = (i, M, joints, part) => {
    const n = json.nodes[i], s = n.extras?.state; if (n.extras?.zone || (s && s.level !== Math.min(top[s.part], states[s.part] || 0))) return;
    const at = mul(M, placed(s ? { ...n, scale: undefined } : n)), j = n.extras?.joint, held = j ? [...joints, { name: j.name, axis: j.axis, limit: j.limit || undefined, radius: j.radius, at }] : joints; if (s) part = s.part.replace(/_damage$/, ''); else if (n.extras?.piece) part = n.extras.piece;
    if (n.extensions?.KHR_lights_punctual) { const L = json.extensions.KHR_lights_punctual.lights[n.extensions.KHR_lights_punctual.light]; lights.push({ at: [at[3], at[7], at[11]], color: HEX(L.color || [1, 1, 1]), intensity: L.intensity ?? 1, range: L.range || 8 }); }
    if (n.mesh != null) { const key = held.map(q => q.name).join('/'); if (!groups.has(key)) groups.set(key, { joints: held, list: [] }); groups.get(key).list.push({ mesh: json.meshes[n.mesh], at, part }); }
    for (const c of n.children || []) visit(c, at, held, part);
  };
  for (const i of json.scenes[json.scene || 0].nodes) visit(i, ONE, [], '');
  // the size of it all, and the grid's cube: no finer than what can be worked through
  const soup = [...groups.entries()].map(([key, g]) => {
    const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9], tris = [];
    for (const { mesh, at, part } of g.list) for (const p of mesh.primitives) {
      const P = read(p.attributes.POSITION), C = p.attributes.COLOR_0 != null ? read(p.attributes.COLOR_0) : null, wide = C ? C.length / (P.length / 3) : 3, I = p.indices != null ? read(p.indices) : Uint32Array.from({ length: P.length / 3 }, (_, i) => i), W = new Float32Array(P.length), unit = C instanceof Uint8Array ? 1 / 255 : C instanceof Uint16Array ? 1 / 65535 : 1;
      for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { const x = (at[k * 4] * P[i] + at[k * 4 + 1] * P[i + 1] + at[k * 4 + 2] * P[i + 2] + at[k * 4 + 3]) * 100; W[i + k] = x; if (x < min[k]) min[k] = x; if (x > max[k]) max[k] = x; }
      const flip = at[0] * (at[5] * at[10] - at[6] * at[9]) - at[1] * (at[4] * at[10] - at[6] * at[8]) + at[2] * (at[4] * at[9] - at[5] * at[8]) < 0; tris.push({ W, C, wide, unit, I, flip, mat: mats[p.material ?? 0], part });
    }
    return { key, joints: g.joints, min, max, tris };
  }).filter(b => b.tris.length);
  if (!soup.length) throw new Error('There is not one cube in it.');
  let cell = cube; const cubesIn = (b, c) => [0, 1, 2].reduce((s, k) => s * (Math.round((b.max[k] - b.min[k]) / c) + 2), 1); while (soup.some(b => cubesIn(b, cell) > MOST)) cell *= 1.25;
  return { cell, lights, bodies: soup.map(b => fill(b, cell)) };
}
// one grid from triangles: every cube just under the surface gets that surface's colour; what no air reaches is inside
function fill(b, cell) {
  const dims = [0, 1, 2].map(k => Math.max(1, Math.round((b.max[k] - b.min[k]) / cell)) + 2), min = b.min.map((x, k) => (x + b.max[k]) / 2 - dims[k] * cell / 2); min[1] = b.min[1] - cell;      // (one cube of air all round; the foot exactly on its cube)
  const [W, H, D] = dims, slot = new Int32Array(W * H * D).fill(-1), sum = [], kinds = [], parts = [''], kindIds = new Map(), kindList = [];
  
  // (pane: a house's windows are painted cubes, but they break like glass)
  const kindId = (t) => { const m = t.mat, key = [m.kind, m.slot, m.slotHex, m.strength, m.base[3], t.part].join('|'); if (!kindIds.has(key)) { kindIds.set(key, kindList.length); kindList.push({ kind: m.kind, slot: m.slot, slotHex: m.slotHex, strength: m.strength, opacity: m.base[3], part: t.part, ...(m.kind === 'matte' && /^glass/.test(t.part) ? { pane: true } : {}) }); } return kindIds.get(key); };
  const mark = (x, y, z, r, g, bl, kind, weak) => {
    const i = Math.floor((x - min[0]) / cell), j = Math.floor((y - min[1]) / cell), k = Math.floor((z - min[2]) / cell); if (i < 0 || j < 0 || k < 0 || i >= W || j >= H || k >= D) return; const at = (i * H + j) * D + k; let s = slot[at];
    if (s < 0) { s = slot[at] = kinds.length; kinds.push(kind); sum.push(r, g, bl, 1); return; } if (weak) return;
    const solid = (q) => (kindList[q].kind === 'glass' ? 0 : kindList[q].kind === 'glow' ? 2 : 1), a = solid(kind), o = solid(kinds[s]); if (a < o) return; const n = s * 4; if (a > o) { kinds[s] = kind; sum[n] = sum[n + 1] = sum[n + 2] = sum[n + 3] = 0; } sum[n] += r; sum[n + 1] += g; sum[n + 2] += bl; sum[n + 3]++;
  };
  const small = [];
  for (const t of b.tris) {
    const { W: P, C, I, wide, mat, unit } = t, kind = kindId(t), base = mat.kind === 'glow' ? (mat.glow || [1, 1, 1]) : mat.base; if (mat.kind === 'beam') continue;
    for (let q = 0; q < I.length; q += 3) {
      const a = I[q] * 3, e = I[q + 1] * 3, f = I[q + 2] * 3, ux = P[e] - P[a], uy = P[e + 1] - P[a + 1], uz = P[e + 2] - P[a + 2], vx = P[f] - P[a], vy = P[f + 1] - P[a + 1], vz = P[f + 2] - P[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz); if (L < 1e-9) continue; const sg = (t.flip ? -1 : 1) / L; nx *= sg; ny *= sg; nz *= sg;
      const N = [nx, ny, nz], ax = Math.abs(nx) >= Math.abs(ny) && Math.abs(nx) >= Math.abs(nz) ? 0 : Math.abs(ny) >= Math.abs(nz) ? 1 : 2, u = (ax + 1) % 3, w = (ax + 2) % 3, A = [P[a + u], P[a + w]], B = [P[e + u], P[e + w]], F = [P[f + u], P[f + w]];
      const col = (x, y, z) => { const c = [0, 0, 0]; for (let k = 0; k < 3; k++) c[k] = mat.kind === 'glow' ? base[k] : base[k] * (C ? (C[a / 3 * wide + k] * x + C[e / 3 * wide + k] * y + C[f / 3 * wide + k] * z) * unit : 1); return c; };
      const den = (B[1] - F[1]) * (A[0] - F[0]) + (F[0] - B[0]) * (A[1] - F[1]); let hit = false;
      const i0 = Math.ceil((Math.min(A[0], B[0], F[0]) - min[u]) / cell - 0.5 - 1e-4), i1 = Math.floor((Math.max(A[0], B[0], F[0]) - min[u]) / cell - 0.5 + 1e-4), j0 = Math.ceil((Math.min(A[1], B[1], F[1]) - min[w]) / cell - 0.5 - 1e-4), j1 = Math.floor((Math.max(A[1], B[1], F[1]) - min[w]) / cell - 0.5 + 1e-4);
      if (Math.abs(den) > 1e-9) for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const x = min[u] + (i + 0.5) * cell, y = min[w] + (j + 0.5) * cell, s = ((B[1] - F[1]) * (x - F[0]) + (F[0] - B[0]) * (y - F[1])) / den, r = ((F[1] - A[1]) * (x - F[0]) + (A[0] - F[0]) * (y - F[1])) / den, o = 1 - s - r; if (s < -1e-4 || r < -1e-4 || o < -1e-4) continue;
        const p = [0, 0, 0]; p[u] = x; p[w] = y; p[ax] = P[a + ax] * s + P[e + ax] * r + P[f + ax] * o - Math.sign(N[ax]) * cell * 0.499; const c = col(s, r, o); mark(p[0], p[1], p[2], c[0], c[1], c[2], kind, false); hit = true;
      }
      if (!hit && L > cell * cell * 0.15) { const c = col(1 / 3, 1 / 3, 1 / 3); small.push([(P[a] + P[e] + P[f]) / 3 - nx * cell * 0.3, (P[a + 1] + P[e + 1] + P[f + 1]) / 3 - ny * cell * 0.3, (P[a + 2] + P[e + 2] + P[f + 2]) / 3 - nz * cell * 0.3, ...c, kind, true]); }
    }
  }
  for (const s of small) mark(...s);      // (slivers count only where nothing else stands)
  const raw = [], back = new Map(), of = new Int32Array(kinds.length); for (let s = 0; s < kinds.length; s++) {
    const K = kindList[kinds[s]], n = Math.max(1, sum[s * 4 + 3]), c = [0, 1, 2].map(k => Math.round(srgb(Math.min(1, sum[s * 4 + k] / n)) * 42) / 42), key = `${kinds[s]}|${c}`; let i = back.get(key); if (i == null) { i = raw.length; back.set(key, i); raw.push({ ...K, rgb: c, n: 0 }); } raw[i].n++; of[s] = i; }
  const { looks, to } = fewer(raw, 14), id = new Uint16Array(slot.length); for (let i = 0; i < id.length; i++) if (slot[i] >= 0) id[i] = to[of[slot[i]]] + 2;
  const body = { name: b.key.split('/').pop() || 'body', joints: b.joints, dims, min, id, looks }; inside(body); return body;
}
// colours that are nearly the same become one: the most used ones first (near: how far apart, 0 to 255)
export function fewer(raw, near) {
  const order = raw.map((_, i) => i).sort((a, b) => raw[b].n - raw[a].n), looks = [], to = new Int32Array(raw.length);
  for (const i of order) { const r = raw[i]; let best = -1, d = near / 255; for (let k = 0; k < looks.length; k++) { const l = looks[k]; if (l.kind !== r.kind || l.slot !== r.slot || l.part !== r.part || l.opacity !== r.opacity) continue; const e = Math.hypot(l.rgb[0] - r.rgb[0], l.rgb[1] - r.rgb[1], l.rgb[2] - r.rgb[2]); if (e < d) { d = e; best = k; } } if (best < 0) { best = looks.length; looks.push({ ...r, n: 0 }); } looks[best].n += r.n; to[i] = best; }
  return { looks, to };
}
export const clear = (l) => l.kind === 'glass' && l.opacity < 0.8;      // (a car's nearly black glass hides what is behind it)
// what the air can't reach is inside (1); it stands on the ground, so no air comes from below (a house with no floor is not hollow); glass lets the look through unless `shut`
export function inside(b, shut = false) {
  const [W, H, D] = b.dims, { id } = b, seen = new Uint8Array(id.length), stack = new Int32Array(id.length), pass = b.looks.map(l => !shut && clear(l)); let n = 0; const go = (at) => { if (seen[at]) return; const v = id[at]; if (v > 1 && !pass[v - 2]) return; seen[at] = 1; stack[n++] = at; };
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { go((i * H + j) * D); go((i * H + j) * D + D - 1); } for (let i = 0; i < W; i++) for (let k = 0; k < D; k++) { go(i * H * D + k); go((i * H + H - 1) * D + k); } for (let j = 0; j < H; j++) for (let k = 0; k < D; k++) { go(j * D + k); go(((W - 1) * H + j) * D + k); }
  while (n) { const at = stack[--n], k = at % D, j = ((at - k) / D) % H, i = Math.floor(at / (H * D)); if (k > 0) go(at - 1); if (k < D - 1) go(at + 1); if (j > 1) go(at - D); if (j && j < H - 1) go(at + D); if (i > 0) go(at - H * D); if (i < W - 1) go(at + H * D); }
  for (let at = 0; at < id.length; at++) if (id[at] < 2) id[at] = seen[at] ? 0 : 1; return b;
}

// ---- WRITING: every flat stretch of one colour is one rectangle. The shade that differs from cube to cube is the small grain picture, so it costs no triangles
const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
function meshOf(b, cell, plain) {
  const { dims, id, looks, min } = b, [W, H, D] = dims, st = [H * D, D, 1], out = new Map(), glass = looks.map(clear); let triangles = 0, cubes = 0; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const metre = cell / 100, group = (l) => { if (plain && l.kind !== 'glow' && !(l.kind === 'glass' && clear(l))) l = { ...l, kind: 'matte' };
    const hex = l.kind === 'glow' ? HEX(l.rgb.map(lin)) : l.slotHex, grain = plain || l.kind === 'glow' || l.kind === 'glass' ? 0 : 0.12, key = l.kind === 'paint' ? `paint:${l.slot}` : l.kind === 'glow' ? `glow:${hex}` : l.kind === 'glass' ? `glass:${l.opacity}` : l.kind;
    if (!out.has(key)) out.set(key, { look: { key, kind: l.kind === 'paint' || l.kind === 'gloss' ? 'metal' : l.kind, grain, pattern: 'noise', grime: 0.3, ...(l.kind === 'paint' ? { slot: l.slot, color: hex } : l.kind === 'glow' ? { color: hex, strength: l.strength } : l.kind === 'glass' ? { opacity: l.opacity } : {}) }, pos: [], nor: [], col: [], uv: [], idx: [] }); return out.get(key); };
  const tint = looks.map(l => { const c = l.rgb.map(lin); if (plain || l.kind !== 'paint') return c.map(x => Math.min(1, x * 1.06)); const s = [1, 3, 5].map(i => lin(parseInt(l.slotHex.slice(i, i + 2), 16) / 255)); const k = c.reduce((q, x) => q + x, 0) / Math.max(0.02, s.reduce((q, x) => q + x, 0)); return [k, k, k].map(x => Math.min(1, x)); });
  const shown = new Uint8Array(id.length);
  for (const [ax, sg] of FACES) {
    const u = (ax + 1) % 3, w = (ax + 2) % 3, U = dims[u], V = dims[w], mask = new Int32Array(U * V), step = sg * st[ax];
    for (let l = 1; l < dims[ax] - 1; l++) {
      let any = false; for (let c = 0; c < V; c++) for (let a = 0; a < U; a++) { const at = l * st[ax] + a * st[u] + c * st[w], v = id[at]; let m = 0; if (v > 1) { const o = id[at + step]; if (o === 0 || (o > 1 && glass[o - 2] && !glass[v - 2])) { m = v; shown[at] = 1; any = true; } } mask[c * U + a] = m; }
      if (!any) continue;
      for (let c = 0; c < V; c++) for (let a = 0; a < U; a++) {
        const m = mask[c * U + a]; if (!m) continue; let e = a + 1, f = c + 1; while (e < U && mask[c * U + e] === m) e++; grow: for (; f < V; f++) for (let i = a; i < e; i++) if (mask[f * U + i] !== m) break grow; for (let q = c; q < f; q++) mask.fill(0, q * U + a, q * U + e);
        const L = looks[m - 2], g = group(L), o = g.pos.length / 3, t = tint[m - 2], plane = min[ax] / 100 + (sg > 0 ? l + 1 : l) * metre;
        for (const [p, q] of [[a, c], [e, c], [e, f], [a, f]]) { const P = [0, 0, 0]; P[ax] = plane; P[u] = min[u] / 100 + p * metre; P[w] = min[w] / 100 + q * metre; g.pos.push(...P); for (let k = 0; k < 3; k++) { if (P[k] < lo[k]) lo[k] = P[k]; if (P[k] > hi[k]) hi[k] = P[k]; } const n = [0, 0, 0]; n[ax] = sg; g.nor.push(...n); g.col.push(...t); g.uv.push((p + l * 7) / 64, (q + l * 13) / 64); }
        if (sg > 0) g.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else g.idx.push(o, o + 2, o + 1, o, o + 3, o + 2); triangles += 2;
      }
    }
  }
  for (let i = 0; i < shown.length; i++) cubes += shown[i];
  return { groups: [...out.values()].map(g => ({ look: g.look, positions: new Float32Array(g.pos), normals: new Float32Array(g.nor), colors: new Float32Array(g.col), uvs: g.look.grain ? new Float32Array(g.uv) : null, indices: new Uint32Array(g.idx) })), triangles, cubes, min: lo, max: hi };
}
// still: everything in one piece, no turning parts (fewest draws); plain: one kind of surface for all that is neither glass nor lamp, without the grain picture
export function writeShape(shape, name = 'model', { still = false, plain = false } = {}) {
  const meshes = [], nodes = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], joints = new Map(); let triangles = 0, cubes = 0, draws = 0;
  for (const b of shape.bodies) {
    const m = meshOf(b, shape.cell, plain); if (!m.triangles) continue; triangles += m.triangles; cubes += m.cubes; draws += m.groups.length; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.min[k]); hi[k] = Math.max(hi[k], m.max[k]); }
    const list = b.joints.map((j, i) => { const key = b.joints.slice(0, i + 1).map(q => q.name).join('/'); if (!joints.has(key)) joints.set(key, { name: j.name, axis: j.axis, limit: j.limit, radius: j.radius, rot: 0, t: [j.at[3], j.at[7], j.at[11]] }); return joints.get(key); });
    nodes.push({ name: b.name === 'body' ? name : b.name, mesh: meshes.length, t: [0, 0, 0], rot: 0, ...(list.length ? { joints: list } : {}) }); meshes.push({ name: b.name === 'body' ? name : b.name, groups: m.groups });
  }
  if (!meshes.length) throw new Error('There is nothing left of it.');
  if (still && meshes.length) {
    const by = new Map(); for (const m of meshes) for (const g of m.groups) { if (!by.has(g.look.key)) by.set(g.look.key, []); by.get(g.look.key).push(g); } const join = (l, k, T) => { const a = new T(l.reduce((n, g) => n + g[k].length, 0)); let at = 0; for (const g of l) { a.set(g[k], at); at += g[k].length; } return a; };
    const groups = [...by.values()].map(l => { let base = 0; const idx = l.map(g => { const i = g.indices.map(x => x + base); base += g.positions.length / 3; return { i }; }); return { look: l[0].look, positions: join(l, 'positions', Float32Array), normals: join(l, 'normals', Float32Array), colors: join(l, 'colors', Float32Array), uvs: l[0].uvs ? join(l, 'uvs', Float32Array) : null, indices: join(idx, 'i', Uint32Array) }; });
    meshes.splice(0, meshes.length, { name, groups }); nodes.splice(0, nodes.length, { name, mesh: 0, t: [0, 0, 0], rot: 0 }); draws = groups.length;
  }
  for (const L of shape.lights || []) nodes.push({ name: 'light', light: { color: L.color, intensity: L.intensity, range: L.range }, t: L.at, rot: 0 });
  return { glb: toGlb({ name, meshes, nodes }), stats: { size: [0, 1, 2].map(k => hi[k] - lo[k]), triangles, cubes, draws, cube: shape.cell, pieces: meshes.length, kinds: meshes.length, lights: (shape.lights || []).length, warnings: [], faults: [] } };
}
// how many cubes there are to see
export const count = (shape) => shape.bodies.reduce((n, b) => { const { id, dims: [, H, D] } = b, see = b.looks.map(clear); for (let at = 0; at < id.length; at++) { if (id[at] < 2) continue; for (const d of [1, -1, D, -D, H * D, -H * D]) { const o = id[at + d]; if (o === 0 || (o > 1 && see[o - 2] && !see[id[at] - 2])) { n++; break; } } } return n; }, 0);
// the same numbers for a model as it is: what is in the file, counted (whole: only what a car shows at rest)
export function measure(glb) {
  const { json } = parse(glb); let triangles = 0, draws = 0; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const visit = (i, M) => { const n = json.nodes[i], s = n.extras?.state; if (n.extras?.zone || s?.level) return; const at = mul(M, placed(n)); if (n.mesh != null) for (const p of json.meshes[n.mesh].primitives) { triangles += (p.indices != null ? json.accessors[p.indices] : json.accessors[p.attributes.POSITION]).count / 3; draws++; const A = json.accessors[p.attributes.POSITION]; for (let q = 0; q < 8; q++) { const v = [0, 1, 2].map(k => (q >> k & 1 ? A.max[k] : A.min[k])); for (let k = 0; k < 3; k++) { const x = at[k * 4] * v[0] + at[k * 4 + 1] * v[1] + at[k * 4 + 2] * v[2] + at[k * 4 + 3]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); } } } for (const c of n.children || []) visit(c, at); };
  for (const i of json.scenes[json.scene || 0].nodes) visit(i, ONE); return { triangles, draws, bytes: glb.byteLength, size: [0, 1, 2].map(k => hi[k] - lo[k]) };
}
