// ROOM TOOLS for the preview page: for models that place pieces with an id or a tag (rooms).
//   Editing      is Fly mode (no switch of its own). Click selects, Shift click adds more (Ctrl A all). Drag across the floor (snaps to
//                2.5 cm, and flush to a wall within 45 cm; Alt places freely), T / Shift T (or the wheel while
//                dragging) turn it, PageUp / PageDown raise or
//                lower it, Delete removes it, Ctrl D duplicates it, Ctrl Z undoes; the pieces panel adds new ones
//                (click: in the middle of the view; or drag one onto the floor). Every change is saved at once in
//                models/<model>.layout.json (POST /forge/layout): moves by piece id, $added pieces (by model path),
//                $removed ids. The model's build and the export both read it, so the game gets the room as edited.
//                Access zones (amber) and walking paths (green) show; a piece in one turns it red (allowed).
//   Floors       for buildings of several storeys: a switch per storey (keys 1, 2, ...). A piece belongs to the storey
//                its bottom is in (the ceilings tagged 'roof' mark where storeys are).
//   Roof         shows or hides the ceiling of the top storey shown (pieces tagged 'roof'; key 0).
//   First person walk around inside at eye height: W A S D, drag to look, click the floor to walk there, Shift to run. Walls and furniture stop
//                you; doors (pieces tagged 'swing', hinged at their own origin) swing open, away from you.
//                Esc frees the mouse (click the view to look again), a second Esc leaves.
//   Upgrades     a building with `upgrades` (src/core/index.js BUILDING UPGRADES): a switch per upgrade, greyed out
//                until what it needs is on; switching one off switches off what needs it. Pieces show and hide at once
//                (no rebuild: every state is in the one .glb). Remembered per building in the browser.
//   Fly          a city-builder camera over the building, the mouse free: W A S D move, Q / E rotate, R / F tilt,
//                wheel zoom (towards the cursor), right drag rotate and tilt, middle drag (or left drag on empty floor)
//                move, Shift faster; eased like a city builder's. It is the editing mode. Esc leaves.
import * as THREE from 'three';
import { rayHits, rayAny, rayFirst, forgetBoxes } from './hits.js';
import { passes } from '../core/index.js';
import { esc } from './kit.js';

const SNAP = 2.5, EYE = 1.62, RADIUS = 0.22, STEP = 0.3, KNEE = 0.45, V3 = THREE.Vector3;   // (STEP: highest step you walk up)

