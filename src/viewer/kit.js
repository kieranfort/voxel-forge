// WHAT EVERY SCREEN USES: finding elements, icons, short messages, dialogs, talking to the local server.
export const $ = (s, from = document) => from.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));

const PATHS = {
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>',
  detail: '<path d="M4 4h7v7H4zM14 4h3v3h-3zM19 4h1.5v1.5H19zM14 9h3v3h-3zM4 14h3v3H4zM9 14h3v3H9zM4 19h1.5v1.5H4z"/>', damage: '<path d="M4 5h16v14H4zM10 5l2.5 4.5-3.5 2 4 3-2 4.5"/>', looks: '<path d="M12 4a8 8 0 1 0 0 16c1.6 0 1.9-1.1 1.4-2.2-.6-1.3.1-2.8 1.8-2.8H18c1.4 0 2-1 2-2.6C20 7.600 16.400 4 12 4z"/><circle cx="8" cy="11" r=".9"/><circle cx="11" cy="7.800" r=".9"/><circle cx="15.200" cy="8.600" r=".9"/>', resize: '<path d="M4 10V4h6M20 14v6h-6M4 4l6.500 6.500M20 20l-6.500-6.500"/>', game: '<path d="M7.500 7.500h9a4.500 4.500 0 0 1 4.400 5.400l-.6 3a2.300 2.300 0 0 1-4 1L14.500 15h-5l-1.800 1.900a2.300 2.300 0 0 1-4-1l-.6-3A4.500 4.500 0 0 1 7.500 7.500zM8.500 10v3M7 11.500h3M15.500 11.500h.01"/>', brush: '<path d="m14.500 4.500 5 5L11 18l-5 1 1-5z"/>', eraser: '<path d="M4.500 14.500 14 5l5.500 5.500L11 19H8zM9 10l5.500 5.500M11 19h9"/>',
  home: '<path d="M4 9V4.5h4.5M20 9V4.5h-4.5M4 15v4.5h4.5M20 15v4.5h-4.5"/><circle cx="12" cy="12" r="2.4"/>', dice: '<path d="M4 7.5h4.5l7 9H20M4 16.5h4.5l2-2.6M13.5 10l2-2.5H20M17.5 5 20 7.5 17.5 10M17.5 14l2.5 2.5-2.5 2.5"/>', next: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>', spark: '<path d="M10 4.5 11.8 10l5.7 2-5.7 2L10 19.5 8.2 14l-5.7-2 5.7-2zM18.5 3.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', down: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', send: '<path d="M4 12h12M11.5 6.5 17 12l-5.5 5.5M20 5v14"/>', share: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 12v7.5h14V12"/>',
  trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7M10.5 10.5v5.5M13.5 10.5v5.5"/>', left: '<path d="M5 5v5h5"/><path d="M5.5 10a7.2 7.2 0 1 1-.3 5"/>', right: '<path d="M19 5v5h-5"/><path d="M18.5 10a7.2 7.2 0 1 0 .3 5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', copy: '<path d="M9 9h10.5v10.5H9zM6 15H4.5V4.5H15V6"/>', plus: '<path d="M12 5v14M5 12h14"/>', image: '<path d="M4 5h16v14H4zM4 16l5-5 4.5 4.5 2.5-2.5 4 4"/><circle cx="15.5" cy="9" r="1.3"/>',
  person: '<circle cx="12" cy="6.5" r="2.7"/><path d="M7 20v-5.5a5 5 0 0 1 10 0V20"/>', moon: '<path d="M19.5 14A8 8 0 0 1 10 4.5a8 8 0 1 0 9.5 9.5z"/>', roof: '<path d="M3.5 12 12 5l8.5 7M6.5 10.5V19h11v-8.5"/>', walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m8 21 3.5-6-1-5.5L7 12M11.5 15l3.5 2 1 4M10.5 9.5 13 8l2 3.5 3 .5"/>',
  fly: '<path d="M12 3v18M3 12h18M9.5 5.5 12 3l2.5 2.5M9.5 18.5 12 21l2.5-2.5M5.5 9.5 3 12l2.5 2.5M18.5 9.5 21 12l-2.5 2.5"/>', code: '<path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5"/>', layers: '<path d="m12 4 8.5 4.5L12 13 3.5 8.5zM3.5 13 12 17.5 20.5 13"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>', people: '<circle cx="8.5" cy="8" r="2.8"/><path d="M3 19v-1.5a5.5 5.5 0 0 1 11 0V19"/><path d="M15.5 5.5a2.8 2.8 0 0 1 0 5M17 13a5.5 5.5 0 0 1 4 5v1"/>',
  key: '<circle cx="8" cy="15.5" r="4"/><path d="m11 12.5 8.5-8.5M16 7.5l3 3"/>', app: '<path d="M3.5 5h17v14h-17zM7 9.5l3 2.5-3 2.5M12.5 15H17"/>', chat: '<path d="M4 5h16v11.5h-9L6.5 20v-3.5H4z"/>', wait: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', folder: '<path d="M3.5 6h6l2 2.5h9V19h-17z"/>', again: '<path d="M19 5v5h-5"/><path d="M18.5 10a7.2 7.2 0 1 0 .3 5"/>',
};
export const icon = (id) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${PATHS[id] || ''}</svg>`;
export const fillIcons = (from = document) => from.querySelectorAll('[data-icon]').forEach(e => { e.insertAdjacentHTML('afterbegin', icon(e.dataset.icon)); e.removeAttribute('data-icon'); });

let timer = 0;
// a short message at the bottom; bad ones stay longer
export function say(text, { bad = false, ms = bad ? 7000 : 3200 } = {}) { const el = $('#toast'); el.textContent = text; el.classList.toggle('bad', bad); el.hidden = false; clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, ms); }

export async function api(url, data, method = data === undefined ? 'GET' : 'POST') {
  let r; try { r = await fetch(url, method === 'GET' ? {} : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data ?? {}) }); } catch { throw new Error('Voxel Forge itself is not running any more. Start it again.'); }
  const out = await r.json().catch(() => ({ error: 'Something went wrong on this computer.' })); if (out.error) throw new Error(out.error); return out;
}
// a dialog made for one question: html inside a form; resolves with what buttons[value] was pressed (null = closed)
export function dialog(html, { wide = false, ready = () => {} } = {}) {
  const d = document.createElement('dialog'); if (wide) d.className = 'wide'; d.innerHTML = `<form method="dialog">${html}</form>`; document.body.append(d); fillIcons(d); ready(d); d.showModal();
  d.addEventListener('click', (e) => { if (e.target === d) d.close(''); });
  return new Promise(ok => d.addEventListener('close', () => { ok(d.returnValue || null); d.remove(); }, { once: true }));
}
export const ask = (title, text, yes, { danger = false, no = 'Cancel' } = {}) => dialog(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button value="" class="btn">${esc(no)}</button><button value="yes" class="btn ${danger ? 'danger' : 'main'}">${esc(yes)}</button></div>`).then(r => r === 'yes');
export async function copyText(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
export const number = (n) => Math.round(n).toLocaleString('en-US');
