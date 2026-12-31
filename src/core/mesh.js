// CUBES -> A 3D SHAPE. Only the faces you can see are kept (between a cube and air, or a cube and glass), touching
// faces of the same colour are merged into bigger rectangles (fewer triangles), and every corner gets "ambient
// occlusion" (darker in creases and corners), baked into the vertex colours: the soft, chunky look of voxel art.
// The pixel-art grain (each `px` cm block a slightly different brightness) is NOT cut into the shape: it comes from a
// small repeating noise texture (glb.js), so a big flat panel stays one rectangle however fine the detail is.
//   meshVoxels(v, { px }) -> { groups: [{ look, positions, normals, colors, uvs, indices }], min, max (metres),
//                             cubes, triangles }
// Positions are in metres in the model's own frame (cube index x cube size); the exporter places and centres them.
// Groups: one per "look" (matte / metal with their grain, glass, and one per glow colour).
import { material, linear } from './palette.js';
import { WEATHER, PATTERN_SIZE, STREAKY } from './patterns.js';

const AO_LIGHT = [0.52, 0.70, 0.86, 1];      // corner brightness for 0..3 open neighbours
export const GRAIN_TEX = PATTERN_SIZE;       // the grain texture is 64 x 64 texels (one texel = one px block)

// the material a group is drawn with (glb.js turns this into a glTF material)
// weather: how weathered (src/core/patterns.js WEATHER: 1 = a gritty city, 0 = clean), times the
// colour's own `weather` (palette): a theme's weather (a clean, bright building) passes it here
export function lookOf(m, weather = 1) {
  if (m.kind === 'glow') return { key: `glow:${m.name}`, kind: 'glow', color: m.color, strength: m.strength ?? 1.5 };
  if (m.kind === 'beam') return { key: `beam:${m.name}`, kind: 'beam', color: m.color, opacity: m.opacity ?? 0.15, strength: m.strength ?? 1.2 };
  if (m.kind === 'glass') {                                    // (glass can carry a faint pattern too: smudges)
    const grain = m.grain || 0, pattern = m.pattern || 'noise';
    return { key: `glass:${m.opacity ?? 0.3}:${pattern}:${grain}`, kind: 'glass', opacity: m.opacity ?? 0.3, grain, pattern };
  }
  const w = Math.round((m.weather ?? 1) * weather * 100) / 100, grit = 1 + (WEATHER.grit - 1) * w;
  const grain = Math.round(Math.min((m.grain || 0) * grit, 0.6) * 100) / 100, pattern = m.pattern || 'noise';   // (weathered)
  const key = `${m.kind}:${pattern}:${grain}${w === 1 ? '' : `:w${w}`}`;
  if (m.slot) return { key: `paint:${m.slot}:${m.color}:${key}`, kind: m.kind, grain, pattern, grime: w, slot: m.slot, color: m.color };   // (its own material: palette.js PAINT SLOTS)
  return { key, kind: m.kind, grain, pattern, grime: w };
}

