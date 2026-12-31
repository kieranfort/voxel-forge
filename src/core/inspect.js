// WHAT IS WRONG WITH A MODEL, worked out from its cubes alone (no AI, no pictures): parts that hang in the air, a size nobody would believe, cubes too big
// for so small a thing, no colours, falling over. inspect(v, { kind }) -> [{ id, weight, text (for people), tell (for the AI, with where it is) }], worst first.
// v = the Voxels of a model in one file (render() asks for it when config.inspect is set). Everything here is a hint: a balloon may well hang in the air.
const SIZE = { vehicles: [0.6, 40], buildings: [1.5, 80], nature: [0.05, 40], home: [0.08, 8], food: [0.02, 3], fantasy: [0.02, 80], things: [0.02, 40] };      // the longest side, m
const cm = (x) => (Math.abs(x) < 10 ? Math.round(x * 10) / 10 : Math.round(x)), m = (x) => (x < 1 ? `${cm(x * 100)} cm` : `${x.toFixed(x < 10 ? 1 : 0)} m`);
const many = (n, one, more) => (n === 1 ? one : more.replace('#', n));

// the cubes as runs along z, column by column: far fewer than cubes, so even a house of millions is quick
function runsOf(cells) {
  const columns = new Map(), chunks = [...cells.chunks.entries()].sort((a, b) => a[0] - b[0]);      // (sorted: along z within a column of chunks)
  for (const [key, ch] of chunks) {
    const ci = (Math.floor(key / 65536) - 128) * 16, cj = (Math.floor(key / 256) % 256 - 128) * 16, ck = (key % 256 - 128) * 16;
    for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
      const at = (a << 8) | (b << 4); let start = -1;
      for (let k = 0; k <= 16; k++) {
        const full = k < 16 && ch[at | k] !== 0; if (full && start < 0) start = k;
        if (!full && start >= 0) {
          const i = ci + a, j = cj + b, col = (i + 4096) * 8192 + (j + 4096); let list = columns.get(col); if (!list) columns.set(col, list = []);
          const last = list[list.length - 1]; if (last && last.z1 === ck + start) last.z1 = ck + k; else list.push({ i, j, z0: ck + start, z1: ck + k, up: null }); start = -1;
        }
      }
    }
  }
  return columns;
}
const root = (r) => { while (r.up) { if (r.up.up) r.up = r.up.up; r = r.up; } return r; };
// parts = cubes that touch, corners too (reach 2: or with one empty cube between them) -> [{ cubes, min, max (cube numbers; max is one past), sum, foot }]; foot = the cubes up to that height count as what it stands on
export function partsOf(cells, reach = 1, foot = -1e9) {
  const near = []; for (let i = 0; i <= reach; i++) for (let j = -reach; j <= reach; j++) if (i > 0 || j > 0) near.push(i * 8192 + j); const gap = reach - 1;
  const columns = runsOf(cells);
  for (const [col, list] of columns) for (const d of near) {
    const other = columns.get(col + d); if (!other) continue; let a = 0, b = 0;
    while (a < list.length && b < other.length) { const p = list[a], q = other[b]; if (p.z0 <= q.z1 + gap && q.z0 <= p.z1 + gap) { const x = root(p), y = root(q); if (x !== y) y.up = x; } if (p.z1 < q.z1) a++; else b++; }
  }
  const parts = new Map();
  for (const list of columns.values()) for (const r of list) {
    const k = root(r), n = r.z1 - r.z0; let p = parts.get(k); if (!p) parts.set(k, p = { cubes: 0, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], sum: [0, 0], foot: [1e9, 1e9, -1e9, -1e9] });
    p.cubes += n; p.sum[0] += (r.i + 0.5) * n; p.sum[1] += (r.z0 + r.z1) / 2 * n;
    if (r.j <= foot) { p.foot[0] = Math.min(p.foot[0], r.i); p.foot[1] = Math.min(p.foot[1], r.z0); p.foot[2] = Math.max(p.foot[2], r.i + 1); p.foot[3] = Math.max(p.foot[3], r.z1); }
    p.min = [Math.min(p.min[0], r.i), Math.min(p.min[1], r.j), Math.min(p.min[2], r.z0)]; p.max = [Math.max(p.max[0], r.i + 1), Math.max(p.max[1], r.j + 1), Math.max(p.max[2], r.z1)];
  }
  return [...parts.values()].sort((a, b) => b.cubes - a.cubes);
}

