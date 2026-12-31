// Everything the preview page and the export script share (pure JavaScript: runs in the browser and in Node).
//   render(def, variant, config, name, layouts) -> { glb, stats }
//   layouts = the model's <name>.layout.json ({ variantId or 'default': { pieceId: { x, y, z, rot } } }): pieces moved in
//   the preview. Pieces placed with an id carry extras { piece, at, rot, pivot } in the .glb so the preview can move them.
// ACCESS ZONES: a model with `access` (a list, or a function of its opts returning one) needs room kept clear round it
// (a safe's door, an ATM, a doorway, the foot of a staircase). Each zone: { front: cm } or { back: cm } (that deep,
// in front of / behind its footprint), optionally x0, x1 (cm, in the model's own coordinates: only that stretch), y
// (cm above its bottom: where the zone starts) and allow: ['Slot stool'] (model names that may stand in it). A zone
// is 1.9 m high. Every piece the room places at its top level that has zones gets extras.access = [[x0, y0, z0, x1, y1,
// z1], ...] (metres, in the room's coordinates), and a warning names anything else standing in one (flat things under
// 5 cm, like rugs, and the building kit's pieces tagged shell / roof / door don't count).
// A model is its own cubes plus the pieces it placed with v.add() (and theirs, and so on). Each different piece
// becomes one mesh at its own detail level; every place it is used is a node pointing at that mesh.
import { buildModel, library } from './voxels.js';
export { library };
import { meshVoxels } from './mesh.js';
import { meshBricks } from './bricks.js';
import { meshFree } from './free.js';
import { toGlb } from './glb.js';
import { inspect } from './inspect.js';
export { Voxels, buildModel, rng, hash3 } from './voxels.js';
export { meshVoxels } from './mesh.js';
export { toGlb } from './glb.js';
export { PALETTE, material } from './palette.js';

// a model's versions: `variants: [{ id: 't1', label: 'Tier 1', opts: { tier: 1 } }, ...]` (none = one version)
export function variantsOf(def) {
  if (!def?.variants?.length) return [{ id: '', label: 'Default', opts: {} }];
  return def.variants.map(v => ({ id: String(v.id), label: v.label || String(v.id), opts: v.opts || {} }));
}
// where a model lands: models/pawn/counter.js -> pawn/counter.glb (variants: pawn/counter_t2.glb)
export const fileFor = (path, variant) => `${path}${variant.id ? `_${variant.id}` : ''}.glb`;

// the detail level a model is built at (forge.config.js detail.levels)
export function levelOf(def, config) {
  const name = def.detail || config.detail.default, level = config.detail.levels[name];
  if (!level) throw new Error(`Unknown detail level "${name}" (forge.config.js has: ${Object.keys(config.detail.levels).join(', ')}).`);
  return { name, ...level };
}

// BUILDING UPGRADES: a building (a room def) lists what can be bought, `upgrades: [{ id, name, needs: ['other id'] }]`,
// and marks what each one shows or hides: v.add(..., { when: 'office' }) or v.when('office', () => { ... }) (pieces,
// paths, nav starts), '!office' for what only stands until it's bought (the vault's cluttered spot in the shop). A
// building plan's rooms take `upgrade: 'id'` (the room's floor, ceiling and lights, and every door into it: until it
// is bought those doorways are plain wall). Everything goes into one .glb (node extras.when = the conditions; root
// extras.upgrades = the list; extras.pathsWhen beside extras.paths), so the game and the preview just show and hide
// nodes. The checks (zones, paths, the way in) run with everything bought, with nothing, and with each upgrade and
// what it needs; a warning that only happens in one of those says which.
export const passes = (when, owned) => !when || when.every(t => (t[0] === '!' ? !owned.has(t.slice(1)) : owned.has(t)));
export function needsOf(upgrades, id, out = new Set()) {
  if (out.has(id)) return out;
  out.add(id);
  for (const n of upgrades.find(u => u.id === id)?.needs || []) needsOf(upgrades, n, out);
  return out;
}

const ids = new WeakMap(); let nextId = 1;
const idOf = (def) => { if (!ids.has(def)) ids.set(def, nextId++); return ids.get(def); };
const turn = ([x, y, z], r) => { for (let i = 0; i < r; i++) [x, z] = [z, -x]; return [x, y, z]; };   // front (+z) -> +x

