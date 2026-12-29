// The folder on the Mac is the main store: library.json (books, places, settings), books/ and notes/.
// Chrome keeps a working copy, so that the home screen is there at once. Both sides are merged, never just replaced.
var box = { dir: null, state: 'none', asked: false, asking: null, queue: Promise.resolve(), todo: new Set(), timer: 0 };
var getFile = (key) => ue('files', 'readonly', t => t.get(key));
var putFile = (key, v) => ue('files', 'readwrite', t => t.put(v, key));
var boxError = a => a?.name === 'NotAllowedError' || a?.name === 'SecurityError' ? 'locked' : a?.name === 'NotFoundError' ? 'missing' : 'failed';
function setBox(a) { box.state = a; showBox(); }

async function readJson(dir, name) {
  let f; try { f = await (await dir.getFileHandle(name)).getFile(); } catch (a) { if (a.name === 'NotFoundError') { await dir.keys().next(); return null; } throw a; }
  const t = await f.text(); if (!t.trim()) return null;
  try { return JSON.parse(t); } catch { await writeFile(dir, name.replace(/\.json$/, '') + ` damaged ${Date.now()}.json`, t); return null; } // the unreadable file is kept next to the new one
}
async function writeFile(dir, name, data) {
  const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
  try { await w.write(data); await w.close(); } catch (a) { await w.abort().catch(() => {}); throw a; }
}
var sub = (dir, name) => dir.getDirectoryHandle(name, { create: true });
var asJson = a => JSON.stringify(a, null, 1);

// Settings: every changed one gets its own time, so that a fresh browser never overrules the folder with its defaults
var settingsAt = re.get('settingsAt', null) || Object.fromEntries(Object.keys(re.get('settings', {})).map(k => [k, 1]));
var lastSettings = JSON.stringify(ft);
function stampSettings() {
  const a = JSON.parse(lastSettings); let t = false;
  for (const k of new Set([...Object.keys(a), ...Object.keys(ft)])) if (JSON.stringify(a[k]) !== JSON.stringify(ft[k])) settingsAt[k] = Date.now(), t = true;
  lastSettings = JSON.stringify(ft); re.set('settingsAt', settingsAt); if (t) toFolder('index');
}

var bookTime = a => Math.max(a?.changed || 0, a?.added || 0);
var textTime = a => a.textAt || a.changed || a.added || 0;
var latest = (a, t, f) => !a ? t : !t ? a : f(t) > f(a) ? t : a;
function mergeNotes(a, t) {
  const when = o => o.changed || o.made || 0, gone = { ...a?.gone }, all = new Map();
  for (const [o, l] of Object.entries(t?.gone || {})) gone[o] = Math.max(gone[o] || 0, l);
  for (const o of [...a?.notes || [], ...t?.notes || []]) all.set(o.id, latest(all.get(o.id), o, when));
  return { gone, notes: [...all.values()].filter(o => !(gone[o.id] >= when(o))).sort(noteOrder) };
}
var clean = a => a.normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 90).trim() || 'Untitled';
/** A readable file name for a book and its notes that no other book has. */
function stemFor(index, id, title) {
  if (index.names[id]) return index.names[id];
  const base = clean(id.startsWith('text:') ? title || 'Text' : id.replace(/\|\d+$/, '').replace(/\.(epub|pdf)$/i, '')), taken = new Set(Object.values(index.names).map(o => o.toLowerCase()));
  let t = base; for (let n = 2; taken.has(t.toLowerCase()); n++) t = `${base} (${n})`;
  return index.names[id] = t;
}
var bookFileName = (index, a) => stemFor(index, a.id, a.title) + ({ pdf: '.pdf', text: '.txt' }[a.type] || '.epub');

