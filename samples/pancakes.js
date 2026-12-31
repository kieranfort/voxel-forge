/* voxel-forge
{"name":"Pancakes","by":"Voxel Forge","about":"A tall stack with butter, syrup and two strawberries","category":"food","tags":["breakfast","plate"]}
*/
export default {
  name: 'Pancakes', detail: 'fine', freeStanding: true,
  variants: [{ id: 'syrup', label: 'Syrup', opts: { sauce: '#8a3f0d' } }, { id: 'chocolate', label: 'Chocolate', opts: { sauce: '#3b1d10' } }, { id: 'berry', label: 'Berry', opts: { sauce: '#7d1537' } }],
  build(v, { sauce = '#8a3f0d' } = {}) {
    const r = v.rand(11), X = 15, Z = 15;
    v.lathe(X, 0, Z, [[0, 8], [0.7, 8.4], [1.2, 12], [2, 14.4]], '#eef0f4'); v.fill(0, 1.2, 0, 30, 1.4, 30, (x, y, z) => { const d = Math.hypot(x - X, z - Z); return d < 14.4 && d > 13.4 && y > 1.6 ? '#4d83c4' : null; });
    let top = 2.2; const lay = [];
    for (let i = 0; i < 6; i++) { const cx = X + (r() - 0.5) * 1.4, cz = Z + (r() - 0.5) * 1.4, R = 10.2 - i * 0.22 + r() * 0.5; v.lathe(cx, top, cz, [[0, R - 0.8], [0.6, R], [1.5, R], [2.1, R - 0.7]], (h) => (h > 0.5 && h < 1.5 ? '#f1cd85' : h <= 0.5 ? '#c37c35' : '#cf8a3f')); v.paint((x, y, z, c) => (y > top + 1.5 && Math.hypot(x - cx, z - cz) < R - 1.6 && c === '#cf8a3f' ? (Math.sin(x * 1.7) * Math.cos(z * 1.9) > 0.45 ? '#a9622a' : '#bd7734') : c)); lay.push([cx, cz, R]); top += 2.1; }
    const [cx, cz, R] = lay.at(-1);
    v.fill(cx - 11, top, cz - 11, 22, 0.7, 22, (x, y, z) => { const a = Math.atan2(z - cz, x - cx); return Math.hypot(x - cx, z - cz) < 7 + Math.sin(a * 3) * 1.3 + Math.sin(a * 7 + 1) * 0.7 ? sauce : null; });
    for (const [a, len] of [[0.5, 7], [1.35, 10.5], [2.3, 5.5], [3.6, 8], [4.7, 6], [5.6, 9.5]]) { const x = Math.cos(a), z = Math.sin(a); v.line(cx + x * 5, top + 0.3, cz + z * 5, cx + x * R, top + 0.2, cz + z * R, sauce, 1.6); v.line(cx + x * (R + 0.5), top, cz + z * (R + 0.5), cx + x * (R + 0.6), top - len, cz + z * (R + 0.6), sauce, 1.3); v.sphere(cx + x * (R + 0.7), top - len, cz + z * (R + 0.7), 1, sauce); }
    v.rbox(cx - 2.6, top + 0.6, cz - 2.4, 5.2, 1.9, 4.6, '#ffe37a', 0.4); v.fill(cx - 2.6, top + 2.2, cz - 2.4, 5.2, 0.4, 4.6, () => '#fff0a8');
    for (const [x, z] of [[24.6, 22.4], [22.2, 25.2]]) { v.lathe(x, 1.8, z, [[0, 1.6], [1, 2], [2, 1.5], [3.1, 0.4]], '#d5202c'); v.paint((a, y, b, c) => (c === '#d5202c' && r() < 0.09 ? '#ffc65a' : c)); v.sphere(x, 1.9, z, [1.5, 0.5, 1.5], '#3f8a35'); }
  },
};
