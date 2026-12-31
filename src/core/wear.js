// WHAT TIME, WEATHER AND A HARD LIFE DO TO A MODEL. All of it works on the cubes of a finished model (shape.js) and gives back a new shape; the model itself stays as it is.
//   wear(shape, look) -> shape      the same look and the same seed always give the same result
//   look: { seed,  damage 0..1, solid (true: cubes really go; false: only what you see on the surface changes), where: 'all' | 'top' | 'bottom' | 'front' | 'back' | 'left' | 'right', glass, lights (false: spared), parts: names or null,
//           dirt, rust, moss, snow, fade 0..1,   colours: { main, second, third } | null,   stuff: 'wood' | 'stone' | 'metal' | null,   time: 'day' | 'night' | null }
// It is not random cubes: bites are taken where a thing is hit in real life (corners and edges first), paint is pushed in and scratched, stone breaks and cracks, panes break one by one from where
// they were hit, lamps go out as a whole, dirt lies low and in the corners, snow and moss on top. What would hang in the air afterwards falls off; a bite that would bring down half the thing is not taken.
export const CLEAN = { seed: 1, damage: 0, solid: true, where: 'all', glass: true, lights: true, parts: null, dirt: 0, rust: 0, moss: 0, snow: 0, fade: 0, colours: null, stuff: null, time: null };
export const DAMAGE = [
  { id: 'clean', name: 'Clean', set: { damage: 0, dirt: 0, rust: 0, moss: 0, fade: 0 } }, { id: 'light', name: 'Light', set: { damage: 0.25, dirt: 0.15, rust: 0.05, moss: 0, fade: 0 } }, { id: 'moderate', name: 'Moderate', set: { damage: 0.55, dirt: 0.3, rust: 0.2, moss: 0, fade: 0.05 } },
  { id: 'heavy', name: 'Heavy', set: { damage: 0.95, dirt: 0.5, rust: 0.4, moss: 0, fade: 0.1 } }, { id: 'abandoned', name: 'Abandoned', set: { damage: 0.6, dirt: 0.8, rust: 0.6, moss: 0.3, fade: 0.4 } }];
export const PAINTS = [
  { id: 'red', name: 'Red', main: '#b3262b', second: '#e8dcc4', third: '#2b2d33' }, { id: 'blue', name: 'Blue', main: '#255fa8', second: '#e4e8ec', third: '#f0b429' }, { id: 'green', name: 'Green', main: '#2f6b45', second: '#e9dfc2', third: '#a9562c' }, { id: 'yellow', name: 'Yellow', main: '#e0a51c', second: '#2a2c31', third: '#d9d6cc' },
  { id: 'orange', name: 'Orange', main: '#d0611e', second: '#2f4858', third: '#efe3c8' }, { id: 'teal', name: 'Teal', main: '#1f7f82', second: '#f0ddb8', third: '#c2452f' }, { id: 'violet', name: 'Violet', main: '#5b3f96', second: '#e7b7cf', third: '#e8c14b' }, { id: 'pink', name: 'Pink', main: '#d0628f', second: '#f3e9e2', third: '#35686b' },
  { id: 'white', name: 'White', main: '#dcdbd5', second: '#40454d', third: '#b8382c' }, { id: 'charcoal', name: 'Charcoal', main: '#363a42', second: '#8f959e', third: '#d8a033' }, { id: 'sand', name: 'Sand', main: '#c3a273', second: '#6d5136', third: '#4e6b5a' }, { id: 'brown', name: 'Brown', main: '#70452b', second: '#cbb18a', third: '#39503c' }];
export const isPlain = (l) => !l || !(l.damage || l.dirt || l.rust || l.moss || l.snow || l.fade || l.colours || l.stuff || l.time);
const dice = (seed) => { let a = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (x, y, z, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 85734213); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z, s) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k); let n = 0; for (let a = 0; a < 8; a++) { const p = a & 1, q = a >> 1 & 1, r = a >> 2; n += hash(i + p, j + q, k + r, s) * (p ? u : 1 - u) * (q ? v : 1 - v) * (r ? w : 1 - w); } return n; }
const rgbOf = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), hexOf = (c) => `#${c.map(x => Math.round(255 * Math.max(0, Math.min(1, x))).toString(16).padStart(2, '0')).join('')}`, lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, mix = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t), dim = (c, t) => c.map(x => x * t);
const pane = (l) => l.kind === 'glass' || !!l.pane;
const hard = (l) => l.kind === 'paint' || l.kind === 'metal' || l.kind === 'gloss';      // it bends and rusts; everything else breaks and cracks