export const layoutKey = (variant) => variant.id || 'default';

// THE WAY-IN CHECK: every access zone must be reachable on foot from where people come in (v.navStart: inside the
// front doors, the top of the stairs). Per storey, a 5 cm grid of the floor: every top-level piece that stands
// between ankle and head height is in the way (doorways, swing doors, stools and anything lower are not), grown by a
// person's half-width (22 cm, so a gap needs 44 cm past the walls' trim); then a flood fill from the starts. A zone at least half of
// which nobody can stand in or reach into is reported. (Pieces' boxes, so an L-shaped piece blocks its whole box.)
function reachable(boxes, zones, starts) {
  if (!starts.length) return [];
  const R = 0.22, C = 0.05, out = [], all = [...boxes.values()];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const o of all) { x0 = Math.min(x0, o.b[0]); z0 = Math.min(z0, o.b[2]); x1 = Math.max(x1, o.b[3]); z1 = Math.max(z1, o.b[5]); }
  const nx = Math.ceil((x1 - x0) / C) + 1, nz = Math.ceil((z1 - z0) / C) + 1, N = nx * nz;
  const ix = (x) => Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / C))), iz = (z) => Math.max(0, Math.min(nz - 1, Math.floor((z - z0) / C)));
  const levels = [...new Set(starts.map(s => Math.round(s[1] * 100) / 100))];
  for (const fy of levels) {
    const wall = new Uint8Array(N), reach = new Uint8Array(N);
    for (const o of all) {
      if (o.pass || o.swing || o.b[1] > fy + 1.7 || o.b[4] < fy + 0.12) continue;
      for (let i = ix(o.b[0] - R); i <= ix(o.b[3] + R - 1e-6); i++) for (let j = iz(o.b[2] - R); j <= iz(o.b[5] + R - 1e-6); j++) wall[i * nz + j] = 1;
    }
    const queue = [];
    for (const s of starts.filter(s => Math.abs(s[1] - fy) < 0.01)) {
      let best = -1, bd = Infinity;                                   // (the nearest free spot to the start)
      for (let i = ix(s[0] - 0.6); i <= ix(s[0] + 0.6); i++) for (let j = iz(s[2] - 0.6); j <= iz(s[2] + 0.6); j++) {
        const d = Math.hypot(x0 + (i + 0.5) * C - s[0], z0 + (j + 0.5) * C - s[2]);
        if (!wall[i * nz + j] && d < bd) { bd = d; best = i * nz + j; }
      }
      if (best >= 0 && !reach[best]) { reach[best] = 1; queue.push(best); }
    }
    for (let q = 0; q < queue.length; q++) {
      const c = queue[q], i = Math.floor(c / nz), j = c % nz;
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const n = a * nz + b; if (wall[n] || reach[n]) continue;
        reach[n] = 1; queue.push(n);
      }
    }
    // the floor a person standing on a reachable spot covers (grown by R both ways)
    const r = Math.round(R / C), grow = (src, step, len, count, stride) => {
      const dst = new Uint8Array(N);
      for (let k = 0; k < count; k++) {
        const base = k * stride; let run = 0;
        const at = (t) => base + t * step;
        for (let t = 0; t < len + r; t++) {
          if (t < len && src[at(t)]) run++;
          if (t - 2 * r - 1 >= 0 && src[at(t - 2 * r - 1)]) run--;
          const c = t - r; if (c >= 0 && c < len && run > 0) dst[at(c)] = 1;
        }
      }
      return dst;
    };
    const touched = grow(grow(reach, 1, nz, nx, nz), nz, nx, nz, 1);
    if (globalThis.__navDebug) globalThis.__navDebug.push({ fy, nx, nz, x0, z0, C, wall, reach, touched });
    // (cells of a zone that something stands on, say the stools a slot machine's zone allows, don't count)
    const solid = new Uint8Array(N);
    for (const o of all) {
      if (o.pass || o.swing || o.b[1] > fy + 1.7 || o.b[4] < fy + 0.12) continue;
      for (let i = ix(o.b[0] + 0.001); i <= ix(o.b[3] - 0.001); i++) for (let j = iz(o.b[2] + 0.001); j <= iz(o.b[5] - 0.001); j++) solid[i * nz + j] = 1;
    }
    for (const z of zones) {
      if (Math.abs(z.box[1] - fy) > 0.6) continue;
      let n = 0, hit = 0;
      for (let i = ix(z.box[0] + 0.001); i <= ix(z.box[3] - 0.001); i++) for (let j = iz(z.box[2] + 0.001); j <= iz(z.box[5] - 0.001); j++) {
        if (solid[i * nz + j]) continue;
        n++; hit += touched[i * nz + j];
      }
      if (n && hit / n < 0.5) out.push(z.path ? `${z.name} can't be reached from the way in` : `${z.id || z.name}'s access zone can't be reached from the way in`);
    }
  }
  return out;
}

