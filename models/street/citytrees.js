// THE TREES ALONG THE STREETS: five kinds, five different ones of each (not one model turned round). Each is GROWN: a trunk, boughs, twigs, and leaves only where twigs end, so you see branches and sky through it.
//   plane     London plane, the big city's own tree: patchy pale bark, broad crown        locust    honey locust: thin, airy, leaves in flat layers
//   ginkgo    narrow and upright, all gold                                                  jacaranda violet, forks low, a wide umbrella
//   fanpalm   the tall thin palm of the boulevards, some with their dead leaves still hanging
// They stand in the ground (no planter): treepit_1 to 3 are the holes in the pavement they stand in.      name(far) -> Cubes      (npm run street -- plane_1 ...)
import { Cubes, h3, dim, blend, pick } from '../../src/core/cubes.js';
import { limb } from './trees.js';
const TAU = Math.PI * 2;
const dice = (seed) => { let n = 0; return (a = 0, b = 1) => a + h3(seed, ++n, seed * 7 + n, 91) * (b - a); };
const soft = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k); let n = 0; for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) n += h3(i + a, j + b, k + c, s) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); return n; };

// form(t) = how wide the crown is at the height t (0 its lowest leaves, 1 its top), of `wide`; tufts = how many clouds of leaves
const KINDS = {
  plane: { bark: ['#8f8a72', '#a8a386', '#c4bd9c', '#6f705a', '#b3ab8c'], leaf: ['#17300f', '#264a15', '#3a661c', '#528227', '#78a038'], r: 22, fork: [290, 340], top: [790, 930], wide: [245, 285], form: (t) => Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.62) ** 2)), tufts: [28, 33], rise: 0.75, puff: [64, 92], flat: 0.74, hole: 0.37, u: 21 },
  locust: { bark: ['#3b2c24', '#4a382d', '#2f231d', '#564236'], leaf: ['#34500f', '#4f721a', '#6f9226', '#93b236', '#bccf52'], r: 15, fork: [270, 330], top: [720, 850], wide: [235, 285], form: (t) => 0.62 + 0.45 * Math.sin(t * 2.6) - t * t * 0.42, tufts: [24, 29], rise: 0.55, puff: [56, 84], flat: 0.36, hole: 0.45, u: 12.5 },
  ginkgo: { bark: ['#6d6257', '#7e7265', '#5b5148', '#8d8072'], leaf: ['#7d4e0a', '#a96e0e', '#d09015', '#ebb226', '#f8d24c'], r: 15, fork: [235, 280], top: [780, 930], wide: [150, 190], form: (t) => (t < 0.35 ? 0.72 + t * 0.8 : 1 - ((t - 0.35) / 0.65) ** 1.7 * 0.8), tufts: [24, 28], rise: 1.5, puff: [44, 64], flat: 1.05, hole: 0.38, u: 13.5 },
  jacaranda: { bark: ['#4b3a34', '#5c4840', '#3c2e2a', '#6b554b'], leaf: ['#2f1b63', '#472c8a', '#6443b0', '#8460cf', '#ab8bec'], under: ['#2c4a22', '#3c602a'], r: 18, fork: [220, 270], top: [640, 740], wide: [265, 305], form: (t) => (t < 0.4 ? 0.8 + t * 0.5 : Math.sqrt(Math.max(0, 1 - ((t - 0.4) / 0.66) ** 2))), tufts: [27, 32], rise: 0.8, puff: [60, 88], flat: 0.55, hole: 0.41, u: 17 },
};
function grown(name, i, far) {
  const K = KINDS[name], R = dice(i * 131 + name.length * 17), m = new Cubes(), wood = m.grid(far ? 12 : 6), H = K.top[0] + (K.top[1] - K.top[0]) * [0.55, 0.05, 1, 0.3, 0.78][i - 1], wide = R(...K.wide), F = R(...K.fork), lean = [R(-18, 18), R(-18, 18)], puffs = [], low = F * 1.02;
  const W = (a, b, r0, r1, s) => limb(wood, a, b, Math.max(r0, wood.u * 0.55), Math.max(r1, wood.u * 0.55), K.bark, s);
  // the trunk: a little crooked, thick at the foot, roots that run out
  const mid = [lean[0] * 0.4 + R(-8, 8), F * 0.5, lean[1] * 0.4 + R(-8, 8)], crotch = [lean[0], F, lean[1]]; W([0, 0, 0], mid, K.r * 1.12, K.r, 3); W(mid, crotch, K.r, K.r * 0.86, 4); W([0, 0, 0], [mid[0] * 0.2, 46, mid[2] * 0.2], K.r * 1.6, K.r * 1.05, 5);
  if (!far) for (let q = 0, n = 5 + (i % 2); q < n; q++) { const a = (q + R(-0.3, 0.3)) / n * TAU, l = K.r * R(1.9, 2.7); W([Math.cos(a) * l, 2, Math.sin(a) * l], [Math.cos(a) * K.r * 0.6, 38, Math.sin(a) * K.r * 0.6], 6, 9, q + 9); }
  // where the leaves are: clouds spread over the whole crown, no two too close; one side a little fuller, a gap here and there (every tree another crown)
  const n = Math.round(R(...K.tufts)), full = R(0, TAU), gapA = R(0, TAU), gapT = R(0.2, 0.7);
  for (let q = 0, tries = 0; q < n && tries < 900; tries++) {
    const t = q === 0 ? 0.97 : R() ** 0.85, r = R(...K.puff) * (1 - t * 0.18), a = R(0, TAU), most = Math.max(0, wide * K.form(t) * (1 + 0.14 * Math.cos(a - full)) - r * 0.6), d = q === 0 ? 0 : most * Math.sqrt(R(0.12, 1)), ry = r * K.flat * R(0.85, 1.15), y = Math.min(H - ry, Math.max(low + ry * 0.75, low + t * (H - low)));
    if (q && Math.abs(Math.atan2(Math.sin(a - gapA), Math.cos(a - gapA))) < 0.42 && Math.abs(t - gapT) < 0.16 && d > most * 0.4) continue; const p = [lean[0] * (1 + t * 0.4) + Math.cos(a) * d, y, lean[1] * (1 + t * 0.4) + Math.sin(a) * d];
    if (puffs.some(o => Math.hypot(o[0] - p[0], (o[1] - p[1]) / Math.max(0.5, K.flat), o[2] - p[2]) < (r + o[3]) * (tries < 400 ? 0.52 : 0.4))) continue; puffs.push([...p, r, ry, R(-0.1, 0.1)]); q++;
  }
  // the wood that carries them: the leader first, then every cloud, from the inside out, gets a bough from the nearest wood below it
  const bones = [], bone = (a, b, r0, r1, s) => { const c = [0, 1, 2].map(k => (a[k] + b[k]) / 2 + (k === 1 ? Math.hypot(b[0] - a[0], b[2] - a[2]) * -0.12 : R(-9, 9))); W(a, c, r0, (r0 + r1) / 2, s); W(c, b, (r0 + r1) / 2, r1, s + 1); for (const [p, q, x, y] of [[a, c, r0, (r0 + r1) / 2], [c, b, (r0 + r1) / 2, r1]]) for (let t = 0.25; t <= 1; t += 0.25) bones.push([...[0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t), x + (y - x) * t]); };
  for (let t = 0.8; t <= 1; t += 0.05) bones.push([crotch[0] * t, F * t, crotch[2] * t, K.r * 0.8]); bone(crotch, puffs[0].slice(0, 3), K.r * 0.66, 4, 6);
  puffs.slice(1).sort((a, b) => Math.hypot(a[0], a[2]) + a[1] * 0.5 - Math.hypot(b[0], b[2]) - b[1] * 0.5).forEach((p, q) => { let best = 1e9, B = null; for (const b of bones) { const flat = Math.hypot(b[0] - p[0], b[2] - p[2]), d = Math.hypot(flat, p[1] - b[1]) + Math.max(0, flat * K.rise - (p[1] - b[1])) * 1.3; if (d < best) { best = d; B = b; } } const l = Math.hypot(p[0] - B[0], p[1] - B[1], p[2] - B[2]); bone(B.slice(0, 3), p.slice(0, 3), Math.min(B[3] * 0.85, 3.5 + l * 0.034), 3, q * 2 + 20); });
  // the leaves: every tuft a flat cloud with a torn edge and holes; dark inside and below, light on top; every tuft its own shade
  const u = K.u * (far ? 2 : 1), g = m.grid(u), lowest = F * 0.95, B = (k, s) => Math.floor(Math[s < 0 ? 'min' : 'max'](...puffs.map(l => l[k] + s * l[k === 1 ? 4 : 3] * 1.2)) / u) + s, C = K.leaf, y0 = Math.min(...puffs.map(p => p[1])), seed = i * 7;
  for (let x = B(0, -1); x <= B(0, 1); x++) for (let y = Math.max(Math.ceil(lowest / u), B(1, -1)); y <= B(1, 1); y++) for (let z = B(2, -1); z <= B(2, 1); z++) {
    const p = [(x + 0.5) * u, (y + 0.5) * u, (z + 0.5) * u]; let best = 9, L = null; for (const l of puffs) { const d = Math.hypot((p[0] - l[0]) / l[3], (p[1] - l[1]) / l[4], (p[2] - l[2]) / l[3]); if (d < best) { best = d; L = l; } } if (best > 1.2) continue;
    const s = far ? 26 : 17, big = soft(p[0] / s, p[1] / s, p[2] / s, seed), r = h3(x, y, z, seed + 1); if (best > 0.72 + big * 0.5 || (best > 0.45 && big < K.hole) || (best > 0.8 && r < 0.3)) continue;
    const up = (p[1] - L[1]) / L[4] * 0.5 + 0.5, high = (p[1] - y0) / (H - y0), k = up * 0.52 + high * 0.24 + (r - 0.5) * 0.34 + L[5] + 0.08 - (best < 0.5 ? 0.25 : 0); g.set(x, y, z, K.under && up < 0.3 && r < 0.5 ? pick(K.under, r * 2) : pick(C, Math.max(0, Math.min(0.999, k))));
  }
  // single leaves and twig ends that stick out
  if (!far) { const t = m.grid(u / 2), out = []; g.each((x, y, z, c) => { for (const [a, b, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (h3(x * 3 + a, y * 3 + b, z * 3 + e, seed + 9) < 0.06 && g.get(x + a, y + b, z + e) === undefined) out.push([x, y, z, a, b, e, c]); });
    for (const [x, y, z, a, b, e, c] of out) { const o = [0, 1, 2].map(q => (h3(x, y, z, seed + q + 11) < 0.5 ? 0 : 1)), P = [x * 2 + (a > 0 ? 2 : a < 0 ? -1 : o[0]), y * 2 + (b > 0 ? 2 : b < 0 ? -1 : o[1]), z * 2 + (e > 0 ? 2 : e < 0 ? -1 : o[2])], k = blend(c, C[4], 0.35); t.set(...P, k); if (o[0]) t.set(P[0], P[1] - 1, P[2], dim(k, 0.85)); } }
  return m;
}

// the fan palm: a tall thin trunk with rings, a ball of fans, below it (some) the skirt of dead ones
function fanpalm(i, far) {
  const R = dice(i * 77 + 5), m = new Cubes(), u = far ? 12 : 6, g = m.grid(u), H = [930, 1120, 820, 1030, 1210][i - 1], bow = [38, -18, 60, 10, -42][i - 1], side = R(-20, 20), skirt = [0, 150, 70, 0, 210][i - 1], bark = ['#7d6a58', '#8f7a65', '#6b5a4b', '#9b8872'], top = H - 95, at = (y) => { const t = y / top; return [bow * t ** 1.7, side * t ** 2]; };
  for (let y = 0; y < top / u; y++) { const cm = y * u, t = cm / top, [cx, cz] = at(cm), ring = Math.floor(cm / 18), r = (15 + 10 * (1 - t) ** 3 + (t > 0.93 ? 5 : 0) + (cm % 18 < 6 ? 2 : 0) + (cm < 40 ? (40 - cm) * 0.32 : 0)) / u, Q = Math.ceil(r) + 1, X0 = Math.floor(cx / u), Z0 = Math.floor(cz / u);
    for (let x = -Q; x <= Q; x++) for (let z = -Q; z <= Q; z++) { const dx = X0 + x + 0.5 - cx / u, dz = Z0 + z + 0.5 - cz / u; if (Math.hypot(dx, dz) > Math.max(r, 0.8)) continue; const c = pick(bark, h3(Math.floor(Math.atan2(dz, dx) * 1.6 + 9), ring, i, 7)); g.set(X0 + x, y, Z0 + z, cm % 18 < 6 && !far ? dim(c, 0.72) : c); } }
  const f = m.grid(far ? 15 : 8), U = f.u, [cx, cz] = at(top), GREEN = ['#1d3f1a', '#2b5a22', '#3d752a', '#578f33', '#83ad45'], DEAD = ['#5e4527', '#775a33', '#8d6d40', '#4c371f'];
  const fan = (a, up, stalk, r, cols, droop, s) => { const cu = Math.cos(up), su = Math.sin(up), D = [Math.cos(a) * cu, su, Math.sin(a) * cu], S = [-Math.sin(a), 0, Math.cos(a)], C = [cx + D[0] * stalk, top + D[1] * stalk, cz + D[2] * stalk], put = (p, c) => f.set(...p.map(v => Math.floor(v / U)), c);
    for (let d = 8; d < stalk; d += U * 0.7) put([cx + D[0] * d, top + D[1] * d, cz + D[2] * d], cols[1]);
    const blades = far ? 9 : 15; for (let b = 0; b < blades; b++) { const w = (b / (blades - 1) - 0.5) * 3.5, l = r * (0.72 + 0.28 * Math.cos(w * 0.8)) * (0.9 + h3(b, s, 1, 5) * 0.2), shade = h3(b, s, 0, 4); for (let d = 0; d < l; d += U * 0.75) { const e = d / l, q = [0, 1, 2].map(k => C[k] + (D[k] * Math.cos(w) + S[k] * Math.sin(w)) * d); q[1] -= e ** 2.2 * droop + (b % 2) * 3; put(q, pick(cols, Math.max(0, Math.min(0.999, 0.22 + su * 0.22 + shade * 0.35 + e * 0.28)))); } } };
  const n = far ? 15 : 24; for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, up = 1.35 - t * 1.95 + R(-0.1, 0.1); fan(q * 2.399 + i, up, R(50, 74), R(56, 74), GREEN, 26 + t * 30, q + i * 40); }
  for (let y = 0, q = 0; y < skirt; y += far ? 34 : 20, q++) for (let b = 0; b < (far ? 5 : 7); b++) { const a = q * 0.7 + b / (far ? 5 : 7) * TAU, l = R(40, 62) * (1 - y / skirt * 0.35), [px, pz] = at(top - y); for (let d = 0; d < l; d += U * 0.7) { const o = 14 + Math.sin(Math.min(1, d / l * 1.4) * 1.5) * 24; for (const w of far ? [0] : [-5, 4]) f.set(Math.floor((px + Math.cos(a) * o - Math.sin(a) * w) / U), Math.floor((top - y - 6 - d) / U), Math.floor((pz + Math.sin(a) * o + Math.cos(a) * w) / U), pick(DEAD, h3(b, q, d >> 4, 6))); } }
  return m;
}

// the hole in the pavement a tree stands in, 1.6 m square and hardly higher than the slabs: 1 an iron grate, 2 a granite edge with earth, weeds and leaves, 3 setts laid round it
function pit(i, far) {
  const m = new Cubes(), u = far ? 10 : 5, g = m.grid(u), N = 80 / u, EARTH = ['#2b1f17', '#35271d', '#231911', '#3d2e22'], LEAVES = ['#6b7a2c', '#a07a24', '#5b4a22', '#84902f'], IRON = ['#25262a', '#2f3035', '#1e1f23'], STONE = ['#8b8792', '#7b7782', '#99959f', '#6e6b75'];
  for (let x = -N; x < N; x++) for (let z = -N; z < N; z++) { const cx = Math.abs((x + 0.5) * u), cz = Math.abs((z + 0.5) * u), e = 80 - Math.max(cx, cz), d = Math.hypot(cx, cz), r = h3(x, z, i, 3); let c, h = 1;
    if (i === 1) { if (e < 8) { c = pick(IRON, r); } else if (d < 34) c = pick(EARTH, r); else { const ray = Math.floor(Math.atan2(z + 0.5, x + 0.5) / TAU * 40), ring = d % 20 < 5; if (ring || ray % 2 || cx < 5 || cz < 5) c = pick(IRON, r); else { g.set(x, 0, z, '#0d0b0b'); continue; } } }
    else if (i === 2) { if (e < 11) { const n = Math.floor((cx > cz ? z : x) * u / 40 + 20); c = pick(STONE, h3(n, cx > cz ? 1 : 2, x < 0 ? 1 : 0, 6)); h = 2; if (!far && ((cx > cz ? z : x) * u) % 40 === 0) c = dim(c, 0.6); } else c = r < 0.13 ? pick(LEAVES, h3(x, z, 5, 4)) : pick(EARTH, r); }
    else { const s = far ? 20 : 15, off = (Math.floor((z * u + 90) / s) % 2) * 7, a = Math.floor((x * u + 90 + off) / s), b = Math.floor((z * u + 90) / s); if (d < 40) c = r < 0.2 ? pick(LEAVES, h3(x, z, 5, 4)) : pick(EARTH, r); else c = !far && ((x * u + 90 + off) % s < u || (z * u + 90) % s < u) ? '#3a3638' : pick(STONE, h3(a, b, 2, 8)); }
    for (let y = 0; y < h; y++) g.set(x, y, z, c); }
  if (!far && i > 1) for (let q = 0; q < 9; q++) { const a = q * 2.4, d = 26 + h3(q, i, 0, 2) * 28, x = Math.floor(Math.cos(a) * d / u), z = Math.floor(Math.sin(a) * d / u), l = 2 + Math.floor(h3(q, i, 1, 2) * 3); for (let y = 1; y <= l; y++) g.set(x + (y > 2 ? 1 : 0), y, z, pick(['#4c6630', '#5d7a36', '#74904a'], h3(q, y, 0, 3))); }
  return m;
}
const all = {}; for (const k of [...Object.keys(KINDS), 'fanpalm']) for (let i = 1; i <= 5; i++) all[`${k}_${i}`] = (far) => (k === 'fanpalm' ? fanpalm(i, far) : grown(k, i, far)); for (let i = 1; i <= 3; i++) all[`treepit_${i}`] = (far) => pit(i, far);
export default all;
