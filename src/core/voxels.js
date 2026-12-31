// THE CUBE CANVAS a model draws on. Every model's build(v, opts) gets one `v` and fills it with cubes.
// EVERYTHING IS IN CENTIMETRES: x = left/right, y = up, z = front/back (the FRONT of a model faces +z, toward you).
// The canvas turns centimetres into cubes at the model's detail level (forge.config.js: high = 80 cubes a metre, so
// one cube = 1.25 cm), so the same model file works at any detail. Anything thinner than a cube still gets one cube.
// The exporter centres the model on its footprint with its bottom at 0, so it doesn't matter where you start drawing.
// Colours: a palette name (src/core/palette.js) or '#rrggbb'.
//
//   v.cube                                the size of one cube in cm (1.25 at high detail): use it for "one cube"
//   v.box(x, y, z, w, h, d, c)            a solid block, corner at x,y,z, size w (x) by h (y) by d (z)
//   v.rbox(x, y, z, w, h, d, c, r)        the same with every edge and corner rounded off (radius r)
//   v.carve(x, y, z, w, h, d)             remove a block (hollow things out, cut doorways)
//   v.frame(x, y, z, w, h, d, c, t)       only the 12 edges of a block, t thick (window frames, glass case trim)
//   v.line(x0, y0, z0, x1, y1, z1, c, t)  a straight bar from one point to another, t thick (default one cube)
//   v.tube([[x,y,z], ...], c, r)          a round tube through several points (neon, wire, chains, pipes)
//   v.cyl(cx, cy, cz, r, len, c, axis)    a cylinder: base centre cx,cy,cz, running len along axis 'y' (default), 'x' or 'z'
//   v.column(cx, cz, y, r, h, c)          an upright cylinder standing on y (same as cyl along y)
//   v.lathe(cx, y, cz, [[h, r], ...], c)  a round thing turned on a lathe (bottles, vases, pots, cups, shades):
//                                          radius r at height h, straight lines in between. c can be (h) => colour
//   v.sphere(cx, cy, cz, r, c)            a ball (r can be [rx, ry, rz] for an egg shape)
//   v.blob(cx, cy, cz, r, [c...], seed, { clump })  a lumpy ball in mixed colours (leaves, bushes): edge and colour
//                                          change in clumps of `clump` cm
//   v.fill(x, y, z, w, h, d, (x, y, z) => c)   the most flexible tool: called for the middle of every cube in the
//                                          block (in cm); return a colour to set it, or nothing to leave it alone
//   v.text('PAWN', x, y, z, c, { size, depth, spacing })   blocky pixel letters facing +z, bottom-left at x,y,
//                                          size = letter height in cm; returns the width in cm (v.textWidth(...) first)
//   v.neon('OPEN', x, y, z, c, { size, tube })   letters drawn as round neon tubes; returns the width (v.neonWidth)
//   v.light(x, y, z, { color, intensity, range })   a real light (a glTF point light: the game's loader makes it a
//                                          three.js PointLight): at a bulb, flame or lamp. intensity in candela (a
//                                          chandelier 30-40, a sconce 5-8, a downlight 10-15), range in metres.
//                                          It moves with its piece. Lights cost the game time: one per fixture.
//   v.keepClear(x0, z0, x1, z1, y, name)   a walking path nothing may stand in (plan these before furnishing)
//   v.navStart(x, y, z)                    where people come in (just inside the doors, the top of the stairs): the
//                                          export checks every access zone can be walked to from one of these
//   v.add(model, x, y, z, { rot, mirror, opts, id, tag })   place another model as its own piece: its footprint
//                                          centred on x,z, its bottom at y. rot = quarter turns (1 = its front faces
//                                          +x), mirror flips it left/right. Pieces keep their own detail level (a room
//                                          holds high-detail furniture) and repeated pieces cost nothing extra.
//                                          id = a name for this placement ('sofa', 'case_2'): the preview can then move
//                                          it, and the move is saved in <model>.layout.json, which wins over x, y, z, rot.
//                                          tag = 'roof' (the preview's Roof switch hides it) or 'shell' (walls: they
//                                          cast no shadow into the room). Both land in the .glb node's extras.
//                                          when = an upgrade it needs ('office'), or '!office' (only until it's
//                                          bought: the vault's cluttered spot), or a list of both kinds (all must hold)
//                                          raw: true = x, y, z are the piece's own 0, 0, 0 instead of its footprint's
//                                          middle and bottom (parts drawn in their parent's coordinates)
//                                          joint = a part the game turns itself: { name, axis: 'x' | 'y', pivot: [x, y, z]
//                                          cm in the parent's coordinates (default: where the piece is put), tilt: degrees
//                                          the axis leans about x, limit: [min, max] degrees (none: turns freely), radius:
//                                          cm (a wheel: metres rolled / radius = its angle) }. In the .glb: a node called
//                                          <name> with extras.joint; node.rotation[axis] = angle turns it. A joint inside a
//                                          jointed piece turns with both (a front wheel in its steering).
//                                          state = { part, level }: one of several looks of the same part, of which one is seen at a
//                                          time (a car's windshield: 0 whole, 1 cracked, 2 broken). In the .glb: a node called
//                                          <part>_<level> with extras.state; level 0 has scale 1, the others scale 0 (so a program that
//                                          knows nothing about it shows the whole thing). Show a level: src/viewer/states.js setState
//   v.slot(name, x, y, z, { rot })         an empty place where the game can put another model (a scooter in its rack): a
//                                          node with extras.slot; the model goes there as v.add would put it
//   v.when(cond, () => { ... })            everything placed inside (pieces, paths, nav starts) gets that condition
//                                          too (nested: both). See BUILDING UPGRADES in src/core/index.js.
//   v.paint((x, y, z, c) => newColour)    recolour existing cubes (patterns, stripes, wear), x,y,z in cm
//   v.rand(seed)                          a repeatable random number function (same seed = same model every time)
import { material } from './palette.js';
import { glyph, FONT_W, FONT_H, strokes, STROKE_W, STROKE_H } from './font.js';

