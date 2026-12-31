// THE RIG PANEL (left of the view, for a model with joints or paint slots): a slider for every part that turns between
// limits (a scooter's steering, its kickstand), one speed for its wheels, and a colour picker for every paint slot
// (materials named paint_<slot>). It does exactly what the game does with the .glb: node.rotation[axis] = angle, and
// material.color. Nothing is saved: Copy colours gives the `colors` to put in the model's file or pass as its opts.
import * as THREE from 'three';
import { statesOf, setState } from './states.js';

export function rigPanel({ $ }) {
  const box = $('#rig'), move = $('#rigMove'), looks = $('#rigLooks'), paint = $('#rigPaint');
  let turning = new Map(), wheels = [], slots = new Map(), speed = 0;
  const title = (s) => ({ body: 'Paint', body2: 'Second paint' })[s] || s.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
  const row = (name, input, value) => { const l = document.createElement('label'), a = document.createElement('span'), o = document.createElement('output'); a.textContent = name; o.textContent = value; l.append(a, input, o); return [l, o]; };
  const slider = (min, max, step) => Object.assign(document.createElement('input'), { type: 'range', min, max, step, value: 0 });
  const head = (text) => Object.assign(document.createElement('h2'), { textContent: text });

  function attach(root) {
    turning = new Map(); wheels = []; slots = new Map(); speed = 0;
    root.traverse(o => {
      const j = o.userData.joint;
      if (j?.limit) { if (!turning.has(j.name)) turning.set(j.name, { limit: j.limit, nodes: [] }); turning.get(j.name).nodes.push(o); } else if (j) wheels.push(o);
      for (const m of o.isMesh ? [].concat(o.material) : []) if (m.userData.paint) { const s = m.userData.paint; if (!slots.has(s)) slots.set(s, new Set()); slots.get(s).add(m); }
    });
    const states = statesOf(root);
    move.replaceChildren(); looks.replaceChildren(); paint.replaceChildren();
    box.hidden = !turning.size && !wheels.length && !slots.size && !states.size;
    if (turning.size || wheels.length) move.append(head('Move'));
    for (const [name, t] of turning) {
      const input = slider(t.limit[0], t.limit[1], 1), [el, out] = row(title(name), input, '0\u00b0');
      input.addEventListener('input', () => { out.textContent = `${input.value}\u00b0`; for (const n of t.nodes) n.rotation[n.userData.joint.axis] = THREE.MathUtils.degToRad(+input.value); });
      move.append(el);
    }
    if (wheels.length) {
      const input = slider(-10, 45, 1), [el, out] = row('Wheels', input, '0 km/h');
      input.addEventListener('input', () => { speed = input.value / 3.6; out.textContent = `${input.value} km/h`; });
      move.append(el);
    }
    // damage and windows: a slider for all of them, then one for each (states whose name ends in _damage first)
    const groups = [['Damage', (p) => p.endsWith('_damage'), ['Whole', 'Dented', 'Crushed', 'Wrecked']], ['Windows', (p) => !p.endsWith('_damage'), ['Whole', 'Cracked', 'Broken']]];
    for (const [title2, mine, words] of groups) {
      const parts = [...states].filter(([p]) => mine(p)); if (!parts.length) continue;
      const each = [], all = slider(0, Math.max(...parts.map(p => p[1])), 1), [allEl, allOut] = row('All', all, words[0]);
      all.addEventListener('input', () => { allOut.textContent = words[+all.value]; for (const f of each) f(+all.value); });
      looks.append(head(title2), allEl);
      for (const [p, top] of parts) {
        const input = slider(0, top, 1), [el, out] = row(title(p.replace(/_damage$/, '')), input, words[0]);
        const set = (n) => { input.value = n; out.textContent = words[+input.value]; setState(root, p, +input.value); };
        input.addEventListener('input', () => set(+input.value)); each.push(set); looks.append(el);
      }
    }
    if (slots.size) {
      const colors = {}, h = head('Colours'), copy = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Copy colours', title: 'Copies colors: { ... } for the model file or its opts' });
      for (const [s, mats] of slots) {
        const first = [...mats][0].userData.color, input = Object.assign(document.createElement('input'), { type: 'color', value: first }), [el, out] = row(title(s), input, first);
        colors[s] = first;
        input.addEventListener('input', () => { colors[s] = out.textContent = input.value; for (const m of mats) m.color.set(input.value).multiplyScalar(m.userData.gain || 1); });
        paint.append(el);
      }
      copy.addEventListener('click', async () => {
        const text = `colors: { ${Object.entries(colors).map(([s, c]) => `${s}: '${c}'`).join(', ')} }`;
        try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy failed'; }
        setTimeout(() => { copy.textContent = 'Copy colours'; }, 1200);
      });
      paint.prepend(h); paint.append(copy);
    }
  }
  function tick(dt) { if (speed) for (const w of wheels) { const j = w.userData.joint; w.rotation[j.axis] += speed * dt / (j.radius || 0.15); } }
  return { attach, tick };
}
