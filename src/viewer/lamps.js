// EVERY LAMP ON AT ONCE. three.js lights every pixel with every light in the scene, so a building's hundred fixtures
// as real three.js lights would crawl (and a pool of the nearest few leaves the rest of the building dark). Instead:
//   1. when a building loads, a grid of cells (0.25 m across, 1 m tall) is laid over it, and each cell lists the (up
//      to 8) fixtures that light it: within the light's range, between the floor under the light and the ceiling
//      over it (found by a ray straight down and up: a light never shines through a floor; it fades out just past
//      them), and not behind a wall (a line of sight at chest height across a plan of the walls: the 'shell' pieces).
//   2. every material gets a few lines of shader that look up its cell and add those fixtures' light (the same
//      falloff three.js uses for a point light: intensity in candela / distance squared, faded out at the range).
// So every lamp in the building lights its own room, and nothing leaks through walls. (The game can do the same:
// the lights are in the glb as KHR_lights_punctual point lights.)
import * as THREE from 'three';
import { rayFirst } from './hits.js';

const CELL = new THREE.Vector3(0.25, 1, 0.25), SLOTS = 8, GW = 1024, PIX = 0.1;   // PIX: the wall plan's pixel (m)

export const lampUniforms = {
  forgeOn: { value: 0 }, forgeLights: { value: null }, forgeGrid: { value: null },
  forgeOrigin: { value: new THREE.Vector3() }, forgeCell: { value: CELL.clone() }, forgeDims: { value: new THREE.Vector3() },
};

const DECL = `
uniform float forgeOn; uniform sampler2D forgeLights; uniform sampler2D forgeGrid;
uniform vec3 forgeOrigin; uniform vec3 forgeCell; uniform vec3 forgeDims;
varying vec3 vForgeW;
vec3 forgeOne(float li, vec3 p, vec3 n) {
  if (li < 0.0) return vec3(0.0);
  vec4 a = texelFetch(forgeLights, ivec2(int(li), 0), 0);
  vec3 v = a.xyz - p; float d2 = dot(v, v), r2 = a.w * a.w;
  if (d2 >= r2) return vec3(0.0);
  vec4 b = texelFetch(forgeLights, ivec2(int(li), 2), 0);             // (the floor and ceiling round the light)
  float vert = smoothstep(b.y - 0.25, b.y - 0.02, p.y) * (1.0 - smoothstep(b.x + 0.05, b.x + 0.6, p.y));
  if (vert <= 0.0) return vec3(0.0);
  float ndl = dot(n, v) * inversesqrt(d2);
  if (ndl <= 0.0) return vec3(0.0);
  float q = d2 / r2, r = 1.0 - q * q;                     // (1 - (d / range)^4)^2, as three.js fades a point light)
  return texelFetch(forgeLights, ivec2(int(li), 1), 0).rgb * (r * r / max(d2, 0.01)) * ndl * vert;
}
vec3 forgeLamps(vec3 p, vec3 n) {
  if (forgeOn < 0.5) return vec3(0.0);
  ivec3 dm = ivec3(forgeDims), c = ivec3(floor((p + n * 0.1 - forgeOrigin) / forgeCell));   // (the cell just in front of the face)
  if (any(lessThan(c, ivec3(0))) || any(greaterThanEqual(c, dm))) return vec3(0.0);
  int t = (c.x + dm.x * (c.z + dm.z * c.y)) * 2;
  vec4 i0 = texelFetch(forgeGrid, ivec2(t % ${GW}, t / ${GW}), 0);
  if (i0.x < 0.0) return vec3(0.0);
  vec3 sum = forgeOne(i0.x, p, n) + forgeOne(i0.y, p, n) + forgeOne(i0.z, p, n) + forgeOne(i0.w, p, n);
  if (i0.w < 0.0) return sum;
  t += 1;
  vec4 i1 = texelFetch(forgeGrid, ivec2(t % ${GW}, t / ${GW}), 0);
  return sum + forgeOne(i1.x, p, n) + forgeOne(i1.y, p, n) + forgeOne(i1.z, p, n) + forgeOne(i1.w, p, n);
}
`;

// add the lamp lookup to a material's shader (MeshStandardMaterial and its kin)
export function patchMaterial(m) {
  if (!m || m.userData.forge || !(m.isMeshStandardMaterial)) return;
  m.userData.forge = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, lampUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vForgeW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvForgeW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + DECL)
      .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse += forgeLamps(vForgeW, inverseTransformDirection(normal, viewMatrix)) * BRDF_Lambert(material.diffuseColor);\n#include <aomap_fragment>');
  };
  m.customProgramCacheKey = () => 'forge-lamps';
  m.needsUpdate = true;
}

