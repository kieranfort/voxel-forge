// THE NAMED PARTS OF A MODEL, read from its text (it is never run for this): v.part('Head', () => { ... }). To change one part, only that block is taken from the new file; every other letter stays as it was.
//   partsIn(code) -> [{ name, from, to }]      swapPart(code, name, answer) -> the code with that one block replaced
// the end of a string, a template or a comment that starts at i (or i itself: none starts here)
function skip(s, i) {
  const c = s[i]; if (c === '/' && s[i + 1] === '/') { const e = s.indexOf('\n', i); return e < 0 ? s.length : e; } if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); return e < 0 ? s.length : e + 2; }
  if (c === "'" || c === '"') { for (let j = i + 1; j < s.length; j++) { if (s[j] === '\\') j++; else if (s[j] === c) return j + 1; } return s.length; }
  if (c === '`') { for (let j = i + 1; j < s.length; j++) { if (s[j] === '\\') j++; else if (s[j] === '`') return j + 1; else if (s[j] === '$' && s[j + 1] === '{') j = close(s, j + 1) - 1; } return s.length; }
  return i;
}
// i is at an opening bracket -> just after the one that closes it
function close(s, i) { let deep = 0; while (i < s.length) { const k = skip(s, i); if (k !== i) { i = k; continue; } if ('([{'.includes(s[i])) deep++; else if (')]}'.includes(s[i]) && --deep === 0) return i + 1; i++; } return s.length + 1; }
export function partsIn(code) {
  const s = String(code || ''), out = []; let i = 0;
  while (i < s.length) { const k = skip(s, i); if (k !== i) { i = k; continue; } const m = s[i] === 'v' && !/[\w$.]/.test(s[i - 1] || '') ? /^v\.part\(\s*(['"])([^'"\\\n]{1,40})\1\s*,/.exec(s.slice(i, i + 80)) : null; if (m) { const to = close(s, i + 6); if (to <= s.length) out.push({ name: m[2].trim(), from: i, to }); i += m[0].length; } else i++; }
  return out.filter(p => p.name && out.filter(q => q.name === p.name).length === 1);      // (two of the same name: nobody could say which is meant)
}
export function swapPart(code, name, answer) {
  const old = partsIn(code).find(p => p.name === name), neu = partsIn(answer).find(p => p.name === name); if (!old) throw new Error(`This model has no part called "${name}" any more.`); if (!neu) throw new Error(`The answer has no v.part('${name}', ...) in it.`);
  return code.slice(0, old.from) + String(answer).slice(neu.from, neu.to) + code.slice(old.to);
}
