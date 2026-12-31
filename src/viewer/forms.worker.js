// The heavy part of the detail, damage, look and size pages: runs beside the page, so nothing stands still while cubes are counted. It only ever gets a finished .glb and numbers.
import { collision, formOf, isOriginal, openShape } from '../core/forms.js';
import { seen, zip } from '../core/pack.js';
import { gameFiles } from '../core/gamefiles.js';
let open = null, glb = null;
const one = (recipe, name) => (isOriginal(recipe) ? { glb, stats: { ...open.whole } } : formOf(open, recipe, name)), sent = (g) => (g === glb ? g.slice() : g);
const DO = {
  open(m) { glb = seen(m.glb); open = openShape(glb, { cube: m.cube, seams: m.seams }); return { whole: open.whole, base: open.base, rough: open.rough, rows: open.rows, parts: open.parts }; },
  form({ recipe, name }) { const f = one(recipe, name); return { glb: sent(f.glb), stats: { ...f.stats, bytes: f.glb.byteLength } }; },
  count({ recipe, name }) { const f = one(recipe, name); return { stats: { ...f.stats, bytes: f.glb.byteLength } }; },
  boxes({ recipe, want }) { return { boxes: collision(open, recipe, want) }; },
  game(m) { return gameFiles(open, glb, m); },
  many({ list, slug }) { return { zip: zip(list.map(l => ({ name: `${slug}/${l.file}.glb`, data: one(l.recipe, l.name).glb }))) }; },
};
onmessage = ({ data }) => { try { const out = DO[data.do](data), move = [out.glb?.buffer, out.zip?.buffer].filter(Boolean); postMessage({ id: data.id, ...out }, move); } catch (e) { postMessage({ id: data.id, error: e.message }); } };
