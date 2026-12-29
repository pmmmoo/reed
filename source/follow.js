/** Scrolling away by hand stops the page from following the voice; it follows again once the sentence is back in view. */
var byHand = 0;
function inView(s) {
  const a = tr(s).getBoundingClientRect(), v = j('view').getBoundingClientRect();
  return a.height > v.height - 40 ? a.top < v.bottom - v.height / 2 && a.bottom > v.top + v.height / 2 : a.top >= v.top - 2 && a.bottom <= v.bottom + 2;
}
for (const a of ['wheel', 'touchmove']) j('view').addEventListener(a, () => { byHand = Date.now(); }, { passive: true });
j('view').addEventListener('scroll', async () => {
  if (!ht || !kt || ae && Date.now() - byHand > 400) return;
  const page = await Mt(it.sec), s = page?.list[it.sent];
  if (!s || !kt || Ce !== it.sec) return;
  const seen = inView(s);
  if (seen !== ae) ae = seen, Gt();
}, { passive: true });
// the button can appear under the pointer: scrolling over it still scrolls the text
j('back2').addEventListener('wheel', a => { byHand = Date.now(); j('view').scrollBy({ top: a.deltaY * (a.deltaMode === 1 ? 24 : 1), behavior: 'instant' }); }, { passive: true });
