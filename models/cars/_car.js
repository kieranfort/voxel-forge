// THE CAR KIT: what every car in this folder shares (cm; nose towards +z, the ground at y = 0, the middle at x = 0; +x is the car's own left, where the driver sits).
// A car is laid block by block (src/core/free.js): blocks of any size and slant, no grid, so it can follow a picture exactly.
//   export default car({ name, light: how bright its studio is (1; 3 for a white car), wheels: { R, half, x, front, rear, style (one of RIMS), tone, dark (of the tyre), tyre (its colour) }, zones: { front, rear, belt }, blocks: [...], panes: { name: {...} }, dents, inside })
//   NO GAPS: every pane gets a rubber seal by itself (sealsOf); after a change to a car look for gaps from every side (npm run gaps -- <name>)
//     inside  { x: half its width, floor, belt, dash, front, rear, engine: [back, front, top], bench: where the back seat starts (false = none), load: true = boxes in the back }
//     blocks  box(x0, x1, y0, y1, z0, z1, colour, { move(p, [right, top, front]) -> p, tone, lit, red }); both(...) puts it on the two sides; a block's zone is where its middle is
//     panes   { at(u, v) -> [x, y, z], out: [nx, ny, nz] (or a function of u, v), v: [v0, v1], ends(v) -> [u0, u1] }  (u across, v up): ONE SMOOTH BENT SHEET each, never tiles (the user's rule)
// The kit makes the pieces the game can move and switch:
//   JOINTS   steer_left, steer_right (rotation.y, 35 degrees each way) with wheel_front_left / _right in them, wheel_rear_left / _right (rotation.x = metres / radius)
//   STATES   (src/viewer/states.js setState) every pane of glass: 0 whole, 1 cracked, 2 broken (teeth of glass along the frame, you see the seats);
//            every side of the body: front_damage, rear_damage, left_damage, right_damage, roof_damage: 0 whole, 1 dented and scraped, 2 crushed, 3 wrecked (holes, soot, the engine bare)
//   PAINT    the slot `body` (material paint_body): any colour
import { hash3 } from '../../src/core/voxels.js';
import { world } from '../../src/core/free.js';

