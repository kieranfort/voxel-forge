// THE PAGE: which screen is open, the gallery, and the panel beside a model. The 3D is view.js, making models maker.js, others' models community.js.
//   #                    the gallery             #/in/vehicles          one category
//   #cars/metro_sedan    a model                 #cars/metro_sedan@red  one version of it
//   #/community          what others shared      #/community/<file>     one of theirs         #/settings
import '@fontsource-variable/rubik/wght.css';
import { $, api, ask, dialog, esc, fillIcons, icon, number, say } from './kit.js';
import { cam, draw, home as firstView, make, models, pictureOf, room, run, setLook, show, shown, sidesOf, spin, thumb } from './view.js';
import { labelOf, paperOf, placeOf, sorted, CATALOG } from './catalog.js';
import { keep, library, loadLibrary, loadState, on, save, state } from './state.js';
import { canUndo, maker, undo } from './maker.js';
import { PAPER, communityModel, communityPage, share } from './community.js';
import { settingsPage } from './settings.js';
import { showHistory } from './history.js';
import { styleOf } from '../core/style.js';
import { showcase } from './showcase.js';
import { closeForms, formNow, keptList, openForms, waitForms } from './forms.js';
import { turning } from './turn.js';
import { writeCard } from '../core/card.js';

const q = (path) => `?model=${encodeURIComponent(path)}`, goodPaper = (m) => m.paper || (m.card && PAPER[m.card.category]) || paperOf(placeOf(m.path).cat);
const everything = () => [...library, ...models.filter(m => m.def && !(m.path.endsWith('_empty') && models.some(x => `${x.path}_empty` === m.path)))];
const byPath = (path) => library.find(m => m.path === path) || models.find(m => m.path === path);
let page = '', words = '', about = null, homeMaker = null, home = { cat: '', y: 0 };

