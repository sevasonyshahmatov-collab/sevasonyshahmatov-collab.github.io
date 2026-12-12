/* JARVIS · «Хоккей сегодня» — 5 разных концепций первого экрана (черновик 11.12, draft/hockey-today, ?v=1…5).
   1 Афиша — постеры матчей в цветах клубов, чёрный фон;
   2 Лёд — каждый матч как хоккейная площадка, шайба у границы шансов, светлый «ледовый» фон;
   3 Табло — перекидное табло как в аэропорту, золотые буквы;
   4 Газета — первая полоса спортивной газеты: главный матч, колонки, программа вечера;
   5 Билеты — билеты на матчи на золотом фоне, корешок с выбором модели.
   6–15 — новые форматы 12.12; 16–20 — с фактами к матчам (Заголовки, Цифра матча, Чат, Сторис, Досье).
   Данные: JVL (today.js, lines.js, model.js), JV_TEAMS (teams-lite), JV_EMPL (plates). Префикс h8-. */
(()=>{
'use strict';
const root=document.getElementById('hsday');if(!root||!window.JVL||!window.JV)return;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const f=(v,d=1)=>v==null||isNaN(v)?'—':(+v).toFixed(d).replace('.',',');
const P=v=>Math.round(v*100);
const plural=(n,a,b,c)=>{n=Math.abs(n)%100;const k=n%10;return n>10&&n<20?c:k>1&&k<5?b:k===1?a:c};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TT=()=>(window.JV_TEAMS||{}).teams||{};
const LGN={khl:'КХЛ',nhl:'НХЛ'};
const MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'],WD=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
const EMS=s=>`/assets/em/s/${encodeURIComponent(s)}.webp`,EMB=s=>`/assets/em/${encodeURIComponent(s)}.webp`;
const img=(s,big,cls='')=>`<img class="h8-em ${cls}" src="${big?EMB(s):EMS(s)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${EMS(s)}'">`;
const hex=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return null;const n=parseInt(m[1],16);return[n>>16&255,n>>8&255,n&255]};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
const usable=c=>{const r=hex(c);if(!r)return false;const l=lum(r);return l>.02&&l<.8};
function colorsOf(s){const T=TT()[s]||{},pl=(window.JV_EMPL||{})[s],out=[];if(pl&&usable(pl[1]))out.push(pl[1]);(T.colors||[]).forEach(c=>{if(usable(c)&&!out.includes(c))out.push(c)});if(!out.length)out.push('#2a3f6b');return out}
function pair(h,a){const H=colorsOf(h),A=colorsOf(a),ch=H[0];/* гости: свой цвет, если он не сливается с хозяевами (Калгари красный при оранжевой Филадельфии); иначе следующий свой; серый — только если всё совпало */
 let ca=A.find(c=>dist(hex(c),hex(ch))>70)||A.find(c=>dist(hex(c),hex(ch))>40);if(!ca)ca='#3b4552';return[ch,ca]}
const onC=c=>{const r=hex(c);return r&&lum(r)>.38?'#10161f':'#fff'};

/* матчи игрового дня (как на странице): сегодня, а если сегодня всё сыграно — ближайший день */
const ALL=(JVL.TD.matches||[]).filter(m=>m.lg==='khl'||m.lg==='nhl').map(m=>({...m,ln:JVL.L[m.key]||null,md:JVL.M[m.key]||null})).sort((a,b)=>a.t<b.t?-1:1);
const FRESH=ALL.filter(m=>JV.left(m.t)>-3*3600);
const DQ=/^\d{4}-\d\d-\d\d$/.test(new URLSearchParams(location.search).get('day')||'')?new URLSearchParams(location.search).get('day'):null;
const day=DQ||(FRESH.length?JVL.gday(FRESH[0].t):ALL.length?JVL.gday(ALL[ALL.length-1].t):null);
const D=day?ALL.filter(m=>JVL.gday(m.t)===day):[];
if(!D.length)return;
const isToday=day===JVL.gdayNow();
const [y,mo,dd]=day.split('-').map(Number),wd=WD[new Date(Date.UTC(y,mo-1,dd)).getUTCDay()];
const lgs=[...new Set(D.map(m=>m.lg))],first=D[0];
const T=s=>TT()[s]||{};

/* расчёты по матчу */
const win=m=>{const md=m.md;if(!md)return null;let w1=md.w1!=null?md.w1:md.p1+md.x/2,w2=md.w2!=null?md.w2:md.p2+md.x/2;const s=w1+w2;return[w1/s,w2/s]};
function pick(m){const md=m.md;if(!md)return null;const i=md.p1>=md.p2?0:2,fl=m.ln?JVL.fair(m.ln):null,K=m.ln?[m.ln.p1,m.ln.x,m.ln.p2]:null,p=[md.p1,md.x,md.p2][i];
 return{side:i?1:0,s:i?m.a:m.h,n:i?m.an:m.hn,lab:i?'П2':'П1',p,w:win(m)[i?1:0],k:K?K[i]:null,d:fl?p-fl[i]:null}}
const val=p=>!!(p&&p.d!=null&&P(p.d)>=3);
const night=m=>m.t.slice(0,10)!==day;
const hm=m=>m.t.slice(11);
const href=m=>{const a=JV.matchLink(m.lg,m.t,m.h,m.a,'x');const r=/href="([^"]+)"/.exec(a);return r?r[1]:'#'};
const left=m=>{const s=JV.left(m.t);return s>0?JV.inMin(s):s>-3*3600?'идёт':'завершён'};
const form=(s,n=5)=>{const g=(T(s).games||[]).filter(x=>x.gf!=null).slice(-n);return g.map(x=>x.gf>x.ga?1:0)};
const xg=m=>m.md&&m.md.lam?m.md.lam[0]+m.md.lam[1]:null;
const totals=D.map(xg).filter(v=>v!=null),xgSum=totals.reduce((a,b)=>a+b,0);
D.forEach(m=>{m.C=pair(m.h,m.a);m.w=win(m);m.pk=pick(m);m.val=val(m.pk)});
/* «матч вечера»: где модель сильнее всего выше линии; если таких нет — самый равный */
const lead=(()=>{const v=D.filter(m=>m.val).sort((a,b)=>b.pk.d-a.pk.d)[0];if(v)return{m:v,why:'value'};
 const e=D.filter(m=>m.w).sort((a,b)=>Math.abs(a.w[0]-a.w[1])-Math.abs(b.w[0]-b.w[1]))[0];return e?{m:e,why:'even'}:{m:D[0],why:'first'}})();
const fav=D.filter(m=>m.pk).sort((a,b)=>b.pk.w-a.pk.w)[0];
const hot=D.filter(m=>xg(m)!=null).sort((a,b)=>xg(b)-xg(a))[0];
const DATE=`${dd} ${MON[mo-1]}`;
const SUM=`${D.length} ${plural(D.length,'матч','матча','матчей')} ${lgs.map(l=>LGN[l]).join(' и ')}`;
const FIRST=`${night(first)?'ночью в ':'в '}${hm(first)} МСК`;

/* плашка статистики: исходный блок остаётся в DOM (его заполняет skin/sec5.js), мы показываем его текст */
const stat=root.querySelector('.s5-stat');const keep=document.createElement('div');keep.hidden=true;if(stat)keep.appendChild(stat);
/* на основном сайте старый экран (skin/hsday5.js) дорисовывается асинхронно — прячем его узлы в скрытый блок, чтобы он не падал */
if(window.JV_HS_PROD)[...root.childNodes].forEach(n=>{if(n!==keep)keep.appendChild(n)});
const STAT=`<a class="h8-stat" href="/hockey/stats/"><small>Статистика прогнозов</small><b data-h8s="rate">Все итоги</b><span data-h8s="sub">модель, лиги, все прогнозы с исходом</span></a>`;
function syncStat(){if(!stat)return;const r=stat.querySelector('[data-s5="rate"]'),s=stat.querySelector('[data-s5="sub"]');root.querySelectorAll('[data-h8s="rate"]').forEach(e=>e.textContent=r?r.textContent:'');root.querySelectorAll('[data-h8s="sub"]').forEach(e=>e.textContent=s?s.textContent:'');root.querySelectorAll('[data-h8s="pct"]').forEach(e=>e.textContent=r?((r.textContent.match(/[\d,.]+\s*%/)||[''])[0]):'')}

const VN={1:'Афиша',2:'Лёд',3:'Табло',4:'Газета',5:'Билеты',6:'Карточки',7:'Неон',8:'Эфир',9:'Мозаика',10:'Полосы',11:'Лента времени',12:'Подбор',13:'Карусель',14:'Приложение',15:'Матч-ап',16:'Заголовки',17:'Цифра матча',18:'Чат',19:'Сторис',20:'Досье',21:'Звёзды',22:'Модель крупно',23:'Расписание'};
let V=(new URLSearchParams(location.search).get('v')||'1');if(!VN[V])V='1';
/* на основном сайте (assets/nav.js ставит window.JV_HS_PROD) — только «Звёзды», без переключателей черновика */
const PROD=!!window.JV_HS_PROD;if(PROD&&!/^2[123]$/.test(V))V='21';
const L22=V==='22';
const SW=PROD?'':`<nav class="h8-sw" aria-label="Концепции первого экрана"><span>Черновик · концепции</span>${Object.entries(VN).map(([k,n])=>`${k==='6'?'<span class="h8-sw-new">12.12</span>':''}${k==='11'?'<span class="h8-sw-new">Ещё</span>':''}${k==='16'?'<span class="h8-sw-new">С фактами</span>':''}${k==='21'?'<span class="h8-sw-new">С игроками</span>':''}${k==='22'?'<span class="h8-sw-new">Меньше текста</span>':''}<a href="${location.pathname}?v=${k}" class="${k===V?'h8-on':''}"><b>${k}</b>${n}</a>`).join('')}</nav>`;

/* ── 1. Афиша ─────────────────────────────────────────── */
function v1(){
 const PV={a:'Диагональ',b:'Пополам',c:'Лицом к лицу',d:'Баннеры',e:'Светлая'};
 let pv=(new URLSearchParams(location.search).get('p')||'a').toLowerCase();if(!PV[pv])pv='a';
 root.classList.add('h8-p'+pv);
 const sub=`<nav class="h8-sub" aria-label="Варианты афиши"><span>Варианты афиши</span>${Object.entries(PV).map(([k,n])=>`<a href="${location.pathname}?v=1&p=${k}" class="${k===pv?'h8-on':''}"><b>${k.toUpperCase()}</b>${n}</a>`).join('')}</nav>`;
 const L=s=>`<img src="${EMB(s)}" alt="" loading="lazy">`;
 const rib=m=>m===lead.m?`<span class="h8-rib">${lead.why==='value'?'★ Модель выше линии':'Матч вечера'}</span>`:'';
 const nm=(m,i)=>`<span class="h8-q-n${i?' h8-q-na':''}"><small>${i?'в гостях':'дома'}</small><b>${esc(i?m.an:m.hn)}</b>${m.w?`<em>${P(m.w[i])}%</em>`:''}</span>`;
 const lg=m=>`${LGN[m.lg]}${night(m)?' · ночь':''}`;
 const cd=m=>`<span class="h8-cd" data-t="${esc(m.t)}">${esc(left(m))}</span>`;
 const mdl=m=>{const p=m.pk;return p?`<span class="h8-q-m">Модель: ${img(p.s,0)}<b>${esc(p.n)}</b>${p.k?`<i>${p.lab} ${f(p.k,2)}</i>`:''}</span>`:'<span class="h8-q-m">Расчёт модели позже</span>'};
 const A=m=>`<a class="h8-q h8-qa" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-q-bg" aria-hidden="true"><span class="h8-q-la">${L(m.a)}</span></span><span class="h8-q-lh" aria-hidden="true">${L(m.h)}</span>${rib(m)}
  ${nm(m,0)}${nm(m,1)}
  <span class="h8-q-f"><span class="h8-q-tm"><time>${esc(hm(m))}</time><small>${lg(m)}<br>${cd(m)}</small></span>${mdl(m)}</span></a>`;
 const B=m=>`<a class="h8-q h8-qb" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-q-pill"><time>${esc(hm(m))}</time><small>${lg(m)} · ${cd(m)}</small></span>${rib(m)}
  <span class="h8-q-halves" aria-hidden="true"><i>${L(m.h)}</i><i>${L(m.a)}</i></span>
  <span class="h8-q-names">${nm(m,0)}${nm(m,1)}</span>
  <span class="h8-q-f">${mdl(m)}</span></a>`;
 const C=m=>`<a class="h8-q h8-qc" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">${rib(m)}
  <span class="h8-q-top"><small>${lg(m)}</small>${cd(m)}</span>
  <span class="h8-q-vs" aria-hidden="true"><i class="h">${L(m.h)}</i><b>VS</b><i class="a">${L(m.a)}</i></span>
  <span class="h8-q-names">${nm(m,0)}${nm(m,1)}</span>
  <time class="h8-q-big">${esc(hm(m))}</time>
  <span class="h8-q-f">${mdl(m)}</span></a>`;
 const Dd=m=>`<a class="h8-q h8-qd" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-q-side h" aria-hidden="true">${L(m.h)}</span><span class="h8-q-side a" aria-hidden="true">${L(m.a)}</span>
  ${nm(m,0)}
  <span class="h8-q-mid"><small>${lg(m)}</small><time>${esc(hm(m))}</time>${cd(m)}${m===lead.m?`<em>${lead.why==='value'?'★ модель выше линии':'матч вечера'}</em>`:''}${mdl(m)}</span>
  ${nm(m,1)}</a>`;
 const E=m=>`<a class="h8-q h8-qe" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">${rib(m)}
  <span class="h8-q-panel" aria-hidden="true"><i></i><i></i></span>
  <span class="h8-q-logos" aria-hidden="true"><i>${L(m.h)}</i><i>${L(m.a)}</i></span>
  <span class="h8-q-names">${nm(m,0)}${nm(m,1)}</span>
  <span class="h8-q-row"><time>${esc(hm(m))}</time><small>${lg(m)}<br>${cd(m)}</small></span>
  <span class="h8-q-f">${mdl(m)}</span></a>`;
 const R={a:A,b:B,c:C,d:Dd,e:E}[pv];
 const list=pv==='d'?`<div class="h8-banners">${D.map(R).join('')}</div>`:`<div class="h8-posters h8-qs${D.length>4?' h8-many':''}">${D.map(R).join('')}</div>${D.length>4?`<div class="h8-arw"><button type="button" data-d="-1" aria-label="Назад">‹</button><button type="button" data-d="1" aria-label="Дальше">›</button></div>`:''}`;
 return `${sub}<div class="h8-w"><header class="h8-hd1"><div><p class="h8-kick">${DATE} · ${wd}${isToday?' · сегодня':''}</p><h1 class="h8-h1" id="hs-h1">Хоккей <em>${isToday?'сегодня':'ближайший день'}</em></h1>
  <p class="h8-lead">${SUM} · первая шайба ${FIRST}. Выберите матч — откроется разбор.</p></div>${STAT}</header>
  ${list}</div>`}

