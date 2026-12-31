// Text alignment: the reader's choice for normal paragraphs, and what the book itself centres or sets right.
/** The rules of one style sheet that say something about alignment: [selector, weight, value, important]. */
function alignRules(css) {
  const out = [], sheet = new CSSStyleSheet();
  try { sheet.replaceSync(css); } catch { return out; }
  const walk = rules => { for (const a of rules) {
    if (a.media && !matchMedia(a.media.mediaText).matches) continue;
    const t = a.selectorText && a.style.textAlign;
    if (t) for (const s of a.selectorText.split(/,(?![^(]*\))/)) {
      const n = r => (s.match(r) || []).length;
      out.push([s.trim(), n(/#[\w-]/g) * 1e4 + n(/\.[\w-]|\[|(?<!:):(?!:)/g) * 100 + n(/(?:^|[\s>+~])[a-z]/gi), t, !!a.style.getPropertyPriority('text-align')]);
    }
    if (a.cssRules?.length) walk(a.cssRules);
  } };
  walk(sheet.cssRules); return out;
}
/** For one file of a book: a function that gives 'c' or 'r' where the book centres or right-aligns, 's' for verse, otherwise 'n'. */
async function alignOf(doc, rulesOf) {
  const set = new Map(), done = new Map(), sheets = [];
  for (const a of doc.querySelectorAll('link[href],style')) {
    if (a.localName === 'style') sheets.push(alignRules(a.textContent));
    else if (/stylesheet/i.test(a.getAttribute('rel') || '') && !/alternate/i.test(a.getAttribute('rel'))) sheets.push(await rulesOf(a.getAttribute('href')));
  }
  const put = (a, w, v) => { const o = set.get(a); if (!o || w >= o[0]) set.set(a, [w, v]); };
  for (const a of doc.querySelectorAll('[align],center')) put(a, -1, a.localName === 'center' ? 'center' : a.getAttribute('align').toLowerCase());
  for (const [s, w, v, high] of sheets.flat()) try { for (const a of doc.querySelectorAll(s)) put(a, w + (high ? 1e9 : 0), v); } catch {}
  for (const a of doc.querySelectorAll('[style*="text-align"]')) if (a.style?.textAlign) put(a, 1e8, a.style.textAlign);
  const verse = a => /(?:^|[\s:_-])(?:poem|poetry|verse|stanza|lyrics?)(?![a-z])/i.test((a.getAttribute('class') || '') + ' ' + (a.getAttribute('epub:type') || ''));
  const rtl = isRtl(doc.documentElement.textContent); // there the right edge is simply where lines start
  const look = a => {
    if (!a || a.nodeType !== 1) return 'n';
    if (done.has(a)) return done.get(a);
    const v = set.get(a)?.[1], up = look(a.parentNode);
    let o = !v || /inherit|unset/.test(v) ? up : /center|middle/.test(v) ? 'c' : /right|^end/.test(v) && !rtl ? 'r' : up === 's' ? 's' : 'n';
    if (o === 'n' && (verse(a) || a.localName === 'p' && a.getElementsByTagName('br').length > 1)) o = 's';
    done.set(a, o); return o;
  };
  return look;
}
document.querySelectorAll('#settings [name=align]').forEach(a => { a.onchange = () => { ft.align = a.value; cr(); Te(); ht && drawNotes(); }; });
