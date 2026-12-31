// WHAT GOES INTO THE FOLDER FOR A GAME: the detail levels, what the game may bump into, and a few lines that put it together in the engine that was picked. Pure text; nothing is claimed that a .glb can't do by itself:
// no engine changes levels only because they lie in one folder, so each gets its own small helper or a plain explanation.
export const ENGINES = [{ id: 'three', name: 'Three.js' }, { id: 'godot', name: 'Godot' }, { id: 'unity', name: 'Unity' }, { id: 'unreal', name: 'Unreal' }, { id: 'other', name: 'Another one' }];
const n0 = (x) => Math.round(x).toLocaleString('en-US');
//   kit({ name, slug, engine, levels: [{ file, from, to, stats, bytes }], boxes, points, size, packed }) -> [{ name, data }]
export function kit({ name, slug, engine, levels, boxes, points, size, packed }) {
  const out = [], many = levels.length > 1, data = { name, size, levels: levels.map(l => ({ file: l.file, from: l.from, to: l.to, triangles: l.stats.triangles, drawCalls: l.stats.draws })), ...(boxes?.length ? { collision: boxes } : {}), ...(points?.length ? { points } : {}) };
  out.push({ name: `${slug}.json`, data: JSON.stringify(data, null, 2) });
  if (engine === 'three') out.push({ name: `${slug}.js`, data: `// ${name} for three.js: import { load } from './${slug}.js'; scene.add(await load());
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const LEVELS = ${JSON.stringify(levels.map(l => [l.file, l.from]))};      // file, from how many metres
export const COLLISION = ${JSON.stringify((boxes || []).map(({ part, min, max }) => ({ part, min, max })))};
export async function load(base = new URL('.', import.meta.url).href) {
  const loader = new GLTFLoader(), lod = new THREE.LOD(); lod.name = ${JSON.stringify(name)};
  for (const [file, from] of LEVELS) lod.addLevel((await loader.loadAsync(base + file)).scene, from, 0.1);      // (0.1: no flicker right at the border)
  return lod;                                                    // the renderer picks the level by itself
}
` });
  if (engine === 'godot' && many) out.push({ name: `${slug}.gd`, data: `# ${name} for Godot 4: put this script on a Node3D. Keep all files in one folder.
extends Node3D
const LEVELS = [${levels.map(l => `["${l.file}", ${l.from}.0, ${l.to || 0}.0]`).join(', ')}]  # file, from, to (metres; 0 = for ever)

func _ready() -> void:
	var folder: String = get_script().resource_path.get_base_dir()
	for level in LEVELS:
		var part: Node3D = load(folder.path_join(level[0])).instantiate()
		add_child(part)
		for mesh in part.find_children("*", "GeometryInstance3D", true, false):
			mesh.visibility_range_begin = level[1]
			mesh.visibility_range_end = level[2]
			mesh.visibility_range_begin_margin = 1.0 if level[1] > 0.0 else 0.0
			mesh.visibility_range_end_margin = 1.0 if level[2] > 0.0 else 0.0
` });
  const how = {
    three: `Import ${slug}.js and add what load() gives you to your scene. ${many ? 'The levels change by themselves while the camera moves.' : ''}`,
    godot: `${many ? `Copy the folder into your project and put ${slug}.gd on a Node3D: it loads the levels and gives each its distance.` : `Drag ${slug}.glb into your scene.`}${boxes?.length ? ' The collision boxes are inside the first file: Godot makes a static body of them by itself.' : ''}`,
    unity: `Install the package glTFast (com.unity.cloud.gltfast) so that Unity reads .glb files. ${many ? 'Drag all levels into an empty object, all at 0, 0, 0. Add the component LOD Group to it and put each level in its place, the first in LOD 0.' : 'Drag the file into your scene.'}${boxes?.length ? ` For collision add one Box Collider for each box in ${slug}.json (Unity turns left and right round: use minus x).` : ''}`,
    unreal: `Drag ${levels[0].file} into the Content Browser. ${many ? 'Open the static mesh, and under LOD Settings use LOD Import for the other levels, in their order.' : ''}${boxes?.length ? ` For collision add simple boxes in the mesh editor; their places are in ${slug}.json (metres, y is up).` : ''}`,
    other: `Every level is a .glb of its own. Show the one whose distance fits; ${slug}.json has all numbers.`,
  }[engine];
  out.push({ name: 'READ ME.txt', data: `${name}\nMade with Voxel Forge\n\nHow to use it\n${how}\n\n${many ? 'Levels' : 'The file'}\n${levels.map(l => `  ${l.file}   ${n0(l.stats.triangles)} triangles, ${l.stats.draws} draw call${l.stats.draws === 1 ? '' : 's'}, ${n0(l.bytes / 1024)} KB${many ? `, ${l.to ? `from ${l.from} m to ${l.to} m` : `from ${l.from} m on`}` : ''}`).join('\n')}\n\nThe distances suit a person who looks around. Measure in your own game: how fast it runs depends on everything else in it.\nSize: ${size.map(x => x.toFixed(2)).join(' x ')} m. 1 unit is 1 metre, y is up, the front looks along +z.${packed ? '\nThe files use KHR_mesh_quantization (whole numbers, smaller files). If a program can not open them, save again with "Best looking".' : ''}\n` });
  return out;
}
