// A plain 1.8 m stand-in person, shown next to models for scale (people are about this tall). In cm.
export default {
  name: 'Person (scale)',
  detail: 'medium',
  build(v) {
    const c = '#5d6170', d = '#4a4e5b';
    v.box(6, 0, 4, 14, 88, 14, d); v.box(26, 0, 4, 14, 88, 14, d);   // legs
    v.rbox(2, 86, 0, 42, 62, 22, c, 4);                               // body
    v.rbox(-9, 90, 5, 10, 56, 12, c, 3); v.rbox(45, 90, 5, 10, 56, 12, c, 3);   // arms
    v.box(17, 146, 6, 12, 8, 10, d);                                  // neck
    v.rbox(10, 152, 1, 26, 28, 24, c, 4);                             // head (top at 1.8 m)
  },
};
