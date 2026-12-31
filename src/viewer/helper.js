// One worker for the forms of a model (forms.worker.js): helper(gone) -> work({ do, ... }) -> its answer. It starts with the first job; gone() is called when it broke and has to begin afresh.
export function helper(gone = () => {}) {
  let worker = null, count = 0; const jobs = new Map();
  const start = () => { worker = new Worker(new URL('./forms.worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); if (data.error) j?.bad(new Error(data.error)); else j?.ok(data); }; worker.onerror = () => { for (const j of jobs.values()) j.bad(new Error('That did not work. Open the model again.')); jobs.clear(); worker = null; gone(); }; };
  return (what) => { if (!worker) start(); return new Promise((ok, bad) => { const id = ++count; jobs.set(id, { ok, bad }); worker.postMessage({ id, ...what }); }); };
}
