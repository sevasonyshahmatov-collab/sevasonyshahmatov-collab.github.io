/* v5 · «Статистика» раздела (/hockey/stats/, /football/stats/), задание 28.11.
   Всё считается в браузере из открытого /data/results.json: все прогнозы канала по виду спорта (одиночные и экспрессы),
   включая проигрыши. Процент зашедших = зашло / (зашло + не зашло), возвраты не в счёт; итог — сумма u (ставка 1 ед.);
   ROI = итог / число прогнозов с кэфом. Вывод — textContent, свои SVG. */
(function () {
  /* «Статистика» в меню шапки — активный пункт (как в разделах, sec5.js) */
  (function nav() {
    if (!/\/(hockey|football)\//.test(location.pathname)) return;
    var sp = /\/football\//.test(location.pathname) ? 'football' : 'hockey', href = '/' + sp + '/stats/';
    var put = function () {
      var g = document.querySelector('nav.gnav');
      if (g && !g.querySelector('.s5-navst')) { g.querySelectorAll('.on').forEach(function (e) { e.classList.remove('on'); }); g.insertAdjacentHTML('beforeend', '<a class="s5-navst on" aria-current="page" href="' + href + '">Статистика</a>'); }
      var m = document.querySelector('#mpanel .mseg'); if (m && !m.parentNode.querySelector('.s5-navst')) m.insertAdjacentHTML('afterend', '<a class="s5-navst s5-navst-m" href="' + href + '">Статистика прогнозов</a>');
    };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', put) : put(); setTimeout(put, 1500);
  })();

  'use strict';
  var root = document.querySelector('main.st'); if (!root) return;
  var SPORT = root.dataset.sport === 'football' ? 'football' : root.dataset.sport === 'all' ? 'all' : 'hockey';   /* all — /results.html (01.12) */
  var LG = {khl: 'КХЛ', nhl: 'НХЛ', ucl: 'Лига чемпионов', uel: 'Лига Европы', uecl: 'Лига конференций', epl: 'АПЛ', laliga: 'Ла Лига', seriea: 'Серия А',
    bundesliga: 'Бундеслига', ligue1: 'Лига 1', rpl: 'РПЛ', foot: 'Другие турниры'};
  var MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var MONN = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  var $ = function (k) { return root.querySelector('[data-st="' + k + '"]'); };
  var el = function (t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  var dec = function (x, d) { return Number(x).toLocaleString('ru-RU', {minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d}); };
  var sgn = function (x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + dec(Math.abs(x)); };
  var plural = function (n, a, b, c) { n = Math.abs(n) % 100; var d = n % 10; return n > 10 && n < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
  var dday = function (s) { return +s.slice(8, 10) + ' ' + MON[+s.slice(5, 7) - 1]; };
  var NS = 'http://www.w3.org/2000/svg';
  var sv = function (t, a) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); return n; };

  function agg(list) {
    var o = window.jvMoney(list);                 // одно правило для всего сайта (skin/money5.js)
    o.u = o.units; return o;
  }
  var kindOf = function (x) { if (x.pro) return x.kind; return x.kind === 'express' ? (x.legs && x.legs.length === 2 ? 'double' : 'express') : 'single'; };
  var stakeOf = function (x) { return x.stake || {single: 10000, double: 20000, express: 30000}[kindOf(x)]; };   /* stake в данных — точная сумма (у «Двойника» 10 000 ₽) */
  var netOf = function (x) { var s = stakeOf(x); return x.r === 'w' ? (x.kef ? Math.round((x.kef - 1) * s) : null) : x.r === 'l' ? -s : x.r === 'p' ? 0 : null; };
  var rub = function (n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('ru-RU') + ' ₽'; };

  function cashResult(rows) {
    var total = 0, missingOdds = 0;
    rows.forEach(function (x) {
      var net = netOf(x);
      if (net != null) total += net;
      else if (x.r === 'w') missingOdds++;
    });
    return {total: total, missingOdds: missingOdds};
  }

  /* Только проверенные публичные данные уже рассчитанных VIP прогнозов. */
  function projectPro(feed) {
    var outcomes = {win:'w', loss:'l', push:'p'};
    var validText = function (v, n) { return typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= n && !/[\x00-\x1f\x7f]/.test(v); };
    var odds = function (v) { return v === null || (Number.isFinite(v) && v >= 1 && v <= 1000); };
    var crestPath = function (v) { return typeof v === 'string' && (v === '' || /^assets\/(?:em|fc)\/[a-z0-9_][a-z0-9_-]*\.webp$/.test(v)); };
    if (!feed || feed.schema !== 2 || !Array.isArray(feed.results)) return [];
    var seen = new Set();
    return feed.results.filter(function (r) {
      if (!r || !validText(r.event, 120) || !validText(r.score, 40) || !odds(r.kef)) return false;
      var keys = (r.balanceOnly === true ? 'balanceOnly,' : '') + 'date,event,kef,kind,legs,outcome,score,sport';
      if (Object.keys(r).sort().join() !== keys) return false;
      if (!['hockey','football'].includes(r.sport) || !['double','express'].includes(r.kind) || !Object.hasOwn(outcomes, r.outcome)) return false;
      if (!Array.isArray(r.legs)) return false;
      if (r.balanceOnly === true ? r.legs.length !== 0 : (r.kind === 'double' ? r.legs.length !== 2 : r.legs.length < 3 || r.legs.length > 12)) return false;
      if (!r.legs.every(function (g) {
        return g && Object.keys(g).sort().join() === 'a,ae,bet,h,he,kef,outcome,sc' && validText(g.h, 64) && validText(g.a, 64) &&
          validText(g.bet, 140) && validText(g.sc, 30) && odds(g.kef) && Object.hasOwn(outcomes, g.outcome) && crestPath(g.he) && crestPath(g.ae);
      })) return false;
      if (typeof r.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return false;
      var d = new Date(r.date + 'T00:00:00Z');
      if (Number.isNaN(d.getTime()) || d.toISOString().slice(0,10) !== r.date) return false;
      var key = [r.date,r.event,r.kind,r.sport].join('|');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map(function (r) {
      return {pro:true, balanceOnly:r.balanceOnly === true, d:r.date, sport:r.sport, kind:r.kind, lg:r.sport === 'hockey' ? 'nhl' : 'foot', r:outcomes[r.outcome], sc:'', kef:r.kef,
        bet:r.kind === 'double' ? 'Двойник из 2 событий' : 'Экспресс из ' + r.legs.length + ' событий',
        legs:r.legs.map(function (g) { return {h:g.h, a:g.a, bet:g.bet, kef:g.kef, sc:g.sc, r:outcomes[g.outcome], he:g.he, ae:g.ae}; })};
    });
  }

  var mainResults = fetch('/data/results.json', {cache:'no-cache'}).then(function (r) { if (!r.ok) throw new Error('results'); return r.json(); });
  /* Отдельно проверенные пропуски не теряются при очередной выгрузке из канала. */
  var checkedResults = fetch('/data/results-verified-additions.json', {cache:'no-cache'}).then(function (r) {
    if (!r.ok) return []; return r.json();
  }).then(function (rows) { return Array.isArray(rows) ? rows : []; }).catch(function () { return []; });
  function mergeChecked(J, rows) {
    var picks = J.picks || [];
    var norm = function (v) { return String(v || '').normalize('NFKC').toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9.,+−-]+/g, ' ').trim(); };
    rows.forEach(function (x) {
      if (!x || x.kind !== 'single' || !['hockey','football'].includes(x.sport) || !['w','l','p'].includes(x.r) ||
          !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(x.d || '') || !Number.isFinite(x.kef) || x.kef < 1 ||
          !x.h || !x.a || !x.bet || !x.sc || !/^https:\/\/www\.khl\.ru\/news\/[\d/]+\.html$/.test(x.url || '')) return;
      var existing = picks.find(function (p) {
        if (p.kind !== 'single' || String(p.d || '').slice(0,10) !== x.d.slice(0,10) ||
            norm(p.h) !== norm(x.h) || norm(p.a) !== norm(x.a)) return false;
        if (norm(p.bet) === norm(x.bet)) return true;
        var b = norm(p.bet);
        return x.checkKey === 'ska-itb2' && /(?:тотал|итб)/.test(b) && /(?:ска|итб2)/.test(b) &&
          /(?:больше|итб|тб)/.test(b) && /(?:^| )2(?:[.,]0+)?(?: |$)/.test(b);
      });
      if (!existing) picks.push(x);
      else if (!existing.r) { existing.r = x.r; existing.sc = x.sc; existing.u = x.u; if (!existing.kef) existing.kef = x.kef; }
    });
    J.picks = picks;
  }
  var proResults = SPORT !== 'all' ? Promise.resolve([]) : fetch('/data/results-pro.json', {cache:'no-cache'})
    .then(function (r) { if (!r.ok) throw new Error('Pro results'); return r.json(); }).then(projectPro).catch(function () { return []; });
  // Reviewed outcomes for specific published ordinaries, retained across journal refreshes.
  // Hide only the explicitly excluded card; its settled outcome still counts in the balance.
  function applyReviewedOrdinaries(J) {
    var reviewed = [[2006,"2026-12-17","khl","Шанхайские Драконы","Спартак","Спартак Тб 2,5 в осн. время",1.67,"l","3:0",true],[2010,"2026-12-17","khl","Сочи","Локомотив","Ф2(-1.5)",1.77,"w","1:3",false],[2011,"2026-12-18","nhl","Вашингтон","Детройт","Победа Вашингтона в основное время",1.88,"l","1:4",false],[2012,"2026-12-18","nhl","Нью-Джерси","Торонто","ТБ 5,5 в осн. время",1.6,"l","2:1",false],[2021,"2026-12-18","nhl","Оттава","Чикаго","ТБ 5,5 в осн. время",1.85,"w","1:5",false]];
    (J.picks || []).forEach(function (p) {
      if (p.kind !== 'single' || p.sport !== 'hockey') return;
      var row = reviewed.find(function (x) { return Number(p.id) === x[0] &&
        String(p.d || '').slice(0,10) === x[1] && p.lg === x[2] &&
        p.h === x[3] && p.a === x[4] && p.bet === x[5] && Number(p.kef) === x[6]; });
      if (!row) return;
      p.r = row[7]; p.sc = row[8]; p.u = p.r === 'w' ? Math.round((p.kef - 1) * 100) / 100 : -1;
      if (row[9]) p.balanceOnly = true;
    });
  }
  Promise.all([mainResults, proResults, checkedResults]).then(function (feeds) { mergeChecked(feeds[0], feeds[2]); applyReviewedOrdinaries(feeds[0]); draw(feeds[0], feeds[1]); }).catch(function () {
    $('list').replaceChildren(el('li', 'st-empty', 'Не удалось загрузить итоги. Обновите страницу чуть позже.'));
    $('cap').textContent = 'нет данных';
  });

  var EM = {};
  function draw(J, pro) {
    (J.picks || []).forEach(function (x) { [x].concat(x.legs || []).forEach(function (g) { if (g.h && g.he) EM[g.h] = EM[g.h] || g.he; if (g.a && g.ae) EM[g.a] = EM[g.a] || g.ae; }); });
    var all = (J.picks || []).concat(pro).filter(function (x) { return SPORT === 'all' || x.sport === SPORT; }).sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : (b.id || 0) - (a.id || 0); });
    var done = all.filter(function (x) { return x.r === 'w' || x.r === 'l' || x.r === 'p'; });
    var T = agg(done);
    var b = $('built'); if (b && J.built) b.textContent = 'Обновлено ' + dday(J.built) + ', ' + J.built.slice(11, 16) + ' МСК';
    /* герой */
    $('rate').textContent = dec(T.rate);
    $('bar').style.width = T.rate.toFixed(1) + '%';
    $('cap').textContent = T.w + ' из ' + (T.w + T.l) + ' — с ' + dday(J.since || done[done.length - 1].d) + (T.p ? '; ' + T.p + ' ' + plural(T.p, 'возврат', 'возврата', 'возвратов') + ' не в счёт' : '');
    var kpi = $('kpi');
    [[String(T.n), plural(T.n, 'прогноз', 'прогноза', 'прогнозов') + ' с итогом'],
     [sgn(T.u) + ' ед.', 'итог при ставке 1 ед.: зашёл +(кэф − 1), не зашёл −1, возврат 0'],
     [(T.roi >= 0 ? '+' : '−') + dec(Math.abs(T.roi)) + ' %', 'ROI = прибыль / ' + T.stakes + ' ' + plural(T.stakes, 'ставку', 'ставки', 'ставок') + ' по 1 ед.' + (T.nokef ? ' (' + T.nokef + ' зашедших без кэфа не в денежном итоге)' : '')],
     [dec(T.kef, 2), 'средний коэффициент']].forEach(function (k) { var li = el('li'); li.append(el('b', '', k[0]), el('span', '', k[1])); kpi.append(li); });
    if (T.n < 60) kpi.append(el('li', 'st-warn', 'Пока мало прогнозов (' + T.n + ') — процент может заметно меняться.'));
    line(done.slice().reverse());
    months(done);
    var LGC = {}; done.forEach(function (x) { LGC[LG[x.lg] || x.lg] = x.lg; });
    bars($('lg'), group(done, function (x) { return LG[x.lg] || x.lg; }), null, function (name) { return LGC[name]; });
    bars($('kef'), group(done.filter(function (x) { return x.kef; }), function (x) { return x.kef < 1.6 ? 'до 1,60' : x.kef < 1.8 ? '1,60–1,79' : x.kef < 2 ? '1,80–1,99' : '2,00 и выше'; },
      ['до 1,60', '1,60–1,79', '1,80–1,99', '2,00 и выше']));
    bars($('kind'), group(done, function (x) { return kindOf(x) === 'double' ? 'Двойники (выбор автора)' : kindOf(x) === 'express' ? 'Экспрессы (выбор автора)' : x.src === 'model' ? 'Одиночные · выбор модели' : x.src === 'author' ? 'Одиночные · выбор автора' : 'Одиночные · ранние посты'; }));
    list(all);
  }

  function group(list, key, order) {
    var g = {}; list.forEach(function (x) { var k = key(x); (g[k] = g[k] || []).push(x); });
    var ks = order ? order.filter(function (k) { return g[k]; }) : Object.keys(g).sort(function (a, b) { return g[b].length - g[a].length; });
    return ks.map(function (k) { return [k, agg(g[k])]; });
  }
  /* 02.12: эмблема лиги крупно и полупрозрачно на фоне карточки + мягкий цвет лиги */
  var LOGO = {khl: 'khl', nhl: 'nhl', ucl: 'ucl', uel: 'uel', epl: 'epl', laliga: 'laliga', seriea: 'seriea', bundesliga: 'bundesliga', ligue1: 'ligue1', rpl: 'rpl'};
  var LCOL = {khl: '#2a6fdb', nhl: '#9aa6b8', ucl: '#3b5bdb', uel: '#f08c00', uecl: '#2fb344', epl: '#8e44ad', laliga: '#ff4b44', seriea: '#1c7ed6', bundesliga: '#e03131', ligue1: '#d6e03a', rpl: '#e8590c', foot: '#868e96'};
  function bars(ul, rows, order, codeOf) {
    rows.forEach(function (r) {
      var a = r[1], li = el('li'), top = el('p', 'st-bt'), bar = el('i', 'st-bar'), u = el('u');
      var code = codeOf && codeOf(r[0]);
      if (code) {
        li.className = 'st-lgc'; li.style.setProperty('--lc', LCOL[code] || '#868e96');
        if (LOGO[code]) { var im = el('img', 'st-lgbg'); im.src = '/assets/lg/' + LOGO[code] + '.webp'; im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.loading = 'lazy'; im.onerror = function () { im.remove(); }; li.append(im); }
      }
      top.append(el('span', '', r[0]), el('b', '', dec(a.rate) + ' %'));
      u.style.width = a.rate.toFixed(1) + '%'; bar.append(u); bar.setAttribute('aria-hidden', 'true');
      li.append(top, bar, el('small', '', a.w + ' из ' + (a.w + a.l) + ' зашло · итог ' + sgn(a.u) + ' ед.' + (a.n < 20 ? ' · мало данных' : '')));
      ul.append(li);
    });
  }
  function months(list) {
    var tb = $('months').tBodies[0], g = group(list, function (x) { return x.d.slice(0, 7); });
    g.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; });
    g.forEach(function (r) {
      var a = r[1], tr = document.createElement('tr');
      [MONN[+r[0].slice(5) - 1] + ' ' + r[0].slice(0, 4), a.n, a.w, a.l, a.p, dec(a.rate) + ' %', sgn(a.u), (a.roi >= 0 ? '+' : '−') + dec(Math.abs(a.roi)) + ' %'].forEach(function (v, i) {
        var td = el(i ? 'td' : 'th', i === 6 ? (a.u >= 0 ? 'pos' : 'neg') : '', String(v)); if (!i) td.scope = 'row'; tr.append(td);
      });
      tb.append(tr);
    });
  }

  /* накопленный итог по дням: одна линия, ось ноль, подсказка с перекрестием */
  function line(list) {
    var box = $('line'), by = {}, days = [];
    list.forEach(function (x) { var d = x.d.slice(0, 10); if (!(d in by)) { by[d] = 0; days.push(d); } by[d] += agg([x]).u; });
    days.sort(); var acc = 0, pts = days.map(function (d) { acc += by[d]; return {d: d, v: acc, dv: by[d]}; });
    if (pts.length < 2) { box.append(el('p', 'st-note', 'Мало данных для графика.')); return; }
    var nar = box.clientWidth < 640, W = nar ? 560 : 1000, H = nar ? 380 : 300, P = {l: 52, r: 16, t: 16, b: 34};
    var lo = Math.min(0, Math.min.apply(null, pts.map(function (p) { return p.v; }))), hi = Math.max(0, Math.max.apply(null, pts.map(function (p) { return p.v; })));
    var step = [1, 2, 5, 10, 20, 25, 50, 100].find(function (s) { return (hi - lo) / s <= 5; }) || 200;
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step || step;
    var X = function (i) { return P.l + i * (W - P.l - P.r) / (pts.length - 1); }, Y = function (v) { return P.t + (hi - v) * (H - P.t - P.b) / (hi - lo); };
    var s = sv('svg', {viewBox: '0 0 ' + W + ' ' + H, class: 'st-svg', role: 'img', 'aria-label': 'Накопленный итог в единицах по дням: сейчас ' + sgn(acc) + ' ед.'});
    for (var v = lo; v <= hi + 1e-9; v += step) {
      s.append(sv('line', {x1: P.l, x2: W - P.r, y1: Y(v), y2: Y(v), class: v === 0 ? 'z' : 'g'}));
      var t = sv('text', {x: P.l - 10, y: Y(v) + 4, 'text-anchor': 'end', class: 'ax'}); t.textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); s.append(t);
    }
    var mo = ''; pts.forEach(function (p, i) {
      if (p.d.slice(0, 7) !== mo) { mo = p.d.slice(0, 7); var t = sv('text', {x: X(i), y: H - 10, class: 'ax'}); t.textContent = MONN[+mo.slice(5) - 1].toLowerCase(); s.append(t); }
    });
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1); }).join('');
    s.append(sv('path', {d: d + 'L' + X(pts.length - 1) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z', class: 'ar'}), sv('path', {d: d, class: 'ln'}));
    var last = pts[pts.length - 1]; s.append(sv('circle', {cx: X(pts.length - 1), cy: Y(last.v), r: 5, class: 'dot'}));
    var below = pts[pts.length - 2].v > last.v, lab = sv('text', {x: X(pts.length - 1) - 10, y: Y(last.v) + (below ? 30 : -14), 'text-anchor': 'end', class: 'lb'}); lab.textContent = sgn(last.v) + ' ед.'; s.append(lab);
    var cx = sv('line', {y1: P.t, y2: H - P.b, class: 'cx', visibility: 'hidden'}), cd = sv('circle', {r: 6, class: 'dot', visibility: 'hidden'});
    s.append(cx, cd); box.append(s);
    var tip = el('div', 'st-tip'); tip.hidden = true; box.append(tip);
    var hit = function (e) {
      var r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
      var i = Math.max(0, Math.min(pts.length - 1, Math.round((x - P.l) / (W - P.l - P.r) * (pts.length - 1)))), p = pts[i];
      cx.setAttribute('x1', X(i)); cx.setAttribute('x2', X(i)); cd.setAttribute('cx', X(i)); cd.setAttribute('cy', Y(p.v));
      cx.setAttribute('visibility', 'visible'); cd.setAttribute('visibility', 'visible');
      tip.replaceChildren(el('b', '', dday(p.d)), el('span', '', 'итог ' + sgn(p.v) + ' ед.'), el('small', '', 'за день ' + sgn(p.dv) + ' ед.'));
      tip.hidden = false; var px = X(i) / W * r.width;
      tip.style.left = Math.max(0, Math.min(r.width - 170, px + (px > r.width / 2 ? -180 : 12))) + 'px'; tip.style.top = (Y(p.v) / H * r.height - 20) + 'px';
    };
    s.addEventListener('pointermove', hit); s.addEventListener('pointerdown', hit);
    s.addEventListener('pointerleave', function () { tip.hidden = true; cx.setAttribute('visibility', 'hidden'); cd.setAttribute('visibility', 'hidden'); });
  }

  /* все прогнозы: фильтры по лиге и исходу, порциями по 30 */
  function list(all) {
    var ol = $('list'), more = $('more'), filt = $('filt'), F = {sp: '', lg: '', r: '', m: '', kind: '', source: ''}, shown = 30;
    /* 02.12: фильтры по строкам — вид спорта → его лиги, месяцы из данных (новые сами), итоги месяцев под выбор */
    var MN = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    var mName = function (m) { return MN[+m.slice(5, 7) - 1]; };
    var months = []; all.forEach(function (x) { var m = x.d.slice(0, 7); if (months.indexOf(m) < 0) months.push(m); });
    months.sort().reverse();
    var sports = []; all.forEach(function (x) { if (sports.indexOf(x.sport) < 0) sports.push(x.sport); });
    var ORD = ['khl', 'nhl', 'epl', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'rpl', 'ucl', 'uel', 'uecl'];
    var lgsOf = function (sp) {
      var o = []; all.forEach(function (x) { if ((!sp || x.sport === sp) && o.indexOf(x.lg) < 0) o.push(x.lg); });
      return o.sort(function (p, q) { var i = ORD.indexOf(p), j = ORD.indexOf(q); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
    };
    var mk = function (k, v, t) {
      var b = el('button', 'st-chip', t); b.type = 'button'; b.dataset.k = k; b.dataset.v = v; b.setAttribute('aria-pressed', String(F[k] === v));
      b.onclick = function () {
        F[k] = v; shown = 30;
        if (k === 'sp') { F.lg = ''; fillLg(); }
        filt.querySelectorAll('[data-k="' + k + '"]').forEach(function (n) { n.setAttribute('aria-pressed', String(n.dataset.v === v)); });
        paint();
      };
      return b;
    };
    var rowOf = function (label, g) { var r = el('div', 'st-frow'); r.append(el('span', 'st-flab', label), g); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); return r; };
    var gSp = el('span', 'st-fg st-seg'), gLg = el('span', 'st-fg'), gM = el('span', 'st-fg'), gR = el('span', 'st-fg'), gK = el('span', 'st-fg');
    gSp.append(mk('sp', '', 'Все'));
    [['hockey', '🏒 Хоккей'], ['football', '⚽ Футбол']].forEach(function (s) { if (sports.indexOf(s[0]) >= 0) gSp.append(mk('sp', s[0], s[1])); });
    function fillLg() {
      var l = lgsOf(F.sp); gLg.replaceChildren(mk('lg', '', 'Все лиги'));
      l.forEach(function (x) { gLg.append(mk('lg', x, LG[x] || x)); });
      rLg.hidden = l.length < 2;
    }
    gM.append(mk('m', '', 'Все месяцы')); months.forEach(function (m) { gM.append(mk('m', m, mName(m))); });
    [['', 'Все'], ['w', 'Зашло'], ['l', 'Не зашло'], ['p', 'Возврат']].forEach(function (x) { gR.append(mk('r', x[0], x[1])); });
    [['', 'Все'], ['single', 'Ординары'], ['double', 'Двойники'], ['express', 'Экспрессы']].forEach(function (x) { gK.append(mk('kind', x[0], x[1])); });
    var rSp = rowOf('Спорт', gSp), rLg = rowOf('Лига', gLg);
    rSp.hidden = SPORT !== 'all' || sports.length < 2;
    fillLg();
    var sums = el('div', 'st-month-sums');
    var selection = el('p', 'st-selection'); selection.setAttribute('role', 'status');
    filt.append(rSp, rLg, rowOf('Месяц', gM), rowOf('Исход', gR), rowOf('Тип ставки', gK));
    if (all.some(function (x) { return x.pro; })) {
      var gSource = el('span', 'st-fg');
      [['', 'Все'], ['main', 'Основной канал'], ['vip', 'VIP']].forEach(function (x) { gSource.append(mk('source', x[0], x[1])); });
      filt.append(rowOf('Источник', gSource));
    }
    filt.append(sums);
    filt.after(selection);
    function paintSums(base) {
      var omitted = [], row = el('span', 'st-ms-row');
      months.forEach(function (m) {
        var R = base.filter(function (x) { return x.d.slice(0, 7) === m; });
        if (!R.length) return;
        var res = cashResult(R), c = el('span', 'st-ms' + (F.m === m ? ' on' : ''));
        c.append(el('small', '', mName(m)), el('b', res.total > 0 ? 'up' : res.total < 0 ? 'dn' : '', rub(res.total) + (res.missingOdds ? '*' : '')));
        row.append(c);
        if (res.missingOdds) omitted.push(mName(m).toLowerCase() + ' (' + res.missingOdds + ')');
      });
      sums.replaceChildren(el('b', 'st-ms-h', 'Итого за месяц'), row);
      if (omitted.length) sums.append(el('small', 'st-ms-note', '* Выигрыши без коэффициента исключены из суммы: ' + omitted.join(', ') + '.'));
    }
    var RES = {w: ['Зашло', '✓'], l: ['Не зашло', '✕'], p: ['Возврат', '↺']};
    var crest = function (src, px) { var i = el('img'), sm = '/' + String(src).replace(/assets\/(em|fc)\/(?![sl]\/)/, 'assets/$1/s/'); i.src = sm; i.alt = ''; i.width = i.height = px || 24; i.loading = 'lazy'; /* 03.12 скорость: эмблемы 20–24 px из s/ (128 px), при ошибке — полная */ i.onerror = function () { if (i.src.indexOf('/s/') > 0 && sm !== '/' + src) { sm = '/' + src; i.src = sm; return; } i.style.visibility = 'hidden'; }; return i; };
    function row(x) {
      var li = el('li', 'st-row r-' + (x.r || 'n'));
      var when = el('p', 'st-when'); when.append(el('b', '', dday(x.d)), el('span', '', LG[x.lg] || ''));
      var mid = el('div', 'st-mid');
      if (x.kind === 'express' || x.kind === 'double') {
        var det = el('details', 'st-exp'); det.open = true; var sm = el('summary', '', x.bet || (kindOf(x) === 'double' ? 'Двойник' : 'Экспресс'));
        if (x.pro) {
          var badge = el('small', 'st-auth st-vip', ' VIP'); badge.title = 'Из закрытой группы'; sm.append(badge);
        } else if (x.src === 'author') sm.append(el('small', 'st-auth', ' (выбор автора)'));
        det.append(sm); var ul = el('ul');
        (x.legs || []).forEach(function (g) { var l = el('li'), b = el('b', 'st-lt'), he = g.he || EM[g.h], ae = g.ae || EM[g.a];   /* 02.12: эмблемы и у событий экспресса */
          if (he) b.append(crest(he, 20)); b.append(el('span', '', g.h), el('i', '', '—'));
          if (ae) b.append(crest(ae, 20)); b.append(el('span', '', g.a)); if (g.sc) b.append(el('em', '', '· ' + g.sc));
          l.append(b, el('span', '', g.bet + (g.kef ? ' · ' + dec(g.kef, 2) : '') + (g.r === 'w' ? ' ✓' : g.r === 'l' ? ' ✕' : g.r === 'p' ? ' ↺ возврат' : ''))); ul.append(l); });
        det.append(ul); mid.append(det);
      } else {
        var tm = el('p', 'st-tm');
        if (x.he) tm.append(crest(x.he)); tm.append(el('span', '', x.h));
        tm.append(el('i', '', '—')); if (x.ae) tm.append(crest(x.ae)); tm.append(el('span', '', x.a));
        mid.append(tm, el('p', 'st-bet', x.bet + (x.live ? ' · LIVE' : '')));   /* 05.12: ставка по ходу матча */
      }
      var k = el('p', 'st-k'); k.append(el('small', '', 'кэф'), el('b', '', x.kef ? dec(x.kef, 2) : '—'));
      var sc = el('p', 'st-sc', x.sc || ((x.kind === 'express' || x.kind === 'double') ? '' : '—'));
      var rr = RES[x.r] || ['Ждём итог', '…'], res = el('p', 'st-res'), main = el('span', 'st-res-main'); main.append(el('i', '', rr[1]), el('b', '', rr[0]));
      var stake = stakeOf(x), net = netOf(x);
      var fin = net == null ? (x.r === 'w' ? 'выигрыш без кэфа' : 'ожидается') : rub(net);
      res.append(main, el('small', 'st-cash', (x.pro ? 'Расчёт от ' : 'Ставка ') + stake.toLocaleString('ru-RU') + ' ₽ · ' + fin));
      var ext = /^https:\/\/t\.me\//.test(x.url || ''), go = el('a', 'st-post', x.id ? 'Пост →' : x.checkKey ? 'Протокол →' : ext ? 'Канал →' : 'Разбор →'); go.href = x.url; if (ext) { go.target = '_blank'; go.rel = 'noopener'; } go.setAttribute('aria-label', (x.checkKey && !x.id ? 'Протокол: ' : 'Пост с разбором в канале: ') + (x.h ? x.h + ' — ' + x.a : x.bet));
      li.append(when, mid, k, sc, res); if (x.url) li.append(go);
      return li;
    }
    function paint() {
      var B = all.filter(function (x) { return (!F.sp || x.sport === F.sp) && (!F.lg || x.lg === F.lg) && (!F.r || x.r === F.r) && (!F.kind || kindOf(x) === F.kind) && (!F.source || (x.pro ? F.source === 'vip' : F.source === 'main')); });
      paintSums(B);
      var L = B.filter(function (x) { return !F.m || x.d.slice(0, 7) === F.m; });
      var settled = L.filter(function (x) { return x.r === 'w' || x.r === 'l' || x.r === 'p'; });
      var totals = agg(settled), cash = cashResult(L);
      var rate = totals.w + totals.l ? ' · ' + dec(totals.rate) + ' % зашло' : '';
      selection.textContent = 'По фильтрам: ' + L.length + ' · зашло ' + totals.w + ' · не зашло ' + totals.l +
        ' · возврат ' + totals.p + ' · без итога ' + (L.length - totals.n) + rate +
        ' · чистый итог ' + (totals.n > cash.missingOdds ? rub(cash.total) : '—') +
        (cash.missingOdds ? ' (' + cash.missingOdds + ' выигр. без коэффициента)' : '');
      var visible = L.filter(function (x) { return !x.balanceOnly; });
      if (L.length !== visible.length) selection.textContent += ' · скрыто из ленты, но учтено в статистике: ' + (L.length - visible.length);
      ol.replaceChildren.apply(ol, visible.slice(0, shown).map(row));
      if (!visible.length) ol.append(el('li', 'st-empty', 'Нет карточек по этим фильтрам.'));
      more.hidden = visible.length <= shown; more.textContent = 'Показать ещё ' + Math.min(30, visible.length - shown) + ' из ' + (visible.length - shown);
    }
    more.onclick = function () { shown += 30; paint(); };
    paint();
  }
})();
