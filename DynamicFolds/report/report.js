(() => {
  const copy = document.querySelector('.report-sample button');
  const message = document.getElementById('sample-message');
  const label = copy.querySelector('span');
  const normal = label.textContent;
  let reset;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(message.textContent);
      ok = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(message);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { ok = document.execCommand('copy'); } catch { /* Leave the message selected. */ }
      if (ok) selection.removeAllRanges();
    }
    label.textContent = ok ? copy.dataset.done : copy.dataset.manual;
    clearTimeout(reset);
    reset = setTimeout(() => { label.textContent = normal; }, 2500);
  });

  const viewer = document.querySelector('.shot-dialog');
  const panel = viewer.querySelector('.shot-scroll');
  const close = viewer.querySelector('button');
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  for (const shot of document.querySelectorAll('button.shot')) {
    shot.addEventListener('click', () => {
      const frame = shot.querySelector('.shot-frame').cloneNode(true);
      panel.replaceChildren(frame);
      viewer.querySelector('strong').textContent = shot.dataset.title;
      viewer.showModal();
      panel.scrollLeft = (panel.scrollWidth - panel.clientWidth) * Number(shot.dataset.focus);
    });
  }

  function showLinkedTip() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('.questions details')) target.open = true;
  }
  showLinkedTip();
  addEventListener('hashchange', showLinkedTip);
  const closed = [];
  addEventListener('beforeprint', () => {
    for (const tip of document.querySelectorAll('.questions details:not([open])')) {
      closed.push(tip);
      tip.open = true;
    }
  });
  addEventListener('afterprint', () => {
    for (const tip of closed.splice(0)) tip.open = false;
  });
})();
