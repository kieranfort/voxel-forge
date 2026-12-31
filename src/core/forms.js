// ONE MODEL, MANY FORMS. A form is a short recipe (what you set on the page); the model it is made from never changes.
//   recipe: { size: { x, y, z }, row: { x, y, z } (how many side by side, on top, behind), look: { ... wear.js }, times: 1 | 1.5 | ... , near: 0..40, still, plain, edits: [{ op: 'take' | 'add' | 'paint', at: [x, y, z] cm, c: '#rrggbb', times }] }
//   openShape(glb, { cube, seams }) -> { shape, base, size, whole }      formOf(opened, recipe, name) -> { glb, stats }
import { count, fewer, measure, readShape, writeShape } from './shape.js';
import { cubeFor, levelShape } from './simpler.js';
import { PAINTS, isPlain, wear } from './wear.js';
import { stretch } from './stretch.js';
import { canRepeat, repeat } from './repeat.js';
import { boxesOf } from './boxes.js';
export const PLAIN = { size: { x: 1, y: 1, z: 1 }, row: { x: 1, y: 1, z: 1 }, look: {}, times: 1, near: 0, still: false, plain: false, edits: [] };
const rowed = (r) => ['x', 'y', 'z'].some(k => (r.row?.[k] || 1) > 1), sized = (r) => ['x', 'y', 'z'].some(k => Math.abs((r.size?.[k] || 1) - 1) > 0.01), edited = (r) => (r.edits || []).filter(e => (e.times || 1) === (r.times || 1));
export const isOriginal = (r) => !r || (!sized(r) && !rowed(r) && isPlain(r.look) && (r.times || 1) <= 1 && !r.near && !r.still && !r.plain && !edited(r).length);
export function openShape(glb, { cube, seams = false } = {}) {
  const m = measure(glb), base = cube || Math.max(...m.size) * 100 / 90, shape = readShape(glb, { cube: seams ? base / 2 : base }); shape.seams = seams;
  return { shape, base: Math.max(base, shape.cell), size: m.size, rough: shape.cell > (seams ? base / 2 : base) * 1.01, whole: { ...m, cubes: count(shape) }, parts: partsOf(shape), rows: canRepeat(shape), kept: new Map() };
}
// what can be picked: everything that moves by itself, and the named parts of the rest
const partsOf = (shape) => { const s = new Set(); for (const b of shape.bodies) if (b.name !== 'body') s.add(b.name); else for (const l of b.looks) if (l.part && !/^(fine|cubes?|round)?_?\d*$/i.test(l.part)) s.add(l.part); if (!s.size) return []; if (shape.bodies.some(b => b.name === 'body' && b.looks.some(l => !l.part))) s.add('body'); return [...s]; };
export function shapeOf(o, recipe) {
  const r = { ...PLAIN, ...recipe }, key = JSON.stringify([r.size, r.row, r.look]); let s = o.kept.get(key);      // (the last few are kept: moving from level to level does not wear it again)
  if (!s) { s = sized(r) ? stretch(o.shape, r.size) : o.shape; if (rowed(r)) s = repeat(s, r.row); if (!isPlain(r.look)) s = wear(s, r.look); s.seams = o.shape.seams; o.kept.set(key, s); if (o.kept.size > 3) o.kept.delete(o.kept.keys().next().value); }
  if (r.times > 1) s = levelShape(s, { base: o.base, times: r.times, size: o.size.map((x, k) => x * (r.size['xyz'[k]] || 1) * (r.row?.['xyz'[k]] || 1)) });
  if (r.near) s = { ...s, bodies: s.bodies.map(b => { const n = b.looks.map(() => 0); for (const v of b.id) if (v > 1) n[v - 2]++; const { looks, to } = fewer(b.looks.map((l, i) => ({ ...l, n: n[i], ...(r.plain && l.kind !== 'glow' && l.kind !== 'glass' ? { kind: 'matte', slot: undefined, part: '', opacity: 1 } : {}) })), r.near), id = b.id.slice(); for (let i = 0; i < id.length; i++) if (id[i] > 1) id[i] = to[id[i] - 2] + 2; return { ...b, id, looks }; }) };
  return edited(r).length ? byHand(s, edited(r)) : s;
}
// cubes taken away, put on or painted by hand
function byHand(s, edits) {
  const bodies = s.bodies.map(b => ({ ...b, id: b.id.slice(), looks: b.looks.slice() })), cellOf = (b, p) => p.map((x, k) => Math.floor((x - b.min[k]) / s.cell)), inside = (b, q) => q.every((v, k) => v > 0 && v < b.dims[k] - 1), at = (b, q) => (q[0] * b.dims[1] + q[1]) * b.dims[2] + q[2];
  const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), look = (b, c, like) => { let i = b.looks.findIndex(l => l.hand === c && l.kind === (like?.kind === 'glow' ? 'glow' : 'matte')); if (i < 0) { i = b.looks.length; b.looks.push({ ...(like?.kind === 'glow' ? like : { kind: 'matte', opacity: 1, part: '' }), rgb: rgb(c), hand: c, n: 1 }); } return i + 2; };
  for (const e of edits) for (const b of bodies) {
    const q = cellOf(b, e.at); if (!inside(b, q)) continue; const i = at(b, q), v = b.id[i], [, H, D] = b.dims; if (e.op === 'add') { if (v) continue; b.id[i] = look(b, e.c); break; } if (v < 2) continue;
    if (e.op === 'paint') { b.id[i] = look(b, e.c, b.looks[v - 2]); break; } b.id[i] = 0; for (const d of [1, -1, D, -D, H * D, -H * D]) if (b.id[i + d] === 1) b.id[i + d] = v; break;
  }
  return { ...s, bodies };
}
export function formOf(o, recipe, name) { const s = shapeOf(o, recipe), out = writeShape(s, name, { still: recipe.still, plain: recipe.plain }); out.stats.cubes = count(s); return out; }
export const collision = (o, recipe, want) => boxesOf(shapeOf(o, { ...recipe, times: 1, edits: recipe?.edits, near: 0 }), want);
export { cubeFor };
// A FAMILY: brothers and sisters of one model. vary: which things may differ. The same seed gives the same family
export function family(recipe, { seed = 1, many = 6, sizes = true, colours = true, age = false } = {}) {
  let n = (seed * 7919 + 13) >>> 0; const R = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; }, r2 = (x) => Math.round(x * 20) / 20, out = [], used = new Set(), s = { x: 1, y: 1, z: 1, ...recipe?.size };
  const shapes = [[1.3, 1, 1, 'Wide'], [0.8, 1, 1, 'Narrow'], [1, 1.35, 1, 'Tall'], [1, 0.8, 1, 'Low'], [1, 1, 1.3, 'Long'], [1.2, 1.2, 1.1, 'Large'], [0.85, 0.85, 0.85, 'Small'], [0.8, 1.3, 0.9, 'Slim'], [1.35, 0.85, 1.1, 'Broad']], ages = [['', {}], ['dusty', { dirt: 0.55 }], ['worn', { damage: 0.3, dirt: 0.35, rust: 0.25 }], ['abandoned', { damage: 0.6, dirt: 0.8, rust: 0.6, moss: 0.3, fade: 0.4 }], ['snowy', { snow: 0.7 }]];
  while (out.length < many) {
    const look = { ...recipe?.look, seed: Math.floor(R() * 9999) + 1 }, size = { ...s }, name = []; if (sizes) { let k = Math.floor(R() * shapes.length); for (let t = 0; used.has(k) && t < 9; t++) k = (k + 1) % shapes.length; used.add(k); const [x, y, z, w] = shapes[k], j = () => 0.95 + R() * 0.1; size.x = r2(s.x * x * j()); size.y = r2(s.y * y * j()); size.z = r2(s.z * z * j()); name.push(w); }
    if (colours) { const k = Math.floor(R() * PAINTS.length), p = used.has(`c${k}`) ? PAINTS[(k + 5) % PAINTS.length] : PAINTS[k]; used.add(`c${k}`); const { main, second, third } = p; look.colours = { main, second, third }; name.push(p.name.toLowerCase()); }
    if (age) { const [w, set] = ages[Math.floor(R() * ages.length)]; Object.assign(look, set); if (w) name.push(w); }
    const title = name.join(' ') || `Number ${out.length + 1}`; out.push({ name: title[0].toUpperCase() + title.slice(1), recipe: { ...PLAIN, ...recipe, edits: [], times: 1, size, look } });
  }
  return out;
}
