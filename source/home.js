// Home screen: one line per book, in three groups
async function markBook(a, t) {
  const e = await ue('books', 'readonly', s => s.get(a.id)); if (!e) return;
  Object.assign(a, t); await ue('books', 'readwrite', s => s.put({ ...e, ...t, changed: Date.now() })); toFolder('index');
}
/** The first Play makes a book "Reading". */
function begin() { if (ps && !ps.begun) markBook(ps, { begun: true }); }
function finish() { if (ps && !ps.done) markBook(ps, { begun: true, done: true }); }
/** Once, for books from before these groups: a book that isn't at its very start is being read. */
async function oldBooks() {
  if (re.get('grouped', false)) return;
  for (const a of await ue('books', 'readonly', t => t.getAll()) || []) { const p = re.get('pos:' + a.id, null); if (a.begun === undefined && p && (p.sec || p.pos)) await ue('books', 'readwrite', t => t.put({ ...a, begun: true })); }
  re.set('grouped', true);
}
function drawShelf(all) {
  const make = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
  const row = a => {
    const li = make('li'), open = make('button', 'open'), name = make('span', 'name', a.title), dots = make('button', 'dots'), p = a.p;
    if (a.author) name.append(' ', make('i', '', a.author));
    const kind = a.type === 'text' ? 'Text' : a.type.toUpperCase(), far = !p?.of || a.done || !a.begun ? '' : a.type === 'pdf' ? `page ${p.sec + 1} of ${p.of}` : Math.round(a.type === 'text' ? p.last ? 100 : p.pos / (p.len || 1) * 100 : p.sec / p.of * 100) + '%';
    open.append(name, make('i', 'far', far ? `${kind}, ${far}` : kind)); open.onclick = () => da(a);
    dots.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>'; dots.setAttribute('aria-label', 'Options for ' + a.title); dots.setAttribute('aria-haspopup', 'menu');
    dots.onclick = () => bookMenu(a, li, dots); li.append(open, dots); return li;
  };
  const group = [['Reading', a => a.begun && !a.done], ['Not started', a => !a.begun && !a.done], ['Finished', a => a.done]];
  j('shelf').replaceChildren(...group.flatMap(([t, f]) => { const e = all.filter(f); if (!e.length) return []; const s = make('section'), u = make('ul'); u.append(...e.map(row)); s.append(make('h2', '', t), u); return [s]; }));
}
function bookMenu(a, li, dots) {
  const m = j('menu'), item = (t, f) => { const b = document.createElement('button'); b.setAttribute('role', 'menuitem'); b.textContent = t; b.onclick = () => { m.hidePopover(); f(); }; return b; };
  m.replaceChildren(...a.type === 'text' ? [item('Edit', () => writeText(a))] : [], item(a.done ? 'Move back to Reading' : 'Mark as finished', async () => { await markBook(a, a.done ? { done: false, begun: true } : { done: true }); lr2(); }), item('Remove', () => askRemove(a, li)));
  m.lastChild.className = 'last'; m.showPopover();
  const r = dots.getBoundingClientRect(); m.style.left = Math.max(8, r.right - m.offsetWidth) + 'px'; m.style.top = (r.bottom + m.offsetHeight + 8 > innerHeight ? r.top - m.offsetHeight - 4 : r.bottom + 4) + 'px';
  dots.classList.add('on'); m.ontoggle = t => { if (t.newState === 'closed') dots.classList.remove('on'); }; m.firstChild.focus({ focusVisible: false });
}
j('menu').onkeydown = a => { const t = [...j('menu').children], e = t.indexOf(document.activeElement), s = { ArrowDown: 1, ArrowUp: -1 }[a.key]; if (s) a.preventDefault(), t[(e + s + t.length) % t.length].focus(); };
async function askRemove(a, li) {
  const n = a.type === 'text' ? (await readNotes(a.id)).length : 0, q = document.createElement('span'), yes = document.createElement('button'), no = document.createElement('button'), name = li.querySelector('.name').cloneNode(true);
  q.className = 'ask'; q.textContent = a.type === 'text' ? n ? 'Remove this text and its notes?' : 'Remove this text?' : 'Remove this book?'; yes.textContent = 'Remove'; yes.className = 'yes'; no.textContent = 'Cancel'; no.className = 'plain';
  no.onclick = lr2; yes.onclick = () => removeBook(a); li.replaceChildren(name, q, yes, no); no.focus({ focusVisible: false });
}
async function removeBook(a) {
  const t = { ...re.get('removed', {}), [a.id]: Date.now() }; re.set('removed', t);
  await ue('books', 'readwrite', o => o.delete(a.id)); await ue('files', 'readwrite', o => o.delete('book:' + a.id)); re.del('pos:' + a.id);
  if (a.type === 'text') await saveNotes(a.id, [], a.title);
  toFolder('index'); lr2();
}
/** Draws the home screen again without leaving anything else. */
async function fillShelf() {
  const a = await ue('books', 'readonly', t => t.getAll()) || [];
  drawShelf(a.map(t => ({ ...t, p: re.get('pos:' + t.id, null) })).sort((t, e) => (e.p?.at || e.added) - (t.p?.at || t.added)));
}
async function lr2() { if (document.body.dataset.view === 'library') await fillShelf(); }

