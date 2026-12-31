// LIGHT MODELS: made of cubes like everything here, but as cheap to draw as it gets, for what stands in the city by the hundred (street things, buildings, people).
//   The SHAPE is cubes on a grid, and every flat stretch of it is one rectangle, whatever its colours. The COLOURS (bricks, glass, letters, dirt, soft shadow in the corners, a light upper edge) are pixels of
//   one small picture. So a wall with a thousand bricks is two triangles.
//   const v = new Light({ u: 12.5, w: 80, h: 100, d: 60, k: 2 })     u = cm a cube, w h d = cubes (x and z run from -w/2 to w/2, y from 0), k = pixels along a cube's edge
//   v.box(x0, x1, y0, y1, z0, z1, paint | null)                      paint = a paint from paints.js or a plain '#colour'; null = cut away
//   v.fill(x0, x1, y0, y1, z0, z1, (x, y, z) => paint | undefined)   cube by cube (x, y, z = its middle)
//   v.sticker(side, at, a, y, rows, colours, { px, glow })           a flat picture on a face: side 'front' | 'back' | 'left' | 'right' | 'top', at = which plane (cubes), a = its left edge as you look at it, y = its bottom,
//                                                                    rows = ['#..', ...], colours = { '#': '#ffcc00' }, px = how many of the picture's dots go in one cube (default k)
//   mesh(v) -> { position, normal, uv, index, w, h, colour, glow, triangles }     (colour, glow = RGBA bytes; glow null = nothing shines)
import { glyph } from './font.js';
export const h3 = (x, y, z, s = 0) => { let n = Math.imul(Math.floor(x * 8), 374761393) + Math.imul(Math.floor(y * 8), 668265263) + Math.imul(Math.floor(z * 8), 2147483647 - 59) + Math.imul(s | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 85734213); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const rgb = (c) => (Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const SIDE = { right: 0, left: 1, top: 2, bottom: 3, front: 4, back: 5 };

export class Light {
  constructor({ u = 12.5, w, h, d, k = 2, ao = 0.13, edge = 0.1 }) { Object.assign(this, { u, w, h, d, k, ao, edge }); this.x0 = -Math.floor(w / 2); this.z0 = -Math.floor(d / 2); this.g = new Uint16Array(w * h * d); this.paints = [null]; this.ids = new Map(); this.stickers = [[], [], [], [], [], []]; }
  id(p) { if (p == null) return 0; let i = this.ids.get(p); if (i === undefined) { i = this.paints.length; const c = typeof p === 'string' ? rgb(p) : null; this.paints.push(c ? { at: (x, y, z) => { const n = 0.94 + h3(x, y, z) * 0.12; return [c[0] * n, c[1] * n, c[2] * n]; } } : p); this.ids.set(p, i); } return i; }
  i(x, y, z) { return ((z - this.z0) * this.h + y) * this.w + x - this.x0; }
  box(x0, x1, y0, y1, z0, z1, p) {
    const n = this.id(p), X = this.x0, Z = this.z0; [x0, x1, y0, y1, z0, z1] = [x0, x1, y0, y1, z0, z1].map(Math.round);
    x0 = Math.max(x0, X); x1 = Math.min(x1, X + this.w); y0 = Math.max(y0, 0); y1 = Math.min(y1, this.h); z0 = Math.max(z0, Z); z1 = Math.min(z1, Z + this.d); if (x1 <= x0) return this;
    for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) { const a = this.i(x0, y, z); this.g.fill(n, a, a + x1 - x0); } return this;
  }
  fill(x0, x1, y0, y1, z0, z1, f) { const X = this.x0, Z = this.z0; for (let z = Math.max(Math.floor(z0), Z); z < Math.min(z1, Z + this.d); z++) for (let y = Math.max(Math.floor(y0), 0); y < Math.min(y1, this.h); y++) for (let x = Math.max(Math.floor(x0), X); x < Math.min(x1, X + this.w); x++) { const p = f(x + 0.5, y + 0.5, z + 0.5); if (p !== undefined) this.g[this.i(x, y, z)] = this.id(p); } return this; }
  has(x, y, z) { return x >= this.x0 && y >= 0 && z >= this.z0 && x < this.x0 + this.w && y < this.h && z < this.z0 + this.d && this.g[this.i(x, y, z)] !== 0; }
  sticker(side, at, a, y, rows, colours, { px = this.k, glow = false } = {}) { const C = Object.fromEntries(Object.entries(colours).map(([q, c]) => [q, rgb(c)])); this.stickers[SIDE[side]].push({ at, a, y, rows, C, px, glow, w: rows[0].length / px, h: rows.length / px }); return this; }
  // a word in the 5 x 7 letters: mid = its middle along the face, y = its bottom, size = pixels of the picture a letter's dot is; edge = the outline's colour
  word(side, at, mid, y, text, colour, { size = 1, glow = false, edge = null, px = this.k } = {}) {
    const R = letters(text), rows = grow(R, size), all = edge ? outline(rows) : rows, w = all[0].length / px; return this.sticker(side, at, mid - w / 2, y, all, { '#': colour, ...(edge ? { o: edge } : {}) }, { px, glow });
  }
}
export function letters(text) { const G = [...text].map(c => (c === ' ' ? Array(7).fill('...') : cut(glyph(c)))); return Array.from({ length: 7 }, (_, j) => G.map(g => (g[j] || '').padEnd(1, '.')).join('.')); }
function cut(g) { const rows = (Array.isArray(g) ? g : String(g).split('|')).map(r => (typeof r === 'string' ? r : [...r].map(q => (q === '#' || q === true || q === 1 ? '#' : '.')).join(''))); const on = [...rows[0]].map((_, i) => rows.some(r => r[i] === '#')); const a = on.indexOf(true), b = on.lastIndexOf(true); return a < 0 ? rows : rows.map(r => r.slice(a, b + 1)); }
export const grow = (rows, n) => rows.flatMap(r => Array(n).fill([...r].map(c => c.repeat(n)).join('')));
export function outline(rows) { const w = rows[0].length + 2, h = rows.length + 2, at = (i, j) => rows[j - 1]?.[i - 1] === '#'; return Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => (at(i, j) ? '#' : [-1, 0, 1].some(a => [-1, 0, 1].some(b => at(i + a, j + b))) ? 'o' : '.')).join('')); }

