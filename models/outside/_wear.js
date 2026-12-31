// WHAT YEARS DO TO A HOUSE, put on every building of the street at the end (c.done in _shop.js, central_bank.js): stones that fell out, plaster that came off, streaks under the sills, drainpipes, air conditioners, grilles, fuse boxes, cables, torn posters.
// Nothing is placed by hand: each thing looks for a piece of bare wall big enough for it (free), so it never covers a window, a door, a sign or a ledge. The fine cracks and the dirt are not here: a game can lay them over every wall as a picture.
//   weather(v, { at, span, G, F, fine, top, far, sills })     at = { front: [z, 1, 0], ... }, span(side) -> [a0, a1], G = how deep it is sunk, F = fine(x0, x1, y0, y1, z0, z1, colour), fine = the fine things there are already, sills = [{ s, a, w, y }]
import { U } from './_outside.js';
import { hash3 } from '../../src/core/voxels.js';
const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = (a) => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''), dim = (h, k) => hex(rgb(h).map(x => x * k)), blend = (a, b, t) => { const q = rgb(b); return hex(rgb(a).map((x, i) => x + (q[i] - x) * t)); };
const OUT = { out_stone: '#c79d8d', out_stone_l: '#ecd0bc', out_stone_m: '#a37d72', out_stone_d: '#7c5f5b', out_stone_1: '#d4ad9b', out_stone_2: '#b88e80', out_brown: '#70463b', out_brown_d: '#472a25', out_lime: '#cbb48f', out_lime_l: '#e9dabb', out_lime_m: '#a8916e', out_lime_d: '#776650', out_lime_1: '#d8c4a0', out_lime_2: '#bba37d' };
const stone = (c) => (c == null ? null : c[0] === '#' && c.length === 7 ? c : OUT[c] || null), IRON = '#3b3a40', RUST = '#6f4227', PIPE = '#5a5a5c', BOX = '#8d8f8c';