const OFF = 2048, SPAN = 4096;
const pack = (x, y, z) => ((x + OFF) * SPAN + (y + OFF)) * SPAN + (z + OFF);
export const unpack = (k) => [Math.floor(k / (SPAN * SPAN)) - OFF, Math.floor(k / SPAN) % SPAN - OFF, (k % SPAN) - OFF];
const checked = new Set();

// THE CUBES: chunks of 16 x 16 x 16 colour ids (0 = air) in a map keyed by chunk (a small whole number, fast to look
// up), the colours in a table. Much faster and lighter than one map entry per cube.
class Cells {
  constructor() { this.chunks = new Map(); this.size = 0; this.colours = [undefined]; this.idOf = new Map(); }
  _chunk(i, j, k, make) {
    const key = (((i >> 4) + 128) * 256 + ((j >> 4) + 128)) * 256 + ((k >> 4) + 128);
    let ch = this.chunks.get(key);
    if (!ch && make) { ch = new Uint16Array(4096); ch.key = key; this.chunks.set(key, ch); }
    return ch;
  }
  get(i, j, k) { const ch = this._chunk(i, j, k, false); return ch ? this.colours[ch[((i & 15) << 8) | ((j & 15) << 4) | (k & 15)]] : undefined; }
  has(i, j, k) { return this.get(i, j, k) !== undefined; }
  set(i, j, k, c) {
    let id = this.idOf.get(c);
    if (id === undefined) { id = this.colours.length; this.colours.push(c); this.idOf.set(c, id); }
    const ch = this._chunk(i, j, k, true), n = ((i & 15) << 8) | ((j & 15) << 4) | (k & 15);
    if (!ch[n]) this.size++;
    ch[n] = id;
  }
  delete(i, j, k) {
    const ch = this._chunk(i, j, k, false); if (!ch) return;
    const n = ((i & 15) << 8) | ((j & 15) << 4) | (k & 15);
    if (ch[n]) { ch[n] = 0; this.size--; }
  }
  // cb(i, j, k, colour) for every cube
  forEach(cb) {
    const cols = this.colours;
    for (const ch of this.chunks.values()) {
      const key = ch.key, bi = (Math.floor(key / 65536) - 128) << 4, bj = ((Math.floor(key / 256) % 256) - 128) << 4, bk = ((key % 256) - 128) << 4;
      for (let n = 0; n < 4096; n++) { const id = ch[n]; if (id) cb(bi + (n >> 8), bj + ((n >> 4) & 15), bk + (n & 15), cols[id]); }
    }
  }
}
const AXES = { x: 0, y: 1, z: 2 };