/* ── 2. Лёд ───────────────────────────────────────────── */
function v2(){
 const lane=m=>{const w=m.w||[.5,.5],p=m.pk,x=Math.max(28,Math.min(72,50+(w[0]-.5)*56)).toFixed(1); /* шайба между синими линиями: 50 % — поровну */return `<a class="h8-ln" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]};--x:${x}%">
  <span class="h8-ln-t"><time>${esc(hm(m))}</time><b class="h8-ln-nm">${img(m.h,0)}${esc(m.hn)} — ${esc(m.an)}${img(m.a,0)}</b><small>${LGN[m.lg]}${night(m)?' · ночь':''}</small><span class="h8-cd" data-t="${esc(m.t)}">${esc(left(m))}</span></span>
  <span class="h8-rink"><i class="h8-zh"></i><i class="h8-za"></i><i class="h8-bl h8-bll"></i><i class="h8-rl"></i><i class="h8-bl h8-blr"></i><i class="h8-fo"></i>
   <span class="h8-rs h8-rh">${img(m.h,1)}<span><b>${esc(m.hn)}</b><em>${m.w?P(w[0])+'%':'—'}</em></span></span>
   <span class="h8-puck" aria-hidden="true"></span>
   <span class="h8-rs h8-ra"><span><b>${esc(m.an)}</b><em>${m.w?P(w[1])+'%':'—'}</em></span>${img(m.a,1)}</span></span>
  <span class="h8-ln-p">${p?`<small>Модель</small><b>${esc(p.n)}</b>${p.k?`<span>${p.lab} · кэф ${f(p.k,2)}</span>`:''}${m.val?`<i>+${P(p.d)} п.п. к линии</i>`:''}`:'<small>Расчёт позже</small>'}</span></a>`};
 return `<div class="h8-w"><header class="h8-hd2"><div><p class="h8-kick">${DATE} · ${wd}${isToday?' · сегодня':''}</p><h1 class="h8-h1" id="hs-h1">Хоккей <em>${isToday?'сегодня':'ближайший день'}</em></h1></div>
  <p class="h8-lead">${SUM}, первая шайба ${FIRST}. <b>Шайба на площадке</b> стоит там, куда модель отдаёт перевес: чем ближе к воротам команды, тем меньше у неё шансов.</p>${STAT}</header>
  <div class="h8-lanes">${D.map(lane).join('')}</div></div>`}

/* ── 3. Табло ─────────────────────────────────────────── */
const FL=(s,n,cls='')=>{s=String(s).toUpperCase();const a=[...s.padEnd(n,' ')].slice(0,n);return `<span class="h8-fl ${cls}" aria-hidden="true">${a.map(c=>`<i data-c="${esc(c)}">${c===' '?'&nbsp;':esc(c)}</i>`).join('')}</span><span class="h8-sr">${esc(s)}</span>`};
function v3(){
 const NL=Math.min(12,Math.max(8,...D.map(m=>Math.max(m.hn.length,m.an.length))));
 const row=m=>{const p=m.pk,st=JV.left(m.t);return `<a class="h8-br${m.val?' h8-val':''}" href="${href(m)}">
  <span class="c-t">${FL(hm(m),5)}</span><span class="c-l">${FL(LGN[m.lg],3,'h8-wt')}</span>
  <span class="c-h">${img(m.h,0)}${FL(m.hn,NL,'h8-wt')}</span><span class="c-a">${img(m.a,0)}${FL(m.an,NL,'h8-wt')}</span>
  <span class="c-p">${p?FL(`${p.lab} ${P(p.p)}%`,7):FL('—',7)}</span><span class="c-k">${p&&p.k?FL(f(p.k,2),4):FL('—',4)}</span>
  <span class="c-s"><i class="h8-led${st<=0&&st>-3*3600?' h8-live':''}"></i><span class="h8-cd" data-t="${esc(m.t)}">${esc(left(m))}</span>${m.val?'<em>★ модель выше линии</em>':''}</span></a>`};
 return `<div class="h8-w"><div class="h8-board">
  <header class="h8-bhd"><div><p class="h8-kick">${DATE} · ${wd}${isToday?' · сегодня':''} · ${SUM}</p><h1 class="h8-h1" id="hs-h1">${FL('Хоккей',6,'h8-big')} ${FL(isToday?'сегодня':'завтра',isToday?7:6,'h8-big')}</h1></div>${STAT}</header>
  <div class="h8-bth"><span class="c-t">Время</span><span class="c-l">Лига</span><span class="c-h">Хозяева</span><span class="c-a">Гости</span><span class="c-p">Модель</span><span class="c-k">Кэф</span><span class="c-s">Статус</span></div>
  ${D.map(row).join('')}
  <p class="h8-bnote">Время московское. «Модель» — самый вероятный исход в основное время, «кэф» — линия букмекера на него. Нажмите на строку, чтобы открыть разбор.</p></div></div>`}

/* ── 4. Газета ────────────────────────────────────────── */
function story(m,why){const p=m.pk,w=m.w,th=T(m.h),ta=T(m.a);
 const head=why==='value'?`${p.n}: модель даёт ${P(p.p)} %, линия — меньше`:why==='even'?`${m.hn} и ${m.an} — самый равный матч вечера`:p&&p.w>=.62?`${p.n} — явный фаворит: ${P(p.w)} % на победу`:`${m.hn} — ${m.an}: модель за ${p?p.n:'—'}`;
 const s=[];if(p)s.push(`По расчёту модели ${p.side?'гости':'хозяева'}, «${p.n}», выигрывают в основное время с вероятностью ${P(p.p)} %${p.k?`, букмекер даёт на это кэф ${f(p.k,2)}`:''}${val(p)?` — это на ${P(p.d)} п.п. выше, чем закладывает линия`:''}.`);
 if(th.place&&ta.place)s.push(`«${m.hn}» — ${th.place}-е место${th.conf?` на ${th.conf==='Восток'?'Востоке':th.conf==='Запад'?'Западе':th.conf}`:''}${th.l10s?`, в последних 10 матчах ${th.l10s}`:''}; «${m.an}» — ${ta.place}-е${ta.l10s?`, ${ta.l10s}`:''}.`);
 if(m.md&&m.md.lam)s.push(`Модель ждёт счёт около ${f(m.md.lam[0],1)} : ${f(m.md.lam[1],1)}${m.md.totals&&m.md.totals['5.5']!=null?`, тотал больше 5,5 — ${P(m.md.totals['5.5'])} %`:''}.`);
 return{head,text:s.join(' ')}}
function v4(){const L=lead.m,S=story(L,lead.why),rk=m=>m===fav?0:m===hot?1:m.val?2:3,rest=D.filter(m=>m!==L).sort((a,b)=>rk(a)-rk(b)||(a.t<b.t?-1:1)).slice(0,4);
 const brief=m=>{const p=m.pk,why=m===fav&&m!==L?'fav':m===hot&&m!==L?'hot':'';
  const h=why==='fav'?`${p.n} — фаворит вечера`:why==='hot'?`${m.hn} — ${m.an}: больше всего шайб`:p?`${m.hn} — ${m.an}: шансы ${P(m.w[0])} на ${P(m.w[1])}`:`${m.hn} — ${m.an}`;
  const t=why==='hot'?`Модель ждёт ${f(xg(m),1)} шайбы на двоих.`:p?`Модель: ${p.n}, ${P(p.p)} % в основное время${p.k?`, кэф ${f(p.k,2)}`:''}.`:'Расчёт модели появится позже.';
  return `<a class="h8-nb" href="${href(m)}"><span class="h8-nb-k">${night(m)?'Ночь · ':''}${esc(hm(m))} · ${LGN[m.lg]}</span><span class="h8-nb-l">${img(m.h,0)}${img(m.a,0)}</span><b>${esc(h)}</b><span>${esc(t)}</span><u>Разбор →</u></a>`};
 return `<div class="h8-w"><div class="h8-paper">
  <header class="h8-mast"><div class="h8-mrule"><span>${wd}, ${DATE} ${y}</span><span>Вечерний выпуск</span><span>${SUM}</span></div>
   <h1 class="h8-h1" id="hs-h1">Хоккей <em>${isToday?'сегодня':'завтра'}</em></h1>
   <div class="h8-mrule h8-mrb"><span>Прогнозы модели JARVIS и линия букмекеров</span>${STAT}</div></header>
  <div class="h8-np">
   <article class="h8-lead4"><p class="h8-rub">${lead.why==='value'?'Главное · модель выше линии':'Главный матч вечера'}</p>
    <h2><a href="${href(L)}">${esc(S.head)}</a></h2>
    <a class="h8-pic" href="${href(L)}" style="--ch:${L.C[0]};--ca:${L.C[1]}"><span>${img(L.h,1)}<b>${esc(L.hn)}</b>${L.w?`<em>${P(L.w[0])}%</em>`:''}</span><span class="h8-pic-m"><time>${esc(hm(L))}</time><small>${LGN[L.lg]} · ${esc(left(L))}</small></span><span>${img(L.a,1)}<b>${esc(L.an)}</b>${L.w?`<em>${P(L.w[1])}%</em>`:''}</span></a>
    <p class="h8-txt">${esc(S.text)}</p><a class="h8-more" href="${href(L)}">Читать полный разбор матча →</a>
    <section class="h8-prog"><p class="h8-rub">Программа вечера</p>${D.map(m=>{const p=m.pk;return `<a href="${href(m)}"><time>${esc(hm(m))}</time><span class="h8-pt">${img(m.h,0)}${esc(m.hn)} — ${esc(m.an)}${img(m.a,0)}</span><i></i><span class="h8-pp">${p?`${p.lab} ${P(p.p)}%${p.k?` · ${f(p.k,2)}`:''}`:'—'}</span></a>`}).join('')}</section></article>
   <aside class="h8-col"><p class="h8-rub">Ещё на этот вечер</p>${rest.map(brief).join('')||'<p>Сегодня один матч.</p>'}</aside>
  </div>

 </div></div>`}