const tagged = (o, tag) => { for (let p = o; p; p = p.parent) if (p.userData?.tag === tag) return true; return false; };

// work out the grid for a loaded building. fixtures: [{ p (world), color, intensity, range }]
export function buildLamps(root, fixtures, keep = () => true) {
  root.updateMatrixWorld(true);
  const shell = [], all = [], slabs = [];
  root.traverse(o => { if (o.isMesh && !o.userData.zone && keep(o)) { all.push(o); if (tagged(o, 'shell')) shell.push(o); if (tagged(o, 'shell') || tagged(o, 'roof')) slabs.push(o); } });
  if (!fixtures.length) { lampUniforms.forgeDims.value.set(0, 0, 0); return; }
  const box = new THREE.Box3().setFromObject(root).expandByScalar(0.25);
  const origin = box.min.clone(), size = box.getSize(new THREE.Vector3());
  const dims = [Math.ceil(size.x / CELL.x), Math.ceil(size.y / CELL.y), Math.ceil(size.z / CELL.z)];

  // each fixture's floor (the shell straight below it) and ceiling: the highest point of the shell or roof it can see
  // above it (straight up, and up at a slant all round: under a curved vault that is near the crown, not the low side
  // straight overhead)
  const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), dirs = [UP];
  for (const el of [75, 60, 45]) for (let a = 0; a < 8; a++) {
    const e = el * Math.PI / 180, t = a * Math.PI / 4;
    dirs.push(new THREE.Vector3(Math.cos(e) * Math.cos(t), Math.sin(e), Math.cos(e) * Math.sin(t)));
  }
  const L = fixtures.map(f => {
    const h = rayFirst(shell, f.p, DOWN);
    let ceil = -Infinity;
    for (const d of dirs) { const u = rayFirst(slabs, f.p, d, f.range); if (u < Infinity) ceil = Math.max(ceil, f.p.y + u * d.y); }
    return { ...f, floor: h < Infinity ? f.p.y - h : box.min.y, ceil: ceil > -Infinity ? ceil : box.max.y };
  });

  // a plan of the walls (vertical shell faces) at chest height, one per storey floor height
  const PW = Math.ceil(size.x / PIX) + 1, PD = Math.ceil(size.z / PIX) + 1, plans = new Map();
  const tri = new THREE.Triangle(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nrm = new THREE.Vector3();
  function planAt(y) {
    const key = Math.round(y * 10);
    if (plans.has(key)) return plans.get(key);
    const bits = new Uint8Array(PW * PD), hy = y + 1.2;
    const mark = (x, z) => { const i = Math.floor((x - origin.x) / PIX), j = Math.floor((z - origin.z) / PIX); if (i >= 0 && i < PW && j >= 0 && j < PD) bits[i * PD + j] = 1; };
    for (const m of shell) {
      const pos = m.geometry.attributes.position, idx = m.geometry.index, n = idx ? idx.count / 3 : pos.count / 3;
      const mb = m.userData.lampBox ||= new THREE.Box3().setFromObject(m);
      if (mb.min.y > hy || mb.max.y < hy) continue;
      for (let t = 0; t < n; t++) {
        const g = (k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
        a.fromBufferAttribute(pos, g(0)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(pos, g(1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, g(2)).applyMatrix4(m.matrixWorld);
        if (Math.min(a.y, b.y, c.y) > hy || Math.max(a.y, b.y, c.y) < hy) continue;
        tri.set(a, b, c).getNormal(nrm); if (Math.abs(nrm.y) > 0.3) continue;            // (walls only, not floors)
        // the face is upright: its footprint is a line from its min to max corner along the wall
        const xs = [a.x, b.x, c.x], zs = [a.z, b.z, c.z];
        const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        const steps = Math.max(1, Math.ceil(Math.max(x1 - x0, z1 - z0) / (PIX / 2)));
        const flip = (nrm.x > 0) !== (nrm.z > 0);                                    // (which diagonal the line runs)
        for (let k = 0; k <= steps; k++) { const f = k / steps; mark(x0 + (x1 - x0) * f, flip ? z1 + (z0 - z1) * f : z0 + (z1 - z0) * f); }
      }
    }
    plans.set(key, bits);
    return bits;
  }
  // can a light at (lx, lz) see the point (x, z) on this plan? (a run of wall at the light's own spot is skipped)
  function sees(bits, lx, lz, x, z) {
    let i = (lx - origin.x) / PIX, j = (lz - origin.z) / PIX;
    const ti = (x - origin.x) / PIX, tj = (z - origin.z) / PIX, n = Math.ceil(Math.max(Math.abs(ti - i), Math.abs(tj - j)));
    if (!n) return true;
    const di = (ti - i) / n, dj = (tj - j) / n;
    let start = true;
    for (let k = 0; k < n; k++, i += di, j += dj) {
      const q = Math.floor(i) * PD + Math.floor(j), hit = bits[q] === 1;
      if (start) { if (hit) continue; start = false; }
      if (hit) return false;
    }
    return true;
  }

  // 1. the cells each light reaches
  const N = dims[0] * dims[1] * dims[2], best = new Array(N);
  const near = new THREE.Vector3(), centre = new THREE.Vector3();
  L.forEach((l, li) => {
    const bits = planAt(l.floor), r = l.range;
    const i0 = Math.max(0, Math.floor((l.p.x - r - origin.x) / CELL.x)), i1 = Math.min(dims[0] - 1, Math.floor((l.p.x + r - origin.x) / CELL.x));
    const k0 = Math.max(0, Math.floor((l.p.z - r - origin.z) / CELL.z)), k1 = Math.min(dims[2] - 1, Math.floor((l.p.z + r - origin.z) / CELL.z));
    const j0 = Math.max(0, Math.floor((l.floor - 0.3 - origin.y) / CELL.y)), j1 = Math.min(dims[1] - 1, Math.floor((l.ceil + 0.6 - origin.y) / CELL.y));
    for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) {
      const cx = origin.x + (i + 0.5) * CELL.x, cz = origin.z + (k + 0.5) * CELL.z;
      const flat = Math.hypot(Math.max(0, Math.abs(cx - l.p.x) - CELL.x / 2), Math.max(0, Math.abs(cz - l.p.z) - CELL.z / 2));
      if (flat >= r) continue;
      let seen = false;
      for (const [ox, oz] of [[0, 0], [-0.09, -0.09], [0.09, -0.09], [0.09, 0.09], [-0.09, 0.09]]) if (sees(bits, l.p.x, l.p.z, cx + ox, cz + oz)) { seen = true; break; }
      if (!seen) continue;
      for (let j = j0; j <= j1; j++) {
        const lo = new THREE.Vector3(origin.x + i * CELL.x, origin.y + j * CELL.y, origin.z + k * CELL.z);
        near.copy(l.p).clamp(lo, lo.clone().add(CELL));
        if (near.distanceTo(l.p) >= r) continue;
        centre.copy(lo).addScaledVector(CELL, 0.5);
        const strength = l.intensity / Math.max(0.25, centre.distanceToSquared(l.p));
        const id = i + dims[0] * (k + dims[2] * j);
        (best[id] ||= []).push(strength, li);
      }
    }
  });

  // 2. the textures: the lights (position + range, colour x intensity) and each cell's strongest 8
  const lt = new Float32Array(Math.max(1, L.length) * 3 * 4);
  L.forEach((l, i) => {
    lt.set([l.p.x, l.p.y, l.p.z, l.range], i * 4);
    lt.set([l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, 1], (L.length + i) * 4);
    lt.set([l.ceil, l.floor, 0, 0], (2 * L.length + i) * 4);
  });
  const texels = N * (SLOTS / 4), GH = Math.max(1, Math.ceil(texels / GW)), gt = new Float32Array(GW * GH * 4).fill(-1);
  for (let id = 0; id < N; id++) {
    const list = best[id]; if (!list) continue;
    const order = []; for (let q = 0; q < list.length; q += 2) order.push([list[q], list[q + 1]]);
    order.sort((p, q) => q[0] - p[0]);
    order.slice(0, SLOTS).forEach(([, li], s) => { gt[id * SLOTS + s] = li; });
  }
  const tex = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  lampUniforms.forgeLights.value?.dispose(); lampUniforms.forgeGrid.value?.dispose();
  lampUniforms.forgeLights.value = tex(lt, Math.max(1, L.length), 3);
  lampUniforms.forgeGrid.value = tex(gt, GW, GH);
  lampUniforms.forgeOrigin.value.copy(origin);
  lampUniforms.forgeDims.value.set(dims[0], dims[1], dims[2]);
  for (const m of shell) delete m.userData.lampBox;
}
