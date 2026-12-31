// THE TURNING PICTURES: every model has a sheet of 24 small pictures all the way round it (view.js draw). A card plays its sheet while the mouse is on it, and
// moving the mouse turns it by hand; the line-up on the first page follows the mouse as one.
const TURN = 24, set = (el, f) => { const i = ((Math.floor(f) % TURN) + TURN) % TURN; el.style.backgroundPosition = `${(i % 6) * 20}% ${Math.floor(i / 6) * 100 / 3}%`; };
const still = matchMedia('(prefers-reduced-motion: reduce)');
export function turning({ sheetOf }) {
  let on = null, f = 0, by = 0, last = 0;
  const step = (t) => { if (!on) return; const dt = Math.min(0.1, (t - last) / 1000); last = t; if (!still.matches && performance.now() - by > 180) f += dt * 7; if (on.ready) set(on.turn, f); requestAnimationFrame(step); };
  const leave = () => { if (on) on.card.classList.remove('turned'); on = null; };
  document.addEventListener('pointerover', async (e) => {
    const card = e.target.closest?.('.shot'); if (card === on?.card) return; leave(); if (!card || e.pointerType === 'touch') return;
    const turn = card.querySelector('.turn'); if (!turn) return; const me = on = { card, turn, ready: false }; f = 0; by = 0; last = performance.now(); requestAnimationFrame(step);
    if (!turn.style.backgroundImage) { if (card.dataset.file) { await new Promise(ok => setTimeout(ok, 220)); if (on !== me) return; } let url = null; try { url = await sheetOf(card); if (url) { const i = new Image(); i.src = url; await i.decode(); } } catch { url = null; } if (!url) return; turn.style.backgroundImage = `url("${url}")`; }
    if (on === me) { set(turn, 0); f = 0; me.ready = true; card.classList.add('turned'); }
  });
  document.addEventListener('pointerleave', leave);
  let want = 0, now = 0, moving = false; const actors = () => document.querySelectorAll('#cast .turn');
  const follow = () => { now += (want - now) * 0.16; actors().forEach((a, i) => set(a, now + i * 0.01)); if (Math.abs(want - now) > 0.05) requestAnimationFrame(follow); else moving = false; };
  document.addEventListener('pointermove', (e) => {
    if (on) { f += e.movementX * TURN / Math.max(120, on.card.clientWidth) * 0.7; by = performance.now(); }
    if (e.target.closest?.('.hero')) { want = (e.clientX / innerWidth - 0.5) * TURN * 0.9; if (!moving) { moving = true; requestAnimationFrame(follow); } }
  });
}
