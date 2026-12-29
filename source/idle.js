// The voice is loaded when it is first needed, and leaves the memory after ten minutes without listening.
var QUIET = 6e5, quietSince = Date.now(), clickTimer = 0;
async function wake() {
  if (Ct.state !== 'idle') return;
  const run = Oe.run = (Oe.run || 0) + 1, key = engines[engine()].key;
  Ct.state = 'starting'; fe();
  const a = await ue('files', 'readonly', t => t.get(key)).catch(() => null);
  if (run !== Oe.run) return;
  if (a) return Oe(a);
  Ct.state = 'none'; if (kt) ne(); fe();
}
function rest() { dropWorker(); Ct.state = 'idle'; fe(); }
setInterval(() => { if (kt || Ct.state !== 'ready') quietSince = Date.now(); else if (Date.now() - quietSince > QUIET) rest(); }, 1e4);
/** A click moves the marker; while the voice plays, it goes on from there. */
function goTo(sec, sent) {
  clearTimeout(clickTimer);
  if (!kt) { byHand = Date.now(); return qt(sec, sent, false); } // the page stays where it is
  clickTimer = setTimeout(() => { if (ht && it.sec === sec && getSelection().isCollapsed) qt(sec, sent); }, 250); // a double click selects a word instead
}
addEventListener('dblclick', () => clearTimeout(clickTimer));
/** Starts at the sentence where the selected text begins. */
async function playFrom(a) {
  const sec = Ce, page = await Mt(sec), { startContainer: n, startOffset: o } = a;
  // comparePoint: 0 inside the sentence, -1 before it
  let k = page.list.findIndex(s => { const e = tr(s); return e.comparePoint(n, o) <= 0 && !(e.endContainer === n && e.endOffset === o); });
  hideTools(); getSelection().removeAllRanges();
  return qt(sec, k < 0 ? it.sent : headOf(page.list, k), true);
}
