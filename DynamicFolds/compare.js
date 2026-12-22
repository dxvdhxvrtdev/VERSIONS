// The top half of each film is OFF, the bottom half ON. A single decoder
// keeps both poses on the same frame through pauses, looping and dragging.
(() => {
  const box = document.querySelector('.comparison');
  const stage = box.querySelector('.stage');
  const slider = stage.querySelector('input');
  const [off, on] = stage.querySelectorAll('.tag');
  const takes = [...box.querySelectorAll('.take')];
  const buttons = [...box.querySelectorAll('.zones button')];
  const play = box.querySelector('.play-take');
  const error = box.querySelector('[role=status]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function createScreen(take) {
    const view = take.querySelector('canvas') || document.createElement('canvas');
    view.hidden = true;
    view.setAttribute('aria-hidden', 'true');
    take.append(view);
    return view.getContext('2d', {alpha:false});
  }
  let ctx = createScreen(takes[0]);
  const film = document.createElement('video');
  film.muted = film.loop = film.playsInline = true;
  let index = 0, selected = 0, change = 0, animation, frame;
  const manual = !film.requestVideoFrameCallback;
  function paint() {
    if (film.readyState < 2 || !film.videoWidth) return;
    const canvas = ctx.canvas;
    const w = film.videoWidth, h = film.videoHeight / 2;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const cut = Math.round(w * slider.valueAsNumber / 100);
    if (cut) ctx.drawImage(film, 0, 0, cut, h, 0, 0, cut, h);
    if (cut < w) ctx.drawImage(film, cut, h, w-cut, h, cut, 0, w-cut, h);
    canvas.hidden = false;
  }
  function tick() {
    if (film.paused) return;
    paint();
    frame = manual ? requestAnimationFrame(tick) : film.requestVideoFrameCallback(tick);
  }
  function compare(x = slider.valueAsNumber) {
    stage.style.setProperty('--split', x + '%');
    slider.setAttribute('aria-valuetext', Math.round(x) + '% OFF / ' + Math.round(100-x) + '% ON');
    off.hidden = x < 19;
    on.hidden = x > 81;
    if (ctx && !ctx.canvas.hidden) paint();
  }
  function state(active) {
    const label = active ? play.dataset.pause : play.dataset.play;
    play.setAttribute('aria-label', label);
    play.querySelector('span').textContent = label;
    play.classList.toggle('running', active);
  }
  function stop() {
    film.pause();
    cancelTick();
    play.removeAttribute('aria-busy');
    state(false);
  }
  function run() {
    if (!film.src) film.src = takes[index].dataset.film;
    error.hidden = true;
    state(true);
    film.play().catch(e => {
      if (e.name === 'AbortError') return;
      stop();
      error.hidden = false;
    });
  }
  function cancelTick() {
    if (manual) cancelAnimationFrame(frame);
    else if (frame !== undefined) film.cancelVideoFrameCallback(frame);
    frame = undefined;
  }
  film.onwaiting = () => { if (!film.paused) play.setAttribute('aria-busy','true'); };
  film.onplaying = () => {
    play.removeAttribute('aria-busy');
    cancelTick();
    tick();
  };
  film.onpause = () => { if (film.paused) state(false); };
  film.onerror = () => {
    stop();
    if (ctx) ctx.canvas.hidden = true;
    film.removeAttribute('src');
    error.hidden = false;
  };
  play.onclick = () => film.paused ? run() : stop();
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
    }).observe(stage);
  }

  async function select(n) {
    const token = ++change;
    selected = n;
    error.hidden = true;
    const next = takes[n];
    const tab = buttons[n];
    tab.setAttribute('aria-busy','true');
    try {
      await Promise.all([...next.querySelectorAll('img')].map(img => {
        if (!img.hasAttribute('src')) img.src = img.dataset.src;
        return img.decode();
      }));
    } catch {
      if (token === change) {
        error.hidden = false;
        selected = index;
        for (const img of next.querySelectorAll('img')) if (!img.naturalWidth) img.removeAttribute('src');
      }
      return;
    } finally { tab.removeAttribute('aria-busy'); }
    if (token !== change || n === index) return;
    const replay = !film.paused;
    stop();
    film.removeAttribute('src');
    film.load();
    ctx = createScreen(next);
    buttons[index].setAttribute('aria-pressed','false');
    tab.setAttribute('aria-pressed','true');
    box.style.setProperty('--position', n);
    animation?.cancel();
    const previous = takes[index];
    index = n;
    next.hidden = false;
    if (reduced.matches || !next.animate) previous.hidden = true;
    else {
      next.style.zIndex = '1';
      animation = next.animate([{opacity:0}, {opacity:1}], {duration:380,easing:'ease-out'});
      animation.onfinish = animation.oncancel = () => {
        previous.hidden = previous !== takes[index];
        next.style.zIndex = '';
      };
    }
    if (replay) run();
  }
  buttons.forEach((b,n) => b.onclick = () => { if (n !== selected) select(n); });
  box.querySelector('figcaption').hidden = false;
  play.hidden = !ctx || !film.canPlayType('video/mp4');
  slider.hidden = false;
  compare();

  // Reveal the comparison once. Pointer and keyboard input always take priority.
  let sweep;
  const interrupt = e => {
    cancelAnimationFrame(sweep);
    if (sweep > 0 && e.target !== slider) slider.value = slider.defaultValue;
    sweep = -1;
    compare();
  };
  for (const event of ['pointerdown','keydown','input']) box.addEventListener(event, interrupt);
  Promise.all([...takes[0].querySelectorAll('img')].map(img => img.decode())).then(() => {
    if (sweep === -1 || reduced.matches || document.hidden || slider.value !== slider.defaultValue) return;
    const start = performance.now(), end = slider.valueAsNumber;
    function reveal(now) {
      const t = Math.min(1, Math.max(0, (now-start)/1350));
      const x = end + 28 * Math.sin(Math.PI * t) ** 2;
      slider.value = Math.round(x);
      compare(x);
      sweep = t < 1 ? requestAnimationFrame(reveal) : -1;
    }
    sweep = requestAnimationFrame(reveal);
  }).catch(() => {});
})();