/* ── 5. Билеты ────────────────────────────────────────── */
function v5(){
 const bars=m=>{const a=form(m.h,10),b=form(m.a,10);return [...a,2,...b].map(v=>`<i class="h8-b${v}"></i>`).join('')};
 const tk=(m,i)=>{const p=m.pk,th=T(m.h);return `<a class="h8-tk${m===lead.m?' h8-tklead':''}" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-tk-m"><span class="h8-tk-top"><small>${LGN[m.lg]} · билет № ${String(i+1).padStart(2,'0')}</small><small>${esc(m.arena||th.arena||'')}</small></span>
   <span class="h8-tk-teams"><span>${img(m.h,1)}<b>${esc(m.hn)}</b></span><i>—</i><span>${img(m.a,1)}<b>${esc(m.an)}</b></span></span>
   <span class="h8-tk-bot"><span><small>${night(m)?'Ночь, ':''}МСК</small><time>${esc(hm(m))}</time></span><span class="h8-cd" data-t="${esc(m.t)}">${esc(left(m))}</span>${m.w?`<span class="h8-tk-w"><i style="flex-basis:${(m.w[0]*100).toFixed(1)}%"></i><i></i></span>`:''}</span></span>
  <span class="h8-tk-s"><small>Выбор модели</small>${p?`<span class="h8-tk-pick">${img(p.s,0)}<b>${esc(p.lab)}</b></span><em>${P(p.p)}%</em><span>${p.k?`кэф ${f(p.k,2)}`:'кэфа пока нет'}</span>${m.val?`<strong>+${P(p.d)} п.п.</strong>`:''}`:'<span>позже</span>'}<span class="h8-bar" title="Форма: последние 10 матчей, высокая черта — победа">${bars(m)}</span></span></a>`};
 return `<div class="h8-w"><header class="h8-hd5"><p class="h8-kick">${DATE} · ${wd}${isToday?' · сегодня':''}</p><h1 class="h8-h1" id="hs-h1">Хоккей <em>${isToday?'сегодня':'завтра'}</em></h1>
  <div class="h8-hd5r"><p class="h8-lead">${SUM}. Первая шайба ${FIRST}.<br>Берите билет — внутри полный разбор.</p>${STAT}</div></header>
  <div class="h8-tks">${D.map(tk).join('')}</div></div>`}

/* ── 6–10: ещё пять форматов с крупными эмблемами (12.12) ─────────────── */
const QL=s=>`<img src="${EMB(s)}" alt="" loading="lazy">`;
const qn=(m,i)=>`<span class="h8-q-n${i?' h8-q-na':''}"><small>${i?'в гостях':'дома'}</small><b>${esc(i?m.an:m.hn)}</b>${m.w?`<em>${P(m.w[i])}%</em>`:''}</span>`;
const qlg=m=>`${LGN[m.lg]}${night(m)?' · ночь':''}`;
const qcd=m=>`<span class="h8-cd" data-t="${esc(m.t)}">${esc(left(m))}</span>`;
const qmd=m=>{const p=m.pk;return p?`<span class="h8-q-m">Модель: ${img(p.s,0)}<b>${esc(p.n)}</b>${p.k?`<i>${p.lab} ${f(p.k,2)}</i>`:''}</span>`:'<span class="h8-q-m">Расчёт модели позже</span>'};
const qtag=m=>m===lead.m?`<span class="h8-tag">${lead.why==='value'?'★ Модель выше линии':'Матч вечера'}</span>`:'';
const qhead=t=>`<div class="h8-w"><header class="h8-hd1"><div><p class="h8-kick">${DATE} · ${wd}${isToday?' · сегодня':''}</p><h1 class="h8-h1" id="hs-h1">Хоккей <em>${isToday?'сегодня':'ближайший день'}</em></h1>
  <p class="h8-lead">${SUM} · первая шайба ${FIRST}. ${t}</p></div>${STAT}</header>`;
const qrec=s=>{const t=T(s);return t.l10s||'—'};
const qbar=m=>m.w?`<span class="h8-wb"><i style="flex-basis:${(m.w[0]*100).toFixed(1)}%"></i><i></i></span>`:'';
/* 6. Карточки — как коллекционные хоккейные карточки в золотой рамке */
function v6(){const card=m=>{const th=T(m.h),ta=T(m.a),p=m.pk;return `<a class="h8-cc" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}"><span class="h8-cc-in">
  <span class="h8-cc-art" aria-hidden="true"><i class="h">${QL(m.h)}</i><i class="a">${QL(m.a)}</i><span class="h8-cc-shine"></span></span>
  <span class="h8-cc-ttl"><b>${esc(m.hn)}</b><i>vs</i><b>${esc(m.an)}</b></span>
  <span class="h8-cc-st"><span><b>${m.w?P(m.w[0])+'%':'—'}</b><small>шанс</small><b>${m.w?P(m.w[1])+'%':'—'}</b></span>
   <span><b>${th.place?th.place+'-е':'—'}</b><small>место</small><b>${ta.place?ta.place+'-е':'—'}</b></span>
   <span><b>${esc(qrec(m.h))}</b><small>10 матчей</small><b>${esc(qrec(m.a))}</b></span></span>
  <span class="h8-cc-ft"><span><time>${esc(hm(m))}</time><small>${qlg(m)} · ${qcd(m)}</small></span>${p&&p.k?`<i>${p.lab} ${f(p.k,2)}</i>`:''}</span>${qtag(m)}</span></a>`};
 return qhead('Каждый матч — карточка: шансы, места, форма.')+`<div class="h8-ccs">${D.map(card).join('')}</div></div>`}
/* 7. Неон — чёрный фон, контуры и эмблемы светятся цветами клубов */
function v7(){const c=m=>`<a class="h8-ne" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">${qtag(m)}
  <span class="h8-ne-row"><i class="h" aria-hidden="true">${QL(m.h)}</i><span class="h8-ne-t"><small>${qlg(m)}</small><time>${esc(hm(m))}</time>${qcd(m)}</span><i class="a" aria-hidden="true">${QL(m.a)}</i></span>
  <span class="h8-q-names">${qn(m,0)}${qn(m,1)}</span>${qbar(m)}<span class="h8-ne-f">${qmd(m)}</span></a>`;
 return qhead('Нажмите на матч — откроется разбор.')+`<div class="h8-nes">${D.map(c).join('')}</div></div>`}
/* 8. Эфир — большой матч во всю ширину, как заставка трансляции, под ним лента остальных */
const TVST=m=>{const p=m.pk;return `<a class="h8-tv" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-tv-l h" aria-hidden="true">${QL(m.h)}</span><span class="h8-tv-l a" aria-hidden="true">${QL(m.a)}</span>
  ${qn(m,0)}<span class="h8-tv-c"><small>${qlg(m)}</small><time>${esc(hm(m))}</time>${qcd(m)}${qbar(m)}${qmd(m)}<u>Разбор матча →</u></span>${qn(m,1)}${qtag(m)}</a>`};
function v8(){const i0=Math.max(0,D.indexOf(lead.m));
 return qhead('Выберите матч в ленте — он встанет в эфир.')+`<div class="h8-tvw" data-i="${i0}">${TVST(D[i0])}</div>
  <div class="h8-rail">${D.map((m,i)=>`<button type="button" class="h8-rc${i===i0?' h8-on':''}" data-i="${i}" style="--ch:${m.C[0]};--ca:${m.C[1]}"><span class="h8-rc-l">${QL(m.h)}${QL(m.a)}</span><span class="h8-rc-t"><time>${esc(hm(m))}</time><small>${esc(m.hn)} — ${esc(m.an)}</small></span></button>`).join('')}</div></div>`}
/* 9. Мозаика — главный матч крупной плиткой, остальные вокруг; эмблемы обрезаны углами */
function v9(){const L=lead.m,list=[L,...D.filter(m=>m!==L)];const t=(m,i)=>`<a class="h8-mz${i===0?' h8-mz-big':''}" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-mz-l h" aria-hidden="true">${QL(m.h)}</span><span class="h8-mz-l a" aria-hidden="true">${QL(m.a)}</span>${i===0?qtag(m):''}
  <span class="h8-mz-lab"><span class="h8-mz-t"><time>${esc(hm(m))}</time><small>${qlg(m)}<br>${qcd(m)}</small></span><b>${esc(m.hn)} — ${esc(m.an)}</b>${m.w?`<span class="h8-mz-p">${P(m.w[0])}% · ${P(m.w[1])}%</span>`:''}${i===0?qmd(m):''}</span></a>`;
 return qhead('Главный матч вечера — большой плиткой.')+`<div class="h8-mzs h8-n${Math.min(list.length,9)}">${list.map(t).join('')}</div></div>`}
/* 10. Полосы — вертикальные полосы матчей; наведите или нажмите — полоса раскроется */
function v10(){const i0=Math.max(0,D.indexOf(lead.m));const s=(m,i)=>`<a class="h8-sp${i===i0?' h8-open':''}" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-sp-bg" aria-hidden="true"></span>
  <span class="h8-sp-mini"><time>${esc(hm(m))}</time><i>${QL(m.h)}</i><i>${QL(m.a)}</i><small>${LGN[m.lg]}</small></span>
  <span class="h8-sp-full"><span class="h8-sp-top"><small>${qlg(m)}</small>${qcd(m)}</span><span class="h8-sp-ls" aria-hidden="true"><i>${QL(m.h)}</i><i>${QL(m.a)}</i></span><span class="h8-q-names">${qn(m,0)}${qn(m,1)}</span>
   <span class="h8-sp-bot"><time>${esc(hm(m))}</time>${qmd(m)}</span></span>${i===i0?qtag(m):''}</a>`;
 return qhead('Наведите на полосу — матч раскроется.')+`<div class="h8-sps">${D.map(s).join('')}</div></div>`}

/* ── 11–15: другие форматы — лента времени, подбор, карусель, приложение, матч-ап (12.12) ── */
const pct=(a,b)=>a+b?a/(a+b):.5;
/* 11. Лента времени — матчи на оси времени вечера */
function v11(){const G=[];D.forEach(m=>{const k=m.t;let g=G.find(x=>x.t===k);if(!g)G.push(g={t:k,L:[]});g.L.push(m)});
 const chip=m=>`<a class="h8-tl" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}"><span class="h8-tl-l" aria-hidden="true"><i>${QL(m.h)}</i><i>${QL(m.a)}</i></span>
  <span class="h8-tl-n"><b>${esc(m.hn)}</b><b>${esc(m.an)}</b></span>${m.w?`<span class="h8-tl-p"><em>${P(m.w[0])}%</em>${qbar(m)}<em>${P(m.w[1])}%</em></span>`:''}${qtag(m)}${m.pk&&m.pk.k?`<span class="h8-tl-k">${m.pk.lab} ${f(m.pk.k,2)}</span>`:''}</a>`;
 return qhead('Вечер по часам: выберите время и матч.')+`<div class="h8-tlw"><div class="h8-tla">${G.map(g=>`<section class="h8-tls"><header><time>${esc(g.t.slice(11))}</time><small>${night(g.L[0])?'ночь · ':''}${qcd(g.L[0])}</small></header><div class="h8-tlc">${g.L.map(chip).join('')}</div></section>`).join('')}</div></div></div>`}
/* 12. Подбор — «Куда поставить сегодня?»: выбираете, что важно, и видите три лучших матча */
const PK={fav:{n:'Надёжный фаворит',d:'самые высокие шансы на победу по модели',sc:m=>m.pk?m.pk.w:-1,why:m=>m.pk?`${m.pk.n}: ${P(m.pk.w)} % на победу`:''},
 val:{n:'Модель выше линии',d:'где расчёт модели выше, чем у букмекера',sc:m=>m.pk&&m.pk.d!=null?m.pk.d:-1,why:m=>m.pk&&m.pk.d!=null?`${m.pk.n}: ${m.pk.d>0?'+':''}${P(m.pk.d)} п.п. к линии`:''},
 hot:{n:'Много шайб',d:'больше всего ожидаемых шайб на двоих',sc:m=>xg(m)??-1,why:m=>xg(m)!=null?`ожидается ${f(xg(m),1)} шайбы`:''},
 eq:{n:'Равная игра',d:'шансы команд почти поровну',sc:m=>m.w?-Math.abs(m.w[0]-m.w[1]):-9,why:m=>m.w?`${P(m.w[0])} на ${P(m.w[1])}`:''}};
function pickList(k){return D.slice().sort((a,b)=>PK[k].sc(b)-PK[k].sc(a)).slice(0,3)}
function pickHTML(k){return pickList(k).map((m,i)=>`<a class="h8-pb${i===0?' h8-pb1':''}" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}"><span class="h8-pb-n">${i+1}</span>
  <span class="h8-pb-l" aria-hidden="true"><i>${QL(m.h)}</i><i>${QL(m.a)}</i></span>
  <span class="h8-pb-t"><b>${esc(m.hn)} — ${esc(m.an)}</b><em>${esc(PK[k].why(m))}</em><small>${esc(hm(m))} МСК · ${qlg(m)} · ${qcd(m)}</small></span>${qmd(m)}</a>`).join('')}
