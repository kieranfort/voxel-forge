// WHOLE BUILDINGS IN A FEW LINES (on top of the kit _shop.js): walls, rows of windows, roofs, signs, neon, water towers, pictures in the glass.
//   export default building('Bar', { W, H, D, sink, x, z }, (c, far) => { ... })      W, H, D = the box (u) it has to keep exactly
import { shop, dim, blend, hash3, U } from './_shop.js';
export { dim, blend, hash3, U };
export const K = '#17151a';

// a picture for a pane: rows of letters, each a colour. x = its middle (0..1), y = its lowest dot, k = dots per pixel
export const spr = (rows, map, { x = 0.5, y = 0, k = 2, flip = false } = {}) => (i, j, w) => { const c = Math.floor((i - Math.round(w * x - rows[0].length * k / 2)) / k), r = rows.length - 1 - Math.floor((j - y) / k); const q = rows[r]; return j >= y && q && c >= 0 && c < q.length ? map[q[flip ? q.length - 1 - c : c]] || null : null; };
export const pics = (...l) => (i, j, w, h) => { for (const f of l) { const c = f(i, j, w, h); if (c) return c; } return null; };
export const CAR = ['.....cccccccc.....', '....cggccccggc....', '...cgggccccgggc...', '.cccccccccccccccc.', 'cycccccccccccccccr', 'cccKKKccccccKKKccc', '..KKwKK....KKwKK..', '...KKK......KKK...'];
export const car = (col, o) => spr(CAR, { c: col, g: '#2a3444', y: '#ffe9a8', r: '#c22a22', K: '#141318', w: '#8d9098' }, o);
// somebody in the shop window: a tailor's dummy in a coat
export const DUMMY = ['..hh..', '..hh..', '.cccc.', 'cccccc', 'cccccc', 'cdccdc', 'cdccdc', 'cdccdc', '.dccd.', '.dccd.', '..ll..', '..ll..', '..ll..', '..kk..'];
export const dummy = (col, o) => spr(DUMMY, { h: '#e8c8a4', c: col, d: dim(col, 0.72), l: '#2c2833', k: '#141318' }, o);

