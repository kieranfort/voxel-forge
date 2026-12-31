/* voxel-forge
{"name":"Little robot","by":"Voxel Forge","about":"It waves. Nobody knows what its button does.","category":"fantasy","tags":["robot","toy","science fiction"]}
*/
export default {
  name: 'Little robot', detail: 'high', freeStanding: true,
  variants: [{ id: 'orange', label: 'Orange', opts: { body: '#e8792b' } }, { id: 'mint', label: 'Mint', opts: { body: '#5cbfa3' } }, { id: 'white', label: 'White', opts: { body: '#e3e6ea' } }],
  build(v, { body = '#e8792b' } = {}) {
    const B = `@body:gloss:${body}`, D = '#3b3f4a', S = 'steel', X = 40, Z = 25;
    v.part('Legs', () => {
      for (const s of [-1, 1]) { v.rbox(X + s * 12 - 8, 0, Z - 11, 16, 9, 24, D, 3); v.box(X + s * 12 - 8, 0, Z - 11, 16, 2.5, 24, '#22242b'); for (let i = 0; i < 4; i++) v.cyl(X + s * 12, 9 + i * 3.4, Z, i % 2 ? 4.4 : 5.4, 3.4, i % 2 ? D : S); }
    });
    v.part('Body', () => {
      v.rbox(X - 21, 22, Z - 14, 42, 36, 28, B, 5); v.box(X - 21, 26, Z - 14.6, 42, 2.5, 29.2, D); v.rbox(X - 15, 33, Z + 12.5, 30, 20, 3, '#f2efe6', 2); v.box(X - 12, 47, Z + 15, 13, 2.5, 1.3, D); for (let i = 0; i < 3; i++) v.box(X - 12 + i * 4.4, 36, Z + 15, 3, 3 + i * 3, 1.3, ['#54b86b', '#efc141', '#d9443a'][i]); v.cyl(X + 8, 40, Z + 15, 4, 2.6, '#d9443a', 'z'); v.rbox(X - 13, 30, Z - 21, 26, 24, 8, D, 3); for (const y of [36, 41, 46]) v.box(X - 9, y, Z - 22, 18, 2.5, 2, '#62e3f2');
    });
    v.part('Neck', () => {
      for (let i = 0; i < 3; i++) v.cyl(X, 58 + i * 2.5, Z, i % 2 ? 6 : 7.5, 2.5, i % 2 ? D : S);
    });
    v.part('Head', () => {
      v.rbox(X - 23, 65, Z - 16, 46, 32, 32, B, 7); v.rbox(X - 18, 70, Z + 13, 36, 21, 5, '#16181f', 3); for (const s of [-1, 1]) { v.cyl(X + s * 9, 82, Z + 17, 5, 2, '#62e3f2', 'z'); v.cyl(X + s * 9, 82, Z + 18.4, 2.2, 1.3, '#eaffff', 'z'); v.cyl(s > 0 ? X + 22 : X - 27, 81, Z, 7, 5, S, 'x'); v.cyl(s > 0 ? X + 26 : X - 28.5, 81, Z, 3.6, 2.5, '#d9443a', 'x'); } for (let i = -4; i <= 4; i++) v.box(X + i * 1.7 - 0.8, 73.5 + (i * i) / 9, Z + 17, 1.7, 1.7, 1.6, '#62e3f2');
    });
    v.part('Antenna', () => {
      v.column(X + 6, Z, 97, 1.3, 13, S); v.sphere(X + 6, 113, Z, 4, 'neon_red');
    });
    const arm = (pts) => { for (let i = 0; i + 1 < pts.length; i++) v.tube([pts[i], pts[i + 1]], D, 3.4); for (const p of pts) v.sphere(...p, 5, S); }, hand = (x, y, z, up) => { v.sphere(x, y, z, 6, B); for (const k of [-1, 0, 1]) v.box(x + k * 4 - 1.5, up ? y + 4 : y - 11, z - 1.5, 3, 7, 3, D); };
    v.part('Arms', () => {
      arm([[X - 24, 52, Z], [X - 32, 38, Z + 3], [X - 31, 26, Z + 8]]); hand(X - 31, 21, Z + 9, false); arm([[X + 24, 52, Z], [X + 36, 56, Z + 2], [X + 39, 73, Z + 5]]); hand(X + 40, 79, Z + 6, true);
    });
    v.light(X, 82, Z + 24, { color: '#62e3f2', intensity: 2, range: 2 });
  },
};
