// Turns German and French IPA from eSpeak into sounds an English voice can say.
export const tidy = s => s.replace(/\?\?/g, 'ʊɹ').replace(/\([a-z-]+\)/g, '').replace(/[-‿]/g, '').replace(/œ̃/g, 'æ̃').replace(/ɛ̃/g, 'æ̃')
  .replace(/ʁ|r|ɾ/g, 'ɹ').replace(/yː?/g, 'uː').replace(/ʏ/g, 'ʊ').replace(/ɔø|ɔʏ/g, 'ɔɪ').replace(/øː?|œː?/g, 'ɜː')
  .replace(/ɜ(?!ː)/g, 'ɚ').replace(/x/g, 'k').replace(/([bdfɡkptv])ɹ(?= |$)/g, '$1ɹə').replace(/e(?!ɪ)ː?/g, 'eɪ').replace(/o(?!ʊ)ː?/g, 'oʊ')
  .replace(/ɲ/g, 'nj').replace(/ɥ/g, 'w').trim();
const V = [['ɑ̃', 'ahn'], ['ɔ̃', 'ohn'], ['æ̃', 'an'], ['aɪ', 'igh'], ['aʊ', 'ow'], ['ɔɪ', 'oy'], ['eɪ', 'ay'], ['oʊ', 'oh'], ['ɑ', 'ah'], ['a', 'ah'], ['æ', 'a'], ['ɛ', 'eh'], ['i', 'ee'], ['ɪ', 'ih'], ['ɔ', 'aw'], ['ɒ', 'aw'], ['u', 'oo'], ['ʊ', 'oo'], ['ə', 'uh'], ['ɐ', 'uh'], ['ʌ', 'uh'], ['ɚ', 'er'], ['ɜ', 'er']];
const C = [['tʃ', 'ch'], ['dʒ', 'j'], ['ʃ', 'sh'], ['ʒ', 'zh'], ['ŋ', 'ng'], ['ç', 'sh'], ['j', 'y'], ['ɡ', 'g'], ['ɹ', 'r'], ['θ', 'th'], ['ð', 'th']];
const ON = /^(?:[bdfghjklmnprstvwyz]|ch|sh|zh|th|ts|[bfgpk]l|[bdfgpkt]r|kw|gw|s[tpkmnlw]|str|shr|sht|py|fy|my|by|ky|)$/;
const syllables = w => {
  const t = [], s = w.replace(/[ˈˌː]/g, '');
  for (let i = 0; i < s.length;) {
    const v = V.find(([k]) => s.startsWith(k, i)), c = !v && C.find(([k]) => s.startsWith(k, i));
    t.push([!!v, v ? v[1] : c ? c[1] : /[a-z]/.test(s[i]) ? s[i] : '']); i += (v || c || ' ')[0].length;
  }
  const out = []; let cur = '', cons = [], seen = false;
  for (const [v, x] of t) {
    if (!v) { cons.push(x); continue; }
    if (seen) { let k = 0; while (k < cons.length && !ON.test(cons.slice(k).join(''))) k++; out.push(cur + cons.slice(0, k).join('')); cur = cons.slice(k).join('') + x; }
    else { cur = cons.join('') + x; seen = true; }
    cons = [];
  }
  out.push(cur + cons.join(''));
  return out;
};
/** English-looking spelling of IPA, for a voice that only takes letters. */
export const respell = (ipa, join = '') => ipa.split(/\s+/).map(w => syllables(w).map((q, i, all) => {
  const end = i === all.length - 1;
  q = q.replace(/ih(?=[a-z])/, 'i').replace(/eh(?=[bcdfgklmnprstvz])/, 'e').replace(/uhr/, 'er').replace(/uhn$/, 'en').replace(/uhs$/, 'us').replace(/awr/, 'or').replace(/ahr/, 'ar').replace(/ihr|eer/, 'eer').replace(/err$/, 'er');
  if (end) q = q.replace(/uh$/, all.length > 1 ? 'a' : 'uh').replace(/([^usi])s$/, '$1ss');
  else if (!join) q = q.replace(/uh$/, 'a').replace(/([ei])h$/, '$1');
  else q = q.replace(/uh$/, 'a');
  if (!i) q = q.replace(/^zh/, 'j');
  return q;
}).join(join)).join(' ');
