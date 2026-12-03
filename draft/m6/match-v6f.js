/* JARVIS · страница матча v6 для футбола (АПЛ, Ла Лига, Серия А, Бундеслига, Лига 1, РПЛ, ЛЧ, ЛЕ).
   Рендер поверх сгенерированной страницы матча, данные — football/data/football.json. Стили общие с хоккеем (match-v6.css, префикс j6-). */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const nf=(x,d=1)=>(Math.round(x*10**d)/10**d).toFixed(d).replace('.',',').replace(/,0+$/,'');
const pc=x=>Math.round(x*100)+'%';
const em=s=>`/assets/fc/s/${s}.webp`;
/* эмблемы: уменьшенные 128 px (assets/em/s, assets/fc/s), если файла нет — полная */
document.addEventListener('error',e=>{const i=e.target;if(i&&i.tagName==='IMG'&&/\/(em|fc)\/s\//.test(i.src)&&!i.dataset.fb){i.dataset.fb=1;i.src=i.src.replace(/\/(em|fc)\/s\//,'/$1/')}},true);
const MON=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const MONG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const dd=s=>{const [y,m,d]=s.slice(0,10).split('-');return `${+d} ${MON[m-1]}`};
const ddy=s=>{const [y,m,d]=s.slice(0,10).split('-');return `${d}.${m}.${y.slice(2)}`};
const num=t=>parseFloat(String(t).replace(/\s/g,'').replace('%','').replace(',','.'));
const LGS='epl|laliga|seriea|bundesliga|ligue1|rpl|ucl|uel';
const PM=location.pathname.match(new RegExp(`\\/(${LGS})\\/(\\d{4}-\\d\\d-\\d\\d)-[^/]+\\/?(?:index\\.html)?$`))||[];
const mlink=(lg,date,h,a)=>{const L=window.JV_MATCHLINKS||{},v=L[`${lg}|${date}|${h}|${a}`];if(v)return '/'+v.replace(/index\.html$/,'');const ps=s=>s.replace(/_/g,'-');return `/${lg}/${date}-${ps(h)}-${ps(a)}/`};
const fcLink=lg=>`/football/forecast-${lg}.html`;

/* ---------- данные матча ---------- */
function deriveM(F){
 const T=F.teams;if(!PM.length)return null;
 const lg=PM[1],date=PM[2];
 const lv=$('main>.mx-hero [data-lv-h]');
 const fromImg=el=>{const s=((el&&el.querySelector('img'))||{}).getAttribute?.('src')||'';const m=s.match(/\/fc\/([^/.]+)\.webp/);return m?m[1]:null};
 const h=[lv&&lv.dataset.lvH,fromImg($('main>.mx-hero .mx-team.mx-h'))].find(x=>x&&T[x]),a=[lv&&lv.dataset.lvA,fromImg($('main>.mx-hero .mx-team.mx-a'))].find(x=>x&&T[x]);
 if(!h||!a)return null;
 const up=(F.up||[]).find(u=>u.h===h&&u.a===a&&u.t.slice(0,10)===date)||(T[h].games||[]).find(g=>g.d.slice(0,10)===date&&g.o===a&&g.h)||{};
 const time=(($('main>.mx-hero .mx-time')||{}).textContent||(up.t||up.d||'').slice(11,16)||'').trim();
 let p=$$('main .mx-model .mx-bar b').map(b=>num(b.textContent)/100);
 if(p.length!==3||p.some(isNaN))p=up.pr?up.pr.slice():null;
 let xg=null,xgEst=false;
 for(const li of $$('main .mx-model .mx-stats li')){if(/ожидаемые голы/i.test(li.textContent)){const q=((li.querySelector('b')||{}).textContent||'').split(':').map(num);if(q.length===2&&!q.some(isNaN))xg=q}}
 if(!xg&&up.xg)xg=up.xg.slice();
 if(!xg){const H=T[h],A=T[a];xg=[Math.max(.3,(H.raw[0]+A.raw[1])/2*1.08),Math.max(.3,(A.raw[0]+H.raw[1])/2*.92)];xgEst=true}
 const odds=up.k&&up.k.length===3&&up.k.every(x=>x>1)?up.k.slice():null;
 const tot=up.tt&&up.tt.length===3?{line:up.tt[0],o:up.tt[1],u:up.tt[2]}:null;
 if(!p&&odds)p=odds.map(x=>1/x);
 return{lg,h,a,date,time,p,xg,xgEst,odds,tot,ov:up.ov,bt:up.bt};
}

const ROOT_HTML='<div class="m6 m6f" id="m6">\n<nav class="m6-nav" id="m6nav" aria-label="Разделы матча"><div class="j6-w">\n <div class="m6-mini" id="m6mini"></div>\n <div class="m6-tabs">\n  <a href="#s-verdict" class="j6-on">Прогноз</a><a href="#s-line">Модель и линия</a><a href="#s-facts">Факторы</a><a href="#s-cmp">Сравнение</a><a href="#s-form">Форма</a><a href="#s-players">Игроки</a><a href="#s-xi">Составы</a><a href="#s-h2h">Личные встречи</a><a href="#s-cal">Календарь</a><a href="#s-poll">Ваш прогноз</a>\n </div>\n</div></nav>\n<div class="j6-w" id="m6root"><div class="j6-card j6-skel" style="margin-top:28px">Загружаем статистику…</div></div>\n</div>';
const done=ok=>{if(!ok)document.documentElement.classList.remove('mv6');dispatchEvent(new Event('jv-match-rendered'))};
const ML=window.JV_MATCHLINKS?Promise.resolve():new Promise(r=>{const s=document.createElement('script');s.src='/data/matchlinks.js';s.onload=s.onerror=()=>r();document.head.appendChild(s)});
Promise.all([fetch('/football/data/football.json').then(r=>r.json()),ML]).then(([F])=>{
 const M=deriveM(F);if(!M||!M.p){done(false);return}
 const head=$('main>.wrap.mx-head')||$('main>.mx-hero');if(!head){done(false);return}
 head.insertAdjacentHTML('afterend',ROOT_HTML);
 try{build(F,M);done(true)}catch(e){console.error('match-v6f',e);const r=$('#m6');if(r)r.remove();done(false)}
}).catch(e=>{console.error('match-v6f',e);done(false)});

function build(F,M){
const T=F.teams,H=T[M.h],A=T[M.a],LG=F.leagues[M.lg]||{name:M.lg.toUpperCase()},cup=!!LG.cup;
const nm=s=>(T[s]&&T[s].n)||s;
const tn=(slug,name)=>`<span class="j6-tn"><img class="j6-cr" src="${em(slug)}" alt="" loading="lazy">${name||nm(slug)}</span>`;
const lgShort=x=>(F.leagues[x]&&(F.leagues[x].short||F.leagues[x].name))||'';
/* цвета команд: если почти совпадают — у гостей берём второй цвет */
const hex=c=>'#'+String(c||'').replace('#','');
const rgb=h=>{h=h.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
const dist=(x,y)=>{const a=rgb(x),b=rgb(y);return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])};
const lum=h=>{const [r,g,b]=rgb(h);return .299*r+.587*g+.114*b};
const hs=($('main>.mx-hero')||{}).style,hv=k=>(hs&&hs.getPropertyValue(k).trim())||'';
let HC=/^#[0-9a-f]{6}$/i.test(hv('--hc'))?hv('--hc'):hex(H.c?.[0]||'ffffff'),AC=/^#[0-9a-f]{6}$/i.test(hv('--ac'))?hv('--ac'):hex(A.c?.[0]||'28aabe');
const lit=(c,t)=>lum(c)>=45?c:([...(t.c||[]).map(hex)].find(x=>x.length===7&&lum(x)>=45)||'#ffffff');HC=lit(HC,H);AC=lit(AC,A);
if(dist(HC,AC)<90){const alt=hex(A.c?.[1]||'');AC=alt.length===7&&dist(HC,alt)>=90&&lum(alt)>=40?alt:(lum(HC)>160?'#28aabe':'#ffffff')}
const css=$('#m6').style;css.setProperty('--H',HC);css.setProperty('--A',AC);
const HN=H.n,AN=A.n;
$('#m6mini').innerHTML=`<img class="j6-cr" src="${em(M.h)}" alt=""> ${HN} — ${AN} <img class="j6-cr" src="${em(M.a)}" alt=""> <em>${M.time} МСК</em>`;

/* --- сыгранные матчи --- */
const played=t=>(t.games||[]).filter(g=>g.gf!=null&&g.d.slice(0,10)<M.date);
const res=g=>g.gf>g.ga?'W':g.gf<g.ga?'L':'D';
const pts=g=>{const r=res(g);return r==='W'?3:r==='D'?1:0};
const HG=played(H),AG=played(A);
const avg=(gs,f)=>{const v=gs.map(f).filter(x=>x!=null&&!isNaN(x));return v.length?v.reduce((s,x)=>s+x,0)/v.length:null};
const stat=gs=>{const n=gs.length||1;return{n:gs.length,w:gs.filter(g=>g.gf>g.ga).length,d:gs.filter(g=>g.gf===g.ga).length,l:gs.filter(g=>g.gf<g.ga).length,
 wp:gs.filter(g=>g.gf>g.ga).length/n,gf:gs.reduce((s,g)=>s+g.gf,0)/n,ga:gs.reduce((s,g)=>s+g.ga,0)/n,o25:gs.filter(g=>g.gf+g.ga>2.5).length/n,
 btts:gs.filter(g=>g.gf>0&&g.ga>0).length/n,cs:gs.filter(g=>g.ga===0).length,pts:gs.reduce((s,g)=>s+pts(g),0),
 pos:avg(gs,g=>g.x&&g.x.pos),sot:avg(gs,g=>g.x&&g.x.sot),sh:avg(gs,g=>g.x&&g.x.sh),cor:avg(gs,g=>g.x&&g.x.cor),sotA:avg(gs,g=>g.y&&g.y.sot)}};

/* --- Пуассон --- */
const f=[1];for(let i=1;i<15;i++)f[i]=f[i-1]*i;
const P=(l,k)=>Math.exp(-l)*l**k/f[k];
const grid=[];for(let h=0;h<9;h++)for(let a=0;a<9;a++)grid.push({h,a,p:P(M.xg[0],h)*P(M.xg[1],a)});
const pT=fn=>grid.filter(fn).reduce((s,x)=>s+x.p,0);
{const s=M.p[0]+M.p[1]+M.p[2];M.p=M.p.map(x=>x/s)}
const pO25=M.ov!=null?M.ov:pT(x=>x.h+x.a>2.5),pBT=M.bt!=null?M.bt:pT(x=>x.h>0&&x.a>0);

/* --- отдых --- */
const days=(a,b)=>Math.round((new Date(b)-new Date(a.slice(0,10)))/864e5);
const hRest=HG.length?days(HG.at(-1).d,M.date)-1:7,aRest=AG.length?days(AG.at(-1).d,M.date)-1:7;
const in14=gs=>gs.filter(g=>days(g.d,M.date)<=13).length;
const fav=M.p[0]>=M.p[2]?0:1;const gapP=Math.abs(M.p[0]-M.p[2]);
const lvl=gapP>.2?'Явный':gapP>.08?'Небольшой':'Минимальный';
const conf=gapP>.3?5:gapP>.18?4:gapP>.08?3:2;
const sH=stat(HG),sA=stat(AG),hH=stat(HG.filter(g=>g.h)),aA=stat(AG.filter(g=>!g.h));
const pl3=(n,a,b,c)=>{const r=Math.abs(n)%100,k=r%10;return r>10&&r<20?c:k===1?a:k>1&&k<5?b:c};
const goalsW=n=>{const r=Math.abs(n)%100,k=r%10;return r>10&&r<20?'голов':k===1?'гол':k>1&&k<5?'гола':'голов'};

/* ---------- разметка ---------- */
const seg=(id,opts,on=0)=>`<div class="j6-seg" data-seg="${id}">${opts.map((o,i)=>`<button type="button" data-v="${o[0]}" class="${i===on?'j6-on':''}">${o[2]?`<img class="j6-sc" src="${em(o[2])}" alt="">`:''}${o[1]}</button>`).join('')}</div>`;
const xgT=M.xg[0]+M.xg[1];
$('#m6root').innerHTML=`
<section class="j6-sec j6-g-top" id="s-verdict" style="padding-top:28px">
 <div class="j6-card j6-vd j6-rv">
  <div class="j6-kick">Вердикт JARVIS</div>
  <h3>${lvl} перевес: <b>${fav?AN:HN}</b></h3>
  <p class="j6-lead">${HN} дома: ${hH.w} ${pl3(hH.w,'победа','победы','побед')}, ${hH.d} ${pl3(hH.d,'ничья','ничьи','ничьих')} и ${hH.l} ${pl3(hH.l,'поражение','поражения','поражений')}, у хозяев ${hRest} дн. отдыха против ${aRest} у гостей. ${AN} на выезде — ${aA.w} ${pl3(aA.w,'победа','победы','побед')} в ${aA.n} ${pl3(aA.n,'матче','матчах','матчах')}, забивает ${nf(sA.gf)} за игру. Модель ждёт ${nf(xgT)} ${goalsW(Math.round(xgT))} на двоих.</p>
  <div class="j6-hd"><h4>Вероятности</h4>${seg('vd',[['res','Исход'],['tot','Тоталы'],['ind','Голы команд']])}</div>
  <div id="p-vd"></div>
  <div class="j6-kpis">
   <div class="j6-kpi"><div class="j6-O">${nf(M.xg[0])} : ${nf(M.xg[1])}</div><span>ожидаемые голы${M.xgEst?' (оценка)':''}</span></div>
   <div class="j6-kpi"><div class="j6-O">${pc(pO25)}</div><span>тотал больше 2,5</span></div>
   <div class="j6-kpi"><div class="j6-O">${pc(pBT)}</div><span>обе забьют</span></div>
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
 <p class="j6-sub">Все матчи сезона, включая еврокубки. Переключайте период: весь сезон, последние матчи или профиль «хозяева дома против гостей на выезде». Жёлтым — лучшее.</p>
 <div class="j6-g-cmp">
  <div class="j6-card j6-rv"><div class="j6-hd"><h4>Профиль команды</h4>${seg('rd',[['both','Обе'],['h',HN,M.h],['a',AN,M.a]])}</div><div id="p-rd"></div></div>
  <div class="j6-card j6-rv"><div class="j6-hd"><h4>Цифры</h4>${seg('cmp',[['season','Сезон'],['l10','10 матчей'],['l5','5 матчей'],['ha','Дома / в гостях']])}</div>
   <div class="j6-th"><span><img class="j6-cr" src="${em(M.h)}" alt="">${HN}</span><span>${AN}<img class="j6-cr" src="${em(M.a)}" alt=""></span></div><div id="p-cmp"></div></div>
 </div>
</section>

<section class="j6-sec" id="s-form">
 <div class="j6-kick">Форма</div>
 <h2>Как команды подходят к матчу</h2>
 <p class="j6-sub">Карточки — результаты с логотипом соперника (рамка — домашний матч). График — очки по ходу сезона: 3 за победу, 1 за ничью.</p>
 <div class="j6-card j6-rv" style="margin-bottom:20px"><div class="j6-hd"><h4>Последние матчи</h4><div class="j6-segs">${seg('fn',[['5','5'],['10','10'],['all','Сезон']])}${seg('fv',[['all','Все'],['home','Дома'],['away','В гостях']])}</div></div><div class="j6-g2" id="p-form"></div></div>
 <div class="j6-card j6-rv"><div class="j6-hd"><h4>Очки по ходу сезона</h4>${seg('ch',[['pts','Очки'],['gd','Разница мячей'],['gpg','Голы за игру']])}</div><div id="p-ch"></div></div>
</section>

<section class="j6-sec" id="s-players">
 <div class="j6-kick">Игроки</div>
 <h2>Бомбардиры и дисциплина</h2>
 <p class="j6-sub">Голы и карточки игроков за сезон в чемпионате${cup?' и в этом турнире':''}.</p>
 <div class="j6-g2">
  <div class="j6-card j6-rv"><div class="j6-hd"><h4>Бомбардиры</h4>${seg('sm',[['lg','Чемпионат'],...(cup?[['cup',lgShort(M.lg)]]:[])])}</div>
   <div style="margin:-6px 0 10px">${seg('pt',[['both','Обе команды'],['h',HN,M.h],['a',AN,M.a]])}</div><div id="p-pl"></div></div>
  <div class="j6-card j6-rv"><div class="j6-hd"><h4>Карточки</h4>${seg('cd',[['both','Обе команды'],['h',HN,M.h],['a',AN,M.a]])}</div><div id="p-cd"></div></div>
 </div>
</section>

<section class="j6-sec" id="s-xi">
 <div class="j6-kick">Составы</div>
 <h2>Составы и потери</h2>
 <p class="j6-sub">Стартовые составы появляются примерно за час до матча, до этого — ожидаемые.</p>
 <div id="p-xi"></div>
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
 <p class="j6-sub">Ближайшие матчи после этой игры: коэффициенты П1 / Х / П2, если линия уже есть, иначе шансы по модели. Белым — фаворит.</p>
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
 <div class="j6-kick">В этот день</div>
 <h2 id="m6dayh">Другие матчи: ${LG.name}</h2>
 <p class="j6-sub">${+M.date.slice(8)} ${MONG[+M.date.slice(5,7)-1]}, время московское.</p>
 <div class="j6-day" id="m6day"></div>
 <div class="j6-cta"><div><b>Прогноз на этот матч выйдет в Telegram</b>Бесплатно, до начала игры, итоги каждое утро.</div><a href="https://t.me/jarvibet">Открыть канал</a></div>
 <p class="m6-note">Цифры считает модель по данным сайта, а не эксперт. Это вероятности, а не гарантия исхода. 18+. Аналитика, не призыв делать ставки.</p>
</section>`;

/* ---------- панели ---------- */
const R={};
R.vd=v=>{
 if(v==='res')return `<div class="j6-bar3"><div class="j6-b1" style="flex-grow:${M.p[0]*100}"><span class="j6-O">${pc(M.p[0])}</span><small>${tn(M.h,HN)}</small></div><div class="j6-bx" style="flex-grow:${M.p[1]*100}"><span class="j6-O">${pc(M.p[1])}</span><small>ничья</small></div><div class="j6-b2" style="flex-grow:${M.p[2]*100}"><span class="j6-O">${pc(M.p[2])}</span><small>${tn(M.a,AN)}</small></div></div>
  <div class="j6-tl" style="margin-top:16px">${[['1X',`${HN} не проиграет`,M.p[0]+M.p[1],'var(--H)'],['X2',`${AN} не проиграет`,M.p[2]+M.p[1],'var(--A)'],['12','Кто-то победит',M.p[0]+M.p[2],'var(--y)']].map(([k,n,p,c])=>`<div class="j6-tlr"><span class="j6-t">${k}<small>${n}</small></span><span class="j6-tr"><i style="width:${p*100}%;background:${c}"></i></span><span class="j6-v">${pc(p)}</span></div>`).join('')}</div>
  <div class="j6-muted" style="margin-top:8px">Двойной шанс — сумма вероятностей двух исходов.</div>`;
 if(v==='tot')return `<div class="j6-tl">${[1.5,2.5,3.5,4.5].map(l=>{const p=l===2.5?pO25:pT(x=>x.h+x.a>l);return `<div class="j6-tlr"><span class="j6-t">Больше ${nf(l)}<small>меньше: ${pc(1-p)}</small></span><span class="j6-tr"><i style="width:${p*100}%"></i></span><span class="j6-v">${pc(p)}</span></div>`}).join('')}</div><p class="j6-muted" style="margin:12px 0 0">Тотал матча по ожидаемым голам модели.</p>`;
 return `<div class="j6-tl">${[[HN,0],[AN,1]].map(([n,i])=>[.5,1.5,2.5].map(l=>{const p=pT(x=>(i?x.a:x.h)>l);return `<div class="j6-tlr"><span class="j6-t">${tn(i?M.a:M.h,n)}<small>больше ${nf(l)}</small></span><span class="j6-tr"><i style="width:${p*100}%;background:${i?'var(--A)':'var(--H)'}"></i></span><span class="j6-v">${pc(p)}</span></div>`}).join('')).join('')}</div>`};
R.sc=v=>{const top=[...grid].sort((x,y)=>y.p-x.p);const mx=top[0].p;
 if(v==='top')return `<div class="j6-top5">${top.slice(0,5).map(s=>`<div><span class="j6-O">${s.h}:${s.a}</span><small>${nf(s.p*100)}%</small></div>`).join('')}</div>
 <div class="j6-tl">${[['Победа хозяев с разницей 2+',x=>x.h-x.a>=2],['Победа хозяев в один мяч',x=>x.h-x.a===1],['Ничья',x=>x.h===x.a],['Победа гостей в один мяч',x=>x.a-x.h===1],['Победа гостей с разницей 2+',x=>x.a-x.h>=2]].map(([n,fn])=>{const p=pT(fn);return `<div class="j6-tlr" style="grid-template-columns:1fr 120px 46px"><span style="font-size:13px;color:#cfcfcf">${n}</span><span class="j6-tr" style="height:10px"><i style="width:${Math.min(100,p*200)}%"></i></span><span class="j6-v" style="font-size:16px">${pc(p)}</span></div>`}).join('')}</div>`;
 let h='';for(let i=5;i>=0;i--){h+=`<b>${i}</b>`;for(let j=0;j<6;j++){const p=P(M.xg[0],i)*P(M.xg[1],j),t=p/mx;const c=i>j?'227,6,19':i<j?'42,167,184':'245,200,76';h+=`<i style="background:rgba(${c},${(.06+t*.8).toFixed(2)});color:${t>.6?'#fff':'rgba(255,255,255,.75)'}" title="${i}:${j} — ${nf(p*100)}%">${p>.015?Math.round(p*100):''}</i>`}}
 return `<div class="j6-heat j6-heat6">${h}<b></b>${[0,1,2,3,4,5].map(j=>`<b>${j}</b>`).join('')}<div class="j6-ax"><span>↑ голы «${HN}»</span><span>голы «${AN}» →</span></div></div><p class="j6-muted" style="margin:10px 0 0">Красное — победа хозяев, бирюзовое — гостей, жёлтое — ничья. Ярче — вероятнее.</p>`};
R.ln=v=>{let rows;
 if(v==='1x2'){const inv=M.odds.map(o=>1/o),s=inv.reduce((a,b)=>a+b);rows=[[tn(M.h,HN),'П1 · '+nf(M.odds[0],2),M.p[0],inv[0]/s],['Ничья','Х · '+nf(M.odds[1],2),M.p[1],inv[1]/s],[tn(M.a,AN),'П2 · '+nf(M.odds[2],2),M.p[2],inv[2]/s]]}
 else{const L=M.tot.line,po=pT(x=>x.h+x.a>L),pu=pT(x=>x.h+x.a<L),io=1/M.tot.o,iu=1/M.tot.u,s=io+iu;rows=[[`Больше ${nf(L)}`,'кэф '+nf(M.tot.o,2),po/(po+pu),io/s],[`Меньше ${nf(L)}`,'кэф '+nf(M.tot.u,2),pu/(po+pu),iu/s]]}
 return `<div class="j6-vs">${rows.map(([n,s,m,b])=>{const d=(m-b)*100,sc=x=>Math.min(x*100/80*100,100);return `<div class="j6-vr"><div class="j6-l">${n}<small>${s}</small></div><div class="j6-trk"><span class="j6-ln"></span><span class="j6-gp" style="left:${sc(Math.min(m,b))}%;width:${sc(Math.abs(m-b))}%"></span><span class="j6-pt j6-bk" style="left:${sc(b)}%"></span><span class="j6-pt j6-md" style="left:${sc(m)}%"></span></div><div class="j6-dl ${d>3?'j6-up':''}">${d>0?'+':''}${nf(d)} п.п.<small>модель ${pc(m)} · линия ${pc(b)}</small></div></div>`}).join('')}</div>${v==='tot'&&Number.isInteger(M.tot.line)?`<p class="j6-muted" style="margin:12px 0 0">При ровно ${M.tot.line} голах ставка на целый тотал возвращается, поэтому сравниваем без этого исхода.</p>`:''}`};
// факторы
const hHomeP=hH.n?hH.w/hH.n:0,form5=gs=>gs.slice(-5).reduce((s,g)=>s+pts(g),0),hF=form5(HG),aF=form5(AG);
const fct=[
 {s:hRest>aRest+1?'h':aRest>hRest+1?'a':'n',w:Math.min(5,Math.abs(hRest-aRest)+1),big:`${hRest} <small>vs</small> ${aRest}`,t:`<span class="j6-fb">Отдых.</span> Дней с прошлой игры. За две недели у хозяев ${in14(HG)} ${pl3(in14(HG),'матч','матча','матчей')}, у гостей ${in14(AG)}.`},
 {s:'h',w:hHomeP>.6?5:hHomeP>.4?3:2,big:`${hH.w}<small>/${hH.n}</small>`,t:`<span class="j6-fb">Дома.</span> ${HN} выигрывает дома ${pc(hHomeP)} матчей, ничьих — ${hH.d}.`},
 {s:hF>aF?'h':aF>hF?'a':'n',w:Math.min(5,Math.abs(hF-aF)/2+1|0),big:`${hF} <small>vs</small> ${aF}`,t:`<span class="j6-fb">Форма.</span> Очков за последние 5 матчей у ${HN} и ${AN} (максимум 15).`},
 {s:sA.gf>sH.gf?'a':'h',w:Math.min(5,2+Math.round(Math.abs(sA.gf-sH.gf)*3)),big:`${nf(Math.max(sA.gf,sH.gf))}`,t:`<span class="j6-fb">Атака.</span> ${sA.gf>sH.gf?AN:HN} забивает ${nf(Math.max(sA.gf,sH.gf))} за игру против ${nf(Math.min(sA.gf,sH.gf))} у соперника.`},
 {s:sH.ga<sA.ga?'h':'a',w:Math.min(5,2+Math.round(Math.abs(sA.ga-sH.ga)*3)),big:`${nf(Math.min(sH.ga,sA.ga))}`,t:`<span class="j6-fb">Оборона.</span> ${sH.ga<sA.ga?HN:AN} пропускает ${nf(Math.min(sH.ga,sA.ga))} за игру, соперник — ${nf(Math.max(sH.ga,sA.ga))}.`},
 ...(sH.pos!=null&&sA.pos!=null?[{s:Math.abs(sH.pos-sA.pos)<3?'n':sH.pos>sA.pos?'h':'a',w:Math.min(5,1+Math.round(Math.abs(sH.pos-sA.pos)/4)),big:`${Math.round(Math.max(sH.pos,sA.pos))}<small>%</small>`,t:`<span class="j6-fb">Владение.</span> В среднем за матч: ${Math.round(sH.pos)}% у ${HN} и ${Math.round(sA.pos)}% у ${AN}.`}]:[]),
 ...(sH.sot!=null&&sA.sot!=null?[{s:Math.abs(sH.sot-sA.sot)<.4?'n':sH.sot>sA.sot?'h':'a',w:Math.min(5,1+Math.round(Math.abs(sH.sot-sA.sot)*1.5)),big:`${nf(Math.max(sH.sot,sA.sot))}`,t:`<span class="j6-fb">Удары в створ.</span> За матч: ${nf(sH.sot)} у ${HN} и ${nf(sA.sot)} у ${AN}.`}]:[]),
 {s:H.place&&A.place&&!cup?(H.place<A.place?'h':'a'):(H.axes[5]>A.axes[5]?'h':'a'),w:H.place&&A.place?Math.min(5,1+Math.round(Math.abs(H.place-A.place)/4)):3,big:H.place&&A.place?`${H.place} <small>vs</small> ${A.place}`:`${H.axes[5]} <small>vs</small> ${A.axes[5]}`,t:H.place&&A.place?`<span class="j6-fb">Таблица.</span> Места в своих чемпионатах: ${HN} — ${H.place}-е, ${AN} — ${A.place}-е.`:`<span class="j6-fb">Очки.</span> Рейтинг набранных очков относительно лиги.`}];
$('#p-facts').innerHTML=fct.map(x=>`<div class="j6-fact j6-rv"><span class="j6-tag">${x.s==='n'?'Нейтрально':`<img src="${em(x.s==='h'?M.h:M.a)}" alt="">${x.s==='h'?HN:AN}`}</span><div class="j6-O">${x.big}</div><p>${x.t}</p><div class="j6-meter">${[1,2,3,4,5].map(i=>`<i style="background:${i<=x.w?(x.s==='a'?'var(--A)':x.s==='h'?'var(--H)':'#666'):''}"></i>`).join('')}</div></div>`).join('');
// радар: в еврокубках — рейтинг внутри турнира, если он есть у обеих команд
const useCup=cup&&H.cx?.[M.lg]?.axes&&A.cx?.[M.lg]?.axes;
const AX=useCup?F.axesCup:F.axes,HX=useCup?H.cx[M.lg].axes:H.axes,AXa=useCup?A.cx[M.lg].axes:A.axes;
R.rd=v=>{const n=AX.length,cx=220,cy=200,r=140;const pt=(i,val)=>{const an=-Math.PI/2+i*2*Math.PI/n,k=val/100*r;return[cx+Math.cos(an)*k,cy+Math.sin(an)*k]};
 let g='';for(const q of [25,50,75,100])g+=`<polygon points="${AX.map((_,i)=>pt(i,q).join(',')).join(' ')}" fill="none" stroke="rgba(255,255,255,${q===100?.18:.07})"/>`;
 AX.forEach((a,i)=>{const [x,y]=pt(i,100),[lx,ly]=pt(i,122);g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.07)"/><text x="${lx}" y="${ly+4}" text-anchor="${Math.abs(lx-cx)<10?'middle':lx>cx?'start':'end'}">${a}</text>`});
 const poly=(ax,c,o)=>`<polygon class="j6-poly" points="${ax.map((val,i)=>pt(i,val).join(',')).join(' ')}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`+ax.map((val,i)=>{const [x,y]=pt(i,val);return `<circle cx="${x}" cy="${y}" r="3.5" fill="${c}"/>`}).join('');
 if(v!=='a')g+=poly(HX,HC,v==='h'?.35:.18);if(v!=='h')g+=poly(AXa,AC,v==='a'?.35:.18);
 const list=v==='both'?null:(v==='h'?HX:AXa);
 return `<svg class="j6-radar" viewBox="-50 0 540 400">${g}</svg>`+(list?`<div class="j6-tl" style="margin-top:6px">${AX.map((a,i)=>`<div class="j6-tlr" style="grid-template-columns:110px 1fr 40px"><span style="font-size:13px">${a}</span><span class="j6-tr" style="height:8px"><i style="width:${list[i]}%;background:${v==='h'?'var(--H)':'var(--A)'}"></i></span><span class="j6-v" style="font-size:15px">${list[i]}</span></div>`).join('')}</div>`:`<p class="j6-muted" style="text-align:center;margin:0">Рейтинг 0–100 ${useCup?'среди участников турнира':'относительно своей лиги'}. Нажмите на команду, чтобы увидеть цифры.</p>`)};
// сравнение
R.cmp=v=>{let a,b,sub='';
 if(v==='season'){a=sH;b=sA}else if(v==='l10'){a=stat(HG.slice(-10));b=stat(AG.slice(-10))}else if(v==='l5'){a=stat(HG.slice(-5));b=stat(AG.slice(-5))}else{a=hH;b=aA;sub=`<p class="j6-muted" style="margin:10px 0 0">${HN} — ${a.n} домашних матчей, ${AN} — ${b.n} выездных.</p>`}
 const row=(n,x,y,hi,fmt)=>{if(x==null||y==null)return '';const best=hi===null?'':(hi?(x>y?'h':x<y?'a':''):(x<y?'h':x>y?'a':''));const s=(x+y)||1;return `<div class="j6-crow"><span class="j6-v ${best==='h'?'j6-best':''}">${fmt(x)}</span><div class="j6-mid"><span>${n}</span><div class="j6-dual"><i style="flex-grow:${x/s}"></i><i style="flex-grow:${y/s}"></i></div></div><span class="j6-v j6-r ${best==='a'?'j6-best':''}">${fmt(y)}</span></div>`};
 const r0=x=>Math.round(x);
 return row('Матчей',a.n,b.n,null,x=>x)+row('Побед',a.wp,b.wp,true,pc)+row('Ничьих',a.d,b.d,null,x=>x)+row('Очков за игру',a.pts/(a.n||1),b.pts/(b.n||1),true,x=>nf(x,2))+row('Забивают за игру',a.gf,b.gf,true,x=>nf(x))+row('Пропускают за игру',a.ga,b.ga,false,x=>nf(x))+row('Тотал больше 2,5',a.o25,b.o25,null,pc)+row('Обе забили',a.btts,b.btts,null,pc)+row('Сухие матчи',a.cs,b.cs,true,x=>x)+row('Владение мячом',a.pos,b.pos,true,x=>r0(x)+'%')+row('Удары в створ за игру',a.sot,b.sot,true,x=>nf(x))+row('Угловые за игру',a.cor,b.cor,null,x=>nf(x))+sub};
// форма
let FN='5',FV='all';
const formP=()=>{const one=(t,gs,slug)=>{let g=gs.filter(x=>FV==='all'||(FV==='home'?x.h:!x.h));g=FN==='all'?g:g.slice(-+FN);const s=stat(g);
 const L={W:'В',D:'Н',L:'П'},C={W:'W',D:'O',L:'L'};return `<div><div class="j6-th"><span><img class="j6-cr" src="${em(slug)}" alt="">${t.n}</span><span class="j6-muted" style="font:500 13px var(--tx)">${s.w}–${s.d}–${s.l}</span></div>
 <div class="j6-chips">${g.slice().reverse().map(x=>{const r=res(x);return `<div class="j6-chip j6-${C[r]} ${x.h?'j6-home':''}" title="${x.h?t.n+' — '+nm(x.o):nm(x.o)+' — '+t.n}, ${dd(x.d)}${x.c?', '+lgShort(x.c):''}"><span class="j6-r">${L[r]}</span><img src="${em(x.o)}" alt="" loading="lazy"><b>${x.gf}:${x.ga}</b><small>${dd(x.d)}${x.c?' · '+lgShort(x.c):''}</small></div>`}).join('')||'<span class="j6-muted">Нет матчей</span>'}</div>
 <div class="j6-fsum"><div><b>${s.pts}</b>очков</div><div><b>${nf(s.gf)}</b>забивают</div><div><b>${nf(s.ga)}</b>пропускают</div><div><b>${pc(s.o25)}</b>тотал 2,5+</div></div></div>`};
 $('#p-form').innerHTML=one(H,HG,M.h)+one(A,AG,M.a);$$('#p-form .j6-chips').forEach(c=>{const upd=()=>c.classList.toggle('j6-end',c.scrollLeft+c.clientWidth>=c.scrollWidth-4);upd();c.addEventListener('scroll',upd,{passive:true});let x0=null,s0=0;c.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;x0=e.clientX;s0=c.scrollLeft;c.classList.add('j6-drag')});addEventListener('pointermove',e=>{if(x0!==null)c.scrollLeft=s0-(e.clientX-x0)});addEventListener('pointerup',()=>{x0=null;c.classList.remove('j6-drag')})});$('#p-form').classList.remove('j6-pane');void $('#p-form').offsetWidth;$('#p-form').classList.add('j6-pane')};
// график
R.ch=v=>{const ser=gs=>{let c=0,gf=0;return gs.map((g,i)=>{if(v==='pts')c+=pts(g);else if(v==='gd')c+=g.gf-g.ga;else{gf+=g.gf;c=gf/(i+1)}return c})};
 const s1=ser(HG),s2=ser(AG),all=[...s1,...s2,0];let mn=Math.min(...all),mx=Math.max(...all);if(mx===mn)mx=mn+1;const n=Math.max(s1.length,s2.length,2);
 const W=Math.max(300,($('#p-ch')||{}).clientWidth||1000),Hh=W<600?200:240,pl=36,pr=14,pt=14,pb=26,X=i=>pl+i/(n-1)*(W-pl-pr),Y=y=>pt+(1-(y-mn)/(mx-mn))*(Hh-pt-pb);
 const path=s=>s.map((y,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ');
 let g='';for(let k=0;k<=4;k++){const y=mn+(mx-mn)*k/4;g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(y)}" y2="${Y(y)}" stroke="rgba(255,255,255,.06)"/><text x="${pl-8}" y="${Y(y)+4}" text-anchor="end">${v==='gpg'?nf(y):Math.round(y)}</text>`}
 for(let i=0;i<n;i+=(W<600?5:2))g+=`<text x="${X(i)}" y="${Hh-6}" text-anchor="middle">${i+1}</text>`;
 const end=(s,c)=>s.length?`<circle cx="${X(s.length-1)}" cy="${Y(s.at(-1))}" r="5" fill="${c}"/>`:'';
 const last=s=>s.length?(v==='gpg'?nf(s.at(-1)):s.at(-1)):'—';
 return `<svg class="j6-chart" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="xMidYMid meet">${g}<path d="${path(s1)}" fill="none" stroke="var(--H)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="${path(s2)}" fill="none" stroke="var(--A)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>${end(s1,'var(--H)')}${end(s2,'var(--A)')}</svg>
 <div class="j6-leg"><span><i style="background:var(--H)"></i><img class="j6-sc" src="${em(M.h)}" alt="">${HN}: ${last(s1)}</span><span><i style="background:var(--A)"></i><img class="j6-sc" src="${em(M.a)}" alt="">${AN}: ${last(s2)}</span><span>по оси X — номер матча в сезоне, все турниры</span></div>`};
// бомбардиры и карточки
let SM='lg',PT='both',CDT='both',PID={},RU={};
/* русские имена и ссылки на профили: data/pid/<клуб>.json (имя → id) + names_ru*.json (id → имя) */
const ruName=n=>{const id=PID[n],r=id&&RU[id];if(!r)return n;const q=r.replace(/\s*\(.*\)\s*$/,'');const m=q.match(/^([^,]+),\s*(.+)$/);return m?m[2]+' '+m[1]:q};
const pName=n=>{const id=PID[n];return id?`<a class="j6-pa" href="/football/player.html?id=${encodeURIComponent(id)}">${ruName(n)}</a>`:ruName(n)};
const scOf=(t,slug)=>(SM==='cup'?(t.scx?.[M.lg]||[]):(t.sc||[])).map(p=>({...p,t:slug}));
const plP=()=>{let L=[];if(PT!=='a')L.push(...scOf(H,M.h));if(PT!=='h')L.push(...scOf(A,M.a));
 L=L.filter(p=>p.g>0).sort((x,y)=>y.g-x.g||x.p-y.p).slice(0,8);const mx=Math.max(...L.map(p=>p.g),1);
 $('#p-pl').innerHTML=`<div class="j6-pane">${L.map((p,i)=>`<div class="j6-pl"><em>${i+1}</em><img class="j6-cr" src="${em(p.t)}" alt=""><div>${pName(p.n)}<small>${nm(p.t)}${p.p?` · с пенальти: ${p.p}`:''}</small></div><div class="j6-bb"><i style="width:${p.g/mx*90}px;background:${p.t===M.h?'var(--H)':'var(--A)'}"></i><b>${p.g}</b></div></div>`).join('')||'<p class="j6-muted">Нет данных</p>'}</div>`};
const cdP=()=>{let L=[];if(CDT!=='a')L.push(...(H.cd||[]).map(p=>({...p,t:M.h})));if(CDT!=='h')L.push(...(A.cd||[]).map(p=>({...p,t:M.a})));
 L=L.sort((x,y)=>(y.r*2+y.y)-(x.r*2+x.y)).slice(0,8);
 $('#p-cd').innerHTML=`<div class="j6-pane">${L.map((p,i)=>`<div class="j6-pl"><em>${i+1}</em><img class="j6-cr" src="${em(p.t)}" alt=""><div>${pName(p.n)}<small>${nm(p.t)}</small></div><div class="j6-bb j6-cards">${'<i class="j6-yc"></i>'.repeat(Math.min(p.y,6))}${'<i class="j6-rc"></i>'.repeat(Math.min(p.r,3))}<b>${p.y}${p.r?'+'+p.r:''}</b></div></div>`).join('')||'<p class="j6-muted">Нет данных</p>'}</div><p class="j6-muted" style="margin:12px 0 0">Жёлтые и красные карточки в чемпионате. 5 жёлтых обычно означают пропуск матча.</p>`};
// составы: переносим готовые блоки страницы (ожидаемые составы, потери)
{const box=$('#p-xi');const src=$$('main>section.fc-sec').filter(s=>s.querySelector('.xi-box,.inj-box')||/состав|не сыграют|травм/i.test((s.querySelector('h2')||{}).textContent||''));
 if(src.length)src.forEach(s=>{s.classList.add('j6-moved');box.append(s)});else{$('#s-xi').remove();$$('a[href="#s-xi"]').forEach(a=>a.remove())}}
// личные встречи
const hh=[];const seen=new Set();
const key=[M.h,M.a].sort().join('|');
HG.filter(g=>g.o===M.a).forEach(g=>{seen.add(g.d.slice(0,10));hh.push({d:g.d.slice(0,10),hh:g.h,gf:g.gf,ga:g.ga,ss:1,c:g.c})});
(F.h2h?.[key]||[]).forEach(r=>{if(seen.has(r.d))return;seen.add(r.d);const hm=r.h===M.h;hh.push({d:r.d,hh:hm?1:0,gf:hm?r.hs:r.as,ga:hm?r.as:r.hs,ss:r.s===F.season?1:0})});
hh.sort((x,y)=>y.d.localeCompare(x.d));
R.hh=v=>{const L=hh.filter(m=>v==='all'||(v==='h'?m.hh:v==='a'?!m.hh:m.ss));const w=L.filter(m=>m.gf>m.ga).length,d=L.filter(m=>m.gf===m.ga).length,n=L.length||1;
 const wd=k=>k===1?'встреча':k>1&&k<5?'встречи':'встреч';
 return `<div class="j6-card j6-hs j6-rv j6-in"><div class="j6-muted">${L.length} ${wd(L.length)} · победы ${HN} : ничьи : победы ${AN}</div><div class="j6-big">${w}<i>:</i>${d}<i>:</i>${L.length-w-d}</div><div style="display:flex;gap:22px;font:600 15px var(--hd,'Oswald');flex-wrap:wrap"><span class="j6-cH">${tn(M.h,HN)}</span><span class="j6-cA">${tn(M.a,AN)}</span></div>
 <div class="j6-hstat"><div><b>${nf(L.reduce((s,m)=>s+m.gf+m.ga,0)/n)}</b>голов за матч</div><div><b>${L.filter(m=>m.gf+m.ga>2.5).length}</b>с тоталом 2,5+</div><div><b>${L.filter(m=>m.gf>0&&m.ga>0).length}</b>обе забили</div><div><b>${L.length?dd(L[0].d):'—'}</b>последняя встреча</div></div></div>
 <div class="j6-card j6-rv j6-in">${L.map(m=>{const hn=m.hh?HN:AN,an=m.hh?AN:HN,hs=m.hh?m.gf:m.ga,as=m.hh?m.ga:m.gf;return `<div class="j6-hl"><span class="j6-d">${ddy(m.d)}</span><span class="${hs>as?'j6-won':'j6-lost'}">${tn(m.hh?M.h:M.a,hn)}</span><span class="j6-s">${hs}:${as}${m.c?`<small>${lgShort(m.c)}</small>`:''}</span><span class="j6-t2 ${as>hs?'j6-won':'j6-lost'}">${tn(m.hh?M.a:M.h,an)}</span></div>`}).join('')||'<p class="j6-muted">Команды ещё не встречались</p>'}</div>`};
// календарь
R.cl=v=>{const t=v==='h'?H:A;const up=(t.games||[]).filter(g=>g.gf==null&&g.d.slice(0,10)>M.date).slice(0,5);
 const pw=g=>g.k?(()=>{const p=(1/g.k[0])/(1/g.k[0]+1/g.k[2]);return g.h?p:1-p})():g.pr?(g.h?g.pr[0]:g.pr[2]):null;
 const diff=up.map(pw).filter(p=>p!=null);
 return `<div class="j6-cal">${up.map(g=>{const vals=g.k||g.pr;const fi=vals?(vals[0]>vals[2]===!g.k?0:2):-1;const fi2=vals?(g.k?(g.k[0]<g.k[2]?0:2):(g.pr[0]>g.pr[2]?0:2)):-1;
  return `<div class="j6-cm"><span class="j6-d"><b>${dd(g.d)}</b>${g.d.slice(11,16)} МСК${g.c?` · ${lgShort(g.c)}`:''}</span><span class="j6-o"><img class="j6-cr" src="${em(g.o)}" alt="">${g.h?'дома':'в гостях'} — ${nm(g.o)}</span><span class="j6-k">${vals?vals.map((k,i)=>`<span class="${i===fi2?'j6-f':''}">${g.k?nf(k,2):pc(k)}</span>`).join(''):''}</span></div>`}).join('')||'<p class="j6-muted">Нет данных</p>'}</div>
 ${diff.length?`<div class="j6-diff">Шансы ${t.n} на победу:<span class="j6-dots">${diff.map(p=>`<i title="${pc(p)}" style="background:${p>.55?'#fff':p>.45?'#777':'#333'}"></i>`).join('')}</span><span>${diff.filter(p=>p>.55).length} из ${diff.length} — фаворит</span></div>`:''}`};
// матчи этого дня
{const seenD=new Set(),day=[];
 const add=(h,a,t)=>{const id=h+'|'+a;if(seenD.has(id)||(h===M.h&&a===M.a))return;seenD.add(id);day.push([h,a,t,mlink(M.lg,M.date,h,a)])};
 (F.up||[]).filter(u=>u.lg===M.lg&&u.t.slice(0,10)===M.date).forEach(u=>add(u.h,u.a,u.t.slice(11,16)));
 for(const k of (LG.ids||[])){const t=T[k];if(!t)continue;for(const g of (t.games||[])){if(g.h&&g.d.slice(0,10)===M.date&&((g.c||t.lg)===M.lg))add(k,g.o,g.d.slice(11,16))}}
 day.sort((x,y)=>x[2].localeCompare(y[2]));
 if(!day.length)$('#m6dayh').textContent='Прогнозы: '+LG.name;
 $('#m6day').innerHTML=day.map(x=>`<a class="j6-dm" href="${x[3]}"><span class="j6-dmt">${tn(x[0])}${tn(x[1])}</span><span>${x[2]}</span></a>`).join('')+`<a class="j6-dm" href="${fcLink(M.lg)}"><b>Все прогнозы: ${LG.name}</b><span>→</span></a>`}

/* ---------- переключатели ---------- */
const render=(id,v)=>{const el=$('#p-'+id);if(!el||!R[id])return;if(id==='hh'){el.innerHTML=R[id](v);el.classList.remove('j6-pane');void el.offsetWidth;el.classList.add('j6-pane');return}el.innerHTML=`<div class="j6-pane">${R[id](v)}</div>`};
if(!M.odds&&!M.tot){const sl=$('#s-line');if(sl)sl.remove();$$('a[href="#s-line"]').forEach(a=>a.remove())}
$$('.j6-seg').forEach(s=>{const id=s.dataset.seg;s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('button',s).forEach(x=>x.classList.toggle('j6-on',x===b));const v=b.dataset.v;
 if(id==='fn'){FN=v;formP()}else if(id==='fv'){FV=v;formP()}else if(id==='sm'){SM=v;plP()}else if(id==='pt'){PT=v;plP()}else if(id==='cd'){CDT=v;cdP()}else render(id,v)});
 if(R[id])render(id,$('button.j6-on',s).dataset.v)});
formP();plP();cdP();
Promise.all([...[M.h,M.a].map(t=>fetch(`/football/data/pid/${t}.json`).then(r=>r.ok?r.json():{}).catch(()=>({}))),...['names_ru','names_ru_fm'].map(f=>fetch(`/football/data/${f}.json`).then(r=>r.ok?r.json():{}).catch(()=>({})))]).then(([a,b,r1,r2])=>{PID={...a,...b};for(const k in r2)if(r2[k])RU[k]=r2[k];for(const k in r1)if(r1[k])RU[k]=r1[k];plP();cdP()});let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const b=document.querySelector('[data-seg="ch"] button.j6-on');if(b)render('ch',b.dataset.v)},200)});

