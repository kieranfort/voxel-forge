// FAST RAYS for walking, flying and the lamps' shadows. three.js's own raycast tests every triangle of a mesh, which
// is far too slow for a whole building several times a frame. Here each shape (shared by every copy of a piece) gets
// a flat grid over its own x/z, each cell listing the triangles over it; a ray walks only the cells it crosses.
// (Pieces are only turned about y and mirrored, so a level ray stays level in the piece's own frame.)
import * as THREE from 'three';

const CELL = 0.25;                                   // m
const inv = new THREE.Matrix4(), o = new THREE.Vector3(), d = new THREE.Vector3();

function gridOf(geo) {
  if (geo.userData.hitGrid) return geo.userData.hitGrid;
  const pos = geo.attributes.position.array, idx = geo.index ? geo.index.array : null;
  const n = idx ? idx.length / 3 : pos.length / 9;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const bb = geo.boundingBox, x0 = bb.min.x, z0 = bb.min.z;
  const nx = Math.max(1, Math.ceil((bb.max.x - x0) / CELL) + 1), nz = Math.max(1, Math.ceil((bb.max.z - z0) / CELL) + 1);
  const tri = new Float32Array(n * 9);
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
    const v = idx ? idx[t * 3 + k] : t * 3 + k;
    tri[t * 9 + k * 3] = pos[v * 3]; tri[t * 9 + k * 3 + 1] = pos[v * 3 + 1]; tri[t * 9 + k * 3 + 2] = pos[v * 3 + 2];
  }
  // count, then fill (cells -> triangle lists, packed)
  const span = (t) => {
    const a = t * 9, minx = Math.min(tri[a], tri[a + 3], tri[a + 6]), maxx = Math.max(tri[a], tri[a + 3], tri[a + 6]);
    const minz = Math.min(tri[a + 2], tri[a + 5], tri[a + 8]), maxz = Math.max(tri[a + 2], tri[a + 5], tri[a + 8]);
    return [Math.max(0, Math.floor((minx - x0) / CELL - 1e-4)), Math.min(nx - 1, Math.floor((maxx - x0) / CELL + 1e-4)),
      Math.max(0, Math.floor((minz - z0) / CELL - 1e-4)), Math.min(nz - 1, Math.floor((maxz - z0) / CELL + 1e-4))];
  };
  const count = new Uint32Array(nx * nz + 1);
  for (let t = 0; t < n; t++) { const [a, b, c, e] = span(t); for (let i = a; i <= b; i++) for (let j = c; j <= e; j++) count[i * nz + j + 1]++; }
  for (let i = 1; i < count.length; i++) count[i] += count[i - 1];
  const list = new Uint32Array(count[count.length - 1]), fillAt = count.slice(0, -1);
  for (let t = 0; t < n; t++) { const [a, b, c, e] = span(t); for (let i = a; i <= b; i++) for (let j = c; j <= e; j++) list[fillAt[i * nz + j]++] = t; }
  return (geo.userData.hitGrid = { tri, x0, z0, nx, nz, start: count, list, stamp: new Uint32Array(n), mark: 0 });
}

// the distance along (o, d) (d unit length) to triangle t, or Infinity
function hitTri(tri, t, far) {
  const a = t * 9;
  const e1x = tri[a + 3] - tri[a], e1y = tri[a + 4] - tri[a + 1], e1z = tri[a + 5] - tri[a + 2];
  const e2x = tri[a + 6] - tri[a], e2y = tri[a + 7] - tri[a + 1], e2z = tri[a + 8] - tri[a + 2];
  const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x;
  const det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-12) return Infinity;
  const f = 1 / det, sx = o.x - tri[a], sy = o.y - tri[a + 1], sz = o.z - tri[a + 2];
  const u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) return Infinity;
  const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
  const w = f * (d.x * qx + d.y * qy + d.z * qz); if (w < 0 || u + w > 1) return Infinity;
  const t2 = f * (e2x * qx + e2y * qy + e2z * qz);
  return t2 > 1e-6 && t2 <= far ? t2 : Infinity;
}

