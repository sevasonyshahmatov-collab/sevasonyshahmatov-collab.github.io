/* Черновик «Прогнозы канала» (03.12): читает forecasts.json (на основном сайте — /data/forecasts.json,
   его обновляет tools/forecasts_sync.py в GitHub Actions после каждого поста в канале). */
(function () {
  var SRC = '/draft/forecasts/forecasts.json';
  var LG = {khl: 'КХЛ', nhl: 'НХЛ', epl: 'АПЛ', laliga: 'Ла Лига', seriea: 'Серия А', bundesliga: 'Бундеслига', ligue1: 'Лига 1',
    rpl: 'РПЛ', ucl: 'Лига чемпионов', uel: 'Лига Европы', uecl: 'Лига конференций', foot: 'Футбол'};
  var TYPE = {single: 'Ординар', double: 'Двойник', express: 'Экспресс'};
  var MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var $ = function (k) { return document.querySelector('[data-fc="' + k + '"]'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
  var kef = function (k) { return k ? Number(k).toFixed(2).replace('.', ',') : '—'; };
  var when = function (d) { return +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1] + ' · ' + d.slice(11, 16); };
  function nowMsk() { var n = new Date(Date.now() + 3 * 3600e3); return n.toISOString().slice(0, 16).replace('T', ' '); }
  function status(x, live) {
    if (x.r === 'w') return '<span class="fc-st w">✓ Зашёл' + (x.sc ? ' · ' + esc(x.sc) : '') + '</span>';
    if (x.r === 'l') return '<span class="fc-st l">✗ Не зашёл' + (x.sc ? ' · ' + esc(x.sc) : '') + '</span>';
    if (x.r === 'p') return '<span class="fc-st">↺ Возврат' + (x.sc ? ' · ' + esc(x.sc) : '') + '</span>';
    return '<span class="fc-st">' + (live ? 'Матч идёт или ждёт итога' : 'Ждёт матча') + '</span>';
  }
  function em(src) { return src ? '<img class="fc-em" src="/' + esc(src) + '" alt="" loading="lazy" width="32" height="32">' : '<i class="fc-em ph" aria-hidden="true"></i>'; }
  function match(x) {
    var inner = em(x.he) + '<span>' + esc(x.h) + ' <i>—</i> ' + esc(x.a) + '</span>' + em(x.ae);
    return x.link ? '<a class="fc-match" href="/' + esc(x.link) + '">' + inner + '</a>' : '<div class="fc-match">' + inner + '</div>';
  }
  function legMark(r) { return r === 'w' ? '<span class="fc-ls ok">✓</span>' : r === 'l' ? '<span class="fc-ls bad">✗</span>' : r === 'p' ? '<span class="fc-ls">↺</span>' : ''; }
  function card(x, now) {
    var live = !x.r && x.d <= now;
    var top = '<div class="fc-top"><span class="fc-type t-' + x.type + '">' + TYPE[x.type] + '</span><span>' + esc(LG[x.lg] || x.lg) + ' · ' + when(x.d) + '</span>' +
      '<span class="fc-kef"><small>кэф</small>' + kef(x.kef) + '</span></div>';
    var body;
    if (x.kind === 'single') {
      body = match(x) + '<p class="fc-bet">' + esc(x.bet) + '</p>' + (x.note ? '<p class="fc-note">' + esc(x.note) + '</p>' : '');
    } else {
      body = '<ul class="fc-legs">' + x.legs.map(function (l) {
        return '<li>' + match(l) + '<div class="fc-lb"><span>' + esc(l.d.slice(11, 16)) + ' · ' + esc(l.bet) + '</span><b>' + kef(l.kef) + '</b>' + legMark(l.r) + '</div>' +
          (l.sc ? '<div class="fc-lb"><span>Счёт ' + esc(l.sc) + '</span></div>' : '') + (l.why ? '<p class="fc-note fc-why">' + esc(l.why) + '</p>' : '') + '</li>';
      }).join('') + '</ul>' + (x.note ? '<p class="fc-note">' + esc(x.note) + '</p>' : '');
    }
    var foot = '<div class="fc-foot">' + status(x, live) + '<a class="fc-post" href="' + esc(x.url) + '" target="_blank" rel="noopener">Пост №' + (+x.id) + ' →</a></div>';
    return '<article class="fc-card">' + top + body + foot + '</article>';
  }
  fetch(SRC, {cache: 'no-cache'}).then(function (r) { return r.json(); }).then(function (D) {
    var all = D.items, now = nowMsk();
    var b = D.built || ''; $('built').textContent = b ? 'обновлено ' + b.slice(8, 10) + '.' + b.slice(5, 7) + ' в ' + b.slice(11, 16) + ' МСК' : '';
    var soon = all.filter(function (x) { return !x.r; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    var c = D.count || {};
    $('kpi').innerHTML = [[soon.length, 'ждут матча'], [c.single || 0, 'ординаров'], [c.double || 0, 'двойников'], [c.express || 0, 'экспрессов']]
      .map(function (k) { return '<li><b>' + k[0] + '</b><span>' + k[1] + '</span></li>'; }).join('');
    $('soon').innerHTML = soon.length ? soon.map(function (x) { return card(x, now); }).join('') :
      '<p class="fc-empty">Сейчас открытых прогнозов нет — новые появятся здесь сразу после поста в канале.</p>';
    var F = {t: '', s: ''}, shown = 12;
    var chips = [['t', '', 'Все'], ['t', 'single', 'Ординары'], ['t', 'double', 'Двойники'], ['t', 'express', 'Экспрессы'], null, ['s', '', 'Все виды'], ['s', 'hockey', 'Хоккей'], ['s', 'football', 'Футбол']];
    var filt = $('filt');
    filt.innerHTML = chips.map(function (c) { return c ? '<button type="button" class="st-chip" data-k="' + c[0] + '" data-v="' + c[1] + '" aria-pressed="' + (F[c[0]] === c[1]) + '">' + c[2] + '</button>' : '<i aria-hidden="true"></i>'; }).join('');
    function draw() {
      var L = all.filter(function (x) { return (!F.t || x.type === F.t) && (!F.s || x.sport === F.s); });
      $('list').innerHTML = L.slice(0, shown).map(function (x) { return card(x, now); }).join('') || '<p class="fc-empty">Таких прогнозов пока нет.</p>';
      $('more').hidden = L.length <= shown;
    }
    filt.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      F[t.dataset.k] = t.dataset.v; shown = 12;
      filt.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(F[x.dataset.k] === x.dataset.v)); });
      draw();
    });
    $('more').addEventListener('click', function () { shown += 12; draw(); });
    draw();
  }).catch(function () { $('list').innerHTML = '<p class="fc-empty">Не удалось загрузить прогнозы.</p>'; });
})();
