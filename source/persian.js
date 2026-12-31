// Persian (and Arabic) books, for reading on screen: right to left, and PDF lines rebuilt from where each letter stands on the page.
/** Is this text mostly in Arabic letters? */
function isRtl(t) { const n = (t.match(/[\u0620-\u064a\u066e-\u06d3\ufb50-\ufdff\ufe70-\ufefc]/g) || []).length; return n > 1 && n > (t.match(/[A-Za-z\u00c0-\u024f]/g) || []).length; }
/** Set the direction of a piece of a book, and of the paragraphs in it that go the other way. */
function setDir(root) {
  const text = root.textContent; if (!/[\u0620-\u06ff\ufb50-\ufefc]/.test(text)) return;
  const all = isRtl(text); if (all) root.dir = 'rtl';
  for (const a of root.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,td,th,dt,dd,figcaption,pre')) { const t = a.textContent; if (/[A-Za-z\u0620-\u06ff\ufb50-\ufefc]/.test(t) && isRtl(t) !== all) a.dir = all ? 'ltr' : 'rtl'; }
}
/** Every letter of a PDF page with its place: u text, a and b left and right edge, y baseline, s size, k which glyph of which font. */
async function pageLetters(page, OPS) {
  const { fnArray, argsArray } = await page.getOperatorList(), out = [], mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  let g = { ctm: [1, 0, 0, 1, 0, 0], size: 1, dir: 1, font: '', unit: .001, cs: 0, ws: 0, hs: 1, lead: 0, rise: 0 }, tm = [1, 0, 0, 1, 0, 0], lm = tm; const kept = [];
  const move = (x, y) => { tm = lm = mul(lm, [1, 0, 0, 1, x, y]); };
  const show = list => { for (const c of list || []) {
    if (typeof c === 'number') { tm = mul(tm, [1, 0, 0, 1, -c * .001 * g.size * g.dir * g.hs, 0]); continue; }
    if (!c) continue;
    const w = (c.width * g.unit * g.size * g.dir + g.cs + (c.isSpace ? g.ws : 0)) * g.hs, m = mul(g.ctm, tm), x = m[0] * 0 + m[2] * g.rise + m[4], y = m[3] * g.rise + m[5], x2 = x + m[0] * c.width * g.unit * g.size * g.dir * g.hs;
    if (Math.abs(m[1]) < Math.abs(m[0]) && c.unicode) out.push({ u: c.unicode, a: Math.min(x, x2), b: Math.max(x, x2), y, s: Math.abs(m[3] * g.size) || 1, k: g.font + ':' + c.originalCharCode });
    tm = mul(tm, [1, 0, 0, 1, w, 0]);
  } };
  fnArray.forEach((f, i) => { const a = argsArray[i] || [], n = a.length === 1 && a[0]?.length === 6 ? a[0] : a;
    if (f === OPS.save) kept.push({ ...g }); else if (f === OPS.restore) g = kept.pop() || g;
    else if (f === OPS.transform) g.ctm = mul(g.ctm, n);
    else if (f === OPS.paintFormXObjectBegin) { kept.push({ ...g }); if (a[0]) g.ctm = mul(g.ctm, a[0]); } else if (f === OPS.paintFormXObjectEnd) g = kept.pop() || g;
    else if (f === OPS.beginText) tm = lm = [1, 0, 0, 1, 0, 0];
    else if (f === OPS.setFont) { g.font = a[0]; g.size = Math.abs(a[1]); g.dir = a[1] < 0 ? -1 : 1; try { g.unit = page.commonObjs.get(a[0]).fontMatrix[0]; } catch { g.unit = .001; } }
    else if (f === OPS.setTextMatrix) tm = lm = [...n]; else if (f === OPS.moveText) move(a[0], a[1]); else if (f === OPS.setLeadingMoveText) g.lead = a[1], move(a[0], a[1]); else if (f === OPS.nextLine) move(0, g.lead);
    else if (f === OPS.setLeading) g.lead = -a[0]; else if (f === OPS.setCharSpacing) g.cs = a[0]; else if (f === OPS.setWordSpacing) g.ws = a[0]; else if (f === OPS.setHScale) g.hs = a[0] / 100; else if (f === OPS.setTextRise) g.rise = a[0];
    else if (f === OPS.showText || f === OPS.showSpacedText) show(a[0]); else if (f === OPS.nextLineShowText) move(0, g.lead), show(a[0]);
  });
  return out;
}
/** The lines of a Persian page, in the form the PDF reader uses. x runs from the right edge, so that "indented" and "short" mean what they mean in English. */
async function rtlLines(page, OPS, doc) {
  if (!rtlLines.ends) rtlLines.ends = new WeakMap();
  // which glyphs end words is learnt from some pages spread over the book, always the same ones, so that a page never changes
  if (doc && !rtlLines.ends.has(doc)) rtlLines.ends.set(doc, (async () => { const all = new Map(), n = Math.min(14, doc.numPages); for (let i = 0; i < n; i++) try { await rtlLines2(await doc.getPage(1 + Math.floor(i * doc.numPages / n)), OPS, null, all); } catch {} return all; })());
  return rtlLines2(page, OPS, doc ? await rtlLines.ends.get(doc) : null, null);
}
async function rtlLines2(page, OPS, known, learn) {
  const [left, low, right, high] = page.view, all = await pageLetters(page, OPS); page.cleanup?.();
  const LETTER = /^[\u0620-\u064a\u066e-\u06d3\ufb50-\ufdff\ufe70-\ufefc]/, MARK = /^\p{M}+$/u, DUAL = /^[\u0626\u0628\u062a-\u062e\u0633-\u063f\u0641-\u0647\u0649\u064a\u067e\u0686\u06a9\u06af\u06be\u06c1\u06cc]$/, lines = [], marks = [];
  // two book pages side by side: an empty strip down the middle. On an upright page it could also be verse, whose half lines are read across; verse has hardly any commas and full stops
  const ink = all.filter(c => c.u.trim() && !MARK.test(c.u)), mid = (left + right) / 2, wide = right - left > (high - low) * 1.05; let gutter = null;
  if (ink.length > 80) for (let k = -12; k <= 12 && gutter === null; k++) {
    const x = mid + (k % 2 ? -1 : 1) * Math.ceil(Math.abs(k) / 2) * (right - left) * .015, half = ink[ink.length >> 1].s * .6, over = ink.filter(c => c.b > x - half && c.a < x + half).length, r = ink.filter(c => c.a > x).length;
    if (over <= ink.length * .01 && r > ink.length * .15 && r < ink.length * .85) { const rows = new Set(ink.map(c => Math.round(c.y / c.s) + (c.a > x ? 'r' : 'l'))).size; if (wide || ink.filter(c => /[.،؛:!؟]/.test(c.u)).length > rows * .4) gutter = x; }
  }
  const sideOf = c => gutter !== null && (c.a + c.b) / 2 < gutter ? 1 : 0;
  // letters on one height make a line; bold faked by printing twice counts once
  for (const c of all.filter(c => c.u.trim() || c.b > c.a).sort((a, b) => sideOf(a) - sideOf(b) || b.y - a.y)) {
    if (MARK.test(c.u)) { marks.push(c); continue; }
    const side = sideOf(c), l = lines.findLast(l => l.side === side && Math.abs(l.y - c.y) < Math.max(l.s, c.s) * .4);
    if (!l) lines.push({ side, y: c.y, s: c.s, list: [c] });
    else if (!l.list.some(o => o.u === c.u && Math.abs(o.a - c.a) < c.s * .08 && Math.abs(o.y - c.y) < c.s * .08)) l.list.push(c);
  }
  for (const l of lines) {
    const by = new Map(); for (const c of l.list) if (c.u.trim()) by.set(Math.round(c.s * 2) / 2, (by.get(Math.round(c.s * 2) / 2) || 0) + 1);
    l.size = [...by].sort((a, b) => b[1] - a[1])[0]?.[0] || l.s;
    const base = l.list.find(c => Math.abs(c.s - l.size) < .6)?.y ?? l.y;
    l.list = l.list.filter(c => !(c.s < l.size * .8 && c.y > base + l.size * .15 && /^[\d\u06f0-\u06f9\u0660-\u0669*†‡()\s]+$/.test(c.u))); l.y = base; // small raised note numbers
    const zero = l.list.filter(c => c.u === '\u200c'); l.list = l.list.filter(c => c.u !== '\u200c').sort((a, b) => b.b - a.b || b.a - a.a);
    // spaces: printed ones, and gaps
    const real = l.list.filter(c => c.u.trim()); l.items = [];
    for (let i = 0; i < real.length; i++) {
      const c = real[i], p = real[i - 1];
      if (p) { const gap = p.a - c.b, blank = l.list.some(o => !o.u.trim() && o.b - o.a > l.size * .06 && o.b <= p.b && (o.a + o.b) / 2 < p.a + l.size * .05 && (o.a + o.b) / 2 > c.b - l.size * .05); if (gap > l.size * 1.1 && Math.abs((p.a + c.b) / 2 - (real[0].b + real.at(-1).a) / 2) < (real[0].b - real.at(-1).a) * .2 && real.length > 16) l.items.push({ u: ' ' }, { u: '\ue000' }, { u: ' ' }), l.own = true; else if (gap > l.size * .12 || blank && gap > l.size * .04) l.items.push({ u: ' ' }); else if (zero.some(o => Math.abs((o.a + o.b) / 2 - (p.a + c.b) / 2) < l.size * .08)) l.items.push({ u: '\u200c' }); }
      l.items.push(c);
    }
  }
  // strokes that only stretch a word are stored as a dash, or by some programs as any other sign: drop them
  const inside = new Map(), stretch = c => c.k && (/^[\u0640\p{Cc}]+$/u.test(c.u) || !LETTER.test(c.u) && !/^[.،؛:!؟«»()[\]\/-]/.test(c.u) && inside.get(c.k)?.[1] > 1 && inside.get(c.k)[1] > inside.get(c.k)[0] * .6);
  for (const l of lines) l.items.forEach((c, i) => { if (!c.k || LETTER.test(c.u)) return; const o = inside.get(c.k) || [0, 0], next = d => { let k = i + d; while (l.items[k]?.k === c.k) k += d; return LETTER.test(l.items[k]?.u || ''); }; o[0]++; if (next(1) && next(-1)) o[1]++; inside.set(c.k, o); });
  for (const l of lines) l.items = l.items.filter(c => !stretch(c));
  // a glyph often found at the end of a word is a final form: straight before another letter there was a half space
  const seen = learn || new Map(); for (const l of lines) l.items.forEach((c, i) => { if (!c.k || !DUAL.test(c.u.normalize('NFKC'))) return; const n = l.items[i + 1]?.u, o = seen.get(c.k) || [0, 0]; o[0]++; if (!n || !LETTER.test(n) && n !== '\u200c') o[1]++; seen.set(c.k, o); });
  for (const [k, o] of known || []) if (k !== 'heads') { const p = seen.get(k); if (p && !learn) p[0] += o[0], p[1] += o[1]; }
  for (const l of lines) l.items = l.items.flatMap((c, i) => { const o = seen.get(c.k), n = l.items[i + 1]?.u; return o && o[1] && o[1] > o[0] * .2 && n && LETTER.test(n) ? [c, { u: '\u200c' }] : [c]; });
  for (const m of marks) { // vowel signs go after the letter they stand on
    const x = (m.a + m.b) / 2, far = c => c.k ? Math.max(c.a - x, x - c.b, 0) : 1e9, l = lines.filter(l => l.side === sideOf(m) && Math.abs(l.y - m.y) < l.size * .9).sort((a, b) => Math.min(...a.items.map(far)) - Math.min(...b.items.map(far)) || Math.abs(a.y - m.y) - Math.abs(b.y - m.y))[0];
    if (!l) continue; let i = 0; l.items.forEach((c, k) => { if (far(c) < far(l.items[i])) i = k; }); if (far(l.items[i]) < m.s * .3) l.items.splice(i + 1, 0, { u: m.u });
  }
  const kind = u => LETTER.test(u) ? 'R' : /^[\p{Script=Latin}]/u.test(u) ? 'A' : /^[\d\u06f0-\u06f9\u0660-\u0669]/.test(u) ? 'D' : u === ' ' ? 'S' : /^[.,/:\u066b\u066c]$/.test(u) ? 'P' : 'N';
  for (const l of lines) { // Latin words and numbers run left to right inside the line
    const k = l.items.map(c => kind(c.u)).join(''), turn = (a, b) => l.items.splice(a, b - a, ...l.items.slice(a, b).reverse());
    for (const m of k.matchAll(/[AD](?:[ADPNS]*[AD])?/g)) { if (m[0].includes('A')) turn(m.index, m.index + m[0].length); else for (const d of m[0].matchAll(/D(?:P?D)*/g)) turn(m.index + d.index, m.index + d.index + d[0].length); }
    l.text = l.items.map(c => c.u).join('').normalize('NFC').replace(/[\ufb50-\ufdff\ufe70-\ufefc]+/g, a => a.normalize('NFKC'));
  }
  // brackets are stored as they look or as they are read, depending on the program that made the PDF
  const page1 = lines.map(l => l.text).join('\n'), swap = t => t.replace(/[()[\]{}«»]/g, a => ')(][}{»«'['()[]{}«»'.indexOf(a)]);
  const wrong = t => { let n = 0; for (const [o, c] of ['()', '[]', '{}', '«»']) { let d = 0; for (const x of t) { if (x === o) d++; else if (x === c && --d < 0) n++, d = 0; } n += d; } return n; }, turned = wrong(swap(page1)) < wrong(page1), persian = /[\u067e\u0686\u0698\u06af\u06a9\u06cc]/.test(page1);
  const split = lines.filter(l => l.own).length, verse = split > 2 && split > lines.length * .4;
  const edge = [0, 1].map(h => Math.max(...lines.filter(l => l.side === h).flatMap(l => l.items.map(c => c.b || 0)))), out = [], sizes = lines.flatMap(l => l.items.map(() => l.size)).sort((a, b) => a - b), body = sizes[sizes.length >> 1];
  for (const l of lines) {
    let t = turned ? swap(l.text) : l.text;
    if (persian) t = t.replace(/[\u064a\u0649]/g, '\u06cc').replace(/\u0643/g, '\u06a9');
    t = t.replace(/[\u0640\p{Cc}]+/gu, '').replace(/(?<=[\u0620-\u06d3])\d{1,3}(?=[\u0620-\u06d3])/g, '').replace(/\u200c+(?=[\s.,،؛:!؟?»)\]]|$)|(?<=\s|^)\u200c+/g, '').replace(/\u200c{2,}/g, '\u200c')
      .replace(/\s+([.،؛:!؟»)\]])/g, '$1').replace(/([«([])\s+/g, '$1').replace(/([،؛؟!»])(?=[\u0620-\u06d3])/g, '$1 ').replace(/([.:])(?=[\u0620-\u06d3]{2})/g, '$1 ').replace(/\s+/g, ' ').replace(' \ue000 ', verse ? '\u2003\u2003' : ' ').trim(); // the two halves of a line of verse
    const real = l.items.filter(c => c.k); if (!t || !real.length) continue;
    out.push({ text: t, side: l.side, x: (gutter === null ? right : edge[l.side]) - Math.max(...real.map(c => c.b)), x2: (gutter === null ? right : edge[l.side]) - Math.min(...real.map(c => c.a)), y: l.y, size: l.size, chars: t.length, pos: (l.y - low) / (high - low), rtl: true, own: verse, key: l.size > body * 1.15 ? t : t.replace(/[\d\u06f0-\u06f9\u0660-\u0669]+/g, '#').replace(/[\s\u200c]/g, '') });
  }
  const steps = out.slice(1).map((l, i) => out[i].side === l.side ? out[i].y - l.y : 0).filter(a => a > body * .8 && a < body * 4).sort((a, b) => a - b), step = steps[steps.length >> 1] || body * 1.7;
  const isGap = i => i > 0 && (out[i].side !== out[i - 1].side || out[i - 1].y - out[i].y > step * 1.9), number = l => /^[-–—\s#]*$/.test(l.key), short = l => l.key.length < 60;
  const starts = out.flatMap((l, i) => i === 0 || isGap(i) ? [i] : []);
  if (learn) { const h = learn.get('heads') || new Map(); for (const k of new Set(starts.flatMap(i => out.slice(i, i + 2)).filter(l => short(l) && !number(l)).map(l => l.key))) h.set(k, (h.get(k) || 0) + 1); learn.set('heads', h); return []; }
  // several book pages on one PDF page, side by side or one above the other: drop the headers between them and close the gap, so that a sentence can run on
  const heads = known?.get('heads'), first = new Set(out.slice(0, 2).filter(short).map(l => l.key)), isHead = (l, i) => short(l) && (number(l) || i > 1 && first.has(l.key) || heads?.get(l.key) > 2), done = [];
  let down = 0;
  for (let i = 0; i < out.length; i++) {
    let l = out[i], from = i, cut = false;
    if (isGap(i)) {
      while (done.length && number(done.at(-1)) && done.length > 1) done.pop(), cut = true;
      while (i < out.length - 1 && i < from + 2 && isHead(out[i], i)) i++, cut = true;
      l = out[i]; const p = done.at(-1), far = Math.max(...out.filter(o => o.side === p?.side).map(o => o.x2));
      if (p && (cut || out[from].side !== out[from - 1].side || !hs.test(p.text) && p.x2 > far - body * 2)) down = p.y - step - l.y;
    }
    done.push({ ...l, y: l.y + down });
  }
  // the first and last two lines may be page headers, however far from the edge they are
  done.forEach((l, i) => { if ((i < 2 && l.pos > .7 || i >= done.length - 2 && l.pos < .3) && short(l)) l.pos = l.pos > .5 ? 1 : 0; else l.pos = .5; });
  return done;
}
/** The voices only read English: say so instead of reading Persian aloud. */
function noVoice(box) {
  if (document.querySelector('#text')?.firstElementChild?.dir !== 'rtl') return false;
  if (box !== 'quiet') kt && ne(), wt("reed's voices can't read this language. This book is for reading on screen.");
  return true;
}
