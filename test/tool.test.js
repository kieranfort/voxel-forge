// npm test: the card every model file has, the samples and examples, and what must never get through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import config from '../forge.config.js';
import { ROOT, loadModels } from '../scripts/lib/models.mjs';
import { cleanCard, readCard, slug, troubles, writeCard } from '../src/core/card.js';
import { render, variantsOf } from '../src/core/index.js';
const samples = readdirSync(`${ROOT}samples`).filter(f => f.endsWith('.js'));

test('a card comes back as it was written', () => { const c = cleanCard({ name: 'Old lamp', by: 'Ann', about: 'It glows', category: 'things', tags: ['a', 'b'] }), t = writeCard(c, 'export default { build(v) {} };'), r = readCard(t); assert.equal(r.card.name, 'Old lamp'); assert.deepEqual(r.card.tags, ['a', 'b']); assert.match(r.code, /export default/); });
test('a card can not break out of its comment', () => { const t = writeCard(cleanCard({ name: 'x */ alert(1) /*', about: '*/ boom' }), 'export default {};'); assert.equal(t.indexOf('*/'), t.lastIndexOf('*/')); assert.ok(readCard(t).card); });
test('names become plain file names', () => { for (const n of ['../../etc/passwd', 'A b/c', 'Ünï', '']) assert.match(slug(n), /^[a-z0-9_-]+$/); });
test('a shared file needs its card and license', () => { assert.ok(troubles('export default {};').length); });
for (const f of samples) test(`sample ${f} builds`, () => { const out = execFileSync(process.execPath, [`${ROOT}scripts/check.mjs`, `${ROOT}samples/${f}`], { encoding: 'utf8' }); assert.match(out, /triangles/); });
test('the example in the guide builds', async () => { const code = readFileSync(`${ROOT}docs/MODEL_GUIDE.md`, 'utf8').match(/```js\n([\s\S]*?)```/)[1], d = (await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)).default; assert.ok(render(d, variantsOf(d)[0], config, d.name, null).stats.triangles > 50); });
test('models in the collection build', async () => { const all = await loadModels(); assert.deepEqual(all.filter(m => m.error).map(m => `${m.path}: ${m.error.message}`), []); const step = Math.max(1, Math.floor(all.length / 12)); for (const m of all.filter((_, i) => i % step === 0)) if (typeof m.def?.build === 'function') assert.ok(render(m.def, variantsOf(m.def)[0], config, m.def.name, null).stats.triangles > 0, m.path); });
test('a model with no cubes says so', () => { const d = { name: 'e', build() {} }; assert.throws(() => render(d, variantsOf(d)[0], config, 'e', null), /not one cube/); });
