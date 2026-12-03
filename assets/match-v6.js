/* JARVIS · страница матча v6 (хоккей: КХЛ и НХЛ): рендер поверх сгенерированной страницы матча (подключается из assets/nav.js) */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const nf=(x,d=1)=>(Math.round(x*10**d)/10**d).toFixed(d).replace('.',',').replace(/,0+$/,'');
const pc=x=>Math.round(x*100)+'%';
const em=s=>`/assets/em/s/${s}.webp`;
/* эмблемы: уменьшенные 128 px (assets/em/s, assets/fc/s), если файла нет — полная */
document.addEventListener('error',e=>{const i=e.target;if(i&&i.tagName==='IMG'&&/\/(em|fc)\/s\//.test(i.src)&&!i.dataset.fb){i.dataset.fb=1;i.src=i.src.replace(/\/(em|fc)\/s\//,'/$1/')}},true);
const LG={khl:{n:'КХЛ',fc:'/hockey/forecast-khl.html'},nhl:{n:'НХЛ',fc:'/hockey/forecast-nhl.html'}};
const PM=(location.pathname.match(/\/(khl|nhl)\/(\d{4}-\d\d-\d\d)-[^/]+\/?(?:index\.html)?$/)||[]);
/* ссылка на страницу матча: из data/matchlinks.js (генерирует бот), иначе по слагам */
const mlink=(lg,date,h,a)=>{const L=window.JV_MATCHLINKS||{},v=L[`${lg}|${date}|${h}|${a}`];if(v)return '/'+v.replace(/index\.html$/,'');const ps=s=>s.replace(/^nhl_/,'').replace(/_/g,'-');return `/${lg}/${date}-${ps(h)}-${ps(a)}/`};
const MON=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const dd=s=>{const [y,m,d]=s.slice(0,10).split('-');return `${+d} ${MON[m-1]}`};
const ddy=s=>{const [y,m,d]=s.slice(0,10).split('-');return `${d}.${m}.${y.slice(2)}`};

/* ---------- данные матча: со страницы + из teams.json ---------- */
const num=t=>parseFloat(String(t).replace(/\s/g,'').replace(',','.'));
function deriveM(D,DAY){
 const T=D.teams,N=D.names;
 const mm=PM;if(!mm.length)return null;
 const lg=mm[1],date=mm[2];
 const key=s=>{if(!s)return null;s=s.replace(/-/g,'_');return T[s]?s:(T[s.replace(/_/g,'')]?s.replace(/_/g,''):null)};
 const slugOf=el=>{if(!el)return null;const im=(el.querySelector('img')||{}).getAttribute?.('src')||'',mi=im.match(/\/em\/([^/.]+)\.webp/);if(mi&&key(mi[1]))return key(mi[1]);const m=(el.getAttribute('href')||'').match(/\/(?:khl|nhl)\/([^/]+)\/?$/);return m?key(m[1]):null};
 const lv=$('main>.mx-hero [data-lv-h]');
 const h=(lv&&key(lv.dataset.lvH))||slugOf($('main>.mx-hero .mx-team.mx-h')),a=(lv&&key(lv.dataset.lvA))||slugOf($('main>.mx-hero .mx-team.mx-a'));
 if(!h||!a)return null;
 const g=(T[h].games||[]).find(x=>x.d.slice(0,10)===date&&x.o===a)||{};
 const time=(($('main>.mx-hero .mx-time')||{}).textContent||g.d?.slice(11,16)||'').trim();
 let p=$$('main .mx-model .mx-bar b').map(b=>num(b.textContent)/100);
 if(p.length!==3||p.some(isNaN)){p=g.pm?g.pm.slice():null}
 let odds=$$('main .mx-model .mt-odds b').map(b=>num(b.textContent));
 if(odds.length!==3||odds.some(isNaN))odds=g.k?g.k.slice():null;
 let xg=null,xgEst=false;
 for(const li of $$('main .mx-model .mx-stats li')){if(/ожидаемые голы/i.test(li.textContent)){const v=(li.querySelector('b')||{}).textContent||'';const q=v.split(':').map(num);if(q.length===2&&!q.some(isNaN))xg=q}}
 if(!xg){const H=T[h],A=T[a];xg=[(H.raw[0]+A.raw[1])/2*1.04,(A.raw[0]+H.raw[1])/2*.96];xgEst=true}
 if(!p&&g.k&&g.k.length===3&&g.k.every(x=>x>1))p=g.k.map(x=>1/x);
 if(!p){const f=(l,k)=>{let r=Math.exp(-l);for(let i=1;i<=k;i++)r*=l/i;return r};p=[0,0,0];for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const v=f(xg[0],i)*f(xg[1],j);p[i>j?0:i===j?1:2]+=v}}
 {const s=p[0]+p[1]+p[2];p=p.map(x=>x/s)}
 let tot=null;const ext=$('main .mx-model .fc-ext');
 if(ext){const t=ext.textContent.replace(/\s+/g,' ');const q=t.match(/Тотал\s*([\d,]+)\s*:\s*больше\s*([\d,]+)\s*,\s*меньше\s*([\d,]+)/i);if(q)tot={line:num(q[1]),o:num(q[2]),u:num(q[3])}}
 let arena='';for(const li of $$('main .mx-info .mx-facts li')){if(/Арена/i.test((li.querySelector('small')||{}).textContent||''))arena=((li.querySelector('b')||{}).textContent||'').trim()}
 let travel=null;
 for(const sec of $$('main>section.fc-sec')){const hh=sec.querySelector('h2');if(hh&&/Отдых и дорога/i.test(hh.textContent)){const t=sec.textContent.replace(/\s+/g,' ');const km=[...t.matchAll(/(\d[\d\s]*)\s*км\s*перел/gi)].map(x=>num(x[1]));const tz=t.match(/разница во времени\s*([+−-]?\s*\d+)/i);if(km.length)travel={h:km[0]||0,a:km[1]||0,tz:tz?num(tz[1].replace('−','-')):0}}}
 const rev={};for(const k in N)rev[N[k]]=k;
 let day=((DAY&&DAY.all)||[]).filter(x=>(x.d||'').slice(0,10)===date||!x.d).map(x=>[rev[x.h],rev[x.a],(x.d||'').slice(11,16)]).filter(x=>x[0]&&x[1]&&!(x[0]===h&&x[1]===a)).map(x=>[x[0],x[1],x[2],mlink(lg,date,x[0],x[1])]);
 if(!day.length){const seen=new Set();for(const k in T){if(T[k].lg!==lg)continue;for(const x of (T[k].games||[])){if(x.h&&x.d.slice(0,10)===date&&!(k===h&&x.o===a)&&!seen.has(k)){seen.add(k);day.push([k,x.o,x.d.slice(11,16),mlink(lg,date,k,x.o)])}}}day.sort((x,y)=>x[2].localeCompare(y[2]))}
 return{lg,h,a,date,time,p,xg,xgEst,odds,tot,arena,travel,day};
}
/* ---------- ближайшие матчи лиги (для блока сверху) ---------- */
function upcomingList(D,M,limit=14){
 const T=D.teams,out=[],seen=new Set(),now=Date.now();
 for(const k in T){const t=T[k];if(t.lg!==M.lg)continue;for(const g of (t.games||[])){if(!g.h||g.gf!=null)continue;
  const ts=new Date(g.d.replace(' ','T')+':00+03:00').getTime();if(isNaN(ts)||ts<now-2.5*36e5||ts>now+5*864e5)continue;
  const id=g.d.slice(0,10)+k+g.o;if(seen.has(id))continue;seen.add(id);
  out.push({d:g.d,ts,h:k,a:g.o,k:g.k,pm:g.pm,href:mlink(M.lg,g.d.slice(0,10),k,g.o),cur:k===M.h&&g.o===M.a&&g.d.slice(0,10)===M.date})}}
 return out.sort((x,y)=>x.ts-y.ts).slice(0,limit);
}
function upItem(x,nm,em,cls){
 const p=x.pm,live=Date.now()>=x.ts&&Date.now()<x.ts+2.5*36e5;
 const dlab=(()=>{const d=new Date(x.ts),n=new Date();const md=s=>new Date(s).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short'}).replace('.','');const dk=s=>new Date(s).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'});return dk(d)===dk(n)?'Сегодня':dk(d)===dk(new Date(Date.now()+864e5))?'Завтра':md(d)})();
 const fav=p?(p[0]>=p[2]?[0,p[0]]:[2,p[2]]):null;
 return `<a class="${cls}${x.cur?' j6-cur':''}" href="${x.href}">
 <span class="j6-ut">${live?'<em class="j6-live">LIVE</em>':`<b>${x.d.slice(11,16)}</b>`}<small>${dlab}</small></span>
 <span class="j6-ur"><span class="j6-tn"><img class="j6-cr" src="${em(x.h)}" alt="" loading="lazy">${nm(x.h)}</span><span class="j6-tn"><img class="j6-cr" src="${em(x.a)}" alt="" loading="lazy">${nm(x.a)}</span></span>
 ${fav?`<span class="j6-up"><b>${Math.round(fav[1]*100)}%</b><small><img class="j6-sc" src="${em(fav[0]?x.a:x.h)}" alt="">модель</small></span>`:(x.k?`<span class="j6-up"><b>${String(Math.min(x.k[0],x.k[2])).replace('.',',')}</b><small>кэф фаворита</small></span>`:'')}
 </a>`;
}

