// THE SQUARE-CUT CARS (sedans, hatchback, pickup, SUVs): what they share. Everything is laid in even courses of blocks about a hand and a half wide, seams above seams, both sides alike, stairs for the slanted posts; each car file gives its own measures (cm) and lays its own face and back.
//   const { ..., done } = street({ hex, x, sill, ... })     the tools of _car.js lay(), and these:
//     course(y0, y1, x, { z1, z0, s, t })     a row along both sides, open where the wheels and the gaps between the doors are;   s = darker or lighter
//     bar(y0, y1, z, [[x0, x1], ...], { s, c, d })     a row across the front (z > 0) or the back, pieces given from the middle outwards (0 = right across the middle), on both sides
//     flat(x0, x1, z1, z0, y, { d })     a top (hood, roof, trunk), y = a height or a function of z;  x0 < 0: across the middle, else on both sides
//     flare(which, [[a, b, y0, y1], ...])     the steps round a wheel: from a to b cm before and behind its middle
//     glass({...}), posts, mirrors, handles, rack: see below;   top = a fixed colour for the roof and its posts (the Striker's black one, the Cruiser's cream one; the supercars' top is a height)
import { hash3 } from '../../src/core/voxels.js';
import { paint } from '../_parts.js';
import { car, lay } from './_car.js';

