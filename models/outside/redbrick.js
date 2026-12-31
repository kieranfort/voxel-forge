// THE RED BRICK APARTMENTS from the street, block by block: five floors, stone round every window, white stones up the corners, iron fire escapes, a water tower.
// Their box (124 x 166 x 106 u) and door are exactly the old ones. In u; the front faces +z.
import { shop, dim, hash3, U } from './_shop.js';
const R = '#a5302a', RL = '#ba4238', RM = '#8f2622', RD = '#6d1c1b', S = '#cfc0ae', SL = '#e4d8c8', SM = '#ab9a8a', B0 = '#94796a', BL = '#a98d7c', BM = '#80675a', BD = '#5f4c43', PV = '#8b8390', PVD = '#5f5866', ROOF = '#4a4650', K = '#17151a', W = '#a85a34', G = '#a29890', GD = '#4d474e';
export default {
  name: 'Red brick apartments', detail: 'outside', freeStanding: true, relief: false,
  variants: [{ id: '', label: 'Red brick', opts: {} }, { id: 'far', label: 'From afar', opts: { mid: true } }, { id: 'shade', label: 'Its shadow', opts: { far: true, shade: true } }],
  build(v, { far = false, mid = false, shade = false } = {}) {
    const c = shop(v, { far, mid, shade, x: [-58, 50], z: [-48, 40] }), { B, P, ring } = c, sides = ['front', 'back', 'left', 'right'];
    c.slab(-62, 62, -53, 53, 4, PV, PVD, 8);
    ring(0, 4, 129, R); ring(0, 4, 37, B0); ring(1, 4, 12, BM); ring(1, 11, 12, BL); ring(2, 4, 6, BD);
    for (const s of sides) { const [a, b] = s === 'front' || s === 'back' ? [-53, 43] : [-41, 33]; c.proud(s, a, b, 13, 35, 0.07, (x, y) => ((x + y) % 3 ? BL : BM), 7); c.proud(s, a, b, 41, 120, 0.06, (x, y) => ((x + y) % 4 ? RL : S), 8); }
    // white stones up the corners, brick piers between the bays
    c.quoins(13, 37, BL, { h: 4, long: 8, short: 5, alt: S }); c.quoins(41, 121, S, { h: 4, long: 6, short: 3, alt: RL, two: true });
    for (const [s, list] of [['front', [-39, 23]], ['back', [-39, 23]], ['left', [-22, 8]], ['right', [-22, 8]]]) { const Wl = P(s); for (const a of list) { Wl(a, a + 5, 12, 37, 0, 2, BL); Wl(a, a + 5, 41, 121, 0, 2, RL); for (let y = 44; y < 118; y += 8) if (!far && hash3(a, y, s.length, 5) < 0.5) Wl(a, a + 3, y, y + 3, 0, 3, S); } }
    // the stone belt, the crown with its pale stones, the parapet
    ring(1, 36, 37, BD); ring(3, 37, 40, S); ring(4, 38, 39, SL); ring(2, 40, 41, SM); ring(1, 119, 120, RD); ring(3, 120, 122, S); ring(2, 122, 128, RL); ring(3, 128, 131, S); ring(4, 129, 130, SL);
    for (const s of sides) { const Wl = P(s), [a, b] = s === 'front' || s === 'back' ? [-54, 46] : [-44, 36]; if (!far) for (let x = a; x + 7 < b; x += 10) { Wl(x, x + 7, 123, 127, 2, 3, R); Wl(x + 2, x + 5, 124, 126, 2, 4, S); } }
    B(-56, 48, 126, 131, -46, 38, null); B(-56, 48, 125, 126, -46, 38, ROOF);
    // the windows: stone head and sill, some lit, curtains and blinds behind the glass
    let n = 0; const win = (s, a, y, w = 4) => { n++; const r = hash3(n, 3, 0, 9), kind = r < 0.36 ? 'lit' : r < 0.6 ? 'curtain' : r < 0.78 ? 'blind' : 'dark', tint = kind === 'lit' ? 'lit' : 'dusk';
      const pic = (i, j, W1, H1) => { const x = (i + 0.5) / W1, y1 = (j + 0.5) / H1, e = Math.min(x, 1 - x); if (kind === 'curtain') return e < 0.14 + (y1 > 0.5 ? 0.14 : 0) * (y1 - 0.3) ? (i & 1 ? '#d8cfc4' : '#b9aea6') : null; if (kind === 'blind') return y1 > 0.5 + (n % 3) * 0.12 ? (j & 1 ? '#cfc4b0' : '#a89c88') : null; if (kind === 'lit') return e < 0.16 ? '#c98f46' : y1 < 0.34 && x > 0.3 && x < 0.62 ? '#8a5a2c' : null; return null; };
      c.window(s, a, y, y + 13, w, { cols: 2, rows: 2, tint, sur: null, head: S, sill: S, brow: w > 3 && n % 3 === 0, pic, dot: 1, deep: 2, lip: 1 }); };
    const rows = [42, 62, 82, 103];
    for (const y of rows) { for (const x of [-48, 36]) win('front', x, y); for (const x of [-26, -11, 2, 16]) win('front', x, y); for (const x of [-48, -26, -11, 2, 16, 36]) win('back', x, y); for (const s of ['left', 'right']) for (const [z, w] of [[-33, 4], [-11, 3], [1, 3], [22, 4]]) win(s, z, y, w); }
    for (const x of [-48, -26, 36]) win('front', x, 17); for (const x of [-48, -26, 2, 16, 36]) win('back', x, 17); for (const s of ['left', 'right']) for (const [z, w] of [[-33, 4], [-11, 3], [1, 3], [22, 4]]) win(s, z, 17, w);
    // the entrance: steps between two stone cheeks, a black double door, a stone hood, two lanterns
    { B(-13, 13, 4, 8, 40, 46, SM); B(-13, 13, 4, 6, 46, 49, SM); B(-13, 13, 7, 8, 40, 46, S); B(-13, 13, 5, 6, 46, 49, S); for (const x of [-17, 13]) { B(x, x + 4, 4, 12, 40, 47, S); B(x, x + 4, 4, 8, 47, 50, S); B(x - 1, x + 5, 12, 13, 40, 48, SL); B(x - 1, x + 5, 8, 9, 47, 51, SL); }
      B(-14, 14, 8, 33, 39, 41, S); c.doors(-9, 9, 8, 29, 3, { tint: 'warm', panel: '#26242b', transom: 4, pic: (i, j, w, h) => (j / h < 0.45 ? '#2a2630' : null) }); const Wl = P('front'); Wl(-18, 18, 31, 33, 0, 7, S); Wl(-19, 19, 33, 36, 0, 8, SL); Wl(-18, 18, 36, 37, 0, 7, SM); for (const x of [-16, 14]) { Wl(x, x + 2, 27, 31, 0, 5, S); Wl(x, x + 2, 24, 27, 0, 3, S); } for (const x of [-20, 20]) c.lantern('front', x, 21); }
    // fire escapes: front and right, stairs from landing to landing
    { const lv = [41, 61, 81, 102]; lv.forEach((y, i) => { c.balcony('front', -31, 21, y, 7, { rail: 7 }); if (i) c.stairs('front', i & 1 ? 8 : -16, lv[i - 1], i & 1 ? -16 : 8, y, 2.5, 5.5); });
      const lr = [61, 81, 102]; lr.forEach((y, i) => { c.balcony('right', -16, 6, y, 5.5, { rail: 7 }); if (i) c.stairs('right', i & 1 ? 4 : -13, lr[i - 1], i & 1 ? -13 : 4, y, 2, 4.5); }); }
    // the roof: a railing, the water tower, plant rooms and chimneys
    c.railing(-57, 49, -47, 39, 131, 3.5, { step: 9 });
    { const cx = -2, cz = -5; for (const x of [-8, 7]) for (const z of [-8, 7]) { B(cx + x - 1, cx + x + 1, 126, 146, cz + z - 1, cz + z + 1, GD); } for (const y of [132, 140]) { B(cx - 8, cx + 7, y, y + 1, cz - 8, cz - 7, GD); B(cx - 8, cx + 7, y, y + 1, cz + 6, cz + 7, GD); B(cx - 8, cx - 7, y, y + 1, cz - 8, cz + 7, GD); B(cx + 6, cx + 7, y, y + 1, cz - 8, cz + 7, GD); } B(cx - 9, cx + 9, 145, 147, cz - 9, cz + 9, GD);
      const disc = (r, y0, y1, col) => v.fill((cx - r) * U, y0 * U, (cz - r) * U, 2 * r * U, (y1 - y0) * U, 2 * r * U, (x, y, z) => (Math.hypot(x / U - cx, z / U - cz) < r + 0.15 ? (typeof col === 'function' ? col(x / U - cx, z / U - cz) : col) : undefined));
      disc(8, 147, 159, (x, z) => (Math.floor((Math.atan2(z, x) / Math.PI + 1) * 13) & 1 && !far ? W : dim(W, 0.84))); if (!far) for (const y of [148, 153, 157]) disc(8.6, y, y + 1, GD); disc(9.5, 159, 160, GD); disc(8.4, 160, 162, '#5b525a'); disc(6, 162, 164, GD); disc(3.4, 164, 165, '#5b525a'); disc(1.5, 165, 166, GD); }
    c.unit(-50, -34, -38, -22, 126, 147, '#7a6f6a', { lid: '#8f8580' }); c.unit(18, 32, -30, -16, 126, 145, GD, { lid: '#625a62' }); c.unit(-20, -4, 16, 26, 126, 141, G, {}); c.unit(33, 43, 20, 30, 126, 141, G, { slit: 'hole' }); c.unit(-54, -45, 18, 27, 126, 140, G, { slit: 'hole' }); c.unit(12, 20, 14, 22, 126, 138, G, { slit: 'hole' }); c.unit(-30, -22, -4, 4, 126, 137, G, { slit: 'hole' }); c.unit(36, 44, -10, -2, 126, 138, '#7a6f6a', { slit: 'hole' });
    // planters along the front, hedges down the sides, three trees
    [[-61, -45], [-41, -34], [-31, -20], [20, 31], [44, 54]].forEach(([a, b], i) => c.planter(a, b, 43, 49, 4, 4, '#6f4030', { seed: i + 2, up: 4 })); c.planter(33, 41, 43, 48, 4, 3, SM, { seed: 11, up: 3 }); B(-43, -42, 4, 7, 44, 48, S);
    for (const [z, d] of [[-40, 12], [-6, 10], [16, 14]]) { c.planter(51, 55, z, z + d, 4, 3, '#6f4030', { seed: z + 60, up: 4 }); } for (const s of ['left', 'back']) c.moss(s, s === 'back' ? -52 : -40, s === 'back' ? 42 : 32, 6, 6, { seed: 23, deep: 2, p: 0.35 });
    c.tree(-53, 45, 7, 45, 8, { seed: 3, box: null }); c.tree(55, 22, 4, 48, 7, { seed: 6 }); c.tree(55, -24, 4, 50, 7, { seed: 9 });
    c.done({ roof: 126, tone: [R, RL, RM, B0, BL, S], mix: { [R]: [[0.18, RL], [0.38, RM], [0.42, RD]], [RL]: [[0.25, R], [0.3, S]], [S]: [[0.22, SL], [0.42, SM]], [B0]: [[0.2, BL], [0.42, BM], [0.46, BD]], [BL]: [[0.25, B0]], [SM]: [[0.3, S]], [ROOF]: [[0.2, '#56525c'], [0.35, '#3f3b45']], [G]: [[0.2, '#b2a8a0'], [0.4, '#8f857e']], [GD]: [[0.3, '#575058']] } });
  },
};
