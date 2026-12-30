
// Save as audio: one chapter, some pages or a whole text as an MP3, made while the reader can still be read
var job = null, chapterList = { of: null, list: null };
/** Every place where reading would stop for a new chapter, with the number of characters up to the next one. */
async function chaptersOf() {
  const book = ht, kept = ke; if (chapterList.of === kept) return chapterList.list;
  const out = []; let fresh = { label: '' };
  for (let sec = 0; sec < book.count; sec++) {
    const page = await Mt(sec); if (ht !== book || ke !== kept) return null;
    const len = page.list.length; if (!len) continue;
    const at = book.kind === 'epub' ? await chapterStarts(sec) : new Map();
    if (fresh) out.push({ sec, sent: 0, label: at.get(0) || fresh.label || (book.kind === 'text' ? ps.title : book.label(sec)), size: 0 });
    for (let k = 0; k < len; k++) {
      if (k && at.has(k)) out.push({ sec, sent: k, label: at.get(k), size: 0 });
      out.at(-1).size += page.list[k].text.length;
    }
    fresh = await nextStop(sec, len); if (ht !== book || ke !== kept) return null;
  }
  chapterList = { of: kept, list: out }; return out;
}
var minutesOf = a => { const t = Math.round(a / 15 / 60); return t < 1 ? 'under a minute' : t < 60 ? `${t} min` : `${Math.floor(t / 60)} h ${t % 60} min`; };
/** Playing time and size of the file, from the number of characters, and how long it takes at the speed last measured on this computer. */
var lengthOf = a => { const t = a / 15 * .012, e = re.get('pace:' + engineOf(j('saveVoice').value), 0), s = Math.round(a / 15 / 60 / e); return `Length: ${minutesOf(a)}, ${t < 1 ? 'under 1' : `about ${Math.round(t)}`} MB.` + (e ? ` Takes ${s < 1 ? 'under a minute' : `about ${minutesOf(s * 900)}`} to make.` : ''); };
/** The chapters of a PDF, going by its table of contents, each with its first and last page. */
function pdfChapters() {
  const a = chapterEntries(ht.toc).filter(t => t.main && !t.inside).sort((t, e) => t.sec - e.sec).filter((t, e, s) => !e || s[e - 1].sec !== t.sec);
  return a.map((t, e) => ({ label: t.label || `Page ${t.sec + 1}`, from: t.sec, to: e + 1 < a.length ? a[e + 1].sec - 1 : ht.count - 1 }));
}
var saySave = (a = '') => { j('saveMsg').textContent = a; j('saveMsg').hidden = !a; };
async function saveVoiceInfo() {
  const a = j('saveVoice').value, t = engines[engineOf(a)], e = await ue('files', 'readonly', o => o.count(t.key)).catch(() => 1);
  if (a === j('saveVoice').value) j('saveLoad').hidden = !!e, j('saveLoad').textContent = `This voice is downloaded once, ${t.mb} MB, before it starts.`;
}
var pageNumbers = () => { const a = ['saveFrom', 'saveTo'].map(t => /^\s*\d+\s*$/.test(j(t).value) ? +j(t).value : 0); return a[0] >= 1 && a[1] >= a[0] && a[1] <= ht.count ? a : null; };
var byPages = () => ht.kind === 'pdf' && j('savePages').hidden === false;
async function lengthInfo() {
  const run = lengthInfo.run = (lengthInfo.run || 0) + 1; j('saveLong').textContent = '';
  if (ht.kind !== 'pdf') { const t = chapterList.list?.[ht.kind === 'epub' ? +j('saveChapter').value : 0]; if (t) j('saveLong').textContent = lengthOf(t.size); return; }
  const c = pdfChapters()[+j('saveChapter').value], a = byPages() ? pageNumbers() : c && [c.from + 1, c.to + 1]; if (!a) return;
  let e = 0;
  for (let s = a[0] - 1; s < a[1]; s++) { const i = await Mt(s); if (run !== lengthInfo.run || !j('save').open) return; e += i?.list.reduce((n, r) => n + r.text.length, 0) || 0; }
  j('saveLong').textContent = e ? lengthOf(e) : 'There is no text to read on these pages.';
}
/** A PDF with chapters offers both: one chapter, or pages from and to. */
function showRange(pages) {
  j('savePart').hidden = pages; j('savePages').hidden = !pages; saySave();
  document.querySelectorAll('#save [name=saveBy]').forEach(a => { a.checked = a.value === (pages ? 'pages' : 'chapter'); });
}
async function openSave() {
  if (!ht || job) return;
  if (kt) ne();
  const pdf = ht.kind === 'pdf', epub = ht.kind === 'epub', book = ht, parts = pdf ? pdfChapters() : [];
  j('saveBy').hidden = !parts.length; showRange(pdf && !parts.length); j('savePart').hidden = !epub && !parts.length;
  j('saveLong').textContent = '';
  j('saveVoice').replaceChildren(...[...j('voice').children].map(a => a.cloneNode(true))); j('saveVoice').value = ft.voice; saveVoiceInfo();
  j('saveGo').disabled = !pdf; j('save').showModal();
  if (pdf) {
    j('saveChapter').disabled = false; j('saveChapter').replaceChildren(...parts.map((a, t) => new Option(`${a.label} (${a.from === a.to ? `page ${a.from + 1}` : `pages ${a.from + 1} to ${a.to + 1}`})`, t)));
    j('saveChapter').value = Math.max(0, parts.findLastIndex(a => a.from <= it.sec)); j('saveFrom').value = j('saveTo').value = it.sec + 1;
    return lengthInfo();
  }
  j('saveChapter').replaceChildren(new Option('Looking for the chapters…')); j('saveChapter').disabled = true;
  const list = await chaptersOf(); if (!list || ht !== book || !j('save').open) return;
  if (!list.length) return saySave('There is nothing to read aloud here.');
  if (epub) {
    j('saveChapter').replaceChildren(...list.map((a, t) => new Option(a.label || 'Chapter', t)));
    j('saveChapter').value = Math.max(0, list.findLastIndex(a => a.sec < it.sec || a.sec === it.sec && a.sent <= it.sent)); j('saveChapter').disabled = false;
  }
  lengthInfo(); j('saveGo').disabled = false;
}
/** The sentences between two places. */
async function sentencesOf(from, to) {
  const book = ht, out = [];
  for (let sec = from.sec; sec < book.count && (!to || sec <= to.sec); sec++) {
    const a = await Mt(sec); if (ht !== book || !a) return null;
    out.push(...a.list.slice(sec === from.sec ? from.sent : 0, to && sec === to.sec ? to.sent : undefined).map(t => ({ say: t.say, gap: t.gap, size: t.text.length })));
  }
  return out;
}
/** Title, author and book for the music player on the phone (ID3v2.3). */
function tagsOf(a) {
  const parts = Object.entries(a).filter(t => t[1]).map(([t, e]) => {
    const s = new Uint8Array(13 + e.length * 2), i = new DataView(s.buffer);
    [...t].forEach((n, r) => { s[r] = n.charCodeAt(0); }); i.setUint32(4, 3 + e.length * 2); s.set([1, 255, 254], 10);
    for (let n = 0; n < e.length; n++) i.setUint16(13 + n * 2, e.charCodeAt(n), true);
    return s;
  }), n = parts.reduce((t, e) => t + e.length, 0);
  return [new Uint8Array([73, 68, 51, 3, 0, 0, n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127]), ...parts];
}
function showJob(a = '') {
  j('job').hidden = !job; j('voice').disabled = j('saveBtn').disabled = !!job; if (!job) return;
  j('jobName').textContent = `Saving “${job.label}” as audio`;
  const t = job.done / job.size, e = job.ms * (1 / t - 1) / 6e4;
  j('jobLeft').textContent = a || `${Math.floor(t * 100)}%${job.ms > 8e3 && t ? `, ${e < 1 ? 'under a minute' : `about ${Math.round(e)} min`} left` : ''}`;
}
/** Waits until the voice is ready and not needed for listening. False: cancelled. */
async function myTurn(a) {
  while (a === job) {
    if (engine() !== engineOf(a.voice)) throw new Error('the voice was changed');
    if (Ct.state === 'failed') throw new Error("the voice isn't ready");
    if (Ct.state === 'none') ra(); else if (Ct.state === 'idle') wake();
    if (Ct.state === 'ready' && !kt && !Qn) return true;
    showJob(kt ? 'Paused while you listen' : Ct.state === 'loading' ? 'Waiting for the voice download…' : Ct.state === 'ready' ? '' : 'Starting the voice…');
    await new Promise(t => setTimeout(t, 150));
  }
  return false;
}
async function runJob(a) {
  let enc, bad = 0, say = null;
  try {
    enc = new Worker(URL.createObjectURL(new Blob([await ds('x-mp3')], { type: 'text/javascript' })));
    const broken = new Promise((t, e) => { enc.onerror = s => e(new Error(s.message || 'the audio file could not be written')); }); broken.catch(() => {});
    for (let t = 0; t < a.items.length;) {
      showJob(); if (!await myTurn(a)) return;
      const e = a.items[t], from = Date.now(); let s;
      Qn = true;
      try { s = await na({ type: 'speak', text: e.say, voice: a.voice, speed: 1 }); }
      catch (i) {
        if (i.message === 'switched' || !de) continue; // the voice was restarted: this sentence again
        if (/lost|device/i.test(i.message) || de.dead) { Ct.state = 'failed'; j('setupText').textContent = 'The voice stopped working. Reload the page to restart it.'; fe(); throw new Error('the voice stopped working'); }
        console.warn(i.message); bad++;
      } finally { Qn = false; quietSince = Date.now(); if (kt) pe(); }
      if (a !== job) return;
      if (s) enc.postMessage({ audio: s.audio, rate: s.rate, gap: e.gap }, [s.audio.buffer]);
      if (s) a.secs += s.audio.length / s.rate; a.ms += Date.now() - from; if (a.secs > 20) re.set('pace:' + engine(), a.secs / a.ms * 1e3); a.done += e.size; t++;
    }
    if (bad === a.items.length) throw new Error('nothing could be spoken');
    const file = await Promise.race([broken, new Promise(t => { enc.onmessage = e => t(e.data); enc.postMessage({ end: true }); })]);
    if (a !== job) return;
    const link = document.createElement('a'), name = [a.book, a.label].filter((t, e, s) => s.indexOf(t) === e).join(' - ').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) + '.mp3';
    link.href = URL.createObjectURL(new Blob([...tagsOf({ TIT2: a.label, TALB: a.book, TPE1: a.author }), file], { type: 'audio/mpeg' })); link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 6e4);
    say = [`Saved as “${name}”.` + (bad ? ` ${plural(bad, 'sentence')} couldn't be spoken and ${bad === 1 ? 'is' : 'are'} missing.` : '')];
  } catch (t) { if (a === job) console.warn('audio file', t), say = [`The audio file wasn't saved: ${t.message}.`, true]; }
  finally { enc?.terminate(); if (a === job) { await endJob(); if (say) wt(...say); } }
}
async function endJob() {
  const a = job; job = null; showJob();
  if (a.back && ft.voice === a.voice) { ft.voice = a.back; j('voice').value = a.back; Te(); await useEngine(); } // back to the voice used for listening
}
j('saveForm').onsubmit = async a => {
  a.preventDefault(); if (!ht || job) return;
  const book = ht, pdf = ht.kind === 'pdf', n = +j('saveChapter').value || 0, part = pdf && !byPages() ? pdfChapters()[n] : null, pages = part ? [part.from + 1, part.to + 1] : pdf && pageNumbers(), voice = j('saveVoice').value;
  if (pdf && !pages) return saySave(`Enter pages from 1 to ${ht.count}, the first one first.`);
  const label = part ? part.label : pdf ? pages[0] === pages[1] ? `Page ${pages[0]}` : `Pages ${pages[0]} to ${pages[1]}` : '';
  j('saveGo').disabled = true;
  const t = { voice, back: engineOf(voice) === engine() ? '' : ft.voice, book: ps.title, author: ps.author || '', label, items: [], done: 0, ms: 0, secs: 0, size: 1 };
  try {
    if (t.back) { ft.voice = j('voice').value = voice; await useEngine(); } // the two kinds of voices split sentences differently
    const list = pdf ? null : await chaptersOf(), from = pdf ? { sec: pages[0] - 1, sent: 0 } : list?.[n], to = pdf ? pages[1] < ht.count ? { sec: pages[1], sent: 0 } : null : list?.[n + 1];
    t.items = from && ht === book && await sentencesOf(from, to) || []; if (!pdf && from) t.label = from.label || 'Chapter';
    if (!t.items.length) { if (t.back) { ft.voice = j('voice').value = t.back; useEngine(); } return saySave('There is nothing to read aloud here.'); }
    t.size = t.items.reduce((e, s) => e + s.size, 0) || 1;
    j('save').close(); wt(''); job = t; runJob(t);
  } finally { j('saveGo').disabled = false; }
};
j('saveBtn').onclick = openSave;
j('saveCancel').onclick = () => j('save').close();
j('saveVoice').onchange = () => { saveVoiceInfo(); lengthInfo(); };
j('saveFrom').oninput = j('saveTo').oninput = j('saveChapter').onchange = () => { saySave(); lengthInfo(); };
document.querySelectorAll('#save [name=saveBy]').forEach(a => { a.onchange = () => { showRange(a.value === 'pages'); lengthInfo(); }; });
j('jobStop').onclick = () => { if (job) endJob(); };
addEventListener('beforeunload', a => { if (job) a.preventDefault(); });
