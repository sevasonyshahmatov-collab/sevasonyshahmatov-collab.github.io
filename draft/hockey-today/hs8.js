/* JARVIS · «Хоккей сегодня» — 5 разных концепций первого экрана (черновик 11.12, draft/hockey-today, ?v=1…5).
   1 Афиша — постеры матчей в цветах клубов, чёрный фон;
   2 Лёд — каждый матч как хоккейная площадка, шайба у границы шансов, светлый «ледовый» фон;
   3 Табло — перекидное табло как в аэропорту, золотые буквы;
   4 Газета — первая полоса спортивной газеты: главный матч, колонки, программа вечера;
   5 Билеты — билеты на матчи на золотом фоне, корешок с выбором модели.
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
const STAT=`<a class="h8-stat" href="/hockey/stats/"><small>Статистика прогнозов</small><b data-h8s="rate">Все итоги</b><span data-h8s="sub">модель, лиги, все прогнозы с исходом</span></a>`;
function syncStat(){if(!stat)return;const r=stat.querySelector('[data-s5="rate"]'),s=stat.querySelector('[data-s5="sub"]');root.querySelectorAll('[data-h8s="rate"]').forEach(e=>e.textContent=r?r.textContent:'');root.querySelectorAll('[data-h8s="sub"]').forEach(e=>e.textContent=s?s.textContent:'')}

const VN={1:'Афиша',2:'Лёд',3:'Табло',4:'Газета',5:'Билеты',6:'Карточки',7:'Неон',8:'Эфир',9:'Мозаика',10:'Полосы'};
let V=(new URLSearchParams(location.search).get('v')||'1');if(!VN[V])V='1';
const SW=`<nav class="h8-sw" aria-label="Концепции первого экрана"><span>Черновик · концепции</span>${Object.entries(VN).map(([k,n])=>`${k==='6'?'<span class="h8-sw-new">Новые 12.12</span>':''}<a href="?v=${k}" class="${k===V?'h8-on':''}"><b>${k}</b>${n}</a>`).join('')}</nav>`;

/* ── 1. Афиша ─────────────────────────────────────────── */
function v1(){
 const PV={a:'Диагональ',b:'Пополам',c:'Лицом к лицу',d:'Баннеры',e:'Светлая'};
 let pv=(new URLSearchParams(location.search).get('p')||'a').toLowerCase();if(!PV[pv])pv='a';
 root.classList.add('h8-p'+pv);
 const sub=`<nav class="h8-sub" aria-label="Варианты афиши"><span>Варианты афиши</span>${Object.entries(PV).map(([k,n])=>`<a href="?v=1&p=${k}" class="${k===pv?'h8-on':''}"><b>${k.toUpperCase()}</b>${n}</a>`).join('')}</nav>`;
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

root.classList.add('h8','h8-v'+V);if(+V>=6)root.classList.add('h8-v1','h8-new');document.documentElement.classList.add('h8-on');
root.innerHTML=SW+({1:v1,2:v2,3:v3,4:v4,5:v5,6:v6,7:v7,8:v8,9:v9,10:v10}[V])();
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
})();