function v12(){return `<div class="h8-w"><header class="h8-hd12"><p class="h8-kick">${DATE} · ${wd}${isToday?' · сегодня':''} · ${SUM}</p><h1 class="h8-h1" id="hs-h1">Куда поставить <em>сегодня?</em></h1><p class="h8-lead">Выберите, что для вас важно, — модель подберёт три матча вечера.</p></header>
 <div class="h8-pq" role="tablist">${Object.entries(PK).map(([k,o],i)=>`<button type="button" role="tab" class="h8-pqb${i===0?' h8-on':''}" data-k="${k}"><b>${o.n}</b><small>${o.d}</small></button>`).join('')}</div>
 <div class="h8-pr">${pickHTML('fav')}</div>
 <div class="h8-pall"><span>Все матчи вечера:</span>${D.map(m=>`<a href="${href(m)}">${img(m.h,0)}${img(m.a,0)}<b>${esc(hm(m))}</b> ${esc(m.hn)} — ${esc(m.an)}</a>`).join('')}</div>${STAT}</div>`}
/* 13. Карусель — постеры в 3D, центральный крупно */
function v13(){const i0=Math.max(0,D.indexOf(lead.m));return qhead('Листайте стрелками или свайпом.')+`<div class="h8-cf" data-i="${i0}" tabindex="0" aria-label="Карусель матчей">${D.map((m,i)=>`<a class="h8-cfi" data-i="${i}" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-cf-bg" aria-hidden="true"><i class="h">${QL(m.h)}</i><i class="a">${QL(m.a)}</i></span>${qtag(m)}
  <span class="h8-cf-t"><small>${qlg(m)}</small><time>${esc(hm(m))}</time>${qcd(m)}</span>
  <span class="h8-cf-n"><b>${esc(m.hn)}</b><i>${m.w?P(m.w[0])+' : '+P(m.w[1]):'vs'}</i><b>${esc(m.an)}</b></span>${qmd(m)}</a>`).join('')}
  <button type="button" class="h8-cfb" data-d="-1" aria-label="Назад">‹</button><button type="button" class="h8-cfb n" data-d="1" aria-label="Дальше">›</button></div>
  <div class="h8-cfd">${D.map((m,i)=>`<button type="button" data-i="${i}" aria-label="${esc(m.hn)} — ${esc(m.an)}"></button>`).join('')}</div></div>`}
/* 14. Приложение — чистый список, как в спортивном приложении; нажмите на строку — раскроется */
function v14(){const row=m=>{const p=m.pk,th=T(m.h),ta=T(m.a);return `<div class="h8-ap" style="--ch:${m.C[0]};--ca:${m.C[1]}"><button type="button" class="h8-ap-h" aria-expanded="false">
  <span class="h8-ap-tm"><span>${img(m.h,1)}<b>${esc(m.hn)}</b><small>${th.place?th.place+'-е место':''}</small></span><span>${img(m.a,1)}<b>${esc(m.an)}</b><small>${ta.place?ta.place+'-е место':''}</small></span></span>
  <span class="h8-ap-w">${m.w?`<em>${P(m.w[0])}%</em><em>${P(m.w[1])}%</em>`:''}</span>
  <span class="h8-ap-r"><time>${esc(hm(m))}</time><small>${qlg(m)}</small>${m.val?'<i>★ ценность</i>':''}</span></button>
  <div class="h8-ap-x">${qbar(m)}<div class="h8-ap-g"><span><small>Модель</small><b>${p?`${esc(p.n)} · ${P(p.p)}%`:'—'}</b></span><span><small>Кэф ${p?p.lab:''}</small><b>${p&&p.k?f(p.k,2):'—'}</b></span><span><small>Ждём шайб</small><b>${xg(m)!=null?f(xg(m),1):'—'}</b></span><span><small>Форма (10)</small><b>${esc(qrec(m.h))} / ${esc(qrec(m.a))}</b></span></div><a href="${href(m)}">Разбор матча →</a></div></div>`};
 return qhead('Нажмите на матч — раскроется коротко, дальше разбор.')+`<div class="h8-aps">${D.map(row).join('')}</div></div>`}
/* 15. Матч-ап — команды лицом к лицу по цифрам сезона */
function v15(){const st=s=>{const t=T(s),g=+t.gp||0;return{gf:g?t.gf/g:null,ga:g?t.ga/g:null,pts:g?t.pts/(2*g):null,pl:+t.place||null}};
 const bar=(n,a,b,inv,fm)=>{if(a==null||b==null)return '';let x=inv?pct(b,a):pct(a,b);return `<span class="h8-mu-r"><b>${fm(a)}</b><span class="h8-mu-b"><i style="flex-basis:${(x*100).toFixed(1)}%"></i><i></i></span><b>${fm(b)}</b><small>${n}</small></span>`};
 const card=m=>{const a=st(m.h),b=st(m.a);return `<a class="h8-mu" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">${qtag(m)}
  <span class="h8-mu-h"><span class="h8-mu-l" aria-hidden="true">${QL(m.h)}</span><span class="h8-mu-c"><small>${qlg(m)}</small><time>${esc(hm(m))}</time>${qcd(m)}</span><span class="h8-mu-l" aria-hidden="true">${QL(m.a)}</span></span>
  <span class="h8-q-names">${qn(m,0)}${qn(m,1)}</span>
  <span class="h8-mu-s">${bar('Забивает за игру',a.gf,b.gf,0,v=>f(v,1))}${bar('Пропускает за игру',a.ga,b.ga,1,v=>f(v,1))}${bar('Очки, % от возможных',a.pts,b.pts,0,v=>P(v)+'%')}${m.md&&m.md.lam?bar('Ожидаемые шайбы',m.md.lam[0],m.md.lam[1],0,v=>f(v,1)):''}</span>
  <span class="h8-q-f">${qmd(m)}</span></a>`};
 return qhead('Сравните команды по цифрам сезона.')+`<div class="h8-mus">${D.map(card).join('')}</div></div>`}


/* ═════ 16–20: факты к матчам (12.12) — фразы, как в «Главном за вечер» на сайте ═════
   Сразу — из таблицы и формы команд (JV_TEAMS) и расчёта модели; после загрузки — со страниц разбора: вратари, кто в форме, перелёт, плотный график, тоталы. */
