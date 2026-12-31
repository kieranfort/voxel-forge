// THE KIT FOR DETAILED BUILDINGS (after the first bank, outside/central_bank.js): every stone, ledge and window frame is a real block that stands out.
//   const c = shop(v, { far, x: [x0, x1], z: [back, front] })     in u (12.5 cm); the walls' outside faces
//   c.B(x0, x1, y0, y1, z0, z1, colour | null)      c.F(...) the same on the fine grid (half a u), for letters, rails, lamps
//   c.P(side)(a0, a1, y0, y1, n0, n1, colour)       on a wall: a = along it, n = how far out (minus: into it);  c.Q(side) the same, fine
//   c.done({ mix, tone })                           always last: the shade under ledges, the pixels in the stone, the glass and the fine things
import { tools, glassOf, leaves, U } from './_outside.js';
import { hash3 } from '../../src/core/voxels.js';
import { weather } from './_wear.js';
import { strokes, STROKE_W, STROKE_H } from '../../src/core/font.js';
export { U, hash3, leaves };

const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = (a) => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const dim = (h, k) => hex(rgb(h).map(x => x * k)), blend = (a, b, t) => { const q = rgb(b); return hex(rgb(a).map((x, i) => x + (q[i] - x) * t)); };

const G_OPEN = [[[4, 5.3], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.4], [2.3, 2.4]]];      // (a thick G must not close into a 6)
const S_OPEN = [[[4, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]];                    // (nor a thick S into an 8)
// how near a point is to a letter's strokes
const nearOf = (f) => { const seg = (f.ch === 'G' ? G_OPEN : f.ch === 'S' && f.st / f.h > 0.18 ? S_OPEN : strokes(f.ch)).flatMap(l => l.slice(1).map((q, i) => [l[i], q])), s2 = f.st / 2, sx = (f.w - f.st) / STROKE_W, sy = (f.h - f.st) / STROKE_H, near = (x, y, g) => { for (const [a, b] of seg) { const ax = f.x + s2 + a[0] * sx, ay = f.y + s2 + a[1] * sy, bx = f.x + s2 + b[0] * sx, by = f.y + s2 + b[1] * sy, dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), ex = Math.abs(x - ax - dx * t), ey = Math.abs(y - ay - dy * t); if ((dx && dy ? Math.hypot(ex, ey) : Math.max(ex, ey)) < s2 + g + 0.02) return true; } return false; }; return near; };

