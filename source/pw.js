// Phonon voice worker for Book Reader: same messages as the Kokoro worker.
import init, { Model } from '../ph/pkg/package/wasm/phonon_tts.js';
import { phonemize, addFile } from './phonemizer-defr.mjs';
import { tidy, respell } from './ipa.js';
import raw from './spell.json';
const spell = new Map(Object.entries(raw));
let model, files = {}, dicts = {}, ready;
const index = new Map(), RATE = 24000;
function trim(a) {
  const loud = k => { for (let i = k; i < Math.min(k + 240, a.length); i++) if (Math.abs(a[i]) > .008) return true; return false; };
  let s = 0, e = a.length;
  while (s < e - 240 && !loud(s)) s += 240;
  while (e > s + 240 && !loud(e - 240)) e -= 240;
  return a.slice(Math.max(0, s - 480), Math.min(a.length, e + 960));
}
/** Tagged foreign words become spellings this voice reads close to the original sound. */
async function plain(text) {
  let out = '';
  for (const p of text.split(/(\uE001[^\uE000]*\uE000)/)) {
    if (p[0] !== '\uE001') { out += p; continue; }
    const kind = p[1], body = p.slice(2, -1), known = spell.get(kind + body.toLowerCase().replace(/’/g, "'"));
    if (known !== undefined) { out += known; continue; }
    if (kind === 'i') { out += respell(body); continue; }
    try {
      ready ??= Promise.all(['de', 'fr'].map(l => addFile(l + '_dict', new Uint8Array(dicts[l]))));
      await ready;
      for (const q of body.split(/([;:,.!?…"“”()]+)/)) out += /[\p{L}]/u.test(q) ? (/^\s/.test(q) ? ' ' : '') + respell(tidy((await phonemize(q, kind === 'd' ? 'de' : 'fr')).join(' '))) : q;
    } catch (e) { console.warn(e); out += body; }
  }
  return out;
}
async function start(d) {
  try { await init({ module_or_path: d.wasm }); }
  catch (e) { throw e instanceof WebAssembly.CompileError ? new Error('Phonon needs a current version of Chrome') : e; }
  files = d.voiceData; dicts = { de: d.de, fr: d.fr };
  model = await Model.load(new Uint8Array(d.model), new Uint8Array(d.tokenizer), new Uint8Array(d.config), 'q8', 'en', 'default', [], 'cpu');
  await speak('Ready.', Object.keys(files)[0]);
  return 'phonon';
}
async function speak(text, voice) {
  text = await plain(text);
  if (!index.has(voice)) { index.set(voice, model.add_voice(new Uint8Array(files[voice]))); await model.flush(); }
  const parts = [];
  let n = 0;
  try {
    model.start_generation(index.get(voice), text, .3, 4242424242424242n);
    while (model.next_chunk() !== undefined)
      for (let pcm; (pcm = await model.generation_step()) !== undefined;) { parts.push(pcm); n += pcm.length; }
  } finally { try { model.stop_generation(); } catch {} }
  const all = new Float32Array(n);
  n = 0;
  for (const p of parts) { all.set(p, n); n += p.length; }
  return n ? trim(all) : all;
}
onmessage = async ({ data }) => {
  try {
    if (data.type === 'start') return postMessage({ id: data.id, device: await start(data) });
    const t = performance.now(), audio = await speak(data.text, data.voice);
    postMessage({ id: data.id, audio, rate: RATE, ms: performance.now() - t }, [audio.buffer]);
  } catch (e) { postMessage({ id: data.id, error: String(e?.message || e) }); }
};
