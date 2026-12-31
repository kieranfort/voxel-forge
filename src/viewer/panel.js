// THE PIECES PANEL (right of the view, while flying (Fly is the editing mode)): every model in its category (catalog.js) as a small picture and
// its name. Click one to put it in the middle of the view; drag one onto the floor to put it there. Models with
// versions get a small menu for which. Pictures are drawn when their folder is opened and kept in the browser.
import { sorted, labelOf, paperOf, placeOf } from './catalog.js';
export function piecesPanel({ models, $, thumb, onAdd, variantsOf }) {
  const shelves = sorted(models.filter(m => m.def && !m.street && !/^(rooms|outside)\//.test(m.path)));      // (whole buildings don't go inside rooms)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const open = new Set(JSON.parse(localStorage.getItem('forge-popen') || '[]'));
  const fold = (id, depth, head, body) => `<details data-dir="${esc(id)}" ${open.has(id) ? 'open' : ''} style="--depth:${depth}"><summary>${head}</summary>${body}</details>`;
  const html = () => shelves.map(c => fold(c.id, 0, `<i class="swatch" style="--paper:${paperOf(c.id)}"></i>${esc(c.name)}`,
    c.groups.map(g => fold(`${c.id}/${g.name}`, 1, esc(g.name), `<div class="tiles">${g.models.map(tile).join('')}</div>`)).join(''))).join('');
  const tile = (m) => {
    const vs = variantsOf(m.def);
    return `<div class="tile" style="--paper:${paperOf(placeOf(m.path).cat)}" draggable="true" data-path="${esc(m.path)}" title="${esc(m.path)}">
      <img alt="" data-path="${esc(m.path)}"><span>${esc(labelOf(m))}</span>
      ${vs.length > 1 ? `<select>${vs.map((v, i) => `<option value="${i}">${esc(v.label || v.id)}</option>`).join('')}</select>` : ''}</div>`;
  };
  const box = $('#ptree');
  box.innerHTML = html();
  box.addEventListener('toggle', (e) => {
    const d = e.target.closest?.('details'); if (!d) return;
    if (d.open) open.add(d.dataset.dir); else open.delete(d.dataset.dir);
    localStorage.setItem('forge-popen', JSON.stringify([...open]));
  }, true);

  const optsOf = (el) => {
    const m = models.find(x => x.path === el.dataset.path), vs = variantsOf(m.def), sel = el.querySelector('select');
    return { path: m.path, opts: vs[sel ? +sel.value : 0]?.opts || {} };
  };
  box.addEventListener('click', (e) => {
    const t = e.target.closest('.tile'); if (!t || e.target.closest('select')) return;
    const { path, opts } = optsOf(t); onAdd(path, opts);
  });
  box.addEventListener('dragstart', (e) => {
    const t = e.target.closest('.tile'); if (!t) return;
    e.dataTransfer.setData('text/forge-model', JSON.stringify(optsOf(t)));
    e.dataTransfer.effectAllowed = 'copy';
    const img = t.querySelector('img'); if (img?.src) e.dataTransfer.setDragImage(img, 32, 32);
  });

  // pictures: drawn one at a time as their tiles come into view
  const queue = [], seen = new Set(); let busy = false;
  const pump = async () => {
    if (busy) return; busy = true;
    while (queue.length) {
      const img = queue.shift();
      if (!img.isConnected || img.src) continue;
      try { img.src = await thumb(img.dataset.path); } catch { img.classList.add('none'); }
      await new Promise(r => setTimeout(r, 0));
    }
    busy = false;
  };
  const io = new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting && !seen.has(e.target)) { seen.add(e.target); queue.push(e.target); }
    pump();
  }, { root: $('#pieces') });
  box.querySelectorAll('img').forEach(i => io.observe(i));

  // finding: show the tiles whose name or path has the text (and open their folders)
  $('#pfind').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    box.querySelectorAll('.tile').forEach(t => { t.hidden = !!q && !(t.dataset.path + ' ' + t.textContent).toLowerCase().includes(q); });
    box.querySelectorAll('details').forEach(d => {
      const any = [...d.querySelectorAll('.tile')].some(t => !t.hidden);
      d.hidden = !!q && !any;
      if (q && any) d.open = true; else if (!q) d.open = open.has(d.dataset.dir);
    });
  });
}
