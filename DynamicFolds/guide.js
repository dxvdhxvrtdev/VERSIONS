(() => {
  // Resolve from the shared script so the scope is DynamicFolds/ in every language.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const worker = new URL('refresh.js', document.currentScript.src);
    navigator.serviceWorker.register(worker, { updateViaCache: 'none' }).catch(() => {
      // Private browsing can disable workers. Versioned asset URLs still work.
    });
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

  const root = document.documentElement;
  const theme = document.querySelector('.theme');
  const key = 'DynamicFolds.guide.theme';
  let dark = matchMedia('(prefers-color-scheme: dark)').matches;
  try {
    const saved = localStorage.getItem(key);
    if (saved) dark = saved === 'dark';
  } catch { /* The guide also works with storage disabled. */ }
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.hidden = false;
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(key, root.dataset.theme); } catch {}
  };

  const stage = document.querySelector('.stage');
  const slider = stage.querySelector('input');
  const labels = stage.querySelectorAll('.tag');
  slider.hidden = false;
  document.querySelector('.drag-hint').hidden = false;
  const compare = () => {
    const x = slider.valueAsNumber;
    stage.style.setProperty('--split', x + '%');
    slider.setAttribute('aria-valuetext', x + '% OFF / ' + (100 - x) + '% ON');
    labels[0].hidden = x < 18;
    labels[1].hidden = x > 82;
  };
  slider.addEventListener('input', compare);
  compare();

  const store = document.querySelector('.store');
  const brandClip = store.querySelector('video');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function showBrand() {
    if (reduced.matches || !brandClip.paused) return;
    brandClip.play().catch(() => { /* Keep the static address. */ });
  }
  function stopBrand() {
    store.classList.remove('playing');
    brandClip.pause();
    if (brandClip.readyState) brandClip.currentTime = 0;
  }
  store.addEventListener('pointerenter', showBrand);
  store.addEventListener('pointerleave', stopBrand);
  store.addEventListener('focus', showBrand);
  store.addEventListener('blur', stopBrand);
  brandClip.addEventListener('playing', () => store.classList.add('playing'));
  brandClip.addEventListener('ended', stopBrand);
  reduced.addEventListener('change', stopBrand);

  const toc = document.querySelector('.contents');
  if (!toc) return;
  const toggle = toc.querySelector('button');
  const mobile = matchMedia('(max-width: 57rem)');
  const links = Array.from(toc.querySelectorAll('a'));
  const sections = links.map(a => document.querySelector(a.hash));
  const setOpen = open => toggle.setAttribute('aria-expanded', String(open));
  function adapt() {
    toggle.hidden = !mobile.matches;
    setOpen(false);
  }
  toggle.onclick = () => setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  toc.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !toggle.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!toc.contains(e.target) || e.target.closest('a')) setOpen(false);
  });
  mobile.addEventListener('change', adapt);
  adapt();
  root.classList.add('enhanced');

  let active = -1;
  function highlight() {
    // Use the last heading above the reading line, even in a short last section.
    const bottom = Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 1;
    let n = 0;
    for (let j = 1; j < sections.length; j++) {
      if (!bottom && sections[j].getBoundingClientRect().top > innerHeight * .28) break;
      n = j;
    }
    if (active === n) return;
    if (active >= 0) links[active].removeAttribute('aria-current');
    links[n].setAttribute('aria-current', 'location');
    active = n;
  }
  addEventListener('scroll', highlight, { passive: true });
  addEventListener('resize', highlight);
  addEventListener('load', highlight);
  highlight();

  const file = document.querySelector('.file');
  const copy = file.querySelector('button');
  const path = file.querySelector('code');
  const status = file.querySelector('[role=status]');
  if (navigator.clipboard) {
    copy.hidden = false;
    let reset;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(path.textContent);
        copy.classList.add('copied');
        status.textContent = copy.dataset.done;
        clearTimeout(reset);
        reset = setTimeout(() => {
          copy.classList.remove('copied');
          status.textContent = '';
        }, 2000);
      } catch {
        window.getSelection().selectAllChildren(path);
      }
    };
  }

  const clip = document.querySelector('#demo video');
  document.querySelector('.watch').onclick = () => {
    clip.play().catch(() => { /* Leave the native play button available. */ });
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) clip.pause();
    }).observe(clip);
  }
})();
