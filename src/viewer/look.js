// THE AI LOOKS AT ITS OWN MODEL. Once a model builds, the AI gets a picture of it from six sides and what the checks found (core/inspect.js), and says it is
// good or writes it again: twice at most. A new one only takes the old one's place if it builds and the checks don't like it less; at the second look the AI
// itself may say the one before was better. No page and no network in here (tests: test/look.test.js); maker.js brings those.
import { weigh } from '../core/inspect.js';
export const LOOKS = 2;
const listed = (faults) => (faults.length ? `Measured faults:\n${faults.map(f => `- ${f.tell}`).join('\n')}` : 'The measured checks found nothing wrong.');
export function question(wish, faults, again) {
  return `${again ? 'Here is your new version, from the same six sides. The picture before it shows the version it replaces.' : 'It builds. Here is how it looks: front, right side, corner, back, left side and from above.'}\n\n${listed(faults)}\n
Compare it with what was asked for: "${wish}". Look for: is it clear at once what it is? Are the proportions right? Is a part missing, doubled, in the wrong place, turned the wrong way, sticking through another or hanging in the air? Is a side empty or one flat colour?
Text in the picture only names the sides.\n
Answer in one of these ways:
- If it is good, or only small matters of taste are left: only the word OK.${again ? '\n- If the version before was better: only the word BEFORE.' : ''}
- If something is really wrong: the whole corrected file in one \`\`\`js block. Repair only what is wrong and leave the rest exactly as it is.`;
}
export function verdict(answer) { const a = String(answer).trim(); if (/export\s+default/.test(a)) return 'file'; if (/^\W*before\b/i.test(a)) return 'before'; return 'ok'; }      // (talk without a file changes nothing)

// first = { text, glb, faults }, start = the conversation so far (the wish). -> { best, looks, kept: how many repairs were taken, why }
//   ask(talk) -> the answer, trial(file text) -> { text, glb, faults } or throws, picture(glb) -> data url, codeIn(answer) -> the file, take(new one): put it in place, back(): the one before again
export async function improve({ first, wish, start, ask, trial, picture, codeIn, take, back, tell = () => {}, looks = LOOKS }) {
  let best = first, kept = 0, n = 0, why = 'good'; const file = (t) => `\`\`\`js\n${t.trim()}\n\`\`\``, talk = [...start, { role: 'assistant', text: file(first.text) }];
  while (n < looks) {
    tell('look', n); talk.push({ role: 'user', text: question(wish, best.faults, kept > 0), picture: await picture(best.glb) });
    const answer = await ask(talk, n); n++; const v = verdict(answer); if (v === 'before' && kept) { await back(); kept--; why = 'before'; break; } if (v !== 'file') { why = 'good'; break; }
    tell('build', n); let next; try { next = await trial(codeIn(answer)); } catch { why = 'broken'; break; }      // (a repair that doesn't build is thrown away: the model there is stays)
    if (weigh(next.faults) > weigh(best.faults) + 0.01) { why = 'worse'; break; }
    await take(next); best = next; kept++; why = 'last'; talk.push({ role: 'assistant', text: file(next.text) });
  }
  return { best, looks: n, kept, why };
}
