// REAL CUBES FOR THINGS THAT STAND ALL OVER THE CITY (trees, lamps, benches): every cube is there, each corner knows how much light reaches it, and flat stretches of one colour become one face.
//   const m = new Cubes()            m.grid(u) -> a grid of cubes of u cm (a model may have several: small ones for a planter, bigger ones for a crown)
//   g.set(x, y, z, colour)           cells; colour '#rrggbb', '#rrggbb*' = it glows (*2: twice as bright), null = take it away
//   g.box(x0, x1, y0, y1, z0, z1, c) cm; c = a colour or (x, y, z) => colour (cells)
//   mesh(m) -> { pos (m), nor, col (rgb linear + how much it glows, as src/scene/onePiece.js of the game reads it), idx }
export const h3 = (x, y, z, s = 0) => { let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263 + Math.floor(z) * 2147483647 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = (a) => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const dim = (h, k) => hex(rgb(h).map(x => x * k)), blend = (a, b, t) => { const q = rgb(b); return hex(rgb(a).map((x, i) => x + (q[i] - x) * t)); };
export const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
const K = (x, y, z) => (x + 1024) * 4194304 + (y + 1024) * 2048 + z + 1024;
class Grid {
  constructor(u) { this.u = u; this.m = new Map(); }
  set(x, y, z, c) { const k = K(x, y, z); if (c == null) this.m.delete(k); else this.m.set(k, c); }
  get(x, y, z) { return this.m.get(K(x, y, z)); }
  box(x0, x1, y0, y1, z0, z1, c) { const q = (v) => Math.round(v / this.u); for (let x = q(x0); x < q(x1); x++) for (let y = q(y0); y < q(y1); y++) for (let z = q(z0); z < q(z1); z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); }
  each(f) { for (const [k, c] of this.m) f(Math.floor(k / 4194304) - 1024, Math.floor(k / 2048) % 2048 - 1024, k % 2048 - 1024, c); }
}
export class Cubes { constructor() { this.grids = []; } grid(u) { const g = new Grid(u); this.grids.push(g); return g; } }
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), LIGHT = [0.5, 0.68, 0.84, 1];
const DIRS = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];      // [axis, u, v, way]
export function mesh(m) {
  const pos = [], nor = [], col = [], idx = [];
  for (const g of m.grids) for (const [d, a, b, s] of DIRS) {
    const layers = new Map();
    g.each((x, y, z, c) => {
      const p = [x, y, z], q = [...p]; q[d] += s; if (g.get(...q) !== undefined) return; if (d === 1 && s < 0 && y === 0) return;
      const at = (i, j) => { const r = [...q]; r[a] += i; r[b] += j; return g.get(...r) !== undefined; }, ao = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const e = at(i, 0), f = at(0, j); return e && f ? 0 : 3 - e - f - at(i, j); });
      if (c.length > 7) ao.fill(3);
      if (!layers.has(p[d])) layers.set(p[d], new Map()); layers.get(p[d]).set((p[a] + 1024) * 2048 + p[b] + 1024, { c, ao, key: c + ao.join('') });
    });
    for (const [l, F] of layers) for (const k of [...F.keys()].sort((x, y) => x - y)) {
      const f = F.get(k); if (!f) continue; const i = Math.floor(k / 2048), j = k % 2048; let w = 1, h = 1;
      if (f.ao.every(o => o === f.ao[0])) { const same = (n) => F.get(n)?.key === f.key; while (same(i * 2048 + j + h)) h++; for (;;) { let all = true; for (let t = 0; t < h && all; t++) all = same((i + w) * 2048 + j + t); if (!all) break; w++; } }
      else { // along an edge: the same light at both ends, so it can be stretched that way
        if (f.ao[0] === f.ao[1] && f.ao[2] === f.ao[3]) while (F.get((i + w) * 2048 + j)?.key === f.key) w++; else if (f.ao[0] === f.ao[3] && f.ao[1] === f.ao[2]) while (F.get(i * 2048 + j + h)?.key === f.key) h++; }
      for (let t = 0; t < w; t++) for (let n = 0; n < h; n++) F.delete((i + t) * 2048 + j + n);
      const base = pos.length / 3, C = rgb(f.c.slice(0, 7)).map(lin), glow = f.c[7] === '*' ? 1 - Math.min(2, +(f.c.slice(8) || 1)) / 2 : 1;
      [[0, 0], [w, 0], [w, h], [0, h]].forEach(([p, q], n) => { const v = [0, 0, 0]; v[d] = l + (s > 0 ? 1 : 0); v[a] = i - 1024 + p; v[b] = j - 1024 + q; pos.push(...v.map(o => o * g.u / 100)); nor.push(...[0, 1, 2].map(o => (o === d ? s : 0))); const L = LIGHT[f.ao[n]] * (d === 1 ? (s > 0 ? 1.06 : 0.7) : 0.94); col.push(...C.map(o => Math.min(1, o * L)), glow); });
      const T = f.ao[0] + f.ao[2] >= f.ao[1] + f.ao[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]; if (s < 0) for (let t = 0; t < 6; t += 3) [T[t + 1], T[t + 2]] = [T[t + 2], T[t + 1]]; idx.push(...T.map(t => t + base));
    }
  }
  return { pos, nor, col, idx };
}
