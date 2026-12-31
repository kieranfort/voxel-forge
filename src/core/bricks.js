// CUBES -> BRICKS (a detail level with `bricks: true`: cars). Not one shape with a grain drawn on it: touching cubes of one colour are joined into blocks of DIFFERENT sizes
// (mostly 2 to 4 cubes long), and every block is a real thing of its own: its own shade of the colour, a cut edge all round that catches the light, a dark seam to the next block.
//   meshBricks(v) -> the same as meshVoxels
//   v.cuts  [{ axis: 0 | 1 | 2, at: a cube's index, from, to (cube rows, y) }]  no block runs across it and the seam there is wide and black: the gaps round a door
//   v.ghost(x, y, z) -> true where another piece of the same model stands: no edge shines there
//   v.bevel  how wide the cut edges are in cm (none: 1.1, a car's);  v.plain = true: no cut edges at all, two triangles a face, blocks as big as they come (light far copies)
//   v.huge = true: with plain, blocks up to 80 cubes long (the lightest far copies)
//   v.sheet = true: the lightest of all, for far copies: no blocks, every flat stretch of one colour is ONE rectangle; nothing is drawn from below
//   v.seams = false: no line between blocks that lie side by side, only their different shades (pixels); the edges in the open stay cut (buildings)
//   v.long(x, y, z) -> how many times longer than usual the blocks there may be (sides nobody stands close to: fewer triangles)
//   v.bare(n, x, y, z) -> true: this side (n = [0, -1, 0]: from below) of the block there gets no cut edges
//   v.loose(x, y, z) -> 0..1: how far the block starting there was knocked askew (a crash)
import { material, linear } from './palette.js';

const BEVEL = 1.1, CUT = 1.7, HEAD = 5;                   // cm: the cut edge, a door's gap; HEAD: how much brighter than its colour an edge can be (the paint's material is 1 + HEAD times the colour)
const AO = [0.42, 0.6, 0.8, 1];
const hash = (x, y, z, s) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const O = 512, K = (x, y, z) => ((x + O) * 1024 + (y + O)) * 1024 + (z + O);

export { HEAD };
export function lookOf(m) {
  if (m.kind === 'glow') return { key: `glow:${m.name}`, kind: 'glow', color: m.color, strength: m.strength ?? 1.5 };
  if (m.kind === 'glass') return { key: `glass:${m.opacity ?? 0.3}:bricks`, kind: 'glass', opacity: m.opacity ?? 0.3, grain: 0, pattern: 'bricks' };
  const kind = m.kind === 'metal' ? 'gloss' : m.kind;
  if (m.slot) return { key: `paint:${m.slot}:${m.color}:bricks`, kind, grain: HEAD, pattern: 'bricks', slot: m.slot, color: m.color };
  return { key: `${kind}:bricks`, kind, grain: 0, pattern: 'bricks' };
}

