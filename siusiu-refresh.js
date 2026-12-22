// GitHub Pages gives even the guide HTML a ten-minute cache lifetime.
// Revalidate on navigation, letting the browser reuse unchanged responses.
const guide = self.registration.scope;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const css = new URL('../guide.css', guide);
  const assets = new URL('../guide-assets/', guide);
  if (!url.href.startsWith(guide) && !url.href.startsWith(assets.href) &&
      !(url.origin === css.origin && url.pathname === css.pathname)) return;
  if (!['document', 'style', 'script', 'image', 'font'].includes(request.destination)) return;
  if (request.cache !== 'default') return;

  event.respondWith(revalidate(request));
});

async function revalidate(request) {
  let response;
  try {
    response = await fetch(request, { cache: 'no-cache' });
  } catch {
    return fetch(request);
  }
  // Keep the HTTP cache for conditional requests, but prevent a second,
  // in-memory copy from bypassing the worker when switching languages.
  if (!response.ok || !['style', 'script'].includes(request.destination)) return response;
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  return new Response(response.body, { headers, status: response.status });
}