const FXP={};
const nm2=t=>{const x=/-?\d[\d\s ]*(?:[.,]\d+)?/.exec(String(t||''));return x?+x[0].replace(/[\s ]/g,'').replace(',','.'):null};
const GM=s=>(T(s).games||[]).filter(g=>g.gf!=null&&g.ga!=null);
function strk(s){const G=GM(s);if(!G.length)return null;const w=G[G.length-1].gf>G[G.length-1].ga;let n=0;for(let i=G.length-1;i>=0&&(G[i].gf>G[i].ga)===w;i--)n++;return{w,n}}
function pageFX(doc){const F={};try{
 const sec=id=>{const h=doc.getElementById(id);return h?h.closest('section'):null};
 const cards=id=>{const s=sec(id);return s?[...s.querySelectorAll('.mq-card')].slice(0,2):[]};
 F.gk=cards('mq-gk').map(c=>[...c.querySelectorAll('tbody tr')].map(tr=>{const td=tr.querySelectorAll('td');if(td.length<3)return null;const n0=td[0].childNodes[0];return{n:(n0?n0.textContent:td[0].textContent).trim(),gp:nm2(td[1].textContent),sv:nm2(td[2].textContent)}}).filter(Boolean));
 F.hot=cards('mq-hot').map(c=>[...c.querySelectorAll('tbody tr')].map(tr=>{const td=[...tr.querySelectorAll('td')].map(x=>x.textContent.trim());return td.length>=4?{n:td[0],g:nm2(td[1]),a:nm2(td[2]),p:nm2(td[3])}:null}).filter(Boolean));
 F.rest=cards('mq-rest').map(c=>[...c.querySelectorAll('.mq-tiles li')].map(li=>({v:((li.querySelector('b')||{}).textContent||'').trim(),l:((li.querySelector('span')||{}).textContent||'').trim(),s:((li.querySelector('small')||{}).textContent||'').trim()})));
 const ha=doc.querySelector('table.mq-ha');
 if(ha)ha.querySelectorAll('tbody tr').forEach(tr=>{const k=((tr.querySelector('th')||{}).textContent||'').trim();if(/^Тотал больше/.test(k)){F.ov=[...tr.querySelectorAll('td')].map(x=>nm2(x.textContent));F.ovl=k.replace(/^Тотал больше\s*/,'')}});
}catch(e){}return F}
const sh=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
function FX(m){const o=[],N=[m.hn,m.an],S=[m.h,m.a],E=N.map(esc),add=x=>o.push(x),TS=S.map(T);
 S.forEach((s,i)=>{const st=strk(s);
  if(st&&st.n>=3)add(st.w?{tone:'up',lab:'Серия',st:'Серия вечера',s,big:String(st.n),unit:plural(st.n,'победа','победы','побед')+' подряд',h:`${N[i]} — ${st.n} ${plural(st.n,'победа','победы','побед')} подряд`,t:`${E[i]} подходит к матчу с серией из <b>${st.n} ${plural(st.n,'победы','побед','побед')} подряд</b>.`,sc:40+(st.n-3)*10}
   :{tone:'down',lab:'Кризис',st:'Кризис вечера',s,big:String(st.n),unit:plural(st.n,'поражение','поражения','поражений')+' подряд',h:`${N[i]} — ${st.n} ${plural(st.n,'поражение','поражения','поражений')} подряд`,t:`${E[i]} подходит к матчу с серией из <b>${st.n} ${plural(st.n,'поражения','поражений','поражений')} подряд</b>.`,sc:34+(st.n-3)*8});
  else{const L=GM(s).slice(-10),w=L.filter(g=>g.gf>g.ga).length;
   if(L.length>=8&&w>=8)add({tone:'up',lab:'Форма',st:'Лучшая форма',s,big:`${w} из ${L.length}`,unit:'побед в последних матчах',h:`${N[i]}: ${w} побед в ${L.length} последних`,t:`${E[i]} побеждает в <b>${w} из ${L.length}</b> последних матчей.`,sc:30+(w-7)*6});
   else if(L.length>=8&&w<=2)add({tone:'down',lab:'Спад',st:'Кризис вечера',s,big:`${w} из ${L.length}`,unit:'побед в последних матчах',h:`${N[i]}: всего ${w} ${plural(w,'победа','победы','побед')} в ${L.length}`,t:`У команды ${E[i]} всего <b>${w} ${plural(w,'победа','победы','побед')} в ${L.length}</b> последних матчах.`,sc:28})}});
 const hr=TS[0].tr&&TS[0].tr.home,ar=TS[1].tr&&TS[1].tr.away;
 if(hr&&hr[0]+hr[1]>=8&&hr[0]/(hr[0]+hr[1])>=.65){const n=hr[0]+hr[1];add({tone:'up',lab:'Крепость',st:'Крепость',s:S[0],big:`${hr[0]} из ${n}`,unit:'побед дома',h:`${N[0]} дома: ${hr[0]} побед из ${n}`,t:`Дома ${E[0]} выигрывает <b>${hr[0]} ${plural(hr[0],'матч','матча','матчей')} из ${n}</b>.`,sc:30+(hr[0]/n-.65)*80})}
 if(ar&&ar[0]+ar[1]>=6){const n=ar[0]+ar[1],r=ar[0]/n;
  if(r>=.6)add({tone:'up',lab:'На выезде',st:'Сильный выезд',s:S[1],big:`${ar[0]} из ${n}`,unit:'побед в гостях',h:`${N[1]} в гостях: ${ar[0]} побед из ${n}`,t:`В гостях ${E[1]} выигрывает <b>${ar[0]} ${plural(ar[0],'матч','матча','матчей')} из ${n}</b>.`,sc:30+(r-.6)*80});
  else if(r<=.3)add({tone:'down',lab:'Слабый выезд',st:'Слабый выезд',s:S[1],big:`${ar[0]} из ${n}`,unit:'побед в гостях',h:`${N[1]} в гостях: ${ar[0]} из ${n}`,t:`В гостях у команды ${E[1]} всего <b>${ar[0]} ${plural(ar[0],'победа','победы','побед')} в ${n}</b> матчах.`,sc:28+(.3-r)*60})}
 const pl=TS.map(t=>+t.place||0);
 if(pl[0]&&pl[1]&&TS[0].conf===TS[1].conf){
  if(Math.max(...pl)<=4)add({tone:'gold',lab:'Лидеры',st:'Встреча лидеров',s:null,big:`${pl[0]}-е и ${pl[1]}-е`,unit:'места в конференции',h:'Встречаются команды из первой четвёрки',t:`Встреча лидеров: ${E[0]} — <b>${pl[0]}-е место</b>, ${E[1]} — <b>${pl[1]}-е</b> (${esc(TS[0].conf)}).`,sc:38+(4-Math.max(...pl))*4});
  else if(Math.abs(pl[0]-pl[1])>=10){const b=pl[0]<pl[1]?0:1;add({tone:'ice',lab:'Лидер и аутсайдер',st:'Лидер против аутсайдера',s:S[b],big:`${pl[b]} vs ${pl[1-b]}`,unit:'места в таблице',h:`${pl[b]}-е место против ${pl[1-b]}-го`,t:`${E[b]} — <b>${pl[b]}-е место</b> в конференции, ${E[1-b]} — только <b>${pl[1-b]}-е</b>.`,sc:27+Math.abs(pl[0]-pl[1])/2})}}
 const p=m.pk;
 if(m.val){const fl=p.p-p.d;add({tone:'gold',lab:'Модель выше линии',st:'Модель выше линии',s:p.s,big:`+${P(p.d)}`,unit:'п.п. против линии',h:`${p.n}: модель ${P(p.p)} % против ${P(fl)} % у линии`,t:`Модель даёт победу ${esc(p.n)} в основное время <b>${P(p.p)} %</b>, у букмекеров — ${P(fl)} %.`,sc:52+P(p.d)*3})}
 if(m.w&&Math.abs(m.w[0]-m.w[1])<.06)add({tone:'ice',lab:'Равный матч',st:'Самый равный матч',s:null,big:`${P(m.w[0])}:${P(m.w[1])}`,unit:'шансы по модели',h:`Почти 50 на 50: ${P(m.w[0])} % на ${P(m.w[1])} %`,t:`Модель не видит явного фаворита: <b>${P(m.w[0])} % на ${P(m.w[1])} %</b> с учётом овертайма.`,sc:30+(.06-Math.abs(m.w[0]-m.w[1]))*100});
 if(p&&p.w>=.64)add({tone:'gold',lab:'Фаворит',st:'Главный фаворит',s:p.s,big:`${P(p.w)} %`,unit:'шанс на победу',h:`${p.n} — ${P(p.w)} % на победу`,t:`${esc(p.n)} — явный фаворит: <b>${P(p.w)} % на победу</b> по модели с учётом овертайма.`,sc:30+(p.w-.64)*120});
 const x=xg(m);
 if(x!=null&&x>=6.6)add({tone:'ice',lab:'Много шайб',st:'Больше всего шайб',s:null,big:f(x),unit:'шайбы ждёт модель',h:`Модель ждёт ${f(x)} шайбы`,t:`Модель ждёт <b>${f(x)} шайбы</b> на двоих — один из самых результативных матчей вечера.`,sc:27+(x-6.6)*15});
 else if(x!=null&&x<=5.3)add({tone:'ice',lab:'Мало шайб',st:'Самый закрытый',s:null,big:f(x),unit:'шайбы ждёт модель',h:`Модель ждёт всего ${f(x)} шайбы`,t:`Модель ждёт закрытый матч: <b>${f(x)} шайбы</b> на двоих.`,sc:24+(5.3-x)*15});
 const F=FXP[m.key];
 if(F){(F.hot||[]).forEach((L,i)=>{const h=(L||[]).slice().sort((a,b)=>b.p-a.p)[0];if(!h||h.p<7)return;
   add({tone:'gold',lab:'В ударе',st:'Игрок вечера',s:S[i],big:String(h.p),unit:plural(h.p,'очко','очка','очков')+' за 5 матчей',h:`${h.n} — ${h.p} ${plural(h.p,'очко','очка','очков')} за 5 матчей`,t:`${esc(h.n)} (${E[i]}) набрал <b>${h.p} ${plural(h.p,'очко','очка','очков')}</b> (${h.g}+${h.a}) за 5 последних матчей.`,sc:30+(h.p-7)*6})});
  (F.gk||[]).forEach((L,i)=>{const g=(L||[]).filter(x=>x.gp>=10&&x.sv!=null).sort((a,b)=>b.gp-a.gp)[0];if(!g||g.sv<92)return;
   add({tone:'gold',lab:'Вратарь',st:'Вратарь вечера',s:S[i],big:f(g.sv)+' %',unit:'отражённых бросков',h:`${g.n} отражает ${f(g.sv)} % бросков`,t:`${esc(g.n)} (${E[i]}) отражает <b>${f(g.sv)} % бросков</b> за сезон.`,sc:30+(g.sv-92)*20})});
  const R=F.rest||[],km=(R[1]||[]).find(t=>/км/.test(t.l)),k=km?nm2(km.v):0;
  if(k>=1500){const tz=/разница во времени\s*(.+)/.exec(km.s||'');add({tone:'ice',lab:'Дорога',st:'Дальняя дорога',s:S[1],big:sh(k),unit:'км перелёта у гостей',h:`${N[1]} — ${sh(k)} км перелёта`,t:`${E[1]} — <b>${sh(k)} км перелёта</b>${tz?', разница во времени '+esc(tz[1]):''} перед этим матчем.`,sc:26+k/220+(tz?4:0)})}
  R.forEach((L,i)=>{const b=(L||[]).find(t=>/за 7 дней/.test(t.l)),n=b?nm2(b.v):0;if(n>=4)add({tone:'down',lab:'График',st:'Плотный график',s:S[i],big:String(n),unit:'матча за 7 дней',h:`${N[i]}: ${n}-й матч за 7 дней`,t:`${E[i]} проводит <b>${n}-й матч за 7 дней</b> — усталость может сказаться.`,sc:25+(n-4)*5})});
  const rs=R.map(L=>(L||[]).find(t=>/отдых/.test(t.l))),rv=rs.map(t=>t?nm2(t.v):null);
  if(rv[0]!=null&&rv[1]!=null){const b2b=[0,1].filter(i=>rv[i]===0);
   if(b2b.length===1){const i=b2b[0];add({tone:'down',lab:'Без отдыха',st:'Без отдыха',s:S[i],big:'0',unit:'дней отдыха',h:`${N[i]} играет второй день подряд`,t:`${E[i]} играет <b>второй день подряд</b>, у соперника — ${rv[1-i]} ${esc(rs[1-i].l)}.`,sc:36})}
   else add({tone:'ice',lab:'Отдых',st:'Отдых',s:rv[0]>rv[1]?S[0]:rv[1]>rv[0]?S[1]:null,big:`${rv[0]}:${rv[1]}`,unit:'дней отдыха',h:`Отдых: ${rv[0]} и ${rv[1]}`,t:`Отдых перед матчем: ${E[0]} — <b>${rv[0]} ${esc(rs[0].l)}</b>, ${E[1]} — <b>${rv[1]} ${esc(rs[1].l)}</b>.`,sc:rv[0]===rv[1]?12:22+Math.abs(rv[0]-rv[1])*5})}
  if(F.ov&&F.ov[0]!=null&&F.ov[1]!=null&&Math.min(F.ov[0],F.ov[1])>=70)add({tone:'ice',lab:'Тотал',st:'Результативная пара',s:null,big:`${Math.round((F.ov[0]+F.ov[1])/2)} %`,unit:`матчей с тоталом больше ${F.ovl}`,h:`Больше ${F.ovl}: ${F.ov[0]} % и ${F.ov[1]} %`,t:`Больше ${esc(F.ovl)} шайб — в <b>${F.ov[0]} %</b> домашних матчей хозяев и в <b>${F.ov[1]} %</b> выездных у гостей.`,sc:26+(Math.min(F.ov[0],F.ov[1])-70)/2})}
 if(!o.length&&p)add({tone:'ice',lab:'Модель',st:'Расчёт модели',s:p.s,big:`${P(p.w)} %`,unit:'шанс на победу',h:`${p.n}: ${P(p.w)} % на победу`,t:`Модель отдаёт небольшое преимущество: <b>${esc(p.n)} — ${P(p.w)} %</b> на победу.`,sc:1});
 if(!o.length)add({tone:'ice',lab:'Матч',st:'Матч дня',s:null,big:hm(m),unit:'МСК',h:`${N[0]} — ${N[1]}`,t:'Форма, вратари и расчёт модели — в разборе матча.',sc:0});
 return o.sort((a,b)=>b.sc-a.sc)}
const fxAll=()=>D.forEach(m=>{m.F=FX(m)});fxAll();
/* главное за вечер: самые сильные факты, по возможности про разные матчи и разного рода */
function night4(n=4){const all=[];D.forEach(m=>m.F.forEach(x=>all.push({m,x})));all.sort((a,b)=>b.x.sc-a.x.sc);const out=[],um=new Set(),us=new Set();
 all.forEach(c=>{if(out.length<n&&!um.has(c.m.key)&&!us.has(c.x.st)){out.push(c);um.add(c.m.key);us.add(c.x.st)}});all.forEach(c=>{if(out.length<n&&!out.includes(c)&&!us.has(c.x.st)){out.push(c);us.add(c.x.st)}});return out}
const TONE={up:'#36d07c',down:'#ff5d61',gold:'#f5c84c',ice:'#8fc4ff'};
const fem=x=>x.s?`<span class="h8-fx-em" aria-hidden="true">${QL(x.s)}</span>`:'';
const fpk=m=>{const p=m.pk;return p?`<span class="h8-fx-pk">${img(p.s,0)}<span>Модель: <b>${esc(p.lab)} ${esc(p.n)}</b>${p.k?` · ${f(p.k,2)}`:''}</span></span>`:''};
const fvs=m=>`<span class="h8-fx-vs"><i aria-hidden="true">${QL(m.h)}</i><b>${esc(m.hn)}</b><small>—</small><b>${esc(m.an)}</b><i aria-hidden="true">${QL(m.a)}</i></span>`;
const ftm=m=>`<span class="h8-fx-tm">${LGN[m.lg]} · <time>${night(m)?'ночь ':''}${esc(hm(m))}</time> МСК · ${qcd(m)}</span>`;

/* 16. Заголовки — каждый матч продаёт себя одной фразой */
function v16(){const L=D.slice().sort((a,b)=>b.F[0].sc-a.F[0].sc)[0],list=[L,...D.filter(m=>m!==L)];
 const c=(m,i)=>{const a=m.F[0],b=m.F[1];return `<a class="h8-hl${i===0?' h8-hl-big':''}" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]};--tc:${TONE[a.tone]}">${a.s?`<span class="h8-hl-bg" aria-hidden="true">${QL(a.s)}</span>`:''}
  <span class="h8-hl-top"><span class="h8-hl-lab">${esc(a.lab)}</span>${ftm(m)}</span>
  <span class="h8-hl-h">${esc(a.h)}</span><span class="h8-hl-t">${a.t}</span>
  ${m.F.slice(1,i===0?4:2).map(b=>`<span class="h8-hl-2"><em style="--tc:${TONE[b.tone]}">${esc(b.lab)}</em>${b.t}</span>`).join('')}
  <span class="h8-hl-f">${fvs(m)}${fpk(m)}</span></a>`};
 return qhead('Главное о каждом матче — одной фразой. Самый яркий — первым.')+`<div class="h8-hls">${list.map(c).join('')}</div></div>`}

/* 17. Цифра матча — у каждого матча своё главное число (светлый) */
function v17(){const c=m=>{const a=m.F[0];return `<a class="h8-nm" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]};--tc:${a.tone==='up'?'#0f9d58':a.tone==='down'?'#d93036':a.tone==='gold'?'#b8860b':'#1f5fbf'}">
  <span class="h8-nm-top"><span class="h8-nm-lab">${esc(a.lab)}</span>${ftm(m)}</span>
  <span class="h8-nm-big">${fem(a)}<b>${esc(a.big)}</b></span><span class="h8-nm-u">${esc(a.unit)}</span>
  <span class="h8-nm-t">${a.t}</span>
  ${m.F[1]?`<span class="h8-nm-more">ещё: ${m.F.slice(1,3).map(x=>`<em>${esc(x.h)}</em>`).join('')}</span>`:''}
  <span class="h8-nm-f">${fvs(m)}${fpk(m)}</span></a>`};
 return `<div class="h8-w"><header class="h8-hd17"><div><p class="h8-kick">${DATE} · ${wd}${isToday?' · сегодня':''} · ${SUM}</p><h1 class="h8-h1" id="hs-h1">Хоккей сегодня <em>в цифрах</em></h1><p class="h8-lead">У каждого матча — одно главное число. Нажмите на карточку, чтобы открыть разбор.</p></div>${STAT}</header>
 <div class="h8-nms">${D.map(c).join('')}</div></div>`}

