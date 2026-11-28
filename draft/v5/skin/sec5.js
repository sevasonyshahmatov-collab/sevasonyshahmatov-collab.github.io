/* v5 · разделы «Хоккей»/«Футбол» (этап 2, 28.11):
   «Статистика» в меню и в ссылке сверху (живая цифра из /data/results.json), купон-«билет» с ближайшими матчами,
   таблицы лиг (хоккей, из JV_TEAMS), появление блоков при прокрутке, Locomotive Scroll на ПК. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hs = $('#hsday'); if (!hs) return;
  var sp = hs.dataset.sport === 'football' ? 'football' : 'hockey', HK = sp === 'hockey';
  var D = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var nowMsk = function () { return new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 16).replace('T', ' '); };
  var crest = function (id) { return (HK ? '/assets/em/s/' : '/assets/fc/') + id + '.webp'; };
  var team = function (id) { return '/draft/v5/team/index.html?id=' + encodeURIComponent(id) + '&theme=bw'; };
  var FL = /^(epl|laliga|seriea|bundesliga|ligue1|rpl|ucl|uel)$/;
  var LGN = { khl: 'КХЛ', nhl: 'НХЛ', epl: 'АПЛ', laliga: 'Ла Лига', seriea: 'Серия А', bundesliga: 'Бундеслига', ligue1: 'Лига 1', rpl: 'РПЛ', ucl: 'Лига чемпионов', uel: 'Лига Европы' };
  var mine = function (m) { return HK ? /^(khl|nhl)$/.test(m.lg || '') : FL.test(m.lg || ''); };
  var when = function (t) {                                     // «19:30», «ночь 02:00», «29 ноября, 21:00»
    var d = t.slice(0, 10), h = +t.slice(11, 13), today = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
    if (d === today) return t.slice(11, 16);
    var y = new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
    if (y === today && h < 12) return 'ночь ' + t.slice(11, 16);
    return +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1] + ', ' + t.slice(11, 16);
  };
  var upcoming = function (f) { var n = nowMsk(); return ((window.JV_TODAY || {}).matches || []).filter(function (m) { return mine(m) && m.t && String(m.t) > n && (!f || f(m)); })
    .sort(function (a, b) { return a.t < b.t ? -1 : 1; }); };
  var img = function (id, cls) { return '<img class="' + (cls || '') + '" src="' + crest(id) + '" alt="" loading="lazy" decoding="async" onerror="this.style.visibility=\'hidden\'">'; };

  /* «Статистика» в меню шапки (ПК) и в мобильной панели */
  function nav() {
    var href = '/draft/v5/' + sp + '/stats/';
    var g = $('nav.gnav'); if (g && !$('.s5-navst', g)) g.insertAdjacentHTML('beforeend', '<a class="s5-navst" href="' + href + '">Статистика</a>');
    var m = $('#mpanel .mseg'); if (m && !$('.s5-navst', m.parentNode)) m.insertAdjacentHTML('afterend', '<a class="s5-navst s5-navst-m" href="' + href + '">Статистика прогнозов</a>');
  }

  /* цифра в ссылке «Статистика» */
  function stat() {
    var a = $('.s5-stat'); if (!a) return;
    fetch('/data/results.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (J) {
      var w = 0, l = 0, u = 0;
      (J.picks || []).forEach(function (x) { if (x.sport !== sp) return; if (x.r === 'w') w++; else if (x.r === 'l') l++; if (x.r) u += x.u || 0; });
      if (!(w + l)) return;
      var f = function (x, d) { return Number(x).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d }); };
      $('[data-s5="rate"]', a).textContent = f(w / (w + l) * 100, 1) + ' % зашло';
      $('[data-s5="sub"]', a).textContent = w + ' из ' + (w + l) + ' · итог ' + (u >= 0 ? '+' : '−') + f(Math.abs(u), 1) + ' ед.';
    }).catch(function () {});
  }

  /* купон-«билет»: три ближайших матча; событие и кэф не показываем — их подбирает модель на странице купона */
  function ticket() {
    var ul = $('[data-s5="tkrows"]'); if (!ul) return;
    var L = upcoming().slice(0, 3); if (!L.length) { ul.innerHTML = '<li class="s5-tk-empty">Матчи появятся, как только выйдет линия</li>'; return; }
    var t = new Date(Date.now() - 3 * 36e5); $('[data-s5="tkdate"]').textContent = t.getUTCDate() + ' ' + MON[t.getUTCMonth()];
    ul.innerHTML = L.map(function (m, i) {
      return '<li><span class="s5-tk-n">' + (i + 1) + '</span><span class="s5-tk-em">' + img(m.h) + img(m.a) + '</span>'
        + '<span class="s5-tk-t"><b>' + esc(m.hn) + ' — ' + esc(m.an) + '</b><small>' + esc(when(m.t)) + ' · ' + esc(LGN[m.lg] || (m.lg || '').toUpperCase()) + '</small></span>'
        + '<span class="s5-tk-q">событие<br>подберёт модель</span></li>';
    }).join('');
  }

  /* таблица выбранной лиги и её ближайшие матчи: хоккей — JV_TEAMS + JV_TODAY, футбол — JV_FOOT (tables, teams, up) */
  function leagues() {
    var tb = $('[data-s5="lgtbl"]'), tabs = $('[data-s5="lgtabs"]'); if (!tb || !tabs) return;
    var F = window.JV_FOOT || {}, T = (window.JV_TEAMS || {}).teams || {}, nx = $('[data-s5="lgnext"]');
    var teamUrl = function (id) { return HK ? team(id) : '/draft/v5/football/team.html?id=' + encodeURIComponent(id) + '&theme=bw'; };
    var name = function (id) { return HK ? (T[id] || {}).name : ((F.teams || {})[id] || {}).n; };
    var dots = function (f) { return f ? '<span class="s5-form">' + String(f).slice(-5).split('').map(function (c) { return '<i class="' + (/[ВW]/.test(c) ? 'w' : /[НD]/.test(c) ? 'd' : 'l') + '"></i>'; }).join('') + '</span>' : '<span class="s5-form s5-form-0">—</span>'; };
    var rowsOf = function (lg) {
      if (HK) return Object.keys(T).map(function (k) { var t = T[k]; return { id: k, gp: t.gp, w: t.w, l: t.l, gf: t.gf, ga: t.ga, pts: t.pts, form: t.form, sub: t.conf }; })
        .filter(function (t) { return T[t.id].lg === lg; }).sort(function (a, b) { return (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)); });
      return ((F.tables || {})[lg] || []).slice().sort(function (a, b) { return a.place - b.place; });
    };
    var nextOf = function (lg) {
      var n = nowMsk(), src = HK ? ((window.JV_TODAY || {}).matches || []) : (F.up || []);
      return src.filter(function (m) { return m.lg === lg && String(m.t) > n; }).sort(function (a, b) { return a.t < b.t ? -1 : 1; }).slice(0, 5)
        .map(function (m) { return { t: m.t, h: m.h, a: m.a, hn: m.hn || name(m.h) || m.h, an: m.an || name(m.a) || m.a }; });
    };
    var show = function (lg) {
      $$('button', tabs).forEach(function (b) { var on = b.dataset.lg === lg; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      var rows = rowsOf(lg).slice(0, 10);
      tb.innerHTML = '<thead><tr><th>#</th><th class="s5-tl">Клуб</th><th title="игры">И</th><th title="победы">В</th>' + (HK ? '' : '<th title="ничьи">Н</th>') + '<th title="поражения">П</th>'
        + '<th class="s5-tg" title="' + (HK ? 'шайбы' : 'мячи') + '">' + (HK ? 'Ш' : 'М') + '</th><th title="очки">О</th>' + (HK ? '<th class="s5-tf">Форма</th>' : '') + '</tr></thead><tbody>'
        + (rows.length ? rows.map(function (t, i) { return '<tr><td class="s5-tn">' + (HK ? i + 1 : t.place) + '</td><td class="s5-tl">' + img(t.id, 's5-tem') + '<a href="' + teamUrl(t.id) + '">' + esc(name(t.id) || t.id) + '</a>' + (t.sub ? '<small>' + esc(t.sub) + '</small>' : '') + '</td>'
          + '<td>' + t.gp + '</td><td>' + t.w + '</td>' + (HK ? '' : '<td>' + t.d + '</td>') + '<td>' + t.l + '</td><td class="s5-tg">' + t.gf + '–' + t.ga + '</td><td class="s5-tp">' + t.pts + '</td>' + (HK ? '<td class="s5-tf">' + dots(t.form) + '</td>' : '') + '</tr>'; }).join('')
          : '<tr><td colspan="9" class="s5-t0">Таблица появится после первых матчей</td></tr>') + '</tbody>';
      var L = nextOf(lg);
      nx.innerHTML = L.length ? L.map(function (m) { return '<li><span class="s5-nx-em">' + img(m.h) + img(m.a) + '</span><span><b>' + esc(m.hn) + ' — ' + esc(m.an) + '</b><small>' + esc(when(m.t)) + '</small></span></li>'; }).join('')
        : '<li class="s5-nx-0">В ближайшие дни матчей нет</li>';
      $('[data-s5="lgall"]').href = '/draft/v5/' + sp + '/league.html?lg=' + lg + '&theme=bw';
    };
    tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(b.dataset.lg); });
    show(HK ? 'khl' : 'epl');
  }

  /* появление блоков: класс .in при входе в экран (без JS и при «уменьшить движение» всё видно сразу) */
  function reveal() {
    if (RM || !window.IntersectionObserver) return;
    D.classList.add('s5-anim');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px' });
    $$('[data-s5r], #matches .sec-head, #matches #ltabs').forEach(function (el) { el.setAttribute('data-s5r', ''); io.observe(el); });
  }

  /* ПК: Locomotive Scroll (внутри свой Lenis) + GSAP: заголовки по строкам из-под маски (SplitText) и «колода» возможностей бота (ScrollTrigger).
     Свой код по мотивам приёмов Codrops; GSAP 3.15 с плагинами — бесплатная лицензия GSAP, Locomotive Scroll — MIT.
     Телефон, слабое железо, «уменьшить движение» — без этого: обычная прокрутка и простое проявление блоков. */
  function fx() {
    if (RM || !matchMedia('(hover:hover) and (pointer:fine)').matches || innerWidth < 1024 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4) return;
    var V = '/draft/anim/vendor/', load = function (src) { return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); };
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/draft/v5/assets/locomotive/locomotive-scroll.css'; document.head.appendChild(l);
    D.classList.add('s5-fx');                                    // заголовки ждут разбиения на строки (CSS прячет их до старта)
    var fail = function () { D.classList.remove('s5-fx'); };
    Promise.all([load(V + 'gsap-3.15.1.min.js'), load(V + 'ScrollTrigger-3.15.1.min.js'), load(V + 'SplitText-3.15.1.min.js'), load('/draft/v5/assets/locomotive/locomotive-scroll.min.js')])
      .then(function () { return document.fonts ? document.fonts.ready : 0; })
      .then(function () {
        gsap.registerPlugin(ScrollTrigger, SplitText);
        var loco = new LocomotiveScroll({ lenisOptions: { lerp: 0.09, wheelMultiplier: 0.9 } }); window.jvLoco = loco;
        if (loco.lenisInstance) loco.lenisInstance.on('scroll', ScrollTrigger.update);
        lines(); deck(); D.classList.add('s5-fx-on'); ScrollTrigger.refresh();
      }).catch(fail);
    setTimeout(function () { if (!D.classList.contains('s5-fx-on')) fail(); }, 6000);   // сеть медленная — показать как есть
  }
  /* эффект 1: строки заголовка медленно выезжают снизу из-под маски, по очереди */
  function lines() {
    $$('.s5-sec .s5-h2, #matches .sec-head h2').forEach(function (el) {
      SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 's5-ln', autoSplit: true, onSplit: function (self) {
        return gsap.from(self.lines, { yPercent: 115, duration: 1.6, ease: 'expo.out', stagger: 0.14, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      } });
      el.classList.add('s5-split');
    });
  }
  /* эффект 2: «колода» — карточки липнут сверху одна на другую, предыдущая уменьшается и уходит в тень */
  function deck() {
    var cards = $$('.s5-bot .s5-feat li'); if (cards.length < 2) return;
    D.classList.add('s5-deck');
    var top = function (i) { return 140 + i * 22; };
    cards.forEach(function (c, i) {
      c.style.top = top(i) + 'px'; c.style.zIndex = i + 1;
      if (i === cards.length - 1) return;
      var back = cards.length - 1 - i;
      gsap.to(c, { scale: 1 - 0.045 * back, ease: 'none', transformOrigin: '50% 0%',
        scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top ' + top(i + 1) + 'px', scrub: true } });
      gsap.to(c.querySelectorAll(':scope > *'), { opacity: 0.28, ease: 'none',
        scrollTrigger: { trigger: cards[i + 1], start: 'top 70%', end: 'top ' + top(i + 1) + 'px', scrub: true } });
    });
  }

  /* футбол: эмблемы в старой плашке купона, если она где-то осталась */
  function crests() {
    var em = $('#kupon .kpb-em'); if (HK || !em || em.children.length) return;
    upcoming().slice(0, 5).forEach(function (m, k) { [m.h].forEach(function (id) { var s = document.createElement('span'); s.style.setProperty('--k', k); s.innerHTML = img(id); em.append(s); }); });
  }

  function start() { nav(); ticket(); leagues(); crests(); reveal(); fx(); setTimeout(nav, 1500); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
  'requestIdleCallback' in window ? requestIdleCallback(stat, { timeout: 2500 }) : setTimeout(stat, 1200);
})();