// Settings, in a panel that also opens from the home screen
function showSettings() {
  cr(); showFade(); j('voice').value = ft.voice; j('speed').value = String(ft.speed); j('size').value = ft.size;
  for (const [a, t] of [['theme', ft.theme], ['marker', ft.marker]]) document.querySelectorAll(`#settings [name=${a}]`).forEach(e => { e.checked = e.value === t; });
  for (const a of ['extras', 'footnotes', 'citation', 'date', 'number', 'cpu']) j(a).checked = !!ft[a]; j('pageView').checked = !!ft.page;
}
document.querySelectorAll('#settings [name=theme]').forEach(a => { a.onchange = () => { ft.theme = a.value; cr(); Te(); }; });
document.querySelectorAll('#settings [name=marker]').forEach(a => { a.onchange = () => { ft.marker = a.value; cr(); showFade(); Te(); ht && ge(); }; });
j('setBtn').addEventListener('click', () => { if (j('settings').hidden) return; const a = document.querySelector('header').getBoundingClientRect().bottom, t = j('player').offsetHeight || 0; j('settings').style.top = a + 'px'; j('settings').style.maxHeight = innerHeight - a - t + 'px'; });
var closeSettings = () => { if (j('settings').contains(document.activeElement)) document.activeElement.blur(); j('settings').hidden = true; j('setBtn').setAttribute('aria-expanded', false); };
addEventListener('pointerdown', a => { if (!j('settings').hidden && !a.target.closest('#settings, #setBtn, dialog')) closeSettings(); });
addEventListener('keydown', a => { if (a.key === 'Escape' && !j('settings').hidden) a.stopImmediatePropagation(), closeSettings(); }, true);
/** The marker lies under the highlight colours. */
var nowRange = null;
function nowMark(a) { const t = new Highlight(a); t.priority = -2; nowRange = a; drawHere(); return t; }
/** Highlighted words inside the marked sentence keep their full text colour while the rest is faded. */
function drawHere() {
  if (!window.CSS?.highlights) return;
  CSS.highlights.delete('here'); const a = nowRange, l = [];
  if (!a?.startContainer.isConnected) return;
  for (const [, t] of noteBox.ranges) {
    if (!t.startContainer.isConnected || t.compareBoundaryPoints(Range.END_TO_START, a) >= 0 || t.compareBoundaryPoints(Range.START_TO_END, a) <= 0) continue;
    const e = document.createRange(), s = t.compareBoundaryPoints(Range.START_TO_START, a) > 0 ? t : a, n = t.compareBoundaryPoints(Range.END_TO_END, a) < 0 ? t : a;
    e.setStart(s.startContainer, s.startOffset); e.setEnd(n.endContainer, n.endOffset); l.push(e);
  }
  if (l.length) { const t = new Highlight(...l); t.priority = 1; CSS.highlights.set('here', t); }
}
/** How far the other sentences fade into the background, in percent. Each marker style keeps its own setting. */
function showFade() {
  const a = ft.fade[ft.marker] ?? 0, t = ft.marker === 'faded' ? 15 + .7 * a : .85 * a, e = document.documentElement.style;
  j('fade').value = a; e.setProperty('--fade', t + '%'); e.setProperty('--fadeN', t / 100); e.setProperty('--fadeInk', t * .55 + '%');
}
j('fade').oninput = a => { ft.fade = { ...ft.fade, [ft.marker]: +a.target.value }; showFade(); Te(); };

