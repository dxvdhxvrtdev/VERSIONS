(() => {
  const prices = [...document.querySelectorAll('.pricing time')].map(time => ({
    start: Date.parse(time.dateTime),
    row: time.closest('div')
  }));
  let timer;
  function update() {
    clearTimeout(timer);
    const now = Date.now();
    const next = prices.findIndex(price => price.start > now);
    const current = next === -1 ? prices.length - 1 : next - 1;
    prices.forEach(({ row }, index) => {
      if (index === current) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
    if (next !== -1) {
      timer = setTimeout(update, Math.min(prices[next].start - now, 86400000));
    }
  }
  update();
  window.addEventListener('pageshow', update);
  document.addEventListener('visibilitychange', update);
})();
