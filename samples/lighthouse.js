/* voxel-forge
{"name":"Lighthouse","by":"Voxel Forge","about":"A striped lighthouse on its rock, with a little house at its foot","category":"buildings","tags":["sea","coast","tower"]}
*/
export default {
  name: 'Lighthouse', detail: 'low', freeStanding: true,
  build(v) {
    const r = v.rand(3), rock = ['#6d6a6c', '#7f7b7a', '#5b585d'], X = 260, Z = 240;
    v.fill(0, 0, 0, 520, 130, 480, (x, y, z) => { const dx = (x - X) / 250, dz = (z - Z) / 225, a = Math.atan2(dz, dx), edge = 1 + Math.sin(a * 5) * 0.06 + Math.sin(a * 9 + 2) * 0.04, h = 120 * (1 - (Math.hypot(dx, dz) / edge) ** 3.2) + Math.sin(x / 34) * 6 + Math.cos(z / 27) * 5; if (y > h || y > 104) return null; return y > 97 ? (Math.sin(x / 17) + Math.cos(z / 21) > 0.2 ? '#6f8f45' : '#5f7d3b') : rock[Math.floor((Math.sin(x / 40 + y / 14) + Math.sin(z / 33) + 2) / 4 * 2.99)]; });
    const tower = (h) => 88 - h * 0.052; v.lathe(X, 100, Z, [[0, 100], [18, 100], [22, tower(22)], [600, tower(600)]], (h) => (h < 22 ? '#8d8a88' : Math.floor((h - 22) / 97) % 2 ? '#f2efe8' : '#c9392f'));
    v.paint((x, y, z, c) => (c === '#c9392f' && r() < 0.13 ? '#b53129' : c === '#f2efe8' && r() < 0.13 ? '#dfdad0' : c));
    for (const [y, a] of [[250, 0], [400, 0.9], [540, 0]]) { const d = tower(y - 100), x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d; v.box(x - 20, y, z - 12, 40, 60, 16, '#4c4a50'); v.box(x - 13, y + 7, z - 8, 26, 46, 14, '#ffd98a'); v.box(x - 2.5, y + 7, z - 6, 5, 46, 14, '#4c4a50'); }
    v.box(X - 32, 100, Z + 72, 64, 118, 32, '#e7e2d6'); v.box(X - 24, 100, Z + 84, 48, 105, 23, '#2f5d7c'); v.box(X + 10, 146, Z + 104, 6, 8, 6, '#e0b04a'); v.box(X - 44, 95, Z + 90, 88, 10, 40, '#a09b95');
    v.lathe(X, 700, Z, [[0, 62], [10, 88], [22, 88]], '#3a3c46'); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; v.box(X + Math.cos(a) * 82 - 2.5, 722, Z + Math.sin(a) * 82 - 2.5, 5, 42, 5, '#23252d'); } v.fill(X - 90, 760, Z - 90, 180, 6, 180, (x, y, z) => { const d = Math.hypot(x - X, z - Z); return d < 86 && d > 78 ? '#23252d' : null; });
    v.lathe(X, 722, Z, [[0, 50], [14, 50]], '#c9392f'); v.lathe(X, 736, Z, [[0, 28], [74, 28]], 'neon_gold'); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; v.box(X + Math.cos(a) * 46 - 4, 736, Z + Math.sin(a) * 46 - 4, 8, 78, 8, '#3a3c46'); }
    v.lathe(X, 812, Z, [[0, 62], [10, 62], [16, 54], [50, 24], [66, 8], [72, 5], [104, 5]], (h) => (h > 66 ? '#e0b04a' : '#a92d25')); v.sphere(X, 918, Z, 10, '#e0b04a');
    v.box(352, 100, 206, 118, 104, 112, '#f2efe8'); v.fill(340, 200, 194, 142, 74, 136, (x, y, z) => { const t = Math.abs(x - 411) / 71; const h = 270 - t * 70; return y < h && y > h - 16 ? (Math.floor(z / 12) % 2 ? '#8b3b31' : '#a1473b') : y < h && z > 206 && z < 318 ? '#e4dfd3' : null; }); v.box(376, 100, 312, 32, 78, 10, '#2f5d7c'); v.box(424, 134, 312, 30, 34, 10, '#ffd98a'); v.box(420, 128, 314, 38, 6, 10, '#a09b95'); v.box(440, 230, 226, 20, 64, 20, '#8b5a48');
    v.light(X, 775, Z, { color: '#ffe09a', intensity: 40, range: 14 });
  },
};
