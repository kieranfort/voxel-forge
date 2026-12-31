// THE PAGE'S OWN LITTLE SERVER (npm run dev, on this computer only): saves layouts, requests, pictures and library models, runs the export, talks to the AI
// company somebody has a key for, and fetches the community. It never runs a model from the library or the community: those are only text here.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, watch, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { ROOT, ai, change, changeAi, communityOf, game, settings } from './settings.mjs';
import { listModels, make } from './ai.mjs';
import { community } from './community.mjs';
import { MAX_CODE, MAX_PICTURE } from '../core/card.js';
import { history } from './history.mjs';

function run(script, args = []) {
  return new Promise((done) => {
    const p = spawn(process.execPath, ['--max-old-space-size=8192', script, ...args], { cwd: ROOT });
    let log = '';
    p.stdout.on('data', (d) => { log += d; }); p.stderr.on('data', (d) => { log += d; });
    p.on('close', (code) => done({ ok: code === 0, log }));
  });
}
const bytes = (req, most) => new Promise((ok, bad) => { const all = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > most) { bad(new Error('That is too big.')); req.destroy(); } else all.push(d); }); req.on('end', () => ok(Buffer.concat(all))); req.on('error', bad); });
const body = async (req, most = 12e6) => { const b = await bytes(req, most); try { return JSON.parse(b.toString('utf8') || '{}'); } catch { return {}; } };
const send = (res, obj, status = 200) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(obj)); };
const NAME = /^[\w\-]+(\/[\w\-]+)*$/, LIB = /^(mine|community)\/[\w\-]{1,60}$/;

// REQUESTS: one line each in requests.md, "- [ ] new: ..." or "- [ ] change pawn/guitar: ...". The AI app ticks them off.
const FILE = 'requests.md';
const HEAD = `# Model requests

Added from the page (or type them here yourself). To get them made, open an AI app that can work with files (Claude Code,
Codex, Cursor, Gemini CLI ...) in this folder and say "do the model requests". AGENTS.md tells it how.

`;
const LINE = /^- \[( |x)\] (new|change ([^:]+)): (.*?)(?: \((\d{4}-\d\d-\d\d)\))?$/i;
const readRequests = () => (existsSync(FILE) ? readFileSync(FILE, 'utf8') : HEAD).split('\n');
function listRequests() {
  const items = [];
  readRequests().forEach((l, line) => {
    const m = l.match(LINE);
    if (m) items.push({ line, done: m[1].toLowerCase() === 'x', model: m[3]?.trim() || null, text: m[4], date: m[5] || null });
  });
  return { open: items.filter(i => !i.done), done: items.filter(i => i.done).length };
}


// THE LIBRARY: models somebody made with the AI or downloaded, one file each (library/mine, library/community). Only ever run in the locked box.
const libFile = (path) => join(ROOT, 'library', `${path}.js`);
const library = () => ['mine', 'community'].flatMap(kind => { const dir = join(ROOT, 'library', kind); return existsSync(dir) ? readdirSync(dir).filter(f => /^[\w\-]+\.js$/.test(f)).map(f => ({ path: `${kind}/${f.slice(0, -3)}`, text: readFileSync(join(dir, f), 'utf8') })) : []; });
// what the page may know: that there is a key, never the key
export function state() {
  const s = settings(), a = ai(), g = game();
  return { edition: s.edition, game: g && { folder: g.folder, sub: g.sub, ok: g.ok, note: s.gameNote || '' }, gameText: s.game, gameModels: s.gameModels, community: communityOf(s.community), communityText: s.community, style: s.style || null,
    ai: { way: a.way, look: a.look === true, provider: a.provider, models: a.models, url: a.url, keys: Object.keys(a.keys) } };
}

