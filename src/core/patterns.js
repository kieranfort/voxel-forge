// SURFACE PATTERNS: the repeating grey textures that give every surface several shades of its colour.
// One texel = one `px` block (forge.config.js; x the palette's `cell`), so it stays chunky pixel-art at any detail.
// Every pattern tiles seamlessly and is quantised to a few brightness steps (pixel-art shading, not smooth noise).
//   noise    the default: speckle plus soft patches (leaves, paint, plastics)
//   wood     long grain streaks that waver, boards of slightly different shade, a few knots
//   stone    blotchy, cloudy patches (plaster, tiles, terracotta, soil)
//   fabric   a fine weave over soft mottling (velvet, rugs, leather)
//   brushed  fine streaks in one direction (metals)
// and DRAWN patterns (exact shades, not noise; their motifs repeat every 32 or 64 texels, so with a 2.5 cm px they
// line up across pieces that are 80 / 160 / 320 cm wide, like the casino's floor and wall kit):
//   carpet   casino carpet: medallions on a diamond lattice with small flowers (with its HUE: gold on deep red)
//   damask   wallpaper: an ogee lattice of flowers, a shade lighter than the ground
//   marble   cream marble: soft clouds crossed by thin dark veins
//   tiles    square 40 cm tiles with dark grout lines (restrooms)
// Streaky patterns (wood, brushed) run horizontally on walls and fronts, and along x on tops (mesh.js turns the UVs).
import { hash3 } from './voxels.js';

export const PATTERN_SIZE = 64;
// WEATHERING, for a gritty city: every grain is stronger by `grit` (capped at 0.6), and a layer of
// grime (soft dark blotches and dirt specks, 3 levels) darkens up to `grime` of the colour. Glow and glass are clean.
export const WEATHER = { grit: 1.8, grime: 0.38 };
export const PATTERNS = ['noise', 'wood', 'stone', 'fabric', 'brushed', 'carpet', 'damask', 'marble', 'tiles', 'smudge', 'carpet_plum', 'damask_plum', 'brick', 'planks', 'subway', 'hex', 'quilt', 'weave', 'blocks'];
export const STREAKY = new Set(['wood', 'brushed', 'planks', 'blocks']);
// hue shift per pattern, the pixel-art way: darker shades a little richer and warmer, lighter ones a little golden.
// [green, blue] change per step of shade (red stays): at the darkest shade green is cut by `g`, blue by `b`.
export const HUE = { wood: [0.16, 0.3], stone: [0.06, 0.12], fabric: [0.08, 0.1], carpet: [0.9, 0.97], damask: [0.1, 0.12], marble: [0.04, 0.1],
  // (the _plum versions: the same drawings, their dark shades going plum (green cut, blue kept) instead of red)
  carpet_plum: [0.92, 0.25], damask_plum: [0.3, 0.02], brick: [0.2, 0.3] };
const N = PATTERN_SIZE, TAU = Math.PI * 2;

const wrap = (i, n) => ((i % n) + n) % n;
const smooth = (t) => t * t * (3 - 2 * t);
// smooth value noise on a lattice of `cell` texels that tiles every N texels (cell must divide N)
function vnoise(x, y, cell, seed, cellY = cell) {
  const nx = N / cell, ny = N / cellY, gx = x / cell, gy = y / cellY;
  const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = smooth(gx - x0), fy = smooth(gy - y0);
  const h = (i, j) => hash3(wrap(i, nx), wrap(j, ny), 3, seed) * 2 - 1;
  const a = h(x0, y0) + (h(x0 + 1, y0) - h(x0, y0)) * fx;
  const b = h(x0, y0 + 1) + (h(x0 + 1, y0 + 1) - h(x0, y0 + 1)) * fx;
  return a + (b - a) * fy;
}
const speck = (x, y, seed) => hash3(x, y, 11, seed) * 2 - 1;
// the shortest distance between two texel positions on the repeating tile
const wd = (a, b) => { const d = Math.abs(a - b) % N; return Math.min(d, N - d); };

