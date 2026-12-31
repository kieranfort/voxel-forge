// ONE MODEL, MANY FORMS: the pages Detail, Damage, Looks, Size and For games beside a model. What you set is a recipe (core/forms.js); the model itself is never changed, and every number shown is counted from the real thing.
import { $, api, dialog, esc, fillIcons, number, say } from './kit.js';
import { farAs, overlay, pick, put, shown } from './view.js';
import { DAMAGE, PAINTS, anyPaint } from '../core/wear.js';
import { LEVELS } from '../core/simpler.js';
import { helper } from './helper.js';
import { PLAIN, family, isOriginal } from '../core/forms.js';
import { ENGINES } from '../core/gamekit.js';
import { ORIGINS } from '../core/pack.js';

const TABS = [['model', 'cube', 'Model'], ['detail', 'detail', 'Detail'], ['damage', 'damage', 'Damage'], ['looks', 'looks', 'Looks'], ['size', 'resize', 'Size'], ['game', 'game', 'For games']];
const fresh = () => ({ ...structuredClone(PLAIN), levels: LEVELS.map(({ id, name, times, far }) => ({ id, name, times, far })) });
let model = null, tab = 'model', recipe = fresh(), show = 'one', kept = {}, at = 0, hand = null, handColour = '#c9452f', kin = [], kinSeed = 1, kinWays = { sizes: true, colours: true, age: false }, info = null, last = null, table = {}, report = null;
let game = { how: 'balanced', engine: 'three', levels: true, box: 'few', most: 6, each: true, origin: 'ground', points: [] };

// ---- the worker: one job after the other, and only the newest wish of each kind counts
const work = helper(() => { opened = null; }); let opened = null;
const ready = () => (opened ??= (async () => { const r = shown(), cars = model.path.startsWith('cars/') && model.text == null; const o = await work({ do: 'open', glb: r.glb, cube: r.stats.level?.res ? 100 / r.stats.level.res : r.stats.cube || null, seams: cars }); info = o; return o; })().catch(e => { opened = null; throw e; }));
const plain = (r = recipe) => { const { levels, ...q } = r; void levels; return q; }, nameOf = () => model?.def?.name || model?.path.split('/').pop() || 'model', slugOf = () => (model.card?.name || model.path.split('/').pop()).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'model';
const busy = (on) => { $('#info').classList.toggle('working', on); };

// ---- what is on the stage
let wait = 0, turn = 0;
const later = (ms = 140) => { clearTimeout(wait); wait = setTimeout(draw, ms); };
async function draw() {
  clearTimeout(wait); if (!model || !shown()) return; const my = ++turn, m = model, now = () => my === turn && m === model; busy(true);
  try {
    if (isOriginal(recipe) && show === 'one') { last = null; await put([{ glb: shown().glb, name: '' }]); if (now()) { bar(); if (tab !== 'model') { await ready(); if (now()) facts(); } } return; }
    await ready(); if (!now()) return; const form = (r) => work({ do: 'form', recipe: r, name: nameOf() });
    if (show === 'levels' || show === 'far') {
      const list = [{ name: 'Ultra', times: 1, far: 0 }, ...recipe.levels], got = []; for (const l of list) { const f = await form({ ...plain(), times: l.times }); if (!now()) return; got.push({ glb: f.glb, name: l.name }); table[keyOf(l.times)] = f.stats; } last = null; const far = show === 'far'; if (far) farAs(list[3].far * 2.2); await put(got, far ? { lod: list.map(l => l.far) } : {});
    } else if (show === 'before') { const was = await form({}), f = await form(plain()); if (!now()) return; last = f; await put([{ glb: was.glb, name: 'Before' }, { glb: f.glb, name: 'After' }]); }
    else if (show === 'family') { const got = []; for (const k of kin) { const f = await form(k.recipe); if (!now()) return; got.push({ glb: f.glb, name: k.name }); } last = null; await put(got); }
    else { const f = await form(plain()); if (!now()) return; last = f; table[keyOf(recipe.times)] = f.stats; await put([{ glb: f.glb, name: '', size: f.stats.size }]); }
    if (now()) { facts(); bar(); if (tab === 'game') boxes(); }
  } catch (e) { if (now()) say(e.message, { bad: true }); } finally { if (now()) busy(false); }
}
const keyOf = (times) => JSON.stringify([recipe.size, recipe.row, recipe.look, times, times === recipe.times ? recipe.edits.length : 0]);
// the numbers of all four levels (counted one by one, so the page goes on meanwhile)
let counting = 0; async function levelsTable() { const my = ++counting; try { await ready(); for (const l of [{ times: 1 }, ...recipe.levels]) { const k = keyOf(l.times); if (table[k]) continue; const r = await work({ do: 'count', recipe: { ...plain(), times: l.times }, name: nameOf() }); if (my !== counting) return; table[k] = r.stats; facts(); } } catch { /* said by draw */ } }
let boxNo = 0; async function boxes() { const my = ++boxNo; if (tab !== 'game') { overlay(); return; } const want = boxWant(); try { await ready(); const b = want ? (await work({ do: 'boxes', recipe: plain(), want })).boxes : []; if (my === boxNo && tab === 'game') { overlay({ boxes: b, points: game.points }); const n = $('#boxCount'); if (n) n.textContent = b.length ? `${b.length} ${b.length === 1 ? 'box' : 'boxes'}` : ''; } } catch { /* said by draw */ } }
const boxWant = () => (game.box === 'none' ? null : { most: game.box === 'one' ? 1 : game.most, each: game.each && game.box !== 'one' });