// ---- THE GALLERY: one sheet of coloured paper, a model on each piece
const inRoom = (m) => m.path.startsWith('rooms/');
const shot = (m) => `<a class="shot${inRoom(m) ? ' full' : ''}" href="#${esc(m.path)}" data-path="${esc(m.path)}" style="--paper:${goodPaper(m)}"><img alt=""><i class="turn"></i><span><b>${esc(labelOf(m))}</b></span></a>`;
const seen = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { seen.unobserve(e.target); picture(e.target); } }, { rootMargin: '200px' });
async function picture(a) {
  const m = byPath(a.dataset.path), img = $('img', a); if (!m) return; const have = await pictureOf(m).catch(() => null); if (have) img.src = have.url; if (have && !have.old) return;
  a.classList.add('drawing'); try { const url = await thumb(m); if (img.isConnected) img.src = url; } catch { a.classList.add('none'); if (!have) a.insertAdjacentHTML('afterbegin', icon('cube')); } a.classList.remove('drawing');
}
const pictures = (el) => el.querySelectorAll('.shot[data-path]').forEach(a => seen.observe(a));
const textOf = (m) => { const p = placeOf(m.path); return `${labelOf(m)} ${m.def?.name || ''} ${m.path.replace(/[_/]/g, ' ')} ${p.group} ${CATALOG.find(c => c.id === p.cat)?.name || ''} ${m.card ? `${m.card.about} ${m.card.tags.join(' ')}` : ''}`.toLowerCase(); };
const CAST = /^(cars\/(?!_)|scooters\/.*scooter|outside\/(red|rest|off|condo|apt_red|gas|arc|hotel_b)|street\/(plane|ginkgo|jaca|cherry)|plaza\/(fountain|coffee|grand_fountain)|yard\/(kettle|bike)|arcade\/.*(cabinet|pinball|skee|racer|claw|hoop|cab)|pawn\/.*(guitar|safe|chest))/;
// the line-up under the big box: a few models that turn with the mouse; another few on "Show others"
async function lineUp() {
  const box = $('#cast'), pool = models.filter(m => m.def && CAST.test(m.path)), used = new Set(), pick = []; for (const k of ['cars/', 'outside/', 'cars/']) { const from = pool.filter(m => m.path.startsWith(k) && !used.has(m)), m = from[Math.floor(Math.random() * from.length)]; if (m) { used.add(m); pick.push(m); } } for (let i = 0; i < 300 && pick.length < Math.min(7, pool.length); i++) { const m = pool[Math.floor(Math.random() * pool.length)], kind = m.path.split('/')[0]; if (used.has(m) || (i < 200 && pick.filter(x => x.path.startsWith(kind)).length > 1)) continue; used.add(m); pick.splice(Math.floor(Math.random() * (pick.length + 1)), 0, m); }
  box.innerHTML = pick.map((m, i) => `<a class="actor" href="#${esc(m.path)}" data-path="${esc(m.path)}" style="--i:${i}" aria-label="${esc(labelOf(m))}"><i class="turn"></i><b>${esc(labelOf(m))}</b></a>`).join('');
  for (const a of box.children) { const m = byPath(a.dataset.path); try { let p = await pictureOf(m); if (!p?.turn) { await thumb(m); p = await pictureOf(m); } if (!a.isConnected) return; const i = new Image(); i.src = p.turn; await i.decode(); $('.turn', a).style.backgroundImage = `url("${p.turn}")`; a.classList.add('there'); } catch { a.remove(); } }
}
function gallery() {
  const el = $('#home'), all = everything(), shelves = sorted(all), few = all.length <= 30, cat = shelves.find(c => c.id === home.cat); if (!cat) home.cat = '';
  if (!homeMaker) {
    el.innerHTML = `<div class="hero"><h1>What do you want to make?</h1><div id="want"></div><div id="cast"></div><button type="button" class="btn small" id="others" data-icon="dice"><span>Show others</span></button></div><div id="waiting"></div><section id="showcase"></section>
      <div class="chips"><label class="find" data-icon="search"><input id="find" type="search" placeholder="Find a model" aria-label="Find a model" autocomplete="off" spellcheck="false"></label><div id="cats"></div><label class="sizes" title="How big the cards are" data-icon="cube"><input type="range" id="cardSize" min="150" max="360" step="10" aria-label="How big the cards are"></label></div><div id="sheets"></div>`; fillIcons(el);
    homeMaker = maker($('#want'), { big: true }); $('#others').onclick = lineUp; lineUp(); waiting(); showcase($('#showcase')); const size = $('#cardSize'); let px = 220; try { px = +localStorage.getItem('forge-card') || 220; } catch { /* none */ } size.value = px; const set = () => { $('#sheets').style.setProperty('--card', `${size.value}px`); try { localStorage.setItem('forge-card', size.value); } catch { /* full */ } }; size.oninput = set; set();
    $('#find').addEventListener('input', (e) => { words = e.target.value.trim().toLowerCase(); gallery(); if (words) $('#content').scrollTop = $('.chips', el).offsetTop; });
    $('#find').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#sheets .shot')?.focus(); if (e.key === 'Escape') { e.target.value = ''; e.target.dispatchEvent(new Event('input')); } });
  } else homeMaker.show();
  $('#cats').innerHTML = `<a class="chip" href="#"${home.cat ? '' : ' aria-current="true"'}>All <small>${all.length}</small></a>${shelves.map(c => `<a class="chip" href="#/in/${c.id}"${c.id === home.cat ? ' aria-current="true"' : ''}>${esc(c.name)} <small>${c.count}</small></a>`).join('')}`;
  const list = words && matching(cat ? cat.groups.flatMap(g => g.models) : all, words);
  $('#sheets').innerHTML = list ? (list.length ? `<div class="sheet">${list.map(shot).join('')}</div>` : '<p class="empty">No model has that name. Ask for it above and it gets made.</p>')
    : cat ? cat.groups.map(g => `${cat.groups.length > 1 ? `<h2 class="group">${esc(g.name)}</h2>` : ''}<div class="sheet">${g.models.map(shot).join('')}</div>`).join('')
      : few ? `<div class="sheet">${shelves.flatMap(c => c.groups.flatMap(g => g.models)).map(shot).join('')}</div>`
        : shelves.map(c => `<div class="shelf"><h2>${esc(c.name)}</h2><a class="btn small" href="#/in/${c.id}">All ${c.count}</a></div><div class="sheet short">${c.groups.flatMap(g => g.models).slice(0, 18).map(shot).join('')}</div>`).join('');
  pictures($('#sheets'));
}
const matching = (list, text) => { const w = text.split(/\s+/).filter(Boolean); return list.filter(m => { const t = textOf(m); return w.every(x => t.includes(x)); }); };
// THE LIBRARY beside a model: the other models of its category, so you go from one to the next without leaving
let shelf = { cat: null, words: '', list: [] };
function libraryPanel(m) {
  const shelves = sorted(everything()), cat = placeOf(m.path).cat, sel = $('#libCat'); if (shelf.at !== m.path && !shelf.list.some(x => x.path === m.path)) { shelf.cat = cat; shelf.words = $('#libFind').value = ''; } shelf.at = m.path;
  const html = `<option value="">All models</option>${shelves.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}`; if (sel.innerHTML !== html) sel.innerHTML = html; if (sel.value !== shelf.cat) sel.value = shelf.cat ?? '';
  const from = shelves.filter(c => !shelf.cat || c.id === shelf.cat).flatMap(c => c.groups.flatMap(g => g.models)), list = shelf.words ? matching(from, shelf.words) : from, key = list.map(x => x.path).join();
  if (shelf.key !== key) { shelf.key = key; shelf.list = list; $('#libList').innerHTML = list.length ? list.map(shot).join('') : '<p class="hint">No model has that name.</p>'; pictures($('#libList')); }
  for (const a of $('#libList').querySelectorAll('.shot')) { const on = a.dataset.path === m.path; if (on) { a.setAttribute('aria-current', 'true'); if (shelf.seen !== m.path) a.scrollIntoView({ block: 'nearest' }); } else a.removeAttribute('aria-current'); } shelf.seen = m.path;
}
$('#libCat').onchange = (e) => { shelf.cat = e.target.value; if (about) libraryPanel(about.m); }; $('#libFind').oninput = (e) => { shelf.words = e.target.value.trim().toLowerCase(); if (about) libraryPanel(about.m); };
// what waits for an AI app to make it (requests.md)
async function waiting() {
  const el = $('#waiting'); if (!el) return; let open = []; try { open = (await api('/forge/requests')).open; } catch { /* no list */ }
  el.innerHTML = open.length ? `<h2>On your list</h2><p>Say "do the model requests" to your AI app in the Voxel Forge folder.</p><ul>${open.map(r => `<li><span>${r.model ? `<b>${esc(byPath(r.model) ? labelOf(byPath(r.model)) : r.model)}:</b> ` : ''}${esc(r.text)}</span><button type="button" class="btn small" data-line="${r.line}">Take off</button></li>`).join('')}</ul>` : '';
  el.onclick = async (e) => { const b = e.target.closest('[data-line]'); if (!b) return; b.disabled = true; try { await api('/forge/requests/remove', { line: +b.dataset.line }); } catch (x) { say(x.message, { bad: true }); } waiting(); };
}
addEventListener('forge-requests', waiting);