// value at texel (u, v): streaks run along v
const RAW = {
  noise: (u, v) => speck(u, v, 1) * 0.65 + vnoise(u, v, 8, 2) * 0.55,
  smudge: (u, v) => Math.max(0, vnoise(u + v, v, 16, 21) * 0.9 - 0.15) + vnoise(u, v, 4, 22) * 0.2,     // glass: soft wiped smears
  stone: (u, v) => vnoise(u, v, 16, 3) * 0.6 + vnoise(u, v, 8, 4) * 0.4 + vnoise(u, v, 4, 5) * 0.25 + speck(u, v, 6) * 0.3,
  fabric: (u, v) => ((u + v) % 2 ? 0.28 : -0.28) + vnoise(u, v, 8, 7) * 0.5 + speck(u, v, 8) * 0.3,
  brushed: (u, v) => vnoise(u, v, 2, 9, 32) * 0.55 + speck(u, Math.floor(v / 8), 10) * 0.45 + vnoise(u, v, 16, 11) * 0.3,
  wood: (u, v) => {
    const board = Math.floor(u / 8);                                    // boards 8 texels wide
    // the grain wanders sideways one texel now and then, so the lines stay long and straight like real boards
    const x = u + Math.round(Math.sin(TAU * v / N + board * 1.7) * 0.9 + Math.sin(TAU * 3 * v / N + board) * 0.4);
    let val = (hash3(wrap(x, N), 0, 0, 12) * 2 - 1) * 0.6                // a line per texel column
      + vnoise(x, v, 2, 13, 64) * 0.35                                  // wider bands
      + (hash3(board, 0, 0, 14) - 0.5) * 0.8                             // each board its own shade
      + speck(u, v, 15) * 0.08;
    for (const [ku, kv] of [[9, 14], [37, 44], [54, 6]]) {               // knots, with a dark ring round them
      const d = Math.hypot(wd(u, ku) / 1.2, wd(v, kv) / 2.6);
      if (d < 1) val -= 1.4 * (1 - d * 0.5);
      else if (d < 1.8) val -= 0.5;
    }
    return val;
  },
};

