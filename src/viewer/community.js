// THE COMMUNITY PAGE: what others shared, from a GitHub project (src/server/community.mjs). A model is looked at in the locked box, and can be put with your own.
import { $, api, dialog, esc, fillIcons, icon, say } from './kit.js';
import { entryOf, state } from './state.js';
import { KINDS, LICENSE, MAX_PICTURE, slug, troubles, writeCard } from '../core/card.js';
import { draw, make } from './view.js';

export const PAPER = { vehicles: '#8fc8ec', buildings: '#f3b98a', nature: '#a6d8a0', home: '#f5b5ad', food: '#f7d272', fantasy: '#c6b3ea', things: '#9ad6cf' };
let got = null, kind = '', words = '';
const pic = (m) => (m.picture ? `/forge/community/picture?file=${encodeURIComponent(m.picture)}` : '');
export async function communityPage(el, find = '', again = false) {
  words = find.trim().toLowerCase(); if (got && !again) return draw2(el);
  if (!got) el.innerHTML = '<p class="empty">Looking at what is there</p>';
  try { got = await api(`/forge/community${again ? '?again=1' : ''}`); draw2(el); } catch (e) { got = null; el.innerHTML = `<div class="empty"><h1>The community can't be opened</h1><p>${esc(e.message)}</p><div class="row"><button class="btn main" type="button">Try again</button><a class="btn" href="#/settings">Settings</a></div></div>`; $('button', el).onclick = () => communityPage(el, find, true); }
}
export const forget = () => { got = null; };
function draw2(el) {
  if (!got.on) { el.innerHTML = `<div class="empty"><h1>No community is connected yet</h1><p>A community is a public project on GitHub that holds everybody's models. Write its name in Settings and its models show up here. Looking and downloading needs no account.</p><div class="row"><a class="btn main" href="#/settings">Open Settings</a></div></div>`; return; }
  const all = got.models, there = KINDS.filter(k => all.some(m => m.category === k.id)); if (kind && !there.some(k => k.id === kind)) kind = '';
  const list = all.filter(m => (!kind || m.category === kind) && words.split(/\s+/).every(w => `${m.name} ${m.by} ${m.about} ${m.tags.join(' ')}`.toLowerCase().includes(w)));
  el.innerHTML = `<div class="phead top"><h1>Community</h1><p>${got.on.kind === 'folder' ? 'This is a trial community in a folder on this computer. Nobody else sees it.' : `Models people shared on GitHub, in ${esc(got.on.repo)}.`}</p>${got.on.kind === 'folder' ? '' : `<a class="btn" href="${esc(got.on.url)}" target="_blank" rel="noreferrer">Open on GitHub</a>`}<button type="button" class="btn" id="again" data-icon="again"><span>Look again</span></button></div>
    <div class="chips"><label class="find" data-icon="search"><input id="comFind" type="search" placeholder="Find a model" aria-label="Find a model" autocomplete="off" spellcheck="false" value="${esc(words)}"></label><button type="button" class="chip" data-kind="" aria-pressed="${!kind}">All ${all.length}</button>${there.map(k => `<button type="button" class="chip" data-kind="${k.id}" aria-pressed="${kind === k.id}" style="--paper:${PAPER[k.id]}">${k.name}</button>`).join('')}</div>
    ${list.length ? `<div class="sheet">${list.map(m => `<a class="shot" href="#/community/${encodeURIComponent(m.file)}" data-file="${esc(m.file)}" style="--paper:${PAPER[m.category]}">${m.picture ? `<img alt="" loading="lazy" src="${pic(m)}">` : icon('cube')}<i class="turn"></i><span><b>${esc(m.name)}</b>${m.by ? `<small>by ${esc(m.by)}</small>` : ''}</span></a>`).join('')}</div>` : `<p class="empty">${all.length ? 'Nothing here matches. Try another word or another category.' : 'Nobody has shared a model yet. Yours could be the first: open one you made and press Share.'}</p>`}`; fillIcons(el);
  const find = $('#comFind', el); find.oninput = () => { words = find.value.trim().toLowerCase(); draw2(el); const f = $('#comFind', el); f.focus(); f.setSelectionRange(f.value.length, f.value.length); };
  el.onclick = (e) => { const c = e.target.closest('[data-kind]'); if (c) { kind = c.dataset.kind; draw2(el); $(`[data-kind="${kind}"]`, el)?.focus(); } if (e.target.closest('#again')) communityPage(el, words, true); };
}
// one shared model, as a thing the 3D view can show
export async function communityModel(file) { const { text } = await api(`/forge/community/model?file=${encodeURIComponent(file)}`), e = entryOf({ path: `community/${file.slice(7, -3)}`, text }); return { ...e, file, paper: PAPER[e.card.category] }; }

