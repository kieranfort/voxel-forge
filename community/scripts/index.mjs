// node scripts/index.mjs          checks every model and writes index.json and pictures/ (GitHub does this by itself after every change)
// node scripts/index.mjs --check  only checks
// Nothing here ever runs a model: a model is only read as text. It runs on people's own computers, in the tool's locked box.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cleanCard, readCard, troubles } from './card.js';
const only = process.argv.includes('--check'), old = existsSync('index.json') ? JSON.parse(readFileSync('index.json', 'utf8')).models : [], models = [], keep = new Set(), bad = [];
for (const f of readdirSync('models').sort()) {
  if (f.startsWith('.')) continue; if (!/^[\w-]{1,80}\.js$/.test(f)) { bad.push(`models/${f}: only small .js files with plain names belong here.`); continue; }
  const text = readFileSync(`models/${f}`, 'utf8'), wrong = troubles(text), { card, picture } = readCard(text), bytes = picture && Buffer.from(picture.split(',')[1], 'base64');
  if (bytes && !(bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP')) wrong.push('Its picture is not a WebP picture.');
  if (wrong.length) { bad.push(...wrong.map(w => `models/${f}: ${w}`)); continue; }
  const pic = `pictures/${f.slice(0, -3)}.webp`, before = old.find(m => m.file === `models/${f}`); keep.add(pic); if (!only) { mkdirSync('pictures', { recursive: true }); writeFileSync(pic, bytes); }
  models.push({ file: `models/${f}`, picture: pic, ...cleanCard(card), added: before?.added || new Date().toISOString().slice(0, 10) });
}
if (bad.length) console.error(`${bad.join('\n')}\n`);
if (!only) { models.sort((a, b) => b.added.localeCompare(a.added) || a.name.localeCompare(b.name)); writeFileSync('index.json', `${JSON.stringify({ models }, null, 1)}\n`); if (existsSync('pictures')) for (const p of readdirSync('pictures')) if (p.endsWith('.webp') && !keep.has(`pictures/${p}`)) rmSync(`pictures/${p}`); }
console.log(`${models.length} models are fine${bad.length ? `, ${bad.length} problems` : ''}.`); process.exit(bad.length && only ? 1 : 0);
