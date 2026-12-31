// npm run bring                   copies every exported model (out/) into your game (Settings on the page, or forge.local.json: game + gameModels).
// npm run bring -- cars           sends only that folder, or one model: cars/metro_sedan
// Only that one folder of the game is touched, and there only files this tool put in itself (they are named in its manifest.json).
// FORGE_GAME=/some/folder npm run bring tries it on another folder.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { game as gameFolder } from '../src/server/settings.mjs';
import { ROOT, picked, namesFrom } from './lib/models.mjs';

const OUT = join(ROOT, 'out'), to = gameFolder(), names = namesFrom(process.argv.slice(2));
if (!existsSync(join(OUT, 'manifest.json'))) { console.error('Nothing exported yet: run npm run export first.'); process.exit(1); }
if (!to) { console.error('No game folder is set yet: choose it in Settings.'); process.exit(1); }
if (!to.ok) { console.error(`The game folder was not found at ${to.folder}, or the models folder is not inside it.`); process.exit(1); }
const TARGET = to.target, out = JSON.parse(readFileSync(join(OUT, 'manifest.json'), 'utf8')), sending = out.models.filter(e => picked(e.model, names));
if (!sending.length) { console.error(`Nothing exported for ${names.join(', ') || 'any model'}: export it first.`); process.exit(1); }

const list = join(TARGET, 'manifest.json');
let game = { generator: 'Voxel Forge', models: [] };
if (existsSync(list)) { game = JSON.parse(readFileSync(list, 'utf8')); if (game.generator !== 'Voxel Forge') { console.error(`${list} belongs to something else. Choose another folder for the models.`); process.exit(1); } }
// files this tool sent before and that are gone or renamed now
const keep = new Set(sending.map(e => e.file)), mine = (e) => !names.length || picked(e.model, names); let removed = 0;
for (const e of game.models.filter(mine)) if (!keep.has(e.file) && /^[\w\-./]+$/.test(e.file) && !e.file.includes('..') && existsSync(join(TARGET, e.file))) { rmSync(join(TARGET, e.file)); removed++; const d = dirname(join(TARGET, e.file)); if (d !== TARGET && statSync(d).isDirectory() && !readdirSync(d).length) rmSync(d, { recursive: true }); }
game.models = game.models.filter(e => !mine(e)); game.detail = out.detail;
for (const e of sending) { mkdirSync(dirname(join(TARGET, e.file)), { recursive: true }); copyFileSync(join(OUT, e.file), join(TARGET, e.file)); game.models.push(e); }
game.models.sort((a, b) => a.file.localeCompare(b.file)); game.made = new Date().toISOString(); mkdirSync(TARGET, { recursive: true }); writeFileSync(list, JSON.stringify(game, null, 2));
console.log(`Sent ${sending.length} file(s)${names.length ? ` (${names.join(', ')})` : ''} to ${to.sub}${removed ? `, removed ${removed} old one(s)` : ''}.`);