function upcoming(D,M,nm){
 const L=upcomingList(D,M);if(!L.length)return;
 const q=new URLSearchParams(location.search).get('up');
 const mode=q||window.JV_V6_UP||'c';
 const cards=cls=>L.map(x=>upItem(x,nm,em,cls)).join('');
 const lgName=LG[M.lg].n;
 if(mode==='a'||mode==='all'){
  const box=document.createElement('div');box.className='m6 j6-upwrap';
  box.innerHTML=`<div class="j6-w j6-upa"><div class="j6-uh"><h4>Ближайшие матчи ${lgName}</h4><a href="${LG[M.lg].fc}">Все прогнозы →</a></div><div class="j6-ustrip">${cards('j6-uc')}</div></div>`;
  const hd=$('main .mx-head')||$('#m6');hd.before(box);
  const cur=box.querySelector('.j6-cur');if(cur){const s=box.querySelector('.j6-ustrip');s.scrollLeft=Math.max(0,cur.offsetLeft-s.offsetLeft-12)}
 }
 if(mode==='b'||mode==='all'){
  const nav=$('#m6nav'),w=nav.querySelector('.j6-w');nav.style.position='sticky';
  const b=document.createElement('button');b.type='button';b.className='j6-ubtn';b.innerHTML='Ближайшие матчи <i>▾</i>';w.prepend(b);nav.classList.add('j6-hasub');
  const dr=document.createElement('div');dr.className='j6-udrop';dr.innerHTML=`<div class="j6-uw"><div class="j6-ugrid">${cards('j6-uc')}</div></div>`;nav.append(dr);
  b.onclick=()=>{b.classList.toggle('j6-open');dr.classList.toggle('j6-open')};
  document.addEventListener('click',e=>{if(!nav.contains(e.target)){b.classList.remove('j6-open');dr.classList.remove('j6-open')}});
 }
 if(mode==='c'||mode==='all'){
  const tab=document.createElement('button');tab.type='button';tab.className='j6-utab m6';tab.textContent='Ближайшие матчи';
  const sh=document.createElement('div');sh.className='j6-ushade m6';
  const pn=document.createElement('aside');pn.className='j6-upanel m6';pn.setAttribute('aria-label','Ближайшие матчи');
  pn.innerHTML=`<header>Ближайшие матчи ${lgName}<button type="button" aria-label="Закрыть">✕</button></header><div class="j6-ugrid">${cards('j6-uc')}</div>`;
  document.body.append(tab,sh,pn);const t=v=>{pn.classList.toggle('j6-open',v);sh.classList.toggle('j6-open',v)};
  tab.onclick=()=>t(true);sh.onclick=()=>t(false);pn.querySelector('header button').onclick=()=>t(false);addEventListener('keydown',e=>{if(e.key==='Escape')t(false)});
 }
}