// place: { rot, t } (quarter turns about y, then a move in cm) puts the piece in its building, and the grain texture is
// then laid in the building's coordinates instead of the piece's own: the kit's walls, floors and ceilings line up
// across their joints (a brick course runs on from one wall piece into the next)
export function meshVoxels(v, { px = 2.5, place = null, weather = 1 } = {}) {
  const b = v.bounds();
  if (!b) return { groups: [], min: [0, 0, 0], max: [0, 0, 0], cubes: 0, triangles: 0 };
  const W = b.max[0] - b.min[0] + 1, H = b.max[1] - b.min[1] + 1, D = b.max[2] - b.min[2] + 1;
  const dims = [W, H, D], cm = v.cube, m2 = cm / 100;

  // materials used, and a dense grid of material ids (0 = air) with a 1-cube border of air
  const mats = [null], idOf = new Map();
  const PW = W + 2, PH = H + 2, PD = D + 2, grid = new Uint16Array(PW * PH * PD);
  const st = [PH * PD, PD, 1];
  v.each((x, y, z, c) => {
    let id = idOf.get(c);
    if (id == null) {
      const m = material(c);
      mats.push({ ...m, lin: m.slot ? [1, 1, 1] : linear(m.color), opaque: m.kind !== 'glass' && m.kind !== 'beam', lit: m.kind !== 'glass' && m.kind !== 'glow' && m.kind !== 'beam', look: lookOf(m, weather), id: mats.length, seed: [...String(c)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7) });
      id = mats.length - 1; idOf.set(c, id);
    }
    grid[(x - b.min[0] + 1) * st[0] + (y - b.min[1] + 1) * st[1] + (z - b.min[2] + 1)] = id;
  });
  if (mats.length > 16000) throw new Error('Too many different colours in one model.');
  const opaque = new Uint8Array(mats.length), hidden = new Uint8Array(mats.length);
  mats.forEach((m, i) => { if (m && m.opaque) opaque[i] = 1; if (m && m.kind === 'hidden') hidden[i] = 1; });

  const out = new Map();     // look key -> { look, pos[], nor[], col[], uv[], idx[] }
  const groupFor = (m) => {
    let g = out.get(m.look.key);
    if (!g) { g = { look: m.look, pos: [], nor: [], col: [], uv: [], idx: [] }; out.set(m.look.key, g); }
    return g;
  };
  const origin = st[0] + st[1] + 1;            // grid index of cube (0,0,0) of the model's box

  // 1. every visible face (between a cube and air, or a cube and glass) and how it looks (material, corner AO),
  //    gathered per slice by visiting only the cubes there are (big hollow pieces are mostly air)
  const slices = [0, 1, 2].map(axis => [[], []].map(() => Array.from({ length: dims[axis] }, () => null)));
  const ao = (s1, s2, cc) => (s1 && s2 ? 0 : 3 - (s1 + s2 + cc));
  v.each((x, y, z) => {
    const q = [x - b.min[0], y - b.min[1], z - b.min[2]], p = origin + q[0] * st[0] + q[1] * st[1] + q[2];
    const id = grid[p];
    if (!id || hidden[id]) return;
    const m = mats[id], op = opaque[id];
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3, w = (axis + 2) % 3, su = st[u], sw = st[w], sa = st[axis];
      for (let side = 0; side < 2; side++) {
        const n = side ? p + sa : p - sa, nid = grid[n];
        if (op ? opaque[nid] : nid !== 0) continue;                       // hidden face
        let aoBits = 255;
        if (m.lit) {
          // corners in order (-u,-w) (+u,-w) (+u,+w) (-u,+w)
          const um = opaque[grid[n - su]], up = opaque[grid[n + su]], wm = opaque[grid[n - sw]], wp = opaque[grid[n + sw]];
          const c0 = opaque[grid[n - su - sw]], c1 = opaque[grid[n + su - sw]], c2 = opaque[grid[n + su + sw]], c3 = opaque[grid[n - su + sw]];
          aoBits = ao(um, wm, c0) | (ao(up, wm, c1) << 2) | (ao(up, wp, c2) << 4) | (ao(um, wp, c3) << 6);
        }
        const list = slices[axis][side][q[axis]] ||= [];
        list.push(q[u] * dims[w] + q[w], id * 256 + aoBits + 1);
      }
    }
  });

  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3, w = (axis + 2) % 3;          // the face's two in-plane axes
    const du = dims[u], dw = dims[w];
    const mask = new Int32Array(du * dw);
    for (const s of [1, -1]) {
      const normal = [0, 0, 0]; normal[axis] = s;
      for (let i = 0; i < dims[axis]; i++) {
        const list = slices[axis][s > 0 ? 1 : 0][i];
        if (!list) continue;
        const cells = new Int32Array(list.length / 2);
        for (let f = 0, g = 0; f < list.length; f += 2, g++) { mask[list[f]] = list[f + 1]; cells[g] = list[f]; }
        cells.sort();
        // 2. merge equal faces into rectangles. Evenly lit faces grow both ways; faces along a crease (shading that
        //    only changes across the crease) grow along it.
        const plane = i + (s > 0 ? 1 : 0);
        for (const cell of cells) {
          const key = mask[cell]; if (!key) continue;
          const a = (cell / dw) | 0, c = cell - a * dw;
          const aoBits = (key - 1) & 255, ao = [aoBits & 3, (aoBits >> 2) & 3, (aoBits >> 4) & 3, (aoBits >> 6) & 3];
          const alongW = ao[0] === ao[3] && ao[1] === ao[2], alongU = ao[0] === ao[1] && ao[3] === ao[2];
          let wc = 1, wa = 1;
          if (alongW) while (c + wc < dw && mask[a * dw + c + wc] === key) wc++;
          if (alongU) {
            grow: while (a + wa < du) {
              for (let k = 0; k < wc; k++) if (mask[(a + wa) * dw + c + k] !== key) break grow;
              wa++;
            }
          }
          for (let x = 0; x < wa; x++) for (let k = 0; k < wc; k++) mask[(a + x) * dw + c + k] = 0;
          // 3. the rectangle's four corners
          const m = mats[(key - 1) >> 8], grp = groupFor(m), lit = aoBits !== 255;
          const cubeAt = (cu, cw) => { const r = [0, 0, 0]; r[axis] = plane + b.min[axis]; r[u] = cu + b.min[u]; r[w] = cw + b.min[w]; return r; };
          let cs = [cubeAt(a, c), cubeAt(a + wa, c), cubeAt(a + wa, c + wc), cubeAt(a, c + wc)];
          let aos = lit ? ao : [3, 3, 3, 3];
          // wind the corners so the face points outward
          const e1 = [0, 1, 2].map(k => cs[1][k] - cs[0][k]), e2 = [0, 1, 2].map(k => cs[2][k] - cs[0][k]);
          const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          if (cr[0] * normal[0] + cr[1] * normal[1] + cr[2] * normal[2] < 0) { cs = [cs[0], cs[3], cs[2], cs[1]]; aos = [aos[0], aos[3], aos[2], aos[1]]; }
          const base = grp.pos.length / 3, grain = grp.look.grain || 0;
          const boost = grain > 0 && !m.slot ? 1 + grain : 1;                         // (the texture darkens by up to 1/(1+grain))
          const tex = grain > 0 ? px * (m.cell || 1) : 0;
          for (let k = 0; k < 4; k++) {
            const r = cs[k];
            grp.pos.push(r[0] * m2, r[1] * m2, r[2] * m2); grp.nor.push(...normal);
            const l = AO_LIGHT[aos[k]] * boost;
            grp.col.push(Math.min(1, m.lin[0] * l), Math.min(1, m.lin[1] * l), Math.min(1, m.lin[2] * l));
            // texture: one texel per px block, laid on the face's plane; each axis and colour starts somewhere else
            // (streaky patterns run along v: turn them on fronts so they lie horizontal there too)
            if (tex) {
              let q = [r[0] * cm, r[1] * cm, r[2] * cm], A = axis, U = u, Wd = w;
              if (place) {                                                   // (in the building's cm, its own axes)
                for (let i = 0; i < place.rot; i++) q = [q[2], q[1], -q[0]];
                q = [q[0] + place.t[0], q[1] + place.t[1], q[2] + place.t[2]];
                A = place.rot % 2 && axis !== 1 ? 2 - axis : axis;
                U = A === 0 ? 2 : (A + 1) % 3; Wd = A === 0 ? 1 : (A + 2) % 3;     // (an upright face: across, then up)
              }
              const [pu, pw] = A !== 1 && (place || A === 2) && STREAKY.has(grp.look.pattern) ? [q[Wd], q[U]] : [q[U], q[Wd]];
              if (grp.look.pattern === 'blocks') { grp.uv.push(pu / tex / GRAIN_TEX, (pw / tex + A * 20 + (m.id * 12) % 64) / GRAIN_TEX); continue; }   // (its lines lie on the cubes' edges)
              const id = place ? m.seed : m.id;                                // (the same colour starts the same everywhere)
              grp.uv.push((pu / tex + A * 23 + (id * 7) % 64) / GRAIN_TEX, (pw / tex + A * 41 + (id * 13) % 64) / GRAIN_TEX);
            }
          }
          // split along the diagonal that keeps the shading smooth
          if (aos[0] + aos[2] < aos[1] + aos[3]) grp.idx.push(base, base + 1, base + 3, base + 1, base + 2, base + 3);
          else grp.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
    }
  }

  let triangles = 0;
  const groups = [...out.values()].map(g => {
    triangles += g.idx.length / 3;
    return {
      look: g.look, positions: new Float32Array(g.pos), normals: new Float32Array(g.nor), colors: new Float32Array(g.col),
      uvs: g.uv.length ? new Float32Array(g.uv) : null, indices: new Uint32Array(g.idx),
    };
  });
  return {
    groups, cubes: v.count, triangles,
    min: [b.min[0] * m2, b.min[1] * m2, b.min[2] * m2], max: [(b.max[0] + 1) * m2, (b.max[1] + 1) * m2, (b.max[2] + 1) * m2],
  };
}
