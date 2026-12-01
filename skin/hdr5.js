/* v5 · единая шапка (28.11): компактнее при прокрутке вниз, порядок появления пунктов меню, ссылки шапки — на страницы черновика. */
(function () {
  'use strict';
  var D = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* порядковые номера для появления по очереди */
  function order() {
    $$('header.hd .gdd-m').forEach(function (m) { $$('a', m).forEach(function (a, i) { a.style.setProperty('--h5i', i); }); });
    $$('.mpanel, .mmenu').forEach(function (m) { Array.prototype.forEach.call(m.children, function (c, i) { c.style.setProperty('--h5i', i); }); });
  }
  /* быстрый переход к футболу по наведению на бренд и кнопка возврата в хоккейном разделе */
  function navigation() {
    if (document.body && document.body.dataset.field === 'hockey' && !document.getElementById('h5-back')) {
      var back = document.createElement('button');
      back.id = 'h5-back';
      back.type = 'button';
      back.className = 'h5-back';
      back.setAttribute('aria-label', 'Вернуться на предыдущую страницу');
      back.title = 'Назад по просмотренным страницам';
      back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7 7-7-7 7-7"/></svg><span>Назад</span>';
      back.addEventListener('click', function () {
        if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) history.back();
        else location.href = '/hockey/';
      });
      document.body.appendChild(back);
    }
  }
  /* вниз — компактнее и темнее, вверх — обратно */
  function compact() {
    var last = scrollY, busy = false;
    var tick = function () {
      busy = false; var y = scrollY;
      if (y < 60) D.classList.remove('h5-c');
      else if (y > last + 4) D.classList.add('h5-c');
      else if (y < last - 4) D.classList.remove('h5-c');
      last = y;
    };
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(tick); } }, { passive: true });
    tick();
  }
  function start() { order(); navigation(); if (!RM) compact(); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
  setTimeout(function () { order(); navigation(); }, 1600); // шапку разделов дорисовывает nav.js
})();