// every hit distance of one mesh along a world ray, up to far (all: false = stop at the first found)
function meshHits(mesh, origin, dir, far, out, all) {
  const g = gridOf(mesh.geometry);
  inv.copy(mesh.matrixWorld).invert();
  o.copy(origin).applyMatrix4(inv); d.copy(dir).transformDirection(inv);    // (rigid: distances stay the same)
  const mark = ++g.mark;
  // walk the x/z cells the ray crosses (2D DDA)
  let cx = Math.floor((o.x - g.x0) / CELL), cz = Math.floor((o.z - g.z0) / CELL);
  const stepX = d.x > 0 ? 1 : -1, stepZ = d.z > 0 ? 1 : -1;
  const tdx = Math.abs(d.x) > 1e-9 ? CELL / Math.abs(d.x) : Infinity, tdz = Math.abs(d.z) > 1e-9 ? CELL / Math.abs(d.z) : Infinity;
  let tx = Math.abs(d.x) > 1e-9 ? ((g.x0 + (cx + (stepX > 0 ? 1 : 0)) * CELL) - o.x) / d.x : Infinity;
  let tz = Math.abs(d.z) > 1e-9 ? ((g.z0 + (cz + (stepZ > 0 ? 1 : 0)) * CELL) - o.z) / d.z : Infinity;
  let t = 0, found = false;
  while (t <= far) {
    if (cx >= 0 && cx < g.nx && cz >= 0 && cz < g.nz) {
      const c = cx * g.nz + cz;
      for (let q = g.start[c]; q < g.start[c + 1]; q++) {
        const tr = g.list[q]; if (g.stamp[tr] === mark) continue; g.stamp[tr] = mark;
        const h = hitTri(g.tri, tr, far);
        if (h < Infinity) { out.push(h); found = true; if (!all) return true; }
      }
    } else if ((cx < 0 && stepX < 0) || (cx >= g.nx && stepX > 0) || (cz < 0 && stepZ < 0) || (cz >= g.nz && stepZ > 0)) break;
    if (tx < tz) { t = tx; tx += tdx; cx += stepX; } else { t = tz; tz += tdz; cz += stepZ; }
    if (tdx === Infinity && tdz === Infinity) break;
  }
  return found;
}

// world bounding boxes, worked out once per mesh (moving meshes, the doors, go through three.js instead)
const boxOf = (m) => (m.userData.hitBox ||= new THREE.Box3().setFromObject(m));
const seg = new THREE.Box3(), end = new THREE.Vector3();
function candidates(meshes, origin, dir, far) {
  end.copy(dir).multiplyScalar(Math.min(far, 1e4)).add(origin);
  seg.makeEmpty(); seg.expandByPoint(origin); seg.expandByPoint(end); seg.expandByScalar(0.01);
  return meshes.filter(m => boxOf(m).intersectsBox(seg));
}

// the hit distances along a world ray (sorted near to far), or just whether anything is hit
export function rayHits(meshes, origin, dir, far = Infinity) {
  const out = [];
  for (const m of candidates(meshes, origin, dir, far)) meshHits(m, origin, dir, far, out, true);
  return out.sort((a, b) => a - b);
}
export function rayAny(meshes, origin, dir, far = Infinity) {
  for (const m of candidates(meshes, origin, dir, far)) if (meshHits(m, origin, dir, far, [], false)) return true;
  return false;
}
export function rayFirst(meshes, origin, dir, far = Infinity) {
  let best = Infinity;
  for (const m of candidates(meshes, origin, dir, far)) { const out = []; meshHits(m, origin, dir, Math.min(far, best), out, true); for (const h of out) if (h < best) best = h; }
  return best;
}
export const forgetBoxes = (meshes) => meshes.forEach(m => { delete m.userData.hitBox; });
