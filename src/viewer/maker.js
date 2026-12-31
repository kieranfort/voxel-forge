// THE BOX WHERE YOU SAY WHAT YOU WANT, and the three ways it gets made (state.js WAYS). Whatever comes back is built in the locked box before it is kept.
import guide from '../../docs/MODEL_GUIDE.md?raw';
import { build } from './box.js';
import { $, api, ask, copyText, dialog, esc, fillIcons, icon, number, say } from './kit.js';
import { WAYS, keep, library, provider, ready, save, state } from './state.js';
import { improve } from './look.js';
import { sidesOf } from './view.js';
import { partsIn, swapPart } from '../core/named.js';
import { styleWords } from '../core/style.js';
import { KINDS, cleanCard, readCard, slug, writeCard } from '../core/card.js';

const EXAMPLES = ['A red sports car', 'A small bakery with a striped awning', 'A wooden rowing boat', 'A lighthouse on a rock'];
const earlier = new Map();                                  // path -> earlier texts, for Undo
export const canUndo = (path) => !!earlier.get(path)?.length;
export async function undo(path) { const t = earlier.get(path)?.pop(); if (t) { await keep(path, t); say('The last change is undone.'); } }

const request = (text, base, part) => (part ? `Here is a model:\n\n\`\`\`js\n${writeCard(base.card, base.code)}\`\`\`\n\nChange only its part "${part}" like this: ${text}\n\nEverything outside v.part('${part}', ...) stays as it is, so use nothing that is not in the file already. It must still touch the parts beside it. Answer with the whole new v.part('${part}', () => { ... }); block, in one \`\`\`js block.` : base ? `Here is a model:\n\n\`\`\`js\n${writeCard(base.card, base.code)}\`\`\`\n\nChange it like this: ${text}\n\nAnswer with the whole new file.` : `Make this model: ${text}${state.styled ? styleWords(state.style) : ''}`);
// an answer -> the model file in it
export function codeIn(answer) {
  const blocks = [...String(answer).matchAll(/```(?:js|javascript|mjs)?[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]).filter(b => /export\s+default/.test(b));
  const code = blocks.at(-1) || (/export\s+default/.test(answer) ? String(answer).replace(/^[\s\S]*?(?=\/\*\s*voxel-forge|import\s|export\s+default|const\s)/, '').replace(/```[\s\S]*$/, '') : ''); if (!code.trim()) throw new Error('There is no model in that answer. It has to hold the whole file, with "export default" in it.'); return code;
}
// what is taken from an answer: the whole file, or only the block of the part that was to be changed
const taking = (base, part) => (answer) => { if (!part) return codeIn(answer); const blocks = [...String(answer).matchAll(/```(?:js|javascript|mjs)?[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]); return swapPart(base.code, part, blocks.reverse().find(b => partsIn(b).some(p => p.name === part)) || String(answer)); };
// built in the locked box, every version of it (the first MANY), and looked over -> { text, glb, faults, name }
const MANY = 6;
async function trial(text) {
  const r = await build(text); for (const v of r.about.variants.slice(1, MANY)) { try { await build(text, v.id); } catch (e) { throw new Error(`The version "${v.label || v.id}" does not build: ${e.message}`); } }
  return { text, glb: r.glb, faults: r.stats.faults, name: r.about.name };
}
// a model that works is kept: a new one, or the same one changed. -> its path
async function put(t, wish, base, about) {
  const { card, code } = readCard(t.text), name = card && card.name !== 'Model' ? card.name : t.name || wish.slice(0, 40);
  const c = cleanCard({ ...(base?.card || {}), ...(card || {}), name, by: base?.path.startsWith('mine/') ? base.card.by : '', made: new Date().toISOString().slice(0, 10), ...(about ? { ai: about } : {}), ...(base?.path.startsWith('community/') ? { from: `${base.card.name}${base.card.by ? ` by ${base.card.by}` : ''}` } : {}), license: '' });
  const own = base?.path.startsWith('mine/'), path = await keep(own ? base.path : `mine/${slug(name)}`, writeCard(c, code), !own); if (own) before(path, base.text);
  location.hash = `#${path}`; return { path, name, own };
}
const before = (path, text) => { if (!earlier.has(path)) earlier.set(path, []); earlier.get(path).push(text); };
const nowAt = (path) => library.find(m => m.path === path)?.text;
async function finish(text, wish, base, about) { const t = await trial(text), p = await put(t, wish, base, about); say(p.own ? 'Changed.' : `${p.name} is in your models.`); return t; }

// 1. WITH A KEY: the answer streams in; what doesn't build goes back to the AI with the reason, twice at most. Then, if they want that, it looks at it (look.js)
let job = null;
function card(text) { let el = $('#job'); if (!el) { el = document.createElement('div'); el.id = 'job'; el.setAttribute('role', 'status'); el.innerHTML = '<span class="spin"></span><div><b></b><small></small></div><button type="button" class="btn small">Stop</button>'; document.body.append(el); $('button', el).onclick = () => job?.abort(); } $('b', el).textContent = text; return el; }
async function withKey(wish, base, picture, part) {
  const codeOf = taking(base, part);
  if (job) { say('One model at a time: the last one is still being made.'); return false; } if (!ready()) { location.hash = '#/settings'; say('Add your key first.'); return false; }
  job = new AbortController(); const stop = job.signal, first = { role: 'user', text: request(wish, base, part), picture }, talk = [first], t0 = Date.now(), el = card('Asking the AI'); let model = '', n = 0, there = null; const clock = setInterval(() => { $('small', el).textContent = `${Math.round((Date.now() - t0) / 1000)} seconds${n ? `, ${number(n)} letters written` : ''}`; }, 500);
  const ask = async (messages, words) => {
    let all = '', done = false; n = 0; const r = await fetch('/forge/ai/make', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages }), signal: stop });
    if (!r.headers.get('content-type')?.includes('ndjson')) throw new Error((await r.json()).error || 'The AI could not be asked.');
    const read = r.body.getReader(), dec = new TextDecoder(); let rest = '';
    for (;;) { const { value, done: end } = await read.read(); if (end) break; rest += dec.decode(value, { stream: true }); const lines = rest.split('\n'); rest = lines.pop(); for (const l of lines) { if (!l) continue; const m = JSON.parse(l); if (m.error) throw new Error(m.error); if (m.on) model = m.on; if (m.end) done = true; if (m.t) { all += m.t; n = all.length; card(words); } } }
    if (!done) throw new Error('The connection to the AI broke off. Try again.'); return all;
  };
  try {
    let t = null;
    for (let round = 0; !t; round++) {
      const all = await ask(talk, round ? 'Repairing the model' : 'Writing the model'); let why; n = 0; card('Building the model'); try { t = await trial(codeOf(all)); stop.throwIfAborted(); break; } catch (e) { if (stop.aborted) throw e; why = e.message; }
      if (round >= 2) throw new Error(`It did not work after three tries: ${why}`); talk.push({ role: 'assistant', text: all }, { role: 'user', text: `That did not build: ${why}\n\nAnswer with the whole corrected ${part ? 'part' : 'file'}.` });
    }
    there = await put(t, wish, base, model); if (!state.ai.look) { say(there.own ? 'Changed.' : `${there.name} is in your models.`); return true; }
    let mine = nowAt(there.path); const same = () => { stop.throwIfAborted(); if (nowAt(there.path) !== mine) throw new Error('you changed it meanwhile, so it was left alone'); };
    const swap = async (text) => { same(); await keep(there.path, text); mine = nowAt(there.path); };
    const r = await improve({ first: t, wish, start: [first], trial, codeIn: codeOf, picture: sidesOf, ask: (m, k) => ask(m, k ? 'Looking once more' : 'Looking for mistakes'),
      tell: (what) => { n = 0; card(what === 'look' ? 'The AI looks at the model' : 'Building the better one'); same(); },
      take: async (x) => { const { card: was } = readCard(mine), old = mine; await swap(writeCard(was, readCard(x.text).code)); before(there.path, old); },
      back: async () => { const old = earlier.get(there.path)?.pop(); if (old) await swap(old); } });
    say(r.kept ? `${there.name} is ready. The AI looked at it and made it better.` : r.why === 'good' ? `${there.name} is ready. The AI looked at it and found nothing wrong.` : `${there.name} is ready. The AI tried to better it, but the first one was better, so that one stays.`); return true;
  } catch (e) {
    if (there) { say(stop.aborted ? `Stopped. ${there.name} stays as it is.` : `${there.name} is in your models, but the AI could not check it: ${e.message}`, { bad: !stop.aborted }); return true; }
    if (!stop.aborted) say(e.message, { bad: true }); else say('Stopped.'); return false;
  } finally { clearInterval(clock); el.remove(); job = null; }
}
// 2. WITH ANY CHAT
async function withChat(wish, base, part) {
  let done = false; await dialog(`<h2>Make it in any AI chat</h2><ol class="steps"><li><p>Copy this text and send it in your chat. It explains to the AI how models are written.</p><button type="button" class="btn main" id="cGet" data-icon="copy"><span>Copy the text</span></button></li>
    <li><label for="cPut">Copy the whole answer and paste it here.</label><textarea id="cPut" rows="8" spellcheck="false"></textarea><p class="bad" id="cBad" hidden></p></li></ol><div class="row"><button value="" class="btn">Cancel</button><button type="button" id="cGo" class="btn main" disabled>Build it</button></div>`, { wide: true, ready: (d) => {
    const put = $('#cPut', d), go = $('#cGo', d), bad = $('#cBad', d), text = `${guide}\n\n---\n\n${request(wish, base, part)}\n`;
    $('#cGet', d).onclick = async (e) => { const b = $('span', e.currentTarget); if (await copyText(text)) b.textContent = 'Copied'; else { put.value = text; put.select(); b.textContent = 'Copy it from the box below'; } };
    put.oninput = () => { go.disabled = !put.value.trim(); bad.hidden = true; };
    go.onclick = async () => { go.disabled = true; go.textContent = 'Building'; try { await finish(taking(base, part)(put.value), wish, base, ''); done = true; d.close(''); } catch (e) { bad.textContent = `${e.message} Send this to the chat and paste its new answer.`; bad.hidden = false; } go.disabled = false; go.textContent = 'Build it'; };
  } }); return done;
}
// 3. WITH AN AI APP: a line in requests.md, which the app reads (AGENTS.md, CLAUDE.md)
async function withApp(wish, model, part) {
  if (!model && state.styled) wish += styleWords(state.style).replace(/\s+/g, ' ');
  if (part) wish = `only the part "${part}": ${wish}`;
  try { await api('/forge/requests', { model: model || null, text: wish }); } catch (e) { say(e.message, { bad: true }); return false; } dispatchEvent(new Event('forge-requests'));
  await dialog(`<h2>It is on your list</h2><p>Open your AI app in the Voxel Forge folder and say:</p><p class="saythis">do the model requests</p><p>The model shows up here by itself once the app has made it.</p><div class="row"><button type="button" class="btn" id="aCopy">Copy the words</button><button value="" class="btn main">Done</button></div>`, { ready: (d) => { $('#aCopy', d).onclick = async (e) => { const b = e.currentTarget; b.textContent = await copyText('do the model requests') ? 'Copied' : 'Copy it by hand'; }; } }); return true;
}
export async function chooseWay() {
  const r = await dialog(`<h2>Which AI should make your models?</h2><p>You can change this any time in Settings.</p><div class="ways">${WAYS.map(w => `<button value="${w.id}" class="way">${icon(w.icon)}<span><b>${w.name}</b><small>${w.text}</small></span></button>`).join('')}</div>`, { wide: true });
  if (r) { await save('/forge/ai', { way: r }); } return r;
}