function meshSheet(v) {
  const b = v.bounds(); if (!b) return { groups: [], min: [0, 0, 0], max: [0, 0, 0], cubes: 0, triangles: 0 };
  const m2 = v.cube / 100, mats = new Map(), cells = new Map(), out = new Map(), M = (c) => { if (!mats.has(c)) { const m = material(c); mats.set(c, { ...m, lin: linear(m.color), look: lookOf(m) }); } return mats.get(c); };
  v.each((x, y, z, c) => cells.set(K(x, y, z), c)); const full = (q) => cells.has(K(...q)) || !!v.ghost?.(...q);
  for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {         // (from below too: without it you look up through every balcony and see the sky)
    const ax = n[0] ? 0 : n[1] ? 1 : 2, sg = n[ax], u = (ax + 1) % 3, w = (ax + 2) % 3, W = b.max[u] - b.min[u] + 1, H = b.max[w] - b.min[w] + 1;
    for (let l = b.min[ax] + (n[1] < 0 ? 1 : 0); l <= b.max[ax]; l++) {
      const at = (a, c, up = 0) => { const q = [0, 0, 0]; q[ax] = l + up * sg; q[u] = b.min[u] + a; q[w] = b.min[w] + c; return q; }, G = new Array(W * H).fill(null);
      for (let c = 0; c < H; c++) for (let a = 0; a < W; a++) { const col = cells.get(K(...at(a, c))); if (col == null || full(at(a, c, 1))) continue; G[c * W + a] = col; }
      for (let c = 0; c < H; c++) for (let a = 0; a < W; a++) { const k = G[c * W + a]; if (!k) continue; let e = a + 1, f = c + 1; while (e < W && G[c * W + e] === k) e++; for (; f < H; f++) { let ok = true; for (let i = a; ok && i < e; i++) ok = G[f * W + i] === k; if (!ok) break; } for (let y = c; y < f; y++) for (let i = a; i < e; i++) G[y * W + i] = null;
        const m = M(k); let g = out.get(m.look.key); if (!g) out.set(m.look.key, g = { look: m.look, pos: [], nor: [], col: [], idx: [] });
        const plane = (sg > 0 ? l + 1 : l) * m2, o = g.pos.length / 3, t = m.kind === 'glow' ? 1 : 0.92; for (const [p, q] of [[a, c], [e, c], [e, f], [a, f]]) { const P = [0, 0, 0]; P[ax] = plane; P[u] = (b.min[u] + p) * m2; P[w] = (b.min[w] + q) * m2; g.pos.push(...P); g.nor.push(...n); g.col.push(...m.lin.map(x => x * t)); } if (sg < 0) g.idx.push(o, o + 2, o + 1, o, o + 3, o + 2); else g.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    }
  }
  let triangles = 0; const groups = [...out.values()].map(g => { triangles += g.idx.length / 3; return { look: g.look, positions: new Float32Array(g.pos), normals: new Float32Array(g.nor), colors: new Float32Array(g.col), uvs: null, indices: new Uint32Array(g.idx) }; });
  return { groups, cubes: v.count, triangles, min: b.min.map(x => x * m2), max: b.max.map(x => (x + 1) * m2) };
}

export function meshBricks(v) {
  if (v.sheet) return meshSheet(v);
  const b = v.bounds(); if (!b) return { groups: [], min: [0, 0, 0], max: [0, 0, 0], cubes: 0, triangles: 0 };
  const BV = v.bevel ?? BEVEL, cm = v.cube, m2 = cm / 100, mats = [], idOf = new Map(), cells = new Map(), list = [];
  v.each((x, y, z, c) => {
    let id = idOf.get(c); if (id == null) { const m = material(c); id = mats.push({ ...m, lin: m.slot ? [1, 1, 1] : linear(m.color), clear: m.kind === 'glass', look: lookOf(m) }) - 1; idOf.set(c, id); }
    cells.set(K(x, y, z), id); list.push([x, y, z]);
  });
  const idAt = (x, y, z) => cells.get(K(x, y, z)), solid = (x, y, z) => { const i = idAt(x, y, z); return i != null ? !mats[i].clear : !!v.ghost?.(x, y, z); };
  const open = (x, y, z, n) => { const q = idAt(x + n[0], y + n[1], z + n[2]); return q == null ? !v.ghost?.(x + n[0], y + n[1], z + n[2]) : (mats[q].clear && !mats[idAt(x, y, z)].clear); };
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], cuts = v.cuts || [];
  const cutAt = (axis, at, y) => cuts.some(c => c.axis === axis && c.at === at && y >= (c.from ?? -O) && y < (c.to ?? O));
  // which way a cube is seen from: 1 the top, 2 / 3 the sides, 4 / 5 the front and back, 6 only from below, 0 not at all
  const side = new Map();
  for (const [x, y, z] of list) { const o = DIRS.map(d => open(x, y, z, d)); side.set(K(x, y, z), o[2] ? 1 : o[0] ? 2 : o[1] ? 3 : o[4] ? 4 : o[5] ? 5 : o[3] ? 6 : 0); }
  const min = b.min, max = b.max, mid = [0, 1, 2].map(k => (min[k] + max[k]) / 2);
  // from the top down, and from the outside in, so the blocks you see are the whole ones
  list.sort((p, q) => q[1] - p[1] || Math.abs(q[2] - mid[2]) - Math.abs(p[2] - mid[2]) || Math.abs(q[0]) - Math.abs(p[0]) || p[0] - q[0] || p[2] - q[2]);
  const used = new Set(), out = new Map();
  const groupFor = (m) => { let g = out.get(m.look.key); if (!g) out.set(m.look.key, g = { look: m.look, pos: [], nor: [], col: [], idx: [] }); return g; };
  const free = (x, y, z, id, s) => { const k = K(x, y, z); return cells.get(k) === id && !used.has(k) && side.get(k) === s; };
  // (the edge of a step is one block two cubes high, seen from above and from the front: what is under it may be hidden)
  const under = (x, y, z, id) => { const k = K(x, y, z), s = side.get(k); return s != null && !used.has(k) && s !== 1 && (s === 0 || cells.get(k) === id); };
  const rim = (x, y, z) => DIRS.some(d => !d[1] && open(x, y, z, d));
  for (const [x, y, z] of list) {
    const key = K(x, y, z), s = side.get(key), id = cells.get(key); if (!s || used.has(key)) continue;
    const r = (n) => hash(x, y, z, n), pick = (a, n) => a[Math.floor(r(n) * a.length)];
    const front = open(x, y, z, DIRS[4]) || open(x, y, z, DIRS[5]), edgy = s === 1 && rim(x, y, z), low = edgy && r(4) < 0.9 && under(x, y - 1, z, id);
    const want = edgy ? (front ? [pick([2, 2, 3, 3], 1), 1, pick([1, 2, 2], 2)] : [pick([1, 2, 2], 1), 1, pick([2, 3, 3, 4], 2)]) : s === 1 ? [pick([3, 3, 4], 1), 1, pick([3, 4, 5], 2)] : s === 6 ? [3, 1, 3] : s < 4 ? [1, r(3) < 0.93 ? 2 : 1, pick([2, 2, 3, 3], 2)] : [pick([2, 2, 3, 3], 1), r(3) < 0.93 ? 2 : 1, 1];
    const askew = v.loose?.(x, y, z) || 0; if (askew > 0.2) want.forEach((n, k) => { want[k] = Math.min(n, 2); });
    if (mats[id].clear) { want[0] += s > 3 || s === 1 ? 2 : 0; want[2] += s > 1 && s < 4 ? 1 : 0; }
    const far2 = v.long?.(x, y, z) || 1; if (far2 !== 1) for (const k of [0, 2]) if (want[k] > 1) want[k] = Math.round(want[k] * far2);
    if (v.plain) want.forEach((n, k) => { want[k] = n > 1 || s === 1 && k !== 1 ? (v.huge ? 80 : 16) : n; });
    const lo = [x, y, z], hi = [x, y, z];
    const all = (a, e) => { for (let i = a[0]; i <= e[0]; i++) for (let j = a[1]; j <= e[1]; j++) for (let k = a[2]; k <= e[2]; k++) if (!free(i, j, k, id, s)) return false; return true; };
    for (const ax of s < 4 && s > 1 ? [1, 2, 0] : s > 3 ? [1, 0, 2] : [0, 2, 1]) for (const d of [-1, 1]) while (hi[ax] - lo[ax] + 1 < want[ax]) {
      const a = [...lo], e = [...hi]; if (d < 0) { a[ax]--; e[ax] = a[ax]; } else { e[ax]++; a[ax] = e[ax]; }
      if (cutAt(ax, d < 0 ? lo[ax] : e[ax], y) || (ax === 1 && !v.plain && ((d < 0 ? lo[1] : e[1]) & 1) === 0) || !all(a, e)) break;        // (blocks two cubes high stand in rows)
      if (d < 0) lo[ax]--; else hi[ax]++;
    }
    if (low) { let ok = true; for (let i = lo[0]; i <= hi[0]; i++) for (let k = lo[2]; k <= hi[2]; k++) ok &&= under(i, y - 1, k, id); if (ok) lo[1]--; }
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) used.add(K(i, j, k));
    const m = mats[id], g = groupFor(m), lit = m.kind !== 'glow', cap = m.look.slot ? 1 + HEAD : 1;
    const vary = m.vary ?? 0.3, tone = 1 + (r(7) - 0.5) * vary * (r(8) < 0.18 ? 1.8 : 1), warm = (r(9) - 0.5) * 0.05;               // this block's own shade
    const own = linear(m.color).map(x => Math.max(0.03, x));
    const tint = [m.lin[0] * (1 + warm), m.lin[1], m.lin[2] * (1 - warm)];
    const turn = askew ? (() => { const a = [0, 1, 2].map(k => (r(20 + k) - 0.5) * 0.62 * askew), c = a.map(Math.cos), q = a.map(Math.sin), mid3 = [0, 1, 2].map(k => (lo[k] + hi[k] + 1) / 2 * m2);
      const R = ([X, Y, Z]) => { [Y, Z] = [Y * c[0] - Z * q[0], Y * q[0] + Z * c[0]]; [X, Z] = [X * c[1] + Z * q[1], Z * c[1] - X * q[1]]; return [X * c[2] - Y * q[2], X * q[2] + Y * c[2], Z]; };
      return { p: (P) => R(P.map((t, k) => t - mid3[k])).map((t, k) => t + mid3[k]), n: R }; })() : null;
    for (const n of DIRS) {
      const ax = n[0] ? 0 : n[1] ? 1 : 2, sg = n[ax], u = (ax + 1) % 3, w = (ax + 2) % 3, layer = sg > 0 ? hi[ax] : lo[ax];
      const at = (a, c, up = 0) => { const q = [0, 0, 0]; q[ax] = layer + up * sg; q[u] = a; q[w] = c; return q; };
      let seen = false; for (let a = lo[u]; a <= hi[u] && !seen; a++) for (let c = lo[w]; c <= hi[w] && !seen; c++) seen = open(...at(a, c), n);
      if (!seen && askew < 0.15) continue;
      const plane = (sg > 0 ? layer + 1 : layer) * m2, E = [lo[u] * m2, (hi[u] + 1) * m2, lo[w] * m2, (hi[w] + 1) * m2], mu = (lo[u] + hi[u]) >> 1, mw = (lo[w] + hi[w]) >> 1;
      // its four edges: 0 = outside (a bright cut edge), 1 = a seam to the next block, 2 = a corner another block stands in, 3 = a door's gap
      const edge = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([p, q]) => {
        const a = p ? (p < 0 ? lo[u] - 1 : hi[u] + 1) : mu, c = q ? (q < 0 ? lo[w] - 1 : hi[w] + 1) : mw;
        if (p ? cutAt(u, p < 0 ? lo[u] : hi[u] + 1, y) : cutAt(w, q < 0 ? lo[w] : hi[w] + 1, y)) return 3;
        return solid(...at(a, c, 1)) ? 2 : idAt(...at(a, c)) != null || v.ghost?.(...at(a, c)) ? 1 : 0;
      });
      const bare = v.seams === false, wide = edge.map(e => (e && e < 3 && bare ? 0 : e === 3 ? CUT : e === 2 ? 0.45 * BV : BV) / 100), I = [E[0] + wide[0], E[1] - wide[1], E[2] + wide[2], E[3] - wide[3]];
      const ao = (a, c, p, q) => { const s1 = solid(...at(a + p, c, 1)), s2 = solid(...at(a, c + q, 1)); return AO[s1 && s2 ? 0 : 3 - s1 - s2 - solid(...at(a + p, c + q, 1))]; };
      const shade = lit ? [ao(lo[u], lo[w], -1, -1), ao(hi[u], lo[w], 1, -1), ao(hi[u], hi[w], 1, 1), ao(lo[u], hi[w], -1, 1)] : [1, 1, 1, 1];
      const vert = (p, q, sink, nor, l, glint = 0) => {
        const P = [0, 0, 0]; P[ax] = plane - sg * sink; P[u] = p; P[w] = q; const h = lit ? (v.seams === false ? 0.96 : 0.84) + (v.seams === false ? 0.08 : 0.34) * ((P[1] - lo[1] * m2) / ((hi[1] - lo[1] + 1) * m2)) : 1;          // (a touch lighter at the top of each block)
        g.pos.push(...(turn ? turn.p(P) : P)); g.nor.push(...(turn ? turn.n(nor) : nor)); g.col.push(...tint.map((x, k) => (lit ? Math.min(1, (x * tone * l * h + glint / (m.look.slot ? own[k] : 1)) / cap) : m.lin[k]))); return g.pos.length / 3 - 1;
      };
      const flip = sg < 0, quad = (a, c, d, e) => { if (flip) g.idx.push(a, d, c, a, e, d); else g.idx.push(a, c, d, a, d, e); };
      const ci = [[I[0], I[2]], [I[1], I[2]], [I[1], I[3]], [I[0], I[3]]], co = [[E[0], E[2]], [E[1], E[2]], [E[1], E[3]], [E[0], E[3]]];
      if (v.plain || v.bare?.(n, x, y, z)) { quad(...co.map(([p, q], i) => vert(p, q, 0, n, shade[i] * 0.97))); continue; }
      quad(...ci.map(([p, q], i) => vert(p, q, 0, n, shade[i])));
      for (const [i, j, e, p, q] of [[0, 1, 2, 0, -1], [1, 2, 1, 1, 0], [2, 3, 3, 0, 1], [3, 0, 0, -1, 0]]) {
        const kind = edge[e]; if (kind && kind < 3 && bare) continue; const sink = kind === 2 ? 0 : kind === 3 ? CUT / 100 : BV / 200, nor = [...n]; if (kind !== 2) { nor[u] += p * 0.9; nor[w] += q * 0.9; const L = Math.hypot(...nor); nor.forEach((x, k) => { nor[k] = x / L; }); }
        // a bright line where the block ends in the open (brightest along the top), a dark one in a seam
        const out2 = !lit ? [1, 1] : kind === 0 ? m.clear ? [1.1, 1.5] : [1.3, (n[1] > 0 || nor[1] > 0.5) ? 1.9 : 1.6] : kind === 1 ? [0.94, 0.34] : kind === 3 ? [0.5, 0.03] : [0.9, 0.5];
        const glint = kind || !lit || m.clear ? 0 : (nor[1] > 0.3 ? 0.2 : nor[1] < -0.3 ? 0.03 : 0.12) * Math.min(1, 0.25 + 4 * Math.max(...own));                  // (it goes white there, not only lighter)
        quad(vert(...co[i], sink, nor, shade[i] * out2[1], glint), vert(...co[j], sink, nor, shade[j] * out2[1], glint), vert(...ci[j], 0, nor, shade[j] * out2[0]), vert(...ci[i], 0, nor, shade[i] * out2[0]));
      }
    }
  }
  let triangles = 0;
  const groups = [...out.values()].map(g => { triangles += g.idx.length / 3; return { look: g.look, positions: new Float32Array(g.pos), normals: new Float32Array(g.nor), colors: new Float32Array(g.col), uvs: null, indices: new Uint32Array(g.idx) }; });
  return { groups, cubes: v.count, triangles, min: min.map(x => x * m2), max: max.map(x => (x + 1) * m2) };
}
