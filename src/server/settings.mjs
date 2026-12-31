// WHAT BELONGS TO THIS PERSON, never to the tool: forge.local.json in this folder (left out of git) and, for AI keys, a file in the
// home folder that only they can read. Keys are never sent to the page: it only hears that there is one.
import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../../forge.config.js';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const LOCAL = join(ROOT, 'forge.local.json'), KEYS = process.env.FORGE_KEYS || join(homedir(), '.voxel-forge', 'ai.json');
const read = (file, none) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return none; } };
const isDir = (p) => { try { return statSync(p).isDirectory(); } catch { return false; } };

export const settings = () => ({ edition: 'open', game: '', gameModels: 'voxel-forge', port: config.port, community: config.community || '', ...read(LOCAL, {}) });
export function change(next) {
  const all = { ...read(LOCAL, {}) };
  for (const k of ['game', 'gameModels', 'community']) if (typeof next[k] === 'string') all[k] = next[k].trim();
  // the style new models follow: { from, words, colours } (null takes it away)
  if (next.style === null) delete all.style; else if (next.style) all.style = { from: String(next.style.from || '').slice(0, 60), words: String(next.style.words || '').replace(/\s+/g, ' ').trim().slice(0, 400), colours: [next.style.colours].flat().filter(c => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 8) };
  if (all.community && !communityOf(all.community)) throw new Error('Write the community as owner/name (as on GitHub), or leave it empty.');
  if (all.game && !isDir(resolve(ROOT, home(all.game)))) throw new Error(`There is no folder at ${all.game}`);
  if (all.gameModels != null && !inside(resolve(ROOT, home(all.game || '.')), all.gameModels)) throw new Error('The models have to go in a folder inside your game.');
  writeFileSync(LOCAL, JSON.stringify(all, null, 2) + '\n');
  return settings();
}
const home = (p) => p.replace(/^~(?=\/|$)/, homedir());
const inside = (base, sub) => { const at = resolve(base, sub || ''); return !!sub && !isAbsolute(sub) && at.startsWith(base + sep); };

// the game: { folder, target, ok }. FORGE_GAME=/some/folder tries another one
export function game() {
  const s = settings(), from = process.env.FORGE_GAME || s.game; if (!from) return null;
  const folder = resolve(ROOT, home(from));
  return { folder, target: resolve(folder, s.gameModels), sub: s.gameModels, ok: isDir(folder) && inside(folder, s.gameModels) };
}
// the community: a GitHub project (owner/name) or, to try it out, a folder on this computer
export function communityOf(text = settings().community) {
  if (!text) return null;
  if (/^[\w.-]+\/[\w.-]+$/.test(text) && !text.startsWith('.')) return { kind: 'github', repo: text, url: `https://github.com/${text}` };
  const folder = resolve(ROOT, home(text)); return isDir(folder) ? { kind: 'folder', folder } : null;
}

// THE AI: which way somebody uses it, and the keys, one for each company
export const ai = () => ({ way: '', look: false, provider: 'anthropic', models: {}, url: '', keys: {}, ...read(KEYS, {}) });
export function changeAi(next) {
  const all = ai();
  if (['app', 'key', 'chat'].includes(next.way)) all.way = next.way;
  if (typeof next.look === 'boolean') all.look = next.look;
  if (typeof next.provider === 'string' && /^[a-z]+$/.test(next.provider)) all.provider = next.provider;
  if (typeof next.url === 'string' && next.url.trim() !== all.url) { all.url = next.url.trim().replace(/\/+$/, ''); delete all.keys.other; }      // (another address never gets the old address's key)
  if (typeof next.model === 'string') all.models = { ...all.models, [all.provider]: next.model.trim().slice(0, 120) };
  if (next.forget) delete all.keys[all.provider]; else if (typeof next.key === 'string' && next.key.trim()) all.keys = { ...all.keys, [all.provider]: next.key.trim() };
  mkdirSync(join(KEYS, '..'), { recursive: true, mode: 0o700 }); writeFileSync(KEYS, JSON.stringify(all, null, 2), { mode: 0o600 }); if (existsSync(KEYS)) chmodSync(KEYS, 0o600);
  return all;
}
