/* JARVIS · раскрытый блок матча v7 (черновик 11.12, draft/match-block).
   Подменяет содержимое раскрытой строки матча (.match .xd) на страницах «Хоккей» (КХЛ и НХЛ):
   дуэль в цветах клубов, ключевые факты, расчёт модели против линии, форма с графиком, личные встречи, сравнение команд.
   Страницу генерирует бот — поэтому это отдельный файл-надстройка: ищет .xd без data-x7 и перерисовывает.
   Данные только читаем: JVL (data/lines.js, model.js, today.js), JV_TEAMS (assets/data/teams-lite.js), JV_EMPL (plates.js). */
(()=>{
'use strict';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const f=(v,d=1)=>v==null||isNaN(v)?'—':(+v).toFixed(d).replace('.',',');
const P=v=>Math.round(v*100);
const TT=()=>(window.JV_TEAMS||{}).teams||{};
const NM=s=>((window.JV_TEAMS||{}).names||{})[s]||(TT()[s]||{}).name||s;
const EM=(s,c='')=>`<img class="x7-em${c?' '+c:''}" src="/assets/em/s/${encodeURIComponent(s)}.webp" alt="" loading="lazy" width="64" height="64">`;
const dd=t=>`${t.slice(8,10)}.${t.slice(5,7)}`;
const plural=(n,a,b,c)=>{n=Math.abs(n)%100;const k=n%10;return n>10&&n<20?c:k>1&&k<5?b:k===1?a:c};
const hhmm=t=>{const ms=Date.parse(t);return isNaN(ms)?'':new Date(ms+3*3600e3).toISOString().slice(11,16)};

/* цвета клубов: подложка эмблемы (plates.js) или первый цвет из палитры; если у соперников похожие — у гостей второй цвет */
const hex=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return null;const n=parseInt(m[1],16);return[n>>16&255,n>>8&255,n&255]};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
const usable=c=>{const r=hex(c);if(!r)return false;const l=lum(r);return l>.02&&l<.8};
function colorsOf(s){const T=TT()[s]||{},pl=(window.JV_EMPL||{})[s],out=[];
 if(pl&&usable(pl[1]))out.push(pl[1]);(T.colors||[]).forEach(c=>{if(usable(c)&&!out.includes(c.toLowerCase())&&!out.includes(c))out.push(c)});
 if(!out.length)out.push('#2a3f6b');return out}
function pair(h,a){const H=colorsOf(h),A=colorsOf(a),ch=H[0];let ca=A.find(c=>dist(hex(c),hex(ch))>110);if(!ca)ca=dist(hex(A[0]),hex(ch))>110?A[0]:'#3b4552';return[ch,ca]}
const onC=c=>{const r=hex(c);return r&&lum(r)>.38?'#10161f':'#fff'};

/* матчи и результаты */
const played=g=>g.gf!=null&&g.ga!=null;
const games=s=>((TT()[s]||{}).games||[]).filter(played).sort((x,y)=>x.d<y.d?1:-1);
const rOf=g=>g.gf>g.ga?'w':g.x?'o':'l';
function streak(G){if(!G.length)return null;const w=G[0].gf>G[0].ga;let n=0;for(const g of G){if((g.gf>g.ga)!==w)break;n++}return{w,n}}
function h2hList(m){const A=TT()[m.h];const cur=games(m.h).filter(g=>g.o===m.a).map(g=>({d:g.d,h:g.h,gf:g.gf,ga:g.ga,x:g.x||''})),seen=new Set(cur.map(g=>g.d.slice(0,10)));
 const old=((((A||{}).h2h)||{})[m.a]||[]).map(r=>({d:r[0],h:r[1],gf:r[2],ga:r[3],x:r[4]||''})).filter(g=>!seen.has(g.d.slice(0,10)));
 return cur.concat(old).sort((a,b)=>a.d<b.d?1:-1)}

/* — секции — */
function duel(m,C){const md=m.md,T=[TT()[m.h]||{},TT()[m.a]||{}],S=[m.h,m.a],N=[m.hn,m.an];
 let w1=md&&md.w1!=null?md.w1:md?md.p1+md.x/2:null,w2=md&&md.w2!=null?md.w2:md?md.p2+md.x/2:null;
 if(w1!=null){const s=w1+w2;w1/=s;w2/=s}
 const side=(i)=>{const t=T[i],G=games(S[i]),l5=G.slice(0,5).reverse(),rec=i===0?(t.tr&&t.tr.home):(t.tr&&t.tr.away);
  return `<div class="x7-side ${i?'a':'h'}" style="--c:${C[i]}">
   <div class="x7-id">${EM(S[i],'big')}<div><b>${esc(N[i])}</b><small>${t.place?`${t.place}-е место${t.conf?' · '+esc(t.conf):''}`:''}${t.pts!=null?` · ${t.pts} ${plural(t.pts,'очко','очка','очков')}`:''}</small></div></div>
   <div class="x7-meta"><span class="x7-form" aria-label="последние 5 матчей">${l5.map(g=>{const r=rOf(g);return `<i class="${r}" title="${esc((r==='w'?'Победа над ':'Поражение от ')+NM(g.o)+' '+g.gf+':'+g.ga+(g.x?' '+g.x:''))}">${r==='w'?'В':'П'}</i>`}).join('')}</span>
   ${rec?`<span class="x7-rec">${i?'в гостях':'дома'} <b>${rec[0]}–${rec[1]}</b></span>`:''}</div></div>`};
 const mid=w1==null?`<div class="x7-mid"><p class="x7-none">Расчёта модели на этот матч пока нет</p></div>`:
  `<div class="x7-mid"><span class="x7-cap">Шансы на победу по модели <small>с овертаймом и буллитами</small></span>
   <div class="x7-split"><b style="--c:${C[0]};--o:${onC(C[0])};flex-basis:${(w1*100).toFixed(1)}%">${P(w1)}%</b><b style="--c:${C[1]};--o:${onC(C[1])};flex-basis:${(w2*100).toFixed(1)}%">${P(w2)}%</b></div>
   <span class="x7-sub">в основное время: П1 ${P(md.p1)}% · Х ${P(md.x)}% · П2 ${P(md.p2)}%</span></div>`;
 return `<section class="x7-duel" style="--ch:${C[0]};--ca:${C[1]}">${side(0)}${mid}${side(1)}</section>`}

function facts(m){const out=[],S=[m.h,m.a],N=[m.hn,m.an],T=S.map(s=>TT()[s]||{});
 S.forEach((s,i)=>{const G=games(s),st=streak(G);
  if(st&&st.n>=3)out.push({t:st.w?'up':'down',ic:st.w?'🔥':'❄️',em:s,b:`${st.n} ${st.w?plural(st.n,'победа','победы','побед'):plural(st.n,'поражение','поражения','поражений')} подряд`,s:N[i]});
  else{const l10=G.slice(0,10),w=l10.filter(g=>g.gf>g.ga).length;if(l10.length>=8&&(w>=7||w<=3))out.push({t:w>=7?'up':'down',em:s,b:`${w} ${plural(w,'победа','победы','побед')} в ${l10.length} последних`,s:N[i]})}});
 const hr=T[0].tr&&T[0].tr.home,ar=T[1].tr&&T[1].tr.away;
 if(hr&&ar){const ph=hr[0]/(hr[0]+hr[1]||1),pa=ar[0]/(ar[0]+ar[1]||1);
  if(ph>=.6)out.push({t:'up',em:S[0],b:`дома ${hr[0]}–${hr[1]}`,s:N[0]});
  if(pa>=.6)out.push({t:'up',em:S[1],b:`в гостях ${ar[0]}–${ar[1]}`,s:N[1]});
  if(pa<=.35&&ar[0]+ar[1]>=5)out.push({t:'down',em:S[1],b:`в гостях только ${ar[0]}–${ar[1]}`,s:N[1]})}
 const L=h2hList(m);if(L.length>=3){const hw=L.filter(g=>(g.h?g.gf>g.ga:g.ga>g.gf)).length,aw=L.length-hw;
  out.push({t:'h2h',b:`${hw}:${aw} в личных`,s:`${L.length} ${plural(L.length,'встреча','встречи','встреч')} за 3 сезона`,pair:1});
  const tl=m.ln&&m.ln.tot||m.md&&m.md.tot;if(tl){const ov=L.filter(g=>g.gf+g.ga>tl).length;if(ov>=L.length*.66||ov<=L.length*.34)out.push({t:'tot',b:`ТБ ${f(tl)} в ${ov} из ${L.length}`,s:'в личных встречах'})}}
 if(m.md&&m.ln){const fl=window.JVL.fair(m.ln),mo=[m.md.p1,m.md.x,m.md.p2],lab=['П1','Х','П2'];let bi=-1,bd=0;
  mo.forEach((p,i)=>{const d=p-fl[i];if(d>bd){bd=d;bi=i}});
  if(bi>=0&&bd>=.04)out.push({t:'val',b:`${lab[bi]}: модель выше линии на ${P(bd)} п.п.`,s:`${P(mo[bi])}% против ${P(fl[bi])}% у линии`})}
 if(T[0].tr&&T[1].tr&&T[0].tr.tot&&T[1].tr.tot){const avg=(T[0].tr.tot+T[1].tr.tot)/2,tl=m.ln&&m.ln.tot;
  out.push({t:'tot',b:`Средний тотал ${f(avg,1)}`,s:`в матчах обеих команд${tl?` · линия ${f(tl)}`:''}`})}
 if(!out.length)return'';
 const icon={up:'<svg viewBox="0 0 24 24"><path d="M4 16l6-6 4 4 6-7"/><path d="M15 7h5v5"/></svg>',down:'<svg viewBox="0 0 24 24"><path d="M4 8l6 6 4-4 6 7"/><path d="M15 17h5v-5"/></svg>',
  h2h:'<svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',tot:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',val:'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>'};
 out.sort((a,b)=>(b.t==='val')-(a.t==='val'));
 return `<section class="x7-facts" aria-label="Ключевые факты">${out.slice(0,5).map(x=>`<div class="x7-f ${x.t}"><span class="ic">${x.em?EM(x.em):icon[x.t]}</span><span><b>${esc(x.b)}</b><small>${esc(x.s)}</small></span>${x.em?`<span class="tr">${icon[x.t]}</span>`:''}</div>`).join('')}</section>`}

function model(m,C){const md=m.md,ln=m.ln;if(!md)return `<section class="x7-b x7-model"><h4>Расчёт модели</h4><p class="x7-none">Расчёта модели на этот матч пока нет.</p></section>`;
 const fl=ln?window.JVL.fair(ln):null,mo=[md.p1,md.x,md.p2],K=ln?[ln.p1,ln.x,ln.p2]:[],best=mo.indexOf(Math.max(...mo));
 const lab=[[m.h,'П1',m.hn,C[0]],[null,'Х','Ничья',null],[m.a,'П2',m.an,C[1]]];
 const tile=(i)=>{const [s,l,n,c]=lab[i],d=fl?mo[i]-fl[i]:null,cls=d==null?'':d>=.03?'pos':d<=-.03?'neg':'eq';
  return `<div class="x7-o${i===best?' best':''}" style="--c:${c||'#8a94a3'}"><div class="x7-oh">${s?EM(s):'<span class="x7-x">Х</span>'}<span>${l}<small>${esc(n)}</small></span></div>
   <b class="x7-op">${P(mo[i])}<i>%</i></b><span class="x7-ob"><i style="width:${P(mo[i])}%"></i>${fl?`<u style="left:${(fl[i]*100).toFixed(1)}%" title="линия"></u>`:''}</span>
   <span class="x7-ol">${K[i]?`кэф <b>${f(K[i],2)}</b> · линия ${P(fl[i])}%`:'линии нет'}</span>${d!=null?`<span class="x7-d ${cls}">${d>0?'+':''}${P(d)} п.п.</span>`:''}</div>`};
 const lam=md.lam;
 const xg=lam?`<div class="x7-xg"><span class="x7-cap">Ожидаемые шайбы</span><div class="x7-sb">${EM(m.h)}<b style="--c:${C[0]}">${f(lam[0],2)}</b><i>:</i><b style="--c:${C[1]}">${f(lam[1],2)}</b>${EM(m.a)}</div><small>вместе <b>${f(lam[0]+lam[1],2)}</b>${ln&&ln.tot?` · линия тотала ${f(ln.tot)}`:''}</small></div>`:'';
 const tots=md.totals?Object.entries(md.totals).map(([k,p])=>[+k,p]).sort((a,b)=>a[0]-b[0]):md.tot&&md.over!=null?[[md.tot,md.over]]:[];
 const ft=ln?window.JVL.fairTot(ln):null;
 const tot=tots.length?`<div class="x7-tot"><span class="x7-cap">Тотал: вероятность «больше» по модели</span><div class="x7-chips">${tots.map(([k,p])=>{const isL=ln&&ln.tot===k;
   return `<div class="x7-c${isL?' ln':''}" style="--h:${Math.round(p*100)}"><span>ТБ ${f(k)}</span><b>${P(p)}%</b>${isL&&ft!=null?`<small>линия: Б ${f(ln.over,2)} · М ${f(ln.under,2)} (${P(ft)}%)</small>`:isL?'<small>линия</small>':''}</div>`}).join('')}</div></div>`:'';
 return `<section class="x7-b x7-model"><h4>Расчёт модели <span class="note">${md.t?'от '+hhmm(md.t)+' МСК':''}</span></h4>
  <span class="x7-cap">Исход в основное время <small>столбик — модель, черта — линия</small></span>
  <div class="x7-out">${[0,1,2].map(tile).join('')}</div>${xg}${tot}</section>`}

function form(m,C){const col=(s,n,c)=>{const G=games(s),l10=G.slice(0,10),w=l10.filter(g=>g.gf>g.ga).length;
  const gf=l10.reduce((a,g)=>a+g.gf,0),ga=l10.reduce((a,g)=>a+g.ga,0),k=l10.length||1;
  const ch=l10.slice().reverse().map(g=>{const r=g.gf>g.ga?'w':'l';
   return `<span class="${r}${g.x?' x':''}" title="${esc((r==='w'?'Победа над ':'Поражение от ')+NM(g.o)+' '+g.gf+':'+g.ga+(g.x?' '+g.x:'')+' · '+dd(g.d))}"><i>${r==='w'?'В':'П'}${g.x?`<small>${esc(g.x)}</small>`:''}</i>${EM(g.o)}<b>${g.gf}:${g.ga}</b><u>${dd(g.d)}</u></span>`}).join('');
  return `<div class="x7-fc x7-fr" style="--c:${c}"><div class="x7-fl"><h5>${EM(s)}<span>${esc(n)}</span><small>${s===m.h?'дома':'в гостях'}</small><em>${w} из ${l10.length}</em></h5>
   <div class="x7-strip" aria-label="последние матчи, слева направо — от старых к новым">${ch}</div>
   <p class="x7-avg">за ${l10.length} ${plural(l10.length,'матч','матча','матчей')}: забивает <b>${f(gf/k)}</b> · пропускает <b>${f(ga/k)}</b></p></div><a class="x7-big" href="/team/index.html?id=${encodeURIComponent(s)}" aria-label="${esc(n)}, страница клуба"><img src="/assets/em/${encodeURIComponent(s)}.webp" alt="" loading="lazy" onerror="this.onerror=null;this.src='/assets/em/s/${encodeURIComponent(s)}.webp'"></a></div>`};
 return `<section class="x7-b x7-form2"><h4>Форма <span class="note">последние 10 матчей</span></h4><div class="x7-stack">${col(m.h,m.hn,C[0])}${col(m.a,m.an,C[1])}</div></section>`}

function h2h(m,C){const L=h2hList(m),many=!!((TT()[m.h]||{}).h2h);
 const head=`<h4>Личные встречи <span class="note">${many?'за 3 сезона':'в этом сезоне'}</span></h4>`;
 if(!L.length)return `<section class="x7-b x7-h2h">${head}<p class="x7-none">${many?'За 3 сезона не встречались.':'В этом сезоне ещё не встречались.'}</p></section>`;
 const hw=L.filter(g=>(g.h?g.gf>g.ga:g.ga>g.gf)).length,aw=L.length-hw,avg=L.reduce((a,g)=>a+g.gf+g.ga,0)/L.length;
 const sum=`<div class="x7-hs">${EM(m.h)}<b style="--c:${C[0]}">${hw}</b><div class="x7-split sm">${hw?`<b style="--c:${C[0]};flex-basis:${hw/L.length*100}%"></b>`:''}${aw?`<b style="--c:${C[1]};flex-basis:${aw/L.length*100}%"></b>`:''}</div><b style="--c:${C[1]}">${aw}</b>${EM(m.a)}</div>
  <p class="x7-avg">побед в ${L.length} ${plural(L.length,'встрече','встречах','встречах')} · в среднем <b>${f(avg)}</b> ${plural(Math.round(avg),'шайба','шайбы','шайб')} за матч</p>`;
 const rows=L.slice(0,6).map(g=>{const hs=g.h?g.gf:g.ga,as=g.h?g.ga:g.gf,hh=g.h?m.h:m.a,aa=g.h?m.a:m.h,win=hs>as?hh:aa,c=win===m.h?C[0]:C[1];
  return `<li><span class="d">${dd(g.d)}<small>.${g.d.slice(2,4)}</small></span><span class="pp${hs>as?' wn':''}">${EM(hh)}${esc(NM(hh))}</span><span class="sc" style="--c:${c};--o:${onC(c)}">${hs}:${as}${g.x?`<small>${esc(g.x)}</small>`:''}</span><span class="pp aw${as>hs?' wn':''}">${esc(NM(aa))}${EM(aa)}</span></li>`}).join('');
 return `<section class="x7-b x7-h2h">${head}${sum}<ul class="x7-hl">${rows}</ul></section>`}

function cmp(m,C){const H=TT()[m.h],A=TT()[m.a];if(!H||!A)return'';const nhl=H.lg==='nhl',lgN=nhl?'НХЛ':'КХЛ',all=Object.values(TT()).filter(t=>t.lg===H.lg&&t.raw);
 const M=[['Шайбы за игру',t=>t.gp?t.gf/t.gp:null,1,'',0],['Пропускает за игру',t=>t.gp?t.ga/t.gp:null,1,'',1],
  ['Отражённые броски',t=>t.raw&&t.raw[2]!=null?t.raw[2]*100:null,1,'%',0],
  nhl?['Большинство',t=>t.raw&&t.raw[3]!=null?t.raw[3]*100:null,1,'%',0]:['Голы в большинстве за игру',t=>t.raw&&t.raw[3],2,'',0],
  nhl?['Меньшинство',t=>t.raw&&t.raw[4]!=null?t.raw[4]*100:null,1,'%',0]:['Пропускает в меньшинстве за игру',t=>t.raw&&t.raw[4],2,'',1],
  ['Очки',t=>t.pts,0,'',0],['Средний тотал матчей',t=>t.tr&&t.tr.tot,1,'',-1]];
 const rank=(get,low,v)=>1+all.filter(t=>{const x=get(t);return x!=null&&(low?x<v:x>v)}).length;
 const rows=M.map(([n,get,d,u,low])=>{const a=get(H),b=get(A);if(a==null||b==null)return'';
  const wa=low===1?b:a,wb=low===1?a:b,sh=wa+wb>0?Math.max(12,Math.min(88,100*wa/(wa+wb))):50,win=low===-1||a===b?0:(low?a<b:a>b)?1:2;
  const rk=v=>low===-1?'':`<small>${rank(get,low,v)}-е в ${lgN}</small>`;
  return `<div class="x7-cr${win===1?' wh':win===2?' wa':''}"><b class="v h">${f(a,d)}${u}${rk(a)}</b><span class="n">${n}</span><b class="v a">${f(b,d)}${u}${rk(b)}</b>
   <span class="bar"><i style="width:${sh.toFixed(1)}%;--c:${C[0]}"></i><i style="--c:${C[1]}"></i></span></div>`}).join('');
 const pl=(t)=>t.place?`${t.place}-е · ${esc(t.conf||'')}`:'';
 return `<section class="x7-b x7-cmp"><h4>Сравнение команд <span class="note">сезон 2026/27</span></h4>
  <div class="x7-ch"><span>${EM(m.h)}<b>${esc(m.hn)}</b><small>${pl(H)} · ${H.w}–${H.l}</small></span><span class="a"><small>${A.w}–${A.l} · ${pl(A)}</small><b>${esc(m.an)}</b>${EM(m.a)}</span></div>${rows}</section>`}

/* — сборка — */
function findMatch(li){const s=li.querySelector('.lvslot');if(!s||!window.JVL)return null;const lg=s.dataset.lvLg,h=s.dataset.lvH,a=s.dataset.lvA,t=(s.dataset.lvT||'').slice(0,10);
 const ms=(window.JVL.TD.matches||[]).filter(m=>m.lg===lg&&m.h===h&&m.a===a);const m=ms.find(x=>String(x.t).slice(0,10)===t)||ms[0];if(!m)return null;
 return {...m,ln:window.JVL.L[m.key]||null,md:window.JVL.M[m.key]||null}}
function html(m){const C=pair(m.h,m.a);
 return `${window.JV&&JV.matchLink?JV.matchLink(m.lg,m.t,m.h,m.a):''}${duel(m,C)}${facts(m)}
  <div class="x7-grid">${model(m,C)}${form(m,C)}${h2h(m,C)}${cmp(m,C)}</div>
  <button type="button" class="xclose">${(window.JVI||(()=>''))('up')}Свернуть матч</button>`}
const CLUBJS={};
function needH2H(m,cb){const T=TT()[m.h];if(!T||T.h2h)return;
 CLUBJS[m.h]=CLUBJS[m.h]||new Promise(r=>{const sc=document.createElement('script');sc.src='/assets/data/club/'+encodeURIComponent(m.h)+'.js';sc.onload=sc.onerror=r;document.head.append(sc)});
 CLUBJS[m.h].then(cb)}
function upgrade(xd){const li=xd.closest('.match');if(!li)return;const m=findMatch(li);xd.dataset.x7='1';if(!m)return;
 xd.classList.add('x7');{const C=pair(m.h,m.a);xd.style.setProperty('--ch',C[0]);xd.style.setProperty('--ca',C[1])}xd.innerHTML=html(m);
 needH2H(m,()=>{const C=pair(m.h,m.a),b=xd.querySelector('.x7-h2h');if(b)b.outerHTML=h2h(m,C);const fc=xd.querySelector('.x7-facts'),nf=facts(m);if(fc&&nf)fc.outerHTML=nf;else if(!fc&&nf)xd.querySelector('.x7-duel').insertAdjacentHTML('afterend',nf)})}
const scan=()=>document.querySelectorAll('.match .xd:not([data-x7])').forEach(upgrade);
new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});scan();
})();
