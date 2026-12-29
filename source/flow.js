/** Continuous reading, kept separately for each type of book: PDFs start with it on, EPUBs with it off. */
function flowOn() { return ft.flow?.[ht.kind] ?? ht.kind === 'pdf'; }
j('flow').onchange = a => {
  if (ht) ft.flow = { ...ft.flow, [ht.kind]: a.target.checked }, Te();
  if (!tabbed) a.target.blur(); // so that Space plays and pauses again
};
