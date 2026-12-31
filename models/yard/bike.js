// An old bicycle on its stand, a bit rusty. 170 x 100 x 50 cm
import { rust } from './_yard.js';
export default {
  name: 'Bicycle', detail: 'medium', freeStanding: true, relief: false,
  build(v) {
    const f = '#7a2f2f', t = '#1c1c1f';
    const wheel = (cx) => v.fill(cx - 35, 0, 22.5, 70, 70, 5, (x, y) => { const r = Math.hypot(x - cx, y - 35); return (r > 28 && r < 35) ? t : (r < 4 ? '#8b9094' : (Math.abs(r - 15) < 1.5 && (Math.floor(Math.atan2(y - 35, x - cx) * 4) % 2 === 0) ? '#8b9094' : undefined)); });
    wheel(35); wheel(135);
    const bar = (x0, y0, x1, y1, c = f) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2.5); for (let i = 0; i <= n; i++) v.box(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 22.5, 3.75, 3.75, 5, c); };
    bar(35, 35, 75, 37.5); bar(75, 37.5, 65, 80); bar(65, 80, 120, 80); bar(120, 80, 75, 37.5); bar(35, 35, 65, 80); bar(135, 35, 120, 85);
    v.box(55, 82.5, 17.5, 20, 5, 15, t); bar(120, 85, 125, 97.5, '#59616a'); v.box(115, 97.5, 5, 7.5, 3.75, 40, '#59616a');
    bar(75, 37.5, 85, 5, '#59616a');
    rust(v, f, { amount: 0.2, s: 20, seed: 9 });
  },
};