export const LEVELS = 3;
export const box = (x0, x1, y0, y1, z0, z1, c, o = {}) => {
  const p = []; for (let i = 0; i < 8; i++) { const at = [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; p.push(o.move ? o.move(at, [i & 1, (i >> 1) & 1, i >> 2]) : at); }
  const { move, ...rest } = o; return { p, c, ...rest };
};
export const mirrored = (b) => ({ ...b, p: b.p.map((_, i) => { const [x, y, z] = b.p[i ^ 1]; return [-x, y, z]; }) });
export const both = (...a) => { const b = box(...a); return [b, mirrored(b)]; };
// THE LAYING TOOLS every car file uses (all in cm). `o` of a block may be a function of its number in the row; a list of splits lays a row of blocks at once
//   one / two     box(...) once, or on both sides          S(front, back, bottom, top, how far out)  a block of the side;  row(bottom, top, [z, z, ...], how far out)  a row of them
//   mid / pair    blocks that look forward (z = their front): a row across, or one on both sides;  corner  the same, but falling back towards the outside along `curve(x)`
//   tail / tails  the same for the back (z = their back)   slab / slabs  hood and roof: a row of long flat blocks across (z1 = front, z0 = back), whose top rises by `h` towards the back
//   band          one unbroken strip round a corner (a lamp): band([[x, z], ...] from the middle outwards, bottom, top, colour), bottom and top a number or one per point
//   steps         a pillar in steps: [[how far out, front, back, bottom, top], ...]                 arch  the flare round a wheel: [[front, back, bottom, top], ...]
export function lay(BODY) {
  const B = [], add = (...b) => B.push(...b.flat(9)), O = (o, i) => (typeof o === 'function' ? o(i) : o) || {}, cuts = (l, f) => l.slice(0, -1).forEach((a, i) => f(a, l[i + 1], i));
  const one = (...a) => add(box(...a)), two = (...a) => add(both(...a));
  const back = (h, by = 0) => ({ move: (p, [, t, f]) => (t ? [p[0], p[1] + (f ? by : h), p[2]] : p) }), inward = (h, by = 0) => ({ move: (p, [r, t]) => (t ? [p[0], p[1] + (r ? by : h), p[2]] : p) });
  const S = (z1, z0, y0, y1, x, c = BODY, o = {}, t = 10) => two(x - t, x, y0, y1, z0, z1, c, o), row = (y0, y1, zs, x, c, o, t) => cuts(zs, (a, b, i) => S(a, b, y0, y1, typeof x === 'function' ? x((a + b) / 2) : x, c, O(o, i), t));
  const mid = (y0, y1, z, xs, c = BODY, o, t = 20) => cuts(xs, (a, b, i) => one(a, b, y0, y1, z - t, z, c, O(o, i))), pair = (x0, x1, y0, y1, z, c = BODY, o = {}, t = 16) => two(x0, x1, y0, y1, z - t, z, c, o);
  const tail = (y0, y1, z, xs, c = BODY, o, t = 16) => cuts(xs, (a, b, i) => one(a, b, y0, y1, z, z + t, c, O(o, i))), tails = (x0, x1, y0, y1, z, c = BODY, o = {}, t = 14) => two(x0, x1, y0, y1, z, z + t, c, o);
  const corner = (y0, y1, xs, curve, c = BODY, o, t = 16) => cuts(xs, (a, b, i) => { const q = O(o, i); two(a, b, y0, y1, 0, 1, c, { ...q, move: (p, [, , f]) => [p[0], p[1], curve(p[0]) - (f ? 0 : t)] }); });
  const slab = (y0, y1, z1, z0, xs, h = 0, c = BODY, o) => cuts(xs, (a, b, i) => one(a, b, y0, y1, z0, z1, c, { ...back(h), ...O(o, i) })), slabs = (y0, y1, z1, z0, xs, h = 0, c = BODY, o) => cuts(xs, (a, b, i) => two(a, b, y0, y1, z0, z1, c, { ...back(h), ...O(o, i) }));
  const steps = (list, w = 9, c = BODY, o) => list.forEach(([x, z1, z0, y0, y1], i) => two(x - w, x, y0, y1, z0, z1, c, O(o, i))), arch = (list, x, c = BODY, o, t = 12) => list.forEach(([z1, z0, y0, y1], i) => S(z1, z0, y0, y1, x, c, O(o, i), t));
  // band: one unbroken strip round a corner of the car (a lamp), on both sides: path = [[x, z], ...] seen from above, from the middle outwards; y0, y1 = a number or one per point
  const band = (path, y0, y1, c, o = {}, t = 7) => { const Y = (y, k) => (Array.isArray(y) ? y[k] : y), N = path.map((_, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return [d[1] / l, -d[0] / l]; });
    path.slice(1).forEach((_, i) => two(0, 1, 0, 1, 0, 1, c, { ...o, move: (p, [r, u, f]) => { const k = i + (r ? 1 : 0), d = f ? 0 : t; return [path[k][0] + N[k][0] * d, Y(u ? y1 : y0, k), path[k][1] + N[k][1] * d]; } })); };
  return { B, add, one, two, back, inward, S, row, mid, pair, tail, tails, corner, slab, slabs, steps, arch, band };
}
const near = (d, r) => { const t = Math.max(0, 1 - d / r); return t * t * (3 - 2 * t); };
const middle = (b) => [0, 1, 2].map(k => b.p.reduce((s, q) => s + q[k], 0) / 8);
export const CARS = new Map();

const zoneOf = (S, b) => { if (b.zone) return b.zone; const [x, y, z] = middle(b); return z >= S.zones.front ? 'front' : z < S.zones.rear ? 'rear' : y >= S.zones.belt ? 'roof' : x >= 0 ? 'left' : 'right'; };
const sorted = new WeakMap();
// a block cut in two across (k: 0 = x, 1 = y, 2 = z; at = how far along, 0..1)
const halves = (p, k, at) => { const bit = 1 << k, m = p.map((q, i) => { const a = p[i & ~bit], b = p[i | bit]; return a.map((x, n) => x + (b[n] - x) * at); }); return [p.map((q, i) => (i & bit ? m[i] : q)), p.map((q, i) => (i & bit ? q : m[i]))]; };
// (a floor plate that runs on into the nose or the tail is cut there: its ends bend with them)
const ends = (S, b) => { if (b.c !== 'car_under' || b.zone) return [b]; const z = (q, f) => [0, 1, 2, 3].reduce((s, i) => s + q[i + (f ? 4 : 0)][2], 0) / 4; let list = [b.p];
  for (const at of [S.zones.front, S.zones.rear]) list = list.flatMap(q => { const a = z(q, 0), c = z(q, 1), t = (at - a) / (c - a); return t * (c - a) > 12 && (1 - t) * (c - a) > 12 ? halves(q, 2, t) : [q]; }); return list.map(q => ({ ...b, p: q })); };
const all = (S) => { if (!sorted.has(S)) sorted.set(S, S.blocks.flatMap(b => ends(S, b)).map((b, i) => ({ seed: i, ...b, zone: zoneOf(S, b) }))); return sorted.get(S); };

// WHAT A BLOW OPENS UP, only there once a side is damaged, and bent along with it: under the hood the engine, its radiator and the beam behind the bumper; at the back the beam, the trunk's floor and the spare wheel (a van: its load)
const GUTS = new Map();
const guts = (S) => { if (GUTS.has(S)) return GUTS.get(S);
  const { x, floor, engine: [z0, z1, top], load } = S.inside, zs = S.blocks.flatMap(b => b.p.map(q => q[2])), zb = Math.min(...zs), out = { front: [], rear: [] }, F = (...a) => out.front.push(box(...a)), A = (...a) => out.rear.push(box(...a)), w = Math.min(56, x - 10), y = floor + 6, r = z1 - 14;
  // the engine: a block with two ribbed covers, a pipe, a pulley; the battery and the water beside it
  F(-32, 32, floor, top - 16, z0 + 4, z1 - 26, 'car_rim', { tone: 0.6 }); for (const s of [-1, 1]) { F(s * 17 - 12, s * 17 + 12, top - 16, top - 9, z0 + 6, z1 - 28, 'car_bare', { tone: 0.45 }); for (let i = 0; i < 4; i++) { const z = z0 + 9 + i * (z1 - z0 - 40) / 4; F(s * 17 - 9, s * 17 + 9, top - 9, top - 6.4, z, z + 6, 'car_bare', { tone: 0.75 }); } }
  F(-4, 4, top - 15, top - 7, z0 + 4, z1 - 24, 'car_black'); F(-12, 12, floor + 20, floor + 44, z1 - 26, z1 - 20, 'car_black'); F(-7, 7, floor + 25, floor + 39, z1 - 20.4, z1 - 18.6, 'car_silver', { tone: 0.5 }); F(36, w, top - 34, top - 14, z0 + 6, z0 + 30, 'car_black', { tone: 1.6 }); F(39, 43, top - 14, top - 11, z0 + 10, z0 + 14, 'car_tail', { lit: 0, tone: 0.6 }); F(w - 7, w - 3, top - 14, top - 11, z0 + 10, z0 + 14, 'car_silver', { tone: 0.6 }); F(-w, -38, top - 36, top - 15, z0 + 8, z0 + 34, 'car_bare', { tone: 1.1 }); F(-w + 5, -w + 11, top - 15, top - 12, z0 + 16, z0 + 22, 'car_case', { tone: 1.4 });
  // the radiator: thin fins in a black frame, and the steel beam before it
  for (let i = 0; i < 14; i++) for (let k = 0; k < 2; k++) { const a = -w + 3 + i * (2 * w - 6) / 14, h = (top - 22 - y) / 2; F(a + 0.5, a + (2 * w - 6) / 14 - 0.5, y + 4 + k * h, y + 3 + (k + 1) * h, r - 3, r, 'car_bare', { tone: 0.3 + ((i * 5 + k * 3) % 4) * 0.07 }); }
  for (const s of [-1, 1]) F(s < 0 ? -w : w - 3, s < 0 ? -w + 3 : w, y, top - 15, r - 5, r + 1, 'car_black', { tone: 1.5 }); for (let i = 0; i < 4; i++) { const a = -w + i * w / 2, b = a + w / 2; F(a, b, top - 19, top - 14, r - 5, r + 1.4, 'car_black', { tone: 1.7 }); F(a, b, y - 1, y + 3.6, r - 5, r + 1.4, 'car_black', { tone: 1.7 }); }
  for (let i = 0; i < 6; i++) F(-w - 4 + i * (2 * w + 8) / 6, -w - 4 + (i + 1) * (2 * w + 8) / 6, floor + 14, floor + 26, r + 3, r + 7, 'car_bare', { tone: 0.6 + (i % 2) * 0.12 });
  // the back
  const b = zb + 22; for (let i = 0; i < 6; i++) A(-w - 4 + i * (2 * w + 8) / 6, -w - 4 + (i + 1) * (2 * w + 8) / 6, floor + 10, floor + 22, b - 4, b + 1, 'car_bare', { tone: 0.55 + (i % 2) * 0.12 });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) A(-w + i * w / 2, -w + (i + 1) * w / 2, floor + 22, floor + 26, b + k * 22, b + 22 + k * 22, 'car_seat', { tone: 0.7 + ((i + k) % 2) * 0.15 });
  if (load) for (const [a, c, h0, h1, d, e, t] of [[-58, -14, 0, 38, 2, 44, 1], [-10, 30, 0, 30, 6, 48, 0.85], [32, 60, 0, 46, 2, 36, 0.95], [-52, -18, 38, 66, 6, 42, 0.8], [-14, 24, 30, 62, 8, 44, 1.05], [34, 58, 46, 70, 4, 32, 0.8], [-40, -14, 66, 88, 10, 40, 0.95]]) { A(a, c, floor + 26 + h0, floor + 26 + h1 - 0.6, b + d, b + e, 'car_carton', { tone: t }); A((a + c) / 2 - 3, (a + c) / 2 + 3, floor + 26 + h0, floor + 26 + h1, b + d - 0.5, b + e, 'car_carton', { tone: t * 1.5 }); }
  else { const cy = floor + 27, cz = b + 32, P = (u, rr, h) => [Math.cos(u) * rr, cy + h, cz + Math.sin(u) * rr]; for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * Math.PI, c = (i + 1) / 10 * 2 * Math.PI; out.rear.push({ p: [P(c, 15, 0), P(a, 15, 0), P(c, 15, 13), P(a, 15, 13), P(c, 27, 0), P(a, 27, 0), P(c, 26, 12), P(a, 26, 12)].map((q, k, l) => l[[1, 0, 3, 2, 5, 4, 7, 6][k]]), c: 'car_tyre', tone: 1.2 + (i % 2) * 0.3 }); }
    A(-13, 13, cy, cy + 8, cz - 13, cz + 13, 'car_silver', { tone: 0.35 }); A(-4, 4, cy + 8, cy + 11, cz - 4, cz + 4, 'car_silver', { tone: 0.6 }); A(w - 22, w - 3, cy - 1, cy + 15, b + 8, b + 44, 'car_case', { tone: 1.3 }); A(w - 15, w - 10, cy + 15, cy + 18, b + 16, b + 36, 'car_silver', { tone: 0.5 }); }
  for (const k of ['front', 'rear']) out[k] = out[k].map((q, i) => ({ ...q, seed: 5000 + i, inner: true }));
  GUTS.set(S, out); return out;
};
// the black plates behind the skin: where a blow reaches them they are cut, again and again, into pieces about a hand wide, so that they bend with it; the rest stays one piece
const chop = (b, blows) => { if (b.c !== 'car_under') return [b];
  const out = [], cut = (p) => {
    const lo = [0, 1, 2].map(k => Math.min(...p.map(q => q[k]))), hi = [0, 1, 2].map(k => Math.max(...p.map(q => q[k]))), size = hi.map((x, k) => x - lo[k]), k = size.indexOf(Math.max(...size));
    if (size[k] > 30 && blows.some(d => Math.hypot(...[0, 1, 2].map(n => Math.max(lo[n] - d.at[n], 0, d.at[n] - hi[n]) / d.r[n])) < 0.92)) halves(p, k, 0.5).forEach(cut); else out.push({ ...b, p });
  };
  cut(b.p); return out; };

