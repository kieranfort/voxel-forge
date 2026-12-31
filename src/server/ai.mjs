// THE AI SOMEBODY HAS A KEY FOR. The page sends the conversation, the answer streams back line by line ({ t: text } ..., { end } or { error }).
// Claude through Anthropic's own SDK; the others all speak the same "chat completions" language. The key stays in this process.
import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, ai } from './settings.mjs';

const BASE = { openai: 'https://api.openai.com/v1', google: 'https://generativelanguage.googleapis.com/v1beta/openai', openrouter: 'https://openrouter.ai/api/v1' };
export const DEFAULT = { anthropic: 'claude-opus-5-6' };
const guide = () => readFileSync(join(ROOT, 'docs/MODEL_GUIDE.md'), 'utf8');
function who() {
  const a = ai(), key = a.keys[a.provider] || '', base = a.provider === 'other' ? a.url : BASE[a.provider];
  if (a.provider !== 'anthropic' && !/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(base || '')) throw new Error('Write the address of that AI in Settings: it starts with https://, or http://localhost for one on this computer.');
  if (!key && a.provider !== 'other') throw new Error('There is no key yet. Add it in Settings.');
  return { ...a, key, base, model: a.models[a.provider] || DEFAULT[a.provider] || '' };
}
const say = (status, text) => (status === 401 || status === 403 ? 'The key was not accepted. Check it in Settings.' : status === 429 ? 'The AI says: too many requests, or no credit left. Wait a little, or look at your account there.' : status === 404 ? 'The AI does not know that model. Pick another one in Settings.' : status >= 500 ? 'The AI has trouble right now. Try again in a moment.' : `The AI refused the request${text ? `: ${text}` : '.'}`);
const safe = (text, key) => { const s = String(text || '').slice(0, 200); return key ? s.split(key).join('...') : s; };

export async function listModels() {
  const w = who();
  if (w.provider === 'anthropic') {
    try { const out = []; for await (const m of new Anthropic({ apiKey: w.key }).models.list()) { out.push({ id: m.id, name: m.display_name }); if (out.length >= 60) break; } return { models: out, chosen: w.model }; } catch (e) { throw new Error(e instanceof Anthropic.APIError ? say(e.status, '') : 'The AI could not be reached. Is this computer online?'); }
  }
  let r; try { r = await fetch(`${w.base}/models`, { headers: w.key ? { authorization: `Bearer ${w.key}` } : {}, redirect: 'error', signal: AbortSignal.timeout(20000) }); } catch { throw new Error('The AI could not be reached at that address.'); }
  if (!r.ok) throw new Error(say(r.status, '')); const list = (await r.json()).data || [];
  return { models: list.map(m => ({ id: String(m.id).replace(/^models\//, ''), name: String(m.name || m.id).replace(/^models\//, '') })).filter(m => !/embed|whisper|tts|audio|image|moderation|dall|realtime|transcri|veo|imagen/i.test(m.id)).sort((a, b) => a.id.localeCompare(b.id)).slice(0, 500), chosen: w.model };
}

// messages: [{ role: 'user' | 'assistant', text, picture? (data url) }]
export async function make({ messages = [] }, req, res) {
  const w = who(); if (!w.model) throw new Error('Pick a model in Settings first.');
  const list = messages.slice(0, 12).filter(m => ['user', 'assistant'].includes(m.role)).map(m => ({ role: m.role, text: String(m.text || '').slice(0, 90000), picture: String(m.picture || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/) }));
  if (list.at(-1)?.role !== 'user') throw new Error('Say what you want first.');
  const stop = new AbortController(); res.on('close', () => stop.abort());
  const out = (o) => res.write(JSON.stringify(o) + '\n'); res.setHeader('content-type', 'application/x-ndjson'); res.setHeader('cache-control', 'no-store'); out({ on: w.model });
  try { out({ end: await (w.provider === 'anthropic' ? claude : chat)(w, list, (t) => out({ t }), stop.signal) }); } catch (e) { if (!stop.signal.aborted) out({ error: e.say || (e instanceof Anthropic.APIError && e.status ? say(e.status, safe(e.error?.error?.message, w.key)) : 'The connection to the AI broke off. Try again.') }); }
  res.end();
}
async function claude(w, list, text, signal) {
  const now = /^claude-(opus|sonnet|haiku|fable|mythos)-5/.test(w.model), back = /^claude-(opus|sonnet|fable|mythos)-5/.test(w.model) && w.model !== 'claude-sonnet-5';      // (older models know neither; Haiku has no stand-in)
  const stream = new Anthropic({ apiKey: w.key }).beta.messages.stream({
    model: w.model, max_tokens: now ? 64000 : 8000, system: [{ type: 'text', text: guide(), cache_control: { type: 'ephemeral' } }],
    ...(now ? { thinking: { type: 'adaptive' }, output_config: { effort: 'medium' } } : {}), ...(back ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}),
    messages: list.map(m => ({ role: m.role, content: [...(m.picture ? [{ type: 'image', source: { type: 'base64', media_type: m.picture[1], data: m.picture[2] } }] : []), { type: 'text', text: m.text }] })),
  }, { signal });
  stream.on('text', text); const done = await stream.finalMessage();
  if (done.stop_reason === 'refusal') throw Object.assign(new Error(), { say: 'The AI did not want to make this one. Describe it another way.' });
  if (done.stop_reason === 'max_tokens') throw Object.assign(new Error(), { say: 'The model got too long for one answer. Ask for something simpler.' });
  return 'ok';
}
async function chat(w, list, text, signal) {
  const r = await fetch(`${w.base}/chat/completions`, { method: 'POST', signal, redirect: 'error', headers: { 'content-type': 'application/json', ...(w.key ? { authorization: `Bearer ${w.key}` } : {}) },
    body: JSON.stringify({ model: w.model, stream: true, messages: [{ role: 'system', content: guide() }, ...list.map(m => ({ role: m.role, content: m.picture ? [{ type: 'image_url', image_url: { url: m.picture[0] } }, { type: 'text', text: m.text }] : m.text }))] }) });
  if (!r.ok) { let t = ''; try { const j = await r.json(); t = (Array.isArray(j) ? j[0] : j)?.error?.message; } catch { /* no words */ } throw Object.assign(new Error(), { say: say(r.status, safe(t, w.key)) }); }
  let rest = '', why = ''; const read = new TextDecoder();
  for await (const part of r.body) {
    rest += read.decode(part, { stream: true }); const lines = rest.split('\n'); rest = lines.pop();
    for (const l of lines) { const d = l.replace(/^data:\s*/, '').trim(); if (!l.startsWith('data:') || d === '[DONE]') continue; let j; try { j = JSON.parse(d); } catch { continue; } const c = j.choices?.[0]; if (c?.delta?.content) text(c.delta.content); if (c?.finish_reason) why = c.finish_reason; }
  }
  if (why === 'length') throw Object.assign(new Error(), { say: 'The model got too long for one answer. Ask for something simpler.' });
  if (why === 'content_filter') throw Object.assign(new Error(), { say: 'The AI did not want to make this one. Describe it another way.' });
  return 'ok';
}
