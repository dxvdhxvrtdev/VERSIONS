(() => {
  const slider = document.querySelector('.stage input');
  const [off, on] = Array.from(document.querySelectorAll('.stage .tag'), tag => tag.textContent);
  function split() {
    slider.parentElement.style.setProperty('--split', slider.value + '%');
    slider.setAttribute('aria-valuetext', off + ' ' + slider.value + '%, ' + on + ' ' + (100 - slider.value) + '%');
  }
  slider.addEventListener('input', split);
  split();

  const panels = Array.from(document.querySelectorAll('[data-panel]'));
  const picks = Array.from(document.querySelectorAll('[data-family]'));
  const translations = document.querySelectorAll('.languages a[hreflang]');
  function family(value) {
    for (const panel of panels) panel.hidden = panel.dataset.panel !== value;
    for (const button of picks) button.setAttribute('aria-pressed', String(button.dataset.family === value));
  }
  function followHash() {
    const target = panels.find(panel => '#' + panel.id === location.hash);
    if (!target) return;
    family(target.dataset.panel);
    target.scrollIntoView();
  }
  for (const button of picks) {
    button.addEventListener('click', () => {
      family(button.dataset.family);
      const id = button.getAttribute('aria-controls');
      if (['#liltoon', '#poiyomi'].includes(location.hash)) history.replaceState(null, '', '#' + id);
      for (const link of translations) link.hash = id;
    });
  }
  family('lil');
  followHash();
  addEventListener('hashchange', followHash);

  const jumps = document.querySelector('.jumps');
  const items = Array.from(jumps.querySelectorAll('a'));
  const blocks = items.map(link => document.querySelector(link.hash));
  let current = -1;
  function select() {
    let chosen = 0;
    const line = jumps.offsetHeight + 55;
    blocks.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) chosen = i;
    });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) chosen = items.length - 1;
    if (chosen === current) return;
    current = chosen;
    items.forEach((link, i) => {
      if (i === chosen) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const link = items[chosen];
    if (jumps.scrollWidth > jumps.clientWidth) {
      jumps.scrollLeft = link.offsetLeft - (jumps.clientWidth - link.clientWidth) / 2;
    }
  }
  addEventListener('scroll', select, { passive: true });
  addEventListener('resize', () => { current = -1; select(); });
  document.fonts.ready.then(select);
  const closed = [];
  addEventListener('beforeprint', () => {
    for (const tip of document.querySelectorAll('details:not([open])')) {
      closed.push(tip);
      tip.open = true;
    }
  });
  addEventListener('afterprint', () => {
    for (const tip of closed.splice(0)) tip.open = false;
  });
})();