/* ---------- опрос ---------- */
const K='m6poll-'+M.lg+'-'+M.date+'-'+M.h+'-'+M.a,txt={1:`Вы за «${HN}» — модель даёт ${pc(M.p[0])}${fav===0?', это её фаворит':''}.`,x:`Вы ждёте ничью — модель даёт ${pc(M.p[1])}.`,2:`Вы за «${AN}» — модель даёт ${pc(M.p[2])}${fav===1?', это её фаворит':''}.`};
const show=v=>{$$('#pb button').forEach(b=>b.classList.toggle('j6-sel',b.dataset.v===v));$('#pres').textContent=txt[v]+' Голос сохранён на этом устройстве.';$('#pres').classList.add('j6-on')};
try{const s=localStorage.getItem(K);if(s)show(s)}catch(e){}
$$('#pb button').forEach(b=>b.onclick=()=>{try{localStorage.setItem(K,b.dataset.v)}catch(e){}show(b.dataset.v)});

/* ---------- навигация и появление ---------- */
const nav=$('#m6nav');
const place=()=>{const hd=$('header'),mb=$('.mbar.on');const h=hd?Math.max(0,hd.getBoundingClientRect().bottom):64;
 const top=mb&&getComputedStyle(mb).visibility!=='hidden'?Math.max(h,mb.getBoundingClientRect().bottom):h;
 nav.style.top=Math.round(top)+'px';nav.classList.toggle('j6-stuck',nav.getBoundingClientRect().top<=top+1)};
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
