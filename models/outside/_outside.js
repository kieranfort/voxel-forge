// THE OUTSIDE KIT: what buildings seen from the street share. Everything is laid on a grid of 12.5 cm cubes (u), which the mesher joins into stones with a cut edge (src/core/bricks.js).
//   tools(v) -> B(x0, x1, y0, y1, z0, z1, colour | null)   a block, in u (null = cut away)
//   (a pane may have pic(i, j, w, h) -> colour | null: a picture in it, in dots of `dot` u from the bottom left)
//   glassOf(panes, seed)   ONE flat smooth sheet of glass per pane with its reflection painted in pixels: panes = [{ x0, x1, y0, y1, z, side: 'front' | 'back' | 'right' | 'left', tint }] in u (x = along the face)
import { hash3 } from '../../src/core/voxels.js';
export const U = 12.5;
export const tools = (v) => ({ B: (x0, x1, y0, y1, z0, z1, c) => v.box(x0 * U, y0 * U, z0 * U, (x1 - x0) * U, (y1 - y0) * U, (z1 - z0) * U, c) });

// a pane's picture, dark blue below to violet at the top like the first bank's, with a slanted shine
const GLASS = { blue: ['#1b2168', '#232c8c', '#2c37b0', '#4146d0', '#6a5cf0', '#9a8cff'], violet: ['#2b1268', '#3a1a8e', '#4c26b2', '#683ad6', '#8a5cf2', '#b496ff'],
  sky: ['#1d3556', '#27486f', '#34608d', '#4a7dab', '#6f9fc6', '#a9cbe2'], night: ['#141a3a', '#1b2350', '#26306c', '#38428c', '#5560b0', '#8a92d8'], dusk: ['#1a2233', '#222e46', '#2d3f5e', '#3d567c', '#5a789f', '#8ea9c6'], warm: ['#8a4a18', '#b36a22', '#d68e34', '#eeb052', '#f8cc78', '#ffe6ac'], lit: ['#b98a3c', '#d9ab54', '#ecc774', '#f5da94', '#fbe8b4', '#fff4d6'] };