const ROOT_HTML='<div class="m6" id="m6">\n<nav class="m6-nav" id="m6nav" aria-label="Разделы матча"><div class="j6-w">\n <div class="m6-mini" id="m6mini"></div>\n <div class="m6-tabs">\n  <a href="#s-verdict" class="j6-on">Прогноз</a><a href="#s-line">Модель и линия</a><a href="#s-facts">Факторы</a><a href="#s-cmp">Сравнение</a><a href="#s-form">Форма</a><a href="#s-players">Игроки</a><a href="#s-h2h">Личные встречи</a><a href="#s-cal">Календарь</a><a href="#s-poll">Ваш прогноз</a>\n </div>\n</div></nav>\n<div class="j6-w" id="m6root"><div class="j6-card j6-skel" style="margin-top:28px">Загружаем статистику…</div></div>\n</div>';
const done=ok=>{if(!ok)document.documentElement.classList.remove('mv6');dispatchEvent(new Event('jv-match-rendered'))};
const date=PM[2]||'';
const ML=window.JV_MATCHLINKS?Promise.resolve():new Promise(r=>{const s=document.createElement('script');s.src='/data/matchlinks.js';s.onload=s.onerror=()=>r();document.head.appendChild(s)});
Promise.all([fetch('/assets/data/teams.json').then(r=>r.json()),fetch('/data/'+PM[1]+'-'+date+'.json').then(r=>r.ok?r.json():null).catch(()=>null),ML]).then(([D,DAY])=>{
 const M=deriveM(D,DAY);if(!M){done(false);return}
 const head=$('main>.wrap.mx-head')||$('main>.mx-hero');if(!head){done(false);return}
 head.insertAdjacentHTML('afterend',ROOT_HTML);
 try{build(D,M);done(true)}catch(e){console.error('match-v6',e);const r=$('#m6');if(r)r.remove();done(false)}
}).catch(e=>{console.error('match-v6',e);done(false)});
function build(D,M){
const T=D.teams,N=D.names,H=T[M.h],A=T[M.a];
const nm=s=>N[s]||(T[s]&&T[s].name)||s;const tn=(slug,name)=>`<span class="j6-tn"><img class="j6-cr" src="${em(slug)}" alt="" loading="lazy">${name||nm(slug)}</span>`;
const css=$('#m6').style;css.setProperty('--H',H.colors?.[0]||'#fff');css.setProperty('--A',A.colors?.[0]||'#28aabe');
const HN=H.name,AN=A.name;
$('#m6mini').innerHTML=`<img class="j6-cr" src="${em(M.h)}" alt=""> ${HN} — ${AN} <img class="j6-cr" src="${em(M.a)}" alt=""> <em>${M.time} МСК</em>`;

/* --- игры, результаты --- */
const played=t=>t.games.filter(g=>g.gf!=null&&g.d.slice(0,10)<M.date);
const res=g=>g.gf>g.ga?(g.x?'WO':'W'):(g.x?'O':'L'); // W / WO (победа в ОТ/Б) / O (поражение ОТ/Б) / L
const pts=g=>{const r=res(g);return r==='W'||r==='WO'?2:r==='O'?1:0};
const HG=played(H),AG=played(A);
const stat=gs=>{const n=gs.length||1,w=gs.filter(g=>g.gf>g.ga).length;return{n:gs.length,w,wp:w/n,gf:gs.reduce((s,g)=>s+g.gf,0)/n,ga:gs.reduce((s,g)=>s+g.ga,0)/n,o55:gs.filter(g=>g.gf+g.ga>5.5).length/n,ot:gs.filter(g=>g.x).length/n,cs:gs.filter(g=>g.ga===0).length,btts:gs.filter(g=>g.gf>0&&g.ga>0).length/n,pts:gs.reduce((s,g)=>s+pts(g),0)}};

/* --- Пуассон --- */
const f=[1];for(let i=1;i<15;i++)f[i]=f[i-1]*i;
const P=(l,k)=>Math.exp(-l)*l**k/f[k];
const grid=[];for(let h=0;h<11;h++)for(let a=0;a<11;a++)grid.push({h,a,p:P(M.xg[0],h)*P(M.xg[1],a)});
const pT=fn=>grid.filter(fn).reduce((s,x)=>s+x.p,0);

/* --- отдых --- */
const days=(a,b)=>Math.round((new Date(b)-new Date(a.slice(0,10)))/864e5);
const hLast=HG.at(-1),aLast=AG.at(-1);
const hRest=days(hLast.d,M.date)-1,aRest=days(aLast.d,M.date)-1;
const in7=gs=>gs.filter(g=>days(g.d,M.date)<=6).length+1;
const fav=M.p[0]>=M.p[2]?0:1;const favN=fav?AN:HN;const gapP=Math.abs(M.p[0]-M.p[2]);
const lvl=gapP>.2?'Явный':gapP>.08?'Небольшой':'Минимальный';
const conf=gapP>.25?5:gapP>.15?4:gapP>.08?3:2;

const hH=H.tr.home,aA=A.tr.away;
const sH=stat(HG),sA=stat(AG);

/* ---------- разметка ---------- */
const seg=(id,opts,on=0)=>`<div class="j6-seg" data-seg="${id}">${opts.map((o,i)=>`<button type="button" data-v="${o[0]}" class="${i===on?'j6-on':''}">${o[2]?`<img class="j6-sc" src="${em(o[2])}" alt="">`:''}${o[1]}</button>`).join('')}</div>`;
$('#m6root').innerHTML=`
<section class="j6-sec j6-g-top" id="s-verdict" style="padding-top:28px">
 <div class="j6-card j6-vd j6-rv">
  <div class="j6-kick">Вердикт JARVIS</div>
  <h3>${lvl} перевес: <b>${fav?AN:HN}</b></h3>
  <p class="j6-lead">${HN} дома выигрывает ${hH[0]} из ${hH[0]+hH[1]}, у хозяев ${hRest} дн. отдыха против ${aRest} у гостей. ${AN} на выезде — ${aA[0]} побед в ${aA[0]+aA[1]} матчах, зато забивает ${nf(sA.gf)} за игру. Модель ждёт ${nf(M.xg[0]+M.xg[1])} шайбы на двоих.</p>
  <div class="j6-hd"><h4>Вероятности</h4>${seg('vd',[['res','Исход'],['tot','Тоталы'],['ind','Голы команд']])}</div>
  <div id="p-vd"></div>
  <div class="j6-kpis">
   <div class="j6-kpi"><div class="j6-O">${nf(M.xg[0])} : ${nf(M.xg[1])}</div><span>ожидаемые голы${M.xgEst?' (оценка)':''}</span></div>
   <div class="j6-kpi"><div class="j6-O">${pc(pT(x=>x.h+x.a>5.5))}</div><span>тотал больше 5,5</span></div>
   <div class="j6-kpi"><div class="j6-O">${pc(pT(x=>x.h>0&&x.a>0))}</div><span>обе забьют</span></div>
   <div class="j6-kpi"><div class="j6-O" style="font-size:16px;margin-top:2px">${['','Низкая','Низкая','Средняя','Высокая','Высокая'][conf]}</div><div class="j6-conf">${[1,2,3,4,5].map(i=>`<i class="${i<=conf?'j6-on':''}"></i>`).join('')}</div><span>уверенность</span></div>
  </div>
 </div>
 <div class="j6-card j6-rv">
  <div class="j6-hd"><h4>Счёт матча</h4>${seg('sc',[['top','Топ счетов'],['map','Карта счетов']])}</div>
  <div id="p-sc"></div>
 </div>
</section>

<section class="j6-sec" id="s-line">
 <div class="j6-kick">Модель и линия</div>
 <h2>Где модель расходится с букмекерами</h2>
 <p class="j6-sub">Вероятность модели против вероятности в коэффициентах (маржа убрана). Справка, не рекомендация.</p>
 <div class="j6-card j6-rv"><div class="j6-hd"><h4>Рынок</h4>${seg('ln',[...(M.odds?[['1x2','Исход 1X2']]:[]),...(M.tot?[['tot',`Тотал ${nf(M.tot.line)}`]]:[])])}</div><div id="p-ln"></div>
 <div class="j6-leg"><span><i style="background:var(--y)"></i>Модель JARVIS</span><span><i style="border:2px solid #8a8a8a"></i>Линия букмекеров</span></div></div>
</section>

<section class="j6-sec" id="s-facts">
 <div class="j6-kick">Что решает матч</div>
 <h2>Факторы, которые учла модель</h2>
 <p class="j6-sub">Метка — в чью пользу фактор, полоска — насколько он весомый.</p>
 <div class="j6-facts" id="p-facts"></div>
</section>

<section class="j6-sec" id="s-cmp">
 <div class="j6-kick">Лицом к лицу</div>
 <h2>Сравнение команд</h2>
 <p class="j6-sub">Переключайте период: весь сезон, последние матчи или профиль «хозяева дома против гостей на выезде». Жёлтым — лучшее.</p>
 <div class="j6-g-cmp">
  <div class="j6-card j6-rv"><div class="j6-hd"><h4>Профиль команды</h4>${seg('rd',[['both','Обе'],['h',HN,M.h],['a',AN,M.a]])}</div><div id="p-rd"></div></div>
  <div class="j6-card j6-rv"><div class="j6-hd"><h4>Цифры</h4>${seg('cmp',[['season','Сезон'],['l10','10 матчей'],['l5','5 матчей'],['ha','Дома / в гостях']])}</div>
   <div class="j6-th"><span><img class="j6-cr" src="${em(M.h)}" alt="">${HN}</span><span>${AN}<img class="j6-cr" src="${em(M.a)}" alt=""></span></div><div id="p-cmp"></div></div>
 </div>
</section>

<section class="j6-sec" id="s-form">
 <div class="j6-kick">Форма</div>
 <h2>Как команды подходят к матчу</h2>
 <p class="j6-sub">Карточки — результаты с логотипом соперника (рамка — домашний матч). График — очки по ходу сезона: 2 за победу, 1 за поражение в овертайме или по буллитам.</p>
 <div class="j6-card j6-rv" style="margin-bottom:20px"><div class="j6-hd"><h4>Последние матчи</h4><div class="j6-segs">${seg('fn',[['5','5'],['10','10'],['all','Сезон']])}${seg('fv',[['all','Все'],['home','Дома'],['away','В гостях']])}</div></div><div class="j6-g2" id="p-form"></div></div>
 <div class="j6-card j6-rv"><div class="j6-hd"><h4>Очки по ходу сезона</h4>${seg('ch',[['pts','Очки'],['gd','Разница шайб'],['gpg','Голы за игру']])}</div><div id="p-ch"></div></div>
</section>

<section class="j6-sec" id="s-players">
 <div class="j6-kick">Игроки</div>
 <h2>Лидеры и вратари</h2>
 <p class="j6-sub">Статистика игроков за сезон. Стартового вратаря клубы обычно объявляют перед игрой.</p>
 <div class="j6-g2">
  <div class="j6-card j6-rv"><div class="j6-hd"><h4>Лидеры</h4><div class="j6-segs">${seg('pm',[['pts','Очки'],['g','Голы'],['a','Передачи'],['pm','+/−'],['pim','Штраф']])}</div></div>
   <div style="margin:-6px 0 10px">${seg('pt',[['both','Обе команды'],['h',HN,M.h],['a',AN,M.a]])}</div><div id="p-pl"></div></div>
  <div class="j6-card j6-rv"><div class="j6-hd"><h4>Вратари</h4>${seg('gk',[['sv','% отражённых'],['gaa','Пропускают'],['w','Победы']])}</div><div id="p-gk"></div></div>
 </div>
</section>

<section class="j6-sec" id="s-h2h">
 <div class="j6-kick">История</div>
 <h2>Личные встречи</h2>
 <div class="j6-card j6-rv" style="padding:0;background:none;border:0;margin-bottom:14px">${seg('hh',[['all','Все'],['h',`Дома у «${HN}»`,M.h],['a',`Дома у «${AN}»`,M.a],['ss','Этот сезон']])}</div>
 <div class="j6-g-h2h" id="p-hh"></div>
</section>

<section class="j6-sec" id="s-cal">
 <div class="j6-kick">Что дальше</div>
 <h2>Календарь команд</h2>
 <p class="j6-sub">Ближайшие матчи после этой игры с коэффициентами П1 / Х / П2. Белым — фаворит линии.</p>
 <div class="j6-card j6-rv"><div class="j6-hd"><h4>Ближайшие матчи</h4>${seg('cl',[['h',HN,M.h],['a',AN,M.a]])}</div><div id="p-cl"></div></div>
</section>

<section class="j6-sec" id="s-poll">
 <div class="j6-poll j6-rv">
  <div><h3>А вы как думаете?</h3><p>Выберите исход и сравните с моделью. После матча покажем, кто был ближе.</p></div>
  <div class="j6-pb" id="pb">
   <button type="button" data-v="1">${tn(M.h,HN)}<small>модель: ${pc(M.p[0])}</small></button>
   <button type="button" data-v="x">Ничья<small>модель: ${pc(M.p[1])}</small></button>
   <button type="button" data-v="2">${tn(M.a,AN)}<small>модель: ${pc(M.p[2])}</small></button>
  </div>
  <div class="j6-pres" id="pres"></div>
 </div>
</section>

<section class="j6-sec">
 <div class="j6-kick">Этим вечером</div>
 <h2>${M.day.length?'Другие матчи '+LG[M.lg].n:'Прогнозы '+LG[M.lg].n}</h2>
 <p class="j6-sub">${+M.date.slice(8)} ${['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'][+M.date.slice(5,7)-1]}, время московское.</p>
 <div class="j6-day">${M.day.map(x=>`<a class="j6-dm" href="${x[3]}"><span class="j6-dmt">${tn(x[0])}${tn(x[1])}</span><span>${x[2]}</span></a>`).join('')}<a class="j6-dm" href="${LG[M.lg].fc}"><b>Все прогнозы ${LG[M.lg].n}</b><span>→</span></a></div>
 <div class="j6-cta"><div><b>Прогноз на этот матч выйдет в Telegram</b>Бесплатно, до начала игры, итоги каждое утро.</div><a href="https://t.me/jarvibet">Открыть канал</a></div>
 <p class="m6-note">Цифры считает модель по данным сайта, а не эксперт. Это вероятности, а не гарантия исхода. 18+. Аналитика, не призыв делать ставки. ${M.arena?'Арена: '+M.arena+'.':''}</p>
</section>`;

/* ---------- панели ---------- */
const R={};
// вердикт
R.vd=v=>{
 if(v==='res'){const ph=M.p[0]+M.p[1]*M.p[0]/(M.p[0]+M.p[2]);
  return `<div class="j6-bar3"><div class="j6-b1" style="flex-grow:${M.p[0]*100}"><span class="j6-O">${pc(M.p[0])}</span><small>${tn(M.h,HN)}</small></div><div class="j6-bx" style="flex-grow:${M.p[1]*100}"><span class="j6-O">${pc(M.p[1])}</span><small>ничья в осн. время</small></div><div class="j6-b2" style="flex-grow:${M.p[2]*100}"><span class="j6-O">${pc(M.p[2])}</span><small>${tn(M.a,AN)}</small></div></div>
  <div style="margin-top:16px"><div class="j6-rowlbl"><span>С учётом овертайма и буллитов</span><span><b>${pc(ph)}</b> : <b>${pc(1-ph)}</b></span></div><div class="j6-bar2"><i style="flex:${ph};background:var(--H)"></i><i style="flex:${1-ph};background:var(--A)"></i></div><div class="j6-muted">Оценка: ничью в основное время делим пропорционально шансам команд.</div></div>`}
 if(v==='tot')return `<div class="j6-tl">${[3.5,4.5,5.5,6.5,7.5].map(l=>{const p=pT(x=>x.h+x.a>l);return `<div class="j6-tlr"><span class="j6-t">Больше ${nf(l)}<small>меньше: ${pc(1-p)}</small></span><span class="j6-tr"><i style="width:${p*100}%"></i></span><span class="j6-v">${pc(p)}</span></div>`}).join('')}</div><p class="j6-muted" style="margin:12px 0 0">Тотал в основное время по ожидаемым голам модели.</p>`;
 return `<div class="j6-tl">${[[HN,0],[AN,1]].map(([n,i])=>[1.5,2.5,3.5].map(l=>{const p=pT(x=>(i?x.a:x.h)>l);return `<div class="j6-tlr"><span class="j6-t">${n}<small>больше ${nf(l)}</small></span><span class="j6-tr"><i style="width:${p*100}%;background:${i?'var(--A)':'var(--H)'}"></i></span><span class="j6-v">${pc(p)}</span></div>`}).join('')).join('')}</div>`};
// счёт
R.sc=v=>{const top=[...grid].sort((x,y)=>y.p-x.p);const mx=top[0].p;
 if(v==='top')return `<div class="j6-top5">${top.slice(0,5).map(s=>`<div><span class="j6-O">${s.h}:${s.a}</span><small>${nf(s.p*100)}%</small></div>`).join('')}</div>
 <div class="j6-tl">${[['Победа хозяев с разницей 2+',x=>x.h-x.a>=2],['Победа хозяев в одну шайбу',x=>x.h-x.a===1],['Ничья',x=>x.h===x.a],['Победа гостей в одну шайбу',x=>x.a-x.h===1],['Победа гостей с разницей 2+',x=>x.a-x.h>=2]].map(([n,fn])=>{const p=pT(fn);return `<div class="j6-tlr" style="grid-template-columns:1fr 120px 46px"><span style="font-size:13px;color:#cfcfcf">${n}</span><span class="j6-tr" style="height:10px"><i style="width:${p*200}%"></i></span><span class="j6-v" style="font-size:16px">${pc(p)}</span></div>`}).join('')}</div>`;
 let h='';for(let i=6;i>=0;i--){h+=`<b>${i}</b>`;for(let j=0;j<7;j++){const p=P(M.xg[0],i)*P(M.xg[1],j),t=p/mx;const c=i>j?'227,6,19':i<j?'42,167,184':'245,200,76';h+=`<i style="background:rgba(${c},${(.06+t*.8).toFixed(2)});color:${t>.6?'#fff':'rgba(255,255,255,.75)'}" title="${i}:${j} — ${nf(p*100)}%">${p>.015?Math.round(p*100):''}</i>`}}
 return `<div class="j6-heat">${h}<b></b>${[0,1,2,3,4,5,6].map(j=>`<b>${j}</b>`).join('')}<div class="j6-ax"><span>↑ голы «${HN}»</span><span>голы «${AN}» →</span></div></div><p class="j6-muted" style="margin:10px 0 0">Красное — победа хозяев, бирюзовое — гостей, жёлтое — ничья. Ярче — вероятнее.</p>`};
// линия
R.ln=v=>{let rows;
 if(v==='1x2'){const inv=M.odds.map(o=>1/o),s=inv.reduce((a,b)=>a+b);rows=[[HN,'П1 · '+nf(M.odds[0],2),M.p[0],inv[0]/s],['Ничья','Х · '+nf(M.odds[1],2),M.p[1],inv[1]/s],[AN,'П2 · '+nf(M.odds[2],2),M.p[2],inv[2]/s]]}
 else{const L=M.tot.line,po=pT(x=>x.h+x.a>L),pu=pT(x=>x.h+x.a<L),io=1/M.tot.o,iu=1/M.tot.u,s=io+iu;rows=[[`Больше ${nf(L)}`,'кэф '+nf(M.tot.o,2),po/(po+pu),io/s],[`Меньше ${nf(L)}`,'кэф '+nf(M.tot.u,2),pu/(po+pu),iu/s]]}
 return `<div class="j6-vs">${rows.map(([n,s,m,b])=>{const d=(m-b)*100,sc=x=>Math.min(x*100/80*100,100);return `<div class="j6-vr"><div class="j6-l">${n}<small>${s}</small></div><div class="j6-trk"><span class="j6-ln"></span><span class="j6-gp" style="left:${sc(Math.min(m,b))}%;width:${sc(Math.abs(m-b))}%"></span><span class="j6-pt j6-bk" style="left:${sc(b)}%"></span><span class="j6-pt j6-md" style="left:${sc(m)}%"></span></div><div class="j6-dl ${d>3?'j6-up':''}">${d>0?'+':''}${nf(d)} п.п.<small>модель ${pc(m)} · линия ${pc(b)}</small></div></div>`}).join('')}</div>${v==='tot'?'<p class="j6-muted" style="margin:12px 0 0">При ровно 5 шайбах ставка на целый тотал возвращается, поэтому сравниваем без этого исхода.</p>':''}`};
// факторы
const fct=[
 {s:hRest>aRest?'h':hRest<aRest?'a':'n',w:Math.min(5,Math.abs(hRest-aRest)+1),big:`${hRest} <small>vs</small> ${aRest}`,t:`<span class=\"j6-fb\">Отдых.</span> Дней с прошлой игры. У гостей ${in7(AG)} матча за 7 дней, у хозяев ${in7(HG)}.`},
 {s:'h',w:hH[0]/(hH[0]+hH[1])>.65?5:3,big:`${hH[0]}<small>/${hH[0]+hH[1]}</small>`,t:`<span class=\"j6-fb\">Дома.</span> ${HN} выигрывает дома ${pc(hH[0]/(hH[0]+hH[1]))} матчей.`},
 ...(M.travel?[{s:M.travel.tz>0||M.travel.a>M.travel.h+500?'h':'n',w:M.travel.tz?3:1,big:M.travel.tz?`${M.travel.tz>0?'+':''}${M.travel.tz} <small>ч</small>`:`${M.travel.a} <small>км</small>`,t:`<span class=\"j6-fb\">Дорога.</span> У гостей ${M.travel.a} км перелёта${M.travel.tz?' и смена часового пояса':''}.`}]:[]),
 {s:sA.gf>sH.gf?'a':'h',w:4,big:`${nf(Math.max(sA.gf,sH.gf))}`,t:`<span class=\"j6-fb\">Атака.</span> ${sA.gf>sH.gf?AN:HN} забивает ${nf(Math.max(sA.gf,sH.gf))} за игру против ${nf(Math.min(sA.gf,sH.gf))} у соперника.`},
 {s:sH.ga<sA.ga?'h':'a',w:4,big:`${nf(Math.min(sH.ga,sA.ga))}`,t:`<span class=\"j6-fb\">Оборона.</span> ${sH.ga<sA.ga?HN:AN} пропускает ${nf(Math.min(sH.ga,sA.ga))} за игру, соперник — ${nf(Math.max(sH.ga,sA.ga))}.`},
 {s:H.axes[2]>A.axes[2]?'h':'a',w:3,big:`${nf(Math.max(H.raw[2],A.raw[2])*100)}<small>%</small>`,t:`<span class=\"j6-fb\">Вратари.</span> Процент отражённых бросков команды: ${nf(H.raw[2]*100)}% против ${nf(A.raw[2]*100)}%.`},
 {s:H.raw[3]>A.raw[3]?'h':'a',w:3,big:`${nf(Math.max(H.raw[3],A.raw[3]),2)}`,t:`<span class=\"j6-fb\">Большинство.</span> Голов в большинстве за игру: ${nf(H.raw[3],2)} против ${nf(A.raw[3],2)}.`},
 {s:H.l10>A.l10?'h':A.l10>H.l10?'a':'n',w:Math.min(5,Math.abs(H.l10-A.l10)),big:`${H.l10} <small>vs</small> ${A.l10}`,t:`<span class=\"j6-fb\">Последние 10.</span> Очков за 10 матчей у ${HN} и ${AN}.`}];
$('#p-facts').innerHTML=fct.map(x=>`<div class="j6-fact j6-rv"><span class="j6-tag">${x.s==='n'?'Нейтрально':`<img src="${em(x.s==='h'?M.h:M.a)}" alt="">${x.s==='h'?HN:AN}`}</span><div class="j6-O">${x.big}</div><p>${x.t}</p><div class="j6-meter">${[1,2,3,4,5].map(i=>`<i style="background:${i<=x.w?(x.s==='a'?'var(--A)':x.s==='h'?'var(--H)':'#666'):''}"></i>`).join('')}</div></div>`).join('');
// радар
R.rd=v=>{const ax=D.axes,n=ax.length,cx=220,cy=200,r=140;const pt=(i,val)=>{const an=-Math.PI/2+i*2*Math.PI/n,k=val/100*r;return[cx+Math.cos(an)*k,cy+Math.sin(an)*k]};
 let g='';for(const q of [25,50,75,100])g+=`<polygon points="${ax.map((_,i)=>pt(i,q).join(',')).join(' ')}" fill="none" stroke="rgba(255,255,255,${q===100?.18:.07})"/>`;
 ax.forEach((a,i)=>{const [x,y]=pt(i,100),[lx,ly]=pt(i,122);g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.07)"/><text x="${lx}" y="${ly+4}" text-anchor="${Math.abs(lx-cx)<10?'middle':lx>cx?'start':'end'}">${a}</text>`});
 const poly=(t,c,o)=>`<polygon class="j6-poly" points="${t.axes.map((val,i)=>pt(i,val).join(',')).join(' ')}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`+t.axes.map((val,i)=>{const [x,y]=pt(i,val);return `<circle cx="${x}" cy="${y}" r="3.5" fill="${c}"/>`}).join('');
 const hc=getComputedStyle($('#m6')).getPropertyValue('--H').trim(),ac=getComputedStyle($('#m6')).getPropertyValue('--A').trim();
 if(v!=='a')g+=poly(H,hc,v==='h'?.35:.18);if(v!=='h')g+=poly(A,ac,v==='a'?.35:.18);
 const list=(v==='both'?null:(v==='h'?H:A));
 return `<svg class="j6-radar" viewBox="-50 0 540 400">${g}</svg>`+(list?`<div class="j6-tl" style="margin-top:6px">${ax.map((a,i)=>`<div class="j6-tlr" style="grid-template-columns:110px 1fr 40px"><span style="font-size:13px">${a}</span><span class="j6-tr" style="height:8px"><i style="width:${list.axes[i]}%;background:${v==='h'?'var(--H)':'var(--A)'}"></i></span><span class="j6-v" style="font-size:15px">${list.axes[i]}</span></div>`).join('')}</div>`:`<p class="j6-muted" style="text-align:center;margin:0">Рейтинг 0–100 относительно лиги. Нажмите на команду, чтобы увидеть цифры.</p>`)};
// сравнение
R.cmp=v=>{let a,b,sub='';
 if(v==='season'){a=stat(HG);b=stat(AG)}else if(v==='l10'){a=stat(HG.slice(-10));b=stat(AG.slice(-10))}else if(v==='l5'){a=stat(HG.slice(-5));b=stat(AG.slice(-5))}else{a=stat(HG.filter(g=>g.h));b=stat(AG.filter(g=>!g.h));sub=`<p class="j6-muted" style="margin:10px 0 0">${HN} — ${a.n} домашних матчей, ${AN} — ${b.n} выездных.</p>`}
 const row=(n,x,y,hi,fmt)=>{const best=hi===null?'':(hi?(x>y?'h':x<y?'a':''):(x<y?'h':x>y?'a':''));const s=(x+y)||1;return `<div class="j6-crow"><span class="j6-v ${best==='h'?'j6-best':''}">${fmt(x)}</span><div class="j6-mid"><span>${n}</span><div class="j6-dual"><i style="flex-grow:${x/s}"></i><i style="flex-grow:${y/s}"></i></div></div><span class="j6-v j6-r ${best==='a'?'j6-best':''}">${fmt(y)}</span></div>`};
 return row('Матчей',a.n,b.n,null,x=>x)+row('Побед',a.wp,b.wp,true,pc)+row('Очков за игру',a.pts/a.n,b.pts/b.n,true,x=>nf(x,2))+row('Забивают за игру',a.gf,b.gf,true,x=>nf(x))+row('Пропускают за игру',a.ga,b.ga,false,x=>nf(x))+row('Тотал больше 5,5',a.o55,b.o55,null,pc)+row('Обе забили',a.btts,b.btts,null,pc)+row('Овертайм или буллиты',a.ot,b.ot,null,pc)+row('Сухие матчи',a.cs,b.cs,true,x=>x)+sub};
// форма
let FN='5',FV='all';
const formP=()=>{const one=(t,gs,slug)=>{let g=gs.filter(x=>FV==='all'||(FV==='home'?x.h:!x.h));g=FN==='all'?g:g.slice(-+FN);const s=stat(g);
 const L={W:'В',WO:'В',O:'ОТ',L:'П'};return `<div><div class="j6-th"><span><img class="j6-cr" src="${em(slug)}" alt="">${t.name}</span><span class="j6-muted" style="font:500 13px var(--tx)">${s.w} побед из ${s.n}</span></div>
 <div class="j6-chips">${g.slice().reverse().map(x=>{const r=res(x);return `<div class="j6-chip j6-${r==='WO'?'W':r} ${x.h?'j6-home':''}" title="${x.h?t.name+' — '+nm(x.o):nm(x.o)+' — '+t.name}, ${dd(x.d)}"><span class="j6-r">${L[r]}</span><img src="${em(x.o)}" alt="" loading="lazy"><b>${x.gf}:${x.ga}</b><small>${dd(x.d)}${x.x?' · '+x.x:''}</small></div>`}).join('')||'<span class="j6-muted">Нет матчей</span>'}</div>
 <div class="j6-fsum"><div><b>${s.pts}</b>очков</div><div><b>${nf(s.gf)}</b>забивают</div><div><b>${nf(s.ga)}</b>пропускают</div><div><b>${pc(s.o55)}</b>тотал 5,5+</div></div></div>`};
 $('#p-form').innerHTML=one(H,HG,M.h)+one(A,AG,M.a);$$('#p-form .j6-chips').forEach(c=>{const upd=()=>c.classList.toggle('j6-end',c.scrollLeft+c.clientWidth>=c.scrollWidth-4);upd();c.addEventListener('scroll',upd,{passive:true});let x0=null,s0=0;c.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;x0=e.clientX;s0=c.scrollLeft;c.classList.add('j6-drag')});addEventListener('pointermove',e=>{if(x0!==null)c.scrollLeft=s0-(e.clientX-x0)});addEventListener('pointerup',()=>{x0=null;c.classList.remove('j6-drag')})});$('#p-form').classList.remove('j6-pane');void $('#p-form').offsetWidth;$('#p-form').classList.add('j6-pane')};
