/* v5 · купон (28.11): только движение поверх kupon.js — заголовок по строкам из-под маски (ПК), мягкое появление блоков,
   «билет» слегка оживает при добавлении/удалении события. Телефон — облегчённо, «уменьшить движение» — без анимаций. */
(function () {
  'use strict';
  var D = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };
  var DESK = matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth >= 1024 && (navigator.hardwareConcurrency || 8) > 4;

  function reveal() {
    if (RM || !window.IntersectionObserver) return;
    D.classList.add('k5-anim');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px' });
    ['.fc-top .lead', '.kp-auto', '.kp-about'].forEach(function (s) { var el = $(s); if (el) { el.setAttribute('data-k5r', ''); io.observe(el); } });
  }

  function lines() {
    var h = $('h1.k5-h1'); if (!h || RM || !DESK) return;
    D.classList.add('k5-fx');
    var V = '/draft/anim/vendor/', load = function (src) { return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); };
    var done = function () { D.classList.add('k5-fx-on'); };
    var p = window.gsap && window.SplitText ? Promise.resolve() : Promise.all([window.gsap ? 0 : load(V + 'gsap-3.15.1.min.js'), load(V + 'SplitText-3.15.1.min.js')]);
    p.then(function () { return document.fonts ? document.fonts.ready : 0; }).then(function () {
      gsap.registerPlugin(SplitText);
      SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'k5-ln', autoSplit: true, onSplit: function (self) {
        return gsap.from(self.lines, { yPercent: 115, duration: 1.6, ease: 'expo.out', stagger: 0.14, delay: 0.1 });
      } });
      done();
    }).catch(done);
    setTimeout(done, 5000);
  }

  /* билет: число событий изменилось — короткий «вдох» */
  function bump() {
    var sl = $('#kp-slip'); if (!sl || RM || !window.MutationObserver) return;
    var n = function () { return sl.querySelectorAll('[data-rm]').length; }, last = n(), t = 0;
    new MutationObserver(function () {
      var k = n(); if (k === last) return; last = k;
      sl.classList.add('k5-bump'); clearTimeout(t); t = setTimeout(function () { sl.classList.remove('k5-bump'); }, 650);
    }).observe(sl, { childList: true, subtree: true });
  }

  /* панель: кэф по умолчанию — как введённое значение (пример из kupon.js), событий по умолчанию 3 */
  function defaults() {
    var w = document.getElementById('kp-want'), n = document.getElementById('kp-an');
    if (w && !w.value && w.placeholder) w.value = w.placeholder;
    if (n && !n.value) { n.value = '3'; n.placeholder = '3'; }
  }

  function start() { defaults(); reveal(); lines(); bump(); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
