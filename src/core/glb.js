// PIECES -> A .glb FILE (the 3D format the game loads with three.js GLTFLoader). Small and dependency-free.
//   toGlb({ name, meshes: [{ name, groups }], nodes: [{ name, mesh, t: [x, y, z], rot, extras }] }) -> Uint8Array
// One root node (the model) holding one node per piece; pieces that are the same model share one mesh.
// Each mesh has one primitive per look (matte / metal / glass / each glow colour); vertex colours (COLOR_0) carry the
// colour and corner shading, and a small repeating grey noise texture gives the pixel-art grain.
import { linear } from './palette.js';
import { GRAIN_TEX } from './mesh.js';
import { pattern, HUE, grime, WEATHER } from './patterns.js';
import { greyPng } from './png.js';

const srgb = (l) => (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);

// the grain texture for one pattern and amount of grain (patterns.js): each texel one of 5 brightness steps, scaled
// so the brightest is 1 (the vertex colours are raised by 1 + grain to make up for it)
const grainPngs = new Map();
function grainPng(name, g, w = 1) {
  const key = `${name}:${g}:${w}`;
  if (!grainPngs.has(key)) {
    const steps = pattern(name), hue = HUE[name], n = GRAIN_TEX * GRAIN_TEX, dirt = grime();
    const shadeOf = (s) => (1 + g * s) / (1 + g);
    let i = 0;                                                            // (the texel shade() is working on)
    const shade = (s) => shadeOf(s) * (1 - WEATHER.grime * w * dirt[i]);      // weathered: grime blotches darken it
    if (!hue) {
      const px = new Uint8Array(n);
      for (i = 0; i < n; i++) px[i] = Math.round(255 * srgb(shade(steps[i])));
      grainPngs.set(key, greyPng(GRAIN_TEX, GRAIN_TEX, px));
    } else {
      // RGB: the same shades, with green and blue pulled down in the dark steps (warmer) and blue in the light ones
      const px = new Uint8Array(n * 3), [hg, hb] = hue;
      for (i = 0; i < n; i++) {
        const s = steps[i], l = shade(s), dark = Math.max(0, -s), light = Math.max(0, s);
        const rgb = [l, l * (1 - hg * dark), l * (1 - hb * dark - hb * 0.4 * light)];
        for (let k = 0; k < 3; k++) px[i * 3 + k] = Math.round(255 * srgb(rgb[k]));
      }
      grainPngs.set(key, greyPng(GRAIN_TEX, GRAIN_TEX, px, 3));
    }
  }
  return grainPngs.get(key);
}

function materialFor(look, texture) {
  const tex = look.grain > 0 && look.pattern !== 'bricks' ? { baseColorTexture: { index: texture(look) } } : {};
  if (look.slot) {                                         // a paint slot: the colour is the material's, so it can be changed
    const c = linear(look.color).map(x => Math.round(Math.min(look.pattern === 'bricks' ? 9 : 1, x * (1 + (look.grain || 0))) * 1e5) / 1e5), metal = look.kind === 'metal', gloss = look.kind === 'gloss';
    return { name: `paint_${look.slot}`, extras: { paint: look.slot, color: look.color, ...(look.pattern === 'bricks' ? { gain: 1 + look.grain } : {}) }, pbrMetallicRoughness: { baseColorFactor: [...c, 1], metallicFactor: gloss ? (look.pattern === 'bricks' ? 0.04 : 0.15) : metal ? 0.35 : 0, roughnessFactor: gloss ? (look.pattern === 'bricks' ? 0.58 : 0.3) : metal ? 0.45 : 0.92, ...tex } };
  }
  const grainName = look.grain ? `_${look.pattern}${look.grain}${(look.grime ?? 1) === 1 ? '' : `_w${look.grime}`}` : '';
  if (look.kind === 'gloss') return { name: 'gloss_bricks', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0.04, roughnessFactor: 0.58 } };   // (bricks.js: shiny blocks)
  if (look.kind === 'metal') return { name: `metal${grainName}`, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0.35, roughnessFactor: 0.45, ...tex } };
  if (look.kind === 'glass') return { name: `glass${grainName}`, alphaMode: 'BLEND', doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, look.opacity], metallicFactor: 0.1, roughnessFactor: 0.12, ...tex } };
  if (look.kind === 'beam') return {                       // a beam of light: see-through, glowing in its colour
    name: `beam_${look.key.slice(5)}`, alphaMode: 'BLEND', doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [0, 0, 0, look.opacity], metallicFactor: 0, roughnessFactor: 1 },
    emissiveFactor: linear(look.color), extensions: { KHR_materials_emissive_strength: { emissiveStrength: look.strength } },
  };
  if (look.kind === 'glow') return {
    name: `glow_${look.key.slice(5)}`, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.6 },
    emissiveFactor: linear(look.color), extensions: { KHR_materials_emissive_strength: { emissiveStrength: look.strength } },
  };
  return { name: `matte${grainName}`, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.92, ...tex } };
}

