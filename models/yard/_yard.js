// Shared bits for the back yard (models/yard/): rust and dirt in clumps, and washing on a line. All in cm.
import { hash3 } from '../../src/core/voxels.js';
// soft noise 0..1 in clumps of about `s` cm
export function soft(x, y, z, s, seed = 0) {
  const f = (a) => { const i = Math.floor(a), t = a - i; return [i, t * t * (3 - 2 * t)]; }, [i, u] = f(x / s), [j, w] = f(y / s), [k, q] = f(z / s); let n = 0;
  for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) n += hash3(i + a, j + b, k + c, seed) * (a ? u : 1 - u) * (b ? w : 1 - w) * (c ? q : 1 - q);
  return n;
}
export const RUST = ['#6e3a1f', '#4c2a1a'], BAG = ['#1a1b20', '#24262d', '#111216'];
// rust over everything painted in `on` (colours): more of it near the ground
export function rust(v, on, { amount = 0.3, s = 14, seed = 1, low = 30 } = {}) {
  const set = new Set([].concat(on));
  v.paint((x, y, z, c) => { if (!set.has(c)) return c; const n = soft(x, y, z, s, seed) - Math.max(0, 1 - y / low) * 0.2; return n < amount ? RUST[0] : n < amount + 0.045 ? RUST[1] : c; });
}
export const bag = (v, x, z, r, seed, y = 0) => { v.fill(x - r, y, z - r, r * 2, r * 1.7, r * 2, (a, b, c) => { const h = (b - y) / r, w = r * (h < 1 ? 0.82 + 0.18 * Math.sin(h * 1.57) : Math.sqrt(Math.max(0, 1 - ((h - 1) / 0.6) ** 2))) * (0.86 + 0.24 * soft(a, b, c, 9, seed)); return Math.hypot(a - x, c - z) < w ? BAG[soft(a, b, c, 12, seed + 5) < 0.42 ? 1 : 0] : undefined; }); v.box(x - 2.5, y + r * 1.45, z - 2.5, 5, 10, 5, BAG[2]); };
// one thing hanging from a line at height y, its left edge at x; the line runs along x. Returns its width
export const CLOTH = ['#8e2f2f', '#c9bfa8', '#34506e', '#55653f', '#b98a35', '#3a3a44', '#7d5a78', '#9aa3a8'];
export function hang(v, kind, x, y, z, c, seed = 1) {
  const T = 5, wave = (a, b) => Math.sin(a / 11 + seed) * 2.6 * Math.min(1, (y - b) / 40), put = (x0, y0, w, h, col) => v.fill(x0, y0, z - 10, w, h, 20, (a, b, d) => Math.abs(d - z - wave(a, b)) < T / 2 ? (typeof col === 'function' ? col(a, b) : col) : undefined);
  const pegs = (...at) => at.forEach(p => v.box(x + p, y - 2.5, z - 2.5, 2.5, 7.5, 5, '#b08a55'));
  if (kind === 'shirt') { put(x + 12.5, y - 60, 40, 60, (a, b) => (b > y - 8 && Math.abs(a - x - 32.5) < 8 ? undefined : c)); put(x, y - 25, 12.5, 22.5, c); put(x + 52.5, y - 25, 12.5, 22.5, c); pegs(15, 47.5); return 65; }
  if (kind === 'tank') { put(x, y - 50, 37.5, 37.5, c); put(x + 5, y - 12.5, 7.5, 12.5, c); put(x + 25, y - 12.5, 7.5, 12.5, c); pegs(7.5, 27.5); return 37.5; }
  if (kind === 'jeans') { put(x, y - 27.5, 37.5, 27.5, c); put(x, y - 92.5, 16, 65, (a, b) => (b < y - 50 && b > y - 58 && a > x + 4 && a < x + 12 ? '#5d7590' : c)); put(x + 21.5, y - 92.5, 16, 65, c); pegs(2.5, 32.5); return 37.5; }
  if (kind === 'sheet') { put(x, y - 130, 130, 130, (a, b) => (soft(a, b, 0, 22, seed) < 0.27 ? '#a89a7c' : c)); pegs(5, 62.5, 120); return 130; }
  if (kind === 'towel') { put(x, y - 80, 45, 80, (a, b) => (Math.floor((y - b) / 10) % 4 === 3 ? '#d8cdb4' : c)); pegs(5, 37.5); return 45; }
  if (kind === 'dress') { v.fill(x, y - 95, z - 10, 60, 95, 20, (a, b, d) => { const t = (y - b) / 95, w = t < 0.35 ? 15 : 15 + (t - 0.35) * 23; return Math.abs(a - x - 30) < w && Math.abs(d - z - wave(a, b)) < T / 2 ? c : undefined; }); pegs(17.5, 37.5); return 60; }
  put(x, y - 22.5, 7.5, 22.5, c); put(x + 7.5, y - 22.5, 5, 7.5, c); pegs(2.5); return 15;                  // a sock
}
// washing along a line from x0 to x1 (y(x): how high the line is there)
export function washing(v, x0, x1, yAt, z, seed, kinds) {
  const R = v.rand(seed); let x = x0, i = 0;
  while (x < x1) { const k = kinds[i++ % kinds.length], c = k === 'jeans' ? ['#33475f', '#26303f'][(R() * 2) | 0] : CLOTH[(R() * CLOTH.length) | 0], w = { shirt: 65, tank: 37.5, jeans: 37.5, sheet: 130, towel: 45, dress: 60, sock: 15 }[k]; if (x + w > x1) break;
    x = Math.round(x / 2.5) * 2.5; hang(v, k, x, Math.round(yAt(x + w / 2) / 2.5) * 2.5, z, c, i + seed); x += w + 7.5 + R() * 25; }
}