/* 18. Чат — JARVIS рассказывает о вечере сообщениями */
function v18(){const N4=night4(4);
 const msg=m=>`<div class="h8-ch-g" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <a class="h8-ch-card" href="${href(m)}"><span class="h8-ch-l" aria-hidden="true">${QL(m.h)}${QL(m.a)}</span><span class="h8-ch-n"><b>${esc(m.hn)} — ${esc(m.an)}</b>${ftm(m)}</span>${qbar(m)}</a>
  ${m.F.slice(0,2).map(x=>`<p class="h8-ch-b"><em style="--tc:${TONE[x.tone]}">${esc(x.lab)}</em>${x.t}</p>`).join('')}
  ${m.pk?`<p class="h8-ch-b h8-ch-pk">${img(m.pk.s,0)}<span>Модель: <b>${esc(m.pk.lab)} ${esc(m.pk.n)}</b> — ${P(m.pk.w)} % на победу${m.pk.k?`, кэф ${f(m.pk.k,2)}`:''}</span><a href="${href(m)}">Разбор →</a></p>`:''}</div>`;
 return `<div class="h8-w h8-chw"><div class="h8-ch"><header class="h8-ch-hd"><span class="h8-ch-av">J</span><span><b>JARVIS</b><small>хоккей · ${DATE}${isToday?', сегодня':''}</small></span><span class="h8-ch-on">в сети</span></header>
  <div class="h8-ch-feed"><p class="h8-ch-day">${DATE}</p><p class="h8-ch-b h8-ch-hi">Сегодня <b>${esc(SUM)}</b>, первая шайба <b>${esc(FIRST)}</b>. Коротко о каждом — что важно знать перед ставкой 👇</p>
  ${D.map(msg).join('')}<p class="h8-ch-typing"><i></i><i></i><i></i> JARVIS считает вечер…</p></div></div>
  <aside class="h8-ch-side"><h1 class="h8-h1" id="hs-h1">Хоккей <em>сегодня</em></h1><p class="h8-lead">Главное о вечере — в одной переписке.</p>
  <p class="h8-kick">Главное за вечер</p>${N4.map(({m,x})=>`<a class="h8-ch-pin" href="${href(m)}" style="--tc:${TONE[x.tone]}"><small>${esc(x.st)}</small><b>${esc(x.h)}</b><span>${esc(m.hn)} — ${esc(m.an)} · ${esc(hm(m))}</span></a>`).join('')}${STAT}</aside></div>`}

/* 19. Сторис — кружки матчей, история из фактов листается сама */
let stI=null,stJ=0,stT=null;
function storyHTML(m){const fx=m.F.slice(0,3);const segs=fx.length+(m.pk?1:0);return `<div class="h8-st-card" style="--ch:${m.C[0]};--ca:${m.C[1]}" data-n="${segs}">
  <span class="h8-st-bars">${Array.from({length:segs},(_,j)=>`<i class="${j<stJ?'h8-done':j===stJ?'h8-cur':''}"><b></b></i>`).join('')}</span>
  <span class="h8-st-hd"><span class="h8-st-ls" aria-hidden="true">${QL(m.h)}${QL(m.a)}</span><span><b>${esc(m.hn)} — ${esc(m.an)}</b>${ftm(m)}</span></span>
  <span class="h8-st-art" aria-hidden="true"><i>${QL(m.h)}</i><i>${QL(m.a)}</i></span>
  ${fx.map((x,j)=>`<span class="h8-st-sl${j===stJ?' h8-on':''}" style="--tc:${TONE[x.tone]}"><em>${esc(x.lab)}</em><b>${esc(x.big)}</b><small>${esc(x.unit)}</small><span>${x.t}</span></span>`).join('')}
  ${m.pk?`<span class="h8-st-sl${fx.length===stJ?' h8-on':''}" style="--tc:#f5c84c"><em>Выбор модели</em><b>${P(m.pk.w)} %</b><small>${esc(m.pk.lab)} ${esc(m.pk.n)}${m.pk.k?' · кэф '+f(m.pk.k,2):''}</small><span>Шанс на победу с учётом овертайма. Полный расчёт — в разборе.</span></span>`:''}
  <button type="button" class="h8-st-tap h8-st-prev" aria-label="Назад"></button><button type="button" class="h8-st-tap h8-st-next" aria-label="Дальше"></button>
  <a class="h8-st-go" href="${href(m)}">Открыть разбор →</a></div>`}
function v19(){if(stI==null)stI=Math.max(0,D.indexOf(lead.m));const N4=night4(4);
 return qhead('Нажмите на кружок — история матча из фактов листается сама.')+`<div class="h8-st-rings" role="tablist">${D.map((m,i)=>`<button type="button" class="h8-st-ring${i===stI?' h8-on':''}" data-i="${i}" style="--ch:${m.C[0]};--ca:${m.C[1]}"><span>${QL(m.h)}${QL(m.a)}</span><small>${esc(hm(m))}</small></button>`).join('')}</div>
 <div class="h8-st"><div class="h8-st-stage">${storyHTML(D[stI])}</div>
 <div class="h8-st-side"><p class="h8-kick">Главное за вечер</p>${N4.map(({m,x})=>`<button type="button" class="h8-st-pin" data-i="${D.indexOf(m)}" style="--tc:${TONE[x.tone]}">${fem(x)||`<span class="h8-fx-em" aria-hidden="true">${QL(m.h)}</span>`}<span><small>${esc(x.st)}</small><b>${esc(x.h)}</b><span>${esc(m.hn)} — ${esc(m.an)} · ${esc(hm(m))}</span></span></button>`).join('')}<p class="h8-kick h8-st-k2">Все матчи вечера</p><div class="h8-st-all">${D.map((m,i)=>`<button type="button" class="h8-st-pin h8-st-row" data-i="${i}" style="--tc:${TONE[m.F[0].tone]}"><time>${esc(hm(m))}</time><span class="h8-st-rl" aria-hidden="true">${QL(m.h)}${QL(m.a)}</span><span><small>${esc(m.F[0].lab)}</small><b>${esc(m.F[0].h)}</b></span></button>`).join('')}</div></div></div></div>`}

/* 20. Досье — каждый матч и три факта «почему смотреть» в одну строку */
function v20(){const N4=night4(4);
 const row=m=>`<a class="h8-ds" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}">
  <span class="h8-ds-t"><time>${esc(hm(m))}</time><small>${LGN[m.lg]}${night(m)?' · ночь':''}</small></span>
  <span class="h8-ds-m"><span class="h8-ds-l" aria-hidden="true">${QL(m.h)}${QL(m.a)}</span><span><b>${esc(m.hn)}</b><b>${esc(m.an)}</b></span></span>
  <span class="h8-ds-f">${m.F.slice(0,3).map(x=>`<span class="h8-ds-x" style="--tc:${TONE[x.tone]}"><em>${esc(x.lab)}</em><span>${x.t}</span></span>`).join('')}</span>
  <span class="h8-ds-p">${m.pk?`<small>Модель</small><b>${img(m.pk.s,0)}${esc(m.pk.lab)}</b><span>${P(m.pk.w)} %${m.pk.k?' · '+f(m.pk.k,2):''}</span>`:'<small>Модель позже</small>'}</span></a>`;
 return qhead('Три факта о каждом матче — выберите, что вам ближе.')+`<div class="h8-ds-top">${N4.map(({m,x})=>`<a class="h8-ds-st" href="${href(m)}" style="--tc:${TONE[x.tone]};--ch:${m.C[0]}">${x.s?`<span class="h8-ds-stbg" aria-hidden="true">${QL(x.s)}</span>`:''}<small>${esc(x.st)}</small><b>${esc(x.h)}</b><span>${fvs(m)}</span></a>`).join('')}</div>
 <div class="h8-dss">${D.map(row).join('')}</div></div>`}


/* ═════ 21. Звёзды — формат с фото игроков (по образцу VSM, 12.12): ?v=21&p=a…e ═════
   Лучший бомбардир каждой команды: фото hockey/data/ph (НХЛ) и kph (КХЛ), цифры сезона из hockey/data/plite_<лига>.json. */
const ABR=s=>s==='dallas'?'DAL':s==='minnesota'?'MIN':/^nhl_/.test(s)?s.slice(4).toUpperCase():s;
const PL={};let plState=0,plSeason='';
function loadPL(){if(plState)return Promise.resolve();plState=1;const hd=fetch(HDB+'index.json').then(r=>r.ok?r.json():[]).then(a=>{HD=new Set(a)}).catch(()=>{});return Promise.all([hd,...[...new Set(D.map(m=>m.lg))].map(l=>fetch('/hockey/data/plite_'+l+'.json').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;plSeason=j.season||plSeason;
 (j.players||[]).forEach(p=>{if(!p.img||!p.log||!p.log.length)return;const k=l+'|'+p.t;(PL[k]=PL[k]||[]).push(p)})}).catch(()=>{}))]).then(()=>{plState=2})}
/* чёткие фото (Real-ESRGAN, 840 px) для лучших бомбардиров — список в phhd/index.json; нет в списке — обычное фото */
const HDB=window.JV_HS_HD||'/draft/hockey-today/phhd/';let HD=new Set();
const phSrc=p=>{const m=/teamplayers_db\/(\d+)\/(\d+)\.jpg/.exec(p.img||''),k=m?`kph/${m[1]}_${m[2]}.webp`:String(p.img||'').replace('/hockey/data/ph/','');return HD.has(k)?HDB+k:m?`/hockey/data/${k}`:p.img};
function star(m,i){const L=PL[m.lg+'|'+ABR(i?m.a:m.h)];if(!L)return null;
 return L.map(p=>{let g=0,a=0,p5=0;p.log.forEach(x=>{g+=x[3]||0;a+=x[4]||0});p.log.slice(-5).forEach(x=>{p5+=(x[3]||0)+(x[4]||0)});return{p,gp:p.log.length,g,a,pts:g+a,p5}}).sort((x,y)=>y.pts-x.pts||y.g-x.g)[0]||null}
const P21={a:'Как на образце',b:'Крупно',c:'С фактами',d:'Светлая',e:'Дуэль'};
let pv21=(new URLSearchParams(location.search).get('p')||'a').toLowerCase();if(!P21[pv21]||window.JV_HS_PROD)pv21='a';
let s21=null,init21=null;
function pl21(m,i){const x=star(m,i),tn=i?m.an:m.hn,s=i?m.a:m.h;
 const ph=x?`<img class="h8-s21-img" src="${esc(phSrc(x.p))}" alt="${esc(x.p.n)}" onerror="this.outerHTML='<img class=&quot;h8-s21-img h8-s21-emb&quot; src=&quot;${EMB(s)}&quot; alt=&quot;&quot;>'">`:`<img class="h8-s21-img h8-s21-emb" src="${EMB(s)}" alt="">`;
 return `<div class="h8-s21-p h8-s21-p${i}" style="--c:${m.C[i]}"><span class="h8-s21-ph">${ph}</span><span class="h8-s21-pl"><small>${esc(tn)}</small>
  ${x?`<b>${esc(x.p.n)}</b><span class="h8-s21-st"><b>${x.gp}</b><i>и</i> <b>${x.g}</b><i>г</i> <b>${x.a}</b><i>п</i> <b class="h8-s21-o">${x.pts}</b><i>о</i></span>`:`<b>${plState<2?'…':'—'}</b><span class="h8-s21-st"><i>${plState<2?'загружаем игроков':'нет данных игроков'}</i></span>`}</span></div>`}