// график
R.ch=v=>{const ser=gs=>{let c=0,gf=0;return gs.map((g,i)=>{if(v==='pts')c+=pts(g);else if(v==='gd')c+=g.gf-g.ga;else{gf+=g.gf;c=gf/(i+1)}return c})};
 const s1=ser(HG),s2=ser(AG),all=[...s1,...s2,0];let mn=Math.min(...all),mx=Math.max(...all);if(mx===mn)mx=mn+1;const n=Math.max(s1.length,s2.length);
 const W=Math.max(300,($('#p-ch')||{}).clientWidth||1000),Hh=W<600?200:240,pl=36,pr=14,pt=14,pb=26,X=i=>pl+i/(n-1)*(W-pl-pr),Y=y=>pt+(1-(y-mn)/(mx-mn))*(Hh-pt-pb);
 const path=s=>s.map((y,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ');
 let g='';const ticks=4;for(let k=0;k<=ticks;k++){const y=mn+(mx-mn)*k/ticks;g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(y)}" y2="${Y(y)}" stroke="rgba(255,255,255,.06)"/><text x="${pl-8}" y="${Y(y)+4}" text-anchor="end">${v==='gpg'?nf(y):Math.round(y)}</text>`}
 for(let i=0;i<n;i+=(W<600?10:5))g+=`<text x="${X(i)}" y="${Hh-6}" text-anchor="middle">${i+1}</text>`;
 const end=(s,c)=>`<circle cx="${X(s.length-1)}" cy="${Y(s.at(-1))}" r="5" fill="${c}"/>`;
 return `<svg class="j6-chart" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="xMidYMid meet">${g}<path d="${path(s1)}" fill="none" stroke="var(--H)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="${path(s2)}" fill="none" stroke="var(--A)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>${end(s1,'var(--H)')}${end(s2,'var(--A)')}</svg>
 <div class="j6-leg"><span><i style="background:var(--H)"></i><img class="j6-sc" src="${em(M.h)}" alt="">${HN}: ${v==='gpg'?nf(s1.at(-1)):s1.at(-1)}</span><span><i style="background:var(--A)"></i><img class="j6-sc" src="${em(M.a)}" alt="">${AN}: ${v==='gpg'?nf(s2.at(-1)):s2.at(-1)}</span><span>по оси X — номер матча в сезоне</span></div>`};
// игроки
let PM='pts',PT='both';
const plP=()=>{const lab={pts:'очк.',g:'гол.',a:'пер.',pm:'+/−',pim:'мин'};let L=[];
 if(PT!=='a')L.push(...H.pl.sk.map(p=>({...p,t:M.h})));if(PT!=='h')L.push(...A.pl.sk.map(p=>({...p,t:M.a})));
 L=L.filter(p=>p.gp>=5).sort((x,y)=>y[PM]-x[PM]||y.pts-x.pts).slice(0,8);const mx=Math.max(...L.map(p=>Math.abs(p[PM])),1);
 $('#p-pl').innerHTML=`<div class="j6-pane">${L.map((p,i)=>`<div class="j6-pl"><em>${i+1}</em><img class="j6-cr" src="${em(p.t)}" alt=""><div>${p.n}<small>${p.pos} · №${p.no} · ${p.gp} игр · ${p.g}+${p.a}</small></div><div class="j6-bb"><i style="width:${Math.abs(p[PM])/mx*90}px;background:${p.t===M.h?'var(--H)':'var(--A)'}"></i><b>${PM==='pm'&&p.pm>0?'+':''}${p[PM]}</b></div></div>`).join('')}</div>`};
R.gk=v=>{const L=[...H.pl.gk.map(g=>({...g,t:M.h})),...A.pl.gk.map(g=>({...g,t:M.a}))].filter(g=>g.gp>=5).sort((x,y)=>v==='gaa'?x.gaa-y.gaa:y[v]-x[v]);
 const ring=(g)=>{const r=24,C=2*Math.PI*r;let k=v==='sv'?(g.sv-86)/9:v==='gaa'?(4-g.gaa)/2.5:g.w/Math.max(...L.map(x=>x.w));k=Math.max(.04,Math.min(1,k));const lbl=v==='sv'?nf(g.sv):v==='gaa'?nf(g.gaa,2):g.w;const c=g.t===M.h?'var(--H)':'var(--A)';
  return `<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="${r}" fill="none" stroke="#2b2b2b" stroke-width="6"/><circle cx="30" cy="30" r="${r}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C*k} ${C}" transform="rotate(-90 30 30)"/><text x="30" y="34" text-anchor="middle" fill="#fff" font-size="12" font-family="Oswald" font-weight="600">${lbl}</text></svg>`};
 return `<div class="j6-gk">${L.map(g=>`<div class="j6-gkc"><span class="j6-no">${g.no}</span>${ring(g)}<div><b><img class="j6-cr" style="width:16px;height:16px" src="${em(g.t)}" alt="">${g.n}</b><strong>${g.gp}</strong> игр · <strong>${g.w}</strong>–${g.l}<br><strong>${nf(g.sv)}%</strong> · <strong>${nf(g.gaa,2)}</strong> пропуск.<br><strong>${g.so}</strong> на ноль</div></div>`).join('')}</div><p class="j6-muted" style="margin:12px 0 0">Вратари с 5+ матчами в сезоне. Кольцо — выбранный показатель.</p>`};
// личные встречи
const hh=[];const seen=new Set();
HG.filter(g=>g.o===M.a).forEach(g=>{seen.add(g.d.slice(0,10));hh.push({d:g.d.slice(0,10),hh:g.h,gf:g.gf,ga:g.ga,x:g.x,ss:1})});
(H.h2h?.[M.a]||[]).forEach(r=>{if(!seen.has(r[0]))hh.push({d:r[0],hh:r[1],gf:r[2],ga:r[3],x:r[4]})});
hh.sort((x,y)=>y.d.localeCompare(x.d));
R.hh=v=>{const L=hh.filter(m=>v==='all'||(v==='h'?m.hh:v==='a'?!m.hh:m.ss));const w=L.filter(m=>m.gf>m.ga).length,n=L.length||1;
 return `<div class="j6-card j6-hs j6-rv j6-in"><div class="j6-muted">${L.length} ${L.length===1?'встреча':L.length<5?'встречи':'встреч'}</div><div class="j6-big">${w}<i>:</i>${L.length-w}</div><div style="display:flex;gap:22px;font:600 15px var(--hd,'Oswald')"><span class="j6-cH">${tn(M.h,HN)}</span><span class="j6-cA">${tn(M.a,AN)}</span></div>
 <div class="j6-hstat"><div><b>${nf(L.reduce((s,m)=>s+m.gf+m.ga,0)/n)}</b>шайб за матч</div><div><b>${L.filter(m=>m.gf+m.ga>5.5).length}</b>с тоталом 5,5+</div><div><b>${L.filter(m=>m.x).length}</b>до ОТ или буллитов</div><div><b>${L.length?dd(L[0].d):'—'}</b>последняя встреча</div></div></div>
 <div class="j6-card j6-rv j6-in">${L.map(m=>{const hn=m.hh?HN:AN,an=m.hh?AN:HN,hs=m.hh?m.gf:m.ga,as=m.hh?m.ga:m.gf;return `<div class="j6-hl"><span class="j6-d">${ddy(m.d)}</span><span class="${hs>as?'j6-won':'j6-lost'}">${tn(m.hh?M.h:M.a,hn)}</span><span class="j6-s">${hs}:${as}${m.x?`<small>${m.x}</small>`:''}</span><span class="j6-t2 ${as>hs?'j6-won':'j6-lost'}">${tn(m.hh?M.a:M.h,an)}</span></div>`}).join('')||'<p class="j6-muted">Нет встреч</p>'}</div>`};
// календарь
R.cl=v=>{const t=v==='h'?H:A,slug=v==='h'?M.h:M.a;const up=t.games.filter(g=>g.d.slice(0,10)>M.date&&g.k).slice(0,5);
 const diff=up.map(g=>{const p=(1/g.k[0])/(1/g.k[0]+1/g.k[2]);return g.h?p:1-p});
 return `<div class="j6-cal">${up.map(g=>{const fi=g.k[0]<g.k[2]?0:2;return `<div class="j6-cm"><span class="j6-d"><b>${dd(g.d)}</b>${g.d.slice(11,16)} МСК</span><span class="j6-o"><img class="j6-cr" src="${em(g.o)}" alt="">${g.h?'дома':'в гостях'} — ${nm(g.o)}</span><span class="j6-k">${g.k.map((k,i)=>`<span class="${i===fi?'j6-f':''}">${nf(k,2)}</span>`).join('')}</span></div>`}).join('')||'<p class="j6-muted">Нет данных</p>'}</div>
 <div class="j6-diff">Шансы ${t.name} по линии:<span class="j6-dots">${diff.map(p=>`<i title="${pc(p)}" style="background:${p>.55?'#fff':p>.45?'#777':'#333'}"></i>`).join('')}</span><span>${diff.filter(p=>p>.55).length} из ${diff.length} — фаворит</span></div>`};

/* ---------- переключатели ---------- */
const render=(id,v)=>{const el=$('#p-'+id);if(!el||!R[id])return;if(id==='hh'){el.innerHTML=R[id](v);el.classList.remove('j6-pane');void el.offsetWidth;el.classList.add('j6-pane');return}el.innerHTML=`<div class="j6-pane">${R[id](v)}</div>`};
if(!M.odds&&!M.tot){const sl=$('#s-line');if(sl)sl.remove();$$('a[href="#s-line"]').forEach(a=>a.remove())}
$$('.j6-seg').forEach(s=>{const id=s.dataset.seg;s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('button',s).forEach(x=>x.classList.toggle('j6-on',x===b));const v=b.dataset.v;
 if(id==='fn'){FN=v;formP()}else if(id==='fv'){FV=v;formP()}else if(id==='pm'){PM=v;plP()}else if(id==='pt'){PT=v;plP()}else render(id,v)});
 if(R[id])render(id,$('button.j6-on',s).dataset.v)});
