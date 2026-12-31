// npm test: earlier versions of a model are kept, whoever changes the file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MOST, history } from '../src/server/history.mjs';
test('every change keeps what was there before, also after a new start', () => {
  const root = mkdtempSync(join(tmpdir(), 'forge-')), f = join(root, 'library/mine/a.js'), put = (h, t) => { h.look('mine/a'); writeFileSync(f, t); h.look('mine/a'); }; try {
    mkdirSync(join(root, 'library/mine'), { recursive: true }); let h = history(root); h.start(); put(h, 'one'); assert.deepEqual(h.list('mine/a'), []); put(h, 'two'); put(h, 'two'); put(h, 'three'); h = history(root); h.start(); assert.deepEqual(h.list('mine/a').map(t => h.text('mine/a', t)), ['two', 'one']);
    writeFileSync(f, 'four, by an AI app'); h.start(); assert.equal(h.text('mine/a', h.list('mine/a')[0]), 'three'); for (let i = 0; i < MOST + 5; i++) put(h, `n${i}`); assert.equal(h.list('mine/a').length, MOST);
    for (const bad of ['../x', 'mine/../../x', 'other/a', '']) assert.throws(() => h.list(bad)); assert.throws(() => h.text('mine/a', '../../a')); } finally { rmSync(root, { recursive: true, force: true }); }
});

import { partsIn, swapPart } from '../src/core/named.js';
test('one named part is changed, every other letter stays', () => {
  const code = "build(v) { const a = ')'; // v.part('No', () => {\n v.part('Head', () => { v.text(`}${[1].map(x => `)${x}`)}`, 0); /* ) */ }); v.part(\"Leg\", () => { v.part('Foot', () => {}); }); for (const s of [1, 2]) v.part('Twin', () => {}); v.part('Twin', () => {}); }", list = partsIn(code); assert.deepEqual(list.map(p => p.name), ['Head', 'Leg', 'Foot']); assert.ok(code.slice(list[0].from, list[0].to).endsWith('/* ) */ })'));
  const out = swapPart(code, 'Head', "x; v.part('Leg', () => { WRONG }); v.part('Head', () => { NEW }); y"); assert.equal(out, code.slice(0, list[0].from) + "v.part('Head', () => { NEW })" + code.slice(list[0].to)); assert.throws(() => swapPart(code, 'Head', 'nothing')); assert.throws(() => swapPart(code, 'Tail', code)); assert.deepEqual(partsIn("v.part('Open', () => { "), []);
});

import { styleOf, styleWords } from '../src/core/style.js';
test('a style is read from a model and told to the AI', () => { const s = styleOf('Robot', "detail: 'high', v.rbox(1, '#E8792B'); v.sphere('#e8792b'); v.box('#3b3f4a', '#3b3f4b', '#f2efe6')"); assert.deepEqual(s.colours, ['#e8792b', '#3b3f4a', '#f2efe6']); assert.match(s.words, /Rounded.*high/); assert.match(styleWords(s), /#e8792b/); assert.equal(styleWords(null), ''); });
