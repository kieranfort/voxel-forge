// WHAT THE PAGE KNOWS: the settings (never a key, only whether there is one) and the library's models. on(fn) = tell me when something changed.
import { api } from './kit.js';
import { readCard } from '../core/card.js';
export const state = { style: null, edition: 'open', game: null, community: null, communityText: '', ai: { way: '', look: false, provider: 'anthropic', models: {}, url: '', keys: [] } };
export const library = [];                                  // { path: 'mine/campfire', text, card, def: { name } }
const ears = new Set(); export const on = (fn) => ears.add(fn); const tell = (what) => ears.forEach(f => f(what));
const entry = ({ path, text }) => { const { card, code } = readCard(text), name = card?.name || path.split('/')[1].replace(/_/g, ' '); return { path, text, code, card: card || { name, by: '', about: '', category: 'things', tags: [] }, def: { name } }; };
export async function loadState() { Object.assign(state, await api('/forge/state')); }
export async function loadLibrary() { const all = await api('/forge/library'); library.splice(0, library.length, ...all.map(entry)); tell('library'); }
export async function save(url, data) { Object.assign(state, await api(url, data)); tell('state'); }
export async function keep(path, text, fresh = false) { const r = await api('/forge/library', { path, text, fresh }); await loadLibrary(); return r.path; }
export const entryOf = entry;
if (import.meta.hot) import.meta.hot.on('forge:library', () => loadLibrary().catch(() => {}));      // (an AI app wrote a file there)

export const PROVIDERS = [
  { id: 'anthropic', name: 'Claude (Anthropic)', where: 'https://platform.claude.com/settings/keys' }, { id: 'openai', name: 'OpenAI', where: 'https://platform.openai.com/api-keys' }, { id: 'google', name: 'Google Gemini', where: 'https://aistudio.google.com/apikey' },
  { id: 'openrouter', name: 'OpenRouter', where: 'https://openrouter.ai/keys' }, { id: 'other', name: 'Another AI (or one on this computer)', where: '' },
];
export const provider = () => PROVIDERS.find(p => p.id === state.ai.provider) || PROVIDERS[0];
export const ready = () => state.ai.keys.includes(state.ai.provider) || (state.ai.provider === 'other' && !!state.ai.url);
export const WAYS = [
  { id: 'app', icon: 'app', name: 'My AI app', text: 'Claude Code, Codex, Cursor or another app on this computer. What you ask for goes on a list, and the app makes it. Uses the plan you already have.' },
  { id: 'key', icon: 'key', name: 'My API key', text: 'Press Make and the model appears here. The AI company bills you for each model. The key stays on this computer.' },
  { id: 'chat', icon: 'chat', name: 'Copy and paste', text: 'Copy a text into any AI chat, a free one too, and paste the answer back here.' },
];
