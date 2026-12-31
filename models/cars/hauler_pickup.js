// THE HAULER: the green pickup, laid again block by block after its old model's measures: tall on big wheels, a small cab, an open bed, lilac bumpers with two uprights in front, dark mirrors. How: _street.js, _car.js. cm; nose +z, ground y = 0.
import { street, GRILLE, JET, TRIM, LILAC } from './_street.js';

const C = street({
  hex: '#3f8646', contrast: 1.1, x: 98, sill: 44, belt: 146, nose: 256, tail: -281, hoodY: 154, flare: 116, cab: true, gaps: [[-1.6, -6.4], [-64, -68.4], [106, 103]],
  wheels: { R: 46.8, half: 17, x: 107, front: 182, rear: -168.6, cols: { tile: LILAC, hub: '#221c33' } }, well: [[57, 57, 0, 76], [49, 49, 76, 97]],
  glass: { y0: 148, y1: 201, x: [86, 68], ws: [118, 64], rw: [-75, -73], front: [88, 57], rear: [-66, -59], posts: [[4, -13.6]], a: [[161, 115], [175, 101], [188.6, 88], [201.6, 74]], c: [[161, -84], [174, -82], [188, -81], [201.6, -77]] },
  roof: { x: 72, y: 215.6, z1: 70, z0: -58 },
});
const { one, two, S, course, bar, flat, flare, handles, mirrors, grille, lamp, tone, done, BODY } = C;

// the sides; behind the cab they are the walls of the bed
course(44, 59, 99.6, { s: 0.85 }); course(59, 68, 92, { s: 0.45 }); course(68, 84, 98, { s: 0.8 }); course(84, 100, 98, { s: 0.85 }); course(100, 116, 98, { s: 0.95 }); course(116, 132, 98, { s: 1.0 }); course(132, 147.6, 98.6, { s: 1.35, t: 26, z1: 264 });
two(74, 86, 92, 134, -262, -89, BODY, { shade: 0.6 }); for (let i = 0; i < 9; i++) one(-73, 73, 80, 89 + (i % 2) * 1.2, -259 + i * 18.8, -240.2 + i * 18.8, i % 2 ? TRIM : JET, { tone: 0.9 }); bar(90, 148, -89, [[0, 73]], { d: 13, s: 0.85, size: 24 });
flare([[0, 18, 118, 129], [18, 35, 107, 120], [34, 49, 92, 108], [48, 63, 76, 92], [57, 75, 44, 76]], { x: 116 }); handles([21, -45], 128, 98);
// the hood
flat(-50, 50, 259, 131, (z) => 158.4, { d: 12 }); flat(50, 73.6, 244, 131, 153.4, { d: 14 }); flat(73.6, 98, 244, 131, 153.4, { d: 5.6, s: 1.1 }); flat(50, 73.6, 250, 244, 147.6, { d: 10 }); flat(-86, 86, 131, 114, 148.6, { d: 9, s: 0.7 });
// the face
bar(137, 158, 273, [[0, 50]], { s: 1.05 }); bar(135.6, 147, 264.4, [[50, 98]], { s: 1.1 }); one(-98, 98, 92, 137, 244, 254, JET); grille([16.4, 46], 16.4, [94, 107.6, 121.6, 135], 265, { ground: 56, back: 8 });
lamp(57, 89.4, [94, 132.6], 266, ['car_lamp'], { rim: '#4a80c8', frame: 3 }); lamp(89.6, 102, [94, 106, 120, 133], 267, ['car_tail_orange', 'car_tail_gold', 'car_tail_orange'], { d: 18 });
// the front bumper: two bars held by two uprights, dark between them
const LIL = '#9b8fb0', P = { c: LIL }; bar(80, 93.4, 285, [[0, 38.6]], P); two(38.6, 57, 44, 93.6, 266, 289.6, LIL, { tone: 0.92 }); bar(80, 93.4, 282, [[57, 112]], P); bar(60, 80, 282, [[97, 112]], P); bar(44, 58, 282, [[0, 38.6], [57, 105]], P); one(-105, 105, 56, 82, 255, 266, JET); for (const y of [61.6, 67.4, 73.2]) bar(y, y + 3, 274, [[0, 38.6], [57, 96]], { c: TRIM, size: 30, d: 8 });
S(268, 249, 80, 93.4, 112, LIL, { tone: 0.85 }, 16); S(268, 252, 60, 80, 111.6, LIL, { tone: 0.8 }, 16); bar(38, 46, 196, [[0, 72]], { c: TRIM });
// the back: the tailgate, tall red lamps, the bumper
for (const [y0, y1, s] of [[92, 106, 0.55], [106, 120, 0.75], [120, 134, 0.7]]) bar(y0, y1, -281, [[0, 84]], { s, d: 20 }); bar(134, 148, -281, [[0, 98.6]], { s: 1.15, d: 21 }); lamp(84, 104, [92, 106, 120, 133.6], -282.4, ['car_tail', 'car_tail', 'car_tail_warm'], { d: 20, frame: 0.8 }); bar(84, 92, -278, [[0, 98]], { s: 0.35 });
bar(70, 84.4, -290, [[0, 109]], P); bar(56, 70, -290, [[0, 109]], { c: '#7a6f90' }); for (const [y0, y1, c] of [[70, 84.4, LIL], [56, 70, '#7a6f90']]) S(-256, -276, y0, y1, 109, c, { tone: 0.9 }, 16); bar(44, 56, -241, [[0, 98]], { c: TRIM }); bar(201.6, 209, -76, [[0, 66]], { s: 0.7, d: 18 });
mirrors(98, 127, 145, 168, 103, 86, TRIM);

export default done('Hauler Pickup');