export function inspect(v, { kind = 'things' } = {}) {
  const out = [], say = (id, weight, text, tell = text) => out.push({ id, weight, text, tell }); if (!v?.count) return out;
  const c = v.cube, b = v.bounds(), low = b.min[1], parts = v.children?.length || v.free ? [] : partsOf(v.cells, c <= 2.5 ? 2 : 1, low + Math.max(1, Math.round((b.max[1] - low) * 0.05))), size = [0, 1, 2].map(k => (b.max[k] + 1 - b.min[k]) * c / 100), long = Math.max(...size);
  // 1. hanging in the air: it touches neither the ground nor anything that stands. Crumbs (less than a hair of (next to nothing of the model) and gaps of one small cube, which nobody sees, are left out
  const crumb = Math.max(3, v.count * 0.00002), air = parts.filter(p => p.min[1] > low && p.cubes >= crumb);
  if (parts.length && air.length) {
    const at = (p) => `${[0, 1, 2].map(k => cm((p.max[k] - p.min[k]) * c)).join(' x ')} cm, from x ${cm(p.min[0] * c)}, y ${cm(p.min[1] * c)}, z ${cm(p.min[2] * c)}`;
    const share = air.reduce((s, p) => s + p.cubes, 0) / v.count;
    say('air', Math.min(8, 2 + air.length * 0.5 + share * 8), many(air.length, 'One part hangs in the air.', '# parts hang in the air.'), `${many(air.length, 'One part hangs in the air and touches nothing', '# parts hang in the air and touch nothing')}: ${air.slice(0, 8).map(at).join('; ')}${air.length > 8 ? '; and more' : ''}. Join them to what they belong to, unless they are meant to float (smoke, sparks, a balloon).`);
  }
  // 2. the size
  const [least, most] = SIZE[kind] || SIZE.things;
  if (long > most || long < least) say('size', 3, `It is ${m(long)} long, which is ${long > most ? 'very big' : 'very small'}.`, `Its longest side is ${m(long)} (${size.map(x => x.toFixed(2)).join(' x ')} m, width x height x depth), which looks ${long > most ? 'too big' : 'too small'}. All numbers are centimetres.`);
  // 3. too few cubes to show anything, though smaller ones could be had
  const across = long * 100 / c; if (across < 16 && c > 1.25) say('coarse', 2, 'The cubes are too big for a thing this small.', `The longest side is only ${Math.round(across)} cubes, so nothing can be shown on it. Use a finer detail level.`);
  // 4. colours
  const count = new Map(); v.cells.forEach((i, j, k, col) => count.set(col, (count.get(col) || 0) + 1));
  const top = Math.max(...count.values()) / v.count; if (![...count.keys()].every(k => /^[#@]/.test(k))) { /* wood, metal and the like have shades of their own */ } else if (count.size < 3 || (count.size < 5 && top > 0.95)) say('flat', 1.5, `It has only ${many(count.size, 'one colour', '# colours')}.`, `There ${many(count.size, 'is only one colour', 'are only # colours')} on the whole model. Give big surfaces two or three close shades and the parts colours of their own.`);
  // 5. would it stand? (only when all of it stands on one foot: the middle of its weight has to be over that foot)
  const stands = parts.filter(p => p.min[1] === low);
  if (stands.length && !air.length) {
    const foot = [1e9, 1e9, -1e9, -1e9]; let x = 0, z = 0; for (const p of stands) { x += p.sum[0]; z += p.sum[1]; for (const k of [0, 1]) { foot[k] = Math.min(foot[k], p.foot[k]); foot[k + 2] = Math.max(foot[k + 2], p.foot[k + 2]); } } const n = stands.reduce((s, p) => s + p.cubes, 0), ox = Math.max(foot[0] - x / n, x / n - foot[2], 0), oz = Math.max(foot[1] - z / n, z / n - foot[3], 0);
    if (Math.max(ox * c / 100 / size[0], oz * c / 100 / size[2]) > 0.04) say('falls', 1.5, 'It would fall over: its weight is not above its foot.', `It would fall over: the middle of its weight is ${cm(Math.max(ox, oz) * c)} cm outside its foot on the ground. Widen or move the foot, unless it hangs on a wall.`);
  }
  return out.sort((a, b2) => b2.weight - a.weight);
}
// what the text of the file gives away
export function reading(code) { const bare = String(code).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); return /\bMath\s*\.\s*random\b|\bDate\s*\.\s*now\b|\bnew\s+Date\b/.test(bare) ? [{ id: 'chance', weight: 2, text: 'It comes out different every time.', tell: 'It uses Math.random() or the clock, so it is different every time. Use v.rand(seed).' }] : []; }
export const weigh = (faults) => faults.reduce((s, f) => s + f.weight, 0);
