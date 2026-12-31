// Shared bits for models (files starting with _ are helpers, not models). All in cm.

// A raised panel on a flat front face whose surface is at z (the face's cubes are just behind z): the edge is sunk one
// cube and the middle ("field", `inset` cm in) comes back up flush, in its own colour. Doors, cabinets, wainscot.
// (dir = -1: the face looks along -z instead, its cubes just in front of z)
export function panel(v, x, y, z, w, h, field, { inset = 3, groove = null, dir = 1 } = {}) {
  const c = v.cube, layer = (n) => (dir > 0 ? z - n * c : z + (n - 1) * c);
  v.carve(x, y, layer(1), w, h, c);
  if (groove) v.box(x, y, layer(2), w, h, c, groove);
  v.box(x + inset, y + inset, layer(1), w - 2 * inset, h - 2 * inset, c, field);
}

// a hollow round shell (lamp shades, cups): radius r(h) at height h above y, wall t thick; open top and bottom
export function shell(v, cx, y, cz, height, r, c, t = v.cube) {
  const R = Math.max(r(0), r(height)) + t;
  v.fill(cx - R, y, cz - R, R * 2, height, R * 2, (x, yy, z) => {
    const d = Math.hypot(x - cx, z - cz), want = r(yy - y);
    return d <= want + t / 2 && d >= want - t / 2 ? c : undefined;
  });
}

// a glass box (case tops, showcases): glass panes on the sides and top, open at the bottom, edges in `frame`.
// Draw it BEFORE the things inside it (it clears its own inside).
// (panes 2 cubes thick, so they read as glass with an edge, not a flat sheet; the frame at least 3 cubes)
export function glassBox(v, x, y, z, w, h, d, frame = 'metal_dark', t = 3 * v.cube) {
  const c = 2 * v.cube;
  t = Math.max(t, 3 * v.cube);
  v.box(x, y, z, w, h, d, 'glass');
  v.carve(x + c, y, z + c, w - 2 * c, h - c, d - 2 * c);
  v.frame(x, y, z, w, h, d, frame, t);
}

// small valuables for cases and shelves, each standing on y around (cx, cz), about 8 to 10 cm across
const GEMS = ['ruby', 'sapphire', 'emerald'];
export const ITEMS = {
  ring(v, cx, y, cz, R) {
    const metal = R() < 0.6 ? 'gold' : 'silver', gem = GEMS[Math.floor(R() * 3)];
    v.box(cx - 3.75, y, cz - 3.75, 7.5, 3.75, 7.5, 'velvet');                       // ring box
    v.fill(cx - 3.1, y + 3.75, cz - 0.6, 6.25, 6.25, 1.25, (x, yy) => {
      const r = Math.hypot(x - cx, yy - (y + 6.9));
      return r <= 3.1 && r >= 1.8 ? metal : undefined;
    });
    v.sphere(cx, y + 10.6, cz, 1.4, gem);
  },
  watch(v, cx, y, cz, R) {
    const metal = R() < 0.5 ? 'gold' : 'silver';
    v.box(cx - 1.9, y, cz - 6.25, 3.75, 1.25, 12.5, R() < 0.5 ? 'leather' : metal);
    v.column(cx, cz, y, 3.1, 2.5, metal);
    v.column(cx, cz, y + 1.25, 2.2, 1.25, R() < 0.3 ? 'black' : 'cream');
    v.box(cx, y + 1.25, cz, 1.25, 1.25, 1.25, 'black');
  },
  chain(v, cx, y, cz, R) {
    const metal = R() < 0.7 ? 'gold' : 'silver', pts = [];
    for (let a = 0; a <= 24; a++) pts.push([cx + Math.cos(a / 24 * Math.PI * 2) * 3.75, y + 0.6, cz + Math.sin(a / 24 * Math.PI * 2) * 3.1]);
    v.tube(pts, metal, 0.7);
    v.sphere(cx, y + 1.25, cz + 3.75, 1.3, GEMS[Math.floor(R() * 3)]);
  },
  gold(v, cx, y, cz) {
    v.box(cx - 3.75, y, cz - 2.5, 7.5, 2.5, 5, 'gold');
    v.box(cx - 2.5, y + 2.5, cz - 1.25, 5, 1.25, 2.5, 'gold');
  },
  coins(v, cx, y, cz, R) {
    v.column(cx - 1.9, cz, y, 1.9, 1.25 * (1 + Math.floor(R() * 4)), 'gold');
    v.column(cx + 2.5, cz + 1.25, y, 1.9, 1.25 * (1 + Math.floor(R() * 3)), R() < 0.5 ? 'gold' : 'silver');
  },
  gadget(v, cx, y, cz, R) {                                                         // a phone or handheld game
    const body = ['black', 'charcoal', 'plastic_beige'][Math.floor(R() * 3)];
    v.box(cx - 3.1, y, cz - 4.4, 6.25, 1.25, 8.75, body);
    v.box(cx - 1.9, y + 0.01, cz - 3.1, 3.75, 1.25, 3.75, 'screen_blue');
  },
};
// fill a w x d area (corner x, z) on top of y with valuables, on a grid, some spots left empty
export function trinkets(v, x, y, z, w, d, seed, kinds = Object.keys(ITEMS), { empty = 0.25, cell = 12.5 } = {}) {
  const R = v.rand(seed), cols = Math.max(1, Math.floor(w / cell)), rows = Math.max(1, Math.floor(d / cell));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (R() < empty) continue;
    const k = kinds[Math.floor(R() * kinds.length)];
    ITEMS[k](v, x + (c + 0.5) * w / cols, y, z + (r + 0.5) * d / rows, R);
  }
}

