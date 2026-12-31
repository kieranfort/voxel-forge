// SIMPLE BOXES ROUND A MODEL, for a game to bump into: never the thousands of cubes themselves.
//   boxesOf(shape, { most, each }) -> [{ part, min, max }] in metres      most = at the most so many boxes a part; each = a part that moves (a wheel) gets its own, else all is one part
// The cubes are taken coarse, laid together into blocks, and then the two blocks that waste the least room are made one, again and again, until few enough are left.
export function boxesOf(shape, { most = 6, each = true } = {}) {
  const out = [], groups = each ? shape.bodies.map(b => [b]) : [shape.bodies];
  for (const list of groups) {
    let boxes = []; const size = Math.max(...list.flatMap(b => b.dims)) * shape.cell, fine = most <= 1 ? 1e9 : size / (most > 12 ? 30 : 18); for (const b of list) boxes.push(...blocks(b, shape.cell, fine));
    const vol = (b) => (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), both = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])];
    boxes.sort((a, b) => vol(b) - vol(a)); if (boxes.length > 260) { const rest = boxes.splice(260); for (const r of rest) { let best = 0, d = 1e18; boxes.forEach((b, i) => { const w = vol(both(b, r)) - vol(b); if (w < d) { d = w; best = i; } }); boxes[best] = both(boxes[best], r); } }
    while (boxes.length > most) { let bi = 0, bj = 1, d = 1e18; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const w = vol(both(boxes[i], boxes[j])) - vol(boxes[i]) - vol(boxes[j]); if (w < d) { d = w; bi = i; bj = j; } } boxes[bi] = both(boxes[bi], boxes[bj]); boxes.splice(bj, 1); }
    for (const b of boxes) out.push({ part: each ? list[0].name : 'body', min: b.slice(0, 3).map(x => +(x / 100).toFixed(4)), max: b.slice(3).map(x => +(x / 100).toFixed(4)) });
  }
  return out;
}
function blocks(b, cell, fine) {
  const f = Math.max(1, Math.round(fine / cell)), [W, H, D] = b.dims, n = b.dims.map(x => Math.ceil((x - 2) / f)), full = new Uint16Array(n[0] * n[1] * n[2]), at = (i, j, k) => (i * n[1] + j) * n[2] + k, lo = new Map();
  for (let i = 1; i < W - 1; i++) for (let j = 1; j < H - 1; j++) for (let k = 1; k < D - 1; k++) { if (!b.id[(i * H + j) * D + k]) continue; const c = at(Math.floor((i - 1) / f), Math.floor((j - 1) / f), Math.floor((k - 1) / f)); full[c] = 1; const q = lo.get(c); if (!q) lo.set(c, [i, j, k, i + 1, j + 1, k + 1]); else { if (i < q[0]) q[0] = i; if (j < q[1]) q[1] = j; if (k < q[2]) q[2] = k; if (i + 1 > q[3]) q[3] = i + 1; if (j + 1 > q[4]) q[4] = j + 1; if (k + 1 > q[5]) q[5] = k + 1; } }
  const out = []; for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
    if (!full[at(i, j, k)]) continue; let z = k + 1, x = i + 1, y = j + 1; while (z < n[2] && full[at(i, j, z)]) z++; const row = (x, y) => { for (let q = k; q < z; q++) if (!full[at(x, y, q)]) return false; return true; }; while (x < n[0] && row(x, j)) x++; up: for (; y < n[1]; y++) for (let q = i; q < x; q++) if (!row(q, y)) break up;
    let box = null; for (let p = i; p < x; p++) for (let q = j; q < y; q++) for (let r = k; r < z; r++) { full[at(p, q, r)] = 0; const o = lo.get(at(p, q, r)); box = box ? [Math.min(box[0], o[0]), Math.min(box[1], o[1]), Math.min(box[2], o[2]), Math.max(box[3], o[3]), Math.max(box[4], o[4]), Math.max(box[5], o[5])] : o.slice(); } out.push(box.map((v, q) => b.min[q % 3] + v * cell)); }
  return out;
}