export function roomTools({ scene, camera, controls, canvas, $, onReset, onWalk, buildPiece, onUpgrades = () => {}, spotOf = () => null, canEdit = () => true }) {
  const stage = canvas.parentElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const roofBox = $('#roof'), floorsEl = $('#floors');
  roofBox.checked = localStorage.getItem('forge-roof') === '1';
  let root = null, holder = null, model = null, groups = [], roofs = [], lamps = [], drag = null;
  let sel = [], helpers = new Map(), shellMeshes = [], liveShell = [];   // the chosen pieces (the last one leads), their boxes; walls to snap to
  let levels = [], parts = [], zones = [], shown = [];  // ceiling heights; [node, storey, isRoof] per top piece; zones; storeys on
  let walk = null;                                      // first person { mode: 'walk', ... } or fly { mode: 'fly', ... }
  let doors = [];                                       // { node, base (quaternion), angle, target, sign, centre }
  let lay = {}, undos = [];                             // this version's layout (as saved), and how to undo each change
  const walking = () => walk?.mode === 'walk';
  // UPGRADES: what is bought (a node shows only if its own and its parents' extras.when hold)
  let upgrades = [], owned = new Set();
  const okNode = (o) => { for (let p = o; p; p = p.parent) if (p.userData?.when && !passes(p.userData.when, owned)) return false; return true; };
  const upgKey = () => `forge-upg:${model?.path}|${model?.variant || ''}`;
  function drawUpgrades() {
    $('#upgBtn').hidden = !upgrades.length;
    if (!upgrades.length) { $('#upgPanel').hidden = true; return; }
    // a tree: each upgrade under the one it needs (a room's plus under the room, the rooms a floor opens under the
    // floor); one that needs several (a floor: everything on the floor below) stands at the top, saying so
    const parent = (u) => ((u.needs || []).length === 1 && upgrades.some(x => x.id === u.needs[0]) ? u.needs[0] : null);
    const nameOf = (id) => upgrades.find(x => x.id === id)?.name || id;
    const row = (u, depth) => {
      const ready = (u.needs || []).every(n => owned.has(n)), several = (u.needs || []).length > 1;
      const missing = (u.needs || []).filter(n => !owned.has(n)).map(nameOf);
      const tip = `${u.about ? u.about + '\n' : ''}${missing.length ? `Needs first: ${missing.join(', ')}` : ''}`;
      return `<label class="upg${ready ? '' : ' locked'}${depth ? '' : ' top'}" style="--depth:${depth}" title="${esc(tip)}">
        <input type="checkbox" data-id="${u.id}" ${owned.has(u.id) ? 'checked' : ''} ${ready || owned.has(u.id) ? '' : 'disabled'}><span>${esc(u.name)}${several && !ready ? `<small>needs ${missing.length === 1 ? esc(missing[0]) : `${missing.length} more upgrades`}</small>` : ''}</span></label>` +
        upgrades.filter(c => parent(c) === u.id).map(c => row(c, depth + 1)).join('');
    };
    $('#upgList').innerHTML = upgrades.filter(u => !parent(u)).map(u => row(u, 0)).join('');
    $('#upgCount').textContent = `${owned.size} / ${upgrades.length}`;
  }
  function setOwned(next) {
    owned = next;
    localStorage.setItem(upgKey(), JSON.stringify([...owned]));
    drawUpgrades(); showRoof(); drawFloors(); setPivotFloor(); refreshSolids(); onUpgrades();
  }
  // walking keeps a list of what it bumps into: a bought room's doorway replaces a wall, so list them again
  function refreshSolids() {
    if (!walk?.meshes) return;
    const swinging = new Set(); for (const dr of doors) dr.node.traverse(o => { if (o.isMesh) swinging.add(o); });
    const all = solids();
    walk.meshes = all.filter(m => !swinging.has(m)); walk.doorMeshes = all.filter(m => swinging.has(m));
    forgetBoxes(walk.meshes);
    for (const m of walk.doorMeshes) { m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
  }
  $('#upgBtn').addEventListener('click', () => { $('#upgPanel').hidden = !$('#upgPanel').hidden; });
  $('#upgList').addEventListener('change', (e) => {
    const id = e.target.dataset.id; if (!id) return;
    const next = new Set(owned);
    if (e.target.checked) next.add(id);
    else {                                                     // (and everything that needs it, all the way down)
      const drop = (x) => { next.delete(x); for (const u of upgrades) if (next.has(u.id) && (u.needs || []).includes(x)) drop(u.id); };
      drop(id);
    }
    setOwned(next);
  });
  $('#upgAll').addEventListener('click', () => setOwned(new Set(upgrades.map(u => u.id))));
  $('#upgNone').addEventListener('click', () => setOwned(new Set()));
  // is a key meant for a text box (a search field, the request box)? Switches and buttons don't count: after
  // clicking Person or Lights the camera keys keep working
  const typing = (e) => !!e.target.closest?.('textarea, select, [contenteditable], input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=range])');
  const editing = () => canEdit() && (walk?.mode === 'fly' && groups.length > 0);   // (Fly is the editing mode: place, move, delete)

  // STOREYS: which show
  // a storey counts only if it's bought (some of its ceilings show): the floor switches and the Roof follow that
  let avail = [];
  let roofK = [];                                           // [ceiling node, its storey] (set when a room is attached)
  const refreshAvail = () => { avail = levels.map((_, k) => roofK.some(([o, kk]) => kk === k && okNode(o))); };
  const has = (k) => avail[k] !== false;
  const topShown = () => { for (let k = shown.length - 1; k >= 0; k--) if (shown[k] && has(k)) return k; return -1; };
  const showRoof = () => {
    refreshAvail();
    const top = !levels.length ? Infinity : topShown();
    for (const [o, k, roof] of parts) o.visible = okNode(o) && (walking() || ((!levels.length || shown[k]) && (roofBox.checked || !roof || k < top)));
    if (sel.some(g => !g.visible)) { sel = sel.filter(g => g.visible); choose(null, true); }
    // a hidden storey is out of the way: its walls don't catch a dragged piece, its zones and paths don't show
    liveShell = shellMeshes.filter(m => { for (let p = m; p; p = p.parent) if (!p.visible) return false; return true; });
    markZones();
  };
  function drawFloors() {
    refreshAvail(); const there = levels.map((_, k) => k).filter(has), here = walking() ? storeyOf(walk.floor + 0.5) : -1;
    floorsEl.innerHTML = there.map(k => (walking() ? `<button type="button" data-go="${k}" aria-pressed="${k === here}" aria-label="Go to floor ${k + 1}">${k + 1}</button>` : `<button type="button" data-k="${k}" aria-pressed="${!!shown[k]}" aria-label="Show floor ${k + 1}">${k + 1}</button>`)).join('');
    $('#floorsWrap').hidden = there.length < 2;
  }
  floorsEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) goInside(+b.dataset.go); else toggleFloor(+b.dataset.k); });
  function toggleFloor(k) { if (k >= levels.length || !has(k)) return; shown[k] = !shown[k]; drawFloors(); showRoof(); setPivotFloor(); }
  // the floor height (world y) of storey k: the ground for the first, just over the ceiling below for the rest
  const floorOf = (k) => (k <= 0 || !levels.length ? (root ? new THREE.Box3().setFromObject(root).min.y + 0.15 : 0) : levels[k - 1] + 0.35);

  const setHelp = () => {
    stage.classList.toggle('moving', editing());
    $('#movehelp').hidden = !editing();
    $('#walkhelp').hidden = !walking();
    $('#flyhelp').hidden = walk?.mode !== 'fly' || editing();
    for (const [id, on] of [['#walk', walking()], ['#fly', walk?.mode === 'fly'], ['#above', !walk]]) $(id).setAttribute('aria-pressed', on);
    if (root) drawFloors();
    $('#pieces').hidden = !editing() || !buildPiece;
    stage.classList.toggle('walking', walking());
    stage.classList.toggle('flying', walk?.mode === 'fly');
    markZones();
    bar();
  };

  // a freshly loaded model: gather its pieces into one group each (turning about the spot it was placed at)
  async function attach(obj, which) {
    // (flying when the room is rebuilt or the page reloaded: fly on, from the same spot if it's the same room)
    const flying = walk?.mode === 'fly' || sessionStorage.getItem('forge-fly') === which.path;      // (left in Fly: a rebuilt or reloaded room is flown on)
    const flyAt = walk?.mode === 'fly' ? { want: { ...walk.want, pivot: walk.want.pivot.clone() }, cur: { ...walk.cur, pivot: walk.cur.pivot.clone() } } : null;
    leaveWalk(); choose(null);
    const same = model && which && model.path === which.path && model.variant === which.variant;
    // (the same room rebuilt, after a door change: its earlier steps can still be undone, each by rebuilding)
    undos = same ? undos.map(u => ({ lay: u.lay, undo: () => 'rebuild' })) : [];
    root = obj; model = which; groups = []; shellMeshes = []; roofs = []; lamps = [];
    root.updateMatrixWorld(true);
    const byId = new Map();
    root.traverse((o) => {
      const u = o.userData;
      if (u.tag === 'roof') roofs.push(o);
      if (u.tag === 'lamp') lamps.push(o);                    // (ceiling lights: hidden with their ceiling)
      if (u.tag === 'roof' || u.tag === 'shell') o.traverse(c => { if (c.isMesh) c.castShadow = false; });   // light gets in
      if (u.tag === 'shell') o.traverse(c => { if (c.isMesh && !shellMeshes.includes(c)) shellMeshes.push(c); });   // (walls to snap to)
      if (u.piece) { const k = u.piece.replace(/^(door_s\d+_\d+)_leaf$/, '$1'); if (!byId.has(k)) byId.set(k, []); byId.get(k).push(o); }   // (a door's leaf: one piece with its wall)
    });
    // storeys: the heights of the ceilings; each top-level piece belongs to the storey its bottom is in
    holder = root.children.length === 1 ? root.children[0] : root;
    levels = [];                                          // (ceilings within half a metre are one storey's: a vault
    for (const y of roofs.map(bottom).sort((a, b) => a - b)) if (!levels.length || y - levels.at(-1) > 0.5) levels.push(y);   //  springs a little above)
    for (const [id, nodes] of byId) {
      const u = nodes[0].userData, g = new THREE.Group(), meta = nodes.find(n => n.userData.src)?.userData || {};
      g.name = id;
      g.userData = { pieceGroup: true, id, at: u.at, rot: u.rot, pivot: u.pivot, quarters: 0, src: meta.src, opts: meta.opts || {}, mirror: !!meta.mirror, when: u.when };
      const dm = /^door_(s\d+)_(\d+)$/.exec(id);              // (a door of the building plan: slides along its wall)
      if (dm) g.userData.door = { sk: dm[1], n: +dm[2], along: ((u.rot || 0) % 2 === 0) ? 'x' : 'z' };
      g.position.fromArray(u.pivot);
      nodes[0].parent.add(g); g.updateMatrixWorld(true);
      for (const n of nodes) g.attach(n);
      groups.push(g);
    }
    // access zones (node extras.access: boxes in the room's coordinates), kept as boxes inside their piece's group
    zones = [];
    const zoneMat = () => new THREE.MeshBasicMaterial({ color: '#f0b030', transparent: true, opacity: 0.22, depthWrite: false });
    root.traverse((o) => {
      for (const b of o.userData.access || []) {
        let g = o; while (g && !g.userData.pieceGroup) g = g.parent;
        const owner = g || holder, w = new THREE.Box3(new V3(b[0], b[1], b[2]), new V3(b[3], b[4], b[5])).applyMatrix4(holder.matrixWorld);
        const local = w.clone().applyMatrix4(owner.matrixWorld.clone().invert());
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(...local.getSize(new V3()).toArray()), zoneMat());
        mesh.position.copy(local.getCenter(new V3())); mesh.userData.zone = true; mesh.raycast = () => {};
        owner.add(mesh); zones.push({ mesh, g, allow: o.userData.allow || [] });
      }
    });
    // walking paths (the model's root extras.paths): green, kept clear like access zones
    for (const [i, b] of (holder.userData.paths || []).entries()) {
      const local = new THREE.Box3(new V3(b[0], b[1], b[2]), new V3(b[3], b[4], b[5]));
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...local.getSize(new V3()).toArray()), new THREE.MeshBasicMaterial({ color: '#40d080', transparent: true, opacity: 0.16, depthWrite: false }));
      mesh.position.copy(local.getCenter(new V3())); mesh.userData.zone = true; mesh.raycast = () => {};
      holder.add(mesh); zones.push({ mesh, g: null, allow: [], path: true, when: holder.userData.pathsWhen?.[i] || null });
    }
    for (const z of zones) z.k = storeyOf(zoneBox(z).min.y + 0.05);   // (each zone's storey: hidden with it)
    for (const g of groups) { let m = null; g.traverse(o => { m ??= o.userData.model; }); g.userData.model = m; }
    // doors that swing: their node's origin is the hinge (see building/swing_door.js)
    doors = [];
    root.traverse((o) => {
      if (o.userData.tag !== 'swing' || !o.userData.hinge) return;
      const b = new THREE.Box3().setFromObject(o), centre = b.getCenter(new V3());
      doors.push({ node: o, base: o.quaternion.clone(), angle: 0, target: 0, sign: 1, centre, span: o.worldToLocal(centre.clone()).x });
    });
    // doors that slide (the bank's round vault door): extras.slide = { by (m, the node's own frame), roll (degrees about
    // its z axis, round pivot), pivot (m, node frame), near (m) }: they roll open while you are within near of them
    root.traverse((o) => {
      const sl = o.userData.slide; if (!sl) return;
      const b = new THREE.Box3().setFromObject(o), centre = b.getCenter(new V3());
      doors.push({ node: o, slide: sl, base: o.quaternion.clone(), basePos: o.position.clone(), angle: 0, target: 0, centre });
    });
    parts = holder.children.filter(o => !o.isLight && !o.userData.zone && !o.userData.slot).map(partOf);
    roofK = roofs.map(o => [o, storeyOf(bottom(o))]);
    if (shown.length !== levels.length) shown = levels.map(() => true);
    upgrades = holder.userData.upgrades || [];
    let saved = null; try { saved = JSON.parse(localStorage.getItem(upgKey())); } catch { /* none */ }
    owned = new Set(Array.isArray(saved) ? saved.filter(id => upgrades.some(u => u.id === id)) : upgrades.map(u => u.id));   // (all bought at first)
    drawUpgrades();
    drawFloors();
    document.querySelector('#roof').parentElement.hidden = !roofs.length;
    $('#ways').hidden = !roofs.length; $('#fly').hidden = !canEdit();
    showRoof(); setHelp(); markZones(); onUpgrades();
    if (pendingDoorCheck) {
      const got = (holder.userData.doors?.[pendingDoorCheck.sk] || []).length;
      if (got < pendingDoorCheck.count) setTimeout(() => flash('No door: put it on a wall between two rooms, away from the corners.'), 50);
      pendingDoorCheck = null;
    }
    if (flying && (roofs.length || groups.length)) {
      enterWalk('fly');
      if (same && flyAt) { Object.assign(walk.want, flyAt.want); Object.assign(walk.cur, flyAt.cur); }
    }
    lay = {};
    if (groups.length) {
      const all = await fetch(`/forge/layout?model=${encodeURIComponent(which.path)}`).then(r => r.json()).catch(() => ({}));
      if (root === obj) lay = all?.[which.variant || 'default'] || {};
    }
  }
  const box3 = new THREE.Box3();
  function bottom(o) { return box3.setFromObject(o).min.y; }
  const storeyOf = (y) => Math.min(levels.filter(l => y > l + 0.2).length, Math.max(0, levels.length - 1));
  // (a ceiling light hangs from its storey's ceiling: it belongs to the storey under it, so go by its top)
  const partOf = (o) => {
    const lamp = lamps.some(r => r === o || o.getObjectById(r.id)), roof = lamp || roofs.some(r => r === o || o.getObjectById(r.id));
    return [o, lamp ? storeyOf(box3.setFromObject(o).max.y - 0.05) : storeyOf(bottom(o)), roof];
  };

  // MOVING PIECES: the selection (click a piece; Shift click adds or takes away more), each with a box round it
  const primary = () => sel.at(-1) || null;
  function choose(g, add = false) {
    if (!add) sel = g ? [g] : [];
    else if (g) sel = sel.includes(g) ? sel.filter(x => x !== g) : [...sel, g];
    for (const [g2, h] of helpers) if (!sel.includes(g2)) { scene.remove(h.line, h.fill); h.line.dispose?.(); h.fill.material.dispose(); helpers.delete(g2); }
    for (const g2 of sel) if (!helpers.has(g2)) {          // (an outline and a light fill, drawn over everything so it shows)
      const line = new THREE.BoxHelper(g2, '#d7a84a');
      Object.assign(line.material, { depthTest: false, transparent: true, opacity: 0.95 }); line.renderOrder = 998;
      const fill = new THREE.Mesh(selBox, new THREE.MeshBasicMaterial({ color: '#f0c060', transparent: true, opacity: 0.12, depthTest: false, depthWrite: false }));
      fill.renderOrder = 997; fill.raycast = () => {};
      scene.add(line, fill); helpers.set(g2, { line, fill });
    }
    updateHelpers(); bar();
  }
  const selBox = new THREE.BoxGeometry(1, 1, 1), hb = new THREE.Box3();
  const updateHelpers = () => {
    for (const [g, h] of helpers) {
      const lead = g === primary();
      h.line.material.color.set(lead ? '#ffd27a' : '#c09040'); h.line.update();
      hb.makeEmpty(); g.traverse(o => { if (o.isMesh && !o.userData.zone) hb.expandByObject(o); });
      hb.getCenter(h.fill.position); hb.getSize(h.fill.scale).addScalar(0.02); h.fill.material.opacity = lead ? 0.16 : 0.1;
    }
  };
  function bar() {
    const show = sel.length > 0 && editing();
    $('#piecebar').hidden = !show;
    if (!show) return;
    const g = primary();
    $('#pieceName').textContent = sel.length > 1 ? `${sel.length} pieces` : g.userData.door ? 'Door: drag it along the wall' : `${g.userData.id}${g.userData.model ? ` (${g.userData.model})` : ''}`;
    $('#piecebar').classList.toggle('door', !!g.userData.door);
    // which upgrade brings it (a building with upgrades): pick one to change it, saved in the layout
    const pu = $('#pieceUpg'), w = g.userData.when, one = !w ? '' : w.length === 1 && w[0][0] !== '!' ? w[0] : '*';
    pu.hidden = !upgrades.length || !!g.userData.door;
    if (!pu.hidden) {
      pu.innerHTML = `<option value="">Comes with the building</option>${one === '*' ? `<option value="*">Comes with: ${esc(w.join(' & '))}</option>` : ''}` +
        upgrades.map(u => `<option value="${u.id}">Comes with: ${esc(u.name)}</option>`).join('');
      pu.value = one;
    }
  }
  $('#pieceUpg').addEventListener('change', async (e) => {
    const val = e.target.value; if (val === '*') return;
    const w = val ? [val] : null;
    for (const g of sel) {
      if (g.userData.door) continue;
      g.userData.when = w; g.traverse(o => { if (o !== g && o.userData) delete o.userData.when; });
      const id = g.userData.id;
      if (lay.$added?.[id]) lay.$added[id].when = w; else lay[id] = { ...(lay[id] || placeOf(g)), when: w };
    }
    showRoof(); onUpgrades(); bar();
    flash(w ? `Now comes with ${upgrades.find(u => u.id === val)?.name}.` : 'Now comes with the building.');
    await saveLayout();
  });
  function pointer(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    camera.updateMatrixWorld();                         // (the view may not have been drawn since it moved)
    ray.setFromCamera(ndc, camera);
  }
  function pick(e) {
    pointer(e);
    for (const h of ray.intersectObjects(groups, true)) {
      let o = h.object, vis = true;
      for (let p = o; p; p = p.parent) if (!p.visible) vis = false;
      if (!vis) continue;
      while (o && !o.userData.pieceGroup) o = o.parent;
      if (o) return { g: o, point: h.point };
    }
    return null;
  }
  const snap = (g) => {                                   // keep the saved position on the 2.5 cm grid
    const p = new V3().fromArray(g.userData.pivot), at = g.userData.at;
    for (const k of ['x', 'y', 'z']) {
      const i = { x: 0, y: 1, z: 2 }[k], cm = at[i] + (g.position[k] - p[k]) * 100;
      g.position[k] = p[k] + (Math.round(cm / SNAP) * SNAP - at[i]) / 100;
    }
  };
  // WALL SNAP: a piece dragged within 45 cm of a wall (or post, or column) goes flush against it, 2.5 cm off its face
  // (the skirting): its back first, then a side if it's in a corner. Hold Alt to place freely.
  const GAP = 0.025, REACH = 0.45;
  function wallSnap(g) {
    if (!liveShell.length) return new V3();
    const b = solidBox(g), size = b.getSize(new V3()), c = b.getCenter(new V3());
    if (size.y < 0.1) return new V3();                      // (rugs and the like lie anywhere)
    const y = b.min.y + Math.min(0.6, Math.max(0.12, size.y / 2)), q = ((g.userData.rot + g.userData.quarters) % 4 + 4) % 4;
    const back = [[0, -1], [-1, 0], [0, 1], [1, 0]][q];       // (its back, -z, turned by its quarter turns)
    const found = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const half = dx ? size.x / 2 : size.z / 2, d = rayFirst(liveShell, new V3(c.x, y, c.z), new V3(dx, 0, dz), half + REACH);
      if (d === Infinity) continue;
      const gap = d - half;
      if (gap > -0.06 && gap < REACH) found.push({ dx, dz, gap, back: dx === back[0] && dz === back[1] });
    }
    if (!found.length) return new V3();
    found.sort((a, b2) => (b2.back - a.back) || (a.gap - b2.gap));
    const out = new V3(), first = found[0];
    out.x += first.dx * (first.gap - GAP); out.z += first.dz * (first.gap - GAP);
    const side = found.find(f => (f.dx !== 0) !== (first.dx !== 0) && f.gap < 0.2);   // (a corner: the other wall too)
    if (side) { out.x += side.dx * (side.gap - GAP); out.z += side.dz * (side.gap - GAP); }
    return out;
  }
  // where a piece stands now, in the room's cm (as the layout keeps it)
  const placeOf = (g) => {
    const u = g.userData, d = g.position.clone().sub(new V3().fromArray(u.pivot)).multiplyScalar(100), r2 = (n) => Math.round(n * 100) / 100;
    return { x: r2(u.at[0] + d.x), y: r2(u.at[1] + d.y), z: r2(u.at[2] + d.z), rot: (((u.rot + u.quarters) % 4) + 4) % 4 };
  };
  // THE LAYOUT: every change edits `lay` and saves it whole; undo puts back the layout and the scene as they were
  const clone = (o) => JSON.parse(JSON.stringify(o));
  async function saveLayout() {
    try {
      const res = await fetch(`/forge/layout?model=${encodeURIComponent(model.path)}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ variant: model.variant || 'default', replace: lay }),
      });
      const out = await res.json();
      if (out.error) flash(`Couldn't save: ${out.error}`);
    } catch (e) { flash(`Couldn't save: ${e.message}`); }
  }
  function record(undo, before = clone(lay)) { undos.push({ lay: before, undo }); if (undos.length > 200) undos.shift(); }
  async function undoLast() {
    const u = undos.pop();
    if (!u) { flash('Nothing to undo.'); return; }
    const again = u.undo(); lay = u.lay; choose(null); markZones();
    await saveLayout();
    if (again === 'rebuild') onReset(true);                // (a door change: the walls are rebuilt, quietly)
  }
  function storePlace(g) {                                 // put g's place into the layout
    const p = placeOf(g), id = g.userData.id;
    if (lay.$added?.[id]) Object.assign(lay.$added[id], p); else lay[id] = { ...(lay[id]?.when !== undefined ? { when: lay[id].when } : {}), ...p };
  }
  const pose = (g) => ({ g, p: g.position.clone(), r: g.rotation.y, q: g.userData.quarters });
  const putBack = (b) => { b.g.position.copy(b.p); b.g.rotation.y = b.r; b.g.userData.quarters = b.q; b.g.updateMatrixWorld(true); };
  // after a drag, a turn or a raise of the selection: keep it and save. A piece may go in an access zone or a path
  // (the zone turns red and the export warns), with a note when it newly does
  function moved(list, before) {
    const was = before.map(b => { const now = pose(b.g); putBack(b); const x = blocking(b.g); putBack(now); return x; });
    if (list.some((g, i) => blocking(g) && !was[i])) flash('Now in an access zone or a path (red): fine here, the export will list it.');
    record(() => before.forEach(putBack));
    list.forEach(storePlace); saveLayout(); updateHelpers(); markZones();
  }
  // turn the selection a quarter: one piece about itself, several about their middle
  function turnAll(list, q) {
    const c = new V3(); list.forEach(g => c.add(g.position)); c.divideScalar(list.length);
    const a = q * Math.PI / 2, cos = Math.round(Math.cos(a)), sin = Math.round(Math.sin(a));
    for (const g of list) {
      if (list.length > 1) { const x = g.position.x - c.x, z = g.position.z - c.z; g.position.x = c.x + x * cos + z * sin; g.position.z = c.z - x * sin + z * cos; snap(g); }
      g.userData.quarters += q; g.rotation.y += a; g.updateMatrixWorld(true);
    }
  }
  function turn(list, q) { const before = list.map(pose); turnAll(list, q); moved(list, before); }
  function raise(list, dy) { const before = list.map(pose); for (const g of list) { g.position.y += dy; snap(g); } moved(list, before); }
  function take(g) {                                       // out of the room, no record
    g.removeFromParent();
    groups = groups.filter(x => x !== g); parts = parts.filter(p => p[0] !== g);
  }
  function remove(list) {
    const back = list.map(g => [g, g.parent]);
    record(() => { for (const [g, parent] of back) { parent.add(g); groups.push(g); parts.push(partOf(g)); } showRoof(); });
    for (const g of list) {
      const id = g.userData.id;
      if (lay.$added?.[id]) { delete lay.$added[id]; if (!Object.keys(lay.$added).length) delete lay.$added; }
      else { delete lay[id]; lay.$removed = [...new Set([...(lay.$removed || []), id])]; }
      take(g);
    }
    saveLayout(); choose(null); markZones();
  }
  // a new piece: model path, options, where (room cm) and which way
  const freeId = (path) => {
    const base = path.split('/').pop().replace(/[^\w-]/g, '_'), taken = new Set([...groups.map(g => g.userData.id), ...(lay.$removed || []), ...Object.keys(lay), ...Object.keys(lay.$added || {})]);
    let n = 1; while (taken.has(`${base}_${n}`)) n++;
    return `${base}_${n}`;
  };
  async function addPiece(path, { opts = {}, at, rot = 0, mirror = false, select = true, undo = true } = {}) {
    if (!root || !buildPiece) return null;
    const content = await buildPiece(path, opts);
    if (!content) return null;
    const id = freeId(path), shift = holder.userData.shift || [0, 0, 0];
    const inner = new THREE.Group(); inner.add(content); if (mirror) inner.scale.x = -1;
    const turned = new THREE.Group(); turned.add(inner); turned.rotation.y = rot * Math.PI / 2;
    const g = new THREE.Group();
    g.name = id;
    const pivot = [at.x / 100 + shift[0], at.y / 100 + shift[1], at.z / 100 + shift[2]];
    g.userData = { pieceGroup: true, id, at: [at.x, at.y, at.z], rot, pivot, quarters: 0, src: path, opts, mirror, added: true, model: content.userData.modelName };
    g.position.fromArray(pivot); g.add(turned);
    holder.add(g); g.updateMatrixWorld(true);
    groups.push(g); parts.push(partOf(g));
    (lay.$added ||= {})[id] = { model: path, ...(Object.keys(opts).length ? { opts } : {}), ...placeOf(g), ...(mirror ? { mirror: true } : {}) };
    if (undo) record(() => take(g));
    saveLayout(); showRoof(); markZones();
    if (select) { if (walk?.mode !== 'fly') enterWalk('fly'); choose(g); }
    return g;
  }
  // the floor point under a spot on the screen (room cm), or under the middle of the view
  function floorAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    pointer({ clientX: clientX ?? r.left + r.width / 2, clientY: clientY ?? r.top + r.height / 2 });
    const meshes = []; root.traverse(o => { if (o.isMesh && !o.userData.zone) meshes.push(o); });
    let y = floorOf(topShown());
    for (const h of ray.intersectObjects(meshes, false)) {
      let vis = true; for (let p = h.object; p; p = p.parent) if (!p.visible) vis = false;
      if (!vis) continue;
      if (h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.7) y = h.point.y;
      break;
    }
    const hit = ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), -y), new V3());
    if (!hit) return null;
    const local = holder.worldToLocal(hit.clone()), shift = holder.userData.shift || [0, 0, 0];
    const s = (n) => Math.round(n / SNAP) * SNAP;
    return { x: s((local.x - shift[0]) * 100), y: s((local.y - shift[1]) * 100), z: s((local.z - shift[2]) * 100) };
  }
  async function duplicate(list) {
    const made = [], before = clone(lay);
    for (const g of list) {
      const u = g.userData;
      if (!u.src) { flash('A piece without a known model file can\'t be copied.'); continue; }
      const p = placeOf(g);
      const n = await addPiece(u.src, { opts: u.opts, at: { x: p.x + 50, y: p.y, z: p.z + 50 }, rot: p.rot, mirror: u.mirror, select: false, undo: false });
      if (n) made.push(n);
    }
    if (!made.length) return;
    record(() => made.forEach(take), before);
    sel = []; for (const g of made) choose(g, true);
  }

  // ACCESS ZONES: a piece's box (without its own zone boxes), and which zones something stands in
  function solidBox(g) {
    const b = new THREE.Box3();
    g.updateMatrixWorld(true);
    g.traverse(o => { if (o.isMesh && !o.userData.zone) b.expandByObject(o); });
    return b;
  }
  const zoneBox = (z) => { z.mesh.updateMatrixWorld(true); z.mesh.geometry.computeBoundingBox(); return z.mesh.geometry.boundingBox.clone().applyMatrix4(z.mesh.matrixWorld); };
  const inside = (a, b) => { const e = 0.012; return a.min.x + e < b.max.x && b.min.x + e < a.max.x && a.min.y + e < b.max.y && b.min.y + e < a.max.y && a.min.z + e < b.max.z && b.min.z + e < a.max.z; };
  function blockers(z, only = null) {
    if (z.g && !z.g.parent) return [];                     // (its piece was deleted)
    const zb = zoneBox(z), out = [];
    for (const g of only ? [only] : groups) {
      if (g === z.g || z.allow.includes(g.userData.model) || !okNode(g)) continue;
      const b = solidBox(g);
      if (b.max.y - b.min.y >= 0.05 && inside(zb, b)) out.push(g);
    }
    return out;
  }
  function markZones() {
    for (const z of zones) { z.mesh.visible = editing() && (!levels.length || z.k == null || !!shown[z.k]) && (!z.g || okNode(z.g)) && passes(z.when, owned); if (z.mesh.visible) z.mesh.material.color.set(blockers(z).length ? '#e04040' : z.path ? '#40d080' : '#f0b030'); }
  }
  // does piece g stand in someone's zone, or does something stand in one of g's?
  const blocking = (g) => zones.some(z => (z.g === g ? blockers(z).length : blockers(z, g).length));
  let flashTimer = 0;
  function flash(text) {
    const el = $('#toast');
    el.textContent = text; el.hidden = false; clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }
  $('#undo').addEventListener('click', undoLast);
  $('#resetLayout').addEventListener('click', async () => {
    if (!model || !confirm('Put every piece of this room back where its model file places it (added pieces go, deleted ones come back)?')) return;
    await fetch(`/forge/layout?model=${encodeURIComponent(model.path)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ variant: model.variant || 'default', reset: true }) });
    onReset();
  });
  $('#piecebar').addEventListener('click', (e) => {
    const act = e.target.closest('button')?.dataset.act;
    if (!sel.length || !act) return;
    if (sel[0].userData.door) { if (act === 'del') deleteDoor(sel[0]); else if (act === 'none') choose(null); else flash('A door slides along its wall: drag it, or Delete to take it out.'); return; }
    if (act === 'left') turn(sel, -1); else if (act === 'right') turn(sel, 1);
    else if (act === 'dup') duplicate(sel); else if (act === 'del') remove(sel);
    else if (act === 'none') choose(null);
  });

  // DOORS (the building plan's): slide one along its wall, delete one, or add one on a wall between two rooms. The
  // room's layout gets $doors (every storey's doors) and the room is rebuilt, since the walls change.
  const doorList = () => clone(lay.$doors || holder.userData.doors || {});
  async function setDoors(next, note) {                   // (rebuilt quietly: the old walls stay up meanwhile)
    record(() => 'rebuild');
    lay.$doors = next; choose(null);
    if (note) flash(note);
    await saveLayout();
    onReset(true);
  }
  function deleteDoor(g) {
    const { sk, n } = g.userData.door, all = doorList();
    all[sk] = (all[sk] || []).filter((_, k) => k !== n);
    g.visible = false;                                     // (gone at once; the plain wall comes with the rebuild)
    setDoors(all, null);
  }
  function slideDoor(g, cm) {
    const { sk, n, along } = g.userData.door, all = doorList(), d = all[sk]?.[n];
    if (!d) return;
    d[along] = Math.round((d[along] + cm) / 2.5) * 2.5;
    setDoors(all, null);
  }
  let placingDoor = false;
  $('#addDoor').addEventListener('click', () => {
    placingDoor = !placingDoor;
    stage.classList.toggle('placing', placingDoor);
    flash(placingDoor ? 'Click a wall between two rooms to put a door there (Esc: cancel).' : 'No door added.');
  });
  function dropDoor(e) {                                  // the click on a wall: a door there, on that storey
    pointer(e);
    const h = ray.intersectObjects(liveShell, false)[0];
    if (!h) { flash('That isn\'t a wall.'); return; }
    const local = holder.worldToLocal(h.point.clone()), sh = holder.userData.shift || [0, 0, 0];
    const x = (local.x - sh[0]) * 100, z = (local.z - sh[2]) * 100, sk = `s${storeyOf(h.point.y)}`, all = doorList();
    const before = (all[sk] || []).length;
    (all[sk] ||= []).push({ x: Math.round(x / 2.5) * 2.5, z: Math.round(z / 2.5) * 2.5, w: 120 });
    pendingDoorCheck = { sk, count: before + 1 };
    setDoors(all, null);
  }
  let pendingDoorCheck = null;                            // (after the rebuild: did the plan find a wall for it?)

  canvas.addEventListener('pointerdown', (e) => {         // (capture: runs before the camera sees the click)
    if (!editing() || e.button !== 0) return;
    if (placingDoor) { e.stopImmediatePropagation(); placingDoor = false; stage.classList.remove('placing'); dropDoor(e); return; }
    const p = pick(e);
    if (!p) { if (!e.shiftKey) choose(null); return; }    // (empty floor: the camera's drag)
    e.stopImmediatePropagation();
    if (p.g.userData.door || sel.some(g => g.userData.door)) { if (e.shiftKey) return; }   // (a door is chosen on its own)
    else if (e.shiftKey) { choose(p.g, true); return; }   // (Shift click: add it to the selection, or take it out)
    if (!sel.includes(p.g)) choose(p.g);
    else { sel = [...sel.filter(x => x !== p.g), p.g]; updateHelpers(); bar(); }   // (the one grabbed leads)
    controls.enabled = false;
    canvas.setPointerCapture(e.pointerId);
    drag = { plane: new THREE.Plane(new V3(0, 1, 0), -p.point.y), off: p.g.getWorldPosition(new V3()).sub(p.point), moved: false, before: sel.map(pose), lead: p.g };
  }, { capture: true });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    pointer(e);
    const hit = ray.ray.intersectPlane(drag.plane, new V3());
    if (!hit) return;
    const g = drag.lead, start = drag.before.find(b => b.g === g).p;
    const local = g.parent.worldToLocal(hit.add(drag.off));
    if (g.userData.door) {                                 // (a door slides along its wall only)
      const k = g.userData.door.along; g.position[k] = local[k]; drag.moved = true; updateHelpers(); return;
    }
    g.position.x = local.x; g.position.z = local.z; snap(g);
    if (!e.altKey) g.position.add(wallSnap(g));
    const dx = g.position.x - start.x, dz = g.position.z - start.z;
    for (const b of drag.before) if (b.g !== g) { b.g.position.x = b.p.x + dx; b.g.position.z = b.p.z + dz; }
    drag.moved = true; updateHelpers();
  });
  const endDrag = () => {
    if (!drag) return;
    const dg = drag.lead.userData.door;
    if (drag.moved && dg) {
      const b = drag.before.find(x => x.g === drag.lead), cm = (drag.lead.position[dg.along] - b.p[dg.along]) * 100;
      if (Math.abs(cm) >= 2.5) slideDoor(drag.lead, cm); else putBack(b);
    } else if (drag.moved) moved(sel, drag.before);
    drag = null; controls.enabled = !walk;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  // pieces dragged in from the pieces panel
  canvas.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/forge-model')) e.preventDefault(); });
  canvas.addEventListener('drop', async (e) => {
    const data = e.dataTransfer.getData('text/forge-model'); if (!data || !root) return;
    e.preventDefault();
    const { path, opts } = JSON.parse(data), at = floorAt(e.clientX, e.clientY);
    if (!at) return;
    const g = await addPiece(path, { opts, at });
    if (g && !e.altKey) { const d = wallSnap(g); if (d.lengthSq()) { g.position.add(d); storePlace(g); saveLayout(); updateHelpers(); } }
  });
  addEventListener('keydown', (e) => {
    if (typing(e) || walking()) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (/^[1-9]$/.test(e.key) && !mod && levels.length > 1) { toggleFloor(+e.key - 1); return; }
    if (e.key === '0' && !mod && roofs.length) { roofBox.checked = !roofBox.checked; roofBox.dispatchEvent(new Event('change')); return; }
    if (!editing()) return;
    if (mod && k === 'z') { e.preventDefault(); undoLast(); return; }
    if (mod && k === 'a') { e.preventDefault(); sel = groups.filter(g => g.visible); choose(null, true); return; }   // (every piece shown)
    if (placingDoor && e.key === 'Escape') { e.stopImmediatePropagation(); placingDoor = false; stage.classList.remove('placing'); flash('No door added.'); return; }
    if (!sel.length) return;
    if (sel[0].userData.door) {                           // (a door: delete, or drag it along its wall)
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteDoor(sel[0]); }
      else if (e.key === 'Escape') { e.stopImmediatePropagation(); choose(null); }
      else if (/^[td]$/.test(k) || e.key.startsWith('Page')) { e.preventDefault(); flash('A door slides along its wall: drag it, or Del to take it out.'); }
      return;
    }
    if (mod && k === 'd') { e.preventDefault(); duplicate(sel); return; }
    if (mod) return;
    if (k === 't') { e.preventDefault(); e.stopImmediatePropagation(); turn(sel, e.shiftKey ? -1 : 1); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(sel); return; }
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); raise(sel, (e.key === 'PageUp' ? 1 : -1) * SNAP / 100); return; }
    if (e.key === 'Escape') { e.stopImmediatePropagation(); choose(null); }
  }, { capture: true });
  roofBox.addEventListener('change', () => { localStorage.setItem('forge-roof', roofBox.checked ? '1' : '0'); showRoof(); });

  // FIRST PERSON
  function solids() { const out = []; root.traverse(o => { if (o.isMesh && !o.userData.zone && okNode(o) && !roofs.some(r => r === o || r.getObjectById(o.id))) out.push(o); }); return out; }
  function enterWalk(mode = 'walk', at = null) {
    if (!root) return;
    if (walk) leaveWalk();
    if (mode === 'fly') return enterFly();
    choose(null);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new V3()), all = solids();
    // (the doors move: three.js tests those; everything else goes through the fast grids in hits.js)
    const swinging = new Set(); for (const dr of doors) dr.node.traverse(o => { if (o.isMesh) swinging.add(o); });
    const meshes = all.filter(m => !swinging.has(m)), doorMeshes = all.filter(m => swinging.has(m));
    forgetBoxes(meshes);
    for (const m of doorMeshes) { m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
    // (the lowest surface each ray meets: the ground floor, under any storeys above it)
    const down = (x, z) => { const o = new V3(x, box.max.y + 1, z), h = rayHits(meshes, o, DOWN); return h.length ? o.y - h.at(-1) : box.min.y; };
    const seen = new Map();                                 // the floor = the height most downward rays land on
    for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
      const y = Math.round(down(box.min.x + (box.max.x - box.min.x) * i / 12, box.min.z + (box.max.z - box.min.z) * j / 12) * 100) / 100;
      seen.set(y, (seen.get(y) || 0) + 1);
    }
    const floorY = [...seen].sort((a, b) => b[1] - a[1])[0][0];
    // start just inside the front, where the way in is: the first spot from the front that has floor under it
    // (rugs and runners count as floor: a surface up to 10 cm over it)
    const onFloor = (x, z) => { const h = rayFirst(meshes, new V3(x, floorY + 1.0, z), DOWN); return h < Infinity && 1.0 - h > -0.06 && 1.0 - h < 0.1; };
    let start = new V3(c.x, 0, c.z);
    for (let z = box.max.z - 0.6; z > box.min.z + 0.6; z -= 0.2) if (onFloor(c.x, z) && onFloor(c.x, z - 1.2)) { start = new V3(c.x, 0, z - 1.2); break; }
    walk = {
      mode: 'walk', yaw: 0, pitch: -0.05, floor: floorY, keys: new Set(), meshes, doorMeshes,
      min: new V3(box.min.x + 0.45, 0, box.min.z + 0.45), max: new V3(box.max.x - 0.45, 0, box.max.z - 0.45),
      saved: { p: camera.position.clone(), t: controls.target.clone(), fov: camera.fov },
    };
    if (at) { walk.floor = at.floor; walk.yaw = at.yaw; walk.pitch = at.pitch ?? -0.09; start = new V3(at.p[0], 0, at.p[2]); }
    camera.position.set(start.x, walk.floor + EYE, start.z);
    camera.fov = 70; camera.updateProjectionMatrix();
    controls.enabled = false;
    showRoof(); setHelp(); onWalk(true);
  }
  // INSIDE: stand where the room is seen best (storey k), or at a place you were
  async function goInside(k = 0, at = null) { const was = root, f = at || await spotOf(k); if (root !== was) return; if (walking() && f) { walk.floor = f.floor; walk.yaw = f.yaw; walk.pitch = f.pitch ?? -0.09; walk.go = null; camera.position.set(f.p[0], f.floor + EYE, f.p[2]); drawFloors(); } else enterWalk('walk', f); }
  const poseNow = () => (walking() ? { p: camera.position.toArray(), yaw: walk.yaw, pitch: walk.pitch, floor: walk.floor } : null);
  function leaveWalk() {
    if (!walk) return;
    const w = walk; walk = null; ring.visible = false;
    if (w.mode === 'fly') { choose(null); sessionStorage.removeItem('forge-fly'); }
    if (w.mode === 'fly') {                               // (the orbit camera takes over from where the fly camera is)
      controls.target.copy(w.cur.pivot);
    } else { camera.fov = w.saved.fov; camera.updateProjectionMatrix(); camera.position.copy(w.saved.p); controls.target.copy(w.saved.t); camera.lookAt(w.saved.t); }
    camera.up.set(0, 1, 0);
    controls.enabled = true;
    showRoof(); setHelp(); markZones(); onWalk(false);
  }

  // leaving Walk (Esc) goes to Fly, looking down at where you stood (from behind you, the way you faced)
  function walkToFly() {
    const eye = camera.position.clone(), ahead = new V3(); camera.getWorldDirection(ahead); ahead.y = 0;
    if (ahead.lengthSq() < 1e-6) ahead.set(0, 0, -1);
    ahead.normalize();
    leaveWalk();
    controls.target.set(eye.x + ahead.x * 2, eye.y - 1.6, eye.z + ahead.z * 2);
    camera.position.copy(controls.target).addScaledVector(ahead, -6).add(new V3(0, 6, 0));
    enterFly();
  }

  // FLY: the city-builder camera. It looks at a pivot on the floor of the top storey shown, from `dist` away, turned
  // `yaw` about it and tilted `pitch` above the horizon; keys and the mouse move the targets, the camera eases to them.
  function enterFly() {
    const t = controls.target.clone(), off = camera.position.clone().sub(t);
    const dist = Math.max(2, off.length()), yaw = Math.atan2(off.x, off.z), pitch = Math.min(1.45, Math.max(0.12, Math.asin(off.y / dist)));
    const cur = { pivot: new V3(t.x, floorOf(topShown()), t.z), yaw, pitch, dist };
    walk = { mode: 'fly', keys: new Set(), cur, want: { pivot: cur.pivot.clone(), yaw, pitch, dist }, drag: null };
    sessionStorage.setItem('forge-fly', model?.path || '');
    controls.enabled = false;
    showRoof(); setHelp(); markZones(); onWalk(true, true);
  }
  function setPivotFloor() { if (walk?.mode === 'fly') walk.want.pivot.y = floorOf(topShown()); }
  const flyGround = (clientX, clientY) => {               // the point on the pivot's floor under the cursor
    pointer({ clientX, clientY });
    return ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), -walk.cur.pivot.y), new V3());
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (walk?.mode !== 'fly') return;
    if (e.button === 0 && editing() && pick(e)) return;   // (a piece: the piece tools have it)
    const kind = e.button === 2 ? 'turn' : e.button === 1 || e.button === 0 ? 'pan' : null;
    if (!kind) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    walk.drag = { kind, x: e.clientX, y: e.clientY, ground: kind === 'pan' ? flyGround(e.clientX, e.clientY) : null };
  });
  canvas.addEventListener('pointermove', (e) => {
    const d = walk?.drag; if (!d || drag) return;
    if (d.kind === 'turn') {
      walk.want.yaw -= (e.clientX - d.x) * 0.006;
      walk.want.pitch = Math.min(1.45, Math.max(0.12, walk.want.pitch + (e.clientY - d.y) * 0.004));
    } else if (d.ground) {                                 // (grab the floor: the point under the cursor stays under it)
      const now = flyGround(e.clientX, e.clientY);
      if (now) { walk.want.pivot.x += d.ground.x - now.x; walk.want.pivot.z += d.ground.z - now.z; walk.cur.pivot.x += d.ground.x - now.x; walk.cur.pivot.z += d.ground.z - now.z; }
    }
    d.x = e.clientX; d.y = e.clientY;
  });
  addEventListener('pointerup', () => { if (walk?.drag) walk.drag = null; });
  canvas.addEventListener('contextmenu', (e) => { if (walk?.mode === 'fly') e.preventDefault(); });
  canvas.addEventListener('wheel', (e) => {
    if (walk?.mode !== 'fly') return;
    e.preventDefault();
    if (drag) { if (!drag.lead.userData.door) { turnAll(sel, e.deltaY > 0 ? 1 : -1); updateHelpers(); drag.moved = true; } return; }   // (the wheel while dragging turns; saved on letting go)
    const f = Math.exp(Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 160) * 0.0045), w = walk.want;
    const nd = Math.min(90, Math.max(1.2, w.dist * f)), at = flyGround(e.clientX, e.clientY);
    if (at && nd < w.dist) w.pivot.lerp(new V3(at.x, w.pivot.y, at.z), 1 - nd / w.dist);   // (zoom in towards the cursor)
    w.dist = nd;
  }, { passive: false });

  $('#walk').addEventListener('click', () => { if (!walking()) goInside(0); });
  $('#above').addEventListener('click', () => leaveWalk());
  $('#fly').addEventListener('click', () => { if (walking()) walkToFly(); else if (walk) leaveWalk(); else enterWalk('fly'); });
  // INSIDE you drag to look round, and click a place on the floor to walk there (a ring shows where)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 40), new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0.9, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 999; ring.visible = false; ring.raycast = () => {}; scene.add(ring);
  let look = null;                                        // { x, y, far }: the finger or mouse that is down
  const spotUnder = (e) => { pointer(e); const o = ray.ray.origin.clone(), d = ray.ray.direction.clone(), h = rayFirst(walk.meshes, o, d, 40); if (h === Infinity) return null; const p = o.addScaledVector(d, h), flat = Math.abs(p.y - walk.floor) < 0.35; if (!flat) { p.x -= d.x * 0.8; p.z -= d.z * 0.8; } return { p, flat }; };
  canvas.addEventListener('pointerdown', (e) => { if (!walking() || e.button) return; look = { x: e.clientX, y: e.clientY, far: 0 }; ring.visible = false; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!walking()) return;
    if (!look) { const s = spotUnder(e); ring.visible = !!s?.flat; if (s?.flat) ring.position.set(s.p.x, s.p.y + 0.02, s.p.z); return; }
    const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.far += Math.abs(dx) + Math.abs(dy);
    walk.yaw += dx * 0.0038; walk.pitch = Math.max(-1.3, Math.min(1.3, walk.pitch + dy * 0.0038));
  });
  canvas.addEventListener('pointerleave', () => { ring.visible = false; });
  canvas.addEventListener('pointerup', (e) => { const l = look; look = null; if (!walking() || !l || l.far > 6) return; const s = spotUnder(e); if (s) walk.go = { x: s.p.x, z: s.p.z, stuck: 0 }; });
  canvas.addEventListener('pointercancel', () => { look = null; });
  canvas.addEventListener('wheel', (e) => { if (!walking()) return; e.preventDefault(); camera.fov = Math.min(80, Math.max(30, camera.fov + Math.sign(e.deltaY) * 3)); camera.updateProjectionMatrix(); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (!walk || typing(e)) return;
    if (e.key === 'Escape') {
      if (walk?.mode === 'fly') leaveWalk();
      else leaveWalk();
      return;
    }
    if (e.ctrlKey || e.metaKey) return;
    walk.keys.add(e.code);
    if (/^(Key[WASDQERF]|Arrow)/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => { walk?.keys.delete(e.code); });
  addEventListener('blur', () => walk?.keys.clear());

  // a step from p by (dx, dz) is blocked if a wall or a piece is within reach at knee or chest height
  const DOWN = new V3(0, -1, 0);
  const blocked = (p, dx, dz) => {
    const n = Math.hypot(dx, dz); if (!n) return false;
    const x = p.x + dx, z = p.z + dz;
    if (x < walk.min.x || x > walk.max.x || z < walk.min.z || z > walk.max.z) return true;
    const dir = new V3(dx / n, 0, dz / n);
    for (const h of [KNEE, 1.1]) {                        // (knee height clears a step or two of a staircase)
      const o = new V3(p.x, walk.floor + h, p.z);
      if (rayAny(walk.meshes, o, dir, RADIUS + n)) return true;
      ray.set(o, dir); ray.far = RADIUS + n;
      if (ray.intersectObjects(walk.doorMeshes, false).length) { ray.far = Infinity; return true; }
    }
    ray.far = Infinity;
    return false;
  };
  // DOORS: each swings open (95 degrees, away from you) while you are within a metre of it, and shuts behind you
  function swing(dt) {
    const p = camera.position;
    for (const d of doors) {
      if (d.slide) { slide(d, dt); continue; }
      const dist = Math.hypot(p.x - d.centre.x, p.z - d.centre.z);
      const want = walking() && dist < 1.15 && Math.abs(p.y - 1.6 - d.centre.y + 1.1) < 1.6 ? 1 : 0;
      if (want && d.angle < 0.02) {                                           // which way: away from you
        const local = d.node.parent.worldToLocal(p.clone()).sub(d.node.position).applyQuaternion(d.base.clone().invert());
        d.sign = (local.z > 0 ? 1 : -1) * (d.span >= 0 ? 1 : -1);
      }
      d.target = want;
      const step = Math.sign(d.target - d.angle) * Math.min(Math.abs(d.target - d.angle), dt * 2.2);
      if (!step) continue;
      d.angle += step;
      d.node.quaternion.copy(d.base).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), d.sign * d.angle * 1.66));
      d.node.updateMatrixWorld(true);
    }
  }
  function slide(d, dt) {
    const p = camera.position, dist = Math.hypot(p.x - d.centre.x, p.z - d.centre.z);
    d.target = walking() && dist < d.slide.near && Math.abs(p.y - 1.6 - d.centre.y + 1.5) < 2 ? 1 : 0;
    const step = Math.sign(d.target - d.angle) * Math.min(Math.abs(d.target - d.angle), dt * 0.45);
    if (!step) return;
    d.angle += step;
    const t = d.angle < 0.5 ? 2 * d.angle * d.angle : 1 - 2 * (1 - d.angle) ** 2;   // (eased: slow to start and stop)
    const q = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), THREE.MathUtils.degToRad(d.slide.roll) * t);
    const piv = new V3(...d.slide.pivot), off = new V3(...d.slide.by).multiplyScalar(t).add(piv).sub(piv.clone().applyQuaternion(q));
    d.node.quaternion.copy(d.base).multiply(q);
    d.node.position.copy(d.basePos).add(off.applyQuaternion(d.base));
    d.node.updateMatrixWorld(true);
  }
  function tickFly(dt) {
    const k = walk.keys, w = walk.want, c = walk.cur, has = (...codes) => codes.some(x => k.has(x));
    dt = Math.min(dt, 0.05);
    const fast = has('ShiftLeft', 'ShiftRight') ? 3 : 1;
    const f = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0), s = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
    const move = (1.5 + w.dist * 1.6) * fast * dt;         // (faster the further out you are)
    w.pivot.x += (-Math.sin(w.yaw) * f + Math.cos(w.yaw) * s) * move;
    w.pivot.z += (-Math.cos(w.yaw) * f - Math.sin(w.yaw) * s) * move;
    w.yaw += ((has('KeyQ') ? 1 : 0) - (has('KeyE') ? 1 : 0)) * 2.4 * fast * dt;
    w.pitch = Math.min(1.45, Math.max(0.12, w.pitch + ((has('KeyF') ? 1 : 0) - (has('KeyR') ? 1 : 0)) * 1.4 * fast * dt));   // (tilt)
    // ease towards the targets (quick but soft)
    const e = 1 - Math.exp(-dt * 14);
    c.pivot.lerp(w.pivot, e); c.yaw += (w.yaw - c.yaw) * e; c.pitch += (w.pitch - c.pitch) * e; c.dist += (w.dist - c.dist) * e;
    const cp = Math.cos(c.pitch);
    camera.position.set(c.pivot.x + Math.sin(c.yaw) * cp * c.dist, c.pivot.y + Math.sin(c.pitch) * c.dist, c.pivot.z + Math.cos(c.yaw) * cp * c.dist);
    camera.lookAt(c.pivot);
    return true;
  }
  function tick(dt) {
    if (!walk) { if (doors.some(d => d.angle > 0)) swing(dt); return false; }
    if (walk.mode === 'fly') return tickFly(dt);
    const k = walk.keys, f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const s = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    if (f || s) walk.go = null;
    if (walk.go) {                                         // (on the way to the place you clicked: along a wall if one is there, and enough when nothing goes)
      const p = camera.position, gx = walk.go.x - p.x, gz = walk.go.z - p.z, far = Math.hypot(gx, gz), n = Math.min(far, Math.min(3.4, 0.6 + far * 2.2) * Math.min(dt, 0.05)), was = p.clone();
      if (far < 0.08) walk.go = null; else { const dx = gx / far * n, dz = gz / far * n; if (!blocked(p, dx, 0)) p.x += dx; if (!blocked(p, 0, dz)) p.z += dz; walk.go.stuck = Math.hypot(p.x - was.x, p.z - was.z) < n * 0.3 ? walk.go.stuck + dt : 0; if (walk.go.stuck > 0.7) walk.go = null; }
    }
    if (f || s) {
      const speed = (k.has('ShiftLeft') || k.has('ShiftRight') ? 4.5 : 2.2) * Math.min(dt, 0.05) / Math.hypot(f, s);
      const sin = Math.sin(walk.yaw), cos = Math.cos(walk.yaw), p = camera.position;
      const dx = (-sin * f + cos * s) * speed, dz = (-cos * f - sin * s) * speed;
      if (!blocked(p, dx, 0)) p.x += dx;                       // each way on its own, so you slide along walls
      if (!blocked(p, 0, dz)) p.z += dz;
    }
    // follow the floor: up a step (at most STEP) or down any drop, eased a little so stairs feel smooth
    // (the highest of five rays round the feet, so a crack between two pieces never drops you through)
    let ground = null;
    for (const [ox, oz] of [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) {
      const top = walk.floor + STEP, h = rayFirst(walk.meshes, new V3(camera.position.x + ox, top, camera.position.z + oz), DOWN);
      const y = h < Infinity ? top - h : null;
      if (y != null && (ground == null || y > ground)) ground = y;
    }
    if (ground != null) walk.floor += (ground - walk.floor) * Math.min(1, dt * 14);
    camera.position.y = walk.floor + EYE; const on = levels.length > 1 ? storeyOf(walk.floor + 0.5) : 0; if (on !== walk.on) { walk.on = on; drawFloors(); }
    camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
    swing(dt);
    return true;
  }

  return { attach, tick, okNode, owned: () => owned, walking: () => !!walk, inside: walking, goInside, pose: poseNow, leaveWalk, addPiece, floorAt, hasRoom: () => !!root && groups.length > 0, debug: () => ({ walk, sel, shell: shellMeshes.length, avail, levels, roofParts: roofK.filter(p => okNode(p[0])).map(p => [p[0].name, p[1], p[0].userData.when, Math.round(bottom(p[0]) * 100)]) }) };   // (debug: for checking by hand)
}
