// EVERYTHING FOR A GAME IN ONE .zip: the detail levels, the boxes, the places and the text for the engine that was picked.
import { collision, formOf, isOriginal } from './forms.js';
import { finish, originMove, pack, zip } from './pack.js';
import { kit } from './gamekit.js';
// how: 'best' | 'balanced' | 'fast'
export function gameFiles(open, glb, { recipe, name, slug, how, levels, engine, boxes: want, origin, points }) {
  const one = (r, n) => (isOriginal(r) ? { glb, stats: { ...open.whole } } : formOf(open, r, n));
  const set = { best: {}, balanced: { near: 20 }, fast: { near: 28, plain: true, still: true } }[how], first = how === 'fast' ? Math.max(1.5, recipe.times || 1) : recipe.times || 1, steps = [{ times: first, from: 0 }, ...levels.filter(l => l.times > first + 0.1)], files = [];
  const box = want ? collision(open, recipe, want) : null; let move = null, size = null; const made = steps.map((l, i) => {
    const r = { ...recipe, ...set, times: l.times }; let f = one(r, name); if (how === 'balanced' && i === 0 && first <= 1) { const was = one(recipe, name); if (was.stats.triangles <= f.stats.triangles) f = was; }      // (reading it again as cubes does not help every model)
    size ??= f.stats.size; move ??= originMove(origin, size); let g = finish(f.glb, { move, points: i ? [] : points, boxes: engine === 'godot' && !i ? box : null }); if (how !== 'best') g = pack(g); const file = steps.length > 1 ? `${slug}_LOD${i}.glb` : `${slug}.glb`; files.push({ name: `${slug}/${file}`, data: g }); return { file, from: l.from, to: steps[i + 1]?.from || 0, stats: f.stats, bytes: g.byteLength }; });
  const shift = (b) => ({ ...b, min: b.min.map((x, k) => +(x + move[k]).toFixed(4)), max: b.max.map((x, k) => +(x + move[k]).toFixed(4)) }), text = kit({ name, slug, engine, levels: made, boxes: box?.map(shift), points: points.map(p => ({ ...p, at: p.at.map((x, k) => +(x + move[k]).toFixed(4)) })), size, packed: how !== 'best' });
  for (const t of text) files.push({ ...t, name: `${slug}/${t.name}` }); return { zip: zip(files), levels: made, before: { ...open.whole } };
}
