// A MODEL'S CARD: the first lines of a model file in the library or the community say what it is, who made it and what others may do with it.
//   /* voxel-forge
//   { "name": "Campfire", "by": "somebody", "about": "...", "category": "nature", "tags": [], "license": "CC BY 4.0" }
//   */
// One file holds everything, so sharing a model is sending one file. A shared one ends with its picture: // picture: data:image/webp;base64,...
export const KINDS = [
  { id: 'vehicles', name: 'Vehicles' }, { id: 'buildings', name: 'Buildings' }, { id: 'nature', name: 'Trees and plants' }, { id: 'home', name: 'Furniture' },
  { id: 'food', name: 'Food' }, { id: 'fantasy', name: 'Fantasy' }, { id: 'things', name: 'Things' },
];
export const LICENSE = 'CC BY 4.0', MAX_CODE = 60000, MAX_PICTURE = 90000;
const HEAD = /^\s*\/\*\s*voxel-forge\s*(\{[\s\S]*?\})\s*\*\/\s*/, PICTURE = /\n?\/\/ picture: (data:image\/webp;base64,[A-Za-z0-9+/=]+)\s*$/;
const line = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, n);
export const slug = (s) => String(s || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'model';

export function cleanCard(c = {}) {
  const out = { name: line(c.name, 60) || 'Model', by: line(c.by, 40), about: line(c.about, 240), category: KINDS.some(k => k.id === c.category) ? c.category : 'things' };
  out.tags = (Array.isArray(c.tags) ? c.tags : []).map(t => line(t, 20)).filter(Boolean).slice(0, 8);
  for (const k of ['license', 'made', 'from', 'ai']) if (c[k]) out[k] = line(c[k], 80);
  return out;
}
// a file -> { card, code (without card and picture), picture }
export function readCard(text) {
  let rest = String(text ?? ''), card = null, picture = null;
  const p = rest.match(PICTURE); if (p) { picture = p[1]; rest = rest.slice(0, p.index); }
  const h = rest.match(HEAD); if (h) { try { card = cleanCard(JSON.parse(h[1])); } catch { /* no card, then */ } rest = rest.slice(h[0].length); }
  return { card, code: rest.trim() + '\n', picture };
}
export const writeCard = (card, code, picture = null) => `/* voxel-forge\n${JSON.stringify(cleanCard(card)).replace(/\*\//g, '*\\/')}\n*/\n${readCard(code).code}${picture ? `// picture: ${picture}\n` : ''}`;

// what a shared model must keep to. The locked box is what keeps people safe (src/viewer/box.js); this only says early what won't work, and helps whoever approves it.
export function troubles(text, { shared = true } = {}) {
  const { card, code, picture } = readCard(text), out = [];
  if (!/export\s+default\b/.test(code)) out.push('It has no "export default { ... }".');
  if (code.length > MAX_CODE) out.push(`The file is too long (${Math.round(code.length / 1000)} KB, at most ${MAX_CODE / 1000} KB).`);
  const uses = [...code.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map(m => m[1]).filter(s => s !== 'voxel-forge/parts');
  if (shared && uses.length) out.push(`It uses other files (${[...new Set(uses)].slice(0, 3).join(', ')}). A shared model has to stand alone; only "voxel-forge/parts" may be used.`);
  const bare = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), odd = [...new Set(bare.match(/\b(fetch|eval|Function|XMLHttpRequest|WebSocket|importScripts|postMessage|indexedDB|localStorage|document|window|globalThis|process|require|constructor|__proto__)\b/g) || [])];
  if (shared && odd.length) out.push(`A model only draws cubes, but this one mentions ${odd.slice(0, 4).join(', ')}.`);
  if (shared) {
    if (!card) out.push('It has no card at the top.');
    else { if (!card.by) out.push('It does not say who made it.'); if (card.license !== LICENSE) out.push(`Its license has to be ${LICENSE}.`); }
    if (!picture) out.push('It has no picture.'); else if (picture.length > MAX_PICTURE) out.push('Its picture is too big.');
  }
  return out;
}