// SHARING one of your own: its card, the promise, its picture; then into the folder, or to GitHub
export async function share(m) {
  if (!state.community) { const r = await dialog('<h2>No community is connected yet</h2><p>Write the community you want to share with in Settings first.</p><div class="row"><button value="" class="btn">Cancel</button><button value="go" class="btn main">Open Settings</button></div>'); if (r) location.hash = '#/settings'; return; }
  const c = m.card; let by = c.by; try { by ||= localStorage.getItem('forge-by') || ''; } catch { /* none */ }
  await dialog(`<h2>Share ${esc(c.name)}</h2><div class="shareTop"><img alt="" id="sPic" style="--paper:${PAPER[c.category]}"><div class="fields"><label>Name<input id="sName" maxlength="60" required value="${esc(c.name)}"></label><label>Your name, as everybody will see it<input id="sBy" maxlength="40" required value="${esc(by)}" autocomplete="off"></label></div></div>
    <div class="fields"><label>What is it?<textarea id="sAbout" rows="2" maxlength="240">${esc(c.about)}</textarea></label><label>Category<select id="sKind">${KINDS.map(k => `<option value="${k.id}"${k.id === c.category ? ' selected' : ''}>${k.name}</option>`).join('')}</select></label><label>Words to find it by, with commas<input id="sTags" value="${esc(c.tags.join(', '))}"></label></div>
    <label class="tick long"><input type="checkbox" id="sYes"><span>I made this model, and anybody may use and change it, for money too, if they name me (${LICENSE}).</span></label><p class="bad" id="sBad" hidden></p><div class="row"><button value="" class="btn">Cancel</button><button type="button" class="btn main" id="sGo" disabled>Share it</button></div>`, { wide: true, ready: (d) => {
    const go = $('#sGo', d), bad = $('#sBad', d); let picture = '';
    make(m, { id: '' }).then(async r => { for (const [size, quality] of [[480, 0.8], [400, 0.7], [320, 0.6]]) { const b = await draw(r.glb, { size, quality }); picture = await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); if (picture.length < MAX_PICTURE) break; } $('#sPic', d).src = picture; check(); }).catch(e => { bad.textContent = e.message; bad.hidden = false; });
    const check = () => { go.disabled = !($('#sYes', d).checked && $('#sName', d).value.trim() && $('#sBy', d).value.trim() && picture); }; d.addEventListener('input', check); $('#sKind', d).onchange = (e) => $('#sPic', d).style.setProperty('--paper', PAPER[e.target.value]);
    go.onclick = async () => {
      const by2 = $('#sBy', d).value.trim(); try { localStorage.setItem('forge-by', by2); } catch { /* full */ }
      const text = writeCard({ ...c, name: $('#sName', d).value, by: by2, about: $('#sAbout', d).value, category: $('#sKind', d).value, tags: $('#sTags', d).value.split(','), license: LICENSE }, m.code, picture), wrong = troubles(text); if (wrong.length) { bad.textContent = wrong.join(' '); bad.hidden = false; return; }
      go.disabled = true; try { const r = await api('/forge/community/share', { text }); got = null; d.close(''); if (r.done) say('Shared. It is in the community now.'); else await dialog(`<h2>One last step, on GitHub</h2><p>Your model is ready as a file. GitHub takes it from here; you need a free account there.</p><ol class="steps"><li>Open GitHub with the button below.</li><li>Drag this file onto that page:<br><code>${esc(r.saved)}</code></li><li>Press "Propose changes", then "Create pull request".</li></ol><p>The community's owner looks at it and lets it in.</p><div class="row"><button value="" class="btn">Close</button><a class="btn main" href="${esc(r.open)}" target="_blank" rel="noreferrer">Open GitHub</a></div>`, { wide: true }); } catch (e) { bad.textContent = e.message; bad.hidden = false; go.disabled = false; }
    };
  } });
}