// one side of the body at one level of damage. A blow bends the metal: every corner of every block goes in as far as it was hit there, and each block is knocked a little askew
const part = {
  name: 'Car body', detail: 'car', relief: false, freeStanding: true,
  build(v, { S: id, zone, level }) {
    const S = CARS.get(id), mine = all(S).filter(b => b.zone === zone), rest = all(S).filter(b => b.zone !== zone);
    if (!level) { v.free = { blocks: mine, near: rest }; return; }
    const blows = S.dents[zone].filter(d => (d.from || 1) <= level), force = [0, 0.4, 0.75, 1][level], seed = zone.length * 7, out = [];
    for (const b of [...mine.flatMap(b => chop(b, blows)), ...(guts(S)[zone] || [])]) {
      const m = middle(b), R = (n) => hash3(b.seed, n, level, seed); let hit = 0, torn = 0;
      const push = (q, soft) => { const d3 = [0, 0, 0]; for (const d of blows) {
        const e = near(Math.hypot((q[0] - d.at[0]) / d.r[0], (q[1] - d.at[1]) / d.r[1], (q[2] - d.at[2]) / d.r[2]), 1); if (!e) continue;
        const fold = 1 + Math.sin((d.push[2] ? q[0] / 8 : q[2] / 9) + q[1] / 13 + seed) * 0.13 * level * (1 - e * 0.5); for (let k = 0; k < 3; k++) d3[k] += d.push[k] * e * force * fold;
        if (soft) { hit = Math.max(hit, e); if (d.torn) torn = Math.max(torn, e - d.torn); }
      } return d3; };
      push(m, true); if (level > 1 && b.c === 'car_under' && hit > 0.3) continue;                                             // torn open: you look at what is behind it
      if (level === 3 && !b.inner && torn > 0 && torn * 1.5 + R(1) > 0.75 && b.c !== 'car_under') continue;                         // ripped off
      const loose = hit > 0.2 ? (hit - 0.12) * [0, 0.3, 0.65, 1][level] : 0, turn = [0, 1, 2].map(k => (R(2 + k) - 0.5) * 0.5 * loose), slip = [0, 1, 2].map(k => (R(6 + k) - 0.5) * 7 * loose);
      const p = b.p.map(q => { const d = push(q), [x, y, z] = [q[0] - m[0], q[1] - m[1], q[2] - m[2]], w = [turn[1] * z - turn[2] * y, turn[2] * x - turn[0] * z, turn[0] * y - turn[1] * x]; return q.map((t, k) => t + d[k] + w[k] + slip[k]); });
      let c = b.c, { lit, red } = b; const lamp = c === 'car_lamp' || c.startsWith('car_tail'), dead = level === 3 || (level === 2 && m[0] < 0);
      if (lamp) { if (dead) c = R(9) < 0.3 ? 'car_black' : 'car_lamp_off'; } else if (c !== 'car_under' && !b.inner && hit > 0.15) {
        if (R(10) < [0, 0.16, 0.24, 0.24][level] * Math.min(1, hit * 1.6)) c = 'car_bare';                             // down to the metal
        if (level > 1 && R(11) < (hit - 0.35) * [0, 0, 0.4, 0.95][level]) c = 'car_soot';
      }
      if (dead) { lit = 0; red = 0; }
      out.push({ ...b, p, c, lit, red });
    }
    v.free = { blocks: out, near: rest };
  },
};