formP();plP();upcoming(D,M,nm);let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const b=document.querySelector('[data-seg="ch"] button.j6-on');if(b)render('ch',b.dataset.v)},200)});

/* ---------- опрос ---------- */
const K='m6poll-'+M.lg+'-'+M.date+'-'+M.h+'-'+M.a,txt={1:`Вы за «${HN}» — модель согласна, это её фаворит (${pc(M.p[0])}).`,x:`Вы ждёте ничью в основное время — модель даёт ${pc(M.p[1])}.`,2:`Вы за «${AN}» — модель даёт ${pc(M.p[2])}.`};
const show=v=>{$$('#pb button').forEach(b=>b.classList.toggle('j6-sel',b.dataset.v===v));$('#pres').textContent=txt[v]+' Голос сохранён на этом устройстве.';$('#pres').classList.add('j6-on')};
try{const s=localStorage.getItem(K);if(s)show(s)}catch(e){}
$$('#pb button').forEach(b=>b.onclick=()=>{try{localStorage.setItem(K,b.dataset.v)}catch(e){}show(b.dataset.v)});

/* ---------- навигация и появление ---------- */
const nav=$('#m6nav');
const place=()=>{
 const hd=$('header'), mb=$('.mbar.on');
 const h=hd?Math.max(0,hd.getBoundingClientRect().bottom):64;
 const top=mb&&getComputedStyle(mb).visibility!=='hidden'?Math.max(h,mb.getBoundingClientRect().bottom):h;
 nav.style.top=Math.round(top)+'px';
 nav.classList.toggle('j6-stuck',nav.getBoundingClientRect().top<=top+1);
};
addEventListener('scroll',place,{passive:true});addEventListener('resize',place);place();
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('j6-in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px'});
$$('.m6 .j6-rv').forEach(el=>io.observe(el));
}