/** Books, places and settings on both sides become the same. Returns true if Chrome's side changed. */
async function syncIndex(dir) {
  const old = await readJson(dir, 'library.json'), index = { app: 'reed', version: 1, ...old, books: { ...old?.books }, removed: { ...old?.removed }, names: { ...old?.names }, files: { ...old?.files } };
  const before = JSON.stringify(old), mine = new Map((await ue('books', 'readonly', t => t.getAll()) || []).map(a => [a.id, a])), gone = re.get('removed', {});
  let news = false;
  for (const [a, t] of Object.entries(gone)) index.removed[a] = Math.max(index.removed[a] || 0, t);
  for (const id of new Set([...mine.keys(), ...Object.keys(index.books)])) {
    const { place, ...there } = index.books[id] || {}, a = mine.get(id), b = there.id ? there : null, win = latest(a, b, bookTime);
    if ((index.removed[id] || 0) >= bookTime(win)) {
      if (index.files[id]) await (await sub(dir, 'books')).removeEntry(index.files[id].name).catch(() => {});
      delete index.files[id]; delete index.books[id];
      if (a) { await ue('books', 'readwrite', t => t.delete(id)); await ue('files', 'readwrite', t => t.delete('book:' + id)); re.del('pos:' + id); news = true; }
      continue;
    }
    if (win !== a) {
      if (a && win.type === 'text' && textTime(win) > textTime(a)) await ue('files', 'readwrite', t => t.delete('book:' + id));
      await ue('books', 'readwrite', t => t.put(win)); news = true;
    }
    const p = re.get('pos:' + id, null), q = latest(p, place, o => o.at || 0);
    if (q && q !== p) re.set('pos:' + id, q), news = true;
    index.books[id] = { ...win, ...q && { place: q } };
    const f = index.files[id];
    if (!f || win.type === 'text' && textTime(win) > f.at) {
      const blob = await getFile('book:' + id); if (!blob) continue;
      const name = f?.name || bookFileName(index, win), d = await sub(dir, 'books');
      await writeFile(d, name, blob);
      if ((await (await d.getFileHandle(name)).getFile()).size !== blob.size) throw new Error('The copy of ' + win.title + ' is incomplete.');
      index.files[id] = { name, at: textTime(win) };
    }
  }
  index.settings = { ...old?.settings }; let set = false;
  for (const k of new Set([...Object.keys(ft), ...Object.keys(index.settings)])) {
    const s = index.settings[k], t = settingsAt[k] || 0;
    if (s && s.at > t) { if (JSON.stringify(ft[k]) !== JSON.stringify(s.value)) ft[k] = s.value, set = true; settingsAt[k] = s.at; }
    else if (t && (!s || t > s.at)) index.settings[k] = { value: ft[k], at: t };
  }
  if (set) { const v = j('voice').value; showSettings(); lastSettings = JSON.stringify(ft); re.set('settings', ft); if (engineOf(v) !== engine()) await useEngine(); }
  re.set('settingsAt', settingsAt); re.set('removed', index.removed);
  if (JSON.stringify(index) !== before) await writeFile(dir, 'library.json', asJson(index));
  box.index = index; return news || set;
}
/** One book's notes on both sides become the same. */
async function syncNotes(dir, id, there) {
  const d = await sub(dir, 'notes'); let mine = await getFile(noteKey(id)); const title = box.index.books[id]?.title || mine?.title || there?.title || '';
  const known = !!box.index.names[id], name = stemFor(box.index, id, title) + '.json'; there ??= await readJson(d, name);
  if (there && there.book !== id) there = null;
  if (!mine && !there) return false;
  const same = (a, t) => JSON.stringify([a?.notes || [], a?.gone || {}]) === JSON.stringify([t.notes, t.gone]);
  let m, news; // read, merged and stored in one step, so that a note saved at this moment isn't lost
  await ue('files', 'readwrite', t => { const q = t.get(noteKey(id)); q.onsuccess = () => { mine = q.result; m = mergeNotes(mine, there); if (news = !same(mine, m)) t.put({ v: 1, title, ...m }, noteKey(id)); }; return q; });
  if (!there || !same(there, m)) await writeFile(d, name, asJson({ app: 'reed', kind: 'book-notes', version: 1, book: id, title, ...m }));
  if (!known) await writeFile(dir, 'library.json', asJson(box.index));
  return news;
}
async function syncAll() {
  const dir = box.dir; let news = await syncIndex(dir);
  const ids = new Set((await ue('files', 'readonly', t => t.getAllKeys())).map(String).filter(a => a.startsWith('notes:')).map(a => a.slice(6))), there = new Map();
  for await (const [name, h] of (await sub(dir, 'notes')).entries()) {
    if (h.kind !== 'file' || !/\.json$/.test(name) || / damaged \d+\.json$/.test(name)) continue;
    const a = await readJson(await sub(dir, 'notes'), name); if (a?.book && Array.isArray(a.notes)) { box.index.names[a.book] ||= name.slice(0, -5); there.set(a.book, a); ids.add(a.book); }
  }
  for (const id of ids) news = await syncNotes(dir, id, there.get(id)) || news;
  return news;
}
/** Work on the folder happens one piece after the other, also across two open windows. */
function inFolder(a) {
  return box.queue = box.queue.catch(() => {}).then(() => box.lock ? navigator.locks.request('reed-folder', a) : a());
}
/** Something changed: 'index', or 'notes:<book>'. Places are saved a little later, everything else at once. */
function toFolder(a, wait = 0) {
  if (box.state !== 'ready') return; box.todo.add(a);
  if (wait && box.timer) return; clearTimeout(box.timer);
  box.timer = setTimeout(flush, wait);
}
function flush() {
  clearTimeout(box.timer); box.timer = 0; if (box.state !== 'ready' || !box.todo.size) return box.queue.catch(() => {});
  const a = [...box.todo]; box.todo.clear();
  return inFolder(async () => { if (a.includes('index')) await syncIndex(box.dir); for (const t of a) if (t !== 'index') await syncNotes(box.dir, t.slice(6)); }).catch(boxFailed);
}
function boxFailed(a) {
  console.warn('folder', a); setBox(boxError(a));
  wt(`Couldn't save in the folder “${box.name}”. Your changes stay in Chrome until it is connected again.`, true);
}
/** After connecting: bring both sides together and show what is new. */
async function joinFolder() {
  try { const news = await inFolder(syncAll); setBox('ready'); box.todo.clear(); if (news) ht ? await loadNotes() : await lr(); return true; }
  catch (a) { boxFailed(a); return false; }
}
function askFolder() {
  if (box.state === 'ready' || !box.dir || box.asking) return box.asking;
  box.asked = true;
  return box.asking = box.dir.requestPermission({ mode: 'readwrite' }).catch(() => 'prompt').then(async a => {
    if (a === 'granted') return joinFolder();
    showBox(); if (ht) wt(`The folder “${box.name}” isn't connected. Changes stay in Chrome until it is.`, true); return false;
  }).finally(() => { box.asking = null; });
}
// Chrome wants a click before it opens the folder again; the click that opens a book is used for that
addEventListener('click', a => { if (box.state === 'locked' && !box.asked && a.isTrusted && a.target.closest('#shelf .open, #reader, #player')) askFolder(); }, true);