// ---- glass: one smooth bent sheet per window, dark, a little lighter towards the top and with a soft slanted gleam, like real car glass
const P3 = (P, u, v, off = 0) => { const p = P.at(u, v), n = typeof P.out === 'function' ? P.out(u, v) : P.out; return p.map((x, k) => x + n[k] * off); };
const sheetOf = (P) => ({
  at: (s, t) => { const v = P.v[0] + (P.v[1] - P.v[0]) * t, [a, b] = P.ends(v); return P.at(a + (b - a) * s, v); }, out: typeof P.out === 'function' ? P.out(0, (P.v[0] + P.v[1]) / 2) : P.out, nu: P.nu || 10, nv: P.nv || 6, c: 'car_glass',
  tone: (s, t) => 0.8 + 0.9 * t * t + 0.7 * Math.exp(-(((s - 0.62 + 0.22 * t) / 0.11) ** 2)) + 0.22 * Math.exp(-(((s - 0.4 + 0.22 * t) / 0.05) ** 2)),
});
const pane = {
  name: 'Car glass', detail: 'car', relief: false, freeStanding: true,
  build(v, { S: id, name }) { const S = CARS.get(id); v.free = { sheets: [sheetOf(S.panes[name])], near: all(S) }; },
};
// what a blow does to it: 1 = thin cracks from where it was hit out to the frame, 2 = only teeth of glass left along the frame
const broken = {
  name: 'Car glass, broken', detail: 'car', relief: false, freeStanding: true,
  build(v, { S: id, name, level }) {
    const P = CARS.get(id).panes[name], [v0, v1] = P.v, seed = name.length * 5 + (name.startsWith('right') ? 2 : 1), tris = [], H = (a, b, c = 0) => hash3(a, b, c, seed), ends = (y) => P.ends(Math.max(v0, Math.min(v1, y)));
    const inn = ([u, y]) => { if (y < v0 || y > v1) return false; const [a, b] = ends(y); return u >= Math.min(a, b) && u <= Math.max(a, b); };
    const quad = (a, b, c, d, off, col) => { const q = [a, b, c, d].map(p => P3(P, p[0], p[1], off)); tris.push({ p: [q[0], q[1], q[2]], c: col }, { p: [q[0], q[2], q[3]], c: col }); };
    const [a, b] = ends((v0 + v1) / 2), wide = Math.abs(b - a), tall = v1 - v0;
    if (level === 1) {
      const line = (p, q, w0, w1) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.5), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, o = [-dy / L, dx / L];
        for (let s = 0; s < n; s++) { const m0 = [p[0] + dx * s / n, p[1] + dy * s / n], m1 = [p[0] + dx * (s + 1) / n, p[1] + dy * (s + 1) / n]; if (!inn(m0) || !inn(m1)) continue; const r0 = w0 + (w1 - w0) * s / n, r1 = w0 + (w1 - w0) * (s + 1) / n; quad([m0[0] - o[0] * r0, m0[1] - o[1] * r0], [m1[0] - o[0] * r1, m1[1] - o[1] * r1], [m1[0] + o[0] * r1, m1[1] + o[1] * r1], [m0[0] + o[0] * r0, m0[1] + o[1] * r0], 0.35, 'car_crack'); } };
      const hit = [a + (b - a) * 0.58, v0 + tall * 0.55], rays = wide > 90 ? 15 : 10, webs = [];
      for (let n = 0; n < rays; n++) {
        let u = (n + (H(n, 0) - 0.5) * 0.8) / rays * 2 * Math.PI, p = hit; const knees = [];
        for (let s = 0; s < 7; s++) { u += (H(n, s, 1) - 0.5) * 0.5; const len = 4 + s * 3 + H(n, s, 2) * 5, q = [p[0] + Math.cos(u) * len * (wide > 90 ? 1.6 : 1.1), p[1] + Math.sin(u) * len]; line(p, q, 0.5 - s * 0.055, 0.45 - s * 0.055); knees.push(q); p = q; }
        webs.push(knees);
      }
      for (const s of [0, 1, 2, 3]) for (let n = 0; n < rays; n++) if (H(n, s, 3) < [1, 0.85, 0.5, 0.3][s]) line(webs[n][s], webs[(n + 1) % rays][s], 0.28, 0.28);
      for (let n = 0; n < 7; n++) { const t0 = n / 7 * 6.283, t1 = (n + 1) / 7 * 6.283; const r = 2.2; quad(hit, [hit[0] + Math.cos(t0) * r, hit[1] + Math.sin(t0) * r], [hit[0] + Math.cos((t0 + t1) / 2) * r * 1.5, hit[1] + Math.sin((t0 + t1) / 2) * r * 1.5], [hit[0] + Math.cos(t1) * r, hit[1] + Math.sin(t1) * r], 0.4, 'car_crack'); }
    } else {
      // round the frame: sharp teeth of every length, their edges white where they broke
      const [a0, b0] = ends(v0), [a1, b1] = ends(v1), ring = [[a0, v0], [b0, v0], [b1, v1], [a1, v1]], mid = [(a + b) / 2, (v0 + v1) / 2];
      ring.forEach((p, k) => {
        const q = ring[(k + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(L / 6.5)), at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        let inw = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; if ((mid[0] - p[0]) * inw[0] + (mid[1] - p[1]) * inw[1] < 0) inw = inw.map(x => -x);
        for (let i = 0; i < n; i++) {
          const t0 = i / n, t1 = (i + 1) / n, e0 = at(t0), e1 = at(t1), h = 2 + H(i, k, 5) ** 2 * tall * 0.42, s = at(t0 + (t1 - t0) * (0.15 + 0.7 * H(i, k, 6))), tip = [s[0] + inw[0] * h, s[1] + inw[1] * h];
          const T = (x, y, z, off, c) => tris.push({ p: [x, y, z].map(w => P3(P, w[0], w[1], off)), c }); T(e0, e1, tip, -0.6, 'car_shard');
          const edge = (f) => { const g = [f[0] + (e0[0] + e1[0] - 2 * f[0]) * 0.13, f[1] + (e0[1] + e1[1] - 2 * f[1]) * 0.13]; T(f, tip, g, -0.45, 'car_crack'); }; edge(H(i, k, 8) < 0.5 ? e0 : e1);
        }
      });
    }
    v.free = { tris };
  },
};

