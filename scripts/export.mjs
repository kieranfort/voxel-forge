// npm run export                  builds every model (and every version of it) into out/ as .glb files, plus out/manifest.json (what each file is).
// npm run export -- cars          builds only that folder, or one model: cars/metro_sedan
// The files are meshopt-compressed: three.js reads them with GLTFLoader + MeshoptDecoder, most engines with a glTF importer that knows EXT_meshopt_compression.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import config from '../forge.config.js';
import { render, variantsOf, fileFor, library } from '../src/core/index.js';
import { cubesGlb } from '../src/core/cubesGlb.js';
import { MODELS, loadModels, picked, namesFrom } from './lib/models.mjs';
import { compress, drop, readManifest, saveManifest, write } from './lib/pack.mjs';

const names = namesFrom(process.argv.slice(2));
const files = await loadModels(), all = files.filter(m => m.error || typeof m.def?.build === 'function');          // (lists and helpers without a build() are no models)
// the street's trees and lamps are many in one file; models/street/_show.js names those that belong to this collection (without it they have their own command)
const show = join(MODELS, 'street/_show.js');
if (existsSync(show)) for (const key of (await import(pathToFileURL(show).href)).default) { const make = files.find(m => m.path.startsWith('street/') && typeof m.def?.[key] === 'function')?.def[key]; if (make) all.push({ path: `street/${key}`, street: true, def: { name: key.replace(/_/g, ' '), build: make, variants: [{ id: '', label: 'Near' }, { id: 'far', label: 'Far' }] } }); }
for (const m of all) if (m.def) library.pathOf.set(m.def, m.path);          // (for pieces added in the preview)
library.find = (path) => all.find(m => m.path === path)?.def;
const chosen = all.filter(m => picked(m.path, names));
if (!chosen.length) { console.error(`No model called ${names.join(', ')} (models are named like pawn/guitar: their path in models/).`); process.exit(1); }

// only files the list names are replaced or taken away; library models (built in the page) and anything else in out/ stay
const manifest = readManifest(), here = new Set(all.map(m => m.path)), redo = new Set(chosen.map(m => m.path));
drop(manifest, e => redo.has(e.model) || (!names.length && !here.has(e.model) && !/^(mine|community|street)\//.test(e.model)));

let failed = 0, made = 0;
for (const m of chosen) {
  if (m.error) { failed++; console.error(`x ${m.path}: ${m.error.message}`); continue; }
  for (const variant of variantsOf(m.def)) {
    const file = fileFor(m.path, variant);
    try {
      const { glb: raw, stats } = m.street ? cubesGlb(m.def.build(variant.id === 'far'), m.def.name) : render(m.def, variant, config, m.def.name || m.path, m.layouts);
      const glb = await compress(raw);
      write(file, glb);
      const size = stats.size.map(x => Math.round(x * 100) / 100);
      manifest.models.push({
        model: m.path, file, name: m.def.name || m.path, version: variant.id ? variant.label : null, detail: stats.level?.name || '',
        size, triangles: stats.triangles, pieces: stats.pieces, bytes: glb.byteLength,
      });
      made++;
      console.log(`  ${file.padEnd(34)} ${size.join(' x ').padEnd(17)} m  ${(stats.level?.name || '').padEnd(6)} ${String(stats.triangles).padStart(7)} triangles  ${(glb.byteLength / 1024).toFixed(0).padStart(5)} KB`);
      for (const w of stats.warnings || []) console.log(`    ! ${/access zone|stands in|can.t be reached|open air/.test(w) ? "blocked" : "over budget"}: ${w}`);
    } catch (e) {
      failed++; console.error(`x ${file}: ${e.message}`);
    }
  }
}
saveManifest(manifest, config.detail);
console.log(`\nExported ${made} file(s)${names.length ? ` (${names.join(', ')})` : ''} to out/${failed ? `, ${failed} failed (see above)` : ''}.`);
if (failed) process.exitCode = 1;