export function rng(seed = 1) {            // mulberry32
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// a repeatable random number for a whole-number position (0..1)
export function hash3(x, y, z, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177) ^ Math.imul(s + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// THE MODEL LIBRARY, for pieces added in the preview (a layout's $added names them by path): the preview and the
// export script fill it in. find(path) -> model, pathOf: model -> path.
export const library = { find: null, pathOf: new Map() };

export class Voxels {
  constructor(res = 80) {
    this.res = res;                 // cubes per metre
    this.cube = 100 / res;          // cm per cube
    this.cells = new Cells();
    this.children = [];             // pieces placed with add()
    this.lights = [];               // lights placed with light()
    this.slots = [];                // empty places for other models (slot())
    this.starts = [];               // where people come in (navStart): the way-in check walks from these
    this.clears = [];               // walking paths kept clear (keepClear): checked like access zones
    this._when = [];                // the upgrade conditions in force (v.when)
  }
  // the conditions for something placed now: those in force plus its own ('a', '!a', or a list)
  _cond(own) { const all = [...this._when, ...(own == null ? [] : Array.isArray(own) ? own : [own])]; return all.length ? [...new Set(all)] : undefined; }
  when(cond, fn) { const was = this._when; this._when = this._cond(cond) || []; try { fn(); } finally { this._when = was; } return this; }
  // a part with a name: it only draws, but people can say 'change just this one' (core/named.js)
  part(name, fn) { fn(); return this; }
  get count() { return this.cells.size; }

  // --- cube indices (internal) ---
  _put(i, j, k, c) {
    if (i < -OFF || i >= OFF || j < -OFF || j >= OFF || k < -OFF || k >= OFF) throw new Error(`A cube at ${(i * this.cube).toFixed(0)}, ${(j * this.cube).toFixed(0)}, ${(k * this.cube).toFixed(0)} cm is outside the canvas (${(OFF * this.cube / 100).toFixed(0)} m each way).`);
    if (c == null) { this.cells.delete(i, j, k); return; }
    if (!checked.has(c)) { material(c); checked.add(c); }
    this.cells.set(i, j, k, c);
  }
  // the cubes a stretch [x, x + w) cm covers (at least one, unless w is 0)
  _span(x, w) {
    if (w < 0) { x += w; w = -w; }
    const a = Math.round(x / this.cube);
    if (w === 0) return [a, a];
    return [a, Math.max(a + 1, Math.round((x + w) / this.cube))];
  }
  _mid(i) { return (i + 0.5) * this.cube; }               // the middle of cube i, in cm
  _at(x) { return Math.floor(x / this.cube); }            // the cube a point is in

  // --- drawing (all in cm) ---
  set(x, y, z, c) { this._put(this._at(x), this._at(y), this._at(z), c); return this; }
  get(x, y, z) { return this.cells.get(this._at(x), this._at(y), this._at(z)) ?? null; }
  has(x, y, z) { return this.cells.has(this._at(x), this._at(y), this._at(z)); }

  box(x, y, z, w, h, d, c) {
    const [i0, i1] = this._span(x, w), [j0, j1] = this._span(y, h), [k0, k1] = this._span(z, d);
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) for (let k = k0; k < k1; k++) this._put(i, j, k, c);
    return this;
  }
  carve(x, y, z, w, h, d) { return this.box(x, y, z, w, h, d, null); }

  rbox(x, y, z, w, h, d, c, r = this.cube) {
    if (r <= 0) return this.box(x, y, z, w, h, d, c);
    const hx = Math.abs(w) / 2, hy = Math.abs(h) / 2, hz = Math.abs(d) / 2;
    const cx = x + w / 2, cy = y + h / 2, cz = z + d / 2;
    r = Math.min(r, hx, hy, hz);
    return this.fill(x, y, z, w, h, d, (px, py, pz) => {
      const qx = Math.abs(px - cx) - (hx - r), qy = Math.abs(py - cy) - (hy - r), qz = Math.abs(pz - cz) - (hz - r);
      const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0);
      return out <= r ? c : undefined;
    });
  }

  frame(x, y, z, w, h, d, c, t = this.cube) {
    const [i0, i1] = this._span(x, w), [j0, j1] = this._span(y, h), [k0, k1] = this._span(z, d);
    const n = Math.max(1, Math.round(t / this.cube));
    const edge = (i, a, b) => i < a + n || i >= b - n;
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) for (let k = k0; k < k1; k++) {
      if (edge(i, i0, i1) + edge(j, j0, j1) + edge(k, k0, k1) >= 2) this._put(i, j, k, c);
    }
    return this;
  }

  line(x0, y0, z0, x1, y1, z1, c, t = this.cube) {
    const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.max(1, Math.ceil(len / (this.cube * 0.5)));
    for (let s = 0; s <= n; s++) {
      const px = x0 + (x1 - x0) * s / n, py = y0 + (y1 - y0) * s / n, pz = z0 + (z1 - z0) * s / n;
      if (t <= this.cube) this.set(px, py, pz, c);
      else this.box(px - t / 2, py - t / 2, pz - t / 2, t, t, t, c);
    }
    return this;
  }

  tube(points, c, r = this.cube) {
    for (let p = 0; p + 1 < points.length; p++) {
      const [x0, y0, z0] = points[p], [x1, y1, z1] = points[p + 1];
      const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.max(1, Math.ceil(len / (this.cube * 0.5)));
      for (let s = 0; s <= n; s++) this.sphere(x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n, z0 + (z1 - z0) * s / n, r, c);
    }
    return this;
  }

  // a disc of cubes (in the plane of axes u, w) whose middles are within r of (cu, cw); at least the cube at the centre
  _disc(cu, cw, r) {
    const out = [], r2 = r * r;
    for (let a = Math.floor((cu - r) / this.cube); a <= Math.ceil((cu + r) / this.cube); a++)
      for (let b = Math.floor((cw - r) / this.cube); b <= Math.ceil((cw + r) / this.cube); b++) {
        const du = this._mid(a) - cu, dw = this._mid(b) - cw;
        if (du * du + dw * dw <= r2) out.push([a, b]);
      }
    if (!out.length) out.push([this._at(cu), this._at(cw)]);
    return out;
  }

  cyl(cx, cy, cz, r, len, c, axis = 'y') {
    const a = AXES[axis]; if (a == null) throw new Error(`cyl axis must be 'x', 'y' or 'z' (got ${axis}).`);
    const base = [cx, cy, cz], u = (a + 1) % 3, w = (a + 2) % 3;
    const [s0, s1] = this._span(base[a], len), disc = this._disc(base[u], base[w], r), idx = [0, 0, 0];
    for (let s = s0; s < s1; s++) for (const [p, q] of disc) { idx[a] = s; idx[u] = p; idx[w] = q; this._put(idx[0], idx[1], idx[2], c); }
    return this;
  }
  column(cx, cz, y, r, h, c) { return this.cyl(cx, y, cz, r, h, c, 'y'); }

  lathe(cx, y, cz, points, c) {
    const top = points[points.length - 1][0];
    const [j0, j1] = this._span(y, top);
    for (let j = j0; j < j1; j++) {
      const h = this._mid(j) - y;
      let r = null;
      for (let p = 0; p + 1 < points.length; p++) {
        const [h0, r0] = points[p], [h1, r1] = points[p + 1];
        if (h >= h0 && h <= h1) { r = h1 === h0 ? Math.max(r0, r1) : r0 + (r1 - r0) * (h - h0) / (h1 - h0); break; }
      }
      if (r == null || r <= 0) continue;
      const col = typeof c === 'function' ? c(h) : c;
      if (col == null) continue;
      for (const [p, q] of this._disc(cx, cz, r)) this._put(p, j, q, col);
    }
    return this;
  }

  sphere(cx, cy, cz, r, c) {
    const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r];
    let any = false;
    this.fill(cx - rx, cy - ry, cz - rz, rx * 2, ry * 2, rz * 2, (x, y, z) => {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, dz = (z - cz) / rz;
      if (dx * dx + dy * dy + dz * dz <= 1) { any = true; return c; }
    });
    if (!any) this.set(cx, cy, cz, c);
    return this;
  }

  blob(cx, cy, cz, r, cs, seed = 1, { clump = this.cube * 2 } = {}) {
    const list = Array.isArray(cs) ? cs : [cs];
    const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r];
    const m = 1.3;
    return this.fill(cx - rx * m, cy - ry * m, cz - rz * m, rx * 2 * m, ry * 2 * m, rz * 2 * m, (x, y, z) => {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, dz = (z - cz) / rz;
      const gx = Math.floor(x / clump), gy = Math.floor(y / clump), gz = Math.floor(z / clump);
      const edge = 0.7 + hash3(gx, gy, gz, seed) * 0.6;
      if (dx * dx + dy * dy + dz * dz <= edge) return list[Math.floor(hash3(gx, gy, gz, seed + 99) * list.length)];
    });
  }

  fill(x, y, z, w, h, d, fn) {
    const [i0, i1] = this._span(x, w), [j0, j1] = this._span(y, h), [k0, k1] = this._span(z, d);
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) for (let k = k0; k < k1; k++) {
      const c = fn(this._mid(i), this._mid(j), this._mid(k));
      if (c != null && c !== false) this._put(i, j, k, c);
    }
    return this;
  }

  // blocky letters: each pixel of the 5 x 7 font is a square of whole cubes
  _px(size) { return Math.max(1, Math.round(size / FONT_H / this.cube)); }
  textWidth(str, { size = 7 * this.cube, spacing = 1 } = {}) {
    return (String(str).length * (FONT_W + spacing) - spacing) * this._px(size) * this.cube;
  }
  text(str, x, y, z, c, { size = 7 * this.cube, depth = this.cube, spacing = 1 } = {}) {
    const p = this._px(size), dz = Math.max(1, Math.round(depth / this.cube));
    const i0 = Math.round(x / this.cube), j0 = Math.round(y / this.cube), k0 = Math.round(z / this.cube);
    let ci = i0;
    for (const ch of String(str)) {
      const g = glyph(ch);
      for (let row = 0; row < FONT_H; row++) for (let col = 0; col < FONT_W; col++) {
        if (!g[row][col]) continue;
        for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) for (let k = 0; k < dz; k++)
          this._put(ci + col * p + a, j0 + (FONT_H - 1 - row) * p + b, k0 + k, c);
      }
      ci += (FONT_W + spacing) * p;
    }
    return this.textWidth(str, { size, spacing });
  }

  // neon letters: each letter is a few strokes, drawn as a round tube. size = letter height in cm
  neonWidth(str, { size = 20, spacing = 1 } = {}) {
    const u = size / STROKE_H;
    return (String(str).length * (STROKE_W + spacing) - spacing) * u;
  }
  neon(str, x, y, z, c, { size = 20, tube = size / 14, spacing = 1 } = {}) {
    const u = size / STROKE_H;
    let cx = x;
    for (const ch of String(str)) {
      for (const stroke of strokes(ch)) this.tube(stroke.map(([sx, sy]) => [cx + sx * u, y + sy * u, z]), c, tube);
      cx += (STROKE_W + spacing) * u;
    }
    return this.neonWidth(str, { size, spacing });
  }

  add(model, x, y, z, { rot = 0, mirror = false, opts = {}, id = null, tag = null, when = null, anim = null, raw = false, joint = null, state = null } = {}) {
    if (!model || typeof model.build !== 'function') throw new Error('v.add() needs a model (import it from its file: import shelf from \'../pawn/wall_shelf.js\').');
    if (id != null) {
      id = String(id);
      if (this.layout?.$removed?.includes(id)) return this;               // deleted in the preview
      if (this.children.some(c => c.id === id)) throw new Error(`Two pieces have the id "${id}" (each v.add id must be different).`);
      const moved = this.layout?.[id];                                    // moved in the preview (<model>.layout.json)
      if (moved) ({ x = x, y = y, z = z, rot = rot } = moved);
    }
    const moved = id != null ? this.layout?.[id] : null;                 // (its upgrade, if changed in the preview)
    const cond = moved && 'when' in moved ? (moved.when == null ? undefined : [].concat(moved.when)) : this._cond(when);
    this.children.push({ def: model, x, y, z, rot: ((Math.round(rot) % 4) + 4) % 4, mirror: !!mirror, opts, id, tag, ...(cond ? { when: cond } : {}), ...(anim ? { anim } : {}), ...(raw ? { raw } : {}), ...(joint ? { joint } : {}), ...(state ? { state } : {}) });
    return this;
  }

  paint(fn) {
    const todo = [];
    this.cells.forEach((i, j, l, c) => { const n = fn(this._mid(i), this._mid(j), this._mid(l), c); if (n !== c) todo.push(i, j, l, n ?? null); });
    for (let q = 0; q < todo.length; q += 4) this._put(todo[q], todo[q + 1], todo[q + 2], todo[q + 3]);
    return this;
  }
  rand(seed) { return rng(seed); }

  // cube indices (for the mesher)
  each(cb) { this.cells.forEach(cb); }
  bounds() {
    if (!this.cells.size) return null;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    this.each((x, y, z) => {
      if (x < min[0]) min[0] = x; if (y < min[1]) min[1] = y; if (z < min[2]) min[2] = z;
      if (x > max[0]) max[0] = x; if (y > max[1]) max[1] = y; if (z > max[2]) max[2] = z;
    });
    return { min, max };
  }
  // the same cubes flipped left/right (for mirrored pieces)
  // a spot people stand on when they come into this storey (just inside the front doors, the top of a staircase):
  // the export checks every access zone can be walked to from one of these (src/core/index.js)
  navStart(x, y, z) { const s = [x, y, z], c = this._cond(); if (c) s.when = c; this.starts.push(s); return this; }
  // a stretch of floor kept clear for walking (x0..x1, z0..z1 at floor height y, 1.9 m high): nothing may stand in
  // it (the export warns, the preview's Move pieces undoes it) and it must be reachable. Plan the paths first,
  // then furnish round them.
  keepClear(x0, z0, x1, z1, y, name = 'a path') { this.clears.push({ x0, z0, x1, z1, y, name, when: this._cond() }); return this; }

  slot(name, x, y, z, { rot = 0 } = {}) { this.slots.push({ name, x, y, z, rot: ((rot % 4) + 4) % 4 }); return this; }

  light(x, y, z, { color = '#ffd9a0', intensity = 10, range = 6 } = {}) {
    this.lights.push({ x, y, z, color, intensity, range });
    return this;
  }

  mirrored() {
    const m = new Voxels(this.res);
    this.each((x, y, z, c) => m.cells.set(-x - 1, y, z, c));
    return m;
  }
}

