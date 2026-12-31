// npm test: what is found in a model's cubes, and how the AI's second look goes (with a pretend AI: nothing is asked or paid).
import test from 'node:test';
import assert from 'node:assert/strict';
import config from '../forge.config.js';
import { render } from '../src/core/index.js';
import { reading, weigh } from '../src/core/inspect.js';
import { improve, verdict } from '../src/viewer/look.js';
const faults = (build, kind = 'things', detail = 'medium') => render({ name: 't', detail, build }, { id: '', opts: {} }, { ...config, inspect: { kind } }, 't', null).stats.faults, ids = (...a) => faults(...a).map(f => f.id);
const table = (v) => { v.box(0, 70, 0, 120, 5, 60, 'wood'); for (const [x, z] of [[0, 0], [115, 0], [0, 55], [115, 55]]) v.box(x, 0, z, 5, 70, 5, 'wood_dark'); };

test('a sound table has no faults', () => assert.deepEqual(faults(table, 'home'), []));
test('a part in the air is found, and where', () => { const f = faults((v) => { table(v); v.box(40, 120, 20, 20, 20, 20, 'brass'); }, 'home'); assert.equal(f[0].id, 'air'); assert.match(f[0].tell, /20 x 20 x 20 cm, from x 40, y 120, z 20/); });
test('several things on the ground are fine, and cubes that touch by a corner', () => { assert.deepEqual(ids((v) => { v.box(0, 0, 0, 40, 40, 40, 'wood'); v.box(100, 0, 0, 40, 40, 40, 'brass'); v.box(40, 40, 40, 40, 40, 40, 'steel'); }), []); });
test('cubes on both sides of nought hold together', () => assert.deepEqual(ids((v) => v.box(-60, 0, -60, 120, 60, 120, 'wood')), []));
test('a car of a metre-long number mix-up is too big', () => assert.ok(ids((v) => v.box(0, 0, 0, 9000, 600, 600, 'steel'), 'vehicles', 'low').includes('size')));
test('it says when a thing would fall over, or has one colour', () => { assert.ok(ids((v) => { v.box(0, 0, 0, 10, 100, 10, 'wood'); v.box(0, 100, 0, 200, 20, 10, 'wood'); }).includes('falls')); assert.ok(ids((v) => v.box(0, 0, 0, 100, 100, 100, '#888888')).includes('flat')); });
test('chance without a seed is found, not in a comment', () => { assert.equal(reading('build(v){ Math.random() }').length, 1); assert.equal(reading('// Math.random()\nv.rand(3)').length, 0); });

test('the answers are understood', () => { assert.equal(verdict('OK'), 'ok'); assert.equal(verdict('**BEFORE**'), 'before'); assert.equal(verdict('```js\nexport default {}\n```'), 'file'); });
const F = (w) => [{ id: 'x', weight: w, text: '', tell: 'bad' }], play = async (answers, trials) => {
  const did = [], asked = []; const r = await improve({ first: { text: 'one', glb: 1, faults: F(3) }, wish: 'a lamp', start: [{ role: 'user', text: 'Make this model: a lamp' }], picture: async (g) => `pic${g}`, codeIn: (a) => a, ask: async (t) => { asked.push(structuredClone(t)); return answers.shift(); }, trial: async () => { const t = trials.shift(); if (!t) throw new Error('no'); return t; }, take: async (t) => did.push(t.text), back: async () => did.push('back') });
  return { r, did, asked }; };
const file = 'export default {}';
test('good at once: one question, nothing changed', async () => { const { r, did, asked } = await play(['OK'], []); assert.deepEqual([r.kept, r.looks, did, asked.length], [0, 1, [], 1]); assert.equal(asked[0].at(-1).picture, 'pic1'); });
test('a better one is taken, and never more than two looks', async () => { const { r, did } = await play([file, file, file], [{ text: 'two', glb: 2, faults: F(1) }, { text: 'three', glb: 3, faults: [] }]); assert.deepEqual([r.kept, r.looks, did], [2, 2, ['two', 'three']]); });
test('a worse one and one that does not build are thrown away', async () => { let x = await play([file], [{ text: 'two', glb: 2, faults: F(5) }]); assert.deepEqual([x.did, x.r.why, x.r.best.text], [[], 'worse', 'one']); x = await play([file], []); assert.deepEqual([x.did, x.r.why], [[], 'broken']); });
test('the AI may go back to the one before', async () => { const { r, did } = await play([file, 'BEFORE'], [{ text: 'two', glb: 2, faults: F(1) }]); assert.deepEqual([did, r.kept, r.why], [['two', 'back'], 0, 'before']); });
test('the conversation always ends with a question and holds both pictures', async () => { const { asked } = await play([file, 'OK'], [{ text: 'two', glb: 2, faults: [] }]); assert.deepEqual(asked[1].filter(m => m.picture).map(m => m.picture), ['pic1', 'pic2']); assert.equal(asked[1].at(-1).role, 'user'); });
test('weigh adds up', () => assert.equal(weigh([...F(1), ...F(2)]), 3));
