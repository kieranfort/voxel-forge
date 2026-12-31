// WHERE EVERY MODEL STANDS IN THE GALLERY and the pieces panel. Which categories there are belongs to the collection: models/_catalog.js.
import { CATALOG as OWN, LABELS } from '../../models/_catalog.js';
export const CATALOG = [
  { id: 'mine', paper: '#ffd34d', name: 'Made by you', groups: { 'Made by you': ['mine/'] } },
  { id: 'community', paper: '#7fd8c4', name: 'From the community', groups: { 'From the community': ['community/'] } },
  ...OWN,
];
export const paperOf = (id) => CATALOG.find(c => c.id === id)?.paper || '#cfd3de';
export const labelOf = (m) => LABELS[m.path] || (m.def?.name || m.path.split('/').pop().replace(/_/g, ' ')).replace(/ \((kit|furnished|every upgrade|apartment)\)$/, '');

// how exactly a line names a path: 0 not at all, the whole path beats a pattern, a longer pattern or folder beats a shorter one
function fits(line, path) {
  if (line === path) return 1000;
  if (line.endsWith('/')) return path.startsWith(line) ? line.length : 0;
  const i = line.indexOf('*'); if (i < 0) return 0;
  const a = line.slice(0, i), b = line.slice(i + 1);
  return path.length >= a.length + b.length && path.startsWith(a) && path.endsWith(b) ? 500 + a.length + b.length : 0;
}
export function placeOf(path) {
  let best = 0, at = null;
  for (const cat of CATALOG) for (const [group, lines] of Object.entries(cat.groups)) for (const line of lines) {
    const n = fits(line, path); if (n > best) { best = n; at = { cat: cat.id, group }; }
  }
  return at || { cat: 'unsorted', group: 'Not sorted yet' };
}
// models -> [{ id, name, count, groups: [{ name, models }] }], in the order above, empty ones left out, names in ABC order (2 before 10)
export function sorted(models) {
  const cats = [...CATALOG, { id: 'unsorted', name: 'Not sorted yet', groups: { 'Not sorted yet': [] } }]
    .map(c => ({ id: c.id, name: c.name, count: 0, groups: Object.keys(c.groups).map(name => ({ name, models: [] })) }));
  for (const m of models) {
    const at = placeOf(m.path), c = cats.find(x => x.id === at.cat);
    c.groups.find(g => g.name === at.group).models.push(m); c.count++;
  }
  for (const c of cats) { c.groups = c.groups.filter(g => g.models.length); for (const g of c.groups) g.models.sort((a, b) => labelOf(a).localeCompare(labelOf(b), 'en', { numeric: true })); }
  return cats.filter(c => c.count);
}
