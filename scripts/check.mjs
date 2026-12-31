// npm run check -- library/mine/lamp.js    builds one model of yours and says how it came out. (Only for files you or your AI app wrote: it runs them without the locked box.)
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import config from '../forge.config.js';
import { ROOT } from './lib/models.mjs';
import { render, variantsOf } from '../src/core/index.js';
import { readCard } from '../src/core/card.js';
import { reading } from '../src/core/inspect.js';
const file = process.argv[2] && resolve(process.argv[2]); if (!file) { console.error('Say which: npm run check -- library/mine/lamp.js'); process.exit(1); }
if (/[\\/]library[\\/]community[\\/]/.test(file)) { console.error('Models from the community are only run on the page, in the locked box.'); process.exit(1); }
try {
  const text = readFileSync(file, 'utf8'); if (!readCard(text).card) console.log('It has no card at the top (docs/MODEL_GUIDE.md).');
  const code = text.replace(/(['"])voxel-forge\/parts\1/g, JSON.stringify(pathToFileURL(resolve(ROOT, 'models/_parts.js')).href)), def = (await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)).default; if (typeof def?.build !== 'function') throw new Error('The file has no "export default { ... }" with a build in it.');
  for (const v of variantsOf(def)) { const s = render(def, v, { ...config, inspect: { kind: readCard(text).card?.category || 'things' } }, def.name, null).stats, faults = [...s.faults, ...reading(readCard(text).code)]; console.log(`${def.name}${v.label ? `, ${v.label}` : ''}: ${s.size.map(x => x.toFixed(2)).join(' x ')} m, ${s.triangles.toLocaleString('en')} triangles${s.warnings.length ? `\n  ${s.warnings.join('\n  ')}` : ''}${faults.length ? `\n  Look at this:\n  - ${faults.map(f => f.tell).join('\n  - ')}` : ''}`); }
} catch (e) { console.error(`It does not build: ${e.message}`); process.exit(1); }
