/* v5 · Раздел «Прогнозы · архив» (черновик 03.12): обзор + отдельные страницы ординаров, двойников и экспрессов
   + карточка каждого прогноза (p.html?id=…). Всё считается в браузере из /data/results.json — тот же файл, что и «Итоги»,
   поэтому новые прогнозы и итоги появляются здесь сами. Правило денег как на «Итогах»: ставка ординар 10 000 ₽,
   двойник 20 000 ₽, экспресс 30 000 ₽; зашёл +(кэф − 1)·ставка, не зашёл −ставка, возврат 0. Вывод — textContent. */
(function () {
  'use strict';
  var root = document.querySelector('main.ar'); if (!root) return;
  var PAGE = root.dataset.arch || 'hub', BASE = root.dataset.base || '/arhiv/';
  var LG = {khl: 'КХЛ', nhl: 'НХЛ', ucl: 'Лига чемпионов', uel: 'Лига Европы', uecl: 'Лига конференций', epl: 'АПЛ', laliga: 'Ла Лига', seriea: 'Серия А',
    bundesliga: 'Бундеслига', ligue1: 'Лига 1', rpl: 'РПЛ', foot: 'Футбол'};
  var MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var MONN = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  var WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  var T = {
    single: {gen: 'ординаров', one: 'Ординар', many: 'Ординары', file: 'ordinary.html', stake: 10000, auth: false,
      lead: 'Одна ставка на один матч. Все ординары канала: и выбор модели, и выбор автора — с итогом, счётом и ссылкой на пост.'},
    double: {gen: 'двойников', one: 'Двойник', many: 'Двойники', file: 'dvoynik.html', stake: 20000, auth: true,
      lead: 'Двойник — ставка на два события в одном купоне. Зашли оба — двойник зашёл. Это отдельный формат автора, не экспресс.'},
    express: {gen: 'экспрессов', one: 'Экспресс', many: 'Экспрессы', file: 'express.html', stake: 30000, auth: true,
      lead: 'Экспрессы из трёх и более событий, которые автор собирает сам. Каждое событие показано отдельно — с эмблемами, счётом и итогом.'}
  };
  var ORDER = ['single', 'double', 'express'];
  var el = function (t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  var dec = function (x, d) { return Number(x).toLocaleString('ru-RU', {minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d}); };
  var sgn = function (x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + dec(Math.abs(x)); };
  var rub = function (n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('ru-RU') + ' ₽'; };
  var plural = function (n, a, b, c) { n = Math.abs(n) % 100; var d = n % 10; return n > 10 && n < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
  var dday = function (s) { return +s.slice(8, 10) + ' ' + MON[+s.slice(5, 7) - 1]; };
  var wday = function (s) { return WD[new Date(s.slice(0, 10) + 'T12:00:00').getDay()]; };
  var kindOf = function (x) { return x.kind === 'double' ? 'double' : x.kind === 'express' ? (x.legs && x.legs.length === 2 ? 'double' : 'express') : 'single'; };
  var title = function (x) { var k = kindOf(x); return k === 'single' ? x.h + ' — ' + x.a : k === 'double' ? 'Двойник' : 'Экспресс из ' + (x.legs || []).length + ' событий'; };
  var netOf = function (x) { var s = T[kindOf(x)].stake; return x.r === 'w' ? (x.kef ? Math.round((x.kef - 1) * s) : null) : x.r === 'l' ? -s : x.r === 'p' ? 0 : null; };
  var who = function (x) { return kindOf(x) !== 'single' ? 'выбор автора' : x.src === 'model' ? 'выбор модели' : x.src === 'author' ? 'выбор автора' : 'ранний пост'; };
  var EM = {};
  var crest = function (src, px) { var i = el('img', 'ar-cr'); i.src = '/' + src; i.alt = ''; i.width = i.height = px || 24; i.loading = 'lazy'; i.onerror = function () { i.style.visibility = 'hidden'; }; return i; };
  function stat(L) {
    var o = window.jvMoney ? window.jvMoney(L) : {n: 0, w: 0, l: 0, p: 0, units: 0, rate: 0, roi: 0, kef: 0};
    o.rub = 0; o.nokef = 0; L.forEach(function (x) { var n = netOf(x); if (n != null) o.rub += n; else if (x.r === 'w') o.nokef++; });
    return o;
  }
  var RES = {w: ['Зашло', '✓'], l: ['Не зашло', '✕'], p: ['Возврат', '↺']};
  var cardHref = function (x) { return BASE + 'p.html?id=' + encodeURIComponent(x._k); };

  fetch('/data/results.json', {cache: 'no-cache'}).then(function (r) { return r.json(); }).then(go).catch(function () {
    var m = root.querySelector('[data-ar="body"]'); if (m) m.replaceChildren(el('p', 'st-note', 'Не удалось загрузить прогнозы. Обновите страницу чуть позже.'));
  });

  function go(J) {
    var seen = {};
    var P = (J.picks || []).map(function (x, i) {
      [x].concat(x.legs || []).forEach(function (g) { if (g.h && g.he) EM[g.h] = EM[g.h] || g.he; if (g.a && g.ae) EM[g.a] = EM[g.a] || g.ae; });
      var k = String(x.id || 'n' + i); if (seen[k]) k += '-' + i; seen[k] = 1; x._k = k; return x;
    }).sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : (b.id || 0) - (a.id || 0); });
    var b = root.querySelector('[data-ar="built"]'); if (b && J.built) b.textContent = 'Обновлено ' + dday(J.built) + ', ' + J.built.slice(11, 16) + ' МСК';
    tabs();
    if (PAGE === 'hub') hub(P); else if (PAGE === 'pick') pick(P); else typePage(P, PAGE);
  }

  function tabs() {
    var nav = root.querySelector('[data-ar="tabs"]'); if (!nav) return;
    [['hub', 'Обзор', BASE], ['single', 'Ординары', BASE + T.single.file], ['double', 'Двойники', BASE + T.double.file], ['express', 'Экспрессы', BASE + T.express.file]].forEach(function (t) {
      var a = el('a', 'ar-tab', t[1]); a.href = t[2]; if (t[0] === PAGE || (PAGE === 'pick' && t[0] === root.dataset.kind)) a.setAttribute('aria-current', 'page'); nav.append(a);
    });
  }

  /* лента последних 10 исходов: ✓ ✕ ↺ */
  function form(L, n) {
    var f = el('span', 'ar-form'); f.setAttribute('aria-label', 'Последние исходы');
    L.filter(function (x) { return x.r; }).slice(0, n || 10).reverse().forEach(function (x) { f.append(el('i', 'f-' + x.r, RES[x.r][1])); });
    return f;
  }
  function streak(L) {
    var D = L.filter(function (x) { return x.r === 'w' || x.r === 'l'; }); if (!D.length) return null;
    var r = D[0].r, n = 0; while (n < D.length && D[n].r === r) n++; return {r: r, n: n};
  }

  /* ───── обзор ───── */
  function hub(P) {
    var box = root.querySelector('[data-ar="cards"]');
    ORDER.forEach(function (k) {
      var L = P.filter(function (x) { return kindOf(x) === k; }), S = stat(L), t = T[k];
      var a = el('a', 'ar-card'); a.href = BASE + t.file;
      var h = el('h2', 'ar-card-h', t.many); if (t.auth) h.append(el('small', 'st-auth', ' (выбор автора)'));
      var big = el('p', 'ar-card-big'); big.append(el('b', '', dec(S.rate)), el('small', '', '% зашло'));
      var bar = el('i', 'st-meter'); var u = el('u'); u.style.width = S.rate.toFixed(1) + '%'; bar.append(u);
      var cap = el('p', 'ar-card-cap', S.w + ' из ' + (S.w + S.l) + (S.p ? ' · ' + S.p + ' ' + plural(S.p, 'возврат', 'возврата', 'возвратов') : '') + ' · ' + L.length + ' ' + plural(L.length, 'прогноз', 'прогноза', 'прогнозов') + ' всего');
      var kp = el('ul', 'ar-card-kpi');
      [[rub(S.rub), 'итог, ставка ' + t.stake.toLocaleString('ru-RU') + ' ₽'], [sgn(S.units) + ' ед.', 'при ставке 1 ед.'], [(S.roi >= 0 ? '+' : '−') + dec(Math.abs(S.roi)) + ' %', 'ROI'], [dec(S.kef, 2), 'средний кэф']].forEach(function (q) {
        var li = el('li'); li.append(el('b', q[0].charAt(0) === '+' ? 'up' : q[0].charAt(0) === '−' ? 'dn' : '', q[0]), el('span', '', q[1])); kp.append(li);
      });
      var ft = el('p', 'ar-card-ft'); ft.append(form(L), el('span', 'ar-card-go', 'Все ' + t.many.toLowerCase() + ' →'));
      a.append(h, big, bar, cap, kp, ft); box.append(a);
    });
    /* по месяцам — по типам, в рублях */
    var tb = root.querySelector('[data-ar="months"] tbody'), ms = [];
    P.forEach(function (x) { var m = x.d.slice(0, 7); if (ms.indexOf(m) < 0) ms.push(m); }); ms.sort().reverse();
    ms.forEach(function (m) {
      var tr = document.createElement('tr'), th = el('th', '', MONN[+m.slice(5) - 1] + ' ' + m.slice(0, 4)); th.scope = 'row'; tr.append(th);
      var M = P.filter(function (x) { return x.d.slice(0, 7) === m; }), tot = 0;
      ORDER.forEach(function (k) {
        var S = stat(M.filter(function (x) { return kindOf(x) === k; })), td = el('td', S.rub > 0 ? 'pos' : S.rub < 0 ? 'neg' : '');
        tot += S.rub;
        if (S.n) { td.append(el('b', '', rub(S.rub) + (S.nokef ? '*' : '')), el('small', '', S.w + ' из ' + (S.w + S.l))); } else td.textContent = '—';
        tr.append(td);
      });
      var tt = el('td', tot > 0 ? 'pos' : tot < 0 ? 'neg' : ''); tt.append(el('b', '', rub(tot))); tr.append(tt);
      tb.append(tr);
    });
    var ol = root.querySelector('[data-ar="list"]');
    P.slice(0, 8).forEach(function (x) { ol.append(row(x, true)); });
  }

  /* ───── строка прогноза (как на «Итогах») ───── */
  function teams(cls, h, a, he, ae, px, sc) {
    var p = el('p', cls); he = he || EM[h]; ae = ae || EM[a];
    if (he) p.append(crest(he, px)); p.append(el('span', '', h), el('i', '', '—')); if (ae) p.append(crest(ae, px)); p.append(el('span', '', a));
    if (sc) p.append(el('em', '', '· ' + sc));
    return p;
  }
  function legsList(x, cls) {
    var ul = el('ul', cls || 'ar-legs');
    (x.legs || []).forEach(function (g) {
      var li = el('li', 'r-' + (g.r || 'n'));
      li.append(teams('st-lt', g.h, g.a, g.he, g.ae, 20, g.sc),
        el('span', 'ar-lb', g.bet + (g.kef ? ' · ' + dec(g.kef, 2) : '') + (g.r === 'w' ? ' ✓' : g.r === 'l' ? ' ✕' : g.r === 'p' ? ' ↺ возврат' : ' · ждём')));
      ul.append(li);
    });
    return ul;
  }
  function row(x, showKind) {
    var k = kindOf(x), li = el('li', 'st-row ar-row r-' + (x.r || 'n'));
    var when = el('p', 'st-when'); when.append(el('b', '', dday(x.d)), el('span', '', (showKind ? T[k].one + ' · ' : '') + (LG[x.lg] || '')));
    var mid = el('div', 'st-mid');
    if (k !== 'single') {
      var hd = el('p', 'ar-xh'); var ta = el('a', '', title(x)); ta.href = cardHref(x); hd.append(ta, el('small', 'st-auth', ' (выбор автора)'));
      mid.append(hd, legsList(x));
    } else {
      var tm = teams('st-tm', x.h, x.a, x.he, x.ae, 24); var lnk = el('a', 'ar-tml'); lnk.href = cardHref(x); lnk.append.apply(lnk, Array.prototype.slice.call(tm.childNodes)); tm.append(lnk);
      var bt = el('p', 'st-bet', x.bet); if (x.src === 'author') bt.append(el('small', 'st-auth', ' (выбор автора)'));
      mid.append(tm, bt);
    }
    var kf = el('p', 'st-k'); kf.append(el('small', '', 'кэф'), el('b', '', x.kef ? dec(x.kef, 2) : '—'));
    var sc = el('p', 'st-sc', k === 'single' ? (x.sc || '—') : '');
    var rr = RES[x.r] || ['Без итога', '…'], res = el('p', 'st-res'), mn = el('span', 'st-res-main'); mn.append(el('i', '', rr[1]), el('b', '', rr[0]));
    var net = netOf(x);
    res.append(mn, el('small', 'st-cash', 'Ставка ' + T[k].stake.toLocaleString('ru-RU') + ' ₽ · ' + (net == null ? (x.r === 'w' ? 'без кэфа' : 'ожидается') : rub(net))));
    var gocol = el('div', 'st-post ar-go'), c = el('a', '', 'Карточка →'); c.href = cardHref(x); gocol.append(c);
    if (x.url) { var ext = /^https:\/\/t\.me\//.test(x.url), p = el('a', 'ar-go2', ext ? 'Пост ↗' : 'Разбор →'); p.href = x.url; if (ext) { p.target = '_blank'; p.rel = 'noopener'; } gocol.append(p); }
    li.append(when, mid, kf, sc, res, gocol);
    return li;
  }

  /* ───── страница типа ───── */
  function typePage(P, K) {
    var t = T[K], ALL = P.filter(function (x) { return kindOf(x) === K; }), S = stat(ALL);
    var q = function (k) { return root.querySelector('[data-ar="' + k + '"]'); };
    q('lead').textContent = t.lead + ' Условная ставка — ' + t.stake.toLocaleString('ru-RU') + ' ₽.';
    q('rate').textContent = dec(S.rate); q('bar').style.width = S.rate.toFixed(1) + '%';
    q('cap').textContent = S.w + ' из ' + (S.w + S.l) + ' зашло' + (S.p ? '; ' + S.p + ' ' + plural(S.p, 'возврат', 'возврата', 'возвратов') + ' не в счёт' : '') + (ALL.length > S.n ? '; без итога ' + (ALL.length - S.n) : '');
    var st = streak(ALL), kpi = q('kpi');
    [[String(ALL.length), plural(ALL.length, 'прогноз', 'прогноза', 'прогнозов') + ' в архиве'],
     [rub(S.rub), 'чистый итог при ставке ' + t.stake.toLocaleString('ru-RU') + ' ₽' + (S.nokef ? ' (' + S.nokef + ' без кэфа не в сумме)' : '')],
     [sgn(S.units) + ' ед. · ROI ' + (S.roi >= 0 ? '+' : '−') + dec(Math.abs(S.roi)) + ' %', 'при ставке 1 ед. на каждый'],
     [dec(S.kef, 2), 'средний кэф' + (st ? (st.n === 1 ? ' · последний ' + (st.r === 'w' ? 'зашёл' : 'не зашёл') : ' · последние ' + st.n + ' ' + (st.r === 'w' ? 'зашли' : 'не зашли') + ' подряд') : '')]
    ].forEach(function (k) { var li = el('li'); li.append(el('b', '', k[0]), el('span', '', k[1])); kpi.append(li); });
    if (S.n < 30) kpi.append(el('li', 'st-warn', 'Пока мало ' + t.gen + ' (' + S.n + ' с итогом) — процент может заметно меняться.'));

    /* фильтры */
    var F = {sp: '', lg: '', m: '', r: '', src: ''}, shown = 40, filt = q('filt'), ol = q('list'), more = q('more'), sel = el('p', 'st-selection'); sel.setAttribute('role', 'status');
    var uniq = function (f) { var o = []; ALL.forEach(function (x) { var v = f(x); if (o.indexOf(v) < 0) o.push(v); }); return o; };
    var months = uniq(function (x) { return x.d.slice(0, 7); }).sort().reverse(), sports = uniq(function (x) { return x.sport; });
    var ORDL = ['khl', 'nhl', 'epl', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'rpl', 'ucl', 'uel', 'uecl', 'foot'];
    var mk = function (k, v, txt) {
      var b = el('button', 'st-chip', txt); b.type = 'button'; b.dataset.k = k; b.dataset.v = v; b.setAttribute('aria-pressed', String(F[k] === v));
      b.onclick = function () { F[k] = v; shown = 40; if (k === 'sp') { F.lg = ''; fillLg(); } filt.querySelectorAll('[data-k="' + k + '"]').forEach(function (n) { n.setAttribute('aria-pressed', String(n.dataset.v === F[n.dataset.k])); }); paint(); };
      return b;
    };
    var rowOf = function (label, g) { var r = el('div', 'st-frow'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); r.append(el('span', 'st-flab', label), g); return r; };
    var gSp = el('span', 'st-fg st-seg'), gLg = el('span', 'st-fg'), gM = el('span', 'st-fg'), gR = el('span', 'st-fg'), gS = el('span', 'st-fg');
    gSp.append(mk('sp', '', 'Все')); [['hockey', '🏒 Хоккей'], ['football', '⚽ Футбол']].forEach(function (s) { if (sports.indexOf(s[0]) >= 0) gSp.append(mk('sp', s[0], s[1])); });
    var rSp = rowOf('Спорт', gSp), rLg = rowOf('Лига', gLg);
    function fillLg() {
      var l = []; ALL.forEach(function (x) { if ((!F.sp || x.sport === F.sp) && l.indexOf(x.lg) < 0) l.push(x.lg); });
      l.sort(function (p, r) { return ORDL.indexOf(p) - ORDL.indexOf(r); });
      gLg.replaceChildren(mk('lg', '', 'Все лиги')); l.forEach(function (x) { gLg.append(mk('lg', x, LG[x] || x)); }); rLg.hidden = l.length < 2;
    }
    fillLg(); rSp.hidden = sports.length < 2;
    gM.append(mk('m', '', 'Все месяцы')); months.forEach(function (m) { gM.append(mk('m', m, MONN[+m.slice(5) - 1])); });
    [['', 'Все'], ['w', 'Зашло'], ['l', 'Не зашло'], ['p', 'Возврат']].forEach(function (x) { gR.append(mk('r', x[0], x[1])); });
    filt.append(rSp, rLg, rowOf('Месяц', gM), rowOf('Исход', gR));
    if (K === 'single') { [['', 'Все'], ['model', 'Выбор модели'], ['author', 'Выбор автора'], ['early', 'Ранние посты']].forEach(function (x) { gS.append(mk('src', x[0], x[1])); }); filt.append(rowOf('Чей выбор', gS)); }
    var sums = el('div', 'st-month-sums'); filt.append(sums); filt.after(sel);
    function paint() {
      var B = ALL.filter(function (x) { return (!F.sp || x.sport === F.sp) && (!F.lg || x.lg === F.lg) && (!F.r || x.r === F.r) &&
        (!F.src || (F.src === 'early' ? !x.src : x.src === F.src)); });
      var rowM = el('span', 'st-ms-row');
      months.forEach(function (m) { var R = B.filter(function (x) { return x.d.slice(0, 7) === m; }); if (!R.length) return; var s = stat(R), c = el('span', 'st-ms' + (F.m === m ? ' on' : ''));
        c.append(el('small', '', MONN[+m.slice(5) - 1]), el('b', s.rub > 0 ? 'up' : s.rub < 0 ? 'dn' : '', rub(s.rub) + (s.nokef ? '*' : ''))); rowM.append(c); });
      sums.replaceChildren(el('b', 'st-ms-h', 'Итого за месяц'), rowM);
      var L = B.filter(function (x) { return !F.m || x.d.slice(0, 7) === F.m; }), s = stat(L);
      sel.textContent = 'По фильтрам: ' + L.length + ' · зашло ' + s.w + ' · не зашло ' + s.l + ' · возврат ' + s.p + (L.length - s.n ? ' · без итога ' + (L.length - s.n) : '') +
        (s.w + s.l ? ' · ' + dec(s.rate) + ' % зашло' : '') + ' · чистый итог ' + rub(s.rub);
      /* по дням: заголовок дня с его итогом */
      var out = [], day = '', V = L.slice(0, shown);
      V.forEach(function (x) {
        var d = x.d.slice(0, 10);
        if (d !== day) { day = d; var D = L.filter(function (y) { return y.d.slice(0, 10) === d; }), ds = stat(D), h = el('li', 'ar-day');
          h.append(el('b', '', dday(d) + ', ' + wday(d)), el('span', '', (ds.w + ds.l ? 'зашло ' + ds.w + ' из ' + (ds.w + ds.l) : 'ждём итог') + (ds.n ? ' · ' + rub(ds.rub) : '')));
          if (ds.n) h.classList.add(ds.rub > 0 ? 'up' : ds.rub < 0 ? 'dn' : 'eq'); out.push(h); }
        out.push(row(x));
      });
      ol.replaceChildren.apply(ol, out); if (!L.length) ol.append(el('li', 'st-empty', 'Таких прогнозов нет.'));
      more.hidden = L.length <= shown; more.textContent = 'Показать ещё ' + Math.min(40, L.length - shown) + ' из ' + (L.length - shown);
    }
    more.onclick = function () { shown += 40; paint(); };
    paint();
  }

  /* ───── карточка одного прогноза ───── */
  function pick(P) {
    var id = new URLSearchParams(location.search).get('id'), x = P.filter(function (y) { return y._k === id; })[0];
    var top = root.querySelector('[data-ar="pick"]');
    if (!x) { top.replaceChildren(el('h1', 'st-h1', 'Прогноз не найден'), el('p', 'st-lead', 'Возможно, ссылка устарела. Все прогнозы — в архиве.')); return; }
    var k = kindOf(x), t = T[k]; root.dataset.kind = k;
    root.querySelectorAll('.ar-tab').forEach(function (a) { if (a.getAttribute('href') === BASE + t.file) a.setAttribute('aria-current', 'page'); });
    document.title = title(x) + ': ' + x.bet + ' — ' + dday(x.d) + ' | JARVIS';
    var back = root.querySelector('[data-ar="back"]'); back.href = BASE + t.file; back.textContent = '← ' + t.many;
    var eb = el('p', 'st-eyebrow', t.one + ' (' + who(x) + ') · ' + (LG[x.lg] || '') + ' · ' + dday(x.d) + ', ' + wday(x.d) + ', ' + x.d.slice(11, 16) + ' МСК');
    var h1 = el('h1', 'ar-ph1');
    if (k === 'single') { h1.append(teams('ar-pteams', x.h, x.a, x.he, x.ae, 64)); }
    else h1.textContent = title(x);
    var main = el('div', 'ar-pmain r-' + (x.r || 'n'));
    var rr = RES[x.r] || ['Без итога', '…'], badge = el('p', 'ar-badge'); badge.append(el('i', '', rr[1]), el('b', '', rr[0]));
    var net = netOf(x), kp = el('ul', 'st-kpi ar-pkpi');
    [[x.kef ? dec(x.kef, 2) : '—', k === 'single' ? 'коэффициент' : 'общий коэффициент'],
     [k === 'single' ? (x.sc || '—') : (x.legs || []).filter(function (g) { return g.r === 'w'; }).length + ' из ' + (x.legs || []).length, k === 'single' ? 'счёт матча' : 'событий зашло'],
     [t.stake.toLocaleString('ru-RU') + ' ₽', 'ставка'],
     [net == null ? '—' : rub(net), 'чистый итог']].forEach(function (q) { var li = el('li'); li.append(el('b', '', q[0]), el('span', '', q[1])); kp.append(li); });
    var bet = el('div', 'ar-pbet');
    if (k === 'single') { bet.append(el('small', '', 'Прогноз'), el('p', '', x.bet)); }
    else { bet.append(el('small', '', 'События купона')); bet.append(legsList(x, 'ar-legs ar-plegs')); }
    var btns = el('p', 'ar-pbtns');
    if (x.url) { var ext = /^https:\/\/t\.me\//.test(x.url), a = el('a', 'st-btn', ext ? 'Пост в канале ↗' : 'Разбор матча →'); a.href = x.url; if (ext) { a.target = '_blank'; a.rel = 'noopener'; } btns.append(a); }
    var al = el('a', 'st-link', 'Все ' + t.many.toLowerCase() + ' →'); al.href = BASE + t.file; btns.append(al);
    main.append(badge, kp);
    top.append(eb, h1, main, bet, btns,
      el('p', 'st-small ar-pnote', 'Итог честный: считаем как есть, без удалений. Ставка ' + t.stake.toLocaleString('ru-RU') + ' ₽ — условная, для сравнения; зашёл: +(кэф − 1) × ставка, не зашёл: − ставка, возврат: 0.'));
    var same = P.filter(function (y) { return kindOf(y) === k && y !== x; }).slice(0, 6), ol = root.querySelector('[data-ar="list"]');
    root.querySelector('[data-ar="more-h"]').textContent = 'Свежие ' + t.many.toLowerCase();
    same.forEach(function (y) { ol.append(row(y)); });
  }
})();
