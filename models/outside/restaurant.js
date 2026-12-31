// THE RESTAURANT from the street, block by block: red brick, the long gold sign, the red and white awning, fork and spoon on the roof.
// Its box (124 x 99 x 91 u) and its door are exactly the old ones. In u; the front faces +z.
import { shop, dim, U } from './_shop.js';
const R = '#a03c2d', RL = '#bb5440', RM = '#8a3226', RD = '#6c2620', O = '#bd5f45', OL = '#d27b5a', CR = '#d3bca8', CRD = '#a58b7c', G = '#776d7e', GD = '#564e5e', ROOF = '#2d2942', SG = '#c01a20', SD = '#7c0e14', K = '#17151a', WH = '#f0e8dd';
export default {
  name: 'Restaurant', detail: 'outside', freeStanding: true, relief: false,
  variants: [{ id: '', label: 'Restaurant', opts: {} }, { id: 'far', label: 'From afar', opts: { mid: true } }, { id: 'shade', label: 'Its shadow', opts: { far: true, shade: true } }],
  build(v, { far = false, mid = false, shade = false } = {}) {
    const c = shop(v, { far, mid, shade, x: [-55, 51], z: [-41, 22] }), { B, P, ring } = c;
    c.slab(-62, 62, -45, 46, 3, '#7d7384', '#5a5262', 9);
    ring(0, 3, 77, R); ring(1, 3, 6, GD); ring(1, 6, 9, RD); ring(2, 3, 4, dim(GD, 0.85));
    for (const s of ['front', 'back', 'left', 'right']) { const [a, b] = s === 'front' || s === 'back' ? [-48, 44] : [-36, 15]; c.proud(s, a, b, 10, 43, s === 'back' ? 0.05 : 0.07, (x, y) => ((x + y) % 3 ? RL : RM), 5); c.proud(s, a, b, 51, 72, 0.06, RL, 6); }
    // corner piers: grey stone feet, orange brick up to the roof
    for (const [xa, xb] of [[-56, -48], [44, 52]]) for (const [za, zb] of [[-42, -34], [15, 23]]) { B(xa, xb, 3, 74, za, zb, RL); B(xa - 1, xb + 1, 3, 12, za - 1, zb + 1, G); B(xa - 1, xb + 1, 11, 12, za - 1, zb + 1, '#938899'); B(xa, xb, 50, 74, za, zb, O); }
    // the pale belt between the floors, the cornice, the parapet with its corner blocks
    ring(1, 43, 45, RD); ring(3, 45, 48, CR); ring(4, 46, 47, '#e4d2c0'); ring(2, 48, 49, CRD); for (const s of ['left', 'right', 'back']) { const W = P(s), [a, b] = s === 'back' ? [-54, 50] : [-42, 21]; if (!far) for (let x = a; x < b; x += 4) W(x, x + 2, 43, 45, 1, 2, CRD); }
    ring(1, 71, 73, RD); ring(2, 73, 76, O); ring(3, 75, 77, OL); B(-53, 49, 70, 77, -39, 20, null); B(-53, 49, 69, 70, -39, 20, ROOF); for (const s of ['left', 'right', 'back']) { const W = P(s), [a, b] = s === 'back' ? [-46, 42] : [-34, 13]; if (!far) for (let x = a; x < b; x += 4) W(x, x + 2, 71, 73, 1, 2, O); }
    for (const [x, t] of [[-58, 79], [45, 81]]) for (const z of [-46 + 1, 16]) { B(x, x + 9, 72, t - 2, z, z + 9, O); B(x - 0, x + 9, t - 2, t, z, z + 9, OL); B(x + 1, x + 8, t, t + 1, z + 1, z + 8, RM); }
    // side windows, two on each floor, a stone head and sill each
    for (const s of ['left', 'right']) for (const z of [-27, 0]) { c.window(s, z, 12, 28, 7, { sur: O, head: OL, sill: CR, tint: 'sky' }); c.window(s, z, 52, 66, 7, { sur: O, head: OL, sill: CR, tint: 'sky' }); }
    { const W = P('back'); for (const x of [-32, 0, 28]) { W(x - 9, x + 9, 13, 36, 0, 1, RL); W(x - 7, x + 7, 15, 34, 0, 1, RM); W(x - 9, x + 9, 53, 68, 0, 1, RL); W(x - 7, x + 7, 55, 66, 0, 1, RM); } W(42, 44, 9, 70, 0, 2, GD); for (const y of [16, 34, 56]) W(41, 45, y, y + 1, 0, 3, '#3c3644'); c.moss('back', -46, 40, 9, 5); }
    // the shop front: show windows with set tables behind them, menu boards, the red doors
    const food = (i, j, w, h) => { const x = i / w, y = j / h, d = (a, b) => Math.hypot((x - a) * 1.3, y - b); if (y < 0.24) return (i >> 1) & 1 ? '#7e1a1c' : '#97262a'; if (y < 0.3) return '#efe3d0'; for (const a of [0.22, 0.52, 0.8]) { if (Math.abs(x - a) < 0.1 && y < 0.34) return '#f7f2e8'; if (d(a, 0.38) < 0.075) return a === 0.52 ? '#e2452f' : '#d99a3a'; if (Math.abs(x - a - 0.13) < 0.018 && y < 0.5) return '#7f9fb4'; } for (const a of [0.3, 0.7]) { if (d(a, 0.8) < 0.09 && y < 0.83) return '#ffd98a'; if (Math.abs(x - a) < 0.012 && y > 0.8) return '#2a1a18'; } return y < 0.62 ? ((i >> 2) + (j >> 2)) % 5 ? '#4b2826' : '#5c322c' : null; };
    for (const x of [-36, 33]) { c.window('front', x, 10, 30, 10, { cols: 1, rows: 1, tint: 'dusk', sur: RD, sill: CR, pic: food }); P('front')(x - 12, x + 12, 6, 8, 1, 3, RM); }
    B(-18, 13, 3, 42, 21, 23, RL); c.doors(-14, 9, 3, 30, 4, { tint: 'dusk', panel: '#a02420', transom: 5, jamb: CRD });
    { const W = P('front'), q = c.Q('front'); for (const x of [-24, 15]) { W(x, x + 5, 9, 26, 1, 2, K); q(x + 0.5, x + 4.5, 9.5, 25.5, 2, 2.5, '#2f4a3c'); for (let y = 11; y < 24; y += 2) q(x + 1, x + (y % 4 === 1 ? 3 : 4), y, y + 0.5, 2.5, 3, y > 21 ? '#f6d24c' : '#e8e2d2'); } }
    c.awning('front', -53, 50, 44, 30, 14, [SG, WH], { w: 5, hang: 4, cheek: WH });
    // the long sign: a deep red box in a frame, gold letters
    { const W = P('front'); W(-47, 45, 49, 70, 0, 4, SD); W(-47, 45, 49, 70, 4, 5, SG); W(-45, 43, 51, 68, 4, 5, null); W(-45, 43, 51, 68, 3, 4, '#93131a'); W(-48, 46, 69, 71, 0, 6, '#d8383a'); W(-48, 46, 48, 50, 0, 6, '#d8383a'); for (let x = -44; x < 43; x += 6) for (const y of [49, 69]) c.Q('front')(x, x + 1, y + 0.5, y + 1.5, 6, 6.5, 'out_lamp'); }
    c.text('RESTAURANT', -42, 53.5, 7.5, 12, { gap: 0.95, st: 2, z: 26, d: 1.5, wide: { T: 0.94 } });
    // fork and spoon on the roof
    { const [a, b, z] = [-4, 27, 13]; B(a, b, 70, 99, z, z + 6, SG); B(a + 2, b - 2, 72, 97, z + 5, z + 6, null); B(a + 2, b - 2, 72, 97, z + 4, z + 5, '#a3141b'); B(a - 1, b + 1, 70, 72, z - 1, z + 7, SD); B(a, b, 98, 99, z, z + 6, '#e04a48'); B(a + 2, b - 2, 73, 96, z, z + 1, SD);
      for (const x of [a + 3, b - 5]) { for (let k = 0; k < 12; k++) B(x, x + 2, 81 - k, 83 - k, z - 1 - k, z - k, GD); }
      const w = '#fbf6ee', y = 76, f = (x0, x1, y0, y1, k = w) => c.F(x0, x1, y0, y1, z + 5, z + 6.5, k); for (const x of [a + 5, a + 8, a + 11]) f(x, x + 1.5, y + 13, y + 20); f(a + 5, a + 12.5, y + 11, y + 13); f(a + 6, a + 11.5, y + 10, y + 11); f(a + 7.75 - 0.25, a + 10, y, y + 10); f(a + 7, a + 10.5, y, y + 4);
      f(a + 19.5, a + 22, y, y + 10); f(a + 19, a + 22.5, y, y + 4); c.fine({ shape: (q) => q.fill((a + 15) * U, (y + 9) * U, (z + 5) * U, 12 * U, 12 * U, 1.5 * U, (X, Y) => { const p = Math.hypot((X / U - a - 20.75) / 4.6, (Y / U - y - 14.6) / 5.6); return p > 1 ? undefined : p > 0.72 ? w : Y / U > y + 16 && X / U < a + 20.5 ? '#fbe3e8' : '#f0afc0'; }) }); }
    // the roof: two chimneys, two boxes, a hatch
    c.unit(-38, -28, 2, 12, 69, 88, G, { slit: 'hole' }); c.unit(31, 42, -4, 7, 69, 91, G, { slit: 'hole' }); c.unit(-24, -7, 4, 14, 69, 77, G, { cap: false }); c.unit(3, 19, -28, -14, 69, 85, GD); c.unit(-44, -30, -34, -22, 69, 80, '#8a4034'); B(-14, -6, 69, 72, -34, -24, GD); B(-13, -7, 72, 73, -33, -25, G);
    // trees, planters, stones
    c.tree(-55, 34, 3, 35, 7, { seed: 3 }); c.tree(55, -28, 3, 36, 7, { seed: 8 }); c.planter(-26, -18, 25, 31, 3, 5, '#6d4433', { seed: 2 }); c.planter(14, 22, 25, 31, 3, 5, '#6d4433', { seed: 5 });
    c.planter(46, 55, 30, 37, 3, 2, '#5a5262', { seed: 7, up: 10 }); B(-46, -42, 3, 5, 27, 31, G); B(-45, -43, 5, 7, 28, 30, G); B(40, 44, 3, 6, 38, 42, G); B(41, 43, 6, 8, 39, 41, '#938899');
    c.done({ roof: 69, tone: [R, RL, RM, O, CR], mix: { [R]: [[0.18, RL], [0.38, RM], [0.43, RD]], [RL]: [[0.25, R]], [O]: [[0.2, OL], [0.4, '#b86244']], [CR]: [[0.25, '#c2a893'], [0.4, '#e0cbb8']], [G]: [[0.2, '#857b8c'], [0.4, '#685f70']], [GD]: [[0.25, '#635a6b']], [ROOF]: [[0.15, '#363150'], [0.3, '#252138']] } });
  },
};