export const forgeApi = {
  name: 'forge-api',
  configureServer(server) {
    // a model file added or deleted: rebuild the page's list of models (Vite can miss these for import.meta.glob)
    const relist = (file) => {
      if (!/[\\/]models[\\/].*\.js$/.test(file)) return;
      server.moduleGraph.invalidateAll();
      server.ws.send({ type: 'full-reload' });
    };
    server.watcher.on('add', relist);
    server.watcher.on('unlink', relist);
    // a file an AI app writes into the library shows up on the page by itself
    const past = history(ROOT); past.start();
    let soon = 0; for (const kind of ['mine', 'community']) { const dir = join(ROOT, 'library', kind); mkdirSync(dir, { recursive: true }); const w = watch(dir, () => { clearTimeout(soon); soon = setTimeout(() => { past.start(); server.ws.send({ type: 'custom', event: 'forge:library' }); }, 250); }); server.httpServer?.on('close', () => w.close()); }
    // ONLY THIS PAGE MAY ASK: another website open in the same browser could otherwise send things here
    server.middlewares.use('/forge', (req, res, next) => {
      const host = req.headers.host || '', origin = req.headers.origin, from = req.headers['sec-fetch-site'];
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) || (origin && origin !== `http://${host}`) || (from && !['same-origin', 'none'].includes(from))) return send(res, { error: 'Only the page itself may ask this.' }, 403);
      next();
    });
    const on = (url, method, fn) => server.middlewares.use(url, async (req, res, next) => {
      const u = new URL(req.url, 'http://x'); if (u.pathname !== '/' && u.pathname !== '') return next();
      if (req.method !== method) return next();
      try { const out = await fn(req, u.searchParams, res); if (out !== undefined) send(res, out); } catch (e) { if (!res.headersSent) send(res, { error: String(e.message || e).slice(0, 400) }, 400); else res.end(); }
    });
    on('/forge/state', 'GET', () => state());
    on('/forge/settings', 'POST', async (req) => { change(await body(req)); return state(); });
    on('/forge/ai', 'POST', async (req) => { changeAi(await body(req)); return state(); });
    on('/forge/ai/models', 'GET', () => listModels());
    on('/forge/ai/make', 'POST', async (req, q, res) => { await make(await body(req), req, res); });

    for (const [url, script] of [['/forge/export', 'scripts/export.mjs'], ['/forge/bring', 'scripts/bring.mjs']]) on(url, 'POST', (req, q) => {
      const model = q.get('model'); if (model && !NAME.test(model)) throw new Error('Bad model name.');
      return run(script, model ? [model] : []);
    });
    // a finished .glb from the page (library models are built in the locked box, never here): squeezed and put with the exports
    on('/forge/made', 'POST', async (req, q) => {
      const path = q.get('model'), version = q.get('version') || ''; if (!NAME.test(path || '') || !/^[\w\-]*$/.test(version)) throw new Error('Bad model name.');
      const glb = await bytes(req, 160e6), tmp = join(tmpdir(), `forge-${process.pid}-${Date.now()}.glb`); if (glb.length < 28 || glb.readUInt32LE(0) !== 0x46546c67) throw new Error('That is not a .glb.');
      writeFileSync(tmp, glb); try { return await run('scripts/pack.mjs', [tmp, path, version, String(q.get('name') || '').slice(0, 60), String(q.get('label') || '').slice(0, 40)]); } finally { rmSync(tmp, { force: true }); }
    });

    on('/forge/library', 'GET', () => library());
    on('/forge/library', 'POST', async (req) => {
      const b = await body(req), text = String(b.text || ''); if (!LIB.test(b.path || '')) throw new Error('Bad model name.'); if (!text.trim() || text.length > MAX_CODE + MAX_PICTURE + 4000) throw new Error('That model file is empty or too long.');
      let path = b.path; if (b.fresh) for (let n = 2; existsSync(libFile(path)); n++) path = `${b.path}_${n}`;
      mkdirSync(dirname(libFile(path)), { recursive: true }); past.look(path); writeFileSync(libFile(path), text); past.look(path); return { path };
    });
    on('/forge/history', 'GET', (req, q) => (q.get('at') ? { text: past.text(q.get('model'), q.get('at')) } : { list: past.list(q.get('model')) }));
    // (taken away, not deleted: it moves to library/removed, where it can be fetched back)
    on('/forge/library/remove', 'POST', async (req) => {
      const { path } = await body(req); if (!LIB.test(path || '') || !existsSync(libFile(path))) throw new Error('That model is not here.');
      const to = join(ROOT, 'library/removed', `${path.replace('/', '-')}-${Date.now()}.js`); mkdirSync(dirname(to), { recursive: true }); renameSync(libFile(path), to); return { ok: true };
    });
    // THE FORMS SOMEBODY KEPT (a worn van, a winter house): only the recipe, never a copy of the model. library/forms.json: { path: [{ name, recipe }] }
    const FORMS = join(ROOT, 'library/forms.json'), forms = () => (existsSync(FORMS) ? JSON.parse(readFileSync(FORMS, 'utf8')) : {});
    on('/forge/forms', 'GET', () => forms());
    on('/forge/forms', 'POST', async (req) => {
      const { path, list } = await body(req); if (!NAME.test(path || '') || !Array.isArray(list) || list.length > 60) throw new Error('That can not be kept.'); const clean = list.map(f => ({ name: String(f?.name || 'Version').slice(0, 40), recipe: f?.recipe && typeof f.recipe === 'object' ? f.recipe : {} })); if (JSON.stringify(clean).length > 900e3) throw new Error('That is too much to keep: fewer cubes changed by hand.');
      const all = forms(); if (clean.length) all[path] = clean; else delete all[path]; mkdirSync(dirname(FORMS), { recursive: true }); writeFileSync(FORMS, JSON.stringify(all, null, 1)); return all;
    });
    // PICTURES for the gallery, drawn by the page once: pictures/<path>.webp, and in index.json which text of the model each one shows
    on('/forge/picture', 'POST', async (req, q) => {
      const path = q.get('model'), hash = q.get('hash') || ''; if (!NAME.test(path || '') || !/^\w{1,30}$/.test(hash)) throw new Error('Bad model name.');
      if (q.get('sides') === '1') { const b = await bytes(req, 900e3), file = join(ROOT, 'pictures', `${path}.sides.jpg`); if (!path.startsWith('mine/') || b[0] !== 0xff || b[1] !== 0xd8) throw new Error('That is not a picture.'); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, b); return { ok: true }; }      // (all sides of a model of theirs: for their AI app)
      const turn = q.get('turn') === '1', b = await bytes(req, turn ? 3e6 : 400e3); if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') throw new Error('That is not a picture.');
      const file = join(ROOT, 'pictures', `${path}${turn ? '.turn' : ''}.webp`), index = join(ROOT, 'pictures/index.json'); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, b); if (turn) return { ok: true };      // (the still one comes last and makes both count)
      const all = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {}; all[path] = hash; writeFileSync(index, JSON.stringify(all, Object.keys(all).sort(), 1)); return { ok: true };
    });
    on('/forge/pictures', 'GET', () => { const f = join(ROOT, 'pictures/index.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}; });

    on('/forge/community', 'GET', (req, q) => community.list(q.get('again') === '1'));
    on('/forge/community/model', 'GET', async (req, q) => ({ text: await community.model(q.get('file')) }));
    on('/forge/community/picture', 'GET', async (req, q, res) => { const b = await community.picture(q.get('file')); res.setHeader('content-type', 'image/webp'); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('cache-control', 'max-age=3600'); res.end(b); });
    on('/forge/community/share', 'POST', async (req) => community.share(await body(req)));
    // LAYOUTS: pieces moved in the preview, saved next to the model as <model>.layout.json
    //   { variantId or 'default': { pieceId: { x, y, z, rot }, (cm, quarter turns; see v.add's id)
    //       $added: { pieceId: { model: path, opts, x, y, z, rot, mirror } }, $removed: [pieceId, ...] } }
    //   POST { variant, id, x, y, z, rot } moves one piece; { variant, replace: {...} } sets the whole layout (adding,
    //   deleting, undo); { variant, reset: true } clears it.
    server.middlewares.use('/forge/layout', async (req, res) => {
      const u = new URL(req.url, 'http://x'), model = u.searchParams.get('model');
      if (!model || !/^[\w\-/]+$/.test(model) || !existsSync(`models/${model}.js`)) return send(res, { error: 'Bad model name.' }, 400);
      const file = `models/${model}.layout.json`;
      const all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
      if (req.method === 'GET') return send(res, all);
      if (req.method !== 'POST') return send(res, {}, 405);
      const b = await body(req), key = String(b.variant || 'default');
      if (!/^[\w\-]+$/.test(key)) return send(res, { error: 'Bad version name.' }, 400);
      const num = (n) => Math.round(Number(n) * 100) / 100, okId = (id) => /^[\w\-]+$/.test(String(id));
      const pose = (e) => [e.x, e.y, e.z, e.rot].every(n => Number.isFinite(Number(n))) ? { x: num(e.x), y: num(e.y), z: num(e.z), rot: ((Math.round(e.rot) % 4) + 4) % 4 } : null;
      if (b.reset) delete all[key];
      else if (b.replace && typeof b.replace === 'object') {
        const out = {}, r = b.replace;
        for (const [id, e] of Object.entries(r)) if (!id.startsWith('$') && okId(id) && pose(e || {})) out[id] = pose(e);
        for (const [id, e] of Object.entries(r.$added || {})) {
          if (!okId(id) || !e || !/^[\w\-/]+$/.test(String(e.model)) || !existsSync(`models/${e.model}.js`) || !pose(e)) return send(res, { error: `Bad added piece ${id}.` }, 400);
          (out.$added ||= {})[id] = { model: e.model, ...(e.opts && Object.keys(e.opts).length ? { opts: e.opts } : {}), ...pose(e), ...(e.mirror ? { mirror: true } : {}) };
        }
        const gone = [...new Set((r.$removed || []).map(String).filter(okId))];
        if (gone.length) out.$removed = gone;
        if (r.$doors && typeof r.$doors === 'object') {        // (doors edited: { s0: [{ x, z, w, swing }], ... })
          const doors = {};
          for (const [sk, list] of Object.entries(r.$doors)) {
            if (!/^s\d{1,2}$/.test(sk) || !Array.isArray(list)) continue;
            doors[sk] = list.filter(d => d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.z))).slice(0, 200)
              .map(d => ({ x: num(d.x), z: num(d.z), w: Math.max(80, Math.min(240, num(d.w) || 120)), ...(d.swing === false ? { swing: false } : {}) }));
          }
          out.$doors = doors;
        }
        if (Object.keys(out).length) all[key] = out; else delete all[key];
      } else if (all[key]?.$added?.[b.id] && pose(b)) Object.assign(all[key].$added[b.id], pose(b));   // (moving an added piece)
      else {
        const id = String(b.id || '');
        if (!/^[\w\-]+$/.test(id) || ![b.x, b.y, b.z, b.rot].every(n => Number.isFinite(Number(n)))) return send(res, { error: 'Bad piece.' }, 400);
        (all[key] ||= {})[id] = { x: num(b.x), y: num(b.y), z: num(b.z), rot: ((Math.round(b.rot) % 4) + 4) % 4 };
      }
      if (Object.keys(all).length) writeFileSync(file, JSON.stringify(all, null, 2) + '\n');
      else if (existsSync(file)) rmSync(file);
      send(res, all);
    });
    server.middlewares.use('/forge/requests', async (req, res) => {
      if (req.method === 'GET') return send(res, listRequests());
      if (req.method !== 'POST') return send(res, {}, 405);
      const b = await body(req), lines = readRequests();
      if (req.url.startsWith('/remove')) {
        if (!LINE.test(lines[b.line] || '')) return send(res, { error: 'That request is gone already.' }, 404);
        lines.splice(b.line, 1);
      } else {
        const text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
        const model = b.model && /^[\w\-/]+$/.test(b.model) ? b.model : null;
        if (!text) return send(res, { error: 'Write what you want first.' }, 400);
        while (lines.length && lines[lines.length - 1] === '') lines.pop();
        if (!LINE.test(lines[lines.length - 1] || '')) lines.push('');   // a blank line after the heading text
        lines.push(`- [ ] ${model ? `change ${model}` : 'new'}: ${text} (${new Date().toISOString().slice(0, 10)})`, '');
      }
      writeFileSync(FILE, lines.join('\n'));
      send(res, listRequests());
    });
  },
};
