// THE CITY'S TREES, laid again in real cubes after the first ones (same shape, same box). far: the copy from about 26 m on: bigger cubes, no small things.
import { Cubes, h3, dim, blend, pick } from '../../src/core/cubes.js';
const STONE = ['#a08e96', '#94828b', '#aa9aa0', '#8a7a84', '#9c8a90'], TAN = ['#ab8c82', '#a08078', '#b39990', '#93766f', '#a88a84'];
// the planter: blocks of stone with open joints, a darker course at the ground, a hedge along the rim, flowers in it
export function planter(m, r, h, flowers, far, stone = STONE, hedge = ['#1d4a1c', '#27601f', '#3a7a28', '#4f8f30']) {
  const u = far ? 10 : 5, g = m.grid(u), R = Math.round(r / u), H = Math.round(h / u), L = Math.round(40 / u);
  for (let y = 0; y < H; y++) for (let x = -R; x < R; x++) for (let z = -R; z < R; z++) {
    const ex = x === -R || x === R - 1, ez = z === -R || z === R - 1, rim = x < -R + 3 || x >= R - 3 || z < -R + 3 || z >= R - 3; if (!rim && y < H - 2) continue;
    if (!rim) { if (y === H - 2) g.set(x, y, z, pick(['#3e2818', '#4a3020', '#35210f'], h3(x >> 2, y, z >> 2, 3))); continue; }
    const along = ez && !ex ? x + R : z + R, low = y < Math.round(15 / u), n = Math.floor((along + (low ? L / 2 : 0)) / L), seam = !far && (along + (low ? L / 2 : 0)) % L === 0 && along > 0;
    if (!far && ((ex && ez) || (seam && (ex || ez)) || (y === Math.round(15 / u) - 1 && (ex || ez) && h3(x, z, y, 9) < 0.55))) continue;                  // (joints; the corners taken off)
    const side = ex ? (x < 0 ? 1 : 2) : ez ? (z < 0 ? 3 : 4) : 5, c = pick(stone, h3(n, side, low ? 1 : 0, 5)); g.set(x, y, z, ex || ez ? (low ? dim(c, 0.72) : y === H - 1 ? blend(c, '#ffffff', 0.12) : h3(x, y, z, 6) < 0.1 && !far ? dim(c, 0.86) : c) : far ? c : dim(c, 0.95));
  }
  const b = R - Math.round(15 / u); for (let x = -b; x < b; x++) for (let z = -b; z < b; z++) { const e = Math.min(x + b, b - 1 - x, z + b, b - 1 - z), w = far ? 1 : 3; if (e >= w) continue; const t = 2 + (h3(x >> 1, z >> 1, 0, 12) < 0.5 && !far ? 1 : 0), f = h3(x, z, 1, 13) < (far ? 0.22 : 0.1);
    for (let y = 0; y < t; y++) g.set(x, H - 1 + y, z, pick(hedge, (h3(x >> 1, y, z >> 1, 14) + y / t) / 2)); if (f && flowers) g.set(x, H - 1 + t - (far ? 1 : 0), z, pick(flowers, h3(x, z, 2, 15))); }
  return g;
}
// wood along a line that gets thinner: ridges of bark run along it
export function limb(g, a, b, r0, r1, cols, seed = 1) {
  const u = g.u, d = [0, 1, 2].map(i => b[i] - a[i]), n = Math.ceil(Math.hypot(...d) / u) * 2 || 1; for (let i = 0; i <= n; i++) { const t = i / n, c = d.map((q, k) => (a[k] + q * t) / u), r = (r0 + (r1 - r0) * t) / u, R = Math.ceil(r) + 1;
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const X = Math.floor(c[0]) + x, Z = Math.floor(c[2]) + z, Y = Math.floor(c[1]), px = X + 0.5 - c[0], pz = Z + 0.5 - c[2], w = Math.floor(Math.atan2(pz, px) * 2.6 + 20); if (Math.hypot(px, pz) > r * (0.86 + h3(w, Math.floor(Y / 5), seed, 21) * 0.3)) continue; g.set(X, Y, Z, pick(cols, h3(w, Math.floor(Y / 4 + w), seed, 22))); } }
}
// a crown of clouds: each lobe is dark below and light on top, blocks of leaves stick out of it. lobes: [x, y, z, r, ry] cm
export function crown(m, lobes, cols, far, { u = 12.5, seed = 1, ragged = 0.26, bumps = 0.2, bloom } = {}) {
  if (far) u *= 1.9; const g = m.grid(u), B = (k, s) => Math.floor(Math[s < 0 ? 'min' : 'max'](...lobes.map(l => l[k] + s * l[k === 1 ? 4 : 3])) / u) + s;
  for (let x = B(0, -1); x <= B(0, 1); x++) for (let y = B(1, -1); y <= B(1, 1); y++) for (let z = B(2, -1); z <= B(2, 1); z++) {
    const p = [(x + 0.5) * u, (y + 0.5) * u, (z + 0.5) * u], r = h3(x, y, z, seed); let best = 9, L = null; lobes.forEach((l) => { const d = Math.hypot((p[0] - l[0]) / l[3], (p[1] - l[1]) / l[4], (p[2] - l[2]) / l[3]); if (d < best) { best = d; L = l; } });
    if (best > 1 + (r - 0.6) * ragged) continue; if (best < 0.55 && !far) { g.set(x, y, z, cols[0]); continue; }
    const up = (p[1] - L[1]) / L[4] * 0.5 + 0.5, k = Math.max(0, Math.min(0.999, up * 0.72 + (h3(x, y, z, seed + 7) - 0.5) * 0.42 + 0.14)); g.set(x, y, z, L[5] ? pick(L[5], k) : pick(cols, k));
  }
  if (far || !bumps) return g;
  // small blocks of half the size here and there on the outside: twigs, single leaves, blossoms
  const s = m.grid(u / 2), out = []; g.each((x, y, z, c) => { for (const [a, b, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]) if (g.get(x + a, y + b, z + e) === undefined) out.push([x, y, z, a, b, e, c]); });
  for (const [x, y, z, a, b, e, c] of out) { if (h3(x * 3 + a, y * 3 + b, z * 3 + e, seed + 9) > bumps) continue; const o = [h3(x, y, z, seed + a + 11) < 0.5 ? 0 : 1, h3(x, y, z, seed + b + 12) < 0.5 ? 0 : 1, h3(x, y, z, seed + e + 13) < 0.5 ? 0 : 1], P = [x * 2 + (a > 0 ? 2 : a < 0 ? -1 : o[0]), y * 2 + (b > 0 ? 2 : o[1]), z * 2 + (e > 0 ? 2 : e < 0 ? -1 : o[2])], long = h3(x, y, z, seed + 15) < 0.5;
    const k = bloom && h3(x, y, z, seed + 16) < bloom[1] ? pick(bloom[0], h3(x, y, z, seed + 17)) : blend(c, '#fff2b0', 0.1 + h3(x, y, z, seed + 18) * 0.12); s.set(...P, k); if (long) s.set(P[0] + (a ? 0 : 1 - 2 * o[0]), P[1], P[2] + (a ? 1 - 2 * o[2] : 0), k); }
  return g;
}
const BARK = ['#6e3018', '#83391d', '#5c2712', '#94482a', '#7a3519'], DARKBARK = ['#5c2a1c', '#6e3524', '#4c2116', '#7d4230', '#63301f'];
function tree({ base, stone, flowers, trunkTop, r, bark = BARK, forks = [], roots = 1, lobes, cols, far, o = {} }) {
  const m = new Cubes(); planter(m, base, 40, flowers, far, stone); const g = m.grid(far ? 10 : 5); limb(g, [0, 28, 0], [0, trunkTop, 0], r * 1.15, r * 0.85, bark, 3); limb(g, [0, 28, 0], [0, 75, 0], r * 1.7, r, bark, 4);
  if (roots && !far) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, R = r * (2.1 + h3(i, 0, 0, 5) * 0.8); limb(g, [Math.cos(a) * R, 32, Math.sin(a) * R], [Math.cos(a) * r * 0.6, 95, Math.sin(a) * r * 0.6], 8, 9, bark, i + 9); }
  for (const [x0, y0, z0, x1, y1, z1, a = 14, b = 9] of forks) limb(g, [x0, y0, z0], [x1, y1, z1], a, b, bark, 6);
  crown(m, lobes, cols, far, o); return m;
}
// a palm: rings round the trunk, fronds with a pale rib and leaves that hang from both sides
function palm({ H, base, stone, cols, bark, rough, lean = 0, long, fronds, far, flowers, tuft }) {
  const m = new Cubes(); planter(m, base, 40, flowers, far, stone); const u = far ? 10 : 5, g = m.grid(u), top = H * 0.8, at = (y) => lean * ((y - 40) / (top - 40)) ** 1.6;
  for (let y = Math.floor(30 / u); y < top / u; y++) {
    const cm = y * u, ring = Math.floor(cm / (rough ? 25 : 20)), in_ = (cm % (rough ? 25 : 20)) / (rough ? 25 : 20), t = (cm - 40) / (top - 40), r = (rough ? 25 + 9 * (1 - in_) + (h3(ring, 0, 0, 3) - 0.5) * 5 : 19 + 4 * in_ + (t < 0.18 ? (0.18 - t) * 55 : 0)) / u, cx = at(cm) / u + (rough ? (h3(ring, 1, 0, 3) - 0.5) * 0.9 : 0), R = Math.ceil(r) + 1;
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const X = Math.floor(cx) + x, dx = X + 0.5 - cx, dz = z + 0.5; if (Math.max(Math.hypot(dx, dz), Math.max(Math.abs(dx), Math.abs(dz)) * 1.12) > r) continue; const w = Math.floor(Math.atan2(dz, dx) * 1.9 + 9), c = pick(bark, h3(w, ring, 0, 7)); g.set(X, y, z, in_ < 0.24 && !far ? dim(c, 0.68) : c); }
  }
  const f = far ? m.grid(15) : m.grid(7), U = f.u, C = [lean, top, 0];
  for (let i = 0; i < fronds; i++) {
    const a = i / fronds * Math.PI * 2 + (i % 2) * 0.12 + 0.2, lay = i % 3, up = [0.95, 0.55, 0.2][lay], L = long * [0.86, 1, 0.9][lay], ca = Math.cos(a), sa = Math.sin(a), n = Math.ceil(L / U * 1.7), wide = 34;
    for (let s = 0; s <= n; s++) { const t = s / n, d = t * L * (1 - 0.12 * t), y = C[1] + 10 + up * 125 * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.6) - t ** 2.6 * (105 + 60 * up), W = wide * Math.min(1, t * 5 + 0.25) * (1 - Math.max(0, t - 0.55) * 1.6), notch = !far && (s % 6) < 2 && t > 0.2;
      for (let q = -W; q <= W; q += U * 0.5) { const b = Math.abs(q), e = b / (W + 0.01); if (notch && e > 0.55) continue; const X = C[0] + ca * d - sa * q, Z = C[2] + sa * d + ca * q, Y = y - b * 0.62 - (e > 0.8 ? 4 : 0); const k = b < U * 0.6 ? pick(cols.slice(-2), h3(s, i, 0, 3)) : pick(cols, Math.max(0, Math.min(0.99, 0.62 - e * 0.35 - t * 0.12 + (h3(s >> 1, i, q > 0 ? 1 : 0, 4) - 0.5) * 0.5 + (t > 0.8 ? 0.3 : 0)))); f.set(Math.floor(X / U), Math.floor(Y / U), Math.floor(Z / U), k); } }
  }
  for (let x = -5; x <= 5; x++) for (let y = -4; y <= 5; y++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, y * 1.1, z) * U < 22) f.set(Math.floor(C[0] / U) + x, Math.floor(C[1] / U) + y + 1, z, pick(cols, h3(x, y, z, 5) * 0.6));
  if (!far && rough) for (const [x, z] of [[-14, 14], [16, 8], [2, -18]]) for (let n = 0; n < 7; n++) f.set(Math.floor(x / U + h3(n, x + 50, 0, 1) * 3 - 1.5), Math.floor((C[1] - 8 - h3(n, x + 50, 1, 1) * 15) / U), Math.floor(z / U + h3(n, x + 50, 2, 1) * 3 - 1.5), pick(['#b5622a', '#8f4a20', '#c97a35'], h3(n, x + 50, 3, 1)));
  if (tuft) for (const [x, z, h, k] of tuft) for (let b = 0; b < (far ? 2 : 5); b++) { const a = b * 1.3 + k; for (let y = 0; y < h; y += U / 2) { const e = (y / h) ** 2 * 34; for (const w of far ? [0] : [-3, 3]) f.set(Math.floor((x + Math.cos(a) * e - Math.sin(a) * w) / U), Math.floor((40 + y) / U), Math.floor((z + Math.sin(a) * e + Math.cos(a) * w) / U), pick(cols, 0.15 + y / h * 0.6 + (w > 0 ? 0.15 : 0))); } }
  return m;
}
const ORANGE = ['#8a3208', '#b04a0c', '#d06a12', '#e6861e', '#f4a436'], GREEN = ['#1c4410', '#2c5f18', '#3f7a22', '#5a962e', '#7bb040'], DEEP = ['#0e2c12', '#17401a', '#205424', '#2e6a2c', '#418038'], PINK = ['#a81c66', '#cf3388', '#ec4fa4', '#fa72bb', '#ff9fd2'], UNDER = ['#16381a', '#1f4c22', '#2b622c'];
export default {
  palm: (far) => palm({ H: 610, base: 112, rough: true, cols: ['#143a16', '#1f5a1e', '#2f7626', '#4f942e', '#86b43c'], bark: ['#8a3f1e', '#9c4c26', '#74331a', '#a85a30'], long: 225, fronds: 11, far, flowers: ['#d8452e', '#e8a03a', '#c8b040'] }),
  vpalm: (far) => palm({ H: 565, base: 104, stone: TAN, cols: ['#2c6a18', '#428420', '#5f9e28', '#88b634', '#c4cc44'], bark: ['#a04e28', '#b05c32', '#8c4220', '#9a4826'], lean: 22, long: 205, fronds: 10, far, flowers: ['#7aa83a', '#d8c040'], tuft: [[52, 46, 95, 0], [74, 20, 70, 1], [36, 70, 70, 2], [72, 66, 58, 3], [-66, 56, 40, 4]] }),
  autumn: (far) => tree({ base: 100, stone: TAN, flowers: ['#d8302a', '#f0702a'], trunkTop: 270, r: 17, far, forks: [[0, 150, 0, 78, 250, 18, 12, 7], [0, 175, 0, -76, 262, -16, 12, 7], [0, 170, 0, 8, 260, 72, 11, 7], [0, 180, 0, -6, 265, -70, 11, 7]], cols: ORANGE,
    lobes: [[0, 432, 0, 44, 30], [-16, 385, 14, 62, 30], [34, 368, -22, 56, 30], [-46, 318, -10, 60, 34], [48, 312, 26, 60, 34], [2, 318, -52, 56, 32], [-8, 312, 56, 54, 32], [-66, 262, 34, 42, 28], [66, 252, -28, 42, 28], [32, 238, 58, 40, 26], [-34, 246, -58, 42, 28], [74, 266, 44, 32, 24]].map(l => [Math.max(-(108 - l[3]), Math.min(108 - l[3], l[0])), l[1], Math.max(-(108 - l[3]), Math.min(108 - l[3], l[2])), l[3], l[4]]) }),
  green: (far) => tree({ base: 110, flowers: ['#c8302c', '#e07a3a'], trunkTop: 280, r: 24, far, forks: [[0, 140, 0, 108, 256, 22, 17, 10], [0, 140, 0, -110, 250, -24, 17, 10], [0, 165, 0, 14, 262, 96, 14, 9], [0, 165, 0, -10, 262, -98, 14, 9]], cols: GREEN, o: { u: 14 },
    lobes: [[0, 440, 0, 76, 38], [-40, 398, 28, 70, 34], [48, 392, -26, 72, 36], [-86, 330, -18, 80, 44], [84, 334, 22, 82, 44], [4, 338, -84, 80, 44], [-6, 330, 86, 80, 42], [-112, 276, 40, 54, 32], [110, 272, -46, 54, 32], [58, 262, 100, 52, 30], [-54, 266, -104, 54, 30], [0, 320, 0, 90, 50]] }),
  vcypress: (far) => tree({ base: 70, stone: TAN, flowers: ['#d8a030', '#d8452e', '#e6c840'], trunkTop: 130, r: 11, roots: 0, far, cols: DEEP, o: { u: 10, ragged: 0.34, bumps: 0.16 }, lobes: [[0, 130, 0, 58, 50], [0, 200, 0, 66, 90], [2, 280, -2, 56, 90], [-2, 355, 2, 40, 80], [0, 420, 0, 25, 60], [0, 468, 0, 13, 36]] }),
  cherry: (far) => { const R = [[0, 408, 0, 46], [-44, 384, 20, 40], [42, 380, -18, 42], [6, 372, 50, 38], [-8, 370, -52, 40], [-78, 336, -20, 38], [78, 332, 18, 40], [-52, 330, 62, 38], [54, 330, -62, 38], [44, 322, 66, 38], [-50, 322, -66, 38], [-94, 286, 30, 34], [94, 280, -28, 34], [4, 300, 94, 36], [-4, 296, -96, 34], [66, 262, 62, 32], [-70, 258, -58, 32], [-62, 250, 62, 30], [66, 252, -66, 30], [0, 256, 60, 34]];
    return tree({ base: 100, stone: ['#8d7a78', '#806e6c', '#988683', '#75625f'], flowers: ['#ff8cc4', '#ee4aa0'], trunkTop: 260, r: 19, bark: DARKBARK, far, forks: [[0, 150, 0, 92, 252, 14, 13, 8], [0, 150, 0, -90, 246, -16, 13, 8], [0, 170, 0, 8, 262, 80, 12, 7], [0, 170, 0, -8, 262, -80, 12, 7]], cols: PINK, o: { u: 11, bumps: 0.26, ragged: 0.4 },
      lobes: [...R.map(l => [l[0], l[1], l[2], l[3], l[3] * 0.78]), [0, 330, 0, 98, 72, UNDER], [0, 282, 0, 88, 42, UNDER]] }); },
};