const small = (file) => new Promise((ok, bad) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { const k = Math.min(1, 1024 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.85)); }; i.onerror = () => bad(new Error('That picture could not be read.')); i.src = u; });
// base() = the model it is about (none: a new one)
export function maker(el, { base = () => null, big = false } = {}) {
  let picture = null; const eg = EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)];
  el.innerHTML = `<form class="maker${big ? ' big' : ''}"><textarea rows="${big ? 2 : 3}" aria-label="${big ? 'What do you want to make?' : 'What should change?'}" placeholder="${big ? esc(eg) : 'Say what should change'}"></textarea>
    <label class="only" hidden><span>Change</span><select></select></label>
    <div class="mrow"><button type="button" class="btn small wayBtn"></button><button type="button" class="btn small pic" data-icon="image"><span>Add a picture</span></button><input type="file" accept="image/png,image/jpeg,image/webp" hidden><button class="btn main go" data-icon="spark"><span>${big ? 'Make it' : 'Change it'}</span></button></div><label class="tick look"><input type="checkbox"><span>The AI checks its work (up to 2 more requests)</span></label>${big ? '<label class="tick inStyle" hidden><input type="checkbox"><span></span></label>' : ''}</form>${big ? `<div class="egs">${EXAMPLES.map(x => `<button type="button" class="chip">${esc(x)}</button>`).join('')}</div>` : ''}`; fillIcons(el);
  el.querySelectorAll('.egs button').forEach(b => { b.onclick = () => { t.value = b.textContent; show(); t.focus(); }; });
  const form = $('form', el), t = $('textarea', el), go = $('.go', el), pic = $('.pic', el), file = $('input[type=file]', el), look = $('.look', el), tick = $('input', look), only = $('.only', el), which = $('select', only); let had = ''; const mine = $('.inStyle', el); if (mine) $('input', mine).onchange = (e) => { state.styled = e.target.checked; };
  tick.onchange = async () => { try { await save('/forge/ai', { look: tick.checked }); } catch (e) { say(e.message, { bad: true }); show(); } };
  // (a model of the collection is made of several files, so only an app that sees them all can change it)
  const own = () => { const b = base(); return !b || b.text != null; };
  const parts = () => { const b = base(), list = b?.text != null && !b.file ? partsIn(b.code).map(p => p.name) : [], key = JSON.stringify([b?.path, list]); if (key === had) return; const was = JSON.parse(had || '[]')[0] === b?.path ? which.value : ''; had = key; which.innerHTML = `<option value="">The whole model</option>${list.map(n => `<option value="${esc(n)}">Only: ${esc(n)}</option>`).join('')}`; which.value = list.includes(was) ? was : ''; only.hidden = !list.length; };
  const show = () => { parts(); if (mine) { mine.hidden = !state.style; if (state.style) { state.styled ??= true; $('input', mine).checked = state.styled; $('span', mine).textContent = `In your style${state.style.from ? ` (from ${state.style.from})` : ''}`; } else state.styled = undefined; } const w = own() ? WAYS.find(x => x.id === state.ai.way) : WAYS[0]; $('.wayBtn', el).innerHTML = `${icon(w?.icon || 'gear')}<span>${w ? (w.id === 'key' ? esc(provider().name.replace(/ \(.*/, '')) : w.name) : 'Choose an AI'}</span>`; $('.wayBtn', el).disabled = !own(); pic.hidden = look.hidden = w?.id !== 'key'; tick.checked = !!state.ai.look; go.disabled = !t.value.trim(); $('span', pic).textContent = picture ? 'Take the picture off' : 'Add a picture'; };
  $('.wayBtn', el).onclick = async () => { await chooseWay(); show(); };
  pic.onclick = () => { if (picture) { picture = null; show(); } else file.click(); }; file.onchange = async () => { try { if (file.files[0]) picture = await small(file.files[0]); } catch (e) { say(e.message, { bad: true }); } file.value = ''; show(); };
  t.oninput = show; t.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!go.disabled) form.requestSubmit(); } };
  form.onsubmit = async (e) => {
    e.preventDefault(); const wish = t.value.trim(), b = base(); if (!wish) return; let way = own() ? state.ai.way : 'app'; if (!way) { way = await chooseWay(); show(); } if (!way) return;
    go.disabled = true; const part = only.hidden ? '' : which.value, ok = way === 'key' ? await withKey(wish, b, picture, part) : way === 'chat' ? await withChat(wish, b, part) : await withApp(wish, b?.path, part); if (ok) { t.value = ''; picture = null; } show();
  };
  show(); return { show, focus: () => t.focus(), clear: () => { t.value = ''; show(); }, fill: (text) => { t.value = text; show(); t.focus(); } };
}