// ---- a wheel, round its own axle: a ROUND tyre (the user's rule: a stepped one hobbles when it turns; TYRE = how many pieces round, how far in its side reaches) and one of the RIMS, which stays inside that circle. `out` = the side you see
//   put(n, a0, a1, b0, b1, x0, x1, colour)  a block of quarter n: a = along the rim, b = out from the axle (for R = 37.5), x = across
const TYRE = { n: 28, inner: 28.6 };
const RIMS = {
  // a dark disc with an opening like a cross, silver round it, a hub in the middle
  cross({ put, quarters, half, tone: k = 1 }) {
    quarters((n, q) => {
      put(n, -10, 10, 24.4, 30, -half + 2, half - 1.2, 'car_tyre', { tone: 0.9 }); put(n, 11, 29.4, 11, 29.4, -half + 2, half - 1.5, 'car_tyre', { tone: 0.95 }); put(n, -10.4, 10.4, 23, 25.8, half - 5, half - 0.7, 'car_silver', { tone: 0.34 * k });
      q((p) => p(10, 12.6, 14, 25.8, half - 5, half - 0.8, 'car_silver', { tone: 0.3 * k })); put(n, 10, 16, 10, 16, half - 6, half - 0.9, 'car_silver', { tone: 0.24 * k }); put(n, 16, 20.5, 10, 14.6, half - 6, half - 0.9, 'car_silver', { tone: 0.3 * k }); put(n, 10, 14.6, 16, 20.5, half - 6, half - 0.9, 'car_silver', { tone: 0.2 * k });
      put(n, -3.6, 3.6, 6, 23, half - 8, half - 5.4, 'car_rim', { tone: 0.16 });
    });
    put(0, -6.8, 6.8, -6.6, 7.2, half - 7, half - 2.2, 'car_rim', { tone: 0.62 }); put(0, -3, 3, -3, 3.4, half - 3, half - 1.4, 'car_silver', { tone: 0.2 * k });
  },
  // a small bright cross in a thick tyre
  small({ put, face, quarters, half, tone: k = 1 }) {
    face(20.8); quarters((n) => {
      put(n, -8.8, 8.8, 17.6, 21.4, half - 6, half + 1, 'car_silver', { tone: 0.6 * k }); put(n, 9, 12.4, 12, 21.2, half - 6, half + 0.8, 'car_silver', { tone: 0.46 * k }); put(n, 12.5, 17.2, 12, 15.4, half - 6, half + 0.7, 'car_silver', { tone: 0.32 * k });
      put(n, -3.4, 3.4, 5, 18, half - 9, half - 6.4, 'car_rim', { tone: 0.12 });
    });
    put(0, -5.8, 5.8, -5.8, 5.8, half - 7, half - 2, 'car_rim', { tone: 0.42 }); put(0, -1.6, 1.6, -1.6, 1.8, half - 3, half - 1.4, 'car_silver', { tone: 0.5 });
  },
  // a thin tyre round a wide dark opening, eight dark spokes, a square hub
  spokes({ put, quarters, half, dark, tone: k = 1 }) {
    quarters((n) => {
      for (const [a0, a1] of [[-16.8, 0], [0, 16.8]]) put(n, a0, a1, 27, 36.8, half - 5, half + 0.6, 'car_tyre', { tone: dark * (a0 ? 0.92 : 1) }); put(n, 17, 28.8, 17, 28.8, half - 5, half + 0.3, 'car_tyre', { tone: dark * 0.9 });
      put(n, -10.6, 10.6, 25.2, 27.4, half - 5, half + 0.2, 'car_silver', { tone: 0.24 * k }); put(n, 10.8, 17.4, 22.6, 27, half - 5, half, 'car_tyre', { tone: dark * 1.1 }); put(n, 22.6, 27, 10.8, 17.4, half - 5, half, 'car_tyre', { tone: dark });
      put(n, -3.8, 3.8, 5.6, 25.2, half - 9, half - 5.4, 'car_rim', { tone: 0.2 * k }); put(n, 6.6, 13, 6.6, 13, half - 9, half - 6, 'car_rim', { tone: 0.17 * k }); put(n, 12.4, 19, 12.4, 19, half - 9.6, half - 6.4, 'car_rim', { tone: 0.15 * k });
    });
    put(0, -6.4, 6.4, -6.4, 6.4, half - 8, half - 2.6, 'car_rim', { tone: 0.36 }); put(0, -2, 2, -2, 2.2, half - 3, half - 1.8, 'car_silver', { tone: 0.22 });
  },
  // bright silver: a ring in steps, eight broad spokes in pairs, four wide openings with a small one between each two, a dark square hub
  forks({ put, quarters, half, dark, tone: k = 1 }) {
    const o = half + 0.8, sv = 'car_silver', d = half - 3.6;
    quarters((n, q) => {
      for (const [a0, a1] of [[-17, 0], [0, 17]]) put(n, a0, a1, 29.6, 36.8, half - 5, half + 0.4, 'car_tyre', { tone: dark * (a0 ? 0.92 : 1) }); put(n, 16.8, 27.6, 16.8, 27.6, half - 5, half, 'car_tyre', { tone: dark * 0.9 });
      put(n, -9.6, 9.6, 26, 30, d, o, sv, { tone: 0.8 * k });
      q((p) => { p(9.6, 15, 19.8, 27.8, d, o - 0.2, sv, { tone: 0.58 * k }); p(15, 21.6, 17.8, 21.4, d, o - 0.4, sv, { tone: 0.52 * k }); p(6.4, 9.7, 21, 26.2, d, o - 0.4, sv, { tone: 0.54 * k }); p(5, 8.2, 15, 21.2, d - 0.3, o - 0.7, sv, { tone: 0.46 * k }); p(3.6, 6.8, 7.8, 15.2, d - 0.6, o - 1, sv, { tone: 0.36 * k }); });
    });
    put(0, -8.4, 8.4, -8.4, 8.4, half - 8, o - 1.4, sv, { tone: 0.09 * k }); put(0, -4, 4, -4, 4, half - 4, o - 0.6, sv, { tone: 0.5 * k }); put(0, -2, 2, -2, 2, half - 3, o - 0.2, 'car_rim', { tone: 0.3 });
  },
  // four bright tiles like a plus round a dark middle, a square hub in it (`cols`: tile, hub)
  plus({ put, face, quarters, half, tone: k = 1, cols: c = {} }) {
    face(24.6); quarters((n, q) => {
      for (const [a0, a1, t] of [[-11.8, 0, 1], [0, 11.8, 0.88]]) put(n, a0, a1, 12.4, 24.6, half - 6, half + 1.2, c.tile || 'car_silver', { tone: t * k }); q((p) => p(11.8, 16.5, 11.8, 16.5, half - 6, half - 0.8, 'car_jet', { tone: 1 }));
      put(n, -11.6, 11.6, 9.4, 12.4, half - 8, half - 3.2, c.tile || 'car_silver', { tone: 0.36 * k });
    });
    put(0, -9.4, 9.4, -9.4, 9.4, half - 9, half - 6.4, 'car_jet', { tone: 0.9 }); put(0, -6.6, 6.6, -6.6, 6.6, half - 8, half - 1.6, c.hub || c.tile || 'car_silver', { tone: 0.72 * k });
  },
  // a black tyre with an opening like a cross, a thin line round it, four slanted spokes to a square hub (`cols`: line, spoke, hub)
  star({ put, quarters, half, dark, cols: c = {} }) {
    quarters((n, q) => {
      for (const [a0, a1] of [[-16.8, 0], [0, 16.8]]) put(n, a0, a1, 26.6, 36.8, half - 5, half + 0.6, 'car_tyre', { tone: dark * (a0 ? 0.88 : 1) }); put(n, 17, 28.8, 17, 28.8, half - 5, half + 0.3, 'car_tyre', { tone: dark * 0.92 }); put(n, 10.8, 17, 10.8, 26.6, half - 5, half + 0.2, 'car_tyre', { tone: dark }); put(n, 17, 26.6, 10.8, 17, half - 5, half + 0.2, 'car_tyre', { tone: dark * 0.9 });
      put(n, -9.7, 9.7, 25.5, 26.7, half - 5, half + 0.9, c.line, {}); q((p) => p(9.7, 10.9, 9.7, 26.7, half - 5, half + 0.9, c.line, {}));
      put(n, 5.6, 10.2, 5.6, 10.2, half - 7, half - 1, c.spoke, { tone: 1 }); q((p) => p(6.4, 9.7, 9.7, 14.5, half - 8, half - 2.6, c.spoke, { tone: 0.75 }));
    });
    put(0, -6.8, 6.8, -6.8, 6.8, half - 9, half + 0.5, c.hub, { tone: 1 });
  },
  // all black: four light bars and four small corners round a deep opening, a square hub
  slots({ put, face, quarters, half, tone: k = 1 }) {
    face(25.6); quarters((n) => {
      put(n, -9.2, 9.2, 21.4, 25.2, half - 5, half - 1, 'car_silver', { tone: 0.3 });
      put(n, 9.6, 14.8, 13.4, 20.6, half - 6, half - 0.9, 'car_silver', { tone: 0.24 }); put(n, 14.9, 20.6, 9.6, 13.2, half - 6, half - 1.1, 'car_silver', { tone: 0.12 }); put(n, -4.4, 4.4, 7, 20.6, half - 9, half - 6.4, 'car_rim', { tone: 0.1 });
    });
    put(0, -7, 7, -7, 7, half - 8, half - 2.4, 'car_rim', { tone: 0.3 }); put(0, -7, 7, 5.6, 7.4, half - 7, half - 2, 'car_silver', { tone: 0.13 });
  },
};
const wheel = {
  name: 'Car wheel', detail: 'car', relief: false, freeStanding: true,
  build(v, { R, half, out, style = 'cross', tone, dark = 1, tyre, cols }) {
    const bl = [], k = R / 37.5, X = (x) => x * out, turn = ([y, z], n) => { for (let i = 0; i < n; i++) [y, z] = [z, -y]; return [y, z]; };
    const put = (n, a0, a1, b0, b1, x0, x1, c, o = {}) => { const p = [], rubber = c === 'car_tyre', lim = rubber ? 31.5 : 29.6; if (rubber) { x1 -= 0.6; if (tyre) c = tyre; }
      for (let i = 0; i < 8; i++) { let a = i & 1 ? a1 : a0, b = i & 2 ? b1 : b0; const r = Math.hypot(a, b), m = k * Math.min(1, lim / r); const [y, z] = turn([b * m, a * m], n); p.push([X(i & 4 ? x1 : x0), y, z]); }
      bl.push({ p: fix(p), c, ...o, seed: bl.length }); };
    const fix = (p) => { const s = (a, b) => a.map((x, i) => x - b[i]), a = s(p[1], p[0]), b = s(p[2], p[0]), c = s(p[4], p[0]), d = (a[1] * b[2] - a[2] * b[1]) * c[0] + (a[2] * b[0] - a[0] * b[2]) * c[1] + (a[0] * b[1] - a[1] * b[0]) * c[2]; return d > 0 ? p : p.map((_, i) => p[i ^ 1]); };
    // (f(n, q): q(p => p(a0, a1, ...)) lays something on both sides of the quarter's middle)
    const quarters = (f) => { for (let n = 0; n < 4; n++) f(n, (g) => { g((...r) => put(n, ...r)); g((a0, a1, ...r) => put(n, -a1, -a0, ...r)); }); };
    const ring = (r0, r1, x0, x1, w, c = tyre || 'car_tyre', N = TYRE.n) => { for (let i = 0; i < N; i++) { const u = [i, i + 1].map(j => j / N * 2 * Math.PI), p = []; for (let j = 0; j < 8; j++) { const r = (j & 2 ? r1 : r0) * k, a = u[j & 1]; p.push([X(j & 4 ? x1 : x0), Math.cos(a) * r, Math.sin(a) * r]); } bl.push({ p: fix(p), c, tone: dark * w * (0.94 + (i % 2) * 0.1), seed: bl.length }); } };
    ring(27, 37.5, -half, 0, 1); ring(27, 37.5, 0, half - 0.4, 0.92); ring(TYRE.inner, 36.2, half - 4, half + 0.5, 0.96);
    // the tyre's side in eight big blocks, from `b` out: it reaches in behind the rim's own pieces
    const face = (b) => quarters((n) => { for (const [a0, a1] of [[-16.4, 0], [0, 16.4]]) put(n, a0, a1, b, 36.8, half - 5, half + 0.6, 'car_tyre', { tone: dark * (a0 ? 0.92 : 1) }); put(n, 16.6, 28.8, 16.6, 28.8, half - 5, half + 0.3, 'car_tyre', { tone: dark * 0.9 }); put(n, 11.4, 16.5, 11.4, b, half - 5, half - 0.6, 'car_tyre', { tone: dark * 0.8 }); put(n, 16.5, b, 11.4, 16.5, half - 5, half - 0.6, 'car_tyre', { tone: dark * 0.8 }); });
    RIMS[style]({ put, face, quarters, half, R, tone, dark, cols });
    put(0, -20, 20, -20, 20, -half + 1, half - 9.5, 'car_under'); ring(14, 33, -half + 1, half - 9.5, 1, 'car_under', 10);      // (nothing shows through a rim)
    v.free = { blocks: bl };
  },
};

