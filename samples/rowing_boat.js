/* voxel-forge
{"name":"Rowing boat","by":"Voxel Forge","about":"A small wooden boat with two oars. Its paint can be changed.","category":"vehicles","tags":["boat","lake","wood"]}
*/
import { paint } from 'voxel-forge/parts';
export default {
  name: 'Rowing boat', detail: 'medium', freeStanding: true,
  build(v, { colors = {} } = {}) {
    const hull = paint('hull', 'satin', colors.hull || '#2f7f86'), L = 340, C = 75, half = (z) => { const t = z / L; return 60 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 2.3)) * (0.78 + 0.22 * Math.min(1, t / 0.3)); }, rim = (z) => 50 + Math.max(0, z / L - 0.5) ** 2 * 90, floor = (z) => 4 + Math.max(0, z / L - 0.72) ** 2 * 260;
    v.fill(0, 0, 0, 150, 90, L, (x, y, z) => { const top = rim(z), low = floor(z); if (y > top || y < low) return null; const k = (y - low) / (top - low), w = half(z) * (0.58 + 0.42 * Math.sqrt(k)), d = Math.abs(x - C); if (d > w) return null; if (d > w - 5 || y < low + 7 || z < 7) return y > top - 6 ? '#8a5a34' : Math.floor(y / 10) % 2 || d < w - 4 ? (d < w - 3.5 && y > low + 4 ? (Math.floor(x / 12) % 2 ? '#b8824f' : '#a87344') : hull) : hull; return null; });
    v.box(C - 3, 0, 6, 6, 8, 268, '#6d4527'); v.fill(C - 4, 0, 256, 8, 84, 88, (x, y, z) => (y < rim(Math.min(L, z)) + 6 && z > 336 - Math.max(0, 1 - y / 60) ** 2 * 74 && z < 344 - Math.max(0, 1 - y / 60) ** 2 * 70 ? '#6d4527' : null));
    for (const [z, d] of [[30, 34], [130, 24], [220, 22]]) { const w = half(z + d / 2) - 5; v.box(C - w, 34, z, w * 2, 5, d, '#c18d58'); v.box(C - w, 34, z + d - 3, w * 2, 5, 3, '#a87344'); }
    for (const s of [-1, 1]) { v.box(C + s * 61 - 3, 48, 164, 6, 12, 5, '#d0a94e'); v.line(C + s * 26, 47, 60, C + s * 34, 62, 272, '#d9b07a', 4.5); v.fill(C + s * 35 - 10, 56, 246, 20, 14, 62, (x, y, z) => (Math.abs(x - (C + s * 35)) < 9 - Math.max(0, (258 - z) / 2) && Math.abs(y - (61.5 + (z - 262) * 0.07)) < 1.6 ? (z > 288 ? '#e8593b' : '#e4c08c') : null)); }
    v.tube([[C, 58, 326], [C + 9, 44, 300], [C - 6, 40, 288], [C + 6, 41, 276], [C - 4, 41, 268], [C - 2, 40, 238]], '#e8dcc0', 1.8);
  },
};