// ---- ONE MODEL
const change = maker($('#change'), { base: () => about?.m || null });
async function open(m, variant = '', opts) {
  about = { m }; waitForms(); $('#facts').innerHTML = ''; if (!m.file) libraryPanel(m); $('#lib').hidden = !!m.file; $('#rig').hidden = true; panel(null, variant); let r; try { r = await show(m, variant, opts); } catch { return; } if (!r || about.m !== m) return;
  about.r = r; panel(r); change.show(); openForms(m, { allowed: r.stats.triangles > 0 && !$('#stage').classList.contains('room'), redraw: () => about?.m === m && panel(about.r) }).catch(e => say(e.message, { bad: true }));
}
const cube = (l) => (100 / l.res).toFixed(2).replace(/\.?0+$/, '');
function panel(r) {
  const m = about.m, p = placeOf(m.path), c = m.card, lib = m.text != null, theirs = lib && !!m.file, cat = CATALOG.find(x => x.id === p.cat), bare = models.find(x => x.path === `${m.path}_empty`), full = m.path.endsWith('_empty') && models.find(x => `${x.path}_empty` === m.path);
  $('#back').href = theirs ? '#/community' : !lib && cat ? `#/in/${cat.id}` : '#'; $('#back span').textContent = theirs ? 'Community' : cat?.name || 'Models'; document.title = `${labelOf(m)} | Voxel Forge`;
  const versions = r?.variants.length > 1 ? `<h2>Versions</h2><div class="versions">${r.variants.map(v => `<button type="button" class="chip" data-v="${esc(v.id)}" aria-pressed="${v.id === r.variant.id}">${esc(v.label || v.id)}</button>`).join('')}</div>` : '';
  const canSend = !(m.street && state.edition === 'studio');      // (the studio's street trees go to the game by `npm run street`)
  const off = r ? '' : ' disabled', small = (act, ic, text, cls = '') => `<button type="button" class="btn small${cls}" data-do="${act}" data-icon="${ic}"${r || act === 'code' ? '' : ' disabled'}><span>${text}</span></button>`;
  $('#about').innerHTML = `<h1>${esc(labelOf(m))}</h1>${theirs ? `<p class="by">by ${esc(c.by || 'somebody')}</p>` : ''}${c?.about ? `<p>${esc(c.about)}</p>` : ''}${c?.from ? `<p class="hint">Made from ${esc(c.from)}</p>` : ''}
    ${bare || full ? `<div class="versions"><a class="chip" href="#${esc((full || m).path)}" aria-pressed="${!full}">Furnished</a><a class="chip" href="#${esc((bare || m).path)}" aria-pressed="${!!full}">Empty</a></div>` : ''}${versions}${r ? keptList() : ''}
    ${lib ? `<div class="versions">${small('sides', 'image', 'All sides')}${theirs ? '' : small('share', 'share', 'Share')}${small('code', 'code', theirs ? 'See the code' : 'Edit the code')}${theirs ? '' : small('style', 'looks', 'Use as my style')}${canUndo(m.path) ? small('undo', 'left', 'Undo') : ''}${theirs ? '' : small('history', 'clock', 'History')}${theirs ? '' : small('gone', 'trash', 'Remove', ' danger')}</div>` : ''}`; fillIcons($('#about'));
  $('#acts').innerHTML = `<button type="button" class="btn" data-do="save" data-icon="down"${off}><span>Save .glb</span></button>${theirs ? `<button type="button" class="btn main" data-do="take" data-icon="plus"${off}><span>Add to my models</span></button>` : canSend ? `<button type="button" class="btn main" data-do="send" data-icon="send"${off}><span>Send to game</span></button>` : ''}`; fillIcons($('#acts'));
  $('#model').classList.toggle('theirs', theirs); if (!r) return;
  const s = r.stats, f = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  $('#facts').innerHTML = `<h2>Facts</h2><dl>${f('Size', `${s.size.map(x => x.toFixed(2)).join(' x ')} m`)}${s.cubes ? f('Cubes', number(s.cubes)) : ''}${s.level ? f('One cube', `${cube(s.level)} cm`) : ''}${f('Triangles', number(s.triangles))}${s.pieces > 1 ? f('Pieces', `${s.pieces}, of ${s.kinds} kinds`) : ''}${!lib || !theirs ? f('File', esc(lib ? `library/${m.path}.js` : m.street ? m.file?.slice(1) : `models/${m.path}.js`)) : ''}${c?.license ? f('License', esc(c.license)) : ''}</dl>
    ${s.faults?.length ? `<h2>To look at</h2><ul class="warn">${s.faults.map(w => `<li>${esc(w.text)}</li>`).join('')}</ul>${lib && !theirs ? '<button type="button" class="btn small" data-fix data-icon="spark"><span>Have it fixed</span></button>' : ''}` : ''}${s.warnings?.length ? `<h2>${s.faults?.length ? 'Heavy' : 'To look at'}</h2><ul class="warn">${s.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}`; fillIcons($('#facts'));
}
$('#facts').addEventListener('click', (e) => { if (e.target.closest('[data-fix]') && about?.r) change.fill(`Fix this and leave the rest as it is. ${about.r.stats.faults.map(f => f.tell).join(' ')}`.slice(0, 1150)); });      // (the words go into the box below, to be read and sent)
for (const box of ['#about', '#acts']) $(box).addEventListener('click', async (e) => {
  const v = e.target.closest('[data-v]'); if (v) { const p = about.m.file ? `#/community/${encodeURIComponent(about.m.file)}` : `#${about.m.path}`; about.keep = true; location.hash = v.dataset.v ? `${p}@${v.dataset.v}` : p; return; }
  const b = e.target.closest('[data-do]'); if (!b) return; const { m, r } = about, name = labelOf(m);
  try { await DO[b.dataset.do](m, r, name, b); } catch (x) { say(x.message, { bad: true }); }
});
const busy = async (b, words, fn) => { const s = $('span', b), old = s.textContent; b.disabled = true; s.textContent = words; try { return await fn(); } finally { b.disabled = false; s.textContent = old; } };
// into out/: the collection's own models are exported by the script, the others go as the .glb the box gave
async function exported(m, r) {
  if (!m.text && !m.street) { const x = await api(`/forge/export${q(m.path)}`, {}); if (!x.ok) throw new Error(x.log.trim().split('\n').pop()); return; }
  for (const v of r.variants) { const g = (await make(m, v)).glb, x = await (await fetch(`/forge/made${q(m.path)}&version=${encodeURIComponent(v.id)}&name=${encodeURIComponent(labelOf(m))}&label=${encodeURIComponent(v.label || '')}`, { method: 'POST', body: g })).json(); if (!x.ok) throw new Error(x.error || x.log.trim().split('\n').pop()); }
}
const DO = {
  async send(m, r, name, b) {
    if (!state.game?.ok) { if (await ask('Which game?', 'Say in Settings where your game is, then models can be sent there.', 'Open Settings')) location.hash = '#/settings'; return; }
    if (!await ask(`Send ${name} to the game?`, `${r.variants.length > 1 ? 'Every version is' : 'It is'} copied into ${state.game.sub} in your game. ${state.game.note}`, 'Send it')) return;
    await busy(b, 'Sending', async () => { await exported(m, r); const x = await api(`/forge/bring${q(m.path)}`, {}); if (!x.ok) throw new Error(x.log.trim()); say(`${name} is in your game.`); });
  },
  async save(m, r, name) { const f = formNow(), a = document.createElement('a'), u = URL.createObjectURL(new Blob([f ? f.glb : r.glb], { type: 'model/gltf-binary' })); a.href = u; a.download = `${f ? f.name : `${m.path.split('/').pop()}${r.variant.id ? `_${r.variant.id}` : ''}`}.glb`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); say(`${a.download} is in your downloads.`); },
  async sides(m, r, name) { const u = await sidesOf(r.glb); await dialog(`<h2>${esc(name)} from all sides</h2><img class="allsides" src="${u}" alt="${esc(name)} from the front, right, corner, back, left and above"><p>Give this picture to your AI chat when something should be changed: it sees what you see.</p><div class="row"><button value="" class="btn">Close</button><a class="btn main" href="${u}" download="${esc(m.path.split('/').pop())}-sides.jpg">Save the picture</a></div>`, { wide: true }); },
  async share(m) { await share(m); }, async undo(m) { await undo(m.path); }, async style(m, r, name) { if (state.style && !await ask('Replace your style?', `New models will follow ${name} instead.`, 'Replace it')) return; await save('/forge/settings', { style: styleOf(name, m.code) }); state.styled = true; say(`New models follow ${name} now. You can change the style in Settings.`); }, async history(m, r, name) { await showHistory(m, r, name); },
  async take(m, r, name) { const path = await keep(`community/${m.path.split('/')[1]}`, writeCard(m.card, m.code), true); location.hash = `#${path}`; say(`${name} is in your models.`); },
  async gone(m, r, name) { if (!await ask(`Remove ${name}?`, 'It leaves your models. The file is kept in library/removed, in case you want it back.', 'Remove', { danger: true })) return; await api('/forge/library/remove', { path: m.path }); location.hash = '#'; await loadLibrary(); say(`${name} is removed.`); },
  async code(m) {
    const mine = !m.file; await dialog(`<h2>${esc(labelOf(m))}</h2><textarea id="codeBox" rows="20" spellcheck="false" class="codebox"${mine ? '' : ' readonly'}>${esc(m.code)}</textarea><p class="bad" id="codeBad" hidden></p><div class="row"><button value="" class="btn">Close</button>${mine ? '<button type="button" class="btn main" id="codeGo">Build and keep</button>' : ''}</div>`, { wide: true, ready: (d) => { const go = $('#codeGo', d); if (go) go.onclick = async () => { const t = { ...m, text: writeCard(m.card, $('#codeBox', d).value) }, bad = $('#codeBad', d); go.disabled = true; try { await make(t, { id: '' }); await keep(m.path, t.text); d.close(''); say('Changed.'); } catch (e) { bad.textContent = e.message; bad.hidden = false; } go.disabled = false; }; } });
  },
};

