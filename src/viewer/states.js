// PARTS WITH SEVERAL LOOKS (v.add's `state`: a car's windows, its damage). One level of each part shows, the rest are away. No imports: the game can use this file as it is.
//   statesOf(root)               -> Map part -> number of its highest level
//   setState(root, part, level)  shows that level of the part (too high: its highest)
export function statesOf(root) {
  const out = new Map();
  root.traverse(o => { const s = o.userData.state; if (s) out.set(s.part, Math.max(out.get(s.part) || 0, s.level)); });
  return out;
}
export function setState(root, part, level) {
  const top = statesOf(root).get(part); if (top == null) return;
  const want = Math.max(0, Math.min(top, level));
  root.traverse(o => { const s = o.userData.state; if (s?.part === part) { o.visible = s.level === want; o.scale.setScalar(o.visible ? 1 : 0.0001); o.updateMatrix(); } });
}