// SURFACE RELIEF: so big surfaces are never dead flat. After a model is built, every colour with a `relief` in the
// palette gets a pattern sunk one or two cubes into the middle of its flat faces (never at edges or corners, and only
// where at least two solid cubes stay behind the dent, so it never goes through a panel: parts thinner than three
// cubes stay smooth). What is left standing reads
// as ribs, boards and raised blocks. Patterns work in cm, so they look the same at every detail level:
//   grain    wood: a seam two cubes deep between boards every 10 cm, and short sunk streaks along the grain
//   rough    stone, pots: chunky pits and dents in clumps
//   chipped  plaster walls: a few scattered chips and dents (cheap enough for whole rooms)
//   ribbed   fabric, rubber: a sunk line every other row (corduroy, ribbed mats)
//   wrinkle  leather: a few short creases
// A model can turn it off with `relief: false`.
const RELIEF = {
  grain(s, t, c) {
    const seam = ((t % 10) + 10) % 10;
    if (seam < c * 0.99) return 2;
    const row = Math.floor(t / c), seg = Math.floor((s + hash3(row, 0, 0, 41) * 60) / 12.5);
    return seam > c * 1.5 && seam < 10 - c * 1.5 && hash3(row, seg, 0, 42) < 0.09;
  },
  rough(s, t) {
    const big = hash3(Math.floor(s / 15), Math.floor(t / 15), 0, 43) < 0.18;
    const row = Math.floor(t / 5), cell = Math.floor((s + hash3(row, 0, 0, 44) * 5) / 5);
    return hash3(row, cell, 0, 45) < (big ? 0.45 : 0.08);
  },
  chipped(s, t) {
    const cs = Math.floor(s / 12.5), ct = Math.floor(t / 12.5);
    if (hash3(cs, ct, 0, 48) > 0.07) return false;
    const w = 3.75 + hash3(cs, ct, 1, 48) * 6.25, h = 2.5 + hash3(cs, ct, 2, 48) * 5;   // one dent in this 12.5 cm cell
    const ds = s - cs * 12.5 - 2.5, dt = t - ct * 12.5 - 2.5;
    return ds >= 0 && ds < w && dt >= 0 && dt < h;
  },
  ribbed(s, t, c) { return Math.floor(t / c) % 2 === 1; },
  wrinkle(s, t) {
    const row = Math.floor(t / 2.5), seg = Math.floor((s + hash3(row, 0, 0, 46) * 40) / 5);
    return hash3(row, seg, 0, 47) < 0.06;
  },
};
// for a face facing along `axis`: [along the grain, across it] (streaks lie horizontal on walls, along x on tops)
const ALONG = [[2, 1], [0, 2], [0, 1]];
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]];   // (bottoms are left alone)

