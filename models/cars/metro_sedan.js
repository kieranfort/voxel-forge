// THE METRO: the grey sedan, laid block by block: a long flat hood, two uprights in the bumper round a dark slot, orange corners in front, red ones and a dark strip at the back. How: _street.js, _car.js. cm; nose +z, ground y = 0.
import { street, GRILLE, JET, TRIM } from './_street.js';

const C = street({
  hex: '#8073a0', contrast: 1.25, x: 104, sill: 31, belt: 125, nose: 257, tail: -280, hoodY: 133, trunkY: 129, flare: 119.5, gaps: [[-41.6, -45.6], [88, 85]], light: 2,
  wheels: { R: 41, half: 15, x: 103.5, front: 161, rear: -161.5 }, well: [[53, 53, 0, 70], [46, 46, 70, 86]],
  glass: { y0: 126, y1: 175, x: [92, 77], ws: [95, 33], rw: [-191, -132], front: [60, 26], rear: [-150, -127], posts: [[-38.5, -58]], a: [[133, 95], [143.5, 84], [154.5, 70.5], [165, 57.5], [175, 42]], c: [[142, -190], [154, -175.5], [165, -162], [175, -148]] },
  roof: { x: 81, y: 187, z1: 33, z0: -135 },
});
const { one, two, S, course, bar, flat, flare, handles, mirrors, grille, lamp, tone, done, BODY } = C;

// the sides
course(31, 45, 109, { s: 0.85 }); course(45, 60, 108, { s: 0.7 }); course(60, 78, 110.5, { s: 0.86, z1: 108, z0: -106 }); course(60, 78, 105, { s: 0.8, z0: 219 }); course(60, 78, 105, { s: 0.8, z1: -219 });
course(78, 95, 104, { s: 0.92 }); course(95, 111, 104, { s: 0.88 }); course(111, 125, 104.6, { s: 1.2, t: 18 });
flare([[0, 20, 106, 118], [20, 37, 95, 108.6], [37, 52, 82, 97], [46, 60, 44, 82]]); handles([-23, -119], 107, 104);
// the hood: one long even field, a little lower beside it
flat(-57, 57, 254, 235, 132, { d: 14 }); flat(-77, 77, 235, 95, 134, { d: 12 }); flat(57, 86.6, 243, 235, 125, { d: 11, s: 1.15 }); flat(77, 104.4, 181, 95, 128.4, { d: 3.4, s: 1.1 }); flat(77, 86.6, 235, 181, 125, { d: 10, s: 1.1 });
// the face
bar(116, 132, 268, [[0, 57]], { s: 1.05 }); bar(114, 125, 257, [[57, 104]], { s: 1.1 }); grille([0, 31.5], 20.6, [80, 91.8, 104, 115.4], 268.4, { ground: 51, back: 12 }); two(45, 51.6, 79, 116, 254, 264, BODY, { shade: 0.62 });
lamp(52, 91, [87, 114.6], 259, ['car_lamp']); two(51, 91, 78, 87, 250, 260, BODY, { shade: 0.55 }); lamp(91, 108, [79, 89, 114.6], 261, ['car_tail_orange', 'car_tail_gold'], { d: 17 });
one(-114, 114, 58, 77.4, 254, 270, JET);      // (no slit under the lamps)
// the bumper: two uprights and what they hold; lower ends with a lamp each
two(36.5, 55, 36, 79, 272, 290, BODY, { shade: 1.05 }); bar(66, 79, 286, [[0, 36.5]], { s: 1.15 }); bar(36, 50, 282, [[0, 36.5]], { s: 0.8 }); one(-37, 37, 49, 67, 262, 268, JET);
bar(65, 79, 277, [[55, 117]], { s: 0.85 }); bar(51, 65, 277, [[55, 65], [98, 117]], { s: 0.85 }); bar(36, 51, 277, [[55, 117]], { s: 0.95 }); lamp(65, 98, [51, 65], 272.6, ['car_tail_orange'], { frame: 1 }); bar(29.4, 36, 240, [[0, 80]], { s: 0.4 });
for (const [y0, y1, s] of [[65, 79, 1.1], [51, 65, 0.9], [36, 51, 0.75]]) for (const [a, b, i] of [[263, 240, 0], [240, 217, 1]]) S(a, b, y0, y1, 117, BODY, tone(i, y0, s), 16);
// the back
flat(-90, 90, -191, -266, 129, { d: 10 }); bar(113.6, 129, -280, [[0, 104.6]], { s: 1.05 }); one(-90, 90, 114, 127, -193, -182, BODY, { shade: 0.9 }); one(-57, 57, 78, 114, -270, -264, JET);
bar(103, 113.6, -275, [[0, 56]], { c: TRIM, size: 19 }); bar(88.6, 103, -280, [[0, 56]], { s: 1.35 }); bar(78, 88.6, -276, [[0, 91]], { c: TRIM, size: 19 }); lamp(56, 91, [88.6, 113.6], -281, ['car_lamp'], { rim: '#a9a3bd', frame: 3.4 }); lamp(91, 108, [78.6, 91, 113.4], -283, ['car_tail', 'car_tail_orange'], { d: 14 });
bar(62, 78, -290, [[0, 117]], { s: 1.05 }); bar(46, 62, -290, [[0, 117]], { s: 0.75 }); for (const [y0, y1, s] of [[62, 78, 1.0], [46, 62, 0.7]]) for (const [a, b] of [[-246, -262], [-262, -276]]) S(a, b, y0, y1, 117, BODY, tone(a | 0, y0, s), 16); S(-216, -246, 36, 78, 114, BODY, { shade: 0.6 }); bar(36, 46, -255, [[0, 113]], { s: 0.5 }); bar(29.6, 36, -236, [[0, 80]], { s: 0.42 });
mirrors(101, 131, 122, 144, 76, 58);

export default done('Metro Sedan');