export function wear(shape, wish) {
  const L = { ...CLEAN, ...wish }; let bodies = shape.bodies; const box = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; for (const b of bodies) for (let k = 0; k < 3; k++) { box[0][k] = Math.min(box[0][k], b.min[k] + shape.cell); box[1][k] = Math.max(box[1][k], b.min[k] + (b.dims[k] - 1) * shape.cell); }
  if (L.colours) bodies = repaint(bodies, L.colours); bodies = bodies.map((b, n) => one(b, n, shape.cell, box, L)); return { ...shape, bodies };
}
// a body's own colours, and new ones made from them as they are needed
function book(b) { const looks = b.looks.slice(), made = new Map(); return { looks, from(v, key, change) { const k = v + key; let i = made.get(k); if (i == null) { i = looks.length + 2; if (i > 65000) return v; looks.push({ ...looks[v - 2], ...change(looks[v - 2]) }); made.set(k, i); } return i; } }; }
// a new colour on something painted is no longer the paint slot's colour
const as = (l, rgb) => ({ rgb, ...(l.kind === 'paint' ? { kind: 'metal', slot: undefined, slotHex: undefined } : {}) });

function one(b, n, cell, box, L) {
  const [W, H, D] = b.dims, HD = H * D, id = b.id.slice(), SIX = [HD, -HD, D, -D, 1, -1], B = book(b), at3 = (c) => { const k = c % D, j = ((c - k) / D) % H; return [Math.floor(c / HD), j, k]; }, size = Math.max(...[0, 1, 2].map(k => box[1][k] - box[0][k])) / cell, R = dice(L.seed * 97 + n * 13 + 5);
  const share = (c) => at3(c).map((q, k) => (b.min[k] + (q + 0.5) * cell - box[0][k]) / Math.max(cell, box[1][k] - box[0][k])), wheel = b.joints.some(j => j.radius), S3 = { top: [1, 1], bottom: [1, 0], front: [2, 1], back: [2, 0], right: [0, 1], left: [0, 0] }[L.where];
  const here = (c) => { if (L.parts && !L.parts.includes(b.name === 'body' ? b.looks[b.id[c] - 2]?.part || 'body' : b.name)) return false; if (!S3) return true; const s = share(c)[S3[0]]; return S3[1] ? s > 0.6 : s < 0.4; };
  const skin = () => { const out = []; for (let c = HD; c < id.length - HD; c++) if (id[c] > 1) for (const d of SIX) if (!id[c + d]) { out.push(c); break; } return out; };
  let top = skin();
  if (L.damage > 0) { hit(); top = skin(); }
  if (L.dirt || L.rust || L.moss || L.snow || L.fade || L.stuff || L.time) colour();
  return { ...b, id, looks: B.looks };

  function hit() {
    const A = L.damage, able = top.filter(here); if (!able.length) return; const gone = new Map(), sites = [], pick = () => able[Math.floor(R() * able.length)], open = (c) => { const [i, j, k] = at3(c); let n = 0; for (let x = -2; x <= 2; x += 2) for (let y = -2; y <= 2; y += 2) for (let z = -2; z <= 2; z += 2) { const p = i + x, q = j + y, r = k + z; if (p < 0 || q < 0 || r < 0 || p >= W || q >= H || r >= D || !id[(p * H + q) * D + r]) n++; } return n; };
    // the bites: corners and edges first
    const many = wheel ? 0 : Math.round((6 + 40 * A) * A * Math.min(1.6, Math.max(0.3, able.length / (size * size * 1.5)))) + (A > 0.1 ? 1 : 0);
    for (let q = 0; q < many; q++) { let best = -1, most = -1; for (let t = 0; t < 7; t++) { const c = pick(), v = id[c]; if (v < 2 || pane(B.looks[v - 2]) || B.looks[v - 2].kind === 'glow' || (L.where !== 'bottom' && share(c)[1] < 0.09)) continue; const o = open(c) + R() * 7; if (o > most) { most = o; best = c; } } if (best < 0) continue; sites.push({ c: best, p: at3(best), v: id[best], hard: hard(B.looks[id[best] - 2]), r: Math.max(1.3, size * (q < A * A * 4.4 ? 0.085 + 0.06 * R() : 0.016 + 0.05 * R() * R()) * (0.6 + A * 0.6) * (hard(B.looks[id[best] - 2]) ? 0.8 : 1)) }); }
    const each = (s, r, f) => { const [i, j, k] = s.p, q = Math.ceil(r); for (let x = Math.max(1, i - q); x <= Math.min(W - 2, i + q); x++) for (let y = Math.max(1, j - q); y <= Math.min(H - 2, j + q); y++) for (let z = Math.max(1, k - q); z <= Math.min(D - 2, k + q); z++) { const c = (x * H + y) * D + z; if (id[c]) f(c, Math.hypot(x - i, y - j, z - k) / s.r + (noise(x / 2.3, y / 2.3, z / 2.3, L.seed + 3) - 0.5) * 0.9); } };
    if (L.solid) { sites.forEach((s, n) => each(s, s.r * 1.4, (c, d) => { if (d < (s.hard ? 0.72 : 0.9) && !gone.has(c) && share(c)[1] > 0.06) gone.set(c, n); })); panes(true); fall(); } else panes(false);
    for (const [c] of gone) id[c] = 0;
    // what comes to light: painted metal is pushed in (its own paint, in its own shade), stone and wood show their raw inside, behind a pane it is dark
    let edge = [...gone.keys()]; for (const c of edge) for (const d of SIX) if (id[c + d] === 1) { const s = sites[gone.get(c)], v = s ? s.v : 0, l = v && B.looks[v - 2], q = Math.floor(R() * 3); id[c + d] = !v ? B.from(firstLook(), 'dark', () => ({ kind: 'matte', slot: undefined, slotHex: undefined, opacity: 1, pane: false, rgb: [0.07, 0.07, 0.08] })) : s.hard ? B.from(v, `in${q}`, (l) => ({ rgb: dim(l.rgb, 0.62 + q * 0.09) })) : B.from(v, `raw${q}`, () => ({ rgb: mix(dim(l.rgb, 0.6 + q * 0.1), [0.42, 0.38, 0.34], 0.25) })); }
    for (const s of sites) each(s, s.r * 1.9, (c, d) => { const v = id[c]; if (v < 2 || d > 1.25 || !b.looks[v - 2] || pane(B.looks[v - 2]) || B.looks[v - 2].kind === 'glow' || R() < d - 0.35) return; const l = B.looks[v - 2]; id[c] = hard(l) ? B.from(v, R() < 0.35 ? 'bare' : 'rub', (l) => as(l, mix(l.rgb, lum(l.rgb) > 0.5 ? [0.36, 0.35, 0.35] : [0.6, 0.6, 0.61], 0.4))) : B.from(v, 'rim', (l) => as(l, dim(l.rgb, 0.78))); });
    // cracks in what is hard and brittle, scratches in paint: lines that wander over the surface
    const lines = wheel ? 0 : Math.round(A * (6 + R() * 6)); for (let q = 0; q < lines; q++) { const from = sites.length && R() < 0.6 ? near(sites[Math.floor(R() * sites.length)]) : pick(); if (from == null) continue; line(from, size * (0.05 + 0.2 * R() * A)); }
    // lamps go out as a whole
    if (L.lights) for (const g of clumps(c => id[c] > 1 && B.looks[id[c] - 2].kind === 'glow')) if (g.some(here) && R() < A * 0.75) for (const c of g) id[c] = B.from(id[c], 'off', (l) => ({ kind: 'matte', rgb: mix(dim(l.rgb, 0.28), [0.2, 0.2, 0.21], 0.5) }));

    function firstLook() { for (let i = 0; i < b.looks.length; i++) if (b.looks[i].kind !== 'glow') return i + 2; return 2; }
    function near(s) { let best = null, d = 1e9; for (let t = 0; t < 60; t++) { const c = pick(), p = at3(c), e = Math.hypot(...p.map((x, k) => x - s.p[k])); if (e < d && id[c] > 1) { d = e; best = c; } } return d < s.r * 4 + 6 ? best : pick(); }
    function line(c, long) {
      if (id[c] < 2) return; let [x, y, z] = at3(c); const ax = [HD, D, 1].findIndex(s => !id[c + s] || !id[c - s]); if (ax < 0) return; let a = R() * Math.PI * 2; const u = (ax + 1) % 3, w = (ax + 2) % 3, p = [x, y, z]; if (ax !== 1 && !hard(B.looks[id[c] - 2])) a = Math.PI * (R() < 0.5 ? 0.5 : -0.5) * (u === 1 ? 0 : 1) + (R() - 0.5) * 1.6;
      for (let s = 0; s < long; s++) { let hitAt = 0; for (const o of [0, 1, -1]) { const q = p.map(Math.round); q[ax] += o; if (q.some((v, k) => v < 1 || v > b.dims[k] - 2)) return; const e = (q[0] * H + q[1]) * D + q[2]; if (id[e] > 1 && SIX.some(d => !id[e + d])) { hitAt = e; p[ax] += o; break; } } if (!hitAt) return; const v = id[hitAt], l = B.looks[v - 2]; if (!here(hitAt)) return; if (!pane(l) && l.kind !== 'glow' && v - 2 < b.looks.length) id[hitAt] = hard(l) ? B.from(v, 'scratch', (l) => as(l, mix(l.rgb, lum(l.rgb) > 0.45 ? [0.25, 0.25, 0.27] : [0.7, 0.7, 0.72], 0.55))) : B.from(v, 'crack', (l) => as(l, dim(l.rgb, 0.42))); if (!hard(l)) a += (R() - 0.5) * 1.1; p[u] += Math.cos(a); p[w] += Math.sin(a); }
    }
    // every pane for itself: whole, cracked from one point, or broken with splinters left in the frame
    function panes(real) {
      if (!L.glass) return; for (const g of clumps(c => id[c] > 1 && pane(B.looks[id[c] - 2]))) {
        if (g.length < 3 || !g.some(here) || R() > A * 1.15) continue; const o = at3(g[Math.floor(R() * g.length)]), broken = real && R() < A * 0.85, rays = Array.from({ length: 5 + Math.floor(R() * 4) }, () => R() * Math.PI * 2), span = [0, 1, 2].map(k => { let a = 1e9, z = -1e9; for (const c of g) { const v = at3(c)[k]; if (v < a) a = v; if (v > z) z = v; } return z - a; }), ax = span.indexOf(Math.min(...span)), u = (ax + 1) % 3, w = (ax + 2) % 3, far = Math.max(2, Math.hypot(span[u], span[w])), IN = new Set(g);
        for (const c of g) { const p = at3(c), x = p[u] - o[u], y = p[w] - o[w], r = Math.hypot(x, y), a = Math.atan2(y, x), ray = rays.some(t => Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))) * r < 0.62) && r < far * 0.75;
          const rim = SIX.some(d => id[c + d] > 1 && !IN.has(c + d)); if (broken && (rim ? hash(...p, L.seed) > 0.62 : noise(p[0] / 2, p[1] / 2, p[2] / 2, L.seed + 9) + r / far * 0.35 < 0.45 + A * 0.4)) gone.set(c, -1); else if (ray || r < 1.1) id[c] = B.from(id[c], 'split', (l) => ({ ...(l.kind === 'glass' ? { opacity: Math.min(1, l.opacity + 0.35) } : {}), rgb: mix(l.rgb, [0.86, 0.9, 0.93], 0.7) })); } }
    }
    // what nothing holds any more falls; if that is a big piece, the bites next to it are not taken
    function fall() {
      const whole = pieces(c => id[c] > 0); for (let turn = 0; turn < 5; turn++) {
        const now = pieces(c => id[c] > 0 && !gone.has(c)), best = new Map(); now.count.forEach((n, i) => { if (!i) return; const o = whole.of[now.first[i]]; if (!best.has(o) || now.count[best.get(o)] < n) best.set(o, i); }); const keep = new Set(best.values()), back = new Set(), loose = []; now.count.forEach((n, i) => { if (i && !keep.has(i)) loose.push(i); }); if (!loose.length) return; const total = whole.count[whole.of[now.first[Math.max(1, best.values().next().value || 1)]]] || 1, big = new Set(loose.filter(i => now.count[i] > total * 0.06 && turn < 4)), small = new Set(loose.filter(i => !big.has(i)));
        if (big.size) for (const [c, n] of gone) if (SIX.some(d => big.has(now.of[c + d]))) back.add(n); if (back.size && !(back.size === 1 && back.has(-1))) { for (const [c, n] of [...gone]) if (back.has(n)) gone.delete(c); continue; } if (back.has(-1)) { for (const [c, n] of [...gone]) if (n === -1 && SIX.some(d => big.has(now.of[c + d]))) gone.delete(c); continue; }
        for (let c = 0; c < id.length; c++) if (small.has(now.of[c])) gone.set(c, -2); return; }
    }
  }
  function pieces(is) { const of = new Int32Array(id.length), count = [0], first = [0], stack = []; for (let c = HD; c < id.length - HD; c++) { if (of[c] || !is(c)) continue; const n = count.length; count.push(0); first.push(c); of[c] = n; stack.push(c); while (stack.length) { const e = stack.pop(); count[n]++; for (const d of SIX) { const f = e + d; if (f >= 0 && f < id.length && !of[f] && is(f)) { of[f] = n; stack.push(f); } } } } return { of, count, first }; }
  function clumps(is) { const seen = new Set(), out = []; for (const c of top) { if (seen.has(c) || !is(c)) continue; const g = [c]; seen.add(c); for (let q = 0; q < g.length; q++) for (const x of [-HD, 0, HD]) for (const y of [-D, 0, D]) for (const z of [-1, 0, 1]) { const e = g[q] + x + y + z; if (e >= 0 && e < id.length && !seen.has(e) && is(e)) { seen.add(e); g.push(e); } } out.push(g); } return out; }

  function colour() {
    const s = L.seed * 7, U = Math.max(2.2, size / 34), step = (x) => Math.max(0, Math.min(3, Math.round(x * 3))), lit = new Map(); if (L.time === 'night') for (const g of clumps(c => id[c] > 1 && pane(B.looks[id[c] - 2]) && !wheel)) if (g.length > 5 && R() < 0.6) for (const c of g) lit.set(c, 1);
    const grain = L.stuff && [0, 1, 2].sort((p, q) => b.dims[q] - b.dims[p])[0];
    for (const c of top) {
      let v = id[c]; const l = B.looks[v - 2]; if (!here(c) && L.where !== 'all') continue; const [i, j, k] = at3(c), h = share(c)[1], X = i / U, Y = j / U, Z = k / U;
      if (l.kind === 'glow') { if (L.time) id[c] = B.from(v, L.time, (l) => (L.time === 'night' ? { strength: Math.min(9, l.strength * 1.9) } : { kind: 'matte', rgb: mix(l.rgb, [0.55, 0.55, 0.55], 0.45) })); continue; }
      if (pane(l)) { if (lit.has(c)) { id[c] = B.from(v, 'lit', () => ({ kind: 'glow', pane: false, opacity: 1, strength: 1.5, rgb: [1, 0.79, 0.45] })); continue; } const d = step(L.dirt * 1.1 * noise(X, Y, Z, s) + L.snow * 0); if (d) id[c] = B.from(v, `d${d}`, (l) => ({ ...(l.kind === 'glass' ? { opacity: Math.min(1, l.opacity + d * 0.12) } : {}), rgb: mix(l.rgb, [0.42, 0.38, 0.31], d * 0.2) })); continue; }
      if (L.stuff && !wheel) { const p = [i, j, k], q = Math.floor(hash(...p.map((x, a) => (a === grain ? Math.floor(x / 7) : L.stuff === 'wood' ? x : Math.floor(x / 2))), s) * 4); v = B.from(v, `${L.stuff}${q}`, (l) => { const t = 0.55 + 0.6 * lum(l.rgb) + (q - 1.5) * 0.055; return { ...as(l, dim({ wood: [0.62, 0.42, 0.25], stone: [0.63, 0.62, 0.6], metal: [0.66, 0.69, 0.73] }[L.stuff], t)), kind: L.stuff === 'metal' ? 'metal' : 'matte' }; }); }
      const up = !id[c + D], under = !id[c - D] && !up, n = noise(X, Y, Z, s + 1), fine = hash(i, j, k, s) * 0.3 - 0.15, tuck = SIX.reduce((q, d) => q + (id[c + d] ? 1 : 0), 0) > 4 ? 0.12 : 0;
      if (L.fade) { const d = step(L.fade * (0.7 + 0.5 * n)); if (d) v = B.from(v, `f${d}`, (l) => as(l, mix(l.rgb, Array(3).fill(0.12 + lum(l.rgb) * 0.8), d * 0.2))); }
      if (L.rust) { const r = noise(X * 1.3, Y * 0.9, Z * 1.3, s + 2) + fine * 0.7 + (under ? 0.12 : 0) + (0.5 - h) * 0.16 + tuck, was = B.looks[v - 2]; if (hard(was) && r > 1.02 - L.rust * 0.62) { const q = r > 1.14 - L.rust * 0.62 ? 2 : hash(k, i, j, s) < 0.5 ? 0 : 1; v = B.from(v, `r${q}`, (l) => ({ ...as(l, mix(l.rgb, [[0.52, 0.27, 0.12], [0.43, 0.2, 0.1], [0.3, 0.15, 0.09]][q], 0.86)), kind: 'matte' })); } }
      if (L.dirt) { const d = step(L.dirt * (0.55 + (1 - h) * (1 - h) * 0.75 + tuck) * (0.35 + n * 1.2) + fine * L.dirt * 0.5); if (d) v = B.from(v, `d${d}`, (l) => as(l, mix(l.rgb, up ? [0.5, 0.44, 0.35] : [0.27, 0.22, 0.17], d * 0.2))); }
      if (L.moss) { const m = noise(X * 1.1, Y * 1.1, Z * 1.1, s + 4) + fine + (up ? 0.22 : 0) + Math.max(0, 0.3 - h) * 0.6 + tuck; if (m > 1.1 - L.moss * 0.6) { const q = Math.floor(hash(j, k, i, s) * 3); v = B.from(v, `m${q}`, (l) => ({ ...as(l, mix(l.rgb, [[0.27, 0.38, 0.14], [0.35, 0.46, 0.19], [0.2, 0.3, 0.12]][q], 0.85)), kind: 'matte' })); } }
      if (L.snow) { const m = (up ? 1 : id[c + D] > 1 && !id[c + 2 * D] ? 0.42 : 0) + (noise(X * 0.9, Y, Z * 0.9, s + 5) - 0.5) * 0.7; if (m > 1.12 - L.snow) { const q = Math.floor(hash(i, k, j, s) * 2); v = B.from(v, `s${q}`, (l) => ({ ...as(l, [[0.93, 0.95, 0.97], [0.87, 0.91, 0.95]][q]), kind: 'matte' })); } }
      id[c] = v;
    }
  }
}
// ANOTHER COLOUR SCHEME: the colours of a model fall into a few families (its reds, its light greys...). The biggest becomes the new main colour, the next the second, and so on; light and dark within a family stay as they were.
// Black, dark grey, glass and lamps stay themselves, so a car keeps its tyres and a house its windows
function repaint(bodies, to) {
  const fam = new Map(), nameOf = (l) => { if (pane(l) || l.kind === 'glow') return null; const [r, g, b] = l.slotHex ? rgbOf(l.slotHex) : l.rgb, hi = Math.max(r, g, b), lo = Math.min(r, g, b), sat = hi ? (hi - lo) / hi : 0; if (hi < 0.24) return null; if (sat < 0.2) return hi > 0.55 ? 'light' : null; const h = hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4; return `h${Math.round(h) % 6}`; };
  for (const b of bodies) for (const l of b.looks) { const f = nameOf(l); if (!f) continue; const e = fam.get(f) || { n: 0, sum: 0 }; e.n += l.n; e.sum += lum(l.rgb) * l.n; fam.set(f, e); }
  const order = [...fam.entries()].sort((a, b) => b[1].n - a[1].n), wants = [to.main, to.second, to.third].filter(Boolean).map(rgbOf), map = new Map(order.slice(0, wants.length).map(([f, e], i) => [f, { c: wants[i], mid: Math.max(0.05, e.sum / e.n) }]));
  return bodies.map(b => ({ ...b, looks: b.looks.map(l => { const m = map.get(nameOf(l)); if (!m) return l; const t = Math.max(0.35, Math.min(1.7, lum(l.rgb) / m.mid)), rgb = (t <= 1 ? dim(m.c, t) : mix(m.c, [1, 1, 1], Math.min(0.6, (t - 1) * 0.6))); return { ...l, rgb, ...(l.slot ? { slotHex: hexOf(rgb) } : {}) }; }) }));
}
// a scheme nobody picked: a main colour, one that goes with it, and an accent
export function anyPaint(seed) { const R = dice(seed), h = R() * 360, hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return hexOf([f(0), f(8), f(4)]); }, way = [30, 180, 150, 210][Math.floor(R() * 4)]; return { id: 'any', name: 'Surprise', main: hsl(h, 0.42 + R() * 0.3, 0.32 + R() * 0.2), second: R() < 0.5 ? hsl(h, 0.12, 0.82) : hsl((h + way) % 360, 0.3, 0.68), third: hsl((h + way) % 360, 0.6, 0.45) }; }