function fx21(m){const out=m.F.slice();[0,1].forEach(i=>{const x=star(m,i);if(x&&x.p5>=5&&!out.some(f=>f.lab==='В ударе'&&f.s===(i?m.a:m.h)))out.push({tone:'gold',lab:'В ударе',st:'Игрок вечера',s:i?m.a:m.h,h:`${x.p.n} — ${x.p5} ${plural(x.p5,'очко','очка','очков')} за 5 матчей`,t:`${esc(x.p.n)} (${esc(i?m.an:m.hn)}) набрал <b>${x.p5} ${plural(x.p5,'очко','очка','очков')}</b> за 5 последних матчей.`,sc:30+(x.p5-5)*5})});return out.sort((a,b)=>b.sc-a.sc)}
const MODELF=/^(Модель выше линии|Равный матч|Фаворит|Много шайб|Мало шайб|Модель|Матч)$/;
function card21(m){const md=m.md,F0=fx21(m),FT=F0.filter(x=>!MODELF.test(x.lab)),F=FT.length?FT:F0,nf=pv21==='c'?3:1;
 const bar=md?`<span class="h8-s21-bar"><i style="flex:${md.p1}"></i><i style="flex:${md.x}"></i><i style="flex:${md.p2}"></i></span><span class="h8-s21-bl"><span>П1 <b>${P(md.p1)}%</b></span><span>Ничья <b>${P(md.x)}%</b></span><span>П2 <b>${P(md.p2)}%</b></span></span>`:'<span class="h8-s21-bl"><span>Расчёт модели появится ближе к матчу</span></span>';
 return `<div class="h8-s21-card"><span class="h8-s21-ch"><b>Расчёт модели</b><span><button type="button" data-d="-1" aria-label="Предыдущий матч">‹</button><button type="button" class="h8-s21-pz" data-pz="1" aria-label="Остановить автопереключение" title="Остановить автопереключение"><i></i></button><button type="button" data-d="1" aria-label="Следующий матч">›</button></span></span><span class="h8-s21-prog" aria-hidden="true"><i></i></span>
  <a class="h8-s21-vs" href="${href(m)}"><span><i>${QL(m.h)}</i><b>${esc(m.hn)}</b></span><span class="h8-s21-tm"><time>${esc(hm(m))}</time><small>${dd} ${MON[mo-1].slice(0,3)} · МСК</small>${qcd(m)}</span><span><i>${QL(m.a)}</i><b>${esc(m.an)}</b></span></a>
  ${bar}
  <span class="h8-s21-fx"><small class="h8-s21-fxh">Главное о матче</small>${F.slice(0,nf).map(x=>`<span style="--tc:${TONE[x.tone]}"><em>${esc(x.lab)}</em>${x.t}</span>`).join('')}</span>
  ${m.pk&&m.pk.k?`<a class="h8-s21-go" href="${href(m)}">Разбор матча <span>${esc(m.pk.lab)} · ${f(m.pk.k,2)}</span></a>`:`<a class="h8-s21-go" href="${href(m)}">Разбор матча</a>`}</div>`}
function stage21(m){if(L22)return `<div class="h8-s21-r h8-s22-r">${card21(m)}</div>`;return `<div class="h8-s21-c" style="--ch:${m.C[0]};--ca:${m.C[1]}">${pv21==='e'?'<span class="h8-s21-vsb" aria-hidden="true">VS</span>':''}<div class="h8-s21-phs">${pl21(m,0)}${pl21(m,1)}</div><p class="h8-s21-cap">${LGN[m.lg]} ${esc(plSeason||'сезон')} · Игры / Голы / Передачи / Очки</p></div><div class="h8-s21-r">${card21(m)}</div>`}
const strip21=()=>`<div class="h8-s21-strip" aria-label="Матчи дня"><div class="h8-s21-trk">${D.map((m,i)=>`<button type="button" class="h8-s21-sc${i===s21?' h8-on':''}" data-i="${i}"><span class="h8-s21-sch"><small>${LGN[m.lg]}</small><time>${night(m)?'ночь ':''}${esc(hm(m))}${night(m)?'':' МСК'}</time></span><span class="h8-s21-sct"><i>${QL(m.h)}</i>${esc(m.hn)}</span><span class="h8-s21-sct"><i>${QL(m.a)}</i>${esc(m.an)}</span></button>`).join('')}</div></div>`;
/* ═════ 23. Расписание — все матчи дня столбиком, у каждого шансы модели и одна короткая приписка (VSM 12.12) ═════ */
function v23(){root.classList.add('h8-v21');
 const note=m=>{const F0=m.F||[],FT=F0.filter(x=>!MODELF.test(x.lab)),x=(FT.length?FT:F0)[0];return x?`<span class="h8-s23-n" style="--tc:${TONE[x.tone]}"><em>${esc(x.lab)}</em>${esc(x.h)}</span>`:'<span class="h8-s23-n"></span>'};
 const ch=m=>{const md=m.md;if(!md)return '<span class="h8-s23-p"><small>расчёт позже</small></span>';const mx=Math.max(md.p1,md.x,md.p2);
  return `<span class="h8-s23-p"><span class="h8-s23-pb"><i style="flex:${md.p1}"></i><i style="flex:${md.x}"></i><i style="flex:${md.p2}"></i></span><span class="h8-s23-pn"><b${md.p1===mx?' class="h8-hi"':''}>${P(md.p1)}</b><b${md.x===mx?' class="h8-hi"':''}>${P(md.x)}</b><b${md.p2===mx?' class="h8-hi"':''}>${P(md.p2)}</b></span></span>`};
 const row=m=>`<a class="h8-s23-r" href="${href(m)}" style="--ch:${m.C[0]};--ca:${m.C[1]}"><span class="h8-s23-t"><time>${esc(hm(m))}</time><small>${LGN[m.lg]}</small></span>
  <span class="h8-s23-m"><span><i>${QL(m.h)}</i><b>${esc(m.hn)}</b></span><span class="h8-s23-d">—</span><span><i>${QL(m.a)}</i><b>${esc(m.an)}</b></span></span>${ch(m)}${note(m)}<span class="h8-s23-go" aria-hidden="true">→</span></a>`;
 const ev=D.filter(m=>!night(m)),ng=D.filter(night);
 const grp=(t,L)=>L.length?`<p class="h8-s23-g"><span>${t}</span><small>${L.length} ${plural(L.length,'матч','матча','матчей')}</small></p>${L.map(row).join('')}`:'';
 return `<div class="h8-w h8-s23"><div class="h8-s21-l"><p class="h8-kick">${dd} ${MON[mo-1]} · ${lgs.map(l=>LGN[l]).join(' и ')}</p><h1 class="h8-h1" id="hs-h1">Хоккей <em>сегодня</em></h1>
  <p class="h8-s23-lead">Все матчи дня, шансы по модели и главное о каждом. Нажмите на матч — откроется разбор.</p>
  <a class="h8-s21-all" href="${location.pathname}#matches">Все матчи и коэффициенты <span aria-hidden="true">↓</span></a><a class="h8-s21-stat" href="/hockey/stats/"><b data-h8s="pct"></b> прогнозов зашло <span aria-hidden="true">↗</span></a></div>
  <div class="h8-s23-list"><p class="h8-s23-hd"><span>Время</span><span>Матч</span><span>П1 · Х · П2, %</span><span>Главное</span></p>${grp('Вечер, МСК',ev)}${grp('Ночь, МСК',ng)}</div></div>`}
/* подробнее о матче — полоса под сценой (ПК: экран на всю высоту) */
function more21(m){const S=[m.h,m.a],TS=S.map(T),N=[m.hn,m.an];
 const st=t=>{const g=+t.gp||0;return{pl:+t.place||null,pts:t.pts!=null?+t.pts:null,gf:g?t.gf/g:null,ga:g?t.ga/g:null}},a=st(TS[0]),b=st(TS[1]);
 const R=[],row=(lab,x,y,fm,inv)=>{if(x==null||y==null||isNaN(x)||isNaN(y))return;let p=x+y?(inv?y/(x+y):x/(x+y)):.5;const bx=inv?x<y:x>y,by=inv?y<x:y>x;
  R.push(`<div class="h8-s21-cr"><b${bx?' class="h8-hi"':''}>${fm(x)}</b><span>${lab}</span><b${by?' class="h8-hi"':''}>${fm(y)}</b><span class="h8-s21-cb"><i style="flex:${p.toFixed(3)}"></i><i style="flex:${(1-p).toFixed(3)}"></i></span></div>`)};
 row('Место в конференции',a.pl,b.pl,v=>v+'-е',1);
 if(!L22)row('Очки',a.pts,b.pts,v=>v);
 row('Забивает за игру',a.gf,b.gf,v=>f(v,1));
 row('Пропускает за игру',a.ga,b.ga,v=>f(v,1),1);
 const hr=TS[0].tr&&TS[0].tr.home,ar=TS[1].tr&&TS[1].tr.away;
 if(!L22&&hr&&ar&&hr[0]+hr[1]&&ar[0]+ar[1])row('Побед: хозяева дома, гости в гостях',hr[0]/(hr[0]+hr[1]),ar[0]/(ar[0]+ar[1]),v=>P(v)+' %');
 if(m.md&&m.md.lam)row('Ожидаемые шайбы по модели',m.md.lam[0],m.md.lam[1],v=>f(v,1));
 const fr=i=>{const G=GM(S[i]).slice(-5),w=G.filter(g=>g.gf>g.ga).length;return `<div class="h8-s21-fr"><span class="h8-s21-frl"><i>${QL(S[i])}</i><b>${esc(N[i])}</b><small>${w} из ${G.length}</small></span><span class="h8-s21-frg">${G.map(g=>{const d=/^\d{4}-(\d\d)-(\d\d)/.exec(g.d||'');return `<span class="${g.gf>g.ga?'h8-fw':'h8-fl'}" title="${d?+d[2]+'.'+d[1]+' · ':''}${g.h?'дома':'в гостях'} · ${esc((window.JV_TEAMS&&JV_TEAMS.names&&JV_TEAMS.names[g.o])||(T(g.o).name)||'')}"><i>${QL(g.o)}</i><span><b>${g.gf}:${g.ga}${g.x?`<sup>${esc(g.x)}</sup>`:''}</b><small>${d?+d[2]+'.'+d[1]:''}</small></span></span>`}).join('')}</span></div>`};
 const F0=fx21(m),FT=F0.filter(x=>!MODELF.test(x.lab)),shown=(FT.length?FT:F0)[0],rest=F0.filter(x=>x!==shown);
 const RT=rest.filter(x=>!MODELF.test(x.lab)),FL=(RT.length?RT:rest).slice(0,3);
 const third=L22?`<div class="h8-s21-mb h8-s22-pl"><p class="h8-s21-mh"><span>Лучшие бомбардиры</span><small>${LGN[m.lg]} ${esc(plSeason||'')} · и / г / п / о</small></p><div class="h8-s21-phs">${pl21(m,0)}${pl21(m,1)}</div></div>`:null;
 return `<div class="h8-s21-mb h8-s21-cmp"><p class="h8-s21-mh"><span>Сравнение команд</span><small>сезон ${esc(plSeason||'')}</small></p>${R.join('')}</div>
 <div class="h8-s21-mb h8-s21-frm"><p class="h8-s21-mh"><span>Последние 5 матчей</span><small>соперник · счёт · дата</small></p>${fr(0)}${fr(1)}</div>
 ${third||`<div class="h8-s21-mb h8-s21-mf"><p class="h8-s21-mh"><span>Ещё о матче</span></p>${FL.map(x=>`<span class="h8-s21-mfx" style="--tc:${TONE[x.tone]}"><em>${esc(x.lab)}</em><span>${x.t}</span></span>`).join('')}<a class="h8-s21-mgo" href="${href(m)}">Полный разбор матча <span aria-hidden="true">→</span></a></div>`}`}
function v21(){if(s21==null)s21=Math.max(0,D.indexOf(lead.m));root.classList.add('h8-p21'+pv21);if(L22)root.classList.add('h8-v21','h8-s22');
 const sub=PROD||L22?'':`<nav class="h8-sub" aria-label="Варианты"><span>Варианты «Звёзд»</span>${Object.entries(P21).map(([k,n])=>`<a href="${location.pathname}?v=21&p=${k}" class="${k===pv21?'h8-on':''}"><b>${k.toUpperCase()}</b>${n}</a>`).join('')}</nav>`;
 return strip21()+sub+`<div class="h8-w h8-s21 h8-s21v-${pv21}"><div class="h8-s21-l"><p class="h8-kick">${dd} ${MON[mo-1]} · ${lgs.map(l=>LGN[l]).join(' и ')}</p><h1 class="h8-h1" id="hs-h1">Хоккей <em>сегодня</em></h1>
  <a class="h8-s21-all" href="${location.pathname}#matches">Все ${D.length} ${plural(D.length,'матч','матча','матчей')} <span aria-hidden="true">↓</span></a><a class="h8-s21-stat" href="/hockey/stats/"><b data-h8s="pct"></b> прогнозов зашло <span aria-hidden="true">↗</span></a></div>
  <div class="h8-s21-stage" data-i="${s21}">${stage21(D[s21])}</div></div><div class="h8-w h8-s21-more" style="--ch:${D[s21].C[0]};--ca:${D[s21].C[1]}">${more21(D[s21])}</div>`}