// a block laid with its sides the wrong way round is inside out (you would look right through it): turned round
const outward = (b) => { const p = b.p, s = (i, j) => [0, 1, 2].map(k => p[i][k] - p[j][k]), a = s(1, 0), c = s(2, 0), d = s(4, 0); return (a[1] * c[2] - a[2] * c[1]) * d[0] + (a[2] * c[0] - a[0] * c[2]) * d[1] + (a[0] * c[1] - a[1] * c[0]) * d[2] < 0 ? { ...b, p: p.map((_, i) => p[i ^ 1]) } : b; };
// NO GAPS ROUND THE WINDOWS: every pane gets a black rubber seal, just behind the glass, that runs from its edge outwards until it meets the car (SEAL.most cm at most)
const SEAL = { step: 11, most: 26, least: 3.5, back: 1.1, thick: 1.6 };
function sealsOf(S) {
  const solid = world(S.blocks.filter(b => b.c !== 'car_glass').map(b => ({ p: b.p }))), out = [];
  for (const P of Object.values(S.panes)) {
    const [v0, v1] = P.v, clamp = (y) => Math.max(v0, Math.min(v1, y)), E = (y) => P.ends(clamp(y)), n = Math.max(2, Math.ceil((v1 - v0) / SEAL.step)), at = (q, off) => P3(P, q[0], q[1], off);
    const far = (q, d) => { for (let r = 0.5; r <= SEAL.most; r += 0.75) if (solid(at([q[0] + d[0] * r, q[1] + d[1] * r], -SEAL.back - SEAL.thick / 2))) return r + 2; return 0; };
    // (over and under a window what each piece needs, and where nothing is found the widest of them; beside it, along the steps of a pillar, each piece its own, or it would come out on the other side)
    const edge = (list, own) => { const need = ([a, b, d]) => Math.max(0, ...[a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]].map(q => far(q, d))), all2 = Math.max(SEAL.least, ...list.map(need)); for (const [a, b, d] of list) { const p = [], m = need([a, b, d]), w = Math.max(SEAL.least, own ? Math.min(own, m) : m || all2); for (let i = 0; i < 8; i++) { const q = i & 1 ? b : a, r = i & 2 ? w : -1.2; p.push(at([q[0] + d[0] * r, q[1] + d[1] * r], i & 4 ? -SEAL.back : -SEAL.back - SEAL.thick)); } out.push(outward({ p, c: 'car_under', inner: true })); } };
    for (const k of [0, 1]) { const q = E((v0 + v1) / 2), d = Math.sign(q[k] - q[1 - k]); edge(Array.from({ length: n }, (_, i) => { const y0 = v0 + (v1 - v0) * i / n, y1 = v0 + (v1 - v0) * (i + 1) / n; return [[E(y0)[k], y0], [E(y1)[k], y1], [d, 0]]; }), P.seal || 9); }
    for (const [y, d] of [[v0, -1], [v1, 1]]) { const [a, b] = E(y), m = Math.max(2, Math.ceil(Math.abs(b - a) / SEAL.step)), q = Math.sign(b - a) || 1; edge([[[a - q * 5, y], [a, y], [0, d]], ...Array.from({ length: m }, (_, i) => [[a + (b - a) * i / m, y], [a + (b - a) * (i + 1) / m, y], [0, d]]), [[b, y], [b + q * 5, y], [0, d]]]); }
  }
  return out;
}
// NO GAPS IN THE BODY: a black lining round the cabin (sides, ends, a lid over the dashboard and one behind the last seat), so a seam between two blocks never shows the seats; between the wheels it is narrower
function liningOf(S) {
  const { x, floor, belt, dash, front, rear, load } = S.inside, W = S.wheels, reach = W.R + 22, inn = Math.min(x, W.x - W.half - 12.5), arch = 2 * W.R + 10, out = [], add = (...a) => out.push({ ...box(...a), inner: true });
  const cuts = [W.rear + reach, W.rear - reach, W.front + reach, W.front - reach].filter(z => z > rear && z < front).sort((p, q) => p - q), zs = [rear, ...cuts, front], top = belt - 1.5;
  for (let i = 0; i + 1 < zs.length; i++) { const a = zs[i], b = zs[i + 1], m = (a + b) / 2, near = Math.min(Math.abs(m - W.rear), Math.abs(m - W.front)) < reach; for (const s of [-1, 1]) {
    const side = (w, y0, y1) => y1 - y0 > 2 && add(s < 0 ? -w - 2 : w, s < 0 ? -w : w + 2, y0, y1, a, b, 'car_under'); if (!near || inn >= x) side(x, floor, top); else { side(inn, floor, Math.min(top, arch)); if (arch < top) side(x, arch, top); if (inn < x) add(s < 0 ? -x : inn, s < 0 ? -inn : x, Math.min(arch, top) - 2, Math.min(arch, top), a, b, 'car_under'); } } }
  add(-inn, inn, floor, top, front, front + 2, 'car_under'); add(-inn, inn, floor, top, rear - 2, rear, 'car_under'); add(-x, x, top - 2, top, dash + 7, front, 'car_under');
  const back = S.inside.lid ?? Math.min(...Object.entries(S.panes).filter(([n]) => n !== 'windshield').map(([, P]) => Math.min(...P.ends(P.v[0] + 1))).filter(z => z < 0 && z > rear + 4)); if (!load && Number.isFinite(back)) add(-x, x, top - 2, top, rear, back, 'car_under');
  return out;
}
export function car(S) {
  const id = S.name; CARS.set(id, S); S.blocks = S.blocks.flat(9).map(outward); S.blocks.push(...sealsOf(S), ...liningOf(S));
  return {
    name: S.name, detail: 'car', relief: false, freeStanding: true, stage: `studio ${S.light || 1}`, variants: S.variants,
    build(v, o = {}) {
      v.add(cabin, 0, 0, 0, { raw: true, opts: { S: id } });
      for (const zone of ['front', 'rear', 'left', 'right', 'roof']) for (let level = 0; level <= LEVELS; level++) v.add(part, 0, 0, 0, { raw: true, opts: { S: id, zone, level }, state: { part: `${zone}_damage`, level } });
      for (const name of Object.keys(S.panes)) for (let level = 0; level <= 2; level++) {
        if (level < 2) v.add(pane, 0, 0, 0, { raw: true, opts: { S: id, name }, state: { part: name, level } });
        if (level) v.add(broken, 0, 0, 0, { raw: true, opts: { S: id, name, level }, state: { part: name, level } });
      }
      const { R, half, x, front, rear, style, tone, dark, tyre, cols } = S.wheels;
      for (const [s, side] of [[1, 'left'], [-1, 'right']]) {
        v.add(corner, 0, 0, 0, { raw: true, opts: { R, half, x: s * x, z: front, side, style, tone, dark, tyre, cols }, joint: { name: `steer_${side}`, axis: 'y', pivot: [s * x, R, front], limit: [-35, 35] } });
        v.add(wheel, s * x, R, rear, { raw: true, opts: { R, half, out: s, style, tone, dark, tyre, cols }, joint: { name: `wheel_rear_${side}`, axis: 'x', pivot: [s * x, R, rear], radius: R } });
      }
    },
  };
}
// what turns when you steer: the brake behind the wheel, and the wheel
const corner = {
  name: 'Car front corner', detail: 'car', relief: false, freeStanding: true,
  build(v, { x, z, side, R, half, style, tone, dark, tyre, cols }) {
    const s = Math.sign(x); v.free = { blocks: [box(Math.min(x - s * half, x - s * (half + 8)), Math.max(x - s * half, x - s * (half + 8)), R - 5, R + 5, z - 5, z + 5, 'car_under')] };
    v.add(wheel, x, R, z, { raw: true, opts: { R, half, out: s, style, tone, dark, tyre, cols }, joint: { name: `wheel_front_${side}`, axis: 'x', pivot: [x, R, z], radius: R } });
  },
};
// the inside every car needs once a window is gone: floor, seats, dashboard and steering wheel (engine and trunk: `guts`)
const cabin = {
  name: 'Car inside', detail: 'car', relief: false, freeStanding: true,
  build(v, { S: id }) {
    const { x, floor, belt, dash, front, rear } = CARS.get(id).inside, B = [];
    const add = (...a) => B.push(box(...a)); // (the floor is narrower between the wheels: it may not come through into their arches)
    { const W = CARS.get(id).wheels, in2 = Math.min(x, W.x - W.half - 12.5), cuts = [W.rear + W.R + 22, W.rear - W.R - 22, W.front + W.R + 22, W.front - W.R - 22].filter(z => z > rear && z < front), zs = [rear, ...cuts.sort((p, q) => p - q), front]; for (let i = 0; i + 1 < zs.length; i++) { const m = (zs[i] + zs[i + 1]) / 2, near = Math.min(Math.abs(m - W.rear), Math.abs(m - W.front)) < W.R + 22, w = near ? in2 : x; add(-w, w, floor, floor + 4, zs[i], zs[i + 1], 'car_under'); } }
    const seat = (cx, z, w) => {
      add(cx - w / 2, cx + w / 2, floor + 6, floor + 28, z, z + 50, 'car_seat', { move: (p, [, t, f]) => (t && f ? [p[0], p[1] + 4, p[2]] : p) });
      for (const s of w > 80 ? [-1, 0, 1] : [0]) { const ww = w > 80 ? w / 3 - 1 : w, c = cx + s * w / 3; add(c - ww / 2, c + ww / 2, floor + 26, floor + 72, z - 10, z + 6, 'car_seat', { move: (p, [, t]) => (t ? [p[0] * 1, p[1], p[2] - 10] : p) }); add(c - 12, c + 12, floor + 74, floor + 90, z - 21, z - 11, 'car_seat'); }
    };
    seat(38, dash - 88, 48); seat(-38, dash - 88, 48); const bench = CARS.get(id).inside.bench ?? dash - 180; if (bench !== false) { const W = CARS.get(id).wheels, by = bench - 20 < W.rear + W.R + 22; seat(0, bench, 2 * (by ? Math.min(x - 8, W.x - W.half - 14) : x - 8)); }   // (`bench`: where the back seat starts, false = none)
    add(-x, x, belt - 26, belt - 4, dash, dash + 34, 'car_black', { move: (p, [, t, f]) => (t && !f ? [p[0], p[1] - 5, p[2]] : p) }); add(-12, 12, belt - 24, belt - 10, dash - 4, dash, 'car_rim');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, b = (i + 1) / 12 * 2 * Math.PI, P = (t, r, z) => [38 + Math.cos(t) * r, belt - 6 + Math.sin(t) * r, dash - 12 + z + Math.sin(t) * r * -0.4]; B.push({ p: [P(b, 15, 0), P(a, 15, 0), P(b, 18.5, 0), P(a, 18.5, 0), P(b, 15, 3), P(a, 15, 3), P(b, 18.5, 3), P(a, 18.5, 3)], c: 'car_black' }); }
    add(23, 53, belt - 8, belt - 4, dash - 12, dash - 9, 'car_black'); add(35, 41, belt - 10, belt - 4, dash - 10, dash + 2, 'car_black');
    v.free = { blocks: B };
  },
};
