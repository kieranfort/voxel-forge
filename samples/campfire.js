/* voxel-forge
{"name":"Campfire","by":"Voxel Forge","about":"Logs in a ring of stones, with a fire that lights up the night","category":"nature","tags":["fire","camping","light"]}
*/
export default {
  name: 'Campfire', detail: 'high', freeStanding: true,
  build(v) {
    const r = v.rand(5), stones = ['#7d7a78', '#93908c', '#66635f', '#a29d95'];
    for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2, s = 8 + r() * 3.5; v.sphere(50 + Math.cos(a) * 40, s * 0.6, 50 + Math.sin(a) * 40, [s, s * 0.85, s], stones[i % 4]); }
    v.fill(12, 0, 12, 76, 2.5, 76, (x, y, z) => (Math.hypot(x - 50, z - 50) < 35 ? (r() < 0.3 ? '#5d5249' : r() < 0.5 ? '#38312d' : '#4a413a') : null));
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a); v.tube([[50 + c * 31, 4, 50 + s * 31], [50 + c * 5, 31, 50 + s * 5]], i % 2 ? '#6b452a' : '#7d5433', 4.4); v.sphere(50 + c * 31, 4, 50 + s * 31, 3.8, '#c79a64'); v.sphere(50 + c * 6, 29, 50 + s * 6, 4.6, '#241a16'); }
    const flame = (cx, cz, h, w, c, bend) => { for (let y = 3; y < h; y += 1.25) { const t = y / h, k = w * Math.sin(Math.min(1, t * 2.4 + 0.25) * Math.PI / 2) * (1 - t) ** 0.75; v.sphere(cx + Math.sin(t * 5 + bend) * 3.4 * t, y, cz + Math.cos(t * 4 + bend) * 2.6 * t, Math.max(0.8, k), c); } };
    for (const [x, z, h, b] of [[42, 46, 42, 0], [58, 44, 38, 2], [54, 58, 45, 4], [43, 57, 34, 1]]) flame(x, z, h, 10, 'neon_red', b);
    flame(50, 51, 60, 14, '#ff7a1c', 3); flame(52, 56, 42, 10, 'neon_gold', 1); flame(47, 58, 30, 8, 'neon_yellow', 2);
    v.light(50, 40, 50, { color: '#ff9a3c', intensity: 14, range: 7 });
  },
};
