/* ---------- notes and full screen: joined to the reader's own scope ---------- */
var noteBox = { list: [], draft: null, resume: false, ranges: [], open: null, show: new Set() };
// Highlight colours in the order of the keys 1 to 4; the names can be changed
var COLORS = { yellow: 'Yellow', green: 'Green', blue: 'Blue', pink: 'Pink' };
var colorName = c => ft.colorNames?.[c] || COLORS[c];
var plural = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;
/** "3 highlights, 1 note": a highlight with text counts as a note. */
var markCount = a => { const t = a.filter(e => e.text).length, h = a.length - t; return [h && plural(h, 'highlight'), t && plural(t, 'note')].filter(Boolean).join(', '); };
var noteKey = a => 'notes:' + a;
var readNotes = a => ue('files', 'readonly', t => t.get(noteKey(a))).then(t => t?.notes || []).catch(() => []);
var allText = a => { let t = '', e = []; for (let s = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), n; n = s.nextNode();) e.push([n, t.length]), t += n.data; return { text: t, nodes: e }; };
var toRange = (a, t, e) => {
  const at = (n, end) => { let r = a.nodes[0]; for (const o of a.nodes) if (end ? o[1] < n : o[1] <= n) r = o; else break; return [r[0], Math.min(n - r[1], r[0].length)]; };
  const s = document.createRange(); s.setStart(...at(t)); s.setEnd(...at(e, true)); return s;
};
// Finds a note's passage again: same spot first, then the same words with the same neighbours
function findNote(a, t) {
  const { text: e } = a, q = t.quote;
  if (!q || !a.nodes.length) return null;
  if (e.substr(t.start, q.length) === q) return toRange(a, t.start, t.start + q.length);
  const loose = new RegExp(q.trim().split(/\s+/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g');
  let best = null, top = -1;
  for (const m of e.matchAll(loose)) {
    const near = (x, y) => { let n = 0; while (n < x.length && n < y.length && x[n] === y[n]) n++; return n; }, back = s => [...s].reverse().join('');
    const score = near(back(e.slice(0, m.index)), back(t.before || '')) + near(e.slice(m.index + m[0].length), t.after || '') + 1 / (1 + Math.abs(m.index - t.start));
    if (score > top) top = score, best = m;
  }
  return best && toRange(a, best.index, best.index + best[0].length);
}
var notePlace = a => ht ? ht.kind === 'pdf' ? `Page ${a.sec + 1}` : ht.label(a.sec) : '';
var noteOrder = (a, t) => a.sec - t.sec || a.start - t.start;
/** seen: what this window knew before; a note that only another window has is kept, not deleted. */
async function saveNotes(a = ps?.id, t = noteBox.list, e = ps?.title, seen = null) {
  try {
    const old = await getFile(noteKey(a)), gone = { ...old?.gone }, ids = new Set(t.map(s => s.id)); // deleted ones are remembered, so that the folder doesn't bring them back
    for (const s of old?.notes || []) if (!ids.has(s.id)) seen && !seen.has(s.id) ? t.push(s) : gone[s.id] = Date.now();
    t.sort(noteOrder);
    for (const s of t) if (gone[s.id]) delete gone[s.id], s.changed = Date.now(); // it was brought back
    await putFile(noteKey(a), { v: 1, title: e, notes: t, gone }); navigator.storage?.persist?.(); toFolder('notes:' + a); return true;
  }
  catch { wt("That couldn't be saved. Chrome's storage may be full or blocked.", true); return false; }
}
async function loadNotes() {
  const a = ps, t = await readNotes(a.id);
  if (a !== ps) return;
  noteBox.list = t.sort(noteOrder); drawNotes(); listNotes();
}
function drawNotes() { drawMarks(); drawHere(); }
function drawMarks() {
  const a = j('marks'); a.replaceChildren(); noteBox.ranges = [];
  for (const c of ['noted', ...Object.keys(COLORS).map(o => 'ink-' + o)]) window.CSS?.highlights?.delete(c);
  if (noteBox.open && (noteBox.open.sec !== Ce || !noteBox.list.includes(noteBox.open))) hideTools();
  if (!ht || Ce < 0) return;
  const t = noteBox.list.filter(o => o.sec === Ce); if (!t.length) return;
  const e = allText(j('text')), i = j('view'), n = i.getBoundingClientRect(), r = j('text').getBoundingClientRect(), sets = {};
  let last = -99;
  for (const o of t) {
    const l = findNote(e, o); o.lost = !l; if (!l) continue;
    noteBox.ranges.push([o, l]); (sets[COLORS[o.color] ? 'ink-' + o.color : 'noted'] ??= []).push(l);
    const h = o.text && l.getClientRects()[0]; if (!h) continue; // the sign in the margin is for notes only
    const c = document.createElement('button');
    let y = h.top - n.top + i.scrollTop + h.height / 2 - 16; if (y < last + 34) y = last + 34; last = y;
    c.style.top = y + 'px'; c.style.left = Math.min(r.right - n.left + 6, n.width - 52) + 'px';
    c.setAttribute('aria-label', 'Open note: ' + o.text.slice(0, 80)); c.title = o.text;
    c.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 4h16v12h-8l-5 4v-4H4z"/></svg>';
    c.onclick = () => editNote(o); a.append(c);
  }
  // below the marker of the sentence being read, which only darkens what is under it
  if (window.CSS?.highlights) for (const [c, l] of Object.entries(sets)) { const o = new Highlight(...l); o.priority = -1; CSS.highlights.set(c, o); }
}
function swatch(c, tag = 'span') { const a = document.createElement(tag); a.className = 'dot'; a.dataset.color = c; return a; }
/** Buttons that show only the chosen colours; none chosen means all. */
function drawFilter() {
  const a = j('noteFilter'), t = noteBox.list, e = noteBox.show, on = document.activeElement?.dataset?.pick;
  a.hidden = j('namesBtn').hidden = !t.length;
  const b = (c, name, n) => {
    const s = document.createElement('button'), i = document.createElement('span'); s.dataset.pick = c; s.setAttribute('aria-pressed', c ? e.has(c) : !e.size);
    i.textContent = `${name} ${n}`; s.append(...c ? [swatch(c), i] : [i]);
    s.onclick = () => { c ? e.delete(c) || e.add(c) : e.clear(); listNotes(); };
    return s;
  };
  a.replaceChildren(b('', 'All', t.length), ...Object.keys(COLORS).map(c => b(c, colorName(c), t.filter(s => s.color === c).length)));
  if (on !== undefined) a.querySelector(`[data-pick="${on}"]`)?.focus();
}
function listNotes() {
  const a = j('noteList'), all = noteBox.list, t = all.filter(s => !noteBox.show.size || noteBox.show.has(s.color)); let e = -1;
  j('noteNone').hidden = !!all.length; j('noteOut').hidden = j('noteText2').hidden = !all.length; j('noteFew').hidden = !all.length || !!t.length;
  drawFilter();
  a.replaceChildren(...t.flatMap(s => {
    const i = [];
    if (s.sec !== e) { e = s.sec; const c = document.createElement('h3'); c.textContent = notePlace(s); c.dataset.sec = e; i.push(c); }
    const n = document.createElement('div'), r = document.createElement('button'), o = document.createElement('q'), l = document.createElement('button'), h = document.createElement('button');
    n.className = 'one'; r.className = 'go'; const mark = document.createElement('span'); mark.className = 'ink'; if (s.color) mark.dataset.color = s.color; mark.textContent = s.quote.replace(/\s+/g, ' ').trim(); o.append(mark); r.append(o);
    if (s.text) { const c = document.createElement('span'); c.className = 'said'; c.textContent = s.text; r.append(c); }
    r.onclick = () => gotoNote(s);
    l.className = h.className = 'plain'; l.textContent = s.text ? 'Edit' : 'Add note'; l.onclick = () => editNote(s);
    h.textContent = 'Delete'; h.onclick = () => { if (h.dataset.sure) dropNote(s); else { h.dataset.sure = 1; h.textContent = 'Click again to delete'; setTimeout(() => { delete h.dataset.sure; h.textContent = 'Delete'; }, 4e3); } };
    n.append(r, l, h); i.push(n); return i;
  }));
}
async function keepNotes(t) { const e = noteBox.list; noteBox.list = t.sort(noteOrder); const s = await saveNotes(ps?.id, noteBox.list, ps?.title, new Set(e.map(n => n.id))); if (!s) noteBox.list = e; drawNotes(); listNotes(); return s; }
async function dropNote(a) { await keepNotes(noteBox.list.filter(t => t !== a)); }
async function gotoNote(a) {
  const t = await Mt(a.sec); if (!t) return;
  const e = findNote(allText(t.root), a);
  let s = 0;
  if (e) { s = t.list.findIndex(i => tr(i).comparePoint(e.startContainer, e.startOffset) <= 0); s = s < 0 ? Math.max(0, t.list.length - 1) : headOf(t.list, s); }
  await qt(a.sec, s, false);
  if (!e) return wt("The marked passage couldn't be found any more, so this is the start of its page or chapter.");
  const i = findNote(allText(j('text')), a)?.getBoundingClientRect(), n = j('view').getBoundingClientRect();
  if (i && (i.top < n.top + 40 || i.bottom > n.bottom - 60)) j('view').scrollBy({ top: i.top - n.top - n.height * .28 });
  if (innerWidth < 900) showNotes(false);
}
function picked() {
  const a = getSelection(); if (!a.rangeCount || a.isCollapsed) return null;
  const t = a.getRangeAt(0); if (!j('text').contains(t.commonAncestorContainer)) return null;
  return t.toString().trim() ? t : null;
}
function newNote(a) {
  const t = allText(j('text')), e = document.createRange(); e.selectNodeContents(j('text')); e.setEnd(a.startContainer, a.startOffset);
  let s = e.toString().length, i = a.toString(); s += i.length - i.trimStart().length; i = i.trim();
  return { id: crypto.randomUUID?.() || Date.now() + '-' + Math.random(), sec: Ce, start: s, quote: i, before: t.text.slice(Math.max(0, s - 40), s), after: t.text.substr(s + i.length, 40), text: '', made: Date.now(), fresh: true };
}
function editNote(a) {
  noteBox.draft = a; noteBox.resume = kt; kt && ne();
  hideTools(); const c = a.color || (a.fresh ? 'yellow' : '');
  j('noteColors').replaceChildren(...Object.keys(COLORS).map(e => { const l = document.createElement('label'), i = document.createElement('input'), n = document.createElement('span'); i.type = 'radio'; i.name = 'noteColor'; i.value = e; i.checked = e === c; n.textContent = colorName(e); l.append(i, swatch(e), n); return l; }));
  j('noteQuote').textContent = a.quote.replace(/\s+/g, ' ').trim(); j('noteText').value = a.text; j('noteHead').textContent = a.text ? 'Note' : 'New note'; j('noteEdit').showModal(); j('noteText').focus();
}
async function noteFromHere() {
  if (!ht) return;
  const a = picked(); if (a) return editNote(newNote(a));
  const t = (await Mt(it.sec))?.list[it.sent]; if (t && Ce === it.sec) editNote(newNote(tr(t.all)));
}
j('noteForm').onsubmit = async a => {
  a.preventDefault(); const t = noteBox.draft; if (!t) return;
  const { fresh, lost, ...e } = t, s = { ...e, text: j('noteText').value.trim(), changed: Date.now() }, c = document.querySelector('#noteColors :checked')?.value;
  if (c) s.color = c;
  if (!await keepNotes([...noteBox.list.filter(n => n.id !== s.id), s])) return;
  getSelection().removeAllRanges(); j('noteEdit').close();
};
j('noteCancel').onclick = () => j('noteEdit').close();
j('noteEdit').addEventListener('close', () => { noteBox.draft = null; if (noteBox.resume && ht) ui(); noteBox.resume = false; });
j('noteText').onkeydown = a => { if (a.key === 'Enter' && (a.metaKey || a.ctrlKey)) a.preventDefault(), j('noteForm').requestSubmit(); };
/** The highlighting buttons: for selected text, or for a highlight that was clicked. */
function placeTools() {
  const n = noteBox.open, a = n ? noteBox.ranges.find(e => e[0] === n)?.[1] : !noteBox.draft && ht && picked(), t = j('tools');
  if (!a) return hideTools();
  if (t.hidden) t.replaceChildren(...Object.keys(COLORS).map((c, i) => {
    const b = document.createElement('button'); b.append(swatch(c)); b.title = `${colorName(c)} (${i + 1})`; b.setAttribute('aria-label', 'Highlight: ' + colorName(c));
    if (n) b.setAttribute('aria-pressed', n.color === c);
    b.onclick = () => ink(c); return b;
  }), j('addNote'), j('dropInk')), t.hidden = false;
  j('addNote').textContent = n?.text ? 'Edit note' : 'Add note'; j('dropInk').hidden = !n; if (!j('dropInk').dataset.sure) j('dropInk').textContent = 'Remove';
  const e = [...a.getClientRects()], s = e.at(-1), v = j('view').getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
  if (!s || n && (s.bottom < v.top || e[0].top > v.bottom)) return hideTools();
  const low = innerHeight - j('player').offsetHeight - h - 8, y = s.bottom + 8;
  t.style.left = Math.max(8, Math.min(innerWidth - w - 8, s.right - w / 2)) + 'px';
  t.style.top = Math.max(8, y <= low ? y : e[0].top - h - 8 > v.top ? Math.min(low, e[0].top - h - 8) : low) + 'px';
}
function hideTools() { j('tools').hidden = true; noteBox.open = null; delete j('dropInk').dataset.sure; }
/** Highlights the selected text, or gives the clicked highlight another colour. */
async function ink(c) {
  const a = picked(), made = !noteBox.open && a && newNote(a);
  const n = noteBox.open || made && noteBox.list.find(o => o.sec === made.sec && o.start === made.start && o.quote === made.quote);
  if (!n && !made) return;
  const { fresh, lost, ...t } = n || made;
  hideTools(); getSelection().removeAllRanges();
  await keepNotes([...noteBox.list.filter(e => e !== n), { ...t, color: c, changed: Date.now() }]);
}
document.addEventListener('selectionchange', () => { if (!noteBox.open && !picked()) hideTools(); });
addEventListener('mouseup', a => { if (!j('tools').contains(a.target)) setTimeout(() => { if (picked()) { if (noteBox.open) hideTools(); placeTools(); } }); });
addEventListener('mousedown', a => { if (noteBox.open && !j('tools').contains(a.target)) hideTools(); });
addEventListener('keyup', a => a.shiftKey && picked() && placeTools());
j('view').addEventListener('scroll', () => { j('tools').hidden || placeTools(); }, { passive: true });
j('tools').onmousedown = j('play').onmousedown = a => a.preventDefault(); // keeps the text selected
j('text').addEventListener('click', a => {
  if (a.target.closest('a') || picked()) return;
  const t = document.caretRangeFromPoint?.(a.clientX, a.clientY); if (!t) return;
  const e = noteBox.ranges.filter(([, s]) => s.isPointInRange(t.startContainer, t.startOffset)).sort((s, i) => s[0].quote.length - i[0].quote.length)[0];
  if (e) hideTools(), noteBox.open = e[0], placeTools();
});
j('addNote').onclick = () => { const a = noteBox.open || picked(); a && editNote(noteBox.open || newNote(a)); };
j('dropInk').onclick = () => {
  const a = noteBox.open, b = j('dropInk'); if (!a) return;
  if (a.text && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Click again, the note goes too'; placeTools(); return; }
  hideTools(); dropNote(a);
};
// Names for the colours, if wanted
j('namesBtn').onclick = () => {
  j('nameList').replaceChildren(...Object.keys(COLORS).map(c => { const l = document.createElement('label'), i = document.createElement('input'); i.name = c; i.maxLength = 30; i.placeholder = COLORS[c]; i.value = ft.colorNames?.[c] || ''; i.setAttribute('aria-label', 'Name for ' + COLORS[c]); l.append(swatch(c), i); return l; }));
  j('namesEdit').showModal();
};
j('namesForm').onsubmit = a => {
  a.preventDefault(); ft.colorNames = Object.fromEntries([...new FormData(a.target)].map(([c, n]) => [c, n.trim()]).filter(([, n]) => n));
  Te(); listNotes(); j('namesEdit').close();
};
j('namesCancel').onclick = () => j('namesEdit').close();
function showNotes(a = j('notes').hidden) {
  j('notes').hidden = !a; j('notesBtn').setAttribute('aria-expanded', a);
  if (a) { j('settings').hidden = true; j('setBtn').setAttribute('aria-expanded', false); const t = [...document.querySelectorAll('#noteList h3')].filter(e => +e.dataset.sec <= it.sec).at(-1); t?.scrollIntoView({ block: 'start' }); }
}
j('notesBtn').onclick = () => showNotes();
j('setBtn').addEventListener('click', () => { j('settings').hidden || showNotes(false); });
new ResizeObserver(() => { ht && noteBox.list.length && drawNotes(); }).observe(j('text'));

// Backup file: every book's notes, or one book's
async function exportNotes(a) {
  const t = await ue('books', 'readonly', o => o.getAll()) || [], e = [], s = await ue('files', 'readonly', o => o.getAllKeys());
  for (const o of s) if (String(o).startsWith('notes:')) {
    const l = o.slice(6); if (a && l !== a) continue;
    const h = await ue('files', 'readonly', c => c.get(o)); h?.notes?.length && e.push({ book: l, title: t.find(c => c.id === l)?.title || h.title || l, notes: h.notes.map(({ fresh, lost, ...c }) => c) });
  }
  if (!e.length) return wt('There is nothing to export yet.');
  const i = URL.createObjectURL(new Blob([JSON.stringify({ app: 'Book Reader', kind: 'notes', version: 1, colorNames: ft.colorNames, books: e }, null, 1)], { type: 'application/json' }));
  const n = document.createElement('a'), r = a ? (e[0].title.replace(/[^\p{L}\p{N} -]/gu, '').trim().slice(0, 60) || 'Book') + ' notes' : 'reed notes';
  n.href = i; n.download = `${r} ${new Date().toLocaleDateString('sv')}.json`; n.click(); setTimeout(() => URL.revokeObjectURL(i), 6e4);
}
async function importNotes(a) {
  try {
    const t = JSON.parse(await a.text()); if (t?.kind !== 'notes' || !Array.isArray(t.books)) throw 0;
    const e = await ue('books', 'readonly', n => n.getAll()) || []; let s = 0, i = 0;
    for (const n of t.books) {
      const r = e.find(c => c.id === n.book) || e.find(c => c.title === n.title), o = r?.id || String(n.book), l = new Map((await readNotes(o)).map(c => [c.id, c]));
      for (const c of n.notes || []) {
        if (!c || typeof c.quote !== 'string' || !Number.isInteger(c.sec) || c.sec < 0) continue;
        const d = l.get(c.id); if (d && (d.changed || 0) >= (c.changed || 0)) { i++; continue; }
        l.set(String(c.id), { id: String(c.id), sec: c.sec, start: +c.start || 0, quote: c.quote, before: String(c.before || ''), after: String(c.after || ''), text: String(c.text || ''), ...COLORS[c.color] && { color: c.color }, made: +c.made || Date.now(), changed: +c.changed || Date.now() }); s++;
      }
      if (!await saveNotes(o, [...l.values()].sort(noteOrder), r?.title || String(n.title || ''))) return;
    }
    // names from the file, unless this browser already has its own
    if (t.colorNames && typeof t.colorNames === 'object' && !Object.keys(ft.colorNames || {}).length) ft.colorNames = Object.fromEntries(Object.keys(COLORS).filter(c => typeof t.colorNames[c] === 'string' && t.colorNames[c].trim()).map(c => [c, t.colorNames[c].trim().slice(0, 30)])), Te();
    if (ht) await loadNotes(); else await lr();
    wt(`${plural(s, 'item')} imported${i ? `, ${i} already here` : ''}.`);
  } catch { wt("That file isn't a notes export from this app.", true); }
}
j('noteOut').onclick = () => exportNotes(ps?.id); 
j('noteIn').onclick = () => j('noteFile').click();
j('noteFile').onchange = a => { const t = a.target.files[0]; t && importNotes(t); a.target.value = ''; };

// Full screen: only the text. The controls return while the mouse moves.
var peekTimer = 0;
let tabbed = false; // moving through the controls with the Tab key
addEventListener('keydown', a => { if (a.key === 'Tab') tabbed = true; }, true);
/** In full screen: is the player in use, so that it must not hide? */
function playerBusy() {
  if (j('player').matches(':hover') || tabbed && j('player').contains(document.activeElement)) return true;
  try { return !!document.querySelector('#player select:open'); } catch { return false; }
}
function peek(a = 700) {
  if (!document.body.dataset.full) return;
  document.body.dataset.peek = '1'; clearTimeout(peekTimer);
  peekTimer = setTimeout(() => { if (playerBusy()) return peek(); if (j('player').contains(document.activeElement)) document.activeElement.blur(); delete document.body.dataset.peek; }, a);
}
/** The same for the top bar, which also stays while something opened from it is open. */
let topTimer = 0;
function topBusy() { return j('settings').hidden === false || !j('side').hidden || !j('notes').hidden || document.querySelector('header').matches(':hover') || tabbed && document.querySelector('header').contains(document.activeElement); }
function peekTop(a = 700) {
  if (!document.body.dataset.full) return;
  document.body.style.setProperty('--head', document.querySelector('header').offsetHeight + 'px');
  document.body.dataset.top = '1'; clearTimeout(topTimer);
  topTimer = setTimeout(() => { if (topBusy()) return peekTop(); if (document.querySelector('header').contains(document.activeElement)) document.activeElement.blur(); delete document.body.dataset.top; }, a);
}
/** The mouse pointer shows while it moves; the player and the top bar only when it enters the strip where they sit. */
let cursorTimer = 0;
function pointerMoved(y) {
  if (!document.body.dataset.full) return;
  tabbed = false;
  document.body.dataset.cursor = '1'; clearTimeout(cursorTimer);
  cursorTimer = setTimeout(() => { delete document.body.dataset.cursor; }, 2500);
  if (y >= innerHeight - j('player').offsetHeight) peek();
  if (y <= document.querySelector('header').offsetHeight) peekTop();
}
let sideWas = true;
function setFull(a) {
  const t = document.body, e = j('view'); if (!!t.dataset.full === a || a && !ht) return;
  const s = e.getBoundingClientRect(), i = document.caretRangeFromPoint?.(j('text').getBoundingClientRect().left + 40, s.top + 60), n = i && j('text').contains(i.startContainer) ? i.getBoundingClientRect().top - s.top : null;
  a ? t.dataset.full = '1' : (delete t.dataset.full, delete t.dataset.peek, delete t.dataset.top, delete t.dataset.cursor); clearTimeout(peekTimer); clearTimeout(topTimer);
  if (a) closeSettings(), showNotes(false), sideWas = j('side').hidden, document.activeElement?.blur?.();
  j('side').hidden = a || sideWas; j('tocBtn').setAttribute('aria-expanded', !j('side').hidden);
  const back = () => { if (n === null) return; const r = i.getBoundingClientRect(); if (r.top || r.height) e.scrollTop += r.top - e.getBoundingClientRect().top - n; drawNotes(); };
  requestAnimationFrame(back); setTimeout(back, 350);
}
function full(a = !document.body.dataset.full) {
  if (!ht) return;
  if (a) { setFull(true); document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); }
  else { setFull(false); document.fullscreenElement && document.exitFullscreen().catch(() => {}); }
}
document.addEventListener('fullscreenchange', () => { document.fullscreenElement || setFull(false); });
j('fullBtn').onclick = () => full(); j('fullOut').onclick = () => full(false);
let peekAt = null;
addEventListener('mousemove', a => { const t = peekAt; peekAt = [a.screenX, a.screenY]; if (t && Math.hypot(a.screenX - t[0], a.screenY - t[1]) > 2) pointerMoved(a.clientY); }, { passive: true });
j('player').addEventListener('focusin', () => peek());
document.querySelector('header').addEventListener('focusin', () => peekTop());
// in full screen the contents and the notes lie over the text: a click beside them, or on a chapter, closes them
addEventListener('pointerdown', a => { if (document.body.dataset.full && !a.target.closest('#side,#notes,header,#player,#tools,#menu,dialog')) j('side').hidden || j('tocBtn').click(), j('notes').hidden || showNotes(false); });
j('toc').addEventListener('click', a => { if (document.body.dataset.full && a.target.closest('button')) j('side').hidden || j('tocBtn').click(); });
addEventListener('keydown', a => {
  if (!ht || a.metaKey || a.ctrlKey || a.altKey || document.querySelector('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(a.target.tagName)) return;
  if (a.key === 'f' || a.key === 'F') a.preventDefault(), full();
  else if (a.key === 'n' || a.key === 'N') a.preventDefault(), noteFromHere();
  else if (/^[1-4]$/.test(a.key) && (noteBox.open || picked())) a.preventDefault(), ink(Object.keys(COLORS)[a.key - 1]);
  else if (a.key === 'Escape' && !j('tools').hidden) hideTools(), getSelection().removeAllRanges();
  else if (a.key === 'Escape') document.body.dataset.full ? full(false) : j('notes').hidden || showNotes(false);
});

// back from another window: show what was added there
document.addEventListener('visibilitychange', () => { if (!document.hidden && ht && !noteBox.draft && !noteBox.open) loadNotes(); });