root.classList.add('h8','h8-v'+V);if(+V>=6)root.classList.add('h8-v1','h8-new');document.documentElement.classList.add('h8-on');
root.innerHTML=SW+({1:v1,2:v2,3:v3,4:v4,5:v5,6:v6,7:v7,8:v8,9:v9,10:v10,11:v11,12:v12,13:v13,14:v14,15:v15,16:v16,17:v17,18:v18,19:v19,20:v20,21:v21,22:v21,23:v23}[V])();
root.appendChild(keep);
if(stat){syncStat();new MutationObserver(syncStat).observe(stat,{subtree:true,childList:true,characterData:true})}
const tick=()=>root.querySelectorAll('.h8-cd[data-t]').forEach(e=>{const s=JV.left(e.dataset.t);e.textContent=s>0?JV.inMin(s):s>-3*3600?'идёт':'завершён'});setInterval(tick,1000);

/* афиша: стрелки листают ленту постеров */
const arw=root.querySelector('.h8-arw');if(arw){const sc=root.querySelector('.h8-posters');arw.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sc.scrollBy({left:+b.dataset.d*sc.clientWidth*.8,behavior:RM?'auto':'smooth'})})}
/* табло: буквы перелистываются при загрузке */
if(V==='3'&&!RM){const AB='АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789';root.querySelectorAll('.h8-fl i').forEach((el,k)=>{const c=el.dataset.c;if(c===' ')return;let n=3+Math.floor(Math.random()*5)+(k%12>>1);
 const go=()=>{if(--n<=0){el.textContent=c;el.classList.remove('h8-flip');return}el.textContent=AB[Math.random()*AB.length|0];el.classList.remove('h8-flip');void el.offsetWidth;el.classList.add('h8-flip');setTimeout(go,55)};setTimeout(go,120)})}
/* эфир: лента переключает большой матч */
if(V==='8'){const w=root.querySelector('.h8-tvw'),rail=root.querySelector('.h8-rail');rail.addEventListener('click',e=>{const b=e.target.closest('.h8-rc');if(!b)return;const i=+b.dataset.i;rail.querySelectorAll('.h8-rc').forEach(x=>x.classList.toggle('h8-on',x===b));
 const m=D[i];w.innerHTML=TVST(m);tick();if(!RM&&w.animate)w.animate([{opacity:.3,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.23,1,.32,1)'});if(innerWidth<900)w.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'})})}
/* полосы: наведение раскрывает; на телефоне первое нажатие раскрывает, второе открывает разбор */
if(V==='10'){const ss=[...root.querySelectorAll('.h8-sp')];const open=s=>ss.forEach(x=>x.classList.toggle('h8-open',x===s));
 ss.forEach(s=>{s.addEventListener('mouseenter',()=>open(s));s.addEventListener('focus',()=>open(s));s.addEventListener('click',e=>{if(!s.classList.contains('h8-open')){e.preventDefault();open(s)}})})}
/* подбор: кнопки меняют тройку */
if(V==='12'){const q=root.querySelector('.h8-pq'),r=root.querySelector('.h8-pr');q.addEventListener('click',e=>{const b=e.target.closest('.h8-pqb');if(!b)return;q.querySelectorAll('.h8-pqb').forEach(x=>x.classList.toggle('h8-on',x===b));r.innerHTML=pickHTML(b.dataset.k);tick();if(!RM&&r.animate)r.animate([{opacity:.2,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.23,1,.32,1)'})})}
/* карусель: позиция карточек по смещению от текущей */
if(V==='13'){const cf=root.querySelector('.h8-cf'),its=[...cf.querySelectorAll('.h8-cfi')],dots=[...root.querySelectorAll('.h8-cfd button')];let cur=+cf.dataset.i;
 const lay=()=>{const sm=innerWidth<640,dx=sm?190:300;its.forEach((el,i)=>{const o=i-cur,a=Math.abs(o);el.style.transform=`translateX(calc(-50% + ${o*dx}px)) perspective(1200px) rotateY(${-Math.sign(o)*Math.min(a,1)*38}deg) scale(${1-Math.min(a,3)*.12})`;el.style.zIndex=20-a;el.style.opacity=a>3?0:1-a*.12;el.classList.toggle('h8-cur',o===0);el.tabIndex=o===0?0:-1});dots.forEach((d,i)=>d.classList.toggle('h8-on',i===cur))};
 const go=i=>{cur=Math.max(0,Math.min(its.length-1,i));lay()};lay();addEventListener('resize',lay);
 cf.addEventListener('click',e=>{const b=e.target.closest('.h8-cfb');if(b){go(cur+ +b.dataset.d);return}const it=e.target.closest('.h8-cfi');if(it&&!it.classList.contains('h8-cur')){e.preventDefault();go(+it.dataset.i)}});
 root.querySelector('.h8-cfd').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)});
 cf.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')go(cur-1);if(e.key==='ArrowRight')go(cur+1)});
 let sx=null;cf.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});cf.addEventListener('touchend',e=>{if(sx==null)return;const d=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(d)>40)go(cur+(d<0?1:-1))},{passive:true})}
/* приложение: строка раскрывается */
if(V==='14'){root.querySelectorAll('.h8-ap-h').forEach(b=>b.addEventListener('click',()=>{const ap=b.parentElement,o=!ap.classList.contains('h8-open');ap.classList.toggle('h8-open',o);b.setAttribute('aria-expanded',o)}))}
/* 16–20: факты со страниц разбора догружаются, экран перерисовывается один раз */
function loadFX(){const go=()=>{const L=window.JV_MATCHLINKS||{};let ok=0;return Promise.all(D.map(m=>{const p=L[m.key];if(!p)return null;return fetch('/'+p,{credentials:'same-origin'}).then(r=>r.ok?r.text():'').then(t=>{if(t){FXP[m.key]=pageFX(new DOMParser().parseFromString(t,'text/html'));ok++}}).catch(()=>{})})).then(()=>ok>0)};
 if(window.JV_MATCHLINKS)return go();return new Promise(r=>{const s=document.createElement('script');s.src='/data/matchlinks.js';s.onload=s.onerror=()=>r();document.head.appendChild(s)}).then(go)}
function bind16(){
 if(V==='19'){const stage=root.querySelector('.h8-st-stage'),rings=[...root.querySelectorAll('.h8-st-ring')];
  const show=(i,j)=>{stI=(i+D.length)%D.length;stJ=j||0;stage.innerHTML=storyHTML(D[stI]);rings.forEach((r,k)=>{r.classList.toggle('h8-on',k===stI);if(k===stI)r.classList.add('h8-seen')});const on=rings[stI];if(on&&on.parentElement.scrollWidth>on.parentElement.clientWidth)on.parentElement.scrollTo({left:on.offsetLeft-on.parentElement.clientWidth/2+on.offsetWidth/2,behavior:RM?'auto':'smooth'});tick()};
  const seg=d=>{const c=stage.querySelector('.h8-st-card'),n=+c.dataset.n;let j=stJ+d;if(j>=n){show(stI+1,0);return}if(j<0){show(stI-1,0);return}stJ=j;
   c.querySelectorAll('.h8-st-bars i').forEach((b,k)=>{b.className=k<j?'h8-done':k===j?'h8-cur':''});c.querySelectorAll('.h8-st-sl').forEach((s,k)=>s.classList.toggle('h8-on',k===j))};
  stage.addEventListener('animationend',e=>{if(e.target.matches('.h8-st-bars i.h8-cur b'))seg(1)});
  stage.addEventListener('click',e=>{const b=e.target.closest('.h8-st-tap');if(b)seg(b.classList.contains('h8-st-next')?1:-1)});
  const pz=v=>{const c=stage.querySelector('.h8-st-card');if(c)c.classList.toggle('h8-pause',v)};
  stage.addEventListener('mouseenter',()=>pz(true));stage.addEventListener('mouseleave',()=>pz(false));
  stage.addEventListener('keydown',e=>{if(e.key==='ArrowRight')seg(1);if(e.key==='ArrowLeft')seg(-1)});
  root.querySelector('.h8-st-rings').addEventListener('click',e=>{const b=e.target.closest('.h8-st-ring');if(b)show(+b.dataset.i,0)});
  root.querySelector('.h8-st-side').addEventListener('click',e=>{const b=e.target.closest('.h8-st-pin');if(!b)return;show(+b.dataset.i,0);if(innerWidth<900)stage.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'})});
  if(rings[stI])rings[stI].classList.add('h8-seen')}
}
if(V==='21'||L22){/* 5 секунд на матч: полоска в карточке (CSS-анимация) — по её окончании следующий матч; наведение и кнопка ❚❚ ставят паузу */
 let paused=false;
 const fade=el=>{if(!RM&&el&&el.animate)el.animate([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.23,1,.32,1)'})};
 const pzSync=()=>{root.classList.toggle('h8-s21-paused',paused);const b=root.querySelector('.h8-s21-pz');if(b){b.setAttribute('aria-label',paused?'Включить автопереключение':'Остановить автопереключение');b.title=b.getAttribute('aria-label');b.classList.toggle('h8-on',paused)}};
 const go=(i,auto)=>{s21=(i+D.length)%D.length;const st=root.querySelector('.h8-s21-stage'),mo=root.querySelector('.h8-s21-more');st.innerHTML=stage21(D[s21]);if(mo){mo.innerHTML=more21(D[s21]);mo.style.setProperty('--ch',D[s21].C[0]);mo.style.setProperty('--ca',D[s21].C[1])}
  root.querySelectorAll('.h8-s21-sc').forEach(d=>d.classList.toggle('h8-on',+d.dataset.i===s21));
  if(RM){const d=root.querySelector('.h8-s21-sc.h8-on'),P0=d&&d.parentElement.parentElement;if(P0&&P0.scrollWidth>P0.clientWidth)P0.scrollTo({left:d.offsetLeft-P0.clientWidth/2+d.offsetWidth/2})}
  tick();pzSync();fade(st);fade(mo);pre()};
 /* следующий матч: фото заранее, чтобы смена была без мигания */
 const pre=()=>{if(plState<2)return;const m=D[(s21+1)%D.length];[0,1].forEach(i=>{const x=star(m,i);if(x)(new Image()).src=phSrc(x.p)})};
 root.addEventListener('click',e=>{const z=e.target.closest('.h8-s21-pz');if(z){paused=!paused;pzSync();return}const b=e.target.closest('.h8-s21-ch button[data-d]');if(b){go(s21+ +b.dataset.d);return}const d=e.target.closest('.h8-s21-sc');if(d)go(+d.dataset.i)});
 root.addEventListener('animationend',e=>{if(e.target.matches('.h8-s21-prog i')&&!paused)go(s21+1,1)});
 /* лента сверху плывёт: копии карточек, сдвиг на ширину одной копии; наведение — пауза */
 const mq=()=>{const sp=root.querySelector('.h8-s21-strip'),tr=sp&&sp.querySelector('.h8-s21-trk');if(!tr||RM||tr.dataset.mq)return;tr.dataset.mq=1;const one=tr.innerHTML,w=tr.scrollWidth;if(!w)return;
  const k=Math.max(2,Math.ceil(sp.clientWidth/w)+1);let h=one;for(let n=1;n<k;n++)h+=one.replace(/<button /g,'<button tabindex="-1" aria-hidden="true" ');tr.innerHTML=h;
  tr.style.setProperty('--w',w+'px');tr.style.setProperty('--dur',(w/38).toFixed(1)+'s');sp.classList.add('h8-mq')};
 /* ПК: первый экран — вся высота окна под шапкой */
 const fit=()=>{const top=root.getBoundingClientRect().top+scrollY;root.style.setProperty('--h8av',Math.max(560,innerHeight-Math.min(top,innerHeight*.4))+'px')};
 init21=()=>{mq();fit();pzSync()};init21();addEventListener('resize',fit);setTimeout(fit,600);
 loadPL().then(()=>{const st=root.querySelector('.h8-s21-stage'),mo=root.querySelector('.h8-s21-more');if(st)st.innerHTML=stage21(D[s21]);if(mo)mo.innerHTML=more21(D[s21]);tick();pzSync();pre()})}
if(V==='23'){const fit=()=>{const top=root.getBoundingClientRect().top+scrollY;root.style.setProperty('--h8av',Math.max(560,innerHeight-Math.min(top,innerHeight*.4))+'px')};fit();addEventListener('resize',fit);setTimeout(fit,600)}
if(+V>=16){bind16();loadFX().then(ch=>{if(!ch)return;fxAll();root.classList.add('h8-re');root.innerHTML=SW+({16:v16,17:v17,18:v18,19:v19,20:v20,21:v21,22:v21,23:v23}[V])();root.appendChild(keep);if(stat)syncStat();tick();bind16();if(init21)init21()})}
})();