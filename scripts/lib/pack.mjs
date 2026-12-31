// Squeezes a .glb (meshopt, like the game's other models) and keeps out/manifest.json: what each file is, its size and triangles.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { ROOT } from './models.mjs';

export const OUT = join(ROOT, 'out'), MANIFEST = join(OUT, 'manifest.json');
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
export async function compress(glb) {
  const doc = await io.readBinary(glb);
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeColor: 12 }));   // (12-bit colour: no banding in the shadows)
  return io.writeBinary(doc);
}
export const readManifest = () => (existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { generator: 'Voxel Forge', models: [] });
// takes files out of the list and off the disk: only ones the list names, never anything else that lies in out/
export function drop(manifest, gone) { for (const e of manifest.models.filter(gone)) if (/^[\w\-./]+$/.test(e.file) && !e.file.includes('..')) rmSync(join(OUT, e.file), { force: true }); manifest.models = manifest.models.filter(e => !gone(e)); }
export function write(file, glb) { mkdirSync(dirname(join(OUT, file)), { recursive: true }); writeFileSync(join(OUT, file), glb); }
export function saveManifest(manifest, detail) { manifest.made = new Date().toISOString(); if (detail) manifest.detail = detail; manifest.models.sort((a, b) => a.file.localeCompare(b.file)); mkdirSync(OUT, { recursive: true }); writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2)); }
