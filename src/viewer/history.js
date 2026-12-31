// WHAT A MODEL WAS BEFORE: every earlier version (src/server/history.mjs keeps them), beside how it is now, and one button that puts it back.
import { $, api, dialog, esc, say } from './kit.js';
import { build } from './box.js';
import { keep } from './state.js';
import { pictureNow } from './view.js';
const when = (t) => { const d = new Date(t), today = new Date().toDateString() === d.toDateString(); return `${today ? 'Today' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`; }, q = (m) => `/forge/history?model=${encodeURIComponent(m.path)}`;
const facts = (s) => `${s.triangles.toLocaleString('en-US')} triangles, ${s.size.map(x => x.toFixed(2)).join(' x ')} m`;
export async function showHistory(m, r, name) {
  const { list } = await api(q(m)); if (!list.length) { await dialog(`<h2>${esc(name)} has not changed yet</h2><p>From the first change on, every earlier version is kept here, also after you close Voxel Forge.</p><div class="row"><button value="" class="btn main">Close</button></div>`); return; }
  let text = '', turn = 0; const urls = []; const yes = await dialog(`<h2>Earlier versions of ${esc(name)}</h2><div class="hist"><div class="histList" role="group" aria-label="Which version">${list.map((t, i) => `<button type="button" class="chip" data-at="${t}" aria-pressed="false">${i ? when(t) : `Before the last change (${when(t)})`}</button>`).join('')}</div><figure><div class="pic" id="hThen"></div><figcaption><b>Then</b><small id="hThenSay"></small></figcaption></figure><figure><div class="pic" id="hNow"></div><figcaption><b>Now</b><small>${facts(r.stats)}</small></figcaption></figure></div><p class="bad" id="hBad" hidden></p><div class="row"><button value="" class="btn">Close</button><button value="yes" class="btn main" id="hBack" disabled>Put this one back</button></div>`, { wide: true, ready: async (d) => {
    const pic = async (el, glb) => { const u = URL.createObjectURL(await pictureNow(glb)); el.style.backgroundImage = `url(${u})`; urls.push(u); }, bad = $('#hBad', d), back = $('#hBack', d);
    const pickOne = async (b) => { const my = ++turn; for (const x of d.querySelectorAll('[data-at]')) x.setAttribute('aria-pressed', x === b); back.disabled = true; bad.hidden = true; $('#hThenSay', d).textContent = 'Building'; try { const t = (await api(`${q(m)}&at=${b.dataset.at}`)).text, x = await build(t); if (my !== turn) return; await pic($('#hThen', d), x.glb); if (my !== turn) return; text = t; $('#hThenSay', d).textContent = facts(x.stats); back.disabled = false; } catch (e) { if (my === turn) { $('#hThenSay', d).textContent = ''; $('#hThen', d).style.backgroundImage = ''; bad.textContent = `This version does not build: ${e.message}`; bad.hidden = false; } } };
    d.querySelectorAll('[data-at]').forEach(b => { b.onclick = () => pickOne(b); }); try { await pic($('#hNow', d), r.glb); } catch { /* no picture */ } pickOne($('[data-at]', d));
  } });
  urls.forEach(u => URL.revokeObjectURL(u)); if (yes === 'yes' && text) { await keep(m.path, text); say('The earlier version is back. The one from just now is kept too.'); }
}