// DRAWN patterns: each returns one of the 5 steps (-1, -0.5, 0, 0.5, 1) directly
const ring = (u, v, cu, cv) => Math.hypot(wd(u, cu), wd(v, cv));
const DRAWN = {
  carpet: (u, v) => {                                                    // 64 texels = one repeat
    const a = (u + v) % 32, b = ((u - v) % 32 + 32) % 32;               // the diamond lattice
    const r = Math.min(ring(u, v, 0, 0), ring(u, v, 32, 32));           // medallions on the lattice crossings
    const f = Math.min(ring(u, v, 0, 32), ring(u, v, 32, 0));           // flowers in the middle of each diamond
    if (r < 2) return 1;
    if (r < 3.2) return -1;
    if (r >= 5 && r < 6.5) return 1;                                     // gold ring
    if (r < 5) return (wd(u, 0) < 1 || wd(v, 0) < 1 || wd(u, 32) < 1 || wd(v, 32) < 1) ? 1 : 0;   // a cross inside
    if (r < 8) return (Math.floor(Math.atan2(v % 32 - 16, u % 32 - 16) * 4) % 2) ? -0.5 : -1;
    if (f < 1.5) return 1;
    if (f < 4.5 && (wd(u, 0) < 1 || wd(v, 0) < 1 || wd(u, 32) < 1 || wd(v, 32) < 1)) return 0.5;   // petals
    if (f < 4.5 && Math.abs(wd(u, 0) - wd(v, 32)) < 1.2) return 0;
    if (a === 0 || b === 0) return 0.5;                                  // the lattice lines
    if (a === 1 || b === 1 || a === 31 || b === 31) return -1;
    return hash3(u, v, 21, 5) < 0.12 ? -0.5 : -1;                        // the ground, a little speckled
  },
  damask: (u, v) => {                                                    // 32 texels = one repeat
    const x = u % 32, y = v % 32, cx = Math.abs(x - 16), cy = y - 16;
    const ogee = Math.abs(cx - 10 * Math.cos((y / 32) * TAU) ** 2 - 2) < 1;            // the curving lattice
    const bud = Math.hypot(cx / 1.4, (cy + 2) / 2.6) < 3 || Math.hypot(cx, cy - 6) < 1.5;   // a flower in each cell
    const leaf = Math.hypot(cx - 3.5, cy + 6) < 1.7;
    if (ogee || bud || leaf) return 1;
    if (Math.hypot(cx / 1.4, (cy + 2) / 2.6) < 3.8) return -0.5;
    return hash3(u, v, 22, 6) < 0.15 ? -0.5 : 0;
  },
  marble: (u, v) => {
    const w = vnoise(u, v, 16, 23) * 9 + vnoise(u, v, 8, 24) * 3;
    const vein = Math.abs(((u + v * 0.6 + w) % 32 + 32) % 32 - 16) < 0.7;
    const vein2 = Math.abs(((u * 0.5 - v + w * 1.4) % 64 + 64) % 64 - 32) < 0.6;
    if (vein) return -1;
    if (vein2) return -0.5;
    const c = vnoise(u, v, 16, 25) * 0.7 + vnoise(u, v, 4, 26) * 0.3;
    return c > 0.35 ? 1 : c > -0.1 ? 0.5 : 0;
  },
  tiles: (u, v) => {                                                     // 16-texel (40 cm) tiles
    if (u % 16 === 0 || v % 16 === 0) return -1;
    const t = hash3(Math.floor(u / 16), Math.floor(v / 16), 0, 27);
    return (u % 16 === 1 || v % 16 === 1) ? 1 : t < 0.3 ? 0 : 0.5;
  },
};
// bricks in running bond: 8 x 4 texels each with its mortar (with cell 0.4 at room grain: 24 x 12 cm), every brick
// its own shade, a few chipped
DRAWN.brick = (u, v) => {
  const row = Math.floor(v / 4), off = (row % 2) * 4, col = Math.floor((u + off) / 8);
  if (v % 4 === 3 || (u + off) % 8 === 7) return -1;                    // mortar
  const t = hash3(col % 8, row, 0, 31);
  if (hash3(u, v, 3, 32) < 0.04) return -0.5;                           // chips
  return t < 0.25 ? 0 : t < 0.6 ? 0.5 : 1;
};
// floorboards: boards 8 texels wide (20 cm on a floor at 2.5 cm a texel) running along v (streaky: along the room),
// each length of board its own shade with a few grain lines, dark seams between them and staggered end joints
DRAWN.planks = (u, v) => {
  const b = Math.floor(u / 8), off = Math.floor(hash3(b, 0, 0, 41) * 64), seg = Math.floor(((v + off) % 64) / 32);
  if (u % 8 === 0) return -1;                                              // the seam between boards
  if ((v + off) % 32 === 0) return -1;                                     // an end joint
  const t = hash3(b, seg, 0, 42), line = hash3(u, seg, 0, 43);
  const base = t < 0.2 ? -0.5 : t < 0.55 ? 0 : t < 0.85 ? 0.5 : 1;
  if (line < 0.18) return Math.max(-1, base - 0.5);                        // a darker grain line down the board
  if (u % 8 === 1) return Math.min(1, base + 0.5);                         // the board's lit edge
  return base;
};
// wall tiles in a brick bond: 8 x 4 texels, pale grout, each tile with a lit top edge (kitchens, bathrooms)
DRAWN.subway = (u, v) => {
  const row = Math.floor(v / 4), off = (row % 2) * 4;
  if (v % 4 === 3 || (u + off) % 8 === 7) return -0.5;                     // grout
  if (v % 4 === 0) return 1;
  return hash3(Math.floor((u + off) / 8), row, 0, 44) < 0.3 ? 0 : 0.5;
};
// small hexagon floor tiles (bathrooms): rows of hexes 8 texels apart, every other row shifted half a tile
DRAWN.hex = (u, v) => {
  let best = 1e9, next = 1e9, id = 0;
  for (let j = Math.floor(v / 8) - 1; j <= Math.floor(v / 8) + 1; j++) for (let i = Math.floor(u / 8) - 1; i <= Math.floor(u / 8) + 1; i++) {
    const cu = i * 8 + (((j % 2) + 2) % 2) * 4 + 4, cv = j * 8 + 4, d = Math.hypot(u + 0.5 - cu, (v + 0.5 - cv) * 1.15);
    if (d < best) { next = best; best = d; id = hash3(wrap(i, 8), wrap(j, 8), 0, 45); } else if (d < next) next = d;
  }
  if (next - best < 0.9) return -1;                                         // grout
  return id < 0.15 ? 0 : id < 0.3 ? 1 : 0.5;
};
// a stitched quilt: 16-texel squares with a stitch line round each and a soft puff in the middle (bed covers)
DRAWN.quilt = (u, v) => {
  const a = u % 16, b = v % 16;
  if (a === 0 || b === 0) return -1;
  if (a === 1 || b === 1 || a === 15 || b === 15) return -0.5;
  const r = Math.hypot(a - 8, b - 8);
  return r < 4 ? 1 : r < 6.5 ? 0.5 : 0;
};
// a woven rug: a border band and a little diamond field (rugs, mats)
DRAWN.weave = (u, v) => {
  const a = (u + v) % 16, b = ((u - v) % 16 + 16) % 16;
  if (a === 0 || b === 0) return 1;
  if (a === 8 && b === 8) return 1;
  return (u + v) % 2 ? 0 : -0.5;
};
// THE CARS' LOOK: every cube to be seen, laid like bricks one to three cubes wide, each its own shade, a lit edge on top and at one side, a dark seam below and at the other.
// 4 texels a cube (the `car` detail level: 5 cm cubes, 1.25 cm texels); u is up, v along
DRAWN.blocks = (u, v) => {
  const row = Math.floor(u / 4), cut = (c) => hash3(wrap(c, 16), row, 0, 51) < 0.62 || wrap(c, 4) === 0, c = Math.floor(v / 4);
  let a = c; while (!cut(a)) a--;
  const first = v % 4 === 0 && a === c, last = v % 4 === 3 && cut(c + 1);
  if (u % 4 === 0 || first) return -1;
  const s = (hash3(wrap(a, 16), row, 0, 52) - 0.5) * 0.7;
  return Math.min(1, u % 4 === 3 ? 0.65 + s * 0.6 : last ? 0.3 + s : s - 0.05);
};
DRAWN.carpet_plum = DRAWN.carpet; DRAWN.damask_plum = DRAWN.damask;   // (same drawings, own hue: HUE)

