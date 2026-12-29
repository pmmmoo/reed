// Texts of your own: pasted or from a .txt file, kept in the library like a book of one long section.
var own = { id: '', title: '', text: '', draft: { title: '', text: '' } };
/** Paragraphs of plain text. Lines that were cut to a fixed width are joined again; otherwise every line is a paragraph. */
function textBlocks(a) {
  const t = a.replace(/\r\n?|[\u2028\u2029\f\v]/g, '\n').replace(/[\uFEFF\u00AD\u200B\0]/g, '').split('\n').map(o => o.replace(/\s+/g, ' ').trim());
  const wide = t.filter(Boolean).map(o => o.length).sort((o, l) => o - l), width = wide[Math.floor(wide.length * .98)] ?? 0;
  // a line was cut if the first word of the next one would not have fitted on it
  const cut = (o, l) => o.length + 1 + l.split(' ')[0].length > width - 2;
  const pairs = t.slice(1).map((l, i) => [t[i], l]).filter(([o, l]) => o && l);
  const cuts = pairs.filter(([o, l]) => cut(o, l)); // and some of them stop in the middle of a sentence
  const wrapped = width >= 40 && width <= 110 && pairs.length > 2 && cuts.length >= pairs.length * .75 && cuts.filter(([o]) => !/[.!?…:;]["'”’)\]]*$/.test(o)).length >= cuts.length * .3;
  const e = []; let last = '';
  for (const o of t) {
    if (o && last && wrapped && cut(last, o)) e[e.length - 1] = /\p{L}-$/u.test(last) && /^\p{Ll}/u.test(o) ? e.at(-1).slice(0, -1) + o : e.at(-1) + ' ' + o;
    else if (o) e.push(o);
    last = o;
  }
  return e;
}
/** The same shape as an opened EPUB or PDF. */
async function openText(a, t) {
  const e = textBlocks(await a.text());
  return {
    kind: 'text', title: t, count: 1, toc: [], label: () => ps?.title || t, close() {},
    section: async () => { const root = document.createElement('div'); root.append(...e.map(o => { const l = document.createElement('p'); l.textContent = o; return l; })); return { root }; }
  };
}
async function textPage(a) { const { root } = await (await openText(new Blob([a]))).section(); return { root, ...Bo(root, false) }; }
var hasWords = a => /[\p{L}\p{N}]/u.test(a);
/** Without a title, the first words are the title. */
function firstWords(a) {
  const t = textBlocks(a).find(hasWords) || 'Text', e = [];
  for (const o of t.split(' ')) { if (e.length && (e.length === 8 || (e.join(' ') + o).length > 58)) break; e.push(o); }
  const o = e.join(' ').slice(0, 60);
  return o.length < t.length ? o.replace(/[\s,;:.–—-]+$/, '') + '…' : o;
}
async function decode(a) {
  const t = new Uint8Array(await a.arrayBuffer()), e = t[0] === 0xFF && t[1] === 0xFE ? 'utf-16le' : t[0] === 0xFE && t[1] === 0xFF ? 'utf-16be' : '';
  if (!e && t.subarray(0, 4096).includes(0)) throw new Error("This isn't a plain text file.");
  if (e) return new TextDecoder(e).decode(t);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(t); } catch { return new TextDecoder('windows-1252').decode(t); }
}
var ownSay = (a = '') => { j('ownMsg').textContent = a; j('ownMsg').hidden = !a; };
/** Says so when the chosen voice still has to be downloaded. */
async function ownVoiceInfo() {
  const a = j('ownVoice').value, t = engines[engineOf(a)], e = await ue('files', 'readonly', o => o.count(t.key)).catch(() => 1);
  if (a === j('ownVoice').value) j('ownLoad').hidden = !!e, j('ownLoad').textContent = `This voice is downloaded once, ${t.mb} MB, before it starts.`;
}
/** Opens the window for a new text, or for changing the text of a library entry. */
async function writeText(a) {
  let t = '';
  if (a) { ne(); const e = await bookFile(a).catch(() => null); if (!e) return wt('The saved copy of this text is gone.', true); t = await e.text(); }
  Object.assign(own, { id: a?.id || '', title: a?.title || '', text: t });
  j('ownHead').textContent = a ? 'Edit text' : 'Add text'; j('ownGo').textContent = a ? 'Save' : 'Save and listen';
  j('ownTitle').value = a ? a.title : own.draft.title; j('ownText').value = a ? t : own.draft.text;
  j('ownVoiceRow').hidden = !!a; j('ownLoad').hidden = true; j('ownKeep').hidden = !a; ownSay();
  if (!a) { j('ownVoice').replaceChildren(...[...j('voice').children].map(e => e.cloneNode(true))); j('ownVoice').value = ft.voice; ownVoiceInfo(); }
  j('own').showModal(); j('ownText').focus(); j('ownText').setSelectionRange(0, 0); j('ownText').scrollTop = 0;
}
async function takeTextFile(a) {
  try {
    const t = await decode(a); if (!hasWords(t)) throw new Error('There are no words in this file.');
    if (!j('own').open) await writeText();
    else if (j('ownText').value.trim() && !confirmOnce(a)) return;
    j('ownText').value = t; ownSay();
    if (!j('ownTitle').value.trim()) j('ownTitle').value = a.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
  } catch (t) { j('own').open ? ownSay(t.message) : wt(t.message, true); }
}
/** A file replaces what is already in the box only when it is chosen twice. */
function confirmOnce(a) {
  const t = a.name + a.size; if (own.sure === t) return own.sure = '', true;
  own.sure = t; ownSay('This replaces the text in the box. Open the file again to go ahead.'); return false;
}
/** Which sentence of the changed text continues where the old one was. */
function samePlace(a, t, e) {
  let s = 0, i = 0; const n = Math.min(a.length, t.length);
  while (s < n && a[s].text === t[s].text) s++;
  while (i < n - s && a[a.length - 1 - i].text === t[t.length - 1 - i].text) i++;
  if (e <= s) return e;
  if (e >= a.length - i) return t.length - a.length + e;
  // changed on both sides: the same sentence, or the one after the nearest earlier sentence that is still there
  const all = new Map(); t.forEach((o, l) => all.has(o.text) ? all.get(o.text).push(l) : all.set(o.text, [l]));
  for (let o = e; o >= 0; o--) {
    const l = all.get(a[o].text)?.reduce((h, c) => Math.abs(c - o) < Math.abs(h - o) ? c : h);
    if (l !== undefined) return o === e ? l : l + 1;
  }
  return s;
}
j('ownForm').onsubmit = async a => {
  a.preventDefault();
  const t = j('ownText').value, e = j('ownTitle').value.trim() || firstWords(t);
  if (!hasWords(t)) return ownSay('Paste or type some text first.'), j('ownText').focus();
  if (j('ownGo').disabled) return; j('ownGo').disabled = true;
  try {
    const s = own.id && (await ue('books', 'readonly', o => o.get(own.id))), i = s ? { ...s, title: e, changed: Date.now(), textAt: t !== own.text ? Date.now() : textTime(s) } : { id: 'text:' + crypto.randomUUID(), type: 'text', title: e, added: Date.now() };
    let lost = 0;
    if (s && t !== own.text) {
      const o = await textPage(own.text), l = await textPage(t), h = re.get('pos:' + s.id, null), c = await readNotes(s.id);
      const was = allText(o.root), now = allText(l.root);
      lost = c.filter(d => findNote(was, d) && !findNote(now, d)).length;
      if (h && l.list.length) { const d = ps?.id === s.id ? it.sent : h.pos >= o.length ? o.list.length : ha(o, h.pos), f = samePlace(o.list, l.list, d); re.set('pos:' + s.id, { ...h, sec: 0, pos: l.list[f]?.pos ?? l.length, len: l.length, last: f >= l.list.length - 1 }); }
    }
    await ue('files', 'readwrite', o => o.put(new Blob([t], { type: 'text/plain' }), 'book:' + i.id));
    await ue('books', 'readwrite', o => o.put(i)); toFolder('index'); navigator.storage?.persist?.();
    if (!s) own.draft = { title: '', text: '' };
    own.saved = true; j('own').close();
    const more = lost ? `${plural(lost, 'highlight')} no longer ${lost === 1 ? 'matches' : 'match'} the text. You can still find ${lost === 1 ? 'it' : 'them'} under Notes.` : '';
    if (s) { if (ht) await da(i); else await lr(); if (more) wt(more); return; }
    const o = j('ownVoice').value, l = engine();
    if (o !== ft.voice) { ft.voice = j('voice').value = o; Te(); if (engine() !== l) await useEngine(); else rr(); }
    await da(i); if (ps?.id === i.id) ar();
  } catch (s) { const o = s.message || "This text couldn't be saved."; j('own').open ? ownSay(o) : wt(o, true); }
  finally { j('ownGo').disabled = false; }
};
j('own').onclose = () => { // Esc keeps an unsaved new text for the next time; Cancel does not
  if (!own.id && !own.saved && !own.dropped) own.draft = { title: j('ownTitle').value, text: j('ownText').value };
  own.saved = own.dropped = false; own.sure = '';
};
j('own').oncancel = a => { // Esc must not lose changes to a saved text
  if (own.id && (j('ownText').value !== own.text || j('ownTitle').value !== own.title)) a.preventDefault(), ownSay('Your changes are not saved yet. Choose Save or Cancel.');
};
j('ownCancel').onclick = () => { own.dropped = true; own.draft = { title: '', text: '' }; j('own').close(); };
j('ownText').onkeydown = a => { if (a.key === 'Enter' && (a.metaKey || a.ctrlKey)) a.preventDefault(), j('ownForm').requestSubmit(); };
j('ownText').oninput = () => ownSay();
j('ownVoice').onchange = ownVoiceInfo;
j('ownOpen').onclick = () => j('ownFile').click();
j('ownFile').onchange = a => { const t = a.target.files[0]; t && takeTextFile(t); a.target.value = ''; };
j('addText').onclick = () => writeText(); j('editText').onclick = () => writeText(ps);
var isTextFile = (a, t) => /\.txt$/i.test(t) || a.type === 'text/plain';