// ---- WHICH SCREEN
async function route() {
  const hash = decodeURIComponent(location.hash.slice(1)), was = page, box = $('#content'); if (was === 'home') home.y = box.scrollTop;
  const cat = hash.match(/^\/in\/(\w+)$/)?.[1], theirs = hash.match(/^\/community\/(models\/[\w-]+\.js)(?:@([\w-]*))?$/); page = !hash || cat ? 'home' : hash === '/settings' ? 'settings' : hash === '/community' ? 'community' : 'model';
  for (const id of ['home', 'community', 'settings']) $(`#${id}`).hidden = page !== id; box.hidden = page === 'model'; $('#model').hidden = page !== 'model';
  document.querySelectorAll('#rail [data-page]').forEach(a => { if (a.dataset.page === page || (page === 'model' && a.dataset.page === (theirs ? 'community' : 'home'))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); run(page === 'model');
  if (page !== 'model') { about = null; closeForms(); document.title = 'Voxel Forge'; }
  if (page === 'home') { const same = home.cat === (cat || ''); home.cat = cat || ''; gallery(); box.scrollTop = same || was !== 'home' ? (same ? home.y : 0) : Math.min(home.y, $('#home .chips').offsetTop); return; }
  if (page === 'settings') { settingsPage($('#settings')); box.scrollTop = 0; return; } if (page === 'community') { box.scrollTop = 0; communityPage($('#community')); return; }
  let m, v; if (theirs) { v = theirs[2]; if (about?.m.file === theirs[1]) m = about.m; else try { m = await communityModel(theirs[1]); } catch (e) { say(e.message, { bad: true }); location.hash = '#/community'; return; } } else { const [p, w] = hash.split('@'); v = w; m = byPath(p); if (!m) { say('That model is not here any more.', { bad: true }); location.hash = '#'; return; } }
  const keeping = about?.m.path === m.path; if (!keeping) change.clear(); const back = !was && camera(); await open(m, v || '', { keep: keeping || !!back, at: back });
}
addEventListener('hashchange', route);
addEventListener('keydown', (e) => { if (e.key === '/' && !e.target.matches?.('input, textarea, select') && !$('dialog[open]')) { const f = $({ home: '#find', community: '#comFind', model: '#libFind' }[page] || '#none'); if (f) { e.preventDefault(); f.focus(); } } });
$('#looks').onclick = (e) => { const b = e.target.closest('[data-look]'); if (!b) return; for (const x of $('#looks').children) x.setAttribute('aria-pressed', x === b); setLook(b.dataset.look); }; $('#spin').onclick = (e) => spin(e.currentTarget.getAttribute('aria-pressed') !== 'true'); $('#again3d').onclick = firstView;
// the cards turn while the mouse is on them; a shared model is built (in the locked box) for that the first time
const theirTurns = new Map();
turning({ sheetOf: async (a) => { if (a.dataset.path) return (await pictureOf(byPath(a.dataset.path)))?.turn; const f = a.dataset.file; if (!f) return null; if (!theirTurns.has(f)) theirTurns.set(f, (async () => { const m = await communityModel(f), { all } = await draw((await make(m, { id: '' })).glb, { turn: true, still: false }); return URL.createObjectURL(all); })()); return theirTurns.get(f); } });

// a model somebody's AI app (or the page itself) changed is shown again as it is now
on((what) => { if (what === 'library') library.filter(m => m.path.startsWith('mine/')).forEach(async (m) => { const p = await pictureOf(m); if (!p || p.old) thumb(m).catch(() => {}); });      // (also drawn when an AI app wrote it: it looks at pictures/mine/<name>.sides.jpg)
  if (what === 'state') { homeMaker?.show(); change.show(); return; } if (page === 'home') gallery(); waiting(); if (page === 'model' && about?.m.text && !about.m.file) { const m = library.find(x => x.path === about.m.path); if (m && m.text !== about.m.text) open(m, about.r?.variant.id || '', { keep: true }); } });
// the camera stays where it was when a model file is saved (the page loads again)
addEventListener('beforeunload', () => { try { if (shown() && page === 'model') sessionStorage.setItem('forge-cam', JSON.stringify({ ...cam.get(), pose: room.pose(), hash: location.hash })); else sessionStorage.removeItem('forge-cam'); } catch { /* full */ } });
const camera = () => { try { const c = JSON.parse(sessionStorage.getItem('forge-cam')); return c?.hash === location.hash && (c.pose || Math.hypot(...c.p.map((a, i) => a - c.t[i])) > 0.01) ? c : null; } catch { return null; } };
// a switch clicked with the mouse gives the keyboard back to the camera; keyboard users still tab to it
$('#stage').addEventListener('pointerup', (e) => { if (e.target.closest('#tools, #show, #dock .btn, #upgPanel') && !e.target.closest('form')) setTimeout(() => { const a = document.activeElement; if (a?.matches('button, input[type=checkbox]')) a.blur(); }, 0); });

fillIcons(); await Promise.all([loadState(), loadLibrary()]).catch(e => say(e.message, { bad: true })); route();
