/* voxel-forge
{"name":"Toadstool house","by":"Voxel Forge","about":"Somebody small lives in here","category":"fantasy","tags":["mushroom","fairy tale","garden"]}
*/
export default {
  name: 'Toadstool house', detail: 'medium', freeStanding: true,
  build(v) {
    const r = v.rand(8), X = 110, Z = 105;
    v.fill(0, 0, 0, 220, 12, 210, (x, y, z) => { const d = Math.hypot((x - X) / 106, (z - Z) / 100); return d < 1 - y / 60 ? (y > 7 ? (Math.sin(x / 9) + Math.cos(z / 8) > 0.5 ? '#79a548' : '#668f3c') : '#6d4f38') : null; });
    v.lathe(X, 10, Z, [[0, 58], [12, 54], [50, 46], [95, 40], [125, 42]], '#f3e6cc'); v.paint((x, y, z, c) => (c === '#f3e6cc' && Math.sin(Math.atan2(z - Z, x - X) * 26) > 0.75 ? '#e2d0ae' : c));
    v.fill(0, 118, 0, 220, 100, 210, (x, y, z) => { const h = y - 122, d = Math.hypot(x - X, z - Z), R = 98 * Math.sqrt(Math.max(0, 1 - (h / 88) ** 2)); if (h < 0) return d < 90 && d > 36 ? (Math.sin(Math.atan2(z - Z, x - X) * 40) > 0 ? '#f7ecd6' : '#dcc9a5') : null; return d < R ? '#cf2f2c' : null; });
    const dots = [[0, 86, 19], [0.6, 52, 15], [1.9, 56, 17], [3.1, 50, 14], [4.3, 58, 16], [5.4, 48, 15], [1.2, 20, 13], [2.5, 22, 12], [3.7, 18, 13], [4.9, 22, 12], [6, 18, 12]].map(([a, h, s]) => { const R = 98 * Math.sqrt(1 - (h / 88) ** 2); return [X + Math.cos(a) * R, 122 + h, Z + Math.sin(a) * R, s]; });
    v.paint((x, y, z, c) => (c !== '#cf2f2c' ? c : dots.some(([a, b, d, s]) => Math.hypot(x - a, y - b, z - d) < s) ? '#fff6e6' : r() < 0.1 ? '#b92825' : c));
    v.fill(X - 24, 10, Z + 34, 48, 78, 26, (x, y, z) => { const dx = x - X, top = y > 62 ? Math.hypot(dx, y - 62) : Math.abs(dx); if (top > 24) return null; if (top > 18) return '#7b5232'; return z < Z + 56 ? (Math.floor((dx + 60) / 9) % 2 ? '#3e7d6a' : '#35705e') : null; }); v.sphere(X + 11, 46, Z + 57, 3.5, '#e2b34c'); v.box(X - 30, 8, Z + 52, 60, 6, 30, '#9c958c');
    for (const s of [-1, 1]) { const x = X + s * 38, z = Z + 26; v.sphere(x, 78, z, [15, 15, 13], '#7b5232'); v.sphere(x + s * 3, 78, z + 4, [11, 11, 12], '#ffd98a'); v.box(x - 12 + s * 5, 76, z + 11, 26, 4, 6, '#7b5232'); v.box(x - 2 + s * 5, 66, z + 11, 4, 24, 6, '#7b5232'); }
    v.lathe(X + 44, 180, Z - 22, [[0, 11], [44, 11], [46, 15], [54, 15]], '#8d8782'); v.sphere(X + 44, 246, Z - 22, 9, '#e9e6e2'); v.sphere(X + 50, 260, Z - 24, 6, '#f4f2ef');
    for (let i = 0; i < 6; i++) v.rbox(X - 14 + Math.sin(i * 2) * 5, 9, Z + 78 + i * 3.4, 26, 4, 3, i % 2 ? '#a7a098' : '#8f8880', 1);
    for (const [x, z, h, s] of [[34, 132, 26, 13], [22, 116, 17, 9], [186, 146, 22, 12]]) { v.column(x, z, 8, s * 0.36, h, '#f3e6cc'); v.lathe(x, 6 + h, z, [[0, s], [4, s], [s * 0.8, s * 0.5], [s, 1]], '#d98a2b'); }
    for (let i = 0; i < 22; i++) { const a = r() * 6.28, d = 74 + r() * 20, x = X + Math.cos(a) * d, z = Z + Math.sin(a) * d * 0.93; v.box(x, 10, z, 2.5, 7 + r() * 6, 2.5, '#4c7a30'); v.sphere(x + 1, 19, z + 1, 3, ['#f4f0ff', '#f3c23c', '#c573d6'][i % 3]); }
    v.light(X, 80, Z + 70, { color: '#ffd08a', intensity: 6, range: 4 });
  },
};