// "Page 12 of 300": the number can be typed over
var pageBox = document.createElement('input'), pageEnd = document.createTextNode('');
Object.assign(pageBox, { id: 'page', inputMode: 'numeric', autocomplete: 'off' }); pageBox.setAttribute('aria-label', 'Page number');
var widthOf = () => { pageBox.style.width = Math.max(2, pageBox.value.length) + 1.4 + 'ch'; };
function showWhere(a) {
  if (ht.kind !== 'pdf') { j('where').textContent = a; return; }
  if (!j('where').contains(pageBox)) j('where').replaceChildren('Page ', pageBox, pageEnd);
  pageEnd.data = ` of ${ht.count}`; if (document.activeElement !== pageBox) pageBox.value = it.sec + 1, widthOf();
}
pageBox.oninput = widthOf; pageBox.onclick = () => { pageBox.select(); setTimeout(() => { if (document.activeElement === pageBox && pageBox.value === String(it.sec + 1)) pageBox.select(); }); }; // Chrome drops a selection that was clicked on just after the click
pageBox.onblur = () => { if (ht) pageBox.value = it.sec + 1, widthOf(); };
pageBox.onkeydown = a => {
  if (a.key === 'Escape') a.stopPropagation(), pageBox.blur(); if (a.key !== 'Enter') return;
  a.preventDefault(); const t = /^\s*\d+\s*$/.test(pageBox.value) ? +pageBox.value : 0;
  if (t < 1 || t > ht.count) { wt(`Enter a page from 1 to ${ht.count}.`, true); pageBox.value = it.sec + 1; widthOf(); return pageBox.select(); }
  if (t - 1 !== it.sec) qt(t - 1, 0).then?.(() => pageBox.blur()); pageBox.blur(); pageBox.value = t; widthOf();
};

/** The open book's highlights and notes as plain text, for reading. */
function notesAsText() {
  const a = noteBox.list, t = [ps.title]; if (ps.author) t.push(ps.author); let e = null;
  for (const s of a) { const p = notePlace(s); if (p !== e && ht.kind !== 'text') e = p, t.push('', p); t.push('', `“${s.quote.replace(/\s+/g, ' ').trim()}”${s.color ? ` (${colorName(s.color)})` : ''}`); if (s.text) t.push(s.text); }
  saveAs(new Blob([t.join('\n') + '\n'], { type: 'text/plain' }), `${clean(ps.title).slice(0, 60)} notes.txt`);
}
function saveAs(a, name) { const t = URL.createObjectURL(a), e = document.createElement('a'); e.href = t; e.download = name; e.click(); setTimeout(() => URL.revokeObjectURL(t), 6e4); }
j('noteText2').onclick = notesAsText;

// At a web address the app keeps a copy of itself, so that it opens without internet (sw.js). A file on the Mac needs none.
if (location.protocol.startsWith('http')) navigator.serviceWorker?.register('sw.js', { updateViaCache: 'none' }).catch(a => console.warn('offline copy', a));
