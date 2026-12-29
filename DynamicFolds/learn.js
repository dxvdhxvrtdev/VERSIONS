(() => {
  // Both views are Unity captures of the same paused pose.
  for (const pair of document.querySelectorAll('.learn-compare')) {
    const group = pair.querySelector('.learn-switch');
    const buttons = [...group.querySelectorAll('button')];
    const views = [...pair.querySelectorAll('figure')];
    function show(i) {
      buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
      views.forEach((view, n) => { view.hidden = n !== i; });
    }
    buttons.forEach((b, i) => b.addEventListener('click', () => show(i)));
    show(1);
    group.hidden = false;
  }
  const box = document.querySelector('.learn-viewer');
  if (!box || !box.showModal) return;
  const title = box.querySelector('strong');
  const stage = box.querySelector('.learn-stage');
  const scale = box.querySelector('.learn-scale');
  let frame;
  function fit() {
    stage.classList.remove('original-size');
    scale.setAttribute('aria-pressed', 'false');
    stage.scrollTo(0, 0);
  }
  function toggleSize(event) {
    if (stage.classList.contains('original-size')) return fit();
    const rect = frame.getBoundingClientRect();
    const x = event.target === stage || !frame.contains(event.target) ? .5 : (event.clientX - rect.x) / rect.width;
    const y = event.target === stage || !frame.contains(event.target) ? .5 : (event.clientY - rect.y) / rect.height;
    stage.classList.add('original-size');
    scale.setAttribute('aria-pressed', 'true');
    stage.scrollTo(frame.clientWidth * x - stage.clientWidth / 2, frame.clientHeight * y - stage.clientHeight / 2);
  }
  for (const link of document.querySelectorAll('.learn-photo')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      frame = link.querySelector('.learn-frame').cloneNode(true);
      frame.querySelector('img').loading = 'eager';
      title.textContent = link.querySelector('img').alt;
      stage.replaceChildren(frame);
      box.showModal();
      fit();
    });
  }
  stage.addEventListener('click', toggleSize);
  scale.addEventListener('click', toggleSize);
  box.querySelector('.learn-close').onclick = () => box.close();
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => stage.replaceChildren());
})();
