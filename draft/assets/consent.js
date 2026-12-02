/* JARVIS — Яндекс Метрика + согласие на cookies (v2, 01.12.2026).
   • Метрика загружается ТОЛЬКО после «Принять» (ответ в localStorage jv-consent: y / n).
   • Номер счётчика — YM_ID ниже. Пока там заглушка, на сайт ничего не отправляется.
   • Подключается одной строкой-загрузчиком из общих скриптов шапки и подвала (hdr5.js, nav.js, footer.js, footer5.js),
     поэтому переживает перегенерацию страниц ботом. Повторное подключение безопасно.
   • Цели (в Метрике тип «JavaScript-событие», идентификаторы ровно такие):
       tg_click     — клик по любой ссылке на Telegram (t.me, telegram.me, tg://)
       tg_bot       — клик по ссылке на бота (имя заканчивается на bot: JarvisTablePayBot и др.)
       match_open   — открыта страница матча (лиги /khl/2026-12-01-…/ и т.п.) или прогноза (/prognozy/…)
       sport_switch — переключение «Хоккей / Футбол»
   • Проверка: ?ymdebug=1 — панель в углу показывает всё, что уходит в Метрику (запоминается до закрытия вкладки, ?ymdebug=0 — выключить).
     ?ymdemo=1 — показать плашку согласия, даже если номер не задан.
   • «Настройки cookies» в подвале (data-consent-reset) сбрасывают ответ и снова показывают плашку. */
(()=>{
if(window.JV_YM_LOADED)return;window.JV_YM_LOADED=true;
const YM_ID='114811335';              /* номер счётчика Яндекс Метрики (jarvisbet.ru) */
const WEBVISOR=true;                  /* вебвизор: запись действий; описан в privacy.html, п. 3 */
const REAL=/^\d{5,12}$/.test(YM_ID)&&!/^0+$/.test(YM_ID);
const K='jv-consent';
const q=(()=>{try{return new URLSearchParams(location.search)}catch(e){return new Map()}})();
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){return null}};
if(q.get('ymdebug')==='1')ss('jv-ymdebug','1');if(q.get('ymdebug')==='0')ss('jv-ymdebug',null);
const DEBUG=ss('jv-ymdebug')==='1';
const demo=q.get('ymdemo')==='1'||DEBUG;
if(!REAL&&!demo)return;
window.JV_CONSENT_ON=true;
const SRC=(document.currentScript&&document.currentScript.src)||location.href;
const U=p=>new URL('../'+p,SRC).href;
const get=()=>{try{return localStorage.getItem(K)}catch(e){return null}};
const set=v=>{try{localStorage.setItem(K,v)}catch(e){}};

/* ---------- панель проверки (?ymdebug=1) ---------- */
let logBox=null;
function log(t){
 if(!DEBUG)return;
 const add=()=>{
  if(!logBox){
   logBox=document.createElement('div');
   logBox.style.cssText='position:fixed;z-index:9001;top:12px;right:12px;width:min(360px,calc(100% - 24px));max-height:46vh;overflow:auto;padding:10px 12px 8px;border-radius:12px;background:rgba(8,12,22,.94);color:#dfe8ff;font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;box-shadow:0 12px 30px rgba(0,0,0,.45)';
   logBox.innerHTML='<b style="display:block;margin-bottom:6px;color:#ffcc33;font:700 13px/1.3 system-ui">Метрика · проверка'+(REAL?' · счётчик '+YM_ID:' · номер ещё не задан (заглушка)')+'</b>';
   const x=document.createElement('button');x.textContent='×';x.title='Выключить проверку';
   x.style.cssText='position:absolute;top:4px;right:8px;border:0;background:none;color:#fff;font:700 18px/1 system-ui;cursor:pointer';
   x.onclick=()=>{ss('jv-ymdebug',null);logBox.remove();logBox=null};
   logBox.appendChild(x);document.body.appendChild(logBox);
  }
  const p=document.createElement('div');p.textContent=new Date().toTimeString().slice(0,8)+'  '+t;p.style.borderTop='1px solid rgba(160,190,255,.14)';p.style.padding='3px 0';
  logBox.appendChild(p);logBox.scrollTop=1e6;
 };
 document.body?add():document.addEventListener('DOMContentLoaded',add);
}

/* ---------- загрузка счётчика ---------- */
let loaded=false,ready=false;const pending=[];
/* 02.12: цели, вызванные при открытии страницы (match_open), уходили раньше первого просмотра и Метрика их теряла.
   Теперь цели ждут, пока счётчик запустится и отправит просмотр (событие yacounterNNNinited), и только потом уходят. */
