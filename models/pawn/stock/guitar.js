// An electric guitar (or bass), front facing you, for hanging on a wall. About 1 m tall (the bass 1.1 m).
// Pickguard, pickups and frets are painted into the surface; the body outline is built from ellipses.
const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
function inBody(x, y) {
  const solid = ell(x, y, 0, 15, 15.6, 15) || ell(x, y, 0, 30, 13, 10.6) || ell(x, y, -7.5, 40, 3.75, 8.1) || ell(x, y, 7, 37.5, 3.75, 6.3);
  const cut = ell(x, y, -17.5, 25, 5, 5) || ell(x, y, 17.5, 24, 5, 5) || ell(x, y, 0, 42.5, 4.4, 7.5);
  return solid && !cut;
}
const near = (x, y, d) => !inBody(x - d, y) || !inBody(x + d, y) || !inBody(x, y - d) || !inBody(x, y + d);

export default {
  name: 'Electric guitar',
  variants: [
    { id: 'red', label: 'Red', opts: { body: 'red' } },
    { id: 'gold', label: 'Gold', opts: { body: 'guitar_yellow' } },
    { id: 'blue', label: 'Blue', opts: { body: 'blue' } },
    { id: 'bass', label: 'Blue bass', opts: { body: 'blue', bass: true } },
  ],
  build(v, { body = 'red', bass = false } = {}) {
    const T = 5, c = v.cube, guard = body === 'guitar_yellow' ? 'black' : 'white';
    v.fill(-17.5, 0, 0, 35, 50, T, (x, y, z) => {
      if (!inBody(x, y)) return;
      const front = z > T - c;
      if (front && near(x, y, c * 1.1)) return body === 'guitar_yellow' ? 'black' : 'cream';   // binding
      if (front && ell(x, y, -2.5, 21, 8.5, 11.5) && !near(x, y, c * 2.5) && y > 11) return guard;
      return body;
    });
    const pickups = bass ? [[15, 'black'], [23.75, 'black']] : [[13.75], [20], [26.25]];
    for (const [y] of pickups) {
      v.box(-4.4, y, T - c, 8.75, bass ? 3.75 : 2.5, c, 'black');
      if (!bass) for (let i = 0; i < 6; i++) v.box(-3.75 + i * 1.5, y + 1.25, T - c, 0.01, 0.01, c, 'chrome');
    }
    v.box(-5, 8.75, T, 10, 2.5, c, 'chrome');                                 // bridge
    for (const [x, y] of [[6.25, 12.5], [8.75, 8], [9.4, 16.9]]) v.cyl(x, y, T, 1.6, 2.5, 'cream', 'z');
    // neck, fretboard with frets and dots, headstock with tuners
    const nut = bass ? 92.5 : 82.5, scale = nut - 10, hw = bass ? 2.5 : 2.5;
    v.box(-hw, 30, 1.25, hw * 2, nut - 30, T - 1.25, 'wood_light');
    v.box(-hw, 30, T, hw * 2, nut - 30, c, 'wood_dark');
    const fret = (n) => nut - scale * (1 - 2 ** (-n / 12));
    for (let n = 1; fret(n) > 36; n++) v.box(-hw, fret(n), T, hw * 2, 0.01, c, 'silver');
    for (const n of [3, 5, 7, 9, 15]) v.box(-0.6, (fret(n) + fret(n - 1)) / 2, T, 0.01, 0.01, c, 'cream');
    v.box(-hw, nut, T, hw * 2, 1.25, c, 'cream');
    const keys = bass ? 4 : 6, len = bass ? 20 : 18.75;
    v.fill(-5, nut, 1.25, 10, len, T - 1.25, (x, y) => {
      const h = y - nut, half = 2.5 + Math.min(h, 6) * 0.35;
      return Math.abs(x) <= half && (h < 8 || ell(x, y, 0, nut + len * 0.58, 6, len * 0.45)) ? (body === 'guitar_yellow' ? 'black' : 'wood_light') : undefined;
    });
    for (let i = 0; i < keys; i++) {
      const side = bass ? -1 : (i % 2 ? 1 : -1), y = nut + 5.5 + (bass ? i * 3.75 : Math.floor(i / 2) * 4.5);
      v.cyl(side * 3, y, T, 0.9, c, 'chrome', 'z');
      v.cyl(side < 0 ? -8.1 : 4.4, y, 2.5, 1.3, 3.75, 'chrome', 'x');
    }
  },
};
