/* v5 · главная, «Вся аналитика в боте» (28.11): лента настоящих экранов бота.
   Перетаскивание мышью и пальцем — GSAP Draggable + InertiaPlugin (инерция, мягкий «магнит» к ближайшему экрану), колесо/тачпад вбок,
   стрелки клавиатуры, кнопки ←/→ и золотые точки. Экран в центре медленно прокручивается внутри и возвращается наверх.
   Вертикальное колесо страницу не задерживает. «Уменьшить движение» — без инерции и автопрокрутки. Без GSAP — обычная прокрутка вбок. */
(function () {
  'use strict';
  var root = document.querySelector('[data-bs5]'); if (!root) return;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var track = root.querySelector('.bs5-track'), items = Array.prototype.slice.call(root.querySelectorAll('.bs5-it'));
  var dots = Array.prototype.slice.call(root.querySelectorAll('[data-bs5-dot]'));
  var V = '/draft/anim/vendor/', G = '/draft/v5/assets/gsap/';
  var load = function (src) { return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); };
  var cur = 0, step = 0, x0 = 0, minX = 0, drag = null, scrollTl = null, x = { v: 0 };

  function native() { root.classList.add('bs5-native'); }

  function geo() {                                               // шаг ленты и сдвиг, при котором экран i стоит по центру
    var it = items[0], w = it.offsetWidth, gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
    step = w + gap; x0 = (root.clientWidth - w) / 2; minX = x0 - step * (items.length - 1);
  }
  var posOf = function (i) { return x0 - i * step; };
  var idxOf = function (px) { return Math.max(0, Math.min(items.length - 1, Math.round((x0 - px) / step))); };

  function paint(px) {                                           // соседи меньше и приглушены
    items.forEach(function (it, i) {
      var d = Math.min(1.4, Math.abs((x0 - px) / step - i));
      it.style.setProperty('--d', d.toFixed(3));
    });
  }

  var inited = false;
  function active(i) {
    var changed = i !== cur || !inited; inited = true; cur = i;
    items.forEach(function (it, k) { it.classList.toggle('on', k === i); });
    dots.forEach(function (d, k) { d.classList.toggle('on', k === i); d.setAttribute('aria-selected', k === i); });
    if (changed) autoscroll();
  }

  /* экран в центре: медленно вниз до конца картинки, пауза, наверх, по кругу */
  function autoscroll() {
    if (scrollTl) { scrollTl.kill(); scrollTl = null; }
    items.forEach(function (it) { var im = it.querySelector('img'); gsap.set(im, { y: 0 }); });
    if (RM) return;
    var it = items[cur], scr = it.querySelector('.bs5-scr'), im = it.querySelector('img');
    var go = function () {
      var dist = im.offsetHeight - scr.clientHeight; if (dist < 8) return;
      scrollTl = gsap.timeline({ repeat: -1, delay: 1.2, repeatDelay: 1 })
        .to(im, { y: -dist, duration: Math.max(4, dist / 55), ease: 'sine.inOut' })
        .to(im, { y: 0, duration: 1.4, ease: 'power3.inOut', delay: 1.4 });
    };
    im.complete ? go() : im.addEventListener('load', go, { once: true });
  }

  function to(i, fast) {
    i = Math.max(0, Math.min(items.length - 1, i));
    gsap.to(track, { x: posOf(i), duration: fast || RM ? 0.01 : 0.9, ease: 'expo.out', onUpdate: function () { paint(gsap.getProperty(track, 'x')); } });
    active(i);
  }

  function init() {
    gsap.registerPlugin(Draggable, InertiaPlugin);
    geo(); gsap.set(track, { x: posOf(0) }); paint(posOf(0));
    root.classList.add('bs5-ready'); active(0);
    drag = Draggable.create(track, {
      type: 'x', inertia: !RM, edgeResistance: 0.85, dragResistance: 0.05, allowNativeTouchScrolling: true, cursor: 'grab', activeCursor: 'grabbing',
      bounds: { minX: minX, maxX: x0 },
      snap: function (v) { return posOf(idxOf(v)); },
      onDrag: function () { paint(this.x); },
      onThrowUpdate: function () { paint(this.x); },
      onDragEnd: function () { if (RM) to(idxOf(this.x), true); },
      onThrowComplete: function () { active(idxOf(this.x)); },
      onRelease: function () { if (!this.isThrowing) active(idxOf(this.endX)); }
    })[0];
    root.querySelectorAll('[data-bs5-go]').forEach(function (b) { b.addEventListener('click', function () { to(cur + (+b.dataset.bs5Go)); }); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { to(k); }); });
    root.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); to(cur + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); to(cur - 1); } });
    /* колесо: вбок (тачпад, Shift+колесо) — листает ленту; вниз-вверх — страницу, как обычно */
    var acc = 0, lock = 0;
    root.addEventListener('wheel', function (e) {
      var dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (Math.abs(dx) <= Math.abs(e.deltaY) && !e.shiftKey) return;
      e.preventDefault(); acc += dx;
      if (Date.now() < lock || Math.abs(acc) < 40) return;
      to(cur + (acc > 0 ? 1 : -1)); acc = 0; lock = Date.now() + 450;
    }, { passive: false });
    items.forEach(function (it, k) { it.addEventListener('click', function () { if (k !== cur && !drag.isDragging) to(k); }); });
    var rs = 0; addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { geo(); drag.applyBounds({ minX: minX, maxX: x0 }); to(cur, true); }, 150); });
  }

  function start() {
    var need = [];
    if (!window.gsap) need.push(V + 'gsap-3.15.1.min.js');
    need.push(G + 'Draggable.min.js', G + 'InertiaPlugin.min.js');
    var p = Promise.resolve(); need.forEach(function (f) { p = p.then(function () { return window.Draggable && /Draggable/.test(f) ? 0 : load(f); }); });
    p.then(init).catch(native);
  }
  /* грузим, когда блок подъезжает к экрану */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '600px 0px' });
    io.observe(root);
  } else start();
})();