/* ---------- 03.12: все блоки одной лентой. Вкладки не прячут разделы, а прокручивают к ним; активная вкладка — по прокрутке ---------- */
(()=>{let on=false;
const go=()=>{const root=document.getElementById('m6root'),navW=document.getElementById('m6nav');if(!root||!navW||on)return;on=true;
 document.documentElement.classList.add('m6-scroll');
 const tabs=()=>[...navW.querySelectorAll('.m6-tabs a[href^="#"]')];
 const secOf=a=>document.getElementById(decodeURIComponent(a.hash.slice(1)));
 const unhide=s=>{if(s&&s.hidden)s.hidden=false};
 const sweep=()=>root.querySelectorAll(':scope>section').forEach(unhide);
 sweep();new MutationObserver(sweep).observe(root,{subtree:true,attributes:true,attributeFilter:['hidden'],childList:true});
 const off=()=>navW.getBoundingClientRect().bottom+12;
 const mark=a=>{tabs().forEach(x=>{const y=x===a;x.classList.toggle('j6-on',y);x.setAttribute('aria-selected',String(y))});
  if(a){const t=a.parentNode,b=a.getBoundingClientRect(),n=t.getBoundingClientRect();if(b.left<n.left||b.right>n.right)t.scrollTo({left:t.scrollLeft+(b.left-n.left)-(n.width-b.width)/2,behavior:'smooth'})}};
 let lock=0;
 const jump=(a,smooth)=>{const s=secOf(a);if(!s)return;unhide(s);lock=Date.now()+3000;mark(a);
  const tgt=()=>Math.max(0,s.getBoundingClientRect().top+scrollY-off()+4);scrollTo({top:tgt(),behavior:smooth?'smooth':'auto'});
  /* догоняем цель: высота блоков меняется при прокрутке (появление, картинки), плавная прокрутка может остановиться раньше */
  let last=-1,n=0;clearInterval(jump.t);jump.t=setInterval(()=>{const d=tgt()-scrollY;if(Math.abs(d)<6||++n>12){clearInterval(jump.t);lock=Date.now()+250;return}if(Math.abs(scrollY-last)<2)scrollTo({top:tgt(),behavior:'auto'});last=scrollY},180)};
 document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('#m6nav .m6-tabs a[href^="#"]');if(!a)return;
  e.preventDefault();e.stopImmediatePropagation();jump(a,true);try{history.replaceState(null,'',a.hash)}catch(_){}},true);
 const spy=()=>{if(Date.now()<lock)return;const y=off();let cur=null;for(const a of tabs()){const s=secOf(a);if(s&&s.getBoundingClientRect().top<=y+40)cur=a}
  if(!cur)cur=tabs()[0];if(cur&&!cur.classList.contains('j6-on'))mark(cur)};
 let raf=0;addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;spy()})},{passive:true});
 const h=location.hash&&tabs().find(a=>a.hash===location.hash);setTimeout(()=>{sweep();if(h)jump(h,false);else spy()},60)};
addEventListener('jv-match-rendered',()=>setTimeout(go,0));if(document.getElementById('m6root'))setTimeout(go,0)})();
})();
