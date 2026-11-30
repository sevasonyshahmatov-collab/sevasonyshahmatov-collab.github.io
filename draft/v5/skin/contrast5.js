/* v5 · страховка читаемости (29.11): цвет текста зависит от фона СВОЕГО блока.
   Если контраст текста с реальным фоном (слои фонов предков) ниже 4.5:1 (крупный — 3:1), подставляем ближайший читаемый оттенок:
   на тёмном — светлее, на светлом — темнее. Фото-фоны и текст-градиенты не трогаем. Работает после загрузки и при перерисовке блоков. */
(function () {
  'use strict';
  var P = function (s) {
    var m = s && s.match(/rgba?\(([^)]+)\)/);
    if (m) { var v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] === undefined ? 1 : v[3]]; }
    var c = s && s.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
    return c ? [c[1] * 255, c[2] * 255, c[3] * 255, c[4] === undefined ? 1 : +c[4]] : null;
  };
  var over = function (t, b) { var a = t[3]; return [t[0] * a + b[0] * (1 - a), t[1] * a + b[1] * (1 - a), t[2] * a + b[2] * (1 - a), 1]; };
  var L = function (c) { var f = function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  var ratio = function (a, b) { var x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  var cache = new Map();
  function bgOf(el) {                                           // [r,g,b,1] или null (фото / неизвестно)
    if (!el || el === document.documentElement) return [10, 10, 10, 1];
    if (cache.has(el)) return cache.get(el);
    var cs = getComputedStyle(el), res, own = null;
    if (/url\(/.test(cs.backgroundImage) && el !== document.body) res = null;
    else {
      var bi = cs.backgroundImage;
      if (bi !== 'none' && /gradient/.test(bi) && !/^0(px|%)?\s|^0(px|%)?$/.test(cs.backgroundSize)) { var g = bi.match(/rgba?\([^)]+\)|color\(srgb[^)]+\)/); if (g) { var gc = P(g[0]); if (gc && gc[3] > 0.5) own = gc; } }
      var bc = P(cs.backgroundColor); if (bc && bc[3] > 0) own = own ? over(own, bc) : bc;
      if (own && own[3] >= 1) res = own;
      else { var up = bgOf(el.parentElement); res = up ? (own ? over(own, up) : up) : null; }
    }
    cache.set(el, res); return res;
  }
  var DARK = ['#a8a8a8', '#c4c4c4', '#e6e6e6', '#ffffff'], LIGHT = ['#5c5c5c', '#454545', '#2a2a2a', '#000000'];
  function fix(el) {
    if (el.dataset.c5 === '1') { el.style.removeProperty('color'); delete el.dataset.c5; }   // пересчёт: фон блока мог смениться (вкладка, наведение)
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || /text/.test(cs.backgroundClip || cs.webkitBackgroundClip || '')) return;
    var bg = bgOf(el); if (!bg) return;
    var col = P(cs.color); if (!col) return; col = over(col, bg);
    var fs = parseFloat(cs.fontSize), large = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700), need = large ? 3 : 4.5;
    if (ratio(col, bg) >= need) return;
    var lists = L(bg) < 0.2 ? [DARK, LIGHT] : [LIGHT, DARK];
    for (var j = 0; j < lists.length; j++) for (var i = 0; i < lists[j].length; i++) {
      var h = lists[j][i], c = [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16), 1];
      if (ratio(c, bg) >= need) { el.style.setProperty('color', h, 'important'); el.dataset.c5 = '1'; return; }
    }
  }
  function scan() {
    cache.clear();
    var els = document.querySelectorAll('body *'), i = 0;
    var step = function (dl) {
      for (; i < els.length && (!dl || dl.timeRemaining() > 2); i++) {
        var el = els[i];
        if (/^(SCRIPT|STYLE|svg|path|NOSCRIPT|IMG|VIDEO|CANVAS|IFRAME)$/.test(el.tagName) || el.closest('svg')) continue;
        var t = false; for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.textContent.trim().length > 0) { t = true; break; }
        if (t && el.getClientRects().length) fix(el);
      }
      if (i < els.length) ('requestIdleCallback' in window ? requestIdleCallback(step, { timeout: 400 }) : setTimeout(step, 30));
    };
    step(null && 0);
  }
  var t = 0, again = function () { clearTimeout(t); t = setTimeout(scan, 700); };
  addEventListener('load', function () { setTimeout(scan, 900); setTimeout(scan, 3500); });
  if (window.MutationObserver) new MutationObserver(function (ms) { for (var k = 0; k < ms.length; k++) if (ms[k].addedNodes.length) { again(); return; } }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('click', again, true);
  window.jvContrast = scan;
})();