export const even = (a, b, size = 15.5) => { const n = Math.max(1, Math.round(Math.abs(b - a) / size)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
export const JET = '#0d0b13', TRIM = '#25202f', GRILLE = '#322c3d', LILAC = '#b3a6c2';
const STEPS = [0.64, 0.8, 0.92, 1.04, 1.18, 1.42, 1.75];                                    // the shades its blocks have

// two blocks that overlap and end in the very same plane would flicker there: the later one steps back a hair
export function settle(blocks) {
  const F = blocks.map(b => [0, 1, 2].map(k => { const v = b.p.map(q => q[k]); return [Math.min(...v), Math.max(...v)]; }));
  const face = (b, k, q) => { const v = b.p.filter((_, i) => ((i >> k) & 1) === q).map(w => w[k]); return Math.max(...v) - Math.min(...v) < 0.1 ? v[0] : null; };
  for (let i = 1; i < blocks.length; i++) for (let j = 0; j < i; j++) { const A = F[i], D = F[j]; if (A[0][0] >= D[0][1] || D[0][0] >= A[0][1] || A[1][0] >= D[1][1] || D[1][0] >= A[1][1] || A[2][0] >= D[2][1] || D[2][0] >= A[2][1]) continue;
    for (let k = 0; k < 3; k++) for (const q of [0, 1]) { const a = face(blocks[i], k, q), d = face(blocks[j], k, q); if (a == null || d == null || Math.abs(a - d) > 0.12) continue; const by = (q ? -1 : 1) * 0.35;
      blocks[i].p = blocks[i].p.map((w, n) => (((n >> k) & 1) === q ? w.map((x, m) => (m === k ? x + by : x)) : w)); A[k][q] += by; } }
}

export function street(M) {
  const BODY = paint('body', 'carpaint_tiles', M.hex), L = lay(BODY), { one, two, S } = L, k = M.contrast ?? 1, U = 'car_under';
  let seed = 0; const tone = (i, j = 0, s = 1) => { const h = hash3(i, j, seed, 11), t = STEPS[Math.min(6, h * 7 | 0)]; return { shade: Math.min(1.9, (1 + (t - 1) * k) * s) }; };
  const next = () => { seed++; }, W = M.wheels, wells = [W.front, W.rear], lerp = (a, b, t) => a + (b - a) * t;
  const open = (y) => { for (const [a, b, y0, y1] of M.well) if (y >= y0 && y < y1) return b ?? a; return 0; };
  const course = (y0, y1, x, { z1 = M.nose, z0 = M.tail, s = 1, t = 14, size, c = BODY, gaps = M.gaps } = {}) => {
    next(); const o = open((y0 + y1) / 2), cut = [...(o ? wells.map(z => [z + o, z - o]) : []), ...(gaps || []).filter(g => (y0 + y1) / 2 < M.belt)].sort((a, b) => b[0] - a[0]); let z = z1, n = 0;
    for (const [a, b] of [...cut, [z0, z0]]) { if (z - a > 2) { const l = even(z, a, size); for (let i = 0; i + 1 < l.length; i++) S(l[i], l[i + 1], y0, y1, x, c, c === BODY ? tone(n++, 1, s) : {}, t); } z = Math.min(z, b); }
  };
  const bar = (y0, y1, z, parts, { s = 1, c = BODY, d = 14, size = 16, o = {} } = {}) => { next(); let n = 0; for (const [a, b] of parts) {
    const across = a <= 0, l = across ? even(-b, b, size) : even(a, b, size); for (let i = 0; i + 1 < l.length; i++) (across ? one : two)(l[i], l[i + 1], y0, y1, z > 0 ? z - d : z, z > 0 ? z : z + d, c, c === BODY ? { ...tone(n++, 2, s), ...o } : { tone: 0.88 + 0.24 * hash3(n++, seed, 3, 5), ...o }); } };
  const flat = (x0, x1, z1, z0, y, { d = 9, s = 1, size = 16, c = BODY } = {}) => { next(); const f = typeof y === 'function' ? y : () => y, xs = even(x0, x1, size), zs = even(z1, z0, size);
    for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < xs.length; i++) (x0 < 0 ? one : two)(xs[i], xs[i + 1], 0, 1, zs[j + 1], zs[j], c, { ...(c === BODY ? tone(i, j + 3, s) : { tone: 1 }), move: (p, [, t]) => [p[0], f(p[2]) - (t ? 0 : d), p[2]] }); };
  const flare = (list, { x = M.flare, t = x - M.x + 9, which = [0, 1], s = 1.2 } = {}) => { for (const w of which) { next(); list.forEach(([a, b, y0, y1], n) => { if (a <= 0) { const l = even(-b, b, 15); for (let i = 0; i + 1 < l.length; i++) S(wells[w] + l[i + 1], wells[w] + l[i], y0, y1, x, BODY, tone(i, 7, s), t); } else for (const q of [1, -1]) { const ys = even(y0, y1, 15); for (let j = 0; j + 1 < ys.length; j++) S(wells[w] + (q > 0 ? b : -a), wells[w] + (q > 0 ? a : -b), ys[j], ys[j + 1], x, BODY, tone(n * 3 + j, q + 2, s), t); } }); } };
  // inside the wheel houses: black, with room to steer
  const houses = () => { const [a, , , top] = M.well[M.well.length - 1], wide = Math.max(...M.well.map(q => q[1] ?? q[0])), inn = W.x - W.half - 12; for (const z of wells) { S(z + wide + 3, z - wide - 3, M.sill, top + 6, inn, U, {}, 4); S(z + wide, z - wide, top + 1, top + 7, M.x - 3, U, {}, M.x - inn); for (const q of [1, -1]) S(z + q * (wide + 2) + 2, z + q * (wide + 2) - 2, M.sill, top + 4, M.x - 3, U, {}, M.x - inn); } };
  // the windows' frame: G = { y0, y1, x: [half as wide as the glass at the bottom, at the top], ws: [z of the windshield at the bottom, at the top], rw, front: [where the first side window starts at the bottom, top], rear, posts: [[z1, z0, z1 at the top, z0 at the top]], a: [[top of the step, z of its front], ...], c }
  const G = M.glass, at = (y) => (y - G.y0) / (G.y1 - G.y0), gx = (y) => lerp(G.x[0], G.x[1], at(y));
  const posts = ({ w = 13, over = 3, s = 1.18 } = {}) => {
    next(); const stair = (list, edge, q) => { let y = list[0][2] ?? G.y0 - 2; list.forEach(([top, z], i) => { const m = (y + top) / 2, X = gx(Math.min(m, G.y1)) + over, e = lerp(edge[0], edge[1], Math.max(0, Math.min(1, at(m)))); two(X - w, X, y, top, Math.min(z, e), Math.max(z, e), BODY, tone(i, q + 20, s)); y = top; }); };
    stair(G.a, G.front, 1); if (G.c) stair(G.c, G.rear, 2);
    for (const [n, [a, b, a1 = a, b1 = b]] of G.posts.entries()) { const ys = even(G.y0 - 1, G.y1 + 1, 12.5); for (let j = 0; j + 1 < ys.length; j++) two(0, 1, ys[j], ys[j + 1], 0, 1, G.postc || BODY, { ...(G.postc ? { tone: 1 } : tone(j, n + 30, s)), move: (p, [r, , f]) => [gx(p[1]) + (r ? over - 0.6 : -8), p[1], f ? lerp(a, a1, at(p[1])) : lerp(b, b1, at(p[1]))] }); }
  };
  const panes = () => { const out = {}, y0 = G.y0 - 1.5, y1 = G.y1 + 1.5, zl = (l) => (y) => lerp(l[0], l[1], at(y)), slope = (l) => { const dz = l[1] - l[0], dy = G.y1 - G.y0, n = Math.hypot(dz, dy); return [Math.abs(dz) / n, dy / n]; };
    { const f = zl(G.ws), [ny, nz] = slope(G.ws), m = G.wsy ?? y0; out.windshield = { at: (u, y) => [u, y, f(y) - 3.2 * (u / 70) ** 2], out: [0, ny, nz], v: [m, y1], ends: (y) => [-gx(y) + 6, gx(y) - 6], nu: 14, nv: 6 }; }
    if (G.rw) { const f = zl(G.rw), [ny, nz] = slope(G.rw), m = G.rwy ?? y0; out.rear_window = { at: (u, y) => [u, y, f(y) + 2.4 * (u / 70) ** 2], out: [0, ny, -nz], v: [m, y1], ends: (y) => [-gx(y) + 6, gx(y) - 6], nu: 14, nv: 6 }; }
    const F = zl(G.front), R = zl(G.rear), edges = [(y) => F(y) + 5, ...G.posts.flatMap(([a, b, a1 = a, b1 = b]) => [zl([a - 2, a1 - 2]), zl([b + 2, b1 + 2])]), (y) => R(y) - 5], tilt = (G.x[0] - G.x[1]) / (G.y1 - G.y0), n = Math.hypot(1, tilt);
    for (const [side, q] of [['left', 1], ['right', -1]]) for (let i = 0; i <= G.posts.length; i++) out[`${side}_${['front', 'rear', 'quarter'][i]}`] = { at: (u, y) => [q * (gx(y) - 1.6 + 0.9 * Math.sin(Math.PI * at(y))), y, u], out: [q / n, tilt / n, 0], v: [y0, y1], ends: (y) => [edges[i * 2 + 1](y), edges[i * 2](y)], nu: 6, nv: 6 };
    return out; };
  // the roof: one even field of blocks, its edges the blocks' own sides
  const roof = (o = {}) => flat(-M.roof.x, M.roof.x, M.roof.z1, M.roof.z0, M.roof.y, { d: M.roof.y - G.y1, size: 17, ...o });
  const handles = (list, y, x) => { for (const z of list) { S(z + 11.5, z - 11.5, y - 4.6, y + 4.6, x + 3, TRIM, { tone: 1.1 }, 6); S(z + 11.5, z - 11.5, y + 3.2, y + 4.6, x + 3.4, GRILLE, { tone: 1.3 }, 6); } };
  const mirrors = (x0, x1, y0, y1, z1, z0, c = BODY) => { const o = c === BODY ? { shade: 1.1 } : { tone: 1 }, m = lerp(y0, y1, 0.36); two(x0, x1, m, y1, z0, z1, c, o); two(x0 + 2.5, x1 - 2.5, m + 2, y1 - 2.4, z0 - 0.8, z0 + 1, 'car_glass', {}); two(x0 - 11, x0 + 9, y0, m, z0 + 1, z1 + 5, TRIM, { tone: 0.8 }); two(x0 - 14, x0 + 1, m, m + 7, z0 + 2, z1 + 3, TRIM, { tone: 0.95 }); };
  // blocks of a grille in even rows before a black ground
  const grille = (xs, w, ys, z, { ground, back = 9, c = GRILLE } = {}) => { if (ground) one(-ground, ground, ys[0], ys[ys.length - 1], z - back - 6, z - back, JET); for (const x of xs) for (let j = 0; j + 1 < ys.length; j++) (x ? two : one)(x - w / 2, x + w / 2, ys[j] + 0.7, ys[j + 1] - 0.7, z - back, z, c, { tone: 0.9 + 0.2 * ((j + (x | 0)) % 2 ? 1 : 0) }); };
  // a lamp: its glass in one piece in a dark frame;  side: the same colour round the corner
  const lamp = (x0, x1, ys, z, cs, { frame = 1.4, d = 8, rim = JET } = {}) => { const q = z > 0 ? 1 : -1; two(x0, x1 - (x1 >= M.x - 1 ? 1.4 : 0), ys[0], ys[ys.length - 1], Math.min(z - q * 2, z - q * (d + 6)), Math.max(z - q * 2, z - q * (d + 6)), rim); cs.forEach((c, j) => two(x0 + frame, x1 - (x1 >= M.x - 1 ? 0 : frame), ys[j] + (j ? 0.3 : frame), ys[j + 1] - (j < cs.length - 1 ? 0.3 : frame), Math.min(z, z - q * d), Math.max(z, z - q * d), c)); };
  const rack = (x1, y0, y1, z1, z0, feet) => { const b = y1 - 11; for (const l of [even(z1, z0, 34)]) for (let i = 0; i + 1 < l.length; i++) two(x1 - 16, x1, b, y1, l[i + 1], l[i], TRIM, { tone: 0.85 + (i % 2) * 0.15 }); for (const [a, c] of [[z1, z1 - 16], [z0 + 16, z0]]) for (const q of [[-(x1 - 16), -19], [-19, 19], [19, x1 - 16]]) one(q[0], q[1], b, y1, c, a, TRIM, { tone: 0.95 }); for (const z of feet) two(x1 - 13, x1 - 2, y0, b, z - 6, z + 6, TRIM, { tone: 0.7 }); };
  const plates = () => { const w = M.x - 15; if (!M.y) for (const [a, b] of [[M.nose - 36, M.nose - 5], [M.tail + 5, M.tail + 36]]) one(-M.x + 5, M.x - 5, M.sill + 1, M.sill + 5, a, b, U); one(-w, w, M.sill + 1, M.sill + 6, M.tail + 14, M.nose - 14, U); one(-w, w, M.sill + 6, M.hoodY - 26, M.nose - 22, M.nose - 16, U); one(-w, w, M.hoodY - 26, M.hoodY - 21, G.ws[0] + 10, M.nose - 16, U); if (M.trunkY) one(-w, w, M.trunkY - 16, M.trunkY - 11, M.tail + 14, (G.rw ? G.rw[0] : G.rear[0]) - 8, U); one(-w, w, M.sill + 6, (M.trunkY || M.belt) - 16, M.tail + 14, M.tail + 19, U); one(-gx(G.y0) + 8, gx(G.y0) - 8, M.belt - 14, G.y0 - 1, G.ws[0] - 6, G.ws[0] + 12, JET); };
  // where it gets hit
  const dents = () => { const h = G.y1, w = M.x, zf = M.nose + 6, zr = M.tail - 6, mid = (G.ws[1] + (G.rw ? G.rw[1] : G.rear[1])) / 2, flank = (s) => [{ at: [s * w, h * 0.4, 20], r: [58, 55, 66], push: [-s * 32, 0, 0] }, { at: [s * w, h * 0.38, -75], r: [58, 48, 58], push: [-s * 28, 3, 0], from: 2 }, { at: [s * w, h * 0.52, 0], r: [52, 36, 120], push: [-s * 12, -4, 0], from: 3 }];
    return { front: [{ at: [-46, 62, zf], r: [98, 75, 100], push: [7, 0, -66] }, { at: [58, 58, zf], r: [70, 65, 84], push: [0, 0, -32], from: 2 }, { at: [-10, M.hoodY, zf - 80], r: [88, 34, 70], push: [0, 27, -8], from: 2 }, { at: [-62, 46, zf - 8], r: [46, 40, 55], push: [0, 0, 0], from: 3, torn: 0.15 }],
      rear: [{ at: [42, 74, zr], r: [92, 75, 84], push: [0, 0, 48] }, { at: [-52, 64, zr], r: [75, 65, 78], push: [0, 0, 32], from: 2 }, { at: [52, 48, zr], r: [44, 36, 46], push: [0, 0, 0], from: 3, torn: 0.2 }], left: flank(1), right: flank(-1),
      roof: [{ at: [-18, h + 8, mid + 10], r: [74, 40, 74], push: [0, -17, 0] }, { at: [26, h + 8, mid + 40], r: [62, 38, 58], push: [0, -20, 0], from: 2 }, { at: [0, h + 4, mid - 45], r: [74, 38, 56], push: [0, -12, 0], from: 3 }] }; };
  // behind the thin gaps between the doors: black
  const behind = () => { for (const [a, b] of M.gaps) { S(a + 1.5, b - 1.5, M.sill + 2, M.belt - 2, M.x - 8, U, {}, 4); S(a + 6, b - 6, M.sill, M.sill + 3, M.x - 3, U, {}, 30); } };
  const done = (name, o = {}) => { houses(); behind(); posts(M.posts); roof(); plates(); if (typeof M.top === 'string') for (const b of L.B) { const q = [0, 1, 2].map(k => b.p.reduce((n, v) => n + v[k], 0) / 8); if (b.c === BODY && q[1] > G.y0 + 1 && Math.abs(q[0]) < gx(q[1]) + 6 && q[2] > (G.rw ? G.rw[0] : G.rear[0]) && q[2] < G.ws[0]) { b.c = M.top; b.tone = 0.9 + 0.2 * hash3(q[0] | 0, q[1] | 0, q[2] | 0, 9); b.shade = undefined; } } settle(L.B); const dash = G.ws[0] - 46, two2 = G.posts.length && !M.cab; return car({ name, light: M.light || 1.6, wheels: { tone: 1, dark: 1, tyre: '#17141d', style: 'plus', cols: { tile: LILAC }, ...W }, zones: { front: G.ws[0] - 2, rear: M.cab ? G.rear[0] - 14 : (G.rw ? G.rw[0] : G.rear[0]) + 6, belt: G.y0 - 3 }, blocks: L.B, panes: panes(), dents: dents(),
    inside: { x: Math.min(G.x[1] + 6, M.x - 16), floor: M.sill + 3, belt: G.y0 - 4, dash, front: dash + 30, rear: M.cab ? G.rear[0] - 2 : G.rear[0] - 12, engine: [G.ws[0] + 16, M.nose - 56, M.hoodY - 24], bench: two2 ? dash - 176 : false }, ...o }); };
  return { ...L, BODY, U, M, G, gx, course, bar, flat, flare, handles, mirrors, grille, lamp, rack, tone, next, settle, done };
}