export function addRelief(v) {
  const cells = v.cells, reliefOf = new Map(), sink = [], sunk = new Set();
  const KEEP = 2;                       // solid cubes always left behind a dent (so it can never go through a panel)
  const at = (i, j, k) => cells.get(i, j, k);
  const solid = (c) => c != null && material(c).kind !== 'glass' && material(c).kind !== 'beam';                      // ('hidden' lining counts)
  const shows = (c) => solid(c) && c !== 'hidden';
  cells.forEach((i, j, k, c) => {
    if (!reliefOf.has(c)) reliefOf.set(c, RELIEF[material(c).relief] || null);
    const fn = reliefOf.get(c);
    if (!fn) return;
    const p = [i, j, k], key = pack(i, j, k);
    for (const d of DIRS) {
      if (at(p[0] + d[0], p[1] + d[1], p[2] + d[2]) != null) continue;               // not open on this side
      let behind = 0;                                                                  // solid, not-yet-dented depth
      while (behind < KEEP + 2 && solid(at(p[0] - d[0] * (behind + 1), p[1] - d[1] * (behind + 1), p[2] - d[2] * (behind + 1)))
        && !sunk.has(pack(p[0] - d[0] * (behind + 1), p[1] - d[1] * (behind + 1), p[2] - d[2] * (behind + 1)))) behind++;
      if (behind < KEEP || sunk.has(key)) break;                                   // too thin to dent
      let seen = 0;                                  // drawn cubes behind: a dent must never bare the hidden lining
      while (seen < behind && shows(at(p[0] - d[0] * (seen + 1), p[1] - d[1] * (seen + 1), p[2] - d[2] * (seen + 1)))) seen++;
      const axis = d[0] ? 0 : d[1] ? 1 : 2, [a, b] = ALONG[axis];
      let flat = true;                                                                // the middle of a flat face?
      for (const [u, s] of [[a, 1], [a, -1], [b, 1], [b, -1]]) {
        const q = [...p]; q[u] += s;
        if (at(q[0], q[1], q[2]) !== c || at(q[0] + d[0], q[1] + d[1], q[2] + d[2]) != null) { flat = false; break; }
      }
      const depth = flat ? Number(fn((p[a] + 0.5) * v.cube, (p[b] + 0.5) * v.cube, v.cube)) : 0;
      for (let n = 0; n < Math.min(depth, behind + 1 - KEEP, seen); n++) {               // never through: KEEP cubes stay
        const q = [p[0] - d[0] * n, p[1] - d[1] * n, p[2] - d[2] * n];
        sink.push(q); sunk.add(pack(...q));
      }
      break;
    }
  });
  for (const q of sink) cells.delete(q[0], q[1], q[2]);
  return v;
}

// run a model file's build() on a fresh canvas at `res` cubes per metre (then sink its surface relief)
// (layout: { id: { x, y, z, rot } } placements moved in the preview, see v.add)
export function buildModel(def, opts = {}, res = 80, layout = null) {
  if (!def || typeof def.build !== 'function') throw new Error('A model file must export default { name, build(v, opts) { ... } }.');
  const v = new Voxels(res);
  v.layout = layout;
  def.build(v, opts);
  // pieces added in the preview (layout.$added: { id: { model: path, opts, x, y, z, rot, mirror } })
  for (const [id, e] of Object.entries(layout?.$added || {})) {
    const d = library.find?.(e.model);
    if (d) v.add(d, e.x, e.y, e.z, { rot: e.rot, id, opts: e.opts || {}, mirror: e.mirror, when: e.when || null });
  }
  if (def.relief !== false) addRelief(v);
  return v;
}
