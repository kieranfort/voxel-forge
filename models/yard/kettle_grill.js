// A round kettle barbecue on three legs, its lid shut, a bit of ash on the ground. 65 x 100 x 65 cm
export default {
  name: 'Kettle grill', detail: 'medium', freeStanding: true, relief: false,
  build(v) {
    const b = '#1e1f22';
    v.fill(5, 55, 5, 55, 40, 55, (x, y, z) => (Math.hypot(x - 32.5, (y - 72.5) * 1.2, z - 32.5) < 27.5 ? b : undefined));
    v.box(30, 95, 30, 5, 5, 5, '#8b9094');
    for (const [x, z] of [[12.5, 15], [50, 15], [32.5, 52.5]]) for (let y = 0; y < 60; y += 5) v.box(x + (32.5 - x) * y / 120, y, z + (32.5 - z) * y / 120, 3.75, 5, 3.75, '#8b9094');
    v.box(20, 20, 20, 25, 2.5, 25, '#8b9094'); v.box(10, 0, 30, 15, 1, 10, '#6f6b64');
  },
};