// the grime layer as N x N values: 0 (clean), 0.5, 1 (dirtiest)
let grimeCache = null;
export function grime() {
  if (!grimeCache) {
    grimeCache = new Float32Array(N * N);
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
      const b = vnoise(u, v, 16, 31) * 0.6 + vnoise(u, v, 8, 32) * 0.3 + vnoise(u, v, 4, 33) * 0.2;
      const dirt = hash3(u, v, 34, 7) < 0.05;
      grimeCache[v * N + u] = dirt || b > 0.38 ? 1 : b > 0.1 ? 0.5 : 0;
    }
  }
  return grimeCache;
}

// the pattern as N x N values, each one of 5 steps from -1 (darkest) to 1 (brightest)
const cache = new Map();
export function pattern(name) {
  if (!cache.has(name) && DRAWN[name]) {
    const out = new Float32Array(N * N);
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) out[v * N + u] = DRAWN[name](u, v);
    cache.set(name, out);
  }
  if (!cache.has(name)) {
    const raw = RAW[name] || RAW.noise, vals = new Float32Array(N * N);
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) vals[v * N + u] = raw(u, v);
    // spread the values over the steps by rank, so every pattern uses its full range of shades
    const order = [...vals.keys()].sort((a, b) => vals[a] - vals[b]);
    const WEIGHTS = [0.1, 0.22, 0.36, 0.22, 0.1];                       // how much of the surface each shade covers
    const out = new Float32Array(N * N);
    let i = 0;
    WEIGHTS.forEach((w, s) => { const end = s === WEIGHTS.length - 1 ? order.length : i + Math.round(w * order.length); for (; i < end; i++) out[order[i]] = s / 2 - 1; });
    cache.set(name, out);
  }
  return cache.get(name);
}