// ---- small pieces of the pages
const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(Math.round(n || 0))), size = (b) => (b >= 1e6 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const draws = (s) => `${s.draws} draw call${s.draws === 1 ? '' : 's'}`;
const slide = (key, name, value, { min = 0, max = 100, step = 1, unit = '%', hint = '' } = {}) => `<label class="sl"${hint ? ` title="${esc(hint)}"` : ''}><span>${name}</span><input type="range" data-s="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value}${unit}</output></label>`;
const chips = (key, list, now) => `<div class="versions" role="group">${list.map(([id, name]) => `<button type="button" class="chip" data-c="${key}" data-id="${id}" aria-pressed="${String(id) === String(now)}">${esc(name)}</button>`).join('')}</div>`;
const tick = (key, name, on, hint = '') => `<label class="tick"${hint ? ` title="${esc(hint)}"` : ''}><input type="checkbox" data-t="${key}"${on ? ' checked' : ''}> ${name}</label>`;
const btn = (act, name, ic, more = '') => `<button type="button" class="btn small" data-a="${act}" data-icon="${ic}"${more}><span>${name}</span></button>`;
const pct = (x) => Math.round((x || 0) * 100), L = () => recipe.look, word = (s) => s.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

const PAGES = {
  detail: () => `<h1>Detail levels</h1><p class="hint">Far away nobody sees every cube. A game shows a simpler copy there and runs faster.</p><div id="levels" role="radiogroup" aria-label="Which level you see"></div>
    ${recipe.times > 1 ? `<div class="set"><h2>${esc(levelNow()?.name || 'This level')}</h2>${slide('times', 'How simple', levelNow()?.times || recipe.times, { min: 1.2, max: 8, step: 0.1, unit: 'x', hint: 'How many times bigger each cube is' })}${slide('far', 'Seen from', levelNow()?.far || 0, { min: 5, max: 400, step: 5, unit: ' m', hint: 'From this distance on the game shows it' })}</div>` : ''}
    <div class="versions">${btn('levels', 'Side by side', 'layers', ` aria-pressed="${show === 'levels'}"`)}${btn('far', 'Try the distance', 'person', ` aria-pressed="${show === 'far'}"`)}</div>${show === 'far' ? '<p class="hint">Scroll to walk away. The name on the stage says which level you see.</p>' : ''}
    <div class="set"><h2>Fix it by hand</h2><div class="versions">${btn('take', 'Take away', 'eraser', ` aria-pressed="${hand === 'take'}"`)}${btn('add', 'Add', 'plus', ` aria-pressed="${hand === 'add'}"`)}${btn('paint', 'Paint', 'brush', ` aria-pressed="${hand === 'paint'}"`)}</div>${hand ? `<div class="versions">${hand === 'take' ? '' : `<label class="tick">Colour <input type="color" id="handColour" value="${handColour}"></label>`}${btn('unhand', 'Undo', 'left', edits().length ? '' : ' disabled')}</div><p class="hint">Click a cube. It counts for this level only.</p>` : ''}</div>`,
  damage: () => `<h1>Damage</h1>${chips('damage', DAMAGE.map(d => [d.id, d.name]), damageNow())}<div class="set">${slide('damage', 'Damage', pct(L().damage))}${slide('dirt', 'Dirt', pct(L().dirt))}${slide('rust', 'Rust', pct(L().rust))}${slide('moss', 'Moss', pct(L().moss))}</div>
    <div class="versions">${btn('seed', 'Hit it another way', 'dice')}${btn('before', 'Before and after', 'layers', ` aria-pressed="${show === 'before'}"`)}</div>
    <div class="set"><h2>What it does</h2>${tick('solid', 'Cubes break off', L().solid !== false, 'Off: only scratches, cracks and dirt, the shape stays as it is')}${tick('glass', 'Windows crack and break', L().glass !== false)}${tick('lights', 'Lights go out', L().lights !== false)}</div>
    <div class="set"><h2>Where</h2><select data-w aria-label="Where it is damaged">${[['all', 'Everywhere'], ['top', 'The top'], ['bottom', 'The bottom'], ['front', 'The front'], ['back', 'The back'], ['left', 'The left side'], ['right', 'The right side']].map(([v, n]) => `<option value="${v}"${(L().where || 'all') === v ? ' selected' : ''}>${n}</option>`).join('')}</select>${info?.parts.length ? `<div class="ticks">${info.parts.map(p => `<label class="tick"><input type="checkbox" data-p="${esc(p)}"${!L().parts || L().parts.includes(p) ? ' checked' : ''}> ${esc(p === 'body' ? 'The rest' : word(p))}</label>`).join('')}</div>` : ''}</div>`,
  looks: () => `<h1>Looks</h1><p class="hint">Other colours and weather. The shape stays the same.</p><div class="set"><h2>Colours</h2><div class="paints"><button type="button" class="paint none" data-c="paint" data-id="" aria-pressed="${!L().colours}" title="Its own colours" aria-label="Its own colours"></button>${PAINTS.map(p => `<button type="button" class="paint" data-c="paint" data-id="${p.id}" style="--a:${p.main};--b:${p.second};--c:${p.third}" aria-pressed="${L().colours?.main === p.main}" title="${p.name}" aria-label="${p.name}"></button>`).join('')}</div>
    <div class="versions">${btn('any', 'Surprise me', 'dice')}</div>${L().colours ? `<div class="versions">${[['main', 'Main'], ['second', 'Second'], ['third', 'Third']].map(([k, n]) => `<label class="tick"><input type="color" data-colour="${k}" value="${L().colours[k]}"> ${n}</label>`).join('')}</div>` : ''}</div>
    <div class="set"><h2>Made of</h2>${chips('stuff', [['', 'As it is'], ['wood', 'Wood'], ['stone', 'Stone'], ['metal', 'Metal']], L().stuff || '')}</div>
    <div class="set"><h2>Weather and age</h2>${slide('snow', 'Snow', pct(L().snow))}${slide('moss', 'Moss', pct(L().moss))}${slide('dirt', 'Dirt', pct(L().dirt))}${slide('rust', 'Rust', pct(L().rust))}${slide('fade', 'Faded', pct(L().fade))}</div>
    <div class="set"><h2>Lights</h2>${chips('time', [['', 'As it is'], ['day', 'Off'], ['night', 'On, windows lit']], L().time || '')}</div><div class="versions">${btn('before', 'Before and after', 'layers', ` aria-pressed="${show === 'before'}"`)}</div>`,
  size: () => `<h1>Size and family</h1><p class="hint">Windows, wheels and edges keep their size: only the plain parts between them grow or shrink.</p><div class="set">${slide('x', 'Width', pct(recipe.size.x), { min: 60, max: 200, step: 5 })}${slide('y', 'Height', pct(recipe.size.y), { min: 60, max: 200, step: 5 })}${slide('z', 'Length', pct(recipe.size.z), { min: 60, max: 200, step: 5 })}</div>
    ${info && !info.rows ? '' : `<div class="set"><h2>Build with it</h2><p class="hint">For walls, fences and floors: the pieces join without a seam.</p>${[['x', 'Side by side'], ['y', 'On top'], ['z', 'Behind']].map(([k, n]) => slide(`row.${k}`, n, recipe.row[k], { min: 1, max: 8, unit: '' })).join('')}</div>`}
    <div class="set"><h2>Make a family</h2><p class="hint">Six models that belong together but are not the same.</p><div class="ticks">${tick('kin.sizes', 'Sizes', kinWays.sizes)}${tick('kin.colours', 'Colours', kinWays.colours)}${tick('kin.age', 'Age', kinWays.age)}</div><div class="versions">${btn('kin', kin.length ? 'Another family' : 'Make six', 'dice')}${kin.length ? btn('kinShow', 'Show them', 'layers', ` aria-pressed="${show === 'family'}"`) : ''}</div>
    ${kin.length ? `<ul class="kin">${kin.map((k, i) => `<li><button type="button" class="chip" data-kin="${i}">${esc(k.name)}</button></li>`).join('')}</ul><p class="hint">Press one to go on with it alone.</p><div class="versions">${btn('kinSave', 'Save all six', 'down')}</div>` : ''}</div>`,
  game: () => `<h1>For your game</h1><div class="set"><h2>What matters most</h2>${chips('how', [['best', 'Best looking'], ['balanced', 'Balanced'], ['fast', 'Fastest']], game.how)}<p class="hint">${{ best: 'Every cube as you made it, in a plain .glb that every program opens.', balanced: 'Looks the same. Flat areas become few triangles and the file gets smaller.', fast: 'Bigger cubes, everything in one piece with few surfaces. Parts no longer turn.' }[game.how]}</p></div><div id="gain"></div>
    <div class="set"><h2>Your game is made with</h2><select data-e aria-label="Which engine">${ENGINES.map(e => `<option value="${e.id}"${e.id === game.engine ? ' selected' : ''}>${e.name}</option>`).join('')}</select>${tick('levels', 'With simpler copies for far away', game.levels)}</div>
    <div class="set"><h2>What it bumps into <small id="boxCount"></small></h2>${chips('box', [['none', 'Nothing'], ['one', 'One box'], ['few', 'Several boxes']], game.box)}${game.box === 'few' ? slide('most', each2(), game.most, { min: 2, max: 30, unit: '' }) + tick('each', 'Moving parts get their own', game.each) : ''}</div>
    <div class="set"><h2>Its middle point</h2><select data-o aria-label="Where its middle point is">${ORIGINS.map(o => `<option value="${o.id}"${o.id === game.origin ? ' selected' : ''}>${o.name}</option>`).join('')}</select></div>
    <div class="set"><h2>Places to fasten things</h2><p class="hint">A hand, a door, a lamp: your game finds them by name.</p>${game.points.map((p, i) => `<div class="point"><input data-pn="${i}" value="${esc(p.name)}" aria-label="Name of the place" maxlength="30"><button type="button" class="btn small" data-a="unpoint" data-i="${i}" aria-label="Take ${esc(p.name)} away" data-icon="close"></button></div>`).join('')}<div class="versions">${btn('point', hand === 'point' ? 'Click the model' : 'Add a place', 'plus', ` aria-pressed="${hand === 'point'}"`)}</div></div>
    <button type="button" class="btn main" data-a="game" data-icon="down"><span>Save for your game</span></button>`,
};
const each2 = () => (game.each ? 'Most a part' : 'How many');
const levelNow = () => recipe.levels[at - 1] || null, edits = () => recipe.edits.filter(e => (e.times || 1) === recipe.times);
const damageNow = () => DAMAGE.find(d => Object.entries(d.set).every(([k, v]) => Math.abs((L()[k] || 0) - v) < 0.006))?.id || '';

export function facts() {
  const box = $('#levels'); if (box) {
    const all = [{ name: 'Ultra', times: 1 }, ...recipe.levels], whole = table[keyOf(1)]; box.innerHTML = `<div class="lhead"><span></span><span>Cubes</span><span>Triangles</span><span>File</span></div>${all.map((l, i) => { const s = table[keyOf(l.times)], less = whole && s && i ? Math.round((1 - s.triangles / whole.triangles) * 100) : 0; return `<button type="button" role="radio" data-level="${i}" aria-checked="${i === at && show === 'one'}"><b>${l.name}</b><span>${s ? short(s.cubes) : ''}</span><span>${s ? short(s.triangles) : ''}</span><span>${s ? size(s.bytes) : ''}</span><small>${!s ? 'Counting' : !i ? `As it was made, ${draws(s)}` : `${less > 0 ? `${less}% fewer triangles` : 'Not lighter than Ultra'}, ${draws(s)}`}</small></button>`; }).join('')}`;
  }
  const g = $('#gain'); if (g) { const w = info?.whole; g.innerHTML = report ? `<table><thead><tr><th></th><th>Before</th><th>After</th></tr></thead><tbody>${[['Triangles', number(w.triangles), number(report[0].stats.triangles)], ['Draw calls', w.draws, report[0].stats.draws], ['File', size(w.bytes), size(report[0].bytes)]].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table><p class="hint">Triangles and draw calls are what the graphics card works on. The file is what players download.</p>` : '<p class="hint">Counting</p>'; }
}
function page() {
  const el = $('#forms'), on = tab !== 'model'; for (const id of ['#about', '#facts', '#change']) $(id).hidden = on; $('#info').classList.toggle('formpage', on); el.hidden = !on; $('#tabs').querySelectorAll('[role=tab]').forEach(b => { b.setAttribute('aria-selected', b.dataset.tab === tab); b.tabIndex = b.dataset.tab === tab ? 0 : -1; });
  if (on) { const y = $('#infoTop').scrollTop, f = document.activeElement, was = el.contains(f) && ['c', 'id', 'a', 't', 's'].map(k => (f.dataset[k] != null ? `[data-${k}="${CSS.escape(f.dataset[k])}"]` : '')).join(''); el.innerHTML = PAGES[tab](); fillIcons(el); if (was) $(was, el)?.focus({ preventScroll: true }); $('#infoTop').scrollTop = y; facts(); } if (tab !== 'game') overlay(); $('#stage').classList.toggle('byhand', !!hand); bar();
}
// at the bottom: whether it is still the model as it was, and what to do with a form you like
function bar() {
  const el = $('#formBar'), changed = !isOriginal(recipe), mine = model && !(model.text != null && model.file); el.hidden = tab === 'model' && !changed; if (el.hidden) return;
  el.innerHTML = changed ? `<button type="button" class="btn small" data-a="reset" data-icon="left"><span>Back to the original</span></button>${mine ? '<button type="button" class="btn small" data-a="keep" data-icon="plus"><span>Keep this one</span></button>' : ''}` : '<p class="hint">This is the original. It never changes.</p>'; fillIcons(el);
}
// the forms somebody kept, as chips on the Model page
export function keptList() { const list = kept[model?.path] || []; return list.length ? `<h2>Your versions</h2><div class="versions kept"><button type="button" class="chip" data-kept="-1" aria-pressed="${isOriginal(recipe)}">Original</button>${list.map((k, i) => `<span class="keptOne"><button type="button" class="chip" data-kept="${i}" aria-pressed="${JSON.stringify(k.recipe) === JSON.stringify(recipe)}">${esc(k.name)}</button><button type="button" class="x" data-unkept="${i}" aria-label="Take ${esc(k.name)} off the list" data-icon="close"></button></span>`).join('')}</div>` : ''; }
let again = () => {}; const store = async (list) => { kept = await api('/forge/forms', { path: model.path, list }); };

// ---- opened with every model: allowed = a room or somebody's broken file has no other forms
export async function openForms(m, { allowed = true, redraw = () => {} } = {}) {
  const same = model?.path === m.path && model?.file === m.file; again = redraw; model = m; opened = null; info = null; last = null; table = {}; report = null; hand = null; turn++; waitForms(false); if (!same) { recipe = fresh(); show = 'one'; at = 0; kin = []; game = { ...game, points: [] }; if (!allowed) tab = 'model'; } $('#tabs').hidden = !allowed; if (!allowed) { recipe = fresh(); tab = 'model'; }
  if (!Object.keys(kept).length) kept = await api('/forge/forms').catch(() => ({})); if (model !== m) return; page(); again(); if (tab !== 'model' || !isOriginal(recipe)) refresh();
}
// (until the next model stands there nothing can be set: it would land on the last one)
export const waitForms = (on = true) => { for (const id of ['#tabs', '#forms', '#formBar']) $(id).inert = on; };
export const closeForms = () => { model = null; turn++; };
// what Save .glb saves when a form is on the stage: { glb, name } or null for the model itself
export const formNow = () => (model && last && !isOriginal(recipe) ? { glb: last.glb, name: `${slugOf()}_${[at ? levelNow()?.id : '', damageNow() !== 'clean' && L().damage ? damageNow() || 'damaged' : ''].filter(Boolean).join('_') || 'version'}` } : null);
function refresh(ms) { later(ms ?? 10); if (tab === 'detail') levelsTable(); if (tab === 'game') gain(); if (tab === 'size' && !info) ready().then(() => tab === 'size' && page()).catch(() => {}); }
let gainNo = 0, gainWait = 0; function gain() { report = null; facts(); clearTimeout(gainWait); const my = ++gainNo; gainWait = setTimeout(async () => { try { await ready(); const r = await work({ do: 'game', ...gameJob(), levels: [] }); if (my === gainNo && tab === 'game') { report = r.levels; facts(); } } catch (e) { if (my === gainNo) say(e.message, { bad: true }); } }, 200); }
const gameJob = () => ({ recipe: plain(), name: nameOf(), slug: slugOf(), how: game.how, engine: game.engine, boxes: boxWant(), origin: game.origin, points: game.points, levels: game.levels ? recipe.levels.map(l => ({ times: l.times, from: l.far })) : [] });
const save = (bytes, name, type = 'application/zip') => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([bytes], { type })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); say(`${name} is in your downloads.`); };

