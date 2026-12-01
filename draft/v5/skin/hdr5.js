/* v5 · единая шапка (28.11): компактнее при прокрутке вниз, порядок появления пунктов меню, ссылки шапки — на страницы черновика. */
(function () {
  'use strict';
  var D = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* страницы, которые есть в черновике: ссылки шапки ведём туда, а не на живой сайт */
  var DRAFT = /^\/(hockey|football|khl|nhl|epl|laliga|seriea|bundesliga|ligue1|rpl|ucl|uel|team|trendy|prognozy|me)(\/|$)|^\/(results|matches|model|forecast|glossary|legal)\.html$|^\/$/;
  function links() {
    $$('header.hd a[href], header.hdr a[href], .mpanel a[href], .mmenu a[href]').forEach(function (a) {
      var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
      if (u.origin !== location.origin || /^\/draft\//.test(u.pathname) || !DRAFT.test(u.pathname)) return;
      if (!/theme=/.test(u.search)) u.searchParams.set('theme', 'bw');
      a.setAttribute('href', '/draft/v5' + u.pathname + u.search + u.hash);
    });
  }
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
  function start() { links(); order(); if (!RM) compact(); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
  setTimeout(function () { links(); order(); }, 1600);          // шапку разделов дорисовывает nav.js
})();
/* Яндекс Метрика + согласие (01.12): общий загрузчик, переживает перегенерацию страниц */
(function(){try{if(!document.querySelector('script[src*="consent.js"]')){var c=document.createElement('script');c.async=true;c.src='/draft/assets/consent.js?v=2';document.head.appendChild(c)}}catch(e){}})();
