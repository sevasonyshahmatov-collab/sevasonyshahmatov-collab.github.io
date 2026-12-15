(function () {
  'use strict';
  const root = document.getElementById('pro-results');
  if (!root) return;
  const status = root.querySelector('[data-pro-status]');
  const table = root.querySelector('[data-pro-table]');
  const body = table.querySelector('tbody');
  const settled = new Map([['win','Зашло'],['loss','Не зашло'],['push','Возврат']]);
  const str = (v, n) => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= n && !/[\x00-\x1f\x7f]/.test(v);
  function isDate(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const d = new Date(v + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }
  function valid(r) {
    return r && Object.keys(r).sort().join() === 'date,event,outcome,score' && isDate(r.date) &&
      str(r.event, 120) && str(r.score, 40) && settled.has(r.outcome);
  }
  fetch('/data/results-pro.json', {cache:'no-cache'}).then((response) => {
    if (!response.ok) throw new Error('Pro feed unavailable');
    return response.json();
  }).then((feed) => {
    if (!feed || feed.schema !== 1 || !Array.isArray(feed.results) || !feed.results.every(valid))
      throw new Error('Invalid Pro feed');
    if (!feed.results.length) return;
    const frag = document.createDocumentFragment();
    for (const result of feed.results.slice().sort((a,b) => b.date.localeCompare(a.date))) {
      const row = document.createElement('tr');
      for (const value of [result.date.split('-').reverse().join('.'), result.event, result.score, settled.get(result.outcome)]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
      }
      frag.appendChild(row);
    }
    body.appendChild(frag);
    table.hidden = false;
    status.hidden = true;
  }).catch(() => { status.textContent = 'Не удалось загрузить итоги Pro.'; });
})();