function flush(why){if(ready)return;ready=true;log('счётчик готов ('+why+')');setTimeout(()=>{while(pending.length)send.apply(null,pending.shift())},why==='inited'?400:0)}
function loadYM(){
 if(loaded)return;loaded=true;
 if(REAL){
  document.addEventListener('yacounter'+YM_ID+'inited',()=>flush('inited'),{once:true});
  (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();
   for(var j=0;j<e.scripts.length;j++){if(e.scripts[j].src===r)return}
   k=e.createElement(t);a=e.getElementsByTagName(t)[0];k.async=1;k.src=r;a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js?id='+YM_ID,'ym');
  window.ym(+YM_ID,'init',{ssr:true,clickmap:true,trackLinks:true,accurateTrackBounce:true,trackHash:true,webvisor:WEBVISOR,ecommerce:false,triggerEvent:true});
  setTimeout(()=>flush('по таймеру'),6000);   /* запас, если событие не пришло */
 }else flush('заглушка');
 log('счётчик запущен: вебвизор, карта кликов, внешние ссылки, точный отказ, хеши'+(REAL?'':' (заглушка — данные никуда не уходят)'));
}
function send(name,params){
 if(REAL&&window.ym)window.ym(+YM_ID,'reachGoal',name,params);
 log('цель '+name+(params?' '+JSON.stringify(params):''));
}
/* цель: ждёт согласия и запуска счётчика */
function goal(name,params,atLoad){if(ready||loaded&&!atLoad)send(name,params);else{pending.push([name,params]);log((loaded?'ждёт запуска счётчика: ':'в очереди до согласия: ')+name)}}
window.jvGoal=goal;

/* ---------- цели ---------- */
/* 1. страница матча / прогноза */
(()=>{const p=location.pathname.replace(/^\/draft\/v\d+/,'').replace(/^\/draft/,'');
 const m=p.match(/^\/([a-z0-9]+(?:\/[a-z0-9]+)?)\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+?)(?:\.html|\/(?:index\.html)?)?$/);
 if(m)goal('match_open',{league:m[1],kind:m[1]==='prognozy'?'forecast':'match',date:m[2]},true);
})();
/* 2. клики: Telegram и переключатель вида спорта */
const done=new WeakMap();
function onClick(e){
 const el=e.target&&e.target.closest&&e.target.closest('a[href],button,[role="tab"],[data-sport]');if(!el)return;
 const now=Date.now();if(now-(done.get(el)||0)<800)return;done.set(el,now);
 const href=el.getAttribute('href')||'';
 let u=null;try{u=new URL(href,location.href)}catch(x){}
 if(u&&(/^(t|telegram)\.me$/i.test(u.hostname)||u.protocol==='tg:')){
  const name=(u.protocol==='tg:'?(u.searchParams.get('domain')||''):u.pathname.split('/')[1]||'').replace(/^s$/,'');
  const params={to:name||'telegram',from:location.pathname};const st=u.searchParams.get('start');if(st)params.start=st;
  goal('tg_click',params);
  if(/bot$/i.test(name))goal('tg_bot',params);
  return;
 }
 const t=(el.textContent||'').replace(/\s+/g,' ').trim().toLowerCase();
 const ds=(el.getAttribute('data-sport')||'').toLowerCase();
 const sp=ds==='hockey'||t==='хоккей'?'hockey':ds==='football'||t==='футбол'?'football':'';
 if(sp&&!el.closest('.jvc'))goal('sport_switch',{to:sp,from:location.pathname});
}
document.addEventListener('click',onClick,true);
document.addEventListener('auxclick',e=>{if(e.button===1)onClick(e)},true);

/* ---------- плашка согласия ---------- */
const css=`.jvc{position:fixed;z-index:9000;left:50%;bottom:16px;transform:translateX(-50%);width:min(640px,calc(100% - 24px));display:flex;gap:12px 16px;align-items:center;flex-wrap:wrap;
 padding:14px 16px;border-radius:14px;background:rgba(10,16,30,.96);color:#eef3ff;box-shadow:0 18px 44px rgba(0,0,0,.5),inset 0 0 0 1px rgba(160,190,255,.16);font:500 14px/1.45 var(--text,system-ui)}
.jvc p{margin:0;flex:1 1 300px}.jvc a{color:#fff;text-decoration:underline;text-underline-offset:3px}
.jvc div{display:flex;gap:8px;flex:none}
.jvc button{border:0;border-radius:10px;padding:10px 16px;font:700 14px/1 var(--text,system-ui);cursor:pointer}
.jvc .y{background:#ffcc33;color:#111}.jvc .n{background:rgba(160,190,255,.14);color:#eef3ff}
.jvc button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (max-width:760px){.jvc{bottom:calc(76px + env(safe-area-inset-bottom))}.jvc div{width:100%}.jvc button{flex:1}}`;
function banner(){
 if(document.querySelector('.jvc'))return;
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 const b=document.createElement('div');b.className='jvc';b.setAttribute('role','region');b.setAttribute('aria-label','Согласие на cookies');
 b.innerHTML=`<p>Мы используем cookies и Яндекс Метрику, чтобы считать посещения и делать сайт удобнее. Включим их только с вашего согласия. <a href="${U('privacy.html#p3')}">Подробнее</a></p><div><button type="button" class="n">Отказаться</button><button type="button" class="y">Принять</button></div>`;
 b.querySelector('.y').onclick=()=>{set('y');b.remove();loadYM()};
 b.querySelector('.n').onclick=()=>{set('n');b.remove();pending.length=0;log('отказ: Метрика не загружается')};
 document.body.appendChild(b);
}
/* ссылка «Настройки cookies» в подвале: показать, если подвал уже нарисован */
const showReset=()=>{document.querySelectorAll('[data-consent-reset]').forEach(a=>{a.hidden=false})};
const go=()=>{const v=get();showReset();setTimeout(showReset,1500);if(v==='y')loadYM();else if(v!=='n')banner();else log('ранее был отказ — Метрика выключена')};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-consent-reset]');if(!a)return;e.preventDefault();
 try{localStorage.removeItem(K)}catch(x){}
 if(loaded&&REAL){location.reload();return}
 loaded=false;ready=false;banner()});
if(document.body)go();else document.addEventListener('DOMContentLoaded',go);
})();
