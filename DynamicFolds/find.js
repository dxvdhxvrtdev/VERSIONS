(() => {
  const dialog = document.getElementById('finder');
  if (!dialog) return;
  const query = dialog.querySelector('input');
  const hits = dialog.querySelector('#hits');
  const status = dialog.querySelector('[role=status]');
  const clear = dialog.querySelector('.clear-search');
  const expand = document.querySelector('#sliders .expand');
  const controls = Array.from(document.querySelectorAll('#sliders details'));

  function updateExpand() {
    expand.textContent = controls.every(row => row.open) ? expand.dataset.less : expand.dataset.more;
  }
  expand.hidden = false;
  expand.onclick = () => {
    const open = !controls.every(row => row.open);
    for (const row of controls) row.open = open;
    updateExpand();
  };
  for (const row of controls) row.addEventListener('toggle', updateExpand);

  // The target stays addressable when a link is shared or revisited through history.
  function reveal(id, focus) {
    const target = document.getElementById(id);
    if (!target || !target.closest('article')) return;
    if (target.matches('details')) target.open = true;
    if (focus) {
      const entry = target.matches('.learn-step') ? target : target.querySelector('summary') || target;
      if (!entry.matches('summary')) entry.tabIndex = -1;
      entry.focus({ preventScroll: true });
    }
    target.scrollIntoView({ block: 'start' });
  }
  function followHash() {
    const id = location.hash.slice(1);
    if (document.getElementById(id)?.matches('details')) reveal(id, false);
  }
  addEventListener('hashchange', followHash);
  followHash();

  if (!dialog.showModal) return;
  const clean = s => s.replace(/\s+/g, ' ').trim();
  const normalize = s => clean(s.normalize('NFKC').toLowerCase().replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' '));
  const content = el => clean(el?.textContent || '');
  const index = [];
  function record(node, title, body, context = '', range = '') {
    const labels = (node.dataset.names || '').split('|').map(normalize);
    const names = [normalize(title), ...labels].filter(Boolean);
    const terms = normalize(node.dataset.terms || '');
    const detail = normalize(body + ' ' + range);
    const fields = [names.join(' '), terms, detail, normalize(context)];
    index.push({ id: node.id, chapter: node.matches('section'), title, context, range,
      names, fields, body, haystack: fields.join(' ') });
  }
  // Read textContent once, including closed entries. Search never leaves this page.
  for (const section of document.querySelectorAll('article section')) {
    const heading = content(section.querySelector('h2')).replace(/^\d+\s*/, '');
    const overview = [];
    let group = '';
    for (const child of section.children) {
      if (child.matches('.learn-step')) {
        record(child, content(child.querySelector('h3')), [...child.querySelectorAll('p,figcaption')].map(content).join(' '), heading);
      } else if (child.matches('h3')) {
        group = content(child);
        const next = child.nextElementSibling;
        record(child, group, next?.matches('p') ? content(next) : '', heading);
      } else if (child.matches('details')) {
        const label = child.querySelector('summary span') || child.querySelector('summary');
        const text = [...child.querySelectorAll('p,dt,dd')].map(content).join(' ');
        record(child, content(label), text, [heading, group].filter(Boolean).join(' / '),
          content(child.querySelector('summary code')));
      } else if (child.matches('dl') && child.querySelector('dt[id]')) {
        for (const term of child.querySelectorAll('dt')) {
          record(term, content(term), content(term.nextElementSibling), heading);
        }
      } else if (child.matches('figure[id]')) {
        record(child, content(child.querySelector('figcaption')) || heading, content(child), heading);
      } else if (child.matches('p,ol,ul,dl,figure') && !group) {
        overview.push(content(child));
      }
    }
    record(section, heading, overview.join(' '));
  }

  function score(doc, phrase, words) {
    if (!phrase) return doc.chapter ? 1 : 0;
    if (doc.names.includes(phrase)) return doc.id.includes('-group-') ? 900 : 1000;
    const matches = text => words.every(word => /^[a-z]$/.test(word)
      ? new RegExp('\\b' + word + '\\b').test(text) : text.includes(word));
    if (!matches(doc.haystack)) return 0;
    const field = doc.fields.findIndex(matches);
    if (field < 0) return 20;
    const text = doc.fields[field];
    const bonus = text.startsWith(phrase) ? 15 : text.includes(phrase) ? 10 : 0;
    return [180, 110, 75, 30][field] + bonus;
  }

  function add(parent, tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }

  function render() {
    const raw = query.value.trim();
    const phrase = /^[\[\]]+$/.test(raw) ? 'brackets' : normalize(raw);
    const words = phrase.split(' ');
    const results = index.map(doc => ({ doc, rank: score(doc, phrase, words) }))
      .filter(item => item.rank).sort((a, b) => b.rank - a.rank);
    const list = document.createDocumentFragment();
    for (const { doc } of results) {
      const link = add(list, 'a', '');
      link.href = '#' + doc.id;
      if (doc.context) add(link, 'small', doc.context);
      const title = add(link, 'strong', doc.title);
      if (doc.range) add(title, 'code', doc.range);
      if (phrase && doc.body) {
        const excerpt = doc.body.split(/(?<=[.!?])\s+|(?<=。)/u)
          .find(line => words.some(word => normalize(line).includes(word)));
        add(link, 'span', excerpt || doc.body);
      }
    }
    hits.replaceChildren(list);
    hits.scrollTop = 0;
    clear.hidden = !query.value;
    status.textContent = !phrase ? dialog.dataset.index : results.length
      ? dialog.dataset.count + ' · ' + results.length : dialog.dataset.empty;
  }

  function openSearch() {
    document.querySelector('.toc-toggle').setAttribute('aria-expanded', 'false');
    query.value = '';
    render();
    dialog.showModal();
    query.focus();
  }
  for (const button of document.querySelectorAll('.find-open')) {
    button.hidden = false;
    button.onclick = openSearch;
    if (/Mac|iPhone|iPad/.test(navigator.platform)) button.querySelector('kbd').textContent = '⌘ K';
  }
  clear.onclick = () => { query.value = ''; render(); query.focus(); };
  query.oninput = render;
  dialog.querySelector('.close-search').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('#hits a, .lookup');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    if (location.hash !== link.hash) location.hash = link.hash;
    reveal(link.hash.slice(1), true);
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey) return;
    const command = event.metaKey || event.ctrlKey;
    if (command && !event.shiftKey && event.code === 'KeyK') {
      event.preventDefault();
      if (dialog.open) query.select();
      else openSearch();
      return;
    }
    if (!dialog.open) {
      if (event.key === '/' && !command && !event.target.isContentEditable &&
          !event.target.matches('input,textarea,select')) {
        event.preventDefault();
        openSearch();
      }
      return;
    }
    if (event.target === query && event.key === 'Enter') {
      event.preventDefault();
      hits.firstElementChild?.click();
    }
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    if (event.target !== query && !hits.contains(event.target)) return;
    event.preventDefault();
    const down = event.key === 'ArrowDown';
    const target = event.target === query ? (down ? hits.firstElementChild : hits.lastElementChild)
      : (down ? event.target.nextElementSibling : event.target.previousElementSibling);
    (target || query).focus();
  });
})();