export const glassOf = (panes, seed = 1, far = false, mid = false) => ({
  name: 'Glass', detail: 'outfine', freeStanding: true, relief: false,
  build(v) {
    const tris = [], put = (P, x0, x1, y0, y1, c) => {
      const at = (a, y) => { const z = P.z * U; return P.side === 'front' ? [a, y, z] : P.side === 'back' ? [a, y, z] : [z, y, a]; };
      let q = [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)]; if (P.side === 'back' || P.side === 'right') q = [q[1], q[0], q[3], q[2]];
      tris.push({ p: [q[0], q[1], q[2]], c }, { p: [q[0], q[2], q[3]], c });
    };
    panes.forEach((P, n) => {
      const s = far ? 3 : mid && !P.pic ? 2 : P.dot || 0.5, w = Math.max(1, Math.round((P.x1 - P.x0) / s)), h = Math.max(1, Math.round((P.y1 - P.y0) / s)), C = GLASS[P.tint || 'blue'], off = Math.floor(hash3(n, 7, 0, seed) * 6), H = P.of ? P.of[1] - P.of[0] : P.y1 - P.y0, base = P.of ? P.of[0] : P.y0;
      const sx = (P.x1 - P.x0) / w, sy = (P.y1 - P.y0) / h, G = []; for (let j = 0; j < h; j++) {
        const row = []; G.push(row); for (let i = 0; i < w; i++) {
          const t = (P.y0 + (j + 0.5) * s - base) / H, d = (i + Math.round(j * 0.7) + off) % 17;
          let k = Math.floor(Math.max(0, t * 5.4 - 0.6) + (hash3(i >> 1, j >> 1, n, seed) < 0.16 ? 0.7 : 0)); if (d === 2 || d === 3) k += 1; if (d === 3 && j > 1) k += 1; if (d === 6) k += 1;
          row.push((!far && P.pic?.(i, j, w, h)) || C[Math.max(0, Math.min(5, k))]);
        }
      }
      // dots of one colour that lie together are one rectangle
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = G[j][i]; if (!c) continue; let e = i + 1, f = j + 1; while (e < w && G[j][e] === c) e++; for (; f < h; f++) { let ok = true; for (let q = i; q < e && ok; q++) ok = G[f][q] === c; if (!ok) break; } for (let y = j; y < f; y++) for (let q = i; q < e; q++) G[y][q] = null; put(P, (P.x0 + i * sx) * U, (P.x0 + e * sx) * U, (P.y0 + j * sy) * U, (P.y0 + f * sy) * U, c); }
    });
    v.free = { tris };
  },
});
// a street lamp: a black iron post, a bronze lantern with four lit panes. 110 x 110 x 435 cm
export const lamp = {
  name: 'Lamp', detail: 'outfine', freeStanding: true, relief: false,
  build(v, { mid = false, far = false } = {}) {
    v.plain = far; v.sheet = mid; v.seams = false; const I = 'out_iron', Z = 'out_bronze', c = (r, y, h, m) => v.box(-r, y, -r, 2 * r, h, 2 * r, m);
    c(37.5, 0, 12.5, I); c(31.25, 12.5, 12.5, I); c(25, 25, 18.75, I); c(18.75, 43.75, 12.5, I); c(12.5, 56.25, 200, I); c(18.75, 100, 6.25, I); c(18.75, 231.25, 6.25, I); c(18.75, 250, 12.5, I);
    c(25, 262.5, 12.5, Z); c(31.25, 275, 12.5, Z); c(37.5, 287.5, 6.25, Z);
    c(37.5, 293.75, 62.5, 'out_lamp');
    for (const x of [-1, 1]) for (const z of [-1, 1]) v.box(x < 0 ? -43.75 : 31.25, 293.75, z < 0 ? -43.75 : 31.25, 12.5, 62.5, 12.5, Z);
    c(50, 356.25, 12.5, Z); c(56.25, 368.75, 6.25, Z); c(43.75, 375, 12.5, Z); c(31.25, 387.5, 12.5, Z); c(18.75, 400, 12.5, Z); c(6.25, 412.5, 18.75, I);
  },
};
// leaves: lumps on a grid, light on top. lobes = [[x, y, z, rx, ry, rz], ...] cm; within = [x0, x1, y0, y1, z0, z1]: never past it
export function leaves(v, lobes, seed = 1, q = 18.75, within = null) {
  const lo = [0, 1, 2].map(k => Math.min(...lobes.map(l => l[k] - l[k + 3]))), hi = [0, 1, 2].map(k => Math.max(...lobes.map(l => l[k] + l[k + 3]))), m = (t) => (Math.floor(t / q) + 0.5) * q;
  v.fill(lo[0] - q, lo[1] - q, lo[2] - q, hi[0] - lo[0] + 2 * q, hi[1] - lo[1] + 2 * q, hi[2] - lo[2] + 2 * q, (a, b, c) => {
    if (within && (a < within[0] || a > within[1] || b < within[2] || b > within[3] || c < within[4] || c > within[5])) return;
    const A = m(a), B = m(b), D = m(c), r = hash3(Math.round(A), Math.round(B), Math.round(D), seed);
    for (const [x, y, z, rx, ry, rz] of lobes) if (Math.hypot((A - x) / rx, (B - y) / ry, (D - z) / rz) < 0.88 + r * 0.2) {
      const t = (B - lo[1]) / (hi[1] - lo[1]) + (hash3(Math.round(A), Math.round(B), Math.round(D), seed + 5) - 0.5) * 0.7; return t > 0.78 ? 'out_leaf_l' : t < 0.32 ? 'out_leaf_d' : 'out_leaf';
    }
  });
}
export const bush = {
  name: 'Bush', detail: 'outfine', freeStanding: true, relief: false,
  build(v, { mid = false, far = false, seed = 1 } = {}) { v.plain = far; v.sheet = mid; v.seams = false; v.box(-93.75, 0, -56.25, 187.5, 18.75, 112.5, 'out_soil'); leaves(v, [[-37.5, 56.25, 0, 68.75, 56.25, 56.25], [43.75, 50, 6.25, 56.25, 50, 50]], seed, far ? 37.5 : 18.75); },
};
export const tree = {
  name: 'Tree', detail: 'outside', freeStanding: true, relief: false,
  build(v, { mid = false, far = false, seed = 1, trunk = 480 } = {}) {
    v.plain = far; v.sheet = mid; v.seams = false; v.box(-75, 0, -75, 150, 50, 150, 'out_stone_m'); v.box(-87.5, 37.5, -87.5, 175, 12.5, 175, 'out_stone_l'); v.box(-62.5, 37.5, -62.5, 125, 12.5, 125, 'out_soil');          // (its planter)
    v.box(-37.5, 50, -37.5, 75, 12.5, 75, 'out_bark'); v.box(-25, 0, -25, 50, trunk + 80, 50, 'out_bark'); v.box(-62.5, trunk - 25, -12.5, 50, 25, 25, 'out_bark'); v.box(12.5, trunk + 12.5, -12.5, 62.5, 25, 25, 'out_bark');
    leaves(v, [[0, trunk + 160, 0, 150, 160, 150], [40, trunk + 210, 20, 105, 110, 105], [-50, trunk + 120, -30, 95, 100, 95]], seed, far ? 50 : 25, [-150, 150, 0, trunk + 330, -150, 150]);
  },
};