// a block drawn as its six outer skins only (`skin` cm thick, 2.5 by default so surface relief can sink into it),
// lined inside with one cube of 'hidden' (solid, never drawn) so the empty inside makes no faces: looks the same as
// v.box but costs far fewer cubes and triangles. Walls, floors, plinths of whole rooms.
export function hollow(v, x, y, z, w, h, d, c, skin = 2.5) {
  const skins = (t, col) => {
    v.box(x, y, z, w, t, d, col); v.box(x, y + h - t, z, w, t, d, col);
    v.box(x, y, z, t, h, d, col); v.box(x + w - t, y, z, t, h, d, col);
    v.box(x, y, z, w, h, t, col); v.box(x, y, z + d - t, w, h, t, col);
  };
  skins(skin + v.cube, 'hidden');
  skins(skin, c);
}

// THE VEGAS LOOK for the older wooden props: woods become black / red lacquer, brass becomes gold. A model with a
// `vegas` option calls this at the end of build(): if (vegas) vegasLook(v);
export const VEGAS = { wood: 'lacquer', wood_dark: 'lacquer', wood_light: 'lacquer_red', wood_red: 'lacquer_red', brass: 'gold', leather: 'velvet_red', counter_top: 'marble_dark' };
export function vegasLook(v) { v.paint((x, y, z, c) => VEGAS[c] ?? c); }

// keep a piece's box w x h x d even where its corners are cut away (cut floors and ceilings): a 'hidden' cube (solid,
// never drawn) in each empty corner, so it is still centred where a building places it
export function pin(v, w, h, d) {
  const c = v.cube;
  for (const x of [0, w - c]) for (const y of [0, h - c]) for (const z of [0, d - c]) if (!v.has(x + c / 2, y + c / 2, z + c / 2)) v.box(x, y, z, c, c, c, 'hidden');
}

// a recolourable colour: part of paint slot `slot` (src/core/palette.js PAINT SLOTS) in a finish (gloss, satin, alloy,
// rubber, griptape, or any matte or metal palette name) and a colour ('#rrggbb'; none: the finish's own)
export const paint = (slot, finish, colour = null) => `@${slot}:${finish}${colour ? `:${colour}` : ''}`;
// all of a model's slots at once: { accent: ['gloss', '#18b8ae'], ... } with `colors` ({ accent: '#ff0000' }) over them
export const paints = (slots, colors = {}) => Object.fromEntries(Object.entries(slots).map(([s, [finish, colour]]) => [s, paint(s, finish, colors?.[s] || colour)]));
