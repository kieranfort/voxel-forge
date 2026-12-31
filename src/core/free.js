// FREE BLOCKS: a piece made of blocks of ANY size and slant (eight corners each, no grid), and of loose triangles. For things that must match a picture block by block (cars).
//   v.free = { blocks: [{ p: [8 corners, cm: bit 0 = +x, bit 1 = +y, bit 2 = +z], c: colour, tone, lit, red, flat }], tris: [{ p: [a, b, c], c }], near: [blocks of other pieces, only looked at] }
//     tone  this block's own shade (1 = its colour as it is; none = a random one, `vary` in the palette says how far);  shade  times that (a darker or lighter place on the thing)
//     lit / red  0..1: how much of a lamp's white / red light lies on it
// Every block gets a cut edge that catches the light, a dark seam where it meets the next one and shade in the corners. Faces nobody can see are left out; a colour that is `plain` in the palette gets bare faces (two triangles each).
import { material, linear } from './palette.js';
import { lookOf, HEAD } from './bricks.js';

const SKY = [0.03, 0.034, 0.03];                                // what a shiny top shows of the sky
const BEVEL = 1.15, SOFT = 3.4, LONG = 26, V = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rnd = (n, s) => { let h = Math.imul(n * 374761393 + s * 668265263 | 0, 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// the six faces, corners in order round it seen from outside
export const FACES = [[1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]];

const ready = (b) => {
  if (b.planes) return b;
  const mid = b.p.reduce((s, q) => V(s, q, 1 / 8), [0, 0, 0]);
  const planes = FACES.map(f => { const [a, c, d, e] = f.map(i => b.p[i]); let n = unit(cross(sub(d, a), sub(e, c))); const m = [0, 1, 2].map(k => (a[k] + c[k] + d[k] + e[k]) / 4); if (dot(n, sub(m, mid)) < 0) n = n.map(x => -x); return { n, d: dot(n, m), m }; });
  const lo = [0, 1, 2].map(k => Math.min(...b.p.map(q => q[k]))), hi = [0, 1, 2].map(k => Math.max(...b.p.map(q => q[k])));
  return Object.defineProperties(b, { planes: { value: planes }, lo: { value: lo }, hi: { value: hi } });
};
const CELL = 24;
export function world(blocks) {                                 // which block stands at a point
  const grid = new Map();
  for (const b of blocks) { ready(b); for (let i = Math.floor(b.lo[0] / CELL); i <= Math.floor(b.hi[0] / CELL); i++) for (let j = Math.floor(b.lo[1] / CELL); j <= Math.floor(b.hi[1] / CELL); j++) for (let k = Math.floor(b.lo[2] / CELL); k <= Math.floor(b.hi[2] / CELL); k++) { const n = `${i},${j},${k}`; if (!grid.has(n)) grid.set(n, []); grid.get(n).push(b); } }
  return (p, not) => { for (const b of grid.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)},${Math.floor(p[2] / CELL)}`) || []) if (b !== not && b.planes.every(q => dot(q.n, p) < q.d + 0.02)) return b; return null; };
}

export function meshFree(v) {
  const { blocks = [], tris = [], near = [], sheets = [] } = v.free, out = new Map(), mats = new Map(), M = (c) => { if (!mats.has(c)) { const m = material(c); mats.set(c, { ...m, lin: linear(m.color), clear: m.kind === 'glass', look: lookOf(m) }); } return mats.get(c); };
  const groupFor = (m) => { let g = out.get(m.look.key); if (!g) out.set(m.look.key, g = { look: m.look, pos: [], nor: [], col: [], idx: [] }); return g; };
  const dense = [...blocks, ...near].filter(b => !M(b.c).clear), clear = blocks.filter(b => M(b.c).clear), hit = world(dense), glass = clear.length ? world(clear) : () => null;
  const DIRS = [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]];
  blocks.forEach((b, nb) => {
    ready(b); const m = M(b.c), g = groupFor(m), lit = m.kind !== 'glow', slot = m.look.slot, cap = slot ? 1 + HEAD : 1, seed = b.seed ?? nb;
    const tone = (b.tone ?? 1 + (rnd(seed, 7) - 0.5) * (m.vary ?? 0.3)) * (b.shade ?? 1), own = m.lin.map(x => Math.max(0.03, x)), w = b.lit || 0, red = b.red || 0, seam = m.seam ?? 1;
    const solidAt = (p) => hit(p, b) || (m.clear ? glass(p, b) : null);
    FACES.forEach((f, nf) => {
      const q = f.map(i => b.p[i]), { n, m: mid } = b.planes[nf]; if (Math.hypot(...cross(sub(q[2], q[0]), sub(q[3], q[1]))) < 1) return;
      const at = (s, t) => mix(mix(q[0], q[1], s), mix(q[3], q[2], s), t);
      // (looked at every 4 cm: a big face that only peeps out somewhere must stay, or there is a gap)
      const spots = (L) => { const k = Math.max(4, Math.min(48, Math.ceil(L / 4))); return Array.from({ length: k }, (_, i) => 0.04 + 0.92 * i / (k - 1)); }, along = spots(Math.max(Math.hypot(...sub(q[1], q[0])), Math.hypot(...sub(q[2], q[3])))), over = spots(Math.max(Math.hypot(...sub(q[3], q[0])), Math.hypot(...sub(q[2], q[1]))));
      let seen = false; for (const s of along) { for (const t of over) if (!solidAt(V(at(s, t), n, 0.5))) { seen = true; break; } if (seen) break; }
      if (!seen) return;
      // shade: how much stands round a point
      const A = unit(sub(q[1], q[0])), B = cross(n, A), shadeAt = (p) => { if (!lit) return 1; let s = 0; for (const [x, y] of DIRS) for (const r of [3.5, 9]) { const o = V(V(V(p, n, r * 0.62), A, x * r), B, y * r); if (hit(o, b)) s += 1; } return 1 - 0.62 * Math.min(1, s / 12); };
      const gloss = m.look.kind === 'gloss' || m.kind === 'metal' ? Math.max(0, n[1] - 0.2) * Math.min(1, 0.2 + 2.4 * Math.max(...own)) : 0, low = b.lo[1], tall = Math.max(1, b.hi[1] - low);
      const vert = (p, nor, l, glint = 0) => {
        const h = lit ? 0.94 + 0.12 * (p[1] - low) / tall : 1; g.pos.push(p[0] / 100, p[1] / 100, p[2] / 100); g.nor.push(...nor);
        for (let k = 0; k < 3; k++) { const base = slot ? 1 : m.lin[k], o = slot ? own[k] : 1; if (!lit) { g.col.push(m.lin[k]); continue; } const x = base * tone * l * h + (gloss ? gloss * SKY[k] * l / o : 0), lamp = (w * 0.75 + red * [0.42, 0.06, 0.1][k]) * l / o; g.col.push(Math.max(0, Math.min(1, (x * (1 - red * 0.35) + lamp + glint / o) / cap))); }
        return g.pos.length / 3 - 1;
      };
      // its edges, in pieces: open (bright), a seam (dark), or a corner where something stands on it
      const E = [0, 1, 2, 3].map(i => { const a = q[i], c = q[(i + 1) % 4], d = sub(c, a), L = Math.hypot(...d), out2 = unit(cross(d, n)); return { a, c, L, out: out2, n: Math.max(1, Math.min(8, Math.round(L / 7))) }; });
      if (m.plain || E.some(e => e.L < 0.3)) { const e = q.map(p => vert(p, n, shadeAt(V(p, sub(mid, p), 0.1)))); g.idx.push(e[0], e[1], e[2], e[0], e[2], e[3]); return; }
      const wide = (e, k) => Math.min(BEVEL, E[(k + 1) % 4].L * 0.3, E[(k + 3) % 4].L * 0.3);
      const kinds = E.map(e => Array.from({ length: e.n }, (_, i) => { const p = V(mix(e.a, e.c, (i + 0.5) / e.n), e.out, 1.3); return solidAt(V(p, n, 1.1)) ? 2 : solidAt(V(p, n, -1)) ? 1 : 0; }));
      // (pieces of one kind that lie side by side are one piece, up to LONG cm)
      const runs = kinds.map((ks, k) => { const r = [], step = Math.max(1, Math.round(LONG / (E[k].L / ks.length))); for (let i = 0; i < ks.length;) { let j = i + 1; while (j < ks.length && ks[j] === ks[i] && j - i < step) j++; r.push([i / ks.length, j / ks.length, ks[i]]); i = j; } return r; });
      const W = E.map((e, k) => wide(e, k)), inner = q.map((p, i) => { const e1 = E[(i + 3) % 4], e2 = E[i], c = Math.max(0.3, Math.abs(dot(cross(e1.out, e2.out), n))), w1 = W[(i + 3) % 4], w2 = W[i], d1 = unit(sub(e2.c, e2.a)), d2 = unit(sub(e1.a, e1.c)); return V(V(p, d1, w1 / c), d2, w2 / c); });
      // the face itself: an even middle, and round it a soft band that gets lighter towards an open edge and darker towards a seam or a corner
      const deep = Math.min(SOFT, 0.34 * Math.min((E[0].L + E[2].L) / 2, (E[1].L + E[3].L) / 2)), cen = mix(mix(q[0], q[2], 0.5), mix(q[1], q[3], 0.5), 0.5);
      const core = inner.map(p => { const L = Math.hypot(...sub(cen, p)) || 1, d = Math.min(0.8, deep * 1.3 / L); return mix(p, cen, d); });
      { const nu = Math.max(1, Math.min(3, Math.round(E[0].L / 34))), nw = Math.max(1, Math.min(3, Math.round(E[1].L / 34))), ids = [];
        for (let j = 0; j <= nw; j++) for (let i = 0; i <= nu; i++) { const p = mix(mix(core[0], core[1], i / nu), mix(core[3], core[2], i / nu), j / nw); ids.push(vert(p, n, shadeAt(p))); }
        for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { const a = ids[j * (nu + 1) + i], c = ids[j * (nu + 1) + i + 1], d = ids[(j + 1) * (nu + 1) + i + 1], e = ids[(j + 1) * (nu + 1) + i]; g.idx.push(a, c, d, a, d, e); } }
      E.forEach((e, k) => {
        const i0 = inner[k], i1 = inner[(k + 1) % 4], prev = E[(k + 3) % 4], next = E[(k + 1) % 4], s = W[k] / 2;
        for (const [t0, t1, kind] of runs[k]) {
          let a = mix(e.a, e.c, t0), c = mix(e.a, e.c, t1);
          const l0 = shadeAt(mix(i0, i1, t0)), l1 = shadeAt(mix(i0, i1, t1));
          if (kind === 0) { a = V(V(a, n, -s), e.out, -s); c = V(V(c, n, -s), e.out, -s); if (!t0 && kinds[(k + 3) % 4].at(-1) === 0) a = V(a, prev.out, -s); if (t1 === 1 && kinds[(k + 1) % 4][0] === 0) c = V(c, next.out, -s); } else if (kind === 1) { a = V(a, n, -s * 0.7); c = V(c, n, -s * 0.7); }
          const nor = kind === 2 ? n : unit(V(n, e.out, kind ? 0.12 : 0.9)), up = nor[1] - 0.4 * n[1], flat = b.flat || m.flat || m.clear;
          const [li, lo2] = !lit ? [1, 1] : kind === 0 ? (flat ? [1.05, 1.25] : up > 0.25 ? [1.3, 1.9] : up < -0.25 ? [0.92, 0.8] : [1.1, 1.4]) : kind === 1 ? (flat ? [0.95, 0.72] : [1 - 0.26 * seam, 1 - 0.56 * seam]) : [0.7, 0.4];
          const glint = kind || !lit || flat ? 0 : (up > 0.25 ? 0.3 : up < -0.25 ? 0 : 0.11) * Math.min(1, 0.25 + 4 * Math.max(...own)) * Math.min(1, tone) * Math.min(1, deep / 2.4) * (m.edge || 1);
          const o0 = vert(a, nor, l0 * lo2, glint), o1 = vert(c, nor, l1 * lo2, glint), p1 = vert(mix(i0, i1, t1), nor, l1 * li, glint * 0.3), p0 = vert(mix(i0, i1, t0), nor, l0 * li, glint * 0.3);
          g.idx.push(o0, o1, p1, o0, p1, p0);
          const c0 = core[k], c1 = core[(k + 1) % 4], w1 = vert(mix(c0, c1, t1), n, shadeAt(mix(c0, c1, t1))), w0 = vert(mix(c0, c1, t0), n, shadeAt(mix(c0, c1, t0))), r1 = vert(mix(i0, i1, t1), n, l1 * li, glint * 0.3), r0 = vert(mix(i0, i1, t0), n, l0 * li, glint * 0.3); g.idx.push(r0, r1, w1, r0, w1, w0);
        }
      });
    });
  });
  for (const t of tris) { const m = M(t.c), g = groupFor(m), n = unit(cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]))), i = g.pos.length / 3; for (const p of t.p) { g.pos.push(...p.map(x => x / 100)); g.nor.push(...n); g.col.push(...(m.look.slot ? [1 / (1 + HEAD), 1 / (1 + HEAD), 1 / (1 + HEAD)] : m.lin)); } g.idx.push(i, i + 1, i + 2); if (!m.clear) g.idx.push(i, i + 2, i + 1); }
  // smooth sheets (glass): { at(s, t) -> [x, y, z] cm, nu, nv, c, tone(s, t), out }: one bent surface with no seams, and the same from behind
  for (const h of sheets) {
    const m = M(h.c), g = groupFor(m), P = (s, t) => h.at(s, t), e = 0.004, base = [];
    for (const back of [false, true]) {
      const i0 = g.pos.length / 3; base.push(i0);
      for (let j = 0; j <= h.nv; j++) for (let i = 0; i <= h.nu; i++) {
        const s = i / h.nu, t = j / h.nv, p = P(s, t); let n = unit(cross(sub(P(Math.min(1, s + e), t), P(Math.max(0, s - e), t)), sub(P(s, Math.min(1, t + e)), P(s, Math.max(0, t - e))))); if (dot(n, h.out) < 0) n = n.map(x => -x);
        const q = back ? V(p, n, -0.7) : p, l = back ? 0.7 : h.tone ? h.tone(s, t) : 1; g.pos.push(q[0] / 100, q[1] / 100, q[2] / 100); g.nor.push(...(back ? n.map(x => -x) : n)); g.col.push(...m.lin.map(x => Math.min(1, x * l)));
      }
      const w = h.nu + 1, flip = (() => { const a = P(0.5, 0.5), n = cross(sub(P(0.6, 0.5), a), sub(P(0.5, 0.6), a)); return dot(n, h.out) < 0; })();
      for (let j = 0; j < h.nv; j++) for (let i = 0; i < h.nu; i++) { const a = i0 + j * w + i, b2 = a + 1, c = a + w + 1, d = a + w; if (flip !== back) g.idx.push(a, c, b2, a, d, c); else g.idx.push(a, b2, c, a, c, d); }
    }
  }
  let triangles = 0; const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  const groups = [...out.values()].filter(g => g.idx.length).map(g => { triangles += g.idx.length / 3; g.pos.forEach((x, i) => { min[i % 3] = Math.min(min[i % 3], x); max[i % 3] = Math.max(max[i % 3], x); }); return { look: g.look, positions: new Float32Array(g.pos), normals: new Float32Array(g.nor), colors: new Float32Array(g.col), uvs: null, indices: new Uint32Array(g.idx) }; });
  return { groups, cubes: blocks.length + sheets.length + tris.length, triangles, min, max };
}