const lum = (h) => (h[0] === '#' ? rgb(h).reduce((a, x) => a + x, 0) / 765 : 1);
export function shop(v, { far = false, mid = false, shade = false, sink = 0, x: [X0, X1], z: [ZB, ZF] }) {
  // (sink: the model stands so many u deep in the ground; every y here is counted from the street)
  const G = sink;
  v.bevel = 2.2; v.plain = v.sheet = far || mid; v.seams = false;
  const { B: B0 } = tools(v), B = (a, b, y0, y1, e, f, c) => B0(a, b, y0 + G, y1 + G, e, f, c), lv = (list) => (G ? list.map(l => [l[0], l[1] + G * U, ...l.slice(2)]) : list), panes = [], fine = [], sills = [], plants = [], shut = new Set(), cell = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, hide = (x0, x1, y0, y1, z0, z1) => { y0 += G; y1 += G; for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) shut.add(cell(x, y, z)); };
  const F = (x0, x1, y0, y1, z0, z1, c) => fine.push([x0, x1, y0 + G, y1 + G, z0, z1, c]);
  const at = { front: [ZF, 1, 0], back: [ZB, -1, 0], right: [X1, 1, 1], left: [X0, -1, 1] };
  const on = (put) => (s, off = 0) => { const [z0, d, turned] = at[s], z = z0 + d * off; return (a0, a1, y0, y1, n0, n1, c) => { const p = z + d * n0, q = z + d * n1, lo = Math.min(p, q), hi = Math.max(p, q); if (turned) put(lo, hi, y0, y1, a0, a1, c); else put(a0, a1, y0, y1, lo, hi, c); }; };
  const P = on(B), Q = on(F), H0 = on(hide);
  v.ghost = (x, y, z) => y < G || shut.has(cell(x, y, z));                 // (the ground under it, the glass in its frames: what lies behind is never drawn)
  const c = {
    v, far, shade, G, B, F, P, Q, X0, X1, ZB, ZF, at,
    ring: (o, y0, y1, col) => B(X0 - o, X1 + o, y0, y1, ZB - o, ZF + o, col),
    glass: (s, a0, a1, y0, y1, n, o = {}) => panes.push({ side: s, x0: a0, x1: a1, y0: y0 + G, y1: y1 + G, z: at[s][0] + at[s][1] * (n + 0.12), ...o, of: (o.of || [y0, y1]).map(q => q + G) }),
    // the pavement: big slabs with a darker kerb, every slab its own shade
    slab(x0, x1, z0, z1, h, top, kerb, size = 8) {
      B(x0, x1, 0, h, z0, z1, kerb);
      v.fill(x0 * U, (h - 1 + G) * U, z0 * U, (x1 - x0) * U, U, (z1 - z0) * U, (x, y, z) => { const a = x / U, b = z / U; if (a < x0 + 2 || a > x1 - 2 || b < z0 + 2 || b > z1 - 2) return blend(top, kerb, 0.45); const i = Math.floor((a - x0) / size), j = Math.floor((b - z0) / size), r = hash3(i, j, 0, 31); return far || r < 0.55 ? top : r < 0.8 ? dim(top, 0.92) : dim(top, 1.07); });
    },
    // bricks that stand a finger out of a wall, here and there
    proud(s, a0, a1, y0, y1, p, col, seed = 5) { if (far) return; const W = P(s); for (let y = Math.ceil(y0 / 2) * 2; y + 2 <= y1; y += 2) for (let a = a0 + ((y / 2) & 1) * 2; a + 4 <= a1; a += 4) if (hash3(a, y, s.length, seed) < p) W(a, a + (hash3(a, y, 9, seed) < 0.5 ? 3 : 4), y, y + 2, 0, 1, typeof col === 'function' ? col(a, y) : col); },
    // stones up a corner, long and short by turns
    quoins(y0, y1, col, { o = 1, h = 4, long = 7, short = 4, alt, two = false } = {}) { if (shade) return; let k = 0; for (let y = y0; y < y1; y += h, k++) { const n = k & 1 ? long : short, m = k & 1 ? short : long, t = Math.min(y1, y + h), q = alt && (two ? k & 1 : k % 3 === 1) ? alt : col; for (const [xa, xb] of [[X0 - o, X0 + n], [X1 - n, X1 + o]]) for (const [za, zb] of [[ZB - o, ZB + m], [ZF - m, ZF + o]]) { B(xa, xb, y, t, za, zb, q); } } },
    // a window. a: its middle, w: half its width, y0..y1: the hole
    window(s, a, y0, y1, w, { cols = 2, rows = 2, tint = 'sky', frame = '#17161b', sur = null, head = null, sill = null, deep = 3, off = 0, pic, dot, top = 0, brow = 0, lip = 3 } = {}) {
      const W = P(s, off), l = a - w, r = a + w;
      if (shade) { W(l, r, y0, y1, -3, 3, null); return; } if (!off) sills.push({ s, a, w, y: y0 });
      if (far) { if (sur) W(l - 2, r + 2, y0 - 1, y1 + 2, 0, 1, sur); if (head) W(l - lip, r + lip, y1, y1 + 3, 0, 2, head); if (sill) W(l - lip, r + lip, y0 - 2, y0, 0, 2, sill); W(l, r, y0, y1, 0, 3, null); W(l, r, y0, y1, -1, 0, frame); c.glass(s, l + 1, r - 1, y0 + 1, y1 - 1, off, { of: [y0, y1], tint }); return; }
      if (sur) { W(l - 2, r + 2, y0 - 1, y1 + 2, 0, 1, sur); }
      if (head) { W(l - lip, r + lip, y1, y1 + 3, 0, 2, head); W(l - lip - (lip > 2), r + lip + (lip > 2), y1 + 2, y1 + 3, 0, 3, blend(head, '#ffffff', 0.12)); if (brow) { W(l - 1, r + 1, y1 + 3, y1 + 4, 0, 2, head); W(a - 2, a + 2, y1 + 3, y1 + 5, 0, 3, blend(head, '#ffffff', 0.12)); } }
      W(l, r, y0, y1, -deep, 3, null); W(l, r, y0, y1, -deep - 1, -deep, '#14121a');
      if (sill) { W(l - lip, r + lip, y0 - 2, y0, 0, 3, blend(sill, '#ffffff', 0.1)); if (lip > 2) W(l - 2, r + 2, y0 - 3, y0 - 2, 0, 2, sill); }
      const n = -deep, g = deep > 1 ? n + 1 : n; W(l, r, y0, y1, n, g + 1, frame); W(l + 1, r - 1, y0 + 1, y1 - 1, n, g + 1, null); H0(s, off)(l + 1, r - 1, y0 + 1, y1 - 1, n, n + 1);
      const bar = Q(s, off), xs = [l + 1], ys = [y0 + 1];
      for (let i = 1; i < cols; i++) { const x = l + 1 + (r - l - 2) * i / cols, h = Math.round(x * 2) / 2; bar(h - 0.5, h + 0.5, y0 + 1, y1 - 1 - top, n + 1, g + 1.5, frame); xs.push(h); }
      for (let i = 1; i < rows; i++) { const y = y0 + 1 + (y1 - y0 - 2 - top) * i / rows, h = Math.round(y * 2) / 2; bar(l + 1, r - 1, h - 0.5, h + 0.5, n + 1, g + 1.5, frame); ys.push(h); }
      if (top) bar(l + 1, r - 1, y1 - 1 - top, y1 - top, n + 1, g + 1.5, frame);
      c.glass(s, l + 1, r - 1, y0 + 1, y1 - 1, n + 0.85 + off, { of: [y0, y1], tint, pic, dot });
    },
    // two leaves of a shop door in a recess. z: how deep behind the wall the glass stands
    doors(x0, x1, y0, y1, z, { frame = '#17161b', panel = null, tint = 'sky', transom = 0, leaves: nl = 2, handle = '#c9a04a', jamb = null, pic, s = 'front', off = 0 } = {}) {
      const W = P(s, off), n = -z; W(x0, x1, y0, y1, n - 1, 4, null); W(x0, x1, y0, y1, n - 2, n - 1, '#14121a');
      if (jamb) { W(x0 - 2, x0, y0, y1 + 2, 0, 1, jamb); W(x1, x1 + 2, y0, y1 + 2, 0, 1, jamb); W(x0 - 2, x1 + 2, y1, y1 + 2, 0, 1, jamb); }
      W(x0, x1, y0, y1, n - 1, n + 1, frame); const top = y1 - transom, w = (x1 - x0 - 1) / nl;
      if (transom) { W(x0 + 1, x1 - 1, top, y1 - 1, n, n + 1, null); c.glass(s, x0 + 1, x1 - 1, top, y1 - 1, n + off, { of: [y0, y1], tint }); }
      for (let i = 0; i < nl; i++) {
        const a = Math.round(x0 + 1 + i * w), b = Math.round(x0 + i * w + w) - (nl > 1 && i < nl - 1 ? 0 : 0), low = panel ? Math.round(y0 + (top - y0) * 0.36) : y0 + 2;
        W(a + 1, b - 1, low + 1, top - 2, n, n + 1, null); c.glass(s, a + 1, b - 1, low + 1, top - 2, n + off, { of: [y0, top], tint, pic });
        if (panel) { W(a + 1, b - 1, y0 + 1, low, n, n + 1, null); W(a + 1, b - 1, y0 + 1, low, n - 1, n, panel); W(a + 2, b - 2, y0 + 2, low - 1, n, n + 1, blend(panel, '#ffffff', 0.08)); }
        const hx = nl === 1 ? b - 2 : i ? a + 0.5 : b - 1.5, H = Q(s, off), hy = Math.round(y0 + (top - y0) * 0.42); H(hx, hx + 1, hy, hy + 5, n + 1.5, n + 2, handle); H(hx, hx + 1, hy, hy + 0.5, n + 1, n + 1.5, handle); H(hx, hx + 1, hy + 4.5, hy + 5, n + 1, n + 1.5, handle);
      }
    },
    // a cloth awning in steps, its front edge hanging in scallops. y1 at the wall, y0 = the lowest edge
    awning(s, a0, a1, y1, y0, depth, cols, { w = 5, hang = 4, off = 0, cheek } = {}) {
      if (far && cols[0] !== cols[cols.length - 1] && dim(cols[0], 0.82) === cols[1]) { cols = [cols[0]]; w = a1 - a0; }
      const W = P(s, off), col = (a) => cols[Math.floor((a - a0) / w) % cols.length], fall = y1 - y0 - hang;
      for (let a = a0; a < a1; a += w) { const b = Math.min(a1, a + w), k = col(a), dk = dim(k, 0.86);
        for (let n = 0; n < depth; n++) { const y = y1 - Math.round((n + 0.5) / depth * fall); W(a, b, y - 2, y, n, n + 1, k); }
        const y = y0 + hang; W(a, b, y0 + 1, y, depth - 1, depth, dk); W(a, b, y - 1, y + 1, depth - 1, depth, k); if (b - a > 2) W(a + 1, b - 1, y0, y0 + 1, depth - 1, depth, dk); }
      for (const a of [a0, a1 - 1]) for (let n = 0; n < depth - 1; n++) { const y = y1 - Math.round((n + 0.5) / depth * fall); W(a, a + 1, y0 + hang - 1, y - 1, n, n + 1, cheek || cols[cols.length - 1]); }
    },
    // big words, on the coarse grid: whole blocks
    big(str, x0, y0, w, h, { gap = 1, st = 4, z = ZF, d = 2, col = '#d9cfc6', hi, edge = '#120f0e' } = {}) {
      y0 += G; let x1 = x0; hi ||= blend(col, '#ffffff', 0.4); for (const ch of str) { const f = { ch, x: x1, y: y0, w, h, st }, near = nearOf(f); v.fill((x1 - 2) * U, (y0 - 2) * U, z * U, (w + 4) * U, (h + 4) * U, d * U, (X, Y, Z) => { const x = X / U, y = Y / U; if (near(x, y, 0)) return hash3(Math.floor(x / 2), Math.floor(y / 2), 0, 14) < 0.12 + (y - y0) / h * 0.35 ? hi : col; return Z / U < z + 1 && near(x, y, 1) ? edge : undefined; }); x1 += w + gap; }
    },
    // words of blocks: thick strokes, a dark edge behind them, single dots paler
    text(str, x0, y0, w, h, { gap = 1, st = 2, z = ZF, d = 1.5, col = '#f6d24c', hi, edge = '#2a1210', down = false, space = 0.55, wide = {} } = {}) {
      let x = x0, y = y0 + G; hi ||= blend(col, '#ffffff', 0.45);
      for (const ch of str) {
        if (ch === ' ') { x += w * space; continue; } const lw = wide[ch] ? w * wide[ch] : w; if (ch === 'I') { fine.push({ ch, x: down ? x + (w - lw) / 2 : x, y, w: lw, h, st, z, d, col, hi, edge }); } else fine.push({ ch, x: x + (down ? (w - lw) / 2 : 0), y, w: lw, h, st, z, d, col, hi, edge });
        if (down) y -= h + gap; else x += lw + gap;
      } return x - gap;
    },
    // a picture of blocks in front of a wall: rows of letters, each a colour; k = how big a dot (u)
    pic(rows, map, x0, y0, z, d, k = 1, ky = k) { rows.forEach((r, j) => { for (let i = 0; i < r.length;) { let e = i + 1; while (e < r.length && r[e] === r[i]) e++; const m = map[r[i]]; if (m) F(x0 + i * k, x0 + e * k, y0 + (rows.length - 1 - j) * ky, y0 + (rows.length - j) * ky, z, z + d, m); i = e; } }); },
    // a box on the roof: base, body, slits, a lid in two steps
    unit(x0, x1, z0, z1, y, top, body, { lid = dim(body, 1.18), dark = '#1a1820', slit = 'louvre', cap = true } = {}) {
      if (shade) { B(x0, x1, y, top - 3, z0, z1, body); B(x0 - 2, x1 + 2, top - 3, top, z0 - 2, z1 + 2, body); return; }
      const h = top - y, l = cap ? 4 : 2; B(x0 - 1, x1 + 1, y, y + 2, z0 - 1, z1 + 1, dim(body, 0.78)); B(x0, x1, y, top - l, z0, z1, body);
      B(x0 - 1, x1 + 1, top - l, top - l + 1, z0 - 1, z1 + 1, dim(body, 0.8)); B(x0 - 2, x1 + 2, top - l + 1, top - l + 3, z0 - 2, z1 + 2, lid); if (cap) B(x0 + 2, x1 - 2, top - 1, top, z0 + 2, z1 - 2, body);
      if (h > 9) { const hole = slit === 'hole', a = hole ? Math.round((y + top) / 2) - 1 : y + 3, b = hole ? Math.min(a + 5, top - l - 1) : top - l - 2, mx = Math.max(2, Math.round((x1 - x0) * (hole ? 0.34 : 0.22))), mz = Math.max(2, Math.round((z1 - z0) * (hole ? 0.34 : 0.22)));
        if (hole) { B(x0 + mx - 1, x1 - mx + 1, a - 1, b + 1, z0 - 1, z1 + 1, lid); B(x0 - 1, x1 + 1, a - 1, b + 1, z0 + mz - 1, z1 - mz + 1, lid); B(x0 + mx, x1 - mx, a, b, z0 - 1, z1 + 1, null); B(x0 + mx, x1 - mx, a, b, z0 + 1, z1 - 1, body); B(x0 - 1, x1 + 1, a, b, z0 + mz, z1 - mz, null); B(x0 + 1, x1 - 1, a, b, z0 + mz, z1 - mz, body); }
        for (const [p, q] of [[z1, -1], [z0, 1]]) { B(x0 + mx, x1 - mx, a, b, Math.min(p, p + 2 * q), Math.max(p, p + 2 * q), null); B(x0 + mx, x1 - mx, a, b, Math.min(p + q, p + 3 * q), Math.max(p + q, p + 3 * q), dark); if (slit === 'louvre' && !far) for (let t = a + 1; t < b; t += 2) B(x0 + mx, x1 - mx, t, t + 1, Math.min(p, p + q), Math.max(p, p + q), dim(body, 0.7)); }
        for (const [p, q] of [[x1, -1], [x0, 1]]) { B(Math.min(p, p + 2 * q), Math.max(p, p + 2 * q), a, b, z0 + mz, z1 - mz, null); B(Math.min(p + q, p + 3 * q), Math.max(p + q, p + 3 * q), a, b, z0 + mz, z1 - mz, dark); if (slit === 'louvre' && !far) for (let t = a + 1; t < b; t += 2) B(Math.min(p, p + q), Math.max(p, p + q), t, t + 1, z0 + mz, z1 - mz, dim(body, 0.7)); } }
    },
    // a wall lamp: bracket, cage, light
    lantern(s, a, y, { metal = '#1c1a1f', off = 0, light = 'out_lamp' } = {}) { const W = Q(s, off); W(a - 1, a + 1, y - 1, y + 5, 0, 0.5, metal); W(a - 0.5, a + 0.5, y + 4, y + 5, 0.5, 2, metal); W(a - 1.5, a + 1.5, y + 3.5, y + 4, 0.5, 3.5, metal); W(a - 1, a + 1, y + 4, y + 4.5, 1, 3, metal); W(a - 1, a + 1, y + 0.5, y + 3.5, 1, 3, light); for (const q of [-1.5, 1]) for (const n of [0.5, 3]) W(a + q, a + q + 0.5, y, y + 3.5, n, n + 0.5, metal); W(a - 1.5, a + 1.5, y, y + 0.5, 0.5, 3.5, metal); },
    // a lamp post
    post(x, z, y, h, { metal = '#1f1d22', base = metal, light = 'out_lamp' } = {}) { const b = (r, a, e, m) => F(x - r, x + r, y + a, y + e, z - r, z + r, m), t = h - 8.5; b(2.5, 0, 1, base); b(2, 1, 3, base); b(1.5, 3, 4, base); b(1, 4, t, metal); b(1.5, t * 0.55, t * 0.55 + 0.5, metal); b(1.5, t - 0.5, t, metal); b(2, t, t + 0.5, metal); b(2, t + 0.5, t + 5, light); for (const i of [-2.5, 2]) for (const k of [-2.5, 2]) F(x + i, x + i + 0.5, y + t + 0.5, y + t + 5, z + k, z + k + 0.5, metal); b(3, t + 5, t + 5.5, metal); b(2.5, t + 5.5, t + 6.5, metal); b(1.5, t + 6.5, t + 7.5, metal); b(0.5, t + 7.5, t + 8.5, metal); },
    planter(x0, x1, z0, z1, y, h, col, { up = 4, seed = 1, q = 12.5 } = {}) {
      B(x0, x1, y, y + h, z0, z1, col); B(x0 - 1, x1 + 1, y + h - 1, y + h + 1, z0 - 1, z1 + 1, dim(col, 1.18)); B(x0, x1, y + h, y + h + 1, z0, z1, 'out_soil');
      const w = x1 - x0, d = z1 - z0, n = Math.max(1, Math.round(w / 6)), L = []; for (let i = 0; i < n; i++) { const r = hash3(i, seed, 1, 3); L.push([(x0 + (i + 0.5) * w / n) * U, (y + h + 1 + up * (0.35 + r * 0.25)) * U, (z0 + z1) / 2 * U, w / n * 0.62 * U, up * (0.55 + r * 0.35) * U, d * 0.55 * U]); } leaves(v, lv(L), seed, far ? 50 : q);
    },
    // a round little tree in a box
    tree(x, z, y, top, r, { seed = 1, box = '#7a4630', bark = '#5b3d2a' } = {}) {
      if (box) { B(x - 4, x + 4, y, y + 4, z - 4, z + 4, box); B(x - 5, x + 5, y + 3, y + 5, z - 5, z + 5, dim(box, 1.2)); B(x - 4, x + 4, y + 4, y + 5, z - 4, z + 4, 'out_soil'); }
      B(x - 1, x + 1, y, top - r, z - 1, z + 1, bark); B(x - 2, x + 2, y + (box ? 5 : 0), y + (box ? 6 : 2), z - 2, z + 2, bark); B(x - 3, x - 1, top - r * 1.9, top - r * 1.7, z - 1, z + 1, bark); B(x + 1, x + 3, top - r * 1.75, top - r * 1.55, z - 1, z + 1, bark);
      leaves(v, lv([[x * U, (top - r * 0.95) * U, z * U, r * 0.95 * U, r * U, r * 0.95 * U], [(x + r * 0.3) * U, (top - r * 1.3) * U, (z + r * 0.25) * U, r * 0.72 * U, r * 0.6 * U, r * 0.72 * U], [(x - r * 0.35) * U, (top - r * 0.6) * U, (z - r * 0.2) * U, r * 0.62 * U, r * 0.55 * U, r * 0.62 * U]]), seed, far ? 50 : 25, [(x - r) * U, (x + r) * U, 0, (top + G) * U, (z - r) * U, (z + r) * U]);
    },
    // a palm: a ringed trunk, fronds that rise and hang
    palm(x, z, y, top, r, { seed = 1 } = {}) {
      const h = top - 3; B(x - 4, x + 4, y, y + 2, z - 4, z + 4, '#7c4a34'); leaves(v, lv([[x * U, (y + 2.5) * U, z * U, 5 * U, 2.6 * U, 5 * U]]), seed, far ? 25 : 12.5);
      for (let j = y; j < h; j += 2) { const o = ((j - y) / 2) & 1 ? 1 : 1.5; B(Math.round(x - o), Math.round(x + o), j, j + 2, z - 1, z + 1, ((j - y) / 2) & 1 ? '#6a4730' : '#86603f'); } B(x - 2, x + 2, h - 2, h + 1, z - 2, z + 2, '#5c7a2c');
      const N = 8; for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2 + 0.2 * seed, L = r * (i & 1 ? 0.92 : 1), dx = Math.cos(t), dz = Math.sin(t); for (let q = 1; q <= L; q += 0.5) { const k = q / L, yy = h + Math.sin(k * 2.5) * 2.6 - k * k * 6.5, w = k < 0.15 || k > 0.9 ? 0.5 : 1.2, cx = x + dx * q, cz = z + dz * q; B(Math.round(cx - w), Math.round(cx + w) || Math.round(cx - w) + 1, Math.round(yy), Math.round(yy) + 1, Math.round(cz - w), Math.round(cz + w), k > 0.6 ? 'out_leaf_l' : i & 1 ? 'out_leaf' : 'out_leaf_d'); } }
    },
    barrel(x, z, y, col, { h = 8, r = 2.5, lid = dim(col, 0.6), band = dim(col, 0.72) } = {}) { fine.push({ disc: [x, z, r, y + G, y + G + h, (t) => (Math.abs(t - 0.3) < 0.05 || Math.abs(t - 0.7) < 0.05 ? band : t > 0.93 ? lid : col)] }); fine.push({ disc: [x, z, r + 0.5, y + G + h - 0.5, y + G + h, () => band] }); },
    // a platform of a fire escape and its rail
    balcony(s, a0, a1, y, depth, { metal = '#1b1a1f', rail = 7, off = 0 } = {}) {
      const W = Q(s, off); if (far) { W(a0, a1, y - 1, y, 0, depth, metal); W(a0, a1, y + rail - 1, y + rail, depth - 1, depth, metal); return; }
      W(a0, a1, y - 0.5, y, 0, depth, dim(metal, 1.5)); for (const n of [0, depth - 0.5]) W(a0, a1, y - 1, y - 0.5, n, n + 0.5, metal); for (let a = a0; a <= a1; a += (a1 - a0) / 4) W(Math.min(a, a1 - 0.5), Math.min(a, a1 - 0.5) + 0.5, y - 1, y - 0.5, 0, depth, metal);
      for (const t of [rail - 0.5, rail * 0.5]) { W(a0, a1, y + t, y + t + 0.5, depth - 0.5, depth, metal); for (const a of [a0, a1 - 0.5]) W(a, a + 0.5, y + t, y + t + 0.5, 0, depth, metal); }
      const n = Math.round((a1 - a0) / 4); for (let i = 0; i <= n; i++) { const a = Math.min(a1 - 0.5, Math.round((a0 + (a1 - a0) * i / n) * 2) / 2); W(a, a + 0.5, y, y + rail, depth - 0.5, depth, metal); } for (const a of [a0, a1 - 0.5]) W(a, a + 0.5, y, y + rail, depth / 2, depth / 2 + 0.5, metal);
      for (const a of [a0 + 2, a1 - 3]) for (let k = 0; k < 4; k++) W(a, a + 1, y - 2 - k, y - 1 - k, 0, Math.max(0.5, depth - 1 - k * 1.5), metal);
    },
    stairs(s, a0, y0, a1, y1, n0, n1, { metal = '#1b1a1f', off = 0 } = {}) {
      if (far) { const W = P(s, off), N = 5; for (let i = 0; i < N; i++) { const p = Math.round(a0 + (a1 - a0) * i / N), q = Math.round(a0 + (a1 - a0) * (i + 1) / N), y = Math.round(y0 + (y1 - y0) * (i + 1) / N); W(Math.min(p, q), Math.max(p, q), y - 3, y, 3, 4, metal); } return; }
      const W = Q(s, off), h2 = (t) => Math.round(t * 2) / 2, N = Math.round((y1 - y0) / 1.5), run = (a1 - a0) / N;
      for (let i = 0; i < N; i++) { const p = h2(a0 + run * i), q = h2(a0 + run * (i + 1)), lo = Math.min(p, q) - 0.5, hi = Math.max(p, q) + 0.5, y = h2(y0 + (y1 - y0) * (i + 1) / N); W(lo, hi, y - 0.5, y, n0, n1, dim(metal, 1.6)); for (const n of [n0 - 0.5, n1]) W(lo, hi, y - 2, y + 0.5, n, n + 0.5, metal); W(lo, hi, y + 4.5, y + 5.5, n1, n1 + 0.5, metal); if (!far && i % 3 === 1) W(lo + 0.5, lo + 1, y, y + 4.5, n1, n1 + 0.5, metal); }
    },
    railing(x0, x1, z0, z1, y, h, { metal = '#1b1a1f', step = 4 } = {}) {
      for (const [a, b, e, f] of [[x0, x1, z0, z0 + 0.5], [x0, x1, z1 - 0.5, z1], [x0, x0 + 0.5, z0, z1], [x1 - 0.5, x1, z0, z1]]) { F(a, b, y + h - 0.5, y + h, e, f, metal); if (!far) F(a, b, y + 1, y + 1.5, e, f, metal); }
      const n = Math.round((x1 - x0) / step), m = Math.round((z1 - z0) / step), r2 = (q) => Math.round(q * 2) / 2; if (far) return;
      for (let i = 0; i <= n; i++) { const x = Math.min(x1 - 0.5, r2(x0 + (x1 - x0) * i / n)); for (const z of [z0, z1 - 0.5]) F(x, x + 0.5, y, y + h, z, z + 0.5, metal); } for (let i = 1; i < m; i++) { const z = r2(z0 + (z1 - z0) * i / m); for (const x of [x0, x1 - 0.5]) F(x, x + 0.5, y, y + h, z, z + 0.5, metal); }
      for (const x of [x0 - 0.5, x1 - 1]) for (const z of [z0 - 0.5, z1 - 1]) F(x, x + 1.5, y, y + h + 1, z, z + 1.5, metal);
    },
    moss(s, a0, a1, y0, high, { seed = 21, deep = 1, p = 0.45 } = {}) { if (far) return; const W = P(s); for (let a = a0; a < a1; a++) { const h = hash3(Math.floor(a / 3), 0, 0, seed) < p ? 0 : 1 + Math.floor(hash3(Math.floor(a / 2), 1, 0, seed) * high); for (let j = 0; j < h; j++) W(a, a + 1, y0 + j, y0 + j + 1, 0, deep, hash3(a >> 1, j >> 1, 0, seed + 1) < 0.35 ? 'out_leaf_l' : 'out_leaf'); } },
    // mix: { colour: [[share, colour], ...] } bricks of a course in another shade; tone: colours that take the shade under a ledge
    done({ mix = {}, tone = [], from = 6, bw = 4, bh = 2, roof = 999 } = {}) {
      from += G; roof += G;
      v.bare = (n, x, y, z) => n[1] < 0 || z < ZB || n[2] < 0 || (y >= roof && (n[1] <= 0 || y < roof + 1));                 // (undersides, backs and the roof's floor: nobody sees their edges shine)
      v.long = (x, y, z) => (z < ZB ? 3 : y >= roof ? 3 : x < X0 || x >= X1 ? 1.6 : z < ZF - 4 ? 2.4 : 1.25);
      const T = Object.fromEntries(tone.map(t => [t, [dim(t, 0.6), dim(t, 0.8)]])), DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]], has = (x, y, z) => v.has(x, y, z);
      if (!far) v.paint((x, y, z, col) => { const t = T[col]; if (!t || y < from * U) return col;
        for (const [a, b] of DIR) { if (has(x + a * U, y, z + b * U)) continue; for (let k = 1; k <= 5; k++) if (has(x + a * U, y + k * U, z + b * U)) { const deep = has(x + a * 3 * U, y + k * U, z + b * 3 * U) ? 2 : 1; return k <= deep ? t[0] : far ? col : k <= deep * 2 + (hash3(Math.floor(x / U / 2), Math.floor(y / U / 2), Math.floor(z / U / 2), 8) < 0.5 ? 1 : 0) ? t[1] : col; } }
        return col; });
      if (!far) v.paint((x, y, z, col) => { const m = mix[col]; if (!m) return col; const j = Math.floor(y / U / bh), off = (j & 1) * bw / 2, r = hash3(Math.floor((x / U + off) / bw), j, Math.floor((z / U + off) / bw), 3); for (const [t, n] of m) if (r < t) return n; return col; });
      if (shade) { v.paint(() => '#808080'); return; }                       // (only the shape: what throws the shadow)
      weather(v, { at, span: (s) => (s === 'front' || s === 'back' ? [X0, X1] : [ZB, ZF]), G, F: (x0, x1, y0, y1, z0, z1, c1) => fine.push([x0, x1, y0 + G, y1 + G, z0, z1, c1]), fine, top: Math.min(roof - G, 400) - 1, far, sills, seed: X1 - X0 + ZF * 3 + fine.length });
      v.add(glassOf(panes, 1, far, mid), 0, 0, 0, { raw: true, id: 'glass' });
      // the fine things, in pieces small enough for one mesh each
      const part = (list, plain) => ({ name: 'Fine', detail: 'outfine', freeStanding: true, relief: false, build(w) {
        w.plain = far || mid || plain; w.sheet = far || mid; w.seams = false; w.bevel = 1.3; w.bare = (n) => n[1] < 0 || n[2] < 0; w.long = () => 1.8; const box = tools(w).B;
        for (const f of list) {
          if (Array.isArray(f)) { box(...f); continue; }
          if (f.disc) { const [cx, cz, r, y0, y1, col] = f.disc; w.fill((cx - r) * U, y0 * U, (cz - r) * U, 2 * r * U, (y1 - y0) * U, 2 * r * U, (x, y, z) => (Math.hypot(x / U - cx, z / U - cz) < r + 0.05 ? col((y / U - y0) / (y1 - y0)) : undefined)); continue; }
          if (f.shape) { f.shape(w, box); continue; }
          const near = nearOf(f);
          const e = far ? 0 : 0.5; w.fill((f.x - 1) * U, (f.y - 1) * U, f.z * U, (f.w + 2) * U, (f.h + 2) * U, f.d * U, (X, Y, Z) => { const x = X / U, y = Y / U, back = Z / U < f.z + 0.5; if (back && e) return near(x, y, 0.5) ? f.edge : undefined; if (!near(x, y, 0)) return undefined; const t = (y - f.y) / f.h, r = hash3(Math.floor(x / 1.5), Math.floor(y), 0, 14); return !far && r < 0.12 + t * 0.35 ? f.hi : !far && r > 0.9 ? dim(f.col, 0.88) : f.col; });
        }
      } });
      if (far) for (let i = fine.length - 1; i >= 0; i--) { const f = fine[i]; if (Array.isArray(f) && Math.max(f[1] - f[0], f[3] - f[2], f[5] - f[4]) < 3) fine.splice(i, 1); }          // (from afar: no bulbs, no handles)
      // (thin iron and little lamps have no cut edges; letters and handles do)
      const thin = (f) => (Array.isArray(f) ? f[6] === 'out_lamp' || lum(f[6]) < 0.3 || Math.max(f[1] - f[0], f[3] - f[2], f[5] - f[4]) > 6 : !!f.plain);
      [fine.filter(f => !thin(f)), fine.filter(thin)].forEach((l, k) => { if (l.length) v.add(part(l, !!k), 0, 0, 0, { raw: true, id: `fine_${k}` }); });
      for (const [m, x, y, z, o, id] of plants) v.add(m, x * U, y * U, z * U, { opts: { far, ...o }, id });
    },
    fine: (f) => fine.push(f), add: (m, x, y, z, o, id) => plants.push([m, x, y, z, o, id]),
  };
  return c;
}