async function chooseFolder() {
  let dir;
  try { dir = await showDirectoryPicker({ id: 'reed', mode: 'readwrite', startIn: 'documents' }); if (await dir.queryPermission({ mode: 'readwrite' }) !== 'granted' && await dir.requestPermission({ mode: 'readwrite' }) !== 'granted') return; }
  catch (a) { return a.name === 'AbortError' ? undefined : wt("This folder can't be used. Make a folder of its own, such as “reed” in Documents.", true); }
  const has = async (d, n) => { try { await d.getFileHandle(n); return true; } catch { return false; } };
  try {
    if (!await has(dir, 'library.json')) {
      let inner = null; try { inner = await dir.getDirectoryHandle('reed'); } catch {}
      let full = false; for await (const a of dir.keys()) if (!a.startsWith('.')) { full = true; break; }
      if (inner && await has(inner, 'library.json')) dir = inner; else if (full) dir = await sub(dir, 'reed'); // its own folder, so that nothing gets mixed up
    }
    if (box.dir && await box.dir.isSameEntry(dir).catch(() => false)) { await putFile('folder', { dir }); box.dir = dir; return joinFolder(); }
    wt('Copying your books and notes…'); await flush();
    // books that only the old folder has
    const lost = []; for (const a of await ue('books', 'readonly', t => t.getAll())) if (!await bookFile(a).catch(() => null)) lost.push(a.title);
    const old = box.dir, was = box.state; box.dir = dir; box.name = dir.name; box.asked = true;
    if (!await joinFolder()) { if (old) box.dir = old, box.name = old.name, setBox(was); return; }
    await putFile('folder', { dir }); const left = lost.filter(a => !Object.values(box.index.books).some(t => t.title === a && box.index.files[t.id]));
    wt(left.length ? `Saved in “${dir.name}”, but the files of these books couldn't be found: ${left.join(', ')}.` : `Your books and notes are saved in “${dir.name}”.`, !!left.length); if (!ht) await lr2();
  } catch (a) { boxFailed(a); }
}
/** The book's file: from Chrome's copy, or else from the folder. */
async function bookFile(a) {
  const t = await getFile('book:' + a.id); if (t) return t;
  if (box.asking) await box.asking; await box.queue.catch(() => {});
  const f = box.index?.files[a.id]; if (!f || box.state !== 'ready') return null;
  const h = await (await (await sub(box.dir, 'books')).getFileHandle(f.name)).getFile(), e = new Blob([await h.arrayBuffer()], { type: { pdf: 'application/pdf', text: 'text/plain' }[a.type] || 'application/epub+zip' });
  await putFile('book:' + a.id, e).catch(() => {}); return e;
}
function showBox() {
  const a = box.state, t = box.name || '';
  j('boxName').textContent = a === 'none' ? 'Not chosen yet' : t; j('boxBtn').textContent = a === 'none' ? 'Choose' : 'Change';
  const say = { none: 'Choose a folder on your Mac for your books and notes.', locked: box.asked ? `The folder “${t}” isn't connected. Changes stay in Chrome until it is.` : '', missing: `The folder “${t}” can't be found.`, failed: `The folder “${t}” couldn't be saved to.` }[a];
  j('boxRow').hidden = !say || !window.showDirectoryPicker; j('boxSay').textContent = say || ''; j('boxGo').textContent = a === 'locked' ? 'Connect' : a === 'failed' ? 'Try again' : 'Choose folder';
}
j('boxGo').onclick = () => box.state === 'locked' || box.state === 'failed' ? (box.asking = null, askFolder()) : chooseFolder();
j('boxBtn').onclick = chooseFolder;
document.addEventListener('visibilitychange', () => { document.hidden && flush(); });
async function startFolder() {
  box.lock = await navigator.locks?.request('reed-test', () => true).catch(() => false);
  const a = await getFile('folder').catch(() => null); if (!a?.dir) return showBox();
  box.dir = a.dir; box.name = a.dir.name; setBox('locked');
  if (await box.dir.queryPermission({ mode: 'readwrite' }).catch(() => '') === 'granted') await joinFolder();
}
