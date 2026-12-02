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
(function(){try{if(!document.querySelector('script[src*="consent.js"]')){var c=document.createElement('script');c.async=true;c.src='/draft/assets/consent.js?v=4';document.head.appendChild(c)}}catch(e){}})();
/* 18+, «Прогнозы не гарантируют результат», политика и «Настройки cookies» в собственном подвале главной (footer.foot, 01.12).
   Делаем здесь, а не в index.html, — переживает перегенерацию страниц ботом. Подвал footer5.js (.jvf) рисует это сам. */
(function(){
  var PRIV='/draft/privacy.html';
  function css(){if(document.getElementById('jv18css'))return;var st=document.createElement('style');st.id='jv18css';
    st.textContent='.jv18w{display:flex!important;align-items:center;gap:14px;margin:0!important}.jv18{flex:none;display:inline-grid;place-items:center;width:48px;height:48px;border-radius:50%;border:3px solid #e5484d;color:#e5484d;font:800 17px/1 var(--display,Oswald,Arial,sans-serif);letter-spacing:-.02em}.jv18w>span:last-child{font-size:15px;line-height:1.45}.jv18w b{font-weight:800}';
    document.head.appendChild(st);}
  function run(){
    var f=document.querySelector('footer.foot');if(!f||f.querySelector('.jv18'))return;css();
    var ps=f.querySelectorAll('p'),p=null;for(var i=0;i<ps.length;i++){if(/18\+/.test(ps[i].textContent)){p=ps[i];break}}
    var w=document.createElement('p');w.className='jv18w';
    w.innerHTML='<span class="jv18" role="img" aria-label="Только для лиц старше 18 лет">18+</span><span><b>Прогнозы не гарантируют результат.</b> Это аналитика, а не призыв делать ставки. Сайт только для совершеннолетних.</span>';
    if(p)p.replaceWith(w);else{var r=f.querySelector('.foot-row>div')||f.querySelector('.wrap')||f;r.insertBefore(w,r.firstChild)}
    var nav=f.querySelector('nav');if(!nav)return;
    var pl=nav.querySelector('a[href*="privacy"]');
    if(pl){pl.setAttribute('href',PRIV);pl.textContent='Политика конфиденциальности'}
    else{pl=document.createElement('a');pl.href=PRIV;pl.textContent='Политика конфиденциальности';nav.appendChild(pl)}
    if(!nav.querySelector('[data-consent-reset]')){var c=document.createElement('a');c.href=PRIV+'#p3';c.textContent='Настройки cookies';c.setAttribute('data-consent-reset','');c.hidden=!window.JV_CONSENT_ON;nav.appendChild(c)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