export function weather(v, { at, span, G = 0, F, fine = [], top, far = false, sills = [], seed = 1 }) {
  const SIDES = ['front', 'back', 'left', 'right'], paints = new Map(), key = (i, j, k) => ((i + 512) * 1024 + (j + 512)) * 1024 + k + 512; let n = 0; const box = v.bounds(), lim = (ax, hi) => (hi ? box.max[ax] + 1 : box.min[ax]);
  const R = (a = 0) => hash3(++n, a, seed, 77);
  // a cube on a wall: a = along it, y = up from the street, d = how far out (-1 = the wall's own stone)
  const cell = (s, a, y, d) => { const [z0, e, turned] = at[s], q = e > 0 ? z0 + d : z0 - 1 - d; return turned ? [q, y + G, a] : [a, y + G, q]; }, mid = (c) => c.map(x => (x + 0.5) * U), get = (s, a, y, d) => v.get(...mid(cell(s, a, y, d)));
  const B = (s, a0, a1, y0, y1, d0, d1, c) => { const [z0, e, turned] = at[s], p = z0 + e * d0, q = z0 + e * d1, lo = Math.min(p, q), hi = Math.max(p, q); if (turned) v.box(lo * U, (y0 + G) * U, a0 * U, (hi - lo) * U, (y1 - y0) * U, (a1 - a0) * U, c); else v.box(a0 * U, (y0 + G) * U, lo * U, (a1 - a0) * U, (y1 - y0) * U, (hi - lo) * U, c); };
  const Q = (s, a0, a1, y0, y1, d0, d1, c) => { const [z0, e, turned] = at[s], p = z0 + e * d0, q = z0 + e * d1, lo = Math.min(p, q), hi = Math.max(p, q); if (turned) F(lo, hi, y0, y1, a0, a1, c); else F(a0, a1, y0, y1, lo, hi, c); };
  // the fine things that hang there already, as boxes
  const busy = fine.map(f => (Array.isArray(f) ? f.slice(0, 6) : f.disc ? [f.disc[0] - f.disc[2], f.disc[0] + f.disc[2], f.disc[3], f.disc[4], f.disc[1] - f.disc[2], f.disc[1] + f.disc[2]] : f.ch ? [f.x - 1, f.x + f.w + 1, f.y - 1, f.y + f.h + 1, f.z, f.z + f.d] : null)).filter(Boolean);
  function free(s, a0, a1, y0, y1, deep = 1, flat = true) {
    const [p, q] = span(s); if (a0 < p || a1 > q || y0 < 1 || y1 > top) return false; const [z0, e, turned] = at[s]; if (e > 0 ? z0 + deep > lim(turned ? 0 : 2, 1) : z0 - deep < lim(turned ? 0 : 2, 0)) return false;
    for (let a = a0; a < a1; a++) for (let y = y0; y < y1; y++) { if (flat && !stone(get(s, a, y, -1))) return false; for (let d = 0; d < deep; d++) if (get(s, a, y, d) != null) return false; }
    const lo = e > 0 ? z0 - 1 : z0 - deep - 1, hi = e > 0 ? z0 + deep + 1 : z0 + 1; for (const f of busy) { const [x0, x1, , , k0, k1] = f, f0 = turned ? k0 : x0, f1 = turned ? k1 : x1, g0 = turned ? x0 : k0, g1 = turned ? x1 : k1; if (f0 < a1 && f1 > a0 && f[2] < y1 + G && f[3] > y0 + G && g0 < hi && g1 > lo) return false; }
    return true;
  }
  const take = (s, a0, a1, y0, y1, deep) => { const [z0, e, turned] = at[s], lo = e > 0 ? z0 : z0 - deep, hi = lo + deep; busy.push(turned ? [lo, hi, y0 + G, y1 + G, a0, a1] : [a0, a1, y0 + G, y1 + G, lo, hi]); };
  const find = (s, w, h, y0, y1, deep, tries = 60) => { const [p, q] = span(s); for (let i = 0; i < tries; i++) { const a = p + 1 + Math.floor(R(1) * (q - p - w - 1)), y = y0 + Math.floor(R(2) * Math.max(1, Math.min(y1, top) - h - y0)); if (free(s, a - 1, a + w + 1, y - 1, y + h + 1, deep)) { take(s, a, a + w, y, y + h, deep); return [a, y]; } } return null; };
  const tint = (s, a, y, k, d = -1) => { const c = cell(s, a, y, d), i = key(...c); paints.set(i, (paints.get(i) ?? 1) * k); };
  // dirt that ran down: columns of different lengths
  function streak(s, a0, a1, y, long, k = 0.66) { for (let a = a0; a < a1; a++) { if (R(3) < 0.3) continue; const l = 2 + Math.floor(R(4) * long); for (let j = 1; j <= l; j++) { if (!stone(get(s, a, y - j, -1))) break; if (get(s, a, y - j, 0) != null) { if (stone(get(s, a, y - j, 0))) tint(s, a, y - j, k + (1 - k) * j / (l + 1), 0); continue; } tint(s, a, y - j, k + (1 - k) * j / (l + 1)); } } }

  // ---- streaks under the sills
  for (const w of sills) { if (R(5) < 0.25) continue; streak(w.s, w.a - w.w - 1, w.a - w.w + 1, w.y - 2, 12); streak(w.s, w.a + w.w - 1, w.a + w.w + 1, w.y - 2, 12); if (R(6) < 0.4) streak(w.s, w.a - w.w + 1, w.a + w.w - 1, w.y - 2, 6, 0.76); }
  for (const s of SIDES) {
    const [p, q] = span(s), wide = q - p, back = s !== 'front';
    // ---- plaster that came off: the bricks under it, every course its own shade
    for (let k = Math.round(wide / (back ? 26 : 38)); k > 0; k--) {
      const w = 5 + Math.floor(R(7) * 10), h = 4 + Math.floor(R(8) * 8), a0 = p + 2 + Math.floor(R(9) * (wide - w - 4)), y0 = 4 + Math.floor(R(10) ** 1.4 * (top - h - 8)), id = n;
      for (let y = 0; y < h; y++) for (let a = 0; a < w; a++) { const u = (a + 0.5) / w * 2 - 1, t = (y + 0.5) / h * 2 - 1; if (u * u + t * t > 0.62 + hash3((a >> 1), (y >> 1), id, 5) * 0.55) continue; const c = stone(get(s, a0 + a, y0 + y, -1)); if (!c || get(s, a0 + a, y0 + y, 0) != null) continue; const row = (y0 + y) >> 1, b = Math.floor((a0 + a + (row & 1) * 2) / 4), r = hash3(b, row, id, 6), red = rgb(c)[0] > rgb(c)[2] * 1.7; paints.set(key(...cell(s, a0 + a, y0 + y, -1)), red ? blend(c, r < 0.5 ? '#8d8078' : '#a1948a', 0.7) : dim(r < 0.4 ? '#7d4636' : r < 0.75 ? '#8f5542' : '#69392d', 0.92)); }
    }
    // ---- stones that fell out
    if (!far) for (let k = Math.round(wide / 11); k > 0; k--) { const a = p + 2 + Math.floor(R(11) * (wide - 6)), y = (2 + Math.floor(R(12) * (top - 6) / 2)) * 2, w = 2 + Math.floor(R(13) * 3); for (let b = 0; b < (R(14) < 0.35 ? 2 : 1); b++) for (let i = 0; i < w; i++) { const x = a + i + b * 2, yy = y + b * 2; let ok = true; for (const j of [0, 1]) ok &&= !!stone(get(s, x, yy + j, -1)) && !!stone(get(s, x, yy + j, -2)) && get(s, x, yy + j, 0) == null && !busy.some(() => false); if (!ok) continue; const c = stone(get(s, x, yy, -2)); B(s, x, x + 1, yy, yy + 2, -1, 0, null); for (const j of [0, 1]) paints.set(key(...cell(s, x, yy + j, -2)), dim(c, 0.42)); } }
    // ---- a drainpipe near a corner, down to the street
    for (const e of back ? [0, 1] : [Math.floor(R(15) * 2)]) {
      let best = null; for (let o = 2; o < 16; o++) { const a = e ? q - o - 1 : p + o; let y0 = null; for (let y = 1; y <= top; y++) { const ok = y < top && free(s, a, a + 1, y, y + 1, 2); if (ok && y0 == null) y0 = y; if (!ok && y0 != null) { if (!best || y - y0 > best[2] - best[1] + 4) best = [a, y0, y]; y0 = null; } } }
      if (!best || best[2] - best[1] < 14) continue; const [a, y0, y1] = best, c = R(16) < 0.4 ? RUST : PIPE; Q(s, a, a + 1, y0 + 1, y1, 0.5, 1.5, c); Q(s, a, a + 1, y0, y0 + 1, 0.5, 2, dim(c, 0.8)); if (!far) { for (let y = y0 + 5; y < y1 - 2; y += 11) Q(s, a - 0.5, a + 1.5, y, y + 1, 0, 1.5, dim(c, 0.72)); if (y1 - y0 > 24) Q(s, a - 0.5, a + 1.5, y1 - 3, y1, 0, 2, dim(c, 1.12)); } take(s, a, a + 1, y0, y1, 2); streak(s, a - 1, a + 2, y0 + 8, 9, 0.7);
    }
    // ---- air conditioners, with the rust that drips from them
    for (let k = back ? 2 + Math.round(R(17) * 2) : 1; k > 0; k--) {
      const f = find(s, 7, 5, back ? 22 : 38, 999, 4); if (!f) continue; const [a, y] = f, c = R(18) < 0.5 ? BOX : '#a39d8e'; B(s, a, a + 7, y, y + 5, 0, 3, c); if (!far) { B(s, a + 1, a + 6, y + 1, y + 4, 2, 3, '#26262b'); for (let j = 1; j < 4; j++) Q(s, a + 1, a + 6, y + j, y + j + 0.5, 2.5, 3, dim(c, 0.8)); for (const i of [a + 0.5, a + 6]) Q(s, i, i + 0.5, y - 1.5, y, 0, 2.5, IRON); } streak(s, a + 1, a + 6, y, 16, 0.55);
    }
    // ---- a grille, a fuse box with its pipe
    for (let k = back ? 2 : 1; k > 0; k--) { const f = find(s, 5, 4, 10, 60, 1); if (!f) continue; const [a, y] = f; B(s, a, a + 5, y, y + 4, -1, 0, '#1b1b20'); if (!far) { for (let j = 0; j < 4; j++) Q(s, a, a + 5, y + j, y + j + 0.5, -0.5, 0.5, IRON); for (const i of [a - 0.5, a + 5]) Q(s, i, i + 0.5, y - 0.5, y + 4, 0, 0.5, IRON); } streak(s, a, a + 5, y, 7, 0.6); }
    if (back) { const f = find(s, 5, 7, 7, 20, 2); if (f) { const [a, y] = f; B(s, a, a + 5, y, y + 7, 0, 1, '#6d7370'); if (!far) { Q(s, a + 0.5, a + 4.5, y + 0.5, y + 6.5, 1, 1.5, '#7f8683'); Q(s, a + 3.5, a + 4, y + 3, y + 4, 1.5, 2, IRON); Q(s, a + 1, a + 2, y + 4.5, y + 5.5, 1.5, 2, '#d1a62c'); let t = y + 7; while (t < top - 1 && t < y + 60 && free(s, a + 2, a + 3, t, t + 1, 1)) t++; if (t > y + 9) Q(s, a + 2, a + 2.5, y + 7, t, 0, 0.5, IRON); } } }
    // ---- posters, torn; and what somebody wrote over them
    if (!far) for (let k = back ? 3 : 1; k > 0; k--) { const f = find(s, 5, 7, 7, 19, 1); if (!f) continue; const [a, y] = f, C = [['#c9bfa6', '#a8322a', '#2a2730'], ['#b8c0b4', '#2f5d7a', '#d8b03c'], ['#d3c6b0', '#31292c', '#b8542c'], ['#c4b48e', '#4c6a3a', '#26242a']][Math.floor(R(19) * 4)], cut = 1 + Math.floor(R(20) * 3); Q(s, a, a + 5, y, y + 7 - cut, 0, 0.5, C[0]); Q(s, a + (R(21) < 0.5 ? 0 : 1.5), a + 3.5, y + 7 - cut, y + 7, 0, 0.5, C[0]); const fr = (x0, x1, h0, h1, c) => Q(s, a + x0, a + x1, y + h0, y + h1, 0.5, 0.55, c); fr(0.5, 4.5, 3, 4, C[1]); fr(0.5, 3, 1.5, 2, C[2]); fr(0.5, 4, 0.5, 1, C[2]); }
  }
  // ---- everything that only changes a stone's colour, in one go
  v.paint((x, y, z, c) => { const p = paints.get(key(Math.floor(x / U), Math.floor(y / U), Math.floor(z / U))); if (p == null) return c; if (typeof p === 'string') return p; const h = stone(c); return h ? dim(h, Math.round(p * 6) / 6) : c; });
}
