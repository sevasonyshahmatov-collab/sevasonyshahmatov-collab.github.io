/* v5 · одно правило подсчёта итогов (владелец 29.11) — для главной, «Статистики» и карточек месяцев.
   Каждый прогноз — ставка 1 ед. Зашёл: +(кэф − 1). Не зашёл: −1 (кэф не нужен). Возврат: 0, ставка вернулась.
   Зашедшие прогнозы без записанного кэфа в денежный итог не входят (выигрыш не посчитать), в «% зашло» — входят.
   % зашло = зашло / (зашло + не зашло). ROI = прибыль / число ставок в денежном итоге. */
(function () {
  'use strict';
  function money(list) {
    var o = { n: 0, w: 0, l: 0, p: 0, units: 0, stakes: 0, nokef: 0, ks: 0, nk: 0 };
    (list || []).forEach(function (x) {
      if (!x || !x.r) return; o.n++; o[x.r]++;
      if (x.kef) { o.nk++; o.ks += x.kef; }
      if (x.r === 'w') { if (x.kef) { o.units += x.kef - 1; o.stakes++; } else o.nokef++; }
      else if (x.r === 'l') { o.units -= 1; o.stakes++; }
      else if (x.r === 'p') o.stakes++;
    });
    o.units = Math.round(o.units * 100) / 100;
    o.rate = o.w + o.l ? o.w / (o.w + o.l) * 100 : 0;
    o.roi = o.stakes ? o.units / o.stakes * 100 : 0;
    o.kef = o.nk ? o.ks / o.nk : 0;
    return o;
  }
  /* сводки results.json (sum.total, sum.months) пересчитываем по тому же правилу, чтобы цифры совпадали везде */
  function fixSum(J) {
    if (!J || !J.picks || !J.sum) return J;
    var P = J.picks.filter(function (x) { return x.r; });
    var scope = function (L, key) { return key === 'all' ? L : key === 'hockey' || key === 'football' ? L.filter(function (x) { return x.sport === key; }) : key === 'express' || key === 'single' ? L.filter(function (x) { return x.kind === key; }) : null; };
    var patch = function (dst, L) { if (!dst) return; Object.keys(dst).forEach(function (k) { var s = scope(L, k); if (!s || typeof dst[k] !== 'object') return; var m = money(s);
      dst[k].units = m.units; dst[k].roi = Math.round(m.roi * 10) / 10; dst[k].nk = m.stakes; }); };
    patch(J.sum.total, P);
    (J.sum.months || []).forEach(function (mo) { patch(mo, P.filter(function (x) { return String(x.d || '').slice(0, 7) === mo.m; })); });
    return J;
  }
  window.jvMoney = money; window.jvFixSum = fixSum;
})();
