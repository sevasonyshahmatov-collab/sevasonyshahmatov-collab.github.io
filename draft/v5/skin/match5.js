/* v5 · страница матча (владелец 29.11, TASK-match-pages.md): слот текста в трёх состояниях + «Раскрыть всё».
   Текст пишет отдельный процесс; здесь только подгрузка: /draft/v5/data/mtext.json — {"/лига/матч/": {"p": [...], "v": "вывод", "t": "full"|"short"}}.
   full — «Мой разбор» + «Мой вывод»; short — «В двух словах» без вывода; нет записи — «Матч в цифрах» занимает место целиком. Текст — textContent. */
(function () {
  'use strict';
  var d = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function say() {
    var sec = $('#m5-say'); if (!sec) return;
    var key = location.pathname.replace(/^\/draft\/v5\//, '/').replace(/index\.html$/, '').replace(/\/?$/, '/');
    fetch('/draft/v5/data/mtext.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (all) {
      var t = all && all[key];
      if (!t || !Array.isArray(t.p) || !t.p.length) return;
      var full = (t.t || (t.v ? 'full' : 'short')) === 'full';
      var box = $('.m5-say-b', sec), h = $('#m5-say-h'), k = $('.m5-k', sec);
      h.textContent = full ? 'Мой разбор' : 'В двух словах';
      k.lastChild.textContent = full ? 'Автор' : 'Коротко';
      var out = (full ? t.p : t.p.slice(0, 1)).map(function (s) { var p = document.createElement('p'); p.className = 'm5-par'; p.textContent = s; return p; });
      if (full && t.v) {
        var v = document.createElement('div'); v.className = 'm5-ver';
        var b = document.createElement('b'); b.textContent = 'Мой вывод';
        var p = document.createElement('p'); p.textContent = t.v;
        v.appendChild(b); v.appendChild(p); out.push(v);
      }
      box.replaceChildren.apply(box, out);
      sec.hidden = false;
      d.classList.remove('m5-solo'); d.classList.add(full ? 'm5-full' : 'm5-short');
    }).catch(function () {});
  }

  function more() {
    var ds = $$('details.m5-d'), btn = $('.m5-all');
    var sync = function () { var all = ds.every(function (x) { return x.open; }); if (btn) { btn.textContent = all ? 'Свернуть всё' : 'Раскрыть всё'; btn.setAttribute('aria-pressed', String(all)); } };
    if (btn) btn.addEventListener('click', function () { var open = !ds.every(function (x) { return x.open; }); ds.forEach(function (x) { x.open = open; }); sync(); });
    ds.forEach(function (x) { x.addEventListener('toggle', sync); });
    var go = function () {                                     // ссылка на раздел (#mt-tbl и т. п.) — раскрыть его
      var id = location.hash.slice(1); if (!id) return;
      var el = document.getElementById(id), det = el && el.closest('details');
      if (det && !det.open) { det.open = true; setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 30); }
    };
    addEventListener('hashchange', go); go(); sync();
  }

  function start() { say(); more(); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
