// BUILDING WITH ONE PIECE: a wall, a fence, a floor, put side by side, on top of or behind itself, cube against cube. It becomes one body, so nothing is drawn between two pieces that touch.
//   canRepeat(shape) = nothing on it moves by itself      repeat(shape, { x, y, z }) -> a new shape
import { MOST } from './shape.js';
export const canRepeat = (s) => s.bodies.length === 1 && !s.bodies[0].joints?.length;
export function repeat(s, { x = 1, y = 1, z = 1 } = {}) {
  const n = [x, y, z].map(v => Math.max(1, Math.min(12, Math.round(v || 1)))); if (n.every(v => v === 1)) return s; if (!canRepeat(s)) throw new Error('Only a model without moving parts can be put in a row.');
  const b = s.bodies[0], d = b.dims.map(v => v - 2), dims = d.map((v, k) => v * n[k] + 2); if (dims[0] * dims[1] * dims[2] > MOST) throw new Error('That gets too big. Take fewer pieces.');
  const id = new Uint16Array(dims[0] * dims[1] * dims[2]), shift = (k) => -((n[k] - 1) * d[k] * s.cell) / 2, min = [b.min[0] + shift(0), b.min[1], b.min[2] + shift(2)];      // (it grows to both sides and upwards)
  for (let i = 0; i < d[0]; i++) for (let j = 0; j < d[1]; j++) { const from = ((i + 1) * b.dims[1] + j + 1) * b.dims[2] + 1, line = b.id.subarray(from, from + d[2]); for (let a = 0; a < n[0]; a++) for (let q = 0; q < n[1]; q++) for (let c = 0; c < n[2]; c++) id.set(line, ((i + 1 + a * d[0]) * dims[1] + j + 1 + q * d[1]) * dims[2] + 1 + c * d[2]); }
  const lights = (s.lights || []).flatMap(l => { const out = [], step = (v, k) => v * d[k] * s.cell / 100; for (let a = 0; a < n[0]; a++) for (let q = 0; q < n[1]; q++) for (let c = 0; c < n[2]; c++) out.push({ ...l, at: [l.at[0] + shift(0) / 100 + step(a, 0), l.at[1] + step(q, 1), l.at[2] + shift(2) / 100 + step(c, 2)] }); return out; });      // (metres)
  return { ...s, bodies: [{ ...b, dims, min, id, looks: b.looks.map(l => ({ ...l, n: (l.n || 1) * n[0] * n[1] * n[2] })) }], lights };
}
