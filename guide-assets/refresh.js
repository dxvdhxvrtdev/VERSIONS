(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  const worker = new URL('../siusiu-refresh.js', document.currentScript.src);
  const product = document.currentScript.dataset.product;
  // Never claim the repository root or another product's pages.
  if (product && 'serviceWorker' in navigator) {
    const scope = new URL(product + '/', worker);
    if (location.href.startsWith(scope.href)) {
      navigator.serviceWorker.register(worker, { scope: scope.href, updateViaCache: 'none' })
        .catch(() => {}); // Private mode may block registration.
    }
  }

  // A restored tab can bypass navigation entirely. Check the deployment time
  // on return without interrupting an active reader or polling in the background.
  const loaded = Date.parse(document.lastModified);
  let checking = false;
  async function checkOnReturn() {
    if (checking || document.hidden || !Number.isFinite(loaded)) return;
    checking = true;
    try {
      const response = await fetch(location.href, { method: 'HEAD', cache: 'no-cache' });
      if (response.ok && Date.parse(response.headers.get('Last-Modified')) > loaded) {
        location.reload();
      }
    } catch { /* Keep the current guide available offline. */ }
    finally { checking = false; }
  }
  document.addEventListener('visibilitychange', checkOnReturn);
  addEventListener('pageshow', event => { if (event.persisted) checkOnReturn(); });

  // Landing page, first visit or disabled service workers.
  if (!product || !navigator.serviceWorker?.controller) checkOnReturn();
})();
