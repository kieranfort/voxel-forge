// THE COMMUNITY WITHOUT A WEBSITE: a public GitHub project full of model files (community/ here is the start of one). Browsing and downloading is reading its
// files, for which nobody needs an account. Sharing is adding a file there, which GitHub turns into a request its owner says yes or no to.
//   index.json { models: [{ file: 'models/campfire.js', picture: 'pictures/campfire.webp', name, by, about, category, tags, license, added }] }
// A folder on this computer works the same way, to try it out. Everything from outside is only text and pictures here, and is checked before the page sees it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, communityOf } from './settings.mjs';
import { MAX_CODE, MAX_PICTURE, cleanCard, readCard, slug, troubles } from '../core/card.js';

const FILE = /^models\/[\w-]{1,80}\.js$/, PICTURE = /^pictures\/[\w-]{1,80}\.webp$/;
let kept = null;                                             // { key, at, list }
async function get(path, most) {
  const c = communityOf(); if (!c) throw new Error('No community is connected yet.');
  if (c.kind === 'folder') { const f = join(c.folder, path); if (!existsSync(f)) throw new Error('That is not in the community any more.'); const b = readFileSync(f); if (b.length > most) throw new Error('That file is too big.'); return b; }
  let r; try { r = await fetch(`https://raw.githubusercontent.com/${c.repo}/HEAD/${path}`, { signal: AbortSignal.timeout(20000), redirect: 'error' }); } catch { throw new Error('The community could not be reached. Is this computer online?'); }
  if (r.status === 404) throw new Error(path === 'index.json' ? `There is no community at github.com/${c.repo} (or it is private).` : 'That is not in the community any more.'); if (!r.ok) throw new Error('GitHub did not answer properly. Try again in a moment.');
  if (+r.headers.get('content-length') > most * 3) throw new Error('That file is too big.'); const b = Buffer.from(await r.arrayBuffer()); if (b.length > most) throw new Error('That file is too big.'); return b;
}
export const community = {
  async list(again) {
    const c = communityOf(); if (!c) return { on: null, models: [] };
    const key = JSON.stringify(c); if (!again && c.kind === 'github' && kept?.key === key && Date.now() - kept.at < 300000) return kept.list;
    let all; try { all = JSON.parse((await get('index.json', 8e6)).toString('utf8')).models; } catch (e) { if (e instanceof SyntaxError) throw new Error('The list of the community could not be read.'); throw e; }
    const list = { on: c.kind === 'github' ? { kind: 'github', repo: c.repo, url: c.url } : { kind: 'folder' }, models: (Array.isArray(all) ? all : []).slice(0, 20000).filter(m => FILE.test(m?.file)).map(m => ({ file: m.file, picture: PICTURE.test(m.picture) ? m.picture : null, added: /^\d{4}-\d\d-\d\d$/.test(m.added) ? m.added : '', ...cleanCard(m) })) };
    kept = { key, at: Date.now(), list }; return list;
  },
  async model(file) { if (!FILE.test(file || '')) throw new Error('Bad file name.'); const text = (await get(file, MAX_CODE + MAX_PICTURE + 4000)).toString('utf8'), bad = troubles(text); if (bad.length) throw new Error(`This model does not keep to the community's rules, so it is not opened. ${bad[0]}`); return text; },
  async picture(file) { if (!PICTURE.test(file || '')) throw new Error('Bad file name.'); const b = await get(file, 200e3); if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') throw new Error('That is not a picture.'); return b; },
  // a folder: it goes straight in. GitHub: the file is put in shared/, and the page opens GitHub's own upload page, where somebody drops it in and presses Propose changes
  async share({ text }) {
    const c = communityOf(); if (!c) throw new Error('No community is connected yet.'); const bad = troubles(String(text || '')); if (bad.length) throw new Error(bad.join(' '));
    const { card } = readCard(text), name = `${slug(card.name)}-${slug(card.by)}`.slice(0, 80), file = `${name}.js`;
    if (c.kind === 'folder') { if (existsSync(join(c.folder, 'models', file))) throw new Error('You already shared a model with this name. Give it another name.'); mkdirSync(join(c.folder, 'models'), { recursive: true }); writeFileSync(join(c.folder, 'models', file), text); const r = spawnSync(process.execPath, ['scripts/index.mjs'], { cwd: c.folder }); if (r.status) throw new Error('The model was added, but the list could not be made again.'); return { done: true, file: `models/${file}` }; }
    const dir = join(ROOT, 'shared'); mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, file), text); return { done: false, saved: join(dir, file), name: file, open: `${c.url}/upload/HEAD/models` };
  },
};