export function building(label, { W, H, D, sink = 0, x, z }, make) {
  const XL = -(W >> 1), XR = XL + W, ZL = -(D >> 1), ZR = ZL + D;
  return {
    name: label, detail: 'outside', freeStanding: true, relief: false,
    variants: [{ id: '', label, opts: {} }, { id: 'far', label: 'From afar', opts: { mid: true } }, { id: 'shade', label: 'Its shadow', opts: { far: true, shade: true } }],
    build(v, { far = false, mid = false, shade = false } = {}) {
      const c = shop(v, { far, mid, shade, sink, x, z }), { B, P, ring } = c, { X0, X1, ZB, ZF } = c, sides = ['front', 'back', 'left', 'right'], span = (s) => (s === 'front' || s === 'back' ? [X0, X1] : [ZB, ZF]);
      Object.assign(c, {
        XL, XR, ZL, ZR, H, top: H - sink, sides, span,
        // the ground it stands on, up to its box; a sunk one only marks how deep it goes
        ground(h, top, kerb, size = 8, inset = 0) { if (inset) B(XL, XR, 0, Math.max(1, h - 2), ZL, ZR, dim(kerb, 0.6)); c.slab(XL + inset, XR - inset, ZL + inset, ZR - inset, h, top, kerb, size); if (sink) B(X0 + 4, X0 + 6, -sink, 0, ZB + 4, ZB + 6, kerb); },
        walls(y0, y1, col, { p = 0.06, light = dim(col, 1.14), dark = dim(col, 0.86), on = sides, seed = 4 } = {}) { ring(0, y0, y1, col); for (const s of on) { const [a, b] = span(s); c.proud(s, a + 5, b - 5, y0 + 1, y1 - 1, s === 'back' ? p * 0.5 : p, (q, y) => ((q + y) % 3 ? light : dark), seed); } },
        // a ledge in three steps
        ledge(y, col, { o = 3, h = 3 } = {}) { ring(1, y - 1, y, dim(col, 0.72)); ring(Math.max(1, o - 1), y, y + h - 1, col); ring(o, y + h - 2, y + h, blend(col, '#ffffff', 0.12)); },
        teeth(y, col, { step = 5, w = 2, o = 1, on = sides } = {}) { if (far) return; for (const s of on) { const [a, b] = span(s), W1 = P(s); for (let q = a + 2; q + w < b; q += step) W1(q, q + w, y, y + 2, 0, o + 1, col); } },
        // the parapet: hollow, with its cap; y = the roof's floor
        roof(y, up, floor, { t = 2, cap, o = 1 } = {}) { ring(0, y - 2, y + up, cap || floor); B(X0 + t, X1 - t, y, y + up + 9, ZB + t, ZF - t, null); B(X0 + t, X1 - t, y - 1, y, ZB + t, ZF - t, floor); if (cap) { const e = (o2, y0, y1, k) => { for (const [a, b, d, f] of [[X0 - o2, X1 + o2, ZB - o2, ZB + t], [X0 - o2, X1 + o2, ZF - t, ZF + o2], [X0 - o2, X0 + t, ZB, ZF], [X1 - t, X1 + o2, ZB, ZF]]) B(a, b, y0, y1, d, f, k); }; e(o, y + up - 2, y + up, cap); e(o + 1, y + up - 1, y + up, blend(cap, '#ffffff', 0.1)); } },
        piers(s, list, y0, y1, col, { w = 4, d = 2, foot, cap } = {}) { const W1 = P(s); for (const a of list) { W1(a - w / 2, a + w / 2, y0, y1, 0, d, col); if (foot) { W1(a - w / 2 - 1, a + w / 2 + 1, y0, y0 + 5, 0, d + 1, foot); W1(a - w / 2 - 1, a + w / 2 + 1, y0 + 5, y0 + 6, 0, d + 1, blend(foot, '#ffffff', 0.12)); } if (cap) W1(a - w / 2 - 1, a + w / 2 + 1, y1 - 2, y1, 0, d + 1, cap); } },
        // rows of windows: lit ones, curtains, blinds, by chance but always the same
        rows(s, as, ys, w, h, { share = [0.32, 0.55, 0.75], tint = 'dusk', lit = 'lit', dot = 1, deep = 2, lip = 1, seed = 3, ...o } = {}) {
          for (const y of ys) for (const q of as) { const [a, w1] = Array.isArray(q) ? q : [q, w], n = Math.round(a * 7 + y * 13 + s.length * 101), r = hash3(n, seed, 0, 9), kind = r < share[0] ? 'lit' : r < share[1] ? 'curtain' : r < share[2] ? 'blind' : '';
            const pic = (i, j, W1, H1) => { const x1 = (i + 0.5) / W1, y1 = (j + 0.5) / H1, e = Math.min(x1, 1 - x1); if (kind === 'curtain') return e < 0.14 + (y1 > 0.5 ? 0.14 : 0) * (y1 - 0.3) ? (i & 1 ? '#d8cfc4' : '#b9aea6') : null; if (kind === 'blind') return y1 > 0.5 + (n % 3) * 0.12 ? (j & 1 ? '#cfc4b0' : '#a89c88') : null; if (kind === 'lit') return e < 0.14 ? '#c98f46' : y1 < 0.34 && x1 > 0.3 && x1 < 0.62 ? '#8a5a2c' : null; return null; };
            c.window(s, a, y, y + h, w1, { cols: 2, rows: 2, tint: kind === 'lit' ? lit : tint, pic, dot, deep, lip, ...o }); }
        },
        // a board with a frame: ground, rim, bulbs round it. n = how far off the wall
        board(x0, x1, y0, y1, bg, rim, { s = 'front', n = 0, d = 3, f = 2, bulbs = 0, hood } = {}) { const W1 = P(s); W1(x0, x1, y0, y1, n, n + d + 1, rim); W1(x0 + f, x1 - f, y0 + f, y1 - f, n + d - 1, n + d + 1, null); W1(x0 + f, x1 - f, y0 + f, y1 - f, n + d - 1, n + d, bg); if (hood) W1(x0 - 1, x1 + 1, y1, y1 + 2, n, n + d + 2, hood); if (bulbs && !far) { const Q = c.Q(s), dot = (a, y) => Q(a, a + 1, y, y + 1, n + d + 1, n + d + 1.5, 'out_lamp'); for (let a = x0 + 1; a < x1; a += bulbs) { dot(a, y0 + 0.5); dot(a, y1 - 1.5); } for (let y = y0 + bulbs; y < y1 - 2; y += bulbs) { dot(x0 + 0.5, y); dot(x1 - 1.5, y); } } },
        // words in the middle of a board
        word(str, xm, y, w, h, z, o = {}) { const g = o.gap ?? 1, sp = o.space ?? 0.55, len = [...str].reduce((a, ch) => a + (ch === ' ' ? w * sp : (o.wide?.[ch] ? w * o.wide[ch] : w) + g), -g); c.text(str, xm - len / 2, y, w, h, { ...o, z }); },
        neon: (s, a0, a1, y0, y1, n, col) => { const W1 = c.Q(s); W1(a0, a1, y0, y1, n, n + 1, col); },
        neonRing(y, h, o, col) { const { F } = c; F(X0 - o, X1 + o, y, y + h, ZF + o - 1, ZF + o, col); F(X0 - o, X1 + o, y, y + h, ZB - o, ZB - o + 1, col); F(X0 - o, X0 - o + 1, y, y + h, ZB - o, ZF + o, col); F(X1 + o - 1, X1 + o, y, y + h, ZB - o, ZF + o, col); },
        disc(cx, cz, r, y0, y1, col) { v.fill((cx - r) * U, (y0 + sink) * U, (cz - r) * U, 2 * r * U, (y1 - y0) * U, 2 * r * U, (x1, y, z1) => (Math.hypot(x1 / U - cx, z1 / U - cz) < r + 0.15 ? (typeof col === 'function' ? col(x1 / U - cx, z1 / U - cz) : col) : undefined)); },
        // a water tower: iron legs, a wooden barrel, a pointed lid. k = its size
        tank(cx, cz, y, top, r = 8, { wood = '#a85a34', iron = '#3a363b' } = {}) {
          const h = top - y, leg = Math.round(h * 0.42), a = Math.round(r * 0.85), hat = 7, b = y + leg + 2, e = top - hat;
          for (const i of [-a, a - 1]) for (const k of [-a, a - 1]) B(cx + i - 0, cx + i + 2, y, y + leg, cz + k, cz + k + 2, iron); if (!far) for (const q of [0.35, 0.75]) { const t = y + Math.round(leg * q); for (const i of [-a, a]) { B(cx - a, cx + a, t, t + 1, cz + i, cz + i + 1, iron); B(cx + i, cx + i + 1, t, t + 1, cz - a, cz + a, iron); } }
          B(cx - a - 1, cx + a + 2, y + leg, b, cz - a - 1, cz + a + 2, iron); c.disc(cx, cz, r, b, e, (p, q) => (!far && Math.floor((Math.atan2(q, p) / Math.PI + 1) * 13) & 1 ? wood : dim(wood, 0.84))); if (!far) for (const t of [b + 1, Math.round((b + e) / 2), e - 2]) c.disc(cx, cz, r + 0.6, t, t + 1, iron);
          c.disc(cx, cz, r + 1.5, e, e + 1, iron); c.disc(cx, cz, r + 0.4, e + 1, e + 3, dim(iron, 1.3)); c.disc(cx, cz, r - 2, e + 3, e + 5, iron); c.disc(cx, cz, Math.max(2, r - 4.6), e + 5, e + 6, dim(iron, 1.3)); c.disc(cx, cz, 1.5, e + 6, top, iron);
        },
        // a roof box with its hollow lid, like the ones of the cube hotels
        vent(x0, x1, z0, z1, y, top, col, { rim = 2, slits = true } = {}) { B(x0, x1, y, top, z0, z1, col); B(x0 - 1, x1 + 1, top - 3, top, z0 - 1, z1 + 1, blend(col, '#ffffff', 0.08)); B(x0 + rim, x1 - rim, top - 2, top, z0 + rim, z1 - rim, null); B(x0 + rim, x1 - rim, top - 3, top - 2, z0 + rim, z1 - rim, K); if (slits && !far && top - y > 9) for (const [z2, z3] of [[z1 - 1, z1], [z0, z0 + 1]]) { B(x0 + 2, x1 - 2, y + 3, top - 5, z2, z3, null); B(x0 + 2, x1 - 2, y + 3, top - 5, z2 === z0 ? z0 + 1 : z1 - 2, z2 === z0 ? z0 + 2 : z1 - 1, K); } },
        steps(x0, x1, y0, y1, z, col, { run = 3, h = 2 } = {}) { const n = Math.ceil((y1 - y0) / h); for (let i = 0; i < n; i++) { B(x0, x1, y0, Math.min(y1, y0 + (n - i) * h), z, z + (i + 1) * run, i & 1 ? dim(col, 0.94) : col); } },
        cheeks(x0, x1, y0, y1, z0, z1, col) { for (const q of [x0 - 4, x1]) { B(q, q + 4, y0, y1, z0, z1, col); B(q - 1, q + 5, y1, y1 + 1, z0, z1 + 1, blend(col, '#ffffff', 0.12)); } },
        beds(list, y, col, { h = 4, up = 4 } = {}) { list.forEach(([x0, x1, z0, z1], i) => c.planter(x0, x1, z0, z1, y, h, col, { seed: i + 2, up })); },
        // a street lamp of iron with its lit glass
        lamp(x1, z1, y, h = 26) { B(x1 - 2, x1 + 2, y, y + 4, z1 - 2, z1 + 2, K); B(x1 - 1, x1 + 1, y + 4, y + h - 8, z1 - 1, z1 + 1, K); B(x1 - 2, x1 + 2, y + h - 8, y + h - 7, z1 - 2, z1 + 2, K); B(x1 - 2, x1 + 2, y + h - 7, y + h - 2, z1 - 2, z1 + 2, 'out_lamp'); if (!far) for (const i of [-2.5, 2]) for (const k of [-2.5, 2]) c.F(x1 + i, x1 + i + 0.5, y + h - 7, y + h - 2, z1 + k, z1 + k + 0.5, K); B(x1 - 3, x1 + 3, y + h - 2, y + h - 1, z1 - 3, z1 + 3, K); B(x1 - 1, x1 + 1, y + h - 1, y + h, z1 - 1, z1 + 1, K); },
        // the stone round the top of a window, so that it is an arch
        arch(s, a, y1, w, col, off = 0) { const W1 = P(s, off); for (const [d, h] of [[0, 4], [1, 2], [2, 1]]) for (const q of [-1, 1]) W1(q < 0 ? a - w + d : a + w - d - 1, q < 0 ? a - w + d + 1 : a + w - d, y1 - h, y1, -2, 1, col); W1(a - w - 2, a + w + 2, y1, y1 + 2, 0, 2, col); },
        // a cube tree in a bed of grass
        oak(x1, z1, y, top, r, seed = 1) { B(x1 - 4, x1 + 4, y, y + 1, z1 - 4, z1 + 4, 'out_leaf_d'); c.tree(x1, z1, y, top, r, { seed, box: null, bark: '#6d4028' }); },
      });
      make(c, far, shade);
    },
  };
}
