// node scripts/pack.mjs <file.glb> <model path> [version] [name] [label]: a .glb the page made (library models are built in its locked box) goes into out/ like an exported one.
import { readFileSync } from 'node:fs';
import { fileFor } from '../src/core/index.js';
import { compress, drop, readManifest, saveManifest, write } from './lib/pack.mjs';
const [from, path, id = '', name = '', label = ''] = process.argv.slice(2), file = fileFor(path, { id }), raw = readFileSync(from), glb = await compress(raw), manifest = readManifest();
const json = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)).toString('utf8')), triangles = json.meshes.reduce((s, m) => s + m.primitives.reduce((n, p) => n + (p.indices != null ? json.accessors[p.indices].count / 3 : 0), 0), 0);
drop(manifest, e => e.file === file); write(file, glb); manifest.models.push({ model: path, file, name: name || path, version: id ? label || id : null, triangles, bytes: glb.byteLength }); saveManifest(manifest);
console.log(`${file}  ${(glb.byteLength / 1024).toFixed(0)} KB`);