const go = (id) => { tab = id; hand = null; if (show === 'levels' || show === 'far') show = 'one'; if (show === 'family' && id !== 'size') show = 'one'; $('#infoTop').scrollTop = 0; page(); again(); refresh(); };
$('#tabs').innerHTML = TABS.map(([id, ic, name]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="false" data-icon="${ic}"><span>${name}</span></button>`).join(''); fillIcons($('#tabs'));
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
$('#tabs').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = (TABS.findIndex(t => t[0] === tab) + d + TABS.length) % TABS.length; go(TABS[i][0]); $(`[data-tab=${TABS[i][0]}]`).focus(); });
const look = (set) => { recipe.look = { ...recipe.look, ...set }; if (show !== 'before') show = 'one'; };
$('#forms').addEventListener('input', (e) => {
  const t = e.target, k = t.dataset.s; if (k) { const v = +t.value; t.nextElementSibling.textContent = `${v}${k.startsWith('row.') ? '' : { times: 'x', far: ' m', most: '' }[k] ?? '%'}`; if (k === 'times') { const l = levelNow(); recipe.edits = recipe.edits.map(x => (x.times === l.times ? { ...x, times: v } : x)); l.times = v; recipe.times = v; show = 'one'; later(); levelsTable(); } else if (k === 'far') { levelNow().far = v; } else if (k === 'most') { game.most = v; boxes(); } else if (k.startsWith('row.')) { recipe.row = { ...recipe.row, [k.slice(4)]: v }; show = 'one'; later(); } else if ('xyz'.includes(k)) { recipe.size = { ...recipe.size, [k]: v / 100 }; show = 'one'; later(); } else { look({ [k]: v / 100 }); later(); document.querySelectorAll('[data-c=damage]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === damageNow())); } return; }
  if (t.dataset.colour) { look({ colours: { ...L().colours, [t.dataset.colour]: t.value } }); later(); } if (t.id === 'handColour') handColour = t.value; if (t.dataset.pn) { game.points[+t.dataset.pn].name = t.value.replace(/[^\w -]/g, '').trim() || 'place'; }
});
$('#forms').addEventListener('change', (e) => {
  const t = e.target, k = t.dataset.t; if (t.dataset.w != null) { look({ where: t.value }); later(0); } if (t.dataset.e != null) { game.engine = t.value; gain(); } if (t.dataset.o != null) { game.origin = t.value; gain(); }
  if (t.dataset.p) { const all = [...document.querySelectorAll('#forms [data-p]')], on = all.filter(x => x.checked).map(x => x.dataset.p); look({ parts: on.length === all.length ? null : on }); later(0); }
  if (k?.startsWith('kin.')) { kinWays[k.slice(4)] = t.checked; return; } if (k === 'levels') { game.levels = t.checked; return; } if (k === 'each') { game.each = t.checked; page(); boxes(); return; } if (k) { look({ [k]: t.checked }); later(0); }
});
const ACT = {
  levels() { show = show === 'levels' ? 'one' : 'levels'; hand = null; page(); later(0); }, far() { show = show === 'far' ? 'one' : 'far'; hand = null; page(); later(0); }, before() { show = show === 'before' ? 'one' : 'before'; page(); later(0); },
  seed() { look({ seed: Math.floor(Math.random() * 9999) + 1 }); later(0); }, any() { const { main, second, third } = anyPaint(Math.floor(Math.random() * 1e6)); look({ colours: { main, second, third } }); page(); later(0); },
  take() { tool('take'); }, add() { tool('add'); }, paint() { tool('paint'); }, point() { tool('point'); }, unhand() { const mine = edits(); if (!mine.length) return; recipe.edits = recipe.edits.filter(x => x !== mine[mine.length - 1]); page(); later(0); },
  unpoint(b) { game.points.splice(+b.dataset.i, 1); page(); boxes(); }, kin() { if (kin.length) kinSeed = Math.floor(Math.random() * 1e5); if (!Object.values(kinWays).some(Boolean)) { say('Pick at least one thing that may differ.'); return; } kin = family(plain(), { seed: kinSeed, ...kinWays }); show = 'family'; page(); later(0); }, kinShow() { show = show === 'family' ? 'one' : 'family'; page(); later(0); },
  async kinSave(b) { b.disabled = true; try { const r = await work({ do: 'many', slug: `${slugOf()}_family`, list: kin.map((k, i) => ({ ...k, file: `${i + 1}_${k.name.toLowerCase().replace(/\W+/g, '_')}` })) }); save(r.zip, `${slugOf()}_family.zip`); } finally { b.disabled = false; } },
  async game(b) { b.disabled = true; try { await ready(); const r = await work({ do: 'game', ...gameJob() }); save(r.zip, `${slugOf()}_for_${game.engine === 'other' ? 'your_game' : game.engine}.zip`); } finally { b.disabled = false; } },
  reset() { recipe = fresh(); at = 0; show = 'one'; hand = null; page(); again(); refresh(); },
  async keep() { const words = [at ? levelNow()?.name.toLowerCase() : '', damageNow() && damageNow() !== 'clean' ? damageNow() : L().damage ? 'damaged' : '', L().snow ? 'winter' : '', PAINTS.find(p => p.main === L().colours?.main)?.name.toLowerCase(), L().stuff].filter(Boolean).join(' ') || 'version', first = words[0].toUpperCase() + words.slice(1);
    let name = ''; const yes = await dialog(`<h2>Keep this version</h2><p>It stays beside the original, and you can open it again from the Model page.</p><input id="keepName" value="${esc(first)}" maxlength="40" aria-label="Name"><div class="row"><button value="" type="submit" class="btn" formnovalidate>Cancel</button><button value="yes" class="btn main">Keep</button></div>`, { ready: (d) => { const i = $('#keepName', d); name = i.value; i.oninput = () => { name = i.value; }; i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); d.close('yes'); } }; setTimeout(() => i.select(), 0); } });
    if (!yes) return; await store([...(kept[model.path] || []), { name: name.trim() || first, recipe }]); again(); say(`${name.trim() || first} is kept.`); },
};
const tool = (t) => { hand = hand === t ? null : t; if (hand && show !== 'one') { show = 'one'; later(0); } page(); };
for (const box of ['#forms', '#formBar']) $(box).addEventListener('click', async (e) => {
  const l = e.target.closest('[data-level]'); if (l) { at = +l.dataset.level; recipe.times = at ? recipe.levels[at - 1].times : 1; show = 'one'; hand = null; page(); later(0); return; }
  const k = e.target.closest('[data-kin]'); if (k) { const { levels } = recipe; recipe = { ...structuredClone(kin[+k.dataset.kin].recipe), levels }; at = 0; show = 'one'; page(); later(0); return; }
  const c = e.target.closest('[data-c]'); if (c) { const v = c.dataset.id; if (c.dataset.c === 'damage') look({ ...DAMAGE.find(d => d.id === v).set }); if (c.dataset.c === 'paint') { const p = PAINTS.find(x => x.id === v); look({ colours: p ? { main: p.main, second: p.second, third: p.third } : null }); } if (c.dataset.c === 'stuff') look({ stuff: v || null }); if (c.dataset.c === 'time') look({ time: v || null }); if (c.dataset.c === 'how') { game.how = v; page(); gain(); return; } if (c.dataset.c === 'box') { game.box = v; page(); boxes(); return; } page(); later(0); return; }
  const b = e.target.closest('[data-a]'); if (b) try { await ACT[b.dataset.a](b); } catch (x) { say(x.message, { bad: true }); }
});
$('#about').addEventListener('click', async (e) => {
  const k = e.target.closest('[data-kept]'), x = e.target.closest('[data-unkept]'); if (x) { await store((kept[model.path] || []).filter((_, i) => i !== +x.dataset.unkept)).catch(q => say(q.message, { bad: true })); again(); return; }
  if (!k) return; const v = kept[model.path]?.[+k.dataset.kept]; recipe = v ? { ...fresh(), ...structuredClone(v.recipe) } : fresh(); at = v ? recipe.levels.findIndex(l => l.times === recipe.times) + 1 : 0; show = 'one'; page(); again(); refresh();
});
// a click on the model (not a drag): the hand tools and the places
let down = null; const view = $('#view'); view.addEventListener('pointerdown', (e) => { down = hand && e.button === 0 ? [e.clientX, e.clientY] : null; }); view.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const p = pick(e); if (!p) return; const cube = (last || !info ? last?.stats.cube : null) || info?.base || 1, { at: inside, on } = p(cube), r1 = (a) => a.map(x => Math.round(x * 100) / 100);
  if (hand === 'point') { game.points.push({ name: `place_${game.points.length + 1}`, at: on.map(x => Math.round(x) / 100) }); hand = null; page(); boxes(); return; } recipe.edits = [...recipe.edits, { op: hand, at: r1(hand === 'add' ? on : inside), times: recipe.times, ...(hand === 'take' ? {} : { c: handColour }) }]; page(); later(0);
});
