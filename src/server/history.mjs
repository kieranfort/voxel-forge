// EVERY EARLIER TEXT OF A MODEL of theirs: library/history/<kind>/<name>/<time>.js, written whenever the file is about to become (or has become, by an AI app) something else. Putting one back is a change like any other, so it can be put back too.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
export const MOST = 40;                                     // (of each model; the oldest go)
const PATH = /^(mine|community)\/[\w\-]{1,60}$/, TIME = /^\d{10,16}$/;
export function history(root) {
  const last = new Map(), dir = (p) => { if (!PATH.test(p || '')) throw new Error('Bad model name.'); return join(root, 'library/history', p); }, file = (p) => join(root, 'library', `${p}.js`), read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : null);
  const list = (p) => (existsSync(dir(p)) ? readdirSync(dir(p)).filter(f => /^\d+\.js$/.test(f)).map(f => +f.slice(0, -3)).sort((a, b) => b - a) : []);
  const add = (p, text) => { if (!text?.trim()) return; const all = list(p); if (all[0] && read(join(dir(p), `${all[0]}.js`)) === text) return; mkdirSync(dir(p), { recursive: true }); writeFileSync(join(dir(p), `${Math.max(Date.now(), (all[0] || 0) + 1)}.js`), text); for (const t of all.slice(MOST - 1)) rmSync(join(dir(p), `${t}.js`)); };
  const look = (p) => { const now = read(file(p)); if (now == null) { last.delete(p); return; } const was = last.get(p); if (was != null && was !== now) add(p, was); last.set(p, now); };
  const start = () => { for (const k of ['mine', 'community']) { const d = join(root, 'library', k); if (existsSync(d)) for (const f of readdirSync(d)) if (f.endsWith('.js') && PATH.test(`${k}/${f.slice(0, -3)}`)) look(`${k}/${f.slice(0, -3)}`); } };
  return { list, look, start, text: (p, t) => { if (!TIME.test(String(t))) throw new Error('Bad time.'); const x = read(join(dir(p), `${t}.js`)); if (x == null) throw new Error('That version is gone.'); return x; } };
}
