// Finds every model file in models/ (any folder depth). Files whose name starts with _ are shared helpers, not models.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const MODELS = join(ROOT, 'models');

function walk(dir) {
  const out = [];
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (f.endsWith('.js') && !f.startsWith('_')) out.push(p);
  }
  return out;
}

export async function loadModels() {
  const list = [];
  for (const file of walk(MODELS)) {
    const path = relative(MODELS, file).split(sep).join('/').replace(/\.js$/, '');
    try {
      const mod = await import(pathToFileURL(file).href);
      const lay = file.replace(/\.js$/, '.layout.json');            // pieces moved in the preview
      list.push({ path, def: mod.default, layouts: existsSync(lay) ? JSON.parse(readFileSync(lay, 'utf8')) : null });
    } catch (e) {
      list.push({ path, error: e });
    }
  }
  return list;
}

// which models a command works on: none named = all of them; a name is a model (pawn/guitar) or a folder (pawn)
export const picked = (path, names) => !names.length || names.some(n => path === n || path.startsWith(n.replace(/\/$/, '') + '/'));
export const namesFrom = (argv) => argv.filter(a => !a.startsWith('-')).map(a => a.replace(/^models\//, '').replace(/\.js$/, ''));