// 4 × 5 atlas. Tile zero is OFF. Tiles 1–18 are Unity
// renders of the Play Test strength control at 0.2, 0.3, …, 1.9 in the same fixed pose.
(() => {
  const panel = document.querySelector('.tester');
  if (!panel) return;
  const sample = panel.querySelector('.sample');
  const strength = panel.querySelector('input');
  const toggle = panel.querySelector('.show');
  const output = panel.querySelector('output');
  const format = new Intl.NumberFormat(document.documentElement.lang, {minimumFractionDigits:1});
  function update(enabled) {
    const n = Math.round(strength.valueAsNumber * 10) - 1;
    toggle.setAttribute('aria-checked', String(enabled));
    const i = enabled ? n : 0;
    sample.style.backgroundPosition = (i%4 * 100/3) + '% ' + (Math.floor(i/4) * 25) + '%';
    output.value = format.format(strength.valueAsNumber);
    strength.style.setProperty('--level', (n-1)*100/17 + '%');
  }
  toggle.onclick = () => update(toggle.getAttribute('aria-checked') !== 'true');
  strength.oninput = () => update(true);
  panel.querySelector('.reset').onclick = () => {
    strength.value = strength.defaultValue;
    update(true);
  };
  update(true);
  // Reserve the preview's height so direct section links stay aligned on slow connections.
  panel.hidden = false;
  const atlas = new Image();
  atlas.onload = () => {
    sample.style.backgroundImage = 'url("' + atlas.src + '")';
    document.querySelector('.watch').hidden = false;
  };
  atlas.onerror = () => { panel.hidden = true; };
  atlas.fetchPriority = 'low';
  atlas.src = sample.dataset.src;
})();
