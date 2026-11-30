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
  function start() { order(); if (!RM) compact(); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
  setTimeout(function () { order(); }, 1600);          // шапку разделов дорисовывает nav.js
})();
