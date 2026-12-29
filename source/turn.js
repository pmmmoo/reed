// Stops at the end of a chapter (EPUB) or page (PDF); only the reader's click goes on.
var turnTo = null, startsKept = new Map();
var partLike = /^(?:part|book|volume|vol)\b/i, chapterLike = /^(?:chapter\b|\d+\s*[.:\u2013\u2014-]|[ivxl]+\s*[.:]\s)/i;
/** Which entries of the table of contents are chapters, and which are headings inside one. */
function chapterEntries(toc) {
  let level = 0;
  for (; level < 3; level++) {
    const here = toc.map((e, i) => e.depth === level ? i : -1).filter(i => i >= 0), parents = here.filter(i => toc[i + 1]?.depth > level);
    if (!parents.length || !(here.length === 1 || parents.every(i => partLike.test(toc[i].label)))) break;
  }
  const chain = [];
  return toc.map(e => {
    chain.length = e.depth; chain[e.depth] = e.label;
    return { ...e, main: e.depth <= level, inside: chain.slice(0, e.depth).some(l => l && chapterLike.test(l)) && e.depth > level };
  });
}
var BLOCK = 'p,div,li,dt,dd,blockquote,td,th,pre,figcaption,section,article,h1,h2,h3,h4,h5,h6', HEADING = 'h1,h2,h3,h4,h5,h6';
var titleText = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
var titleNumber = /^(?:(?:chapter|part|book|section|lecture|essay) )?(?:\d{1,3}|[ivxlc]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)$/;
/** Is this line the chapter's title, or a part of it, going by its name in the table of contents? */
function likeTitle(line, label) {
  const a = titleText(line), b = titleText(label), bare = b.replace(/^(?:chapter |part |book )?(?:\d+|[ivxlc]+) (?=.)/, '');
  if (!a) return false;
  return titleNumber.test(a) || a === b || a === bare || a.length > 2 && (b.startsWith(a + ' ') || b.endsWith(' ' + a)) || bare.length > 3 && a.length < bare.length + 30 && ` ${a} `.includes(` ${bare} `);
}
/** A block's text, with line breaks as spaces and without page markers such as {1}. */
function lineText(block) {
  const copy = block.cloneNode(true);
  for (const e of copy.querySelectorAll('br')) e.replaceWith(' ');
  return copy.textContent.replace(/\{[^{}]{1,12}\}/g, ' ').replace(/\s+/g, ' ').trim();
}
/** Is the whole block one link, such as a title that leads back to the table of contents? */
function onlyLink(block) {
  const a = block.querySelector('a[data-sec]');
  return !!a && lineText(a) === lineText(block) && lineText(a).length < 150;
}
/** Some books link a chapter to the text under its title. Steps back over title lines directly above sentence k. */
function titleAbove(page, k, label, taken) {
  const list = page.list;
  for (let n = 0; n < 4 && k > 0; n++) {
    const block = list[k - 1].from[0].parentElement?.closest(BLOCK);
    let first = k - 1;
    while (first > 0 && block?.contains(list[first - 1].from[0])) first--;
    const alone = block && !(list[k] && block.contains(list[k].from[0]));
    if (!alone || !(block.matches(HEADING) || block.closest(HEADING) || likeTitle(lineText(block), label) || onlyLink(block))) break;
    for (let x = first; x < k; x++) if (taken.has(x)) return k;
    k = first;
  }
  return k;
}
/** Chapter starts as the table of contents links them: sentence number to title. The number after the last sentence means the next file. */
async function linkedStarts(sec) {
  if (startsKept.book !== ht) startsKept = Object.assign(new Map(), { book: ht, entries: chapterEntries(ht.toc) });
  const page = await Mt(sec), old = startsKept.get(sec);
  if (old && old.page === page) return old;
  const at = new Map(), mine = startsKept.entries.filter(e => e.sec === sec), marks = new Map([...page.root.querySelectorAll('[data-id]')].map(e => [e.dataset.id, e]));
  for (const e of mine) {
    if (e.inside || e.frag && !marks.has(e.frag) && e !== mine[0]) continue;
    let k = ua(page, e.frag);
    const mark = marks.get(e.frag), top = page.list[0]?.from[0];
    if (!k && mark && top && !mark.contains(top) && !(mark.compareDocumentPosition(top) & 4)) k = page.list.length; // nothing is read after the link
    // the link can sit inside its sentence, for example after a page marker: {1} <a id="c1">Title</a>
    else if (k > 0 && mark?.textContent.trim() && tr(page.list[k - 1]).intersectsNode(mark)) k = headOf(page.list, k - 1);
    // a heading in the middle of a file counts only when it is a chapter by its level
    if (!k || e.main) at.set(k, e.label);
  }
  const kept = { page, at };
  startsKept.set(sec, kept);
  return kept;
}
/** The nearest section with something to read, before or after this one. */
async function readable(sec, step) {
  for (let n = sec + step; n >= 0 && n < ht.count; n += step) if ((await Mt(n)).list.length) return n;
  return -1;
}
/** The title of the next file's first chapter, when it stands at the end of this file. */
async function titleAtEnd(sec) {
  const { page, at } = await linkedStarts(sec), len = page.list.length, n = len ? await readable(sec, 1) : -1;
  const label = at.get(len) ?? (n < 0 ? undefined : (await linkedStarts(n)).at.get(0));
  if (label === undefined) return null;
  const k = titleAbove(page, len, label, at);
  return k < len ? { k, label } : null;
}
/** Chapter starts in one section, each from its title on. */
async function chapterStarts(sec) {
  const { page, at: linked } = await linkedStarts(sec), at = new Map(), len = page.list.length;
  for (const [k, label] of linked) at.set(k < len ? titleAbove(page, k, label, linked) : k, label);
  const end = await titleAtEnd(sec);
  if (end) at.delete(len), at.set(end.k, end.label);
  if (at.has(0) && len) { const n = await readable(sec, -1); if (n >= 0 && await titleAtEnd(n)) at.delete(0); }
  // a part title directly above its first chapter is not a chapter of its own
  const heading = s => !!s.from[0].parentElement?.closest(HEADING);
  let last = 0;
  for (const k of [...at.keys()].sort((a, b) => a - b)) {
    if (k && k < len && page.list.slice(last, k).every(heading)) at.set(last, at.get(k)), at.delete(k); else last = k;
  }
  return at;
}
/** Where a new chapter or page would begin if reading went on to this sentence, or null. */
async function nextStop(sec, sent) {
  const book = ht, page = await Mt(sec);
  if (book !== ht || !page) return null;
  if (book.kind === 'pdf') return sent < page.list.length || sec + 1 >= book.count ? null : { sec: sec + 1, sent: 0 };
  if (sent < page.list.length) {
    const label = sent > 0 ? (await chapterStarts(sec)).get(sent) : undefined;
    return label === undefined ? null : { sec, sent, label };
  }
  if (!page.list.length) return null;
  let label = book.toc.length ? (await chapterStarts(sec)).get(page.list.length) : undefined, stop = !book.toc.length || label !== undefined;
  for (let n = sec + 1; n < book.count; n++) {
    const next = await Mt(n), at = await chapterStarts(n);
    if (book !== ht) return null;
    if (at.has(0)) stop = true, label = at.get(0);
    if (next.list.length) return stop ? { sec: n, sent: 0, label } : null;
  }
  return null;
}
function showTurn(to) {
  turnTo = to; j('turn').hidden = !to;
  if (!to) return;
  const pdf = ht.kind === 'pdf';
  j('turnGo').textContent = pdf ? 'Next page' : 'Next chapter';
  j('turnName').textContent = pdf ? `Page ${to.sec + 1} of ${ht.count}` : to.label || '';
}
/** Stops at the last sentence that was read, so Play repeats it instead of moving on. */
async function stopHere(to) {
  const page = await Mt(it.sec);
  it.sent = Math.max(0, Math.min(it.sent, page.list.length - 1));
  ne(); showTurn(to); await ge(); fi();
}
j('turnGo').onclick = () => { const to = turnTo; if (to) { j('turnGo').blur(); qt(to.sec, to.sent, true); } };
new ResizeObserver(() => document.body.style.setProperty('--strip', j('player').offsetHeight + 'px')).observe(j('player'));
