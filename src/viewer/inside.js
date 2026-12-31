// WHERE TO STAND IN A ROOM, so that you see the room and not a wall: its storeys, the free spots on each floor, and the one with the best view.
// The gallery's pictures of rooms are taken there, and there you stand when you open one.
import * as THREE from 'three';
import { rayFirst } from './hits.js';
const V = THREE.Vector3, DOWN = new V(0, -1, 0), UP = new V(0, 1, 0);
export const EYE_AT = 1.62;
export const isRoom = (root) => { let yes = false; root.traverse(o => { if (o.userData.tag === 'roof') yes = true; }); return yes; };
const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

// the best look at storey k: { p: [x, y, z] (the eyes), yaw, floor }. look(spot) -> how much there is to see in a small picture from there (0 up), or none
export function bestSpot(root, k = 0, look = null) {
  root.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(root), roofs = [], meshes = [];
  root.traverse(o => { if (o.userData.tag === 'roof') roofs.push(new THREE.Box3().setFromObject(o).min.y); if (o.isMesh && !o.userData.zone) meshes.push(o); });
  const solid = meshes.filter(m => { for (let p = m; p; p = p.parent) if (p.userData.tag === 'roof') return false; return seen(m); });
  const tops = []; for (const y of roofs.sort((a, b) => a - b)) if (!tops.length || y - tops.at(-1) > 0.5) tops.push(y);
  const top = (tops[k] ?? box.max.y) - 0.35, low = k ? tops[k - 1] : box.min.y - 1, W = box.max.x - box.min.x, D = box.max.z - box.min.z, step = Math.max(0.6, Math.sqrt(W * D / 260));
  // the floor of this storey: the height most rays from under its ceiling land on
  const at = [], count = new Map(); for (let x = box.min.x + 0.7; x < box.max.x - 0.6; x += step) for (let z = box.min.z + 0.7; z < box.max.z - 0.6; z += step) { const d = rayFirst(solid, new V(x, top, z), DOWN), y = top - d; if (d === Infinity || y < low) continue; at.push([x, y, z]); const q = Math.round(y * 10); count.set(q, (count.get(q) || 0) + 1); }
  if (!at.length) return null; const floor = [...count].sort((a, b) => b[1] - a[1])[0][0] / 10, eye = floor + EYE_AT, found = [];
  const turn = (a) => new V(-Math.sin(a), 0, -Math.cos(a));
  for (const [x, y, z] of at) {
    if (Math.abs(y - floor) > 0.14) continue; const o = new V(x, eye, z); let room = true; for (let i = 0; i < 8 && room; i++) for (const h of [0.5, 1.2]) if (rayFirst(solid, new V(x, floor + h, z), turn(i * Math.PI / 4), 0.45) < 0.45) { room = false; break; } if (!room) continue;
    if (rayFirst(meshes, o, UP, 8) === Infinity) continue;      // (outdoors: a step before the door)
    const far = Array.from({ length: 24 }, (_, i) => Math.min(14, rayFirst(solid, o, turn(i * Math.PI / 12), 14)));
    for (let i = 0; i < 24; i += 2) { const v = [-2, -1, 0, 1, 2].map(j => far[(i + j + 24) % 24]), near = Math.min(...v); if (near < 1.3) continue; found.push({ p: [x, eye, z], yaw: i * Math.PI / 12, floor, s: v.reduce((a, b) => a + b, 0) / 5 }); }
  }
  if (!found.length) { const [x, y, z] = at[at.length >> 1]; return { p: [x, y + EYE_AT, z], yaw: 0, floor: y }; }
  found.sort((a, b) => b.s - a.s); const few = []; for (const f of found) { if (few.every(g => Math.hypot(f.p[0] - g.p[0], f.p[2] - g.p[2]) > step * 1.4 || Math.abs(Math.sin((f.yaw - g.yaw) / 2)) > 0.4)) few.push(f); if (few.length >= 28) break; }
  if (look) for (const f of few) f.s = look(f) * Math.sqrt(f.s); few.sort((a, b) => b.s - a.s); return few[0];
}
