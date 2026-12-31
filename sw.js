// Keeps reed on this computer, so that it opens without internet. Only the app itself is kept here:
// books, notes and voices are stored by the app, never sent anywhere.
const VERSION = '8c922ea4c6e6cc50b162c3575adc9be6173c5d0020083d95c97a0dd1349abeba', NAME = 'reed-' + VERSION, PAGE = new URL('./', self.location).href;
const hex = async a => [...new Uint8Array(await crypto.subtle.digest('SHA-256', a))].map(t => t.toString(16).padStart(2, '0')).join('');
async function page() {
  // the copy the browser just loaded, or else a fresh one; it has to be exactly this version
  for (const [url, cache] of [[PAGE, 'force-cache'], [PAGE + '?v=' + VERSION.slice(0, 12), 'no-store']]) {
    const a = await fetch(url, { cache }); if (!a.ok) continue;
    const t = await a.arrayBuffer(); if (await hex(t) === VERSION) return new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  throw new Error('This version is not online yet.');
}
addEventListener('install', a => a.waitUntil((async () => { const t = await page(); await (await caches.open(NAME)).put(PAGE, t); await skipWaiting(); })()));
addEventListener('activate', a => a.waitUntil((async () => {
  for (const t of await caches.keys()) if (t.startsWith('reed-') && t !== NAME) await caches.delete(t);
  await clients.claim();
})()));
addEventListener('fetch', a => {
  const t = new URL(a.request.url); t.search = ''; t.hash = '';
  if (a.request.mode === 'navigate' && (t.href === PAGE || t.href === PAGE + 'index.html')) a.respondWith((async () => await (await caches.open(NAME)).match(PAGE) || fetch(a.request))());
});