export function toGlb({ name = 'model', meshes, nodes, extras = null }) {
  const chunks = [], bufferViews = [], accessors = [], materials = [], textures = [], images = [];
  let offset = 0, glow = false, bricks = false;
  const addView = (typed, target) => {
    const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength);
    const pad = (4 - (bytes.byteLength % 4)) % 4;
    chunks.push(bytes); if (pad) chunks.push(new Uint8Array(pad));
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.byteLength, ...(target ? { target } : {}) });
    offset += bytes.byteLength + pad;
    return bufferViews.length - 1;
  };
  const texOf = new Map(), texture = (look) => {
    const key = `${look.pattern}:${look.grain}:${look.grime ?? 1}`;
    if (!texOf.has(key)) {
      const image = images.push({ name: `${look.pattern}${look.grain}`, mimeType: 'image/png', bufferView: addView(grainPng(look.pattern, look.grain, look.grime ?? 1)) }) - 1;
      texOf.set(key, textures.push({ sampler: 0, source: image }) - 1);
    }
    return texOf.get(key);
  };
  const matOf = new Map(), matIndex = (look) => {
    if (!matOf.has(look.key)) { matOf.set(look.key, materials.push(materialFor(look, texture)) - 1); if (look.pattern === 'bricks' || look.kind === 'gloss') bricks = true; if (look.kind === 'glow' || look.kind === 'beam') glow = true; }
    return matOf.get(look.key);
  };

  const gltfMeshes = meshes.map(mesh => {
    const primitives = [];
    for (const g of mesh.groups) {
      const nv = g.positions.length / 3;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < g.positions.length; i += 3) for (let k = 0; k < 3; k++) {
        const x = g.positions[i + k]; if (x < min[k]) min[k] = x; if (x > max[k]) max[k] = x;
      }
      const attributes = {
        POSITION: accessors.push({ bufferView: addView(g.positions, 34962), componentType: 5126, count: nv, type: 'VEC3', min, max }) - 1,
        NORMAL: accessors.push({ bufferView: addView(g.normals, 34962), componentType: 5126, count: nv, type: 'VEC3' }) - 1,
        COLOR_0: accessors.push({ bufferView: addView(g.colors, 34962), componentType: 5126, count: nv, type: 'VEC3' }) - 1,
      };
      if (g.uvs) attributes.TEXCOORD_0 = accessors.push({ bufferView: addView(g.uvs, 34962), componentType: 5126, count: nv, type: 'VEC2' }) - 1;
      const small = nv < 65536, idx = small ? Uint16Array.from(g.indices) : g.indices;
      const indices = accessors.push({ bufferView: addView(idx, 34963), componentType: small ? 5123 : 5125, count: idx.length, type: 'SCALAR' }) - 1;
      primitives.push({ attributes, indices, material: matIndex(g.look) });
    }
    return { name: mesh.name, primitives };
  });

  // root node 0 = the model; then one node per piece
  const used = gltfMeshes.map(m => m.primitives.length > 0);
  const lights = [], lightOf = new Map();                 // KHR_lights_punctual: one definition per kind of light
  const lightIndex = (L) => {
    const key = `${L.color}|${L.intensity}|${L.range}`;
    if (!lightOf.has(key)) lightOf.set(key, lights.push({ type: 'point', color: linear(L.color).map(x => Math.round(x * 1000) / 1000), intensity: L.intensity, range: L.range }) - 1);
    return lightOf.get(key);
  };
  // a piece with an animation (n.anim, from v.add(..., { anim })) becomes three nodes: an anchor (its place, turn and
  // extras, so the preview and the game move it as usual), under it the moving node (at the pivot) and the mesh (offset
  // back from the pivot). Each animated piece gets its own looping glTF animation (named after the node), so clips of
  // different lengths loop on their own.
  const all = [], top = [], animations = [];
  const floats = (a) => accessors.push({ bufferView: addView(Float32Array.from(a)), componentType: 5126, count: a.length, type: 'SCALAR', min: [Math.min(...a)], max: [Math.max(...a)] }) - 1;
  const vecs = (a, type) => accessors.push({ bufferView: addView(Float32Array.from(a.flat())), componentType: 5126, count: a.length, type }) - 1;
  const quat = (axis, deg) => { const h = deg * Math.PI / 360, s = Math.sin(h); return [axis === 'x' ? s : 0, axis === 'y' ? s : 0, axis === 'z' ? s : 0, Math.cos(h)]; };
  // JOINTS (n.joints, outermost first: v.add's joint): parts the game turns itself (a scooter's steering, its wheels).
  // Each becomes two nodes: <name>_mount (its place and tilt) and <name> (no turn at rest, extras.joint), holding what
  // turns with it: node.rotation[axis] = angle is all the game does. One inside another (the front wheel in the steering)
  // turns with both.
  const turnX = (deg) => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
  const turnY = (r) => [0, Math.sin(r * Math.PI / 4), 0, Math.cos(r * Math.PI / 4)];
  const mul = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g];
  const inv = ([x, y, z, w]) => [-x, -y, -z, w];
  const spin = (q, [x, y, z]) => mul(mul(q, [x, y, z, 0]), inv(q)).slice(0, 3);
  const local = (P, q, t) => (P ? { q: mul(inv(P.q), q), t: spin(inv(P.q), t.map((x, k) => x - P.t[k])) } : { q, t });
  const put = (node, { q, t }) => {                        // (tiny rounding errors off)
    const r6 = (x) => Math.round(x * 1e6) / 1e6 + 0, r9 = (x) => Math.round(x * 1e9) / 1e9 + 0;
    if (t.some(x => r6(x))) node.translation = t.map(r6);
    if (q.slice(0, 3).some(x => r9(x))) node.rotation = q.map(r9);
  };
  const jointOf = new Map();
  const jointNode = (list, extras) => {                    // the node the last joint of the list turns, made once
    let P = null;
    for (const j of list) {
      let e = jointOf.get(j);
      if (!e) {
        const q = mul(turnY(j.rot), turnX(j.tilt || 0)), turnNode = { name: j.name, extras: { joint: { name: j.name, axis: j.axis, limit: j.limit || null, ...(j.radius ? { radius: j.radius } : {}) } }, children: [] };
        const mount = { name: `${j.name}_mount`, ...(P || !extras ? {} : { extras }), children: [all.push(turnNode) - 1] };
        put(mount, local(P, q, j.t));
        const at = all.push(mount) - 1;
        if (P) P.node.children.push(at); else top.push(at);
        e = { q, t: j.t, node: turnNode }; jointOf.set(j, e);
      }
      P = e;
    }
    return P;
  };
  for (const n of nodes) {
    if (!(n.light || n.slot || used[n.mesh])) continue;
    const node = n.slot ? { name: n.name } : n.light ? { name: n.name, extensions: { KHR_lights_punctual: { light: lightIndex(n.light) } } } : { name: n.name, mesh: n.mesh };
    if (n.extras) node.extras = n.extras;
    if (n.t.some(x => x !== 0)) node.translation = n.t.map(x => Math.round(x * 1e6) / 1e6);
    const r = ((n.rot % 4) + 4) % 4;
    if (r) { const a = r * Math.PI / 4; node.rotation = [0, Math.round(Math.sin(a) * 1e9) / 1e9, 0, Math.round(Math.cos(a) * 1e9) / 1e9]; }
    // STATES (v.add's state): a node <part>_<level> round this one, scale 0 unless it is level 0
    const S = n.state, held = (i) => (S ? all.push({ name: `${S.part}_${S.level}`, extras: { state: { part: S.part, level: S.level } }, ...(S.level ? { scale: [0, 0, 0] } : {}), children: [i] }) - 1 : i);
    if (n.joints?.length) {
      const P = jointNode(n.joints, n.jointExtras);
      delete node.translation; delete node.rotation; put(node, local(P, turnY(r), n.t));
      P.node.children.push(held(all.push(node) - 1));
    } else top.push(held(all.push(node) - 1));
    const A = n.anim;
    if (!A || n.light || n.slot) continue;
    // A = { period (s), spin: 'y' (one turn a period), axis + keys [{ t (0..1), s (scale: n or [x, y, z]), p (move, cm),
    //       a (degrees about axis) }], step (jump between keys), pivot [x, y, z] cm }; all in the piece's own frame
    const fx = n.mirror ? -1 : 1, base = n.mid || [0, 0, 0], piv = (A.pivot || [0, 0, 0]).map((x, k) => base[k] + (k === 0 ? fx * x : x) / 100);
    const mover = { name: `${n.name}_anim`, children: [] }, mesh = { name: n.name, mesh: n.mesh };
    delete node.mesh; node.children = [];
    if (piv.some(x => x)) { mover.translation = piv; mesh.translation = piv.map(x => -x); }
    node.children.push(all.push(mover) - 1); mover.children.push(all.push(mesh) - 1);
    const me = all.length - 2, P = A.period || 1, keys = A.keys || [], channels = [], samplers = [];
    const track = (path, times, values, type, interp) => {
      samplers.push({ input: floats(times), output: vecs(values, type), interpolation: interp });
      channels.push({ sampler: samplers.length - 1, target: { node: me, path } });
    };
    const interp = A.step ? 'STEP' : 'LINEAR', ts = keys.map(k => k.t * P);
    if (A.spin) { const st = [0, 0.25, 0.5, 0.75, 1]; track('rotation', st.map(t => t * P), st.map(t => quat(A.spin, fx * 360 * t)), 'VEC4', 'LINEAR'); }
    else if (keys.some(k => k.a != null)) track('rotation', ts, keys.map(k => quat(A.axis || 'y', fx * (k.a || 0))), 'VEC4', interp);
    if (keys.some(k => k.p)) track('translation', ts, keys.map(k => (k.p || [0, 0, 0]).map((x, i) => (i === 0 ? fx * x : x) / 100 + piv[i])), 'VEC3', interp);
    if (keys.some(k => k.s != null)) track('scale', ts, keys.map(k => { const v = k.s ?? 1; return Array.isArray(v) ? v : [v, v, v]; }), 'VEC3', interp);
    if (channels.length) animations.push({ name: n.name, channels, samplers });
  }
  const json = {
    asset: { version: '2.0', generator: 'Voxel Forge' },
    scene: 0, scenes: [{ name, nodes: [0] }],
    nodes: [{ name, ...(top.length ? { children: top.map(i => i + 1) } : {}), ...(extras ? { extras } : {}) }, ...all.map(o => (o.children ? { ...o, children: o.children.map(i => i + 1) } : o))],
    ...(animations.length ? { animations: animations.map(a => ({ ...a, channels: a.channels.map(c => ({ ...c, target: { ...c.target, node: c.target.node + 1 } })) })) } : {}),
    meshes: gltfMeshes, materials, accessors, bufferViews,
    ...(textures.length ? { textures, images, samplers: [{ magFilter: 9728, minFilter: 9987, wrapS: 10497, wrapT: 10497 }] } : {}),
    buffers: offset ? [{ byteLength: offset }] : [],
    ...(glow || lights.length ? { extensionsUsed: [...(glow ? ['KHR_materials_emissive_strength'] : []), ...(lights.length ? ['KHR_lights_punctual'] : [])] } : {}),
    ...(lights.length ? { extensions: { KHR_lights_punctual: { lights } } } : {}),
  };
  if (bricks) for (const m of materials) m.doubleSided = true;      // (cars: a cut edge never lets you look through a block)
  for (const k of ['meshes', 'materials', 'accessors', 'bufferViews', 'buffers']) if (!json[k].length) delete json[k];

  let jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jpad = (4 - (jsonBytes.length % 4)) % 4;
  if (jpad) { const t = new Uint8Array(jsonBytes.length + jpad).fill(0x20); t.set(jsonBytes); jsonBytes = t; }
  const binLen = offset, total = 12 + 8 + jsonBytes.length + (binLen ? 8 + binLen : 0);
  const out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jsonBytes.length, true); dv.setUint32(16, 0x4E4F534A, true); out.set(jsonBytes, 20);
  if (binLen) {
    let p = 20 + jsonBytes.length;
    dv.setUint32(p, binLen, true); dv.setUint32(p + 4, 0x004E4942, true); p += 8;
    for (const c of chunks) { out.set(c, p); p += c.byteLength; }
  }
  return out;
}
