// THE OFFICE: four floors of pale stone and long blue windows, OFFICE over the roof's edge, palms and a hedge round it.
// In u (12.5 cm); the front faces +z.
import { building, dim, blend, hash3, spr, pics, car, dummy, K, U } from './_block.js';
const C = '#c3a094', CL = '#dab9ab', CM = '#a4857b', CD = '#76605b', N = '#2c2530', VT = '#54475a', VTL = '#685a6e', ROOF = '#2d2736', ST = '#5c6470';
export default building('Office', { W: 163, H: 136, D: 135, x: [-64, 64], z: [-56, 45] }, (c, far) => {
  const { B, P } = c; c.ground(3, '#7a6462', '#574745', 10); c.walls(3, 112, C, { p: 0.05, light: CL, dark: CM }); c.ring(1, 3, 9, CM);
  c.ledge(28, CL, { o: 4, h: 5 }); for (const y of [54, 78]) { c.ring(2, y, y + 5, CL); c.ring(1, y - 1, y, CD); } c.ledge(101, CL, { o: 3, h: 4 }); c.ring(1, 105, 112, N); c.roof(104, 10, ROOF, { t: 5, cap: CL, o: 2 });
  for (const s of c.sides) { const [a, b] = c.span(s); c.piers(s, s === 'front' || s === 'back' ? [-24, 24] : [-20, 12], 3, 101, CL, { w: 8, d: 3 }); c.piers(s, [a + 4, b - 4], 3, 112, C, { w: 9, d: 3 }); }
  for (const x of [-69, 60]) for (const z of [-61, 40]) { B(x, x + 10, 100, 121, z, z + 10, C); B(x - 1, x + 11, 119, 122, z - 1, z + 11, CL); B(x + 1, x + 9, 122, 125, z + 1, z + 9, CM); }
  const o = { tint: 'night', cols: 4, rows: 3, deep: 2, share: [0.14, 0.2, 0.28], sill: CL }, ys = [9, 36, 60, 84];
  c.rows('front', [[-43, 13], [43, 13]], ys, 13, 17, o); c.rows('front', [[0, 19]], ys.slice(1), 19, 17, { ...o, cols: 6 }); c.rows('back', [[-43, 13], [0, 18], [43, 13]], ys, 13, 17, o); for (const s of ['left', 'right']) c.rows(s, [[-37, 11], [-4, 11], [29, 11]], ys, 11, 17, o);
  c.doors(-19, 19, 3, 25, 3, { tint: 'warm', panel: '#8a4a2a', leaves: 4, transom: 0, frame: '#3a1c14', handle: '#e0b860', jamb: CM }); P('front')(-26, 26, 26, 28, 0, 9, CM); P('front')(-28, 28, 28, 32, 0, 10, CL); if (!far) c.Q('front')(-24, 24, 25.5, 26, 1, 8, 'out_lamp');
  c.board(-29, 29, 100, 121, CL, C, { n: 1, d: 4, f: 3 }); B(-28, 28, 104, 119, 40, 46, CM); c.word('OFFICE', 0, 105, 7, 11, 50, { gap: 1.5, st: 2, col: ST, hi: '#8a94a2', edge: '#3a2c2a', wide: { I: 0.6 } });
  for (const [x, z, q, d, y] of [[-55, 14, 22, 20, 136], [8, 18, 18, 18, 133], [30, 4, 16, 16, 128], [-48, -42, 20, 20, 130], [26, -44, 20, 20, 130]]) c.unit(x, x + q, z, z + d, 104, y, VT, { lid: VTL }); for (const x of [-20, 18]) B(x, x + 4, 119, 125, 41, 45, CM);
  for (const [x, z, y, r] of [[-68, 57, 57, 10], [71, 40, 66, 10], [-38, 60, 42, 7], [48, 60, 42, 7], [70, -50, 62, 10], [-70, -50, 60, 10]]) c.palm(x, z, 3, y, r, { seed: Math.abs(x) });
  for (const [a, b] of [[-62, -30], [30, 62]]) c.beds([[a, b, 49, 55]], 3, '#5b7a34', { h: 2, up: 4 }); for (const s of ['left', 'right', 'back']) { const [a, b] = c.span(s); c.moss(s, a, b, 3, 5, { seed: 8, deep: 3, p: 0.2 }); }
  c.done({ roof: 104, tone: [C, CL, CM], mix: { [C]: [[0.18, CL], [0.38, CM]], [CL]: [[0.22, C]], [CM]: [[0.25, C]], [VT]: [[0.25, VTL]], [ROOF]: [[0.2, '#383143']] } });
});