// A THEME (def.theme, on the model being rendered: a room) restyles everything in it, every piece included:
//   recolor { paletteName: otherName }  each cube of that colour becomes the other (after build and relief)
//   px      the texture pixels this many times bigger (chunkier grain)
//   light   { color: '#rrggbb', scale }  every fixture's light that colour (no color: each keeps its own), its intensity times scale
//   weather how weathered every surface is, 0..1 (patterns.js WEATHER: 1 = a gritty city look; less: cleaner,
//           fewer grime blotches and softer grain: a bright, lived-in home)
// A themed copy of a room is a file that spreads the room's def and adds a theme (rooms/casino/casino_crown.js).
// (pieces built once are kept for the session: a room rebuilt after a piece is moved or a door edited only redoes
// the room's own placements and the pieces that changed. A saved model file reloads the page, which empties it.)
const pieceCanvases = new Map(), pieceMeshes = new Map();
// A LASTING PIECE STORE (the preview fills these in, kept in the browser between visits): key(def) gives a model a
// stable name that changes whenever its file or anything it uses changes (null: don't keep it); get/put read and
// write plain records: a piece's mesh, and what assembling needs of its canvas (cube count, lights, sub-pieces by
// path). So a page opened after one model changed rebuilds only that model's pieces.
export const pieceStore = { key: null, get: null, put: null };
const GRAIN_STOREY = 380;                                  // (a building's storey height: models/building/_plan.js STOREY)
const revive = (rec) => {                              // a stored canvas record, standing in for the canvas
  const children = rec.children.map(c => ({ ...c, def: library.find?.(c.path) }));
  return children.some(c => !c.def) ? null : { count: rec.count, lights: rec.lights, slots: rec.slots || [], children, starts: [], clears: [], revived: true };
};
export function render(def, variant, config, name = def.name || 'model', layouts = null) {
  const built = new Map(), meshes = new Map();       // key -> canvas, key -> { index, mesh, name, level }
  const layout = layouts?.[layoutKey(variant)] || null, theme = def.theme || null;
  const look = theme ? JSON.stringify(theme) : '';
  const canvas = (d, opts, top = false) => {
    const key = `${idOf(d)}|${JSON.stringify(opts)}${top ? '|top' : ''}`;
    if (!built.has(key)) {
      const res = levelOf(d, config).res, keep = `${key}|${res}|${look}`;
      const name = !top && pieceStore.key?.(d), stored = name ? `${name}|${JSON.stringify(opts)}|${res}|${look}` : null;
      const make = () => {
        const v = buildModel(d, opts, res, top ? layout : null);
        if (theme?.recolor) v.paint((x, y, z, c) => theme.recolor[c] ?? c);
        return v;
      };
      let v = top ? null : pieceCanvases.get(keep);
      if (!v && stored) { const rec = pieceStore.get(`${stored}|v`); if (rec) v = revive(rec); }
      if (!v) {
        v = make();
        if (stored && v.children.every(c => library.pathOf.get(c.def))) pieceStore.put(`${stored}|v`, {
          count: v.count || (v.free ? 1 : 0), lights: v.lights, slots: v.slots,
          children: v.children.map(({ def: cd, ...c }) => ({ ...c, path: library.pathOf.get(cd) })),
        });
      }
      if (!top && !v.revived) pieceCanvases.set(keep, v);
      const entry = { key, v, keep: top ? null : keep, stored };
      entry.real = () => { if (entry.v.revived) { entry.v = make(); pieceCanvases.set(keep, entry.v); } return entry.v; };   // (the cubes, when a mesh must be made after all)
      built.set(key, entry);
    }
    return built.get(key);
  };
  const topDoors = () => { for (const c of built.values()) if (c.key.endsWith('|top') && c.v.doorsUsed) return c.v.doorsUsed; return null; };   // (the doors a building plan used: the preview edits them)
  const meshOf = (d, opts, mirror) => {
    const c = canvas(d, opts), key = `${c.key}|${mirror ? 'm' : ''}`;
    if (!meshes.has(key)) {
      const level = levelOf(d, config), px = level.px * (theme?.px || 1), wx = theme?.weather ?? 1, tail = `|${px}${wx === 1 ? '' : `w${wx}`}|${mirror ? 'm' : ''}`, keep = c.keep && c.keep + tail;
      let mesh = keep && pieceMeshes.get(keep);
      if (!mesh && c.stored) mesh = pieceStore.get(`${c.stored}${tail}`);
      if (!mesh) {
        const v = c.v.revived ? c.real() : c.v;
        mesh = v.free ? meshFree(v) : level.bricks ? meshBricks(v) : meshVoxels(mirror ? v.mirrored() : v, { px, weather: wx });
        if (c.stored) pieceStore.put(`${c.stored}${tail}`, mesh);
      }
      if (keep) pieceMeshes.set(keep, mesh);
      meshes.set(key, { index: meshes.size, mesh, name: d.name || 'piece', level });
    }
    return meshes.get(key);
  };

  // access zones of the room's top-level pieces, in the room's coordinates (before its own centring shift)
  const zones = [], facing = new Map();     // (facing: src -> { dir: [x, z] of the front, both: has a back zone too })
  const zonesOf = (ch, sub, src) => {
    if (!ch.def.freeStanding && !ch.def.pass && !ch.tag) {
      const spec0 = typeof ch.def.access === 'function' ? ch.def.access(ch.opts || {}) : ch.def.access, f = turn([0, 0, 1], ch.rot);
      facing.set(src, { dir: [Math.round(f[0]), Math.round(f[2])], front: !!spec0?.some(z => z.front != null), both: !!spec0?.some(z => z.back != null) });
    }
    const spec = typeof ch.def.access === 'function' ? ch.def.access(ch.opts || {}) : ch.def.access;
    if (!spec?.length || !sub.size) return;
    const [W, , D] = sub.size, sh = sub.shift;
    for (const z of spec) {
      if (z.front == null && z.back == null) continue;
      const d = (z.front ?? z.back) / 100, y0 = (z.y || 0) / 100;
      let x0 = z.x0 != null ? z.x0 / 100 + sh[0] : -W / 2, x1 = z.x1 != null ? z.x1 / 100 + sh[0] : W / 2;
      let z0 = z.front != null ? D / 2 : -D / 2 - d, z1 = z.front != null ? D / 2 + d : -D / 2;
      if (ch.mirror) [x0, x1] = [-x1, -x0];
      const a = turn([x0, 0, z0], ch.rot), b = turn([x1, 0, z1], ch.rot), o = [ch.x / 100, ch.y / 100, ch.z / 100];
      zones.push({ src, id: ch.id, name: ch.def.zoneLabel || ch.def.name, allow: z.allow || [], when: ch.when, box: [
        Math.min(a[0], b[0]) + o[0], o[1] + y0, Math.min(a[2], b[2]) + o[2], Math.max(a[0], b[0]) + o[0], o[1] + y0 + 1.9, Math.max(a[2], b[2]) + o[2]] });
    }
  };

  // every piece of a model: { m (mesh entry), t: metres, rot }, centred on its footprint with its bottom at 0
  let starts = [];
  const assemble = (d, opts, depth) => {
    if (depth > 12) throw new Error(`${d.name || 'A model'} places itself inside itself (v.add loop).`);
    const v = canvas(d, opts, depth === 0).v, parts = [];
    if (depth === 0) {
      starts = v.starts.map(s => Object.assign(s.map(x => x / 100), { when: s.when }));
      for (const c of v.clears) zones.push({ src: -2, id: null, name: c.name, path: true, allow: [], when: c.when, box: [c.x0 / 100, c.y / 100, c.z0 / 100, c.x1 / 100, c.y / 100 + 1.9, c.z1 / 100] });
    }
    if (v.count || v.free) parts.push({ d, opts, mirror: false, t: [0, 0, 0], rot: 0, top: depth === 0, src: -1 });
    for (const L of v.lights) parts.push({ light: L, t: [L.x / 100, L.y / 100, L.z / 100], rot: 0, src: -1 });   // (lights ride along like pieces)
    for (const s of v.slots) parts.push({ light: true, slot: s.name, t: [s.x / 100, s.y / 100, s.z / 100], rot: s.rot, src: -1 });   // (so do empty places)
    v.children.forEach((ch, src) => {
      const piece = depth === 0 && ch.id ? { id: ch.id, at: [ch.x, ch.y, ch.z], rot: ch.rot, pivot: [ch.x / 100, ch.y / 100, ch.z / 100],
        src: library.pathOf.get(ch.def) || null, opts: ch.opts && Object.keys(ch.opts).length ? ch.opts : null, mirror: ch.mirror || null } : null;
      const sub = assemble(ch.def, ch.opts, depth + 1);
      if (depth === 0) zonesOf(ch, sub, src);
      // (joints: kept as places in this model's frame like the parts; each is shared by everything it turns)
      const place = (t) => { if (ch.mirror) t = [-t[0], t[1], t[2]]; t = turn(t, ch.rot); return [t[0] + ch.x / 100, t[1] + ch.y / 100, t[2] + ch.z / 100]; };
      const off = ch.raw && sub.shift ? sub.shift : [0, 0, 0], raw = (t) => [t[0] - off[0], t[1] - off[1], t[2] - off[2]];
      for (const j of new Set(sub.flatMap(p => p.joints || []))) { j.t = place(raw(j.t)); j.rot = ((ch.mirror ? 4 - j.rot : j.rot) + ch.rot) % 4; }
      const J = ch.joint, joint = J ? { name: J.name, axis: J.axis || 'y', tilt: J.tilt || 0, limit: J.limit, radius: J.radius && J.radius / 100, rot: ch.rot, t: (J.pivot || [ch.x, ch.y, ch.z]).map(x => x / 100) } : null;
      for (const p of sub) {
        let t = raw(p.t), rot = p.rot, mirror = p.mirror;
        if (ch.mirror) { t = [-t[0], t[1], t[2]]; rot = (4 - rot) % 4; mirror = !mirror; }
        t = turn(t, ch.rot);
        parts.push({
          light: p.light, slot: p.slot, joints: joint ? [joint, ...(p.joints || [])] : p.joints, d: p.d, opts: p.opts, mirror, t: [t[0] + ch.x / 100, t[1] + ch.y / 100, t[2] + ch.z / 100], rot: (rot + ch.rot) % 4,
          piece: piece || undefined, tag: p.tag || ch.tag || undefined,      // (tags carry down through nested pieces)
          state: ch.state || p.state, anim: !p.light && p.src === -1 ? ch.anim : p.anim,                 // (a piece's animation: on its own cubes only)
          slide: !p.light && p.src === -1 ? ch.def.slide : p.slide,          // (a sliding door's move: its own cubes)
          when: ch.when || p.when ? [...new Set([...(ch.when || []), ...(p.when || [])])] : undefined,   // (and conditions)
          cw: depth === 0 ? ch.when : undefined,
          src: depth === 0 ? src : undefined, model: ch.def.name,
          pass: depth === 0 ? !!(typeof ch.def.pass === 'function' ? ch.def.pass(ch.opts || {}) : ch.def.pass) : undefined,
        });
      }
    });
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of parts) {
      if (p.light) continue;
      p.m = meshOf(p.d, p.opts, p.mirror);
      if (!p.m.mesh.cubes) continue;
      const { min: a, max: b } = p.m.mesh;
      for (const corner of [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [a[0], a[1], b[2]], [b[0], b[1], b[2]]]) {
        const q = turn(corner, p.rot);
        for (let k = 0; k < 3; k++) { const x = q[k] + p.t[k]; if (x < min[k]) min[k] = x; if (x > max[k]) max[k] = x; }
      }
    }
    if (min[0] === Infinity) return [];
    const shift = [-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2];
    for (const p of parts) p.t = p.t.map((x, k) => x + shift[k]);
    for (const j of new Set(parts.flatMap(p => p.joints || []))) j.t = j.t.map((x, k) => x + shift[k]);
    parts.shift = shift;
    if (depth === 0) for (const z of zones) for (let k = 0; k < 3; k++) { z.box[k] += shift[k]; z.box[k + 3] += shift[k]; }
    if (depth === 0) starts = starts.map(s => Object.assign(s.map((x, k) => x + shift[k]), { when: s.when }));
    if (depth === 0) for (const p of new Set(parts.map(p => p.piece).filter(Boolean))) p.pivot = p.pivot.map((x, k) => Math.round((x + shift[k]) * 1e6) / 1e6);
    parts.size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    return parts;
  };

  const parts = assemble(def, variant.opts, 0);
  // each top-level piece's box (all its parts), then what stands in whose access zone
  const boxes = new Map();
  for (const p of parts) {
    if (p.light || p.src == null || p.src < 0 || !p.m.mesh.cubes) continue;
    const { min: a, max: b } = p.m.mesh, box = boxes.get(p.src) || { name: p.model, id: p.piece?.id, kit: ['shell', 'roof', 'door', 'swing', 'slide', 'lamp'].includes(p.tag), swing: p.tag === 'swing' || p.tag === 'slide', pass: p.pass, when: p.cw, b: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] };
    for (const corner of [[a[0], a[1], a[2]], [b[0], b[1], b[2]]]) {
      const q = turn(corner, p.rot);
      for (let k = 0; k < 3; k++) { const x = q[k] + p.t[k]; box.b[k] = Math.min(box.b[k], x); box.b[k + 3] = Math.max(box.b[k + 3], x); }
    }
    boxes.set(p.src, box);
  }
  // the checks, once per upgrade state (everything bought; nothing; each upgrade with what it needs)
  const ups = Array.isArray(def.upgrades) ? def.upgrades : [];
  const everything = new Set(ups.map(u => u.id));
  const states = [{ label: null, owned: everything }];
  if (ups.length) states.push({ label: 'nothing bought', owned: new Set() }, ...ups.map(u => ({ label: `only ${u.name}`, owned: needsOf(ups, u.id) })));
  const blocked = [], said = new Set(), backedIn = new Map();   // (backedIn: src -> [backed in some state, open in another, its label])
  for (const { label, owned } of states) {
    const on = (x) => passes(x.when, owned);
    const bx = new Map([...boxes].filter(([, o]) => on(o))), zs = zones.filter(z => on(z) && (z.src < 0 || bx.has(z.src))), st = starts.filter(on);
    const found = [];
    for (const z of zs) for (const [src, o] of bx) {
      if (src === z.src || o.kit || o.b[4] - o.b[1] < 0.05 || z.allow.includes(o.name)) continue;
      const e = 0.012;                                   // (touching is fine)
      if ([0, 1, 2].every(k => o.b[k] + e < z.box[k + 3] && z.box[k] + e < o.b[k + 3])) found.push(z.path ? `${o.id || o.name} stands in ${z.name}` : `${z.id || z.name}'s access zone is blocked by ${o.id || o.name}`);
    }
    found.push(...reachable(bx, zs, st));
    // THE BACK CHECK: a piece that is only used from the front (a wall cabinet, a shelf, a slot machine) must have
    // something right behind it (a wall, or another piece back to back) in every state it shows in: not its back to
    // open air once a temporary wall comes down (models that look right from every side say freeStanding: true)
    for (const [src, o] of bx) {
      const f = facing.get(src);
      if (!f || f.both || o.kit || o.b[4] - o.b[1] < 0.3) continue;
      const [dx, dz] = f.dir, b = o.b, gap = 0.2, strip = [...b];
      const ax = dx ? 0 : 2, w = b[ax + 3] - b[ax], m = (b[ax] + b[ax + 3]) / 2;
      strip[ax] = m - w * 0.3; strip[ax + 3] = m + w * 0.3; strip[1] = b[1] + 0.3; strip[4] = b[1] + 1.2;
      const k = dx ? 0 : 2, s = dx || dz;
      if (s > 0) { strip[k + 3] = b[k] + 0.02; strip[k] = b[k] - gap; } else { strip[k] = b[k + 3] - 0.02; strip[k + 3] = b[k + 3] + gap; }
      const backed = [...bx].some(([s2, q]) => s2 !== src && !q.swing && [0, 1, 2].every(n => q.b[n] < strip[n + 3] && strip[n] < q.b[n + 3]));
      if (f.front) { if (!backed) found.push(`${o.id || o.name} has its back to open air`); continue; }
      const r = backedIn.get(src) || [false, null];          // (no zones: only a piece that was set against a wall in one state)
      if (backed) r[0] = true; else r[1] ||= label || 'everything bought';
      backedIn.set(src, r);
    }
    for (const m of found) if (!said.has(m)) { said.add(m); blocked.push(label ? `${m} (with ${label})` : m); }
  }
  for (const [src, [was, open]] of backedIn) if (was && open) { const o = boxes.get(src); blocked.push(`${o.id || o.name} has its back to open air (with ${open})`); }
  // the building kit's walls, posts, floors and ceilings (a model with alignGrain: true): each placed piece meshed on
  // its own with its grain laid in the building's coordinates, so the texture runs on across the joints (meshVoxels'
  // place). Not stairs and the like: on a stepped slope it breaks into blotches.
  const placed = new Map();
  for (const p of parts) {
    if (p.light || !p.d.alignGrain || !p.m.mesh.cubes || !p.m.mesh.groups.some(g => g.uvs)) continue;
    // (the grain repeats every storey, 380 cm up: the same wall on every floor of a tall building is one mesh, meshed once)
    const t = p.t.map((x, k) => { const cm = Math.round(x * 1e5) / 1e3; return k === 1 ? ((cm % GRAIN_STOREY) + GRAIN_STOREY) % GRAIN_STOREY : cm; });
    const c = canvas(p.d, p.opts), at = `@${p.rot},${t.join(',')}`;
    const key = `${c.key}|${p.mirror ? 'm' : ''}${at}`;
    if (!placed.has(key)) {
      const level = levelOf(p.d, config), px = level.px * (theme?.px || 1), wx = theme?.weather ?? 1, tail = `|${px}${wx === 1 ? '' : `w${wx}`}|${p.mirror ? 'm' : ''}${at}`, keep = c.keep && c.keep + tail;
      let mesh = keep && pieceMeshes.get(keep);
      if (!mesh && c.stored) mesh = pieceStore.get(`${c.stored}${tail}`);
      if (!mesh) {
        const v = c.v.revived ? c.real() : c.v;
        mesh = meshVoxels(p.mirror ? v.mirrored() : v, { px, place: { rot: p.rot, t }, weather: wx });
        if (c.stored) pieceStore.put(`${c.stored}${tail}`, mesh);
      }
      if (keep) pieceMeshes.set(keep, mesh);
      placed.set(key, { mesh, name: p.m.name, level: p.m.level });
    }
    p.m = placed.get(key);
  }
  const firstOf = new Set();
  const meshParts = parts.filter(p => !p.light);
  const list = [...new Set(meshParts.map(p => p.m))];         // (only the meshes used, in order)
  list.forEach((e, i) => { e.at = i; });
  if (!Array.isArray(parts.shift)) throw new Error('There is not one cube in it yet.');
  const glb = toGlb({
    name,
    extras: { shift: (parts.shift || [0, 0, 0]).map(x => Math.round(x * 1e6) / 1e6), ...(zones.some(z => z.path) ? { paths: zones.filter(z => z.path).map(z => z.box.map(x => Math.round(x * 1000) / 1000)) } : {}),
      ...(zones.some(z => z.path && z.when) ? { pathsWhen: zones.filter(z => z.path).map(z => z.when || null) } : {}),
      ...(ups.length ? { upgrades: ups.map(u => ({ id: u.id, name: u.name, needs: u.needs || [], ...(u.about ? { about: u.about } : {}) })) } : {}),
      ...(topDoors() ? { doors: topDoors() } : {}) },
    meshes: list.map(e => ({ name: e.name, groups: e.mesh.groups })),
    nodes: parts.map(p => {
      // (a jointed part stays under its joint: what the preview moves as a piece is the joint's outer node)
      const held = p.joints?.length ? Object.fromEntries(Object.entries({ piece: p.piece?.id, at: p.piece?.at, rot: p.piece?.rot, pivot: p.piece?.pivot, when: p.when, tag: p.tag }).filter(([, x]) => x != null)) : null;
      const jointed = held ? { joints: p.joints, jointExtras: Object.keys(held).length ? held : null } : {};
      if (p.slot) return { name: p.slot, slot: true, t: p.t, rot: p.rot, ...jointed, extras: { slot: p.slot, ...(p.piece && !held ? { piece: p.piece.id } : {}), ...(p.when ? { when: p.when } : {}) } };
      if (p.light) {
        const L = theme?.light ? { ...p.light, color: theme.light.color || p.light.color, intensity: p.light.intensity * (theme.light.scale ?? 1) } : p.light;
        const ex = { ...(p.piece && !held ? { piece: p.piece.id } : {}), ...(p.when ? { when: p.when } : {}) };
        return { name: 'light', light: L, t: p.t, rot: 0, ...jointed, extras: Object.keys(ex).length ? ex : undefined };
      }
      const first = p.src >= 0 && !firstOf.has(p.src) && firstOf.add(p.src);   // (a piece's zones go on its first node)
      const access = first ? zones.filter(z => z.src === p.src).map(z => z.box.map(x => Math.round(x * 1000) / 1000)) : [];
      const extras = { when: p.when || null, hinge: p.tag === 'swing' ? p.t.map(x => Math.round(x * 1e4) / 1e4) : null, slide: p.slide ? { by: p.slide.by.map(x => x / 100), roll: p.slide.roll || 0, pivot: (p.slide.pivot || [0, 0, 0]).map(x => x / 100), near: (p.slide.near || 250) / 100 } : null, piece: p.piece?.id, at: p.piece?.at, rot: p.piece?.rot, pivot: p.piece?.pivot, src: first ? p.piece?.src : null, opts: first ? p.piece?.opts : null, mirror: first ? p.piece?.mirror : null, tag: p.tag, model: first ? p.model : null, access: access.length ? access : null,
        allow: first ? [...new Set(zones.filter(z => z.src === p.src).flatMap(z => z.allow))] : [] };
      if (!extras.allow.length) extras.allow = null;
      if (held) extras.piece = extras.at = extras.rot = extras.pivot = null;
      const kept = Object.entries(extras).filter(([, x]) => x != null);
      return { ...jointed, state: p.state, name: p.piece?.id || p.m.name, mesh: p.m.at, t: p.t, rot: p.rot, mirror: p.mirror, anim: p.anim, mid: p.anim ? [(p.m.mesh.min[0] + p.m.mesh.max[0]) / 2, p.m.mesh.min[1], (p.m.mesh.min[2] + p.m.mesh.max[2]) / 2] : undefined, extras: kept.length ? Object.fromEntries(kept) : undefined };
    }),
  });

  if (globalThis.process?.env?.FORGE_TRIS) {                       // FORGE_TRIS=1 npm run export -- x: triangles by model
    const by = {};
    for (const p of meshParts) by[p.m.name] = (by[p.m.name] || 0) + p.m.mesh.triangles;
    console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([n, t]) => `      ${t.toLocaleString().padStart(9)}  ${n}`).join('\n'));
  }
  const own = meshParts.find(p => p.d === def && !p.mirror);
  const biggest = list.reduce((a, e) => (e.mesh.triangles > (a?.mesh.triangles || 0) ? e : a), null);
  const stats = {
    size: parts.size || [0, 0, 0],
    level: levelOf(def, config),
    cubes: meshParts.reduce((s, p) => s + p.m.mesh.cubes, 0),
    triangles: meshParts.reduce((s, p) => s + p.m.mesh.triangles, 0),     // drawn (every piece, every time it's used)
    pieces: meshParts.length,
    lights: parts.filter(p => p.light && !p.slot).length,
    kinds: list.length,
    ownTriangles: own ? own.m.mesh.triangles : 0,
    biggest: biggest ? { name: biggest.name, triangles: biggest.mesh.triangles } : null,
    warnings: [...new Set(blocked)],
  };
  if (config.inspect) stats.faults = inspect(canvas(def, variant.opts, true).v, config.inspect);      // (only asked for models in one file: the library, samples)
  const b = config.budget || {};
  for (const e of list) {
    const limit = e.level.piece ?? b.piece;
    if (limit && e.mesh.triangles > limit) stats.warnings.push(`${e.name} has ${e.mesh.triangles.toLocaleString()} triangles (budget ${limit.toLocaleString()} a piece at ${e.level.name} detail)`);
  }
  const total = stats.level.total ?? b.total;                          // (a detail level can set its own: whole buildings)
  if (total && stats.triangles > total) stats.warnings.push(`${stats.triangles.toLocaleString()} triangles in all (budget ${total.toLocaleString()})`);
  return { glb, stats };
}