// for each way a face looks: its own axis, the axis along it (u) and the one up it (v), as the eye sees it from outside
const F = [{ n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] }, { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] }, { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] }];
//   tag(x, y, z) -> a number (0, 0, 0 = the grid's corner): only cubes with the same number are joined into one rectangle (people: one number a bone, light-people.mjs)
export function mesh(v, { bottom = false, tag = null } = {}) {
  const { w: W, h: H, d: D, g, k } = v, out = air(v), rects = [];
  const solid = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D && g[(z * H + y) * W + x] !== 0, open = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D || out[(z * H + y) * W + x] === 1;
  const dim = [W, H, D];
  F.forEach((f, s) => {
    if (s === 3 && !bottom) { /* undersides stay (balconies, roofs), only the ground side goes */ }
    const a = f.n.findIndex(q => q), b = f.u.findIndex(q => q), c = f.v.findIndex(q => q), nb = dim[b], nc = dim[c], mask = new Uint32Array(nb * nc), p = [0, 0, 0];
    for (let l = 0; l < dim[a]; l++) {
      if (s === 3 && l === 0 && !bottom) continue; let any = false; p[a] = l;
      for (let j = 0; j < nc; j++) for (let i = 0; i < nb; i++) { p[b] = i; p[c] = j; const on = solid(...p) && open(p[0] + f.n[0], p[1] + f.n[1], p[2] + f.n[2]); mask[j * nb + i] = on ? (tag ? tag(p[0], p[1], p[2]) + 1 : 1) : 0; any ||= on; }
      if (any) for (const [i, j, w, h] of fewest(mask, nb, nc)) rects.push({ s, f, a, b, c, l, i, j, w, h });
    }
  });
  // the picture: a place for every rectangle, tallest first
  const pad = 1; for (const r of rects) { r.tw = r.w * k; r.th = r.h * k; } const order = [...rects].sort((p, q) => q.th - p.th || q.tw - p.tw), area = rects.reduce((s, r) => s + (r.tw + 2 * pad) * (r.th + 2 * pad), 0);
  let TW = 32; while (TW * TW < area * 1.02) TW *= 2; TW = Math.max(TW, 2 ** Math.ceil(Math.log2(Math.max(...rects.map(r => Math.min(r.tw, r.th * 1e9) + 2 * pad))))); if (TW * TW > area * 2.2 && TW / 2 >= Math.max(...rects.map(r => r.tw + 2)) && area < TW * TW / 2) TW = TW; const TH = pack(order, TW, pad);
  const colour = new Uint8Array(TW * TH * 4), glow = new Uint8Array(TW * TH * 4); let shines = false; for (let i = 3; i < colour.length; i += 4) glow[i] = colour[i] = 255;
  const P = [], N = [], T = [], I = [], q = [0, 0, 0], X0 = v.x0, Z0 = v.z0;
  for (const r of rects) {
    const { f, s, a, b, c, l } = r, flipU = f.u[b] < 0, flipV = f.v[c] < 0, plane = l + (f.n[a] > 0 ? 1 : 0), base = P.length / 3;
    // corners as seen from outside: left-bottom, right-bottom, right-top, left-top
    const ua = flipU ? r.i + r.w : r.i, ub = flipU ? r.i : r.i + r.w, va = flipV ? r.j + r.h : r.j, vb = flipV ? r.j : r.j + r.h;
    for (const [uu, vv, tu, tv] of [[ua, va, 0, 0], [ub, va, 1, 0], [ub, vb, 1, 1], [ua, vb, 0, 1]]) { q[a] = plane; q[b] = uu; q[c] = vv; P.push((q[0] + X0) * v.u / 100, q[1] * v.u / 100, (q[2] + Z0) * v.u / 100); N.push(...f.n); T.push((r.tx + tu * r.tw) / TW, (r.ty + (1 - tv) * r.th) / TH); }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    // soft shadow at a cube's four corners, from what stands in front of the face
    const front = (i, j) => { q[a] = l + f.n[a]; q[b] = i; q[c] = j; return solid(q[0], q[1], q[2]) ? 1 : 0; }, same = (i, j) => { q[a] = l; q[b] = i; q[c] = j; return solid(q[0], q[1], q[2]); }, cs = new Map();
    const shade = (i, j) => { const n = j * 4096 + i; let o = cs.get(n); if (!o) { const e = [front(i - 1, j), front(i + 1, j), front(i, j - 1), front(i, j + 1)], d = [front(i - 1, j - 1), front(i + 1, j - 1), front(i - 1, j + 1), front(i + 1, j + 1)]; const at = (A, B, C) => (A && B ? 3 : A + B + C); o = [at(e[0], e[2], d[0]), at(e[1], e[2], d[1]), at(e[0], e[3], d[2]), at(e[1], e[3], d[3]), !same(i - 1, j), !same(i + 1, j), !same(i, j - 1), !same(i, j + 1)]; cs.set(n, o); } return o; };
    const near = v.stickers[s].filter(S => Math.abs(S.at - (s === 4 || s === 5 ? plane + Z0 : s < 2 ? plane + X0 : plane)) < 0.01);
    for (let t = -pad; t < r.th + pad; t++) for (let e = -pad; e < r.tw + pad; e++) {
      const te = Math.max(0, Math.min(r.tw - 1, e)), tt = Math.max(0, Math.min(r.th - 1, t));                                        // (te = from the left as seen, tt = from the top)
      const fu = (te + 0.5) / k, fv = (r.th - 1 - tt + 0.5) / k, gu = flipU ? r.i + r.w - fu : r.i + fu, gv = flipV ? r.j + r.h - fv : r.j + fv, iu = Math.floor(gu), iv = Math.floor(gv);
      q[a] = l; q[b] = iu; q[c] = iv; const paint = v.paints[g[(q[2] * H + q[1]) * W + q[0]]]; q[a] = plane; q[b] = gu; q[c] = gv; const x = q[0] + X0, y = q[1], z = q[2] + Z0;
      let col = paint.at(x, y, z, s), gl = paint.glow ? (paint.glow === true ? 1 : paint.glow) : 0;
      const su = s === 4 || s === 2 || s === 3 ? x : s === 5 ? -x : s === 0 ? -z : z, sv = s === 2 ? -z : y;
      for (const S of near) if (su >= S.a && su < S.a + S.w && sv >= S.y && sv < S.y + S.h) { const cc = S.C[S.rows[S.rows.length - 1 - Math.floor((sv - S.y) * S.px + 1e-6)]?.[Math.floor((su - S.a) * S.px + 1e-6)]]; if (cc) { col = cc; gl = S.glow ? 1 : 0; } }
      let m = 1; if (!gl) { const o = shade(iu, iv), cu = gu - iu, cv = gv - iv; m -= v.ao * ((o[0] * (1 - cu) + o[1] * cu) * (1 - cv) + (o[2] * (1 - cu) + o[3] * cu) * cv);
        const pxl = 1 / k; if (v.edge && s !== 3) { if (cv > 1 - pxl && (flipV ? o[7] : o[7]) && s !== 2) m += v.edge * 1.6; else if ((o[4] && cu < pxl) || (o[5] && cu > 1 - pxl)) m += v.edge; if (cv < pxl && o[6] && s !== 2) m -= v.edge * 1.4; } if (s === 3) m *= 0.8; }
      const at = ((r.ty + t) * TW + r.tx + e) * 4; for (let n = 0; n < 3; n++) { const val = Math.max(0, Math.min(255, col[n] * m)); colour[at + n] = gl ? val * (1 - 0.6 * gl) : val; if (gl) { glow[at + n] = val * gl * 0.82; shines = true; } }
    }
  }
  return { grid: rects, position: new Float32Array(P), normal: new Float32Array(N), uv: new Float32Array(T), index: new Uint32Array(I), w: TW, h: TH, colour, glow: shines ? glow : null, triangles: I.length / 3 };
}
// the air round the model that can be reached from outside: a closed hollow is never drawn
function air(v) {
  const { w: W, h: H, d: D, g } = v, out = new Uint8Array(W * H * D), Q = new Int32Array(W * H * D); let n = 0; const add = (i) => { if (!g[i] && !out[i]) { out[i] = 1; Q[n++] = i; } };
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!x || !z || x === W - 1 || y === H - 1 || z === D - 1) add((z * H + y) * W + x);
  for (let m = 0; m < n; m++) { const i = Q[m], x = i % W, y = Math.floor(i / W) % H, z = Math.floor(i / W / H); if (x) add(i - 1); if (x < W - 1) add(i + 1); if (y) add(i - W); if (y < H - 1) add(i + W); if (z) add(i - W * H); if (z < D - 1) add(i + W * H); }
  return out;
}
// as few rectangles as a quick look finds: rows first or columns first, whichever needs fewer
function fewest(mask, w, h) {
  const run = (flip) => { const m = mask.slice(), L = [], W = flip ? h : w, H = flip ? w : h, at = (i, j) => (flip ? i * w + j : j * w + i); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const T = m[at(i, j)]; if (!T) continue; let e = i + 1; while (e < W && m[at(e, j)] === T) e++; let t = j + 1; up: for (; t < H; t++) for (let q = i; q < e; q++) if (m[at(q, t)] !== T) break up; for (let y = j; y < t; y++) for (let x = i; x < e; x++) m[at(x, y)] = 0; L.push(flip ? [j, i, t - j, e - i] : [i, j, e - i, t - j]); i = e - 1; } return L; };
  const a = run(false), b = run(true); return b.length < a.length ? b : a;
}
function pack(L, W, pad) {                                                    // skyline: each at the lowest place it fits
  let sky = [[0, 0, W]], top = 0;                                            // [x, y, width]
  for (const r of L) {
    const w = r.tw + 2 * pad, h = r.th + 2 * pad; let best = null;
    for (let i = 0; i < sky.length; i++) { const x = sky[i][0]; if (x + w > W) break; let y = 0, left = w; for (let j = i; left > 0; j++) { y = Math.max(y, sky[j][1]); left -= sky[j][2]; } if (!best || y < best[1]) best = [x, y]; }
    const [x, y] = best; r.tx = x + pad; r.ty = y + pad; top = Math.max(top, y + h); const next = [];
    for (const s of sky) { const [a, b, c] = s; if (a + c <= x || a >= x + w) { next.push(s); continue; } if (a < x) next.push([a, b, x - a]); if (a + c > x + w) next.push([x + w, b, a + c - x - w]); } next.push([x, y + h, w]); next.sort((p, q) => p[0] - q[0]); sky = []; for (const s of next) { const l = sky[sky.length - 1]; if (l && l[1] === s[1] && l[0] + l[2] === s[0]) l[2] += s[2]; else sky.push(s); }
  }
  return Math.ceil(top / 4) * 4;
}
