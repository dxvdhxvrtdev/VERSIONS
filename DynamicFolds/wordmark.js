// Same local displacement and 280 ms release as the Dynamic Folds inspector.
(() => {
  const image = document.querySelector('.wordmark');
  const title = image.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width = 933, h = canvas.height = 160;
  const unit = w / 192; // Inspector points in the source image.
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  image.draggable = false;
  title.append(canvas);

  let ink, frame, last, pulse, raf;
  function prepare() {
    ctx.drawImage(image, 0, 0, w, h);
    ink = ctx.getImageData(0, 0, w, h);
    frame = ctx.createImageData(w, h);
  }

  // Bilinear sampling keeps the angular outlines smooth on fractional moves.
  function alpha(x, y) {
    if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) return 0;
    const ix = Math.floor(x), iy = Math.floor(y);
    const u = x - ix, v = y - iy;
    const a = ink.data, i = (iy * w + ix) * 4 + 3, j = i + w * 4;
    return (a[i] * (1-u) + a[i+4] * u) * (1-v) + (a[j] * (1-u) + a[j+4] * u) * v;
  }

  function paint(now) {
    const { x, y, dx, dy, start, strength } = pulse;
    const t = Math.min(1, Math.max(0, (now - start) / 280));
    const gain = strength * (1 - t) ** 2;
    if (gain < .006 || reduced.matches || document.hidden) {
      title.classList.remove('moving');
      canvas.hidden = true;
      raf = null;
      return;
    }

    const data = frame.data;
    data.set(ink.data);
    const left = Math.max(0, Math.floor(x - 54 * unit));
    const right = Math.min(w, x + 54 * unit);
    for (let row = 0; row < h; row++) {
      const py = (row - y) / unit;
      for (let col = left; col < right; col++) {
        const px = (col - x) / unit;
        const r2 = (px / 24) ** 2 + (py / 10) ** 2;
        if (r2 >= 5) continue;
        const edge = Math.max(0, (r2 - 3) / 2);
        const force = unit * gain * Math.exp(-r2) * (1 - edge * edge * (3 - 2 * edge));
        // Canvas Y points down, the inspector shader's UV Y points up.
        const u = col - (.22 * px + 3.1 * dx) * force;
        const v = row - (.1 * py + 1.6 * dy - 2.95 * Math.sin(.16 * px + .27 * py) * dx) * force;
        data[(row * w + col) * 4 + 3] = alpha(u, v);
      }
    }
    ctx.putImageData(frame, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = getComputedStyle(title).color;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    canvas.hidden = false;
    title.classList.add('moving');
    raf = requestAnimationFrame(paint);
  }

  image.addEventListener('pointermove', e => {
    if (reduced.matches || !image.naturalWidth) return;
    const rect = image.getBoundingClientRect();
    const x = (e.clientX - rect.left) * w / rect.width;
    const y = (e.clientY - rect.top) * h / rect.height;
    const elapsed = last ? e.timeStamp - last.time : Infinity;
    const recent = elapsed > 0 && elapsed <= 140;
    const dx = recent ? e.clientX - last.x : e.movementX;
    const dy = recent ? e.clientY - last.y : e.movementY;
    last = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    const length = Math.hypot(dx, dy);
    if (length <= .35 || x < 0 || y < 0 || x >= w || y >= h) return;
    if (!ink) prepare();
    if (alpha(x, y) < 46) return;
    const speed = length / (recent ? Math.max(.008, elapsed / 1000) : 1 / 60);
    const amount = Math.min(1, (speed - 16) / 510);
    if (amount <= .025) return;
    pulse = { x, y, dx: dx / length, dy: dy / length, strength: .3 + .7 * amount, start: performance.now() };
    if (raf == null) raf = requestAnimationFrame(paint);
  });
  image.addEventListener('pointerleave', () => { last = null; });
})();
