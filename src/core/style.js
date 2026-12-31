// THE STYLE THAT NEW MODELS FOLLOW, so that they look as if they belong together: the colours and the cube size of a model somebody likes, and a few words of their own.
//   styleOf(name, code) -> { from, words, colours }      styleWords(style) -> what the AI is told
export function styleOf(name, code) {
  const n = new Map(); for (const [c] of String(code).matchAll(/#[0-9a-f]{6}\b/gi)) n.set(c.toLowerCase(), (n.get(c.toLowerCase()) || 0) + 1);
  const rgb = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((x, i) => x - rgb(b)[i])), colours = []; for (const [c] of [...n].sort((a, b) => b[1] - a[1])) if (colours.length < 8 && colours.every(o => far(o, c) > 40)) colours.push(c);
  const detail = /\bdetail:\s*['"](\w+)['"]/.exec(code)?.[1], soft = (code.match(/\bv\.(rbox|sphere|blob|lathe|cyl)\(/g) || []).length > (code.match(/\bv\.(box|fill)\(/g) || []).length;
  return { from: name, colours, words: `${soft ? 'Rounded, friendly shapes.' : 'Straight, clear shapes.'}${detail ? ` Small things have detail '${detail}'.` : ''}` };
}
export const styleWords = (s) => (s ? `\n\nIt belongs to a set, so keep to this style wherever it suits the thing: ${s.words}${s.colours.length ? ` Main colours: ${s.colours.join(', ')}, with close shades of them. Another colour only where the thing needs it to be recognised.` : ''}` : '');
