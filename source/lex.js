// Finds Greek, German and French words in English text and tags them for the voice engines:
// \uE001 + kind (i = ready IPA, d = German, f = French) + content + \uE000
import raw from './lex.txt';
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const norm = s => s.normalize('NFC').toLowerCase().replace(/[’‘ʼ]/g, "'").replace(/\s+/g, ' ');
const words = new Map(), greek = new Map(), skip = new Set(), phrases = [];
for (const part of raw.split('#').slice(1)) {
  const nl = part.indexOf('\n'), head = part.slice(0, nl).trim();
  for (let e of part.slice(nl).trim().split(';')) {
    e = e.trim().normalize('NFC');
    if (head === 'skip') { skip.add(e); continue; }
    let key = e, ipa = '';
    if (head !== 'de' && head !== 'fr') {
      // the IPA part starts at the first word that holds a phonetic or stress sign
      const bits = e.split(' '), at = bits.findIndex((b, i) => i && /[ˈɑæɹəɪʊɛɔʃʒθŋɡːɜɚ]/.test(b));
      key = bits.slice(0, at).join(' '); ipa = bits.slice(at).join(' ');
    }
    const ctx = key.endsWith('*'); if (ctx) key = key.slice(0, -1);
    const v = { tag: ipa ? 'i' + ipa : (head === 'de' ? 'd' : 'f') + key, ctx };
    (head === 'gr' ? greek : words).set(key, v);
    if (/[\s]/.test(key)) phrases.push(key);
  }
}
phrases.sort((a, b) => b.length - a.length);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]").replace(/ /g, '\\s+');
const phraseRe = new RegExp(`(?<![\\p{L}\\p{N}])(?:${phrases.map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'giu');

// Greek by rule, for transliterations with length marks (ē, ō) that are not in the list, and for Greek script
const GS = { α: 'a', β: 'b', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'ē', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'ph', χ: 'ch', ψ: 'ps', ω: 'ō' };
function fromScript(w) {
  w = w.normalize('NFD').toLowerCase();
  const rough = /^[αεηιουωρ]{1,2}[\u0300-\u036f]*\u0314/.test(w);
  w = [...w.replace(/[\u0300-\u036f\u1fbd-\u1fff᾽']/g, '')].map(c => GS[c] ?? '').join('');
  w = w.replace(/g(?=g|k|x|ch)/g, 'n').replace(/([aeoē])y/g, '$1u');
  return rough ? (w[0] === 'r' ? 'rh' + w.slice(1) : 'h' + w) : w;
}
const GV = [['ai', 'aɪ'], ['ei', 'eɪ'], ['oi', 'ɔɪ'], ['au', 'aʊ'], ['eu', 'juː'], ['ou', 'uː'], ['ui', 'wiː'], ['ē', 'eɪ', 1], ['ō', 'oʊ', 1], ['ā', 'ɑː', 1], ['ī', 'iː', 1], ['ū', 'uː', 1], ['ȳ', 'uː', 1], ['a', 'æ'], ['e', 'ɛ'], ['i', 'ɪ'], ['o', 'ɑː'], ['u', 'uː'], ['y', 'uː']];
const GC = [['ph', 'f'], ['th', 'θ'], ['ch', 'k'], ['rh', 'ɹ'], ['ps', 'ps'], ['x', 'ks'], ['r', 'ɹ'], ['g', 'ɡ'], ['c', 'k'], ['j', 'j'], ['q', 'k']];
export function greekIpa(w) {
  w = norm(w).replace(/ê/g, 'ē').replace(/ô/g, 'ō').replace(/â/g, 'ā').replace(/î/g, 'ī').replace(/û/g, 'ū');
  w = [...w].map(c => 'ēōāīūȳ'.includes(c) ? c : plain(c)).join('').replace(/(.)\1/g, (m, c) => /[bcdfghjklmnpqrstvwxz]/.test(c) ? c : m);
  const t = [];
  for (let i = 0; i < w.length;) {
    const v = GV.find(([k]) => w.startsWith(k, i));
    if (v) { t.push({ v: 1, s: v[1], long: !!v[2] || v[0].length > 1 }); i += v[0].length; continue; }
    const c = GC.find(([k]) => w.startsWith(k, i));
    t.push({ s: c ? c[1] : /[a-z]/.test(w[i]) ? w[i] : '' }); i += c ? c[0].length : 1;
  }
  const at = t.flatMap((x, i) => x.v ? [i] : []);
  if (!at.length) return '';
  if (t[0].s === 'ps') t[0].s = 's'; if (t[0].s === 'ks') t[0].s = 'z';
  const last = at.at(-1);
  if (last === t.length - 1 && t[last].s === 'æ') t[last].s = 'ə';
  if (last < t.length - 1 && t[last].s === 'ɑː' && t.at(-1).s === 's') t[last].s = 'oʊ';
  // stress: a heavy second-to-last syllable takes it, otherwise the one before
  let k = at.length - 1;
  if (at.length > 1) { k = at.length - 2; if (at.length > 2 && !t[at[k]].long && at[k + 1] - at[k] < 3) k--; }
  t[at[k]].s = 'ˈ' + t[at[k]].s;
  return t.map(x => x.s).join('');
}

const EN = new Set('the of and is to that it with for by from this be not he his her we they you are was which ye see him my your what who but at do does did have has had were would will shall can out up if then than there their them goin ober hind if ad cum quod sed ab ex sunt esse hoc ergo brute deus rerum'.split(' '));
const DE = new Set('der die das und ist nicht von zu zur zum den dem ein eine einer eines einem einen im als auf für mit wie über sich sind wird ich wir oder auch nur aus bei nach des in'.split(' '));
const FR = new Set("le la les du des une un et est dans pour que qui au aux ne pas sans avec sur ce cette ces il elle nous vous je tu son sa ses mon ma mes par ou où de en à plus".split(' '));
/** The language of a set-off phrase (italics, quotation marks, brackets), or null. */
export function phraseLang(s) {
  const w = norm(s).replace(/\b(?:[ldnmtscj]|qu)'(?=\p{L})/gu, m => (m = "le ", m)).match(/\p{L}+/gu) || [];
  if (w.length < 2) return null;
  let e = 0, d = 0, f = 0, um = false;
  for (const x of new Set(w)) { e += EN.has(x); d += DE.has(x); um ||= /[ßäöü]/.test(x); f += FR.has(x) || /[éèêçœàù]/.test(x); }
  if (um && d) d += 2;
  if (e || Math.max(d, f) < Math.max(1, w.length * .2)) return null;
  if (w.length === 3 && w[1] === 'et' && /(?:er|ir|eur|ion|ence|ance|ité)$/.test(w[0]) && f >= d) return 'f';
  // one short word such as "de" or "en" is not enough for French: "en route", "de facto", "Simone de Beauvoir"
  if (d > f) return d > 1 || w.length < 4 && /^(?:der|die|das|ein|eine|zur|zum|und|von|für|über)$/.test(w[0]) && w[0] !== 'die' || w.length < 6 && w.some(x => /^(?:und|das|der|ist|nicht|für|über)$/.test(x)) ? 'd' : null;
  return f > 1 || w.length < 5 && /^(?:le|la|les|une|du|des|à)$/.test(w[0]) && w[0] !== 'la' ? 'f' : null;
}
const T = (tag) => '\uE001' + tag + '\uE000';
const possessive = /['’]s$/;

/** `marks`: set-off strings from the page, as [text, lang or ''] pairs. */
export function foreign(text, marks = []) {
  const held = [], hold = tag => { held.push(tag); return `\uE002${String.fromCharCode(0xE100 + held.length - 1)}\uE003`; };
  const setoff = new Set();
  const whole = (s, lang) => {
    if (/[\uE002\uE003]/.test(s)) return null;
    const l = lang === 'de' ? 'd' : lang === 'fr' ? 'f' : phraseLang(s);
    return l ? hold(l + s) : null;
  };
  // 1. passages the book itself sets off
  for (const [m, lang] of [...marks].sort((a, b) => b[0].length - a[0].length)) {
    if (/^(?:en|la)\b/.test(lang)) continue;
    const at = text.indexOf(m); if (at < 0 || m.length < 2) continue;
    if (/\s/.test(m)) {
      const known = words.has(norm(m)) || greek.has(plain(norm(m)));
      const r = known ? null : whole(m, lang.slice(0, 2));
      if (r) text = text.slice(0, at) + r + text.slice(at + m.length); else for (const x of m.split(/[^\p{L}\p{M}'’-]+/u)) setoff.add(norm(x));
    } else if (/^(?:de|fr)/.test(lang) && !words.has(norm(m))) text = text.slice(0, at) + hold((lang[0] === 'd' ? 'd' : 'f') + m) + text.slice(at + m.length);
    else setoff.add(norm(m));
  }
  // 2. phrases on the list, then quoted or bracketed phrases
  text = text.replace(phraseRe, m => { const k = norm(m), v = words.get(k) || greek.get(k); return v ? hold(v.tag) : m; });
  text = text.replace(/([“"(‘])([^“”"()‘]{3,240})([”")’])/gu, (all, a, s, b) => { const r = whole(s.replace(/[.,;:]$/, ''), ''); return r ? a + r + (/[.,;:]$/.exec(s)?.[0] || '') + b : all; });
  // 3. single words
  text = text.replace(/[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu, (w, at) => {
    const one = x => {
      const poss = possessive.exec(x)?.[0] || '', base = poss ? x.slice(0, -poss.length) : x;
      if (/\p{Script=Greek}/u.test(base)) { const l = fromScript(base), g = greek.get(plain(l)); const ipa = g ? g.tag.slice(1) : greekIpa(l); return ipa ? hold('i' + ipa) : null; }
      const k = norm(base), bare = plain(k), set = setoff.has(k) || setoff.has(norm(w));
      if (!k || skip.has(k)) return null;
      const longs = /[ēōāīūȳ]/.test(k), circ = /[êôâîû]/.test(k);
      const v = words.get(k);
      if (v && (!v.ctx || set)) return hold(v.tag + (poss && v.tag[0] === 'i' ? sEnd(v.tag) : '')) + (poss && v.tag[0] !== 'i' ? poss : '');
      const g = greek.get(bare);
      if (g && (longs || circ || set || !g.ctx)) return hold(g.tag + (poss ? sEnd(g.tag) : ''));
      if (longs || /[^aeiou][êô][sn]?$/.test(k)) { const ipa = greekIpa(base); return ipa ? hold('i' + ipa + (poss ? sEnd(ipa) : '')) : null; }
      if (/^[a-zà-öø-ÿœß]+$/.test(k)) {
        if (/ß|[äü]|ö/.test(k)) return hold('d' + base) + poss;
        if (/[éèêçœàùâîûôë]|[aeou]ï/.test(k)) return hold('f' + base) + poss;
      }
      return null;
    };
    const r = one(w); if (r) return r;
    return /[-]/.test(w) ? w.split('-').map(x => one(x) ?? x).join('-') : w;
  });
  return text.replace(/\uE002([\uE100-\uF8FF])\uE003/g, (m, c) => T(held[c.charCodeAt(0) - 0xE100]));
}
const sEnd = ipa => /[sʃzʒ]$|tʃ$|dʒ$/.test(ipa) ? 'ɪz' : /[ptkfθ]$/.test(ipa) ? 's' : 'z';
export const untag = s => s.replace(/\uE001[a-z]([^\uE000]*)\uE000/g, '$1');
