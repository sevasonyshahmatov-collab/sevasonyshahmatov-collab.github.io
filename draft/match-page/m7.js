/* JARVIS · страница матча v7 (черновик 11.12, draft/match-page): светлая тема + надстройки поверх v6.
   Шапка: шансы модели и кэфы линии прямо под временем; «Главное» — ключевые факты; форма — график разницы шайб.
   Данные: /assets/data/teams.json, /data/model.js, /data/lines.js. Префикс m7-. */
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


const fair=ln=>{if(!ln)return null;const inv=[1/ln.p1,ln.x?1/ln.x:0,1/ln.p2],s=inv[0]+inv[1]+inv[2];return inv.map(v=>v/s)};
window.JVL=window.JVL||{fair,fairTot:ln=>{if(!ln||!ln.over||!ln.under)return null;const a=1/ln.over,b=1/ln.under;return a/(a+b)}};
const load=u=>new Promise(r=>{const s=document.createElement('script');s.src=u;s.onload=s.onerror=r;document.head.append(s)});
const PM=location.pathname.match(/\/(khl|nhl)\/(\d{4}-\d\d-\d\d)-/)||[];
function matchOf(){const lv=document.querySelector('main>.mx-hero [data-lv-h]');if(!lv||!PM[1])return null;
 const T=TT(),k=s=>{s=(s||'').replace(/-/g,'_');return T[s]?s:T[s.replace(/_/g,'')]?s.replace(/_/g,''):s};
 const h=k(lv.dataset.lvH),a=k(lv.dataset.lvA),lg=PM[1],date=PM[2],key=`${lg}|${date}|${h}|${a}`;
 return {lg,date,h,a,hn:NM(h),an:NM(a),key,ln:(window.JV_LINES||{})[key]||null,md:(window.JV_MODEL||{})[key]||null}}

function hero(m,C){const md=m.md,ln=m.ln;if(!md&&!ln)return'';
 let w1=md?(md.w1!=null?md.w1:md.p1+md.x/2):null,w2=md?(md.w2!=null?md.w2:md.p2+md.x/2):null;if(w1!=null){const s=w1+w2;w1/=s;w2/=s}
 const fl=ln?fair(ln):null,mo=md?[md.p1,md.x,md.p2]:null,K=ln?[ln.p1,ln.x,ln.p2]:[],lab=['П1','Х','П2'];
 const best=mo?mo.indexOf(Math.max(...mo)):-1;
 return `<div class="m7-hero">${w1!=null?`<div class="m7-hcap">Шансы на победу по модели</div><div class="x7-split m7-hs"><b style="--c:${C[0]};--o:${onC(C[0])};flex-basis:${(w1*100).toFixed(1)}%">${P(w1)}%</b><b style="--c:${C[1]};--o:${onC(C[1])};flex-basis:${(w2*100).toFixed(1)}%">${P(w2)}%</b></div>`:''}
  <div class="m7-odds">${[0,1,2].map(i=>{const d=mo&&fl?mo[i]-fl[i]:null;return `<span class="${i===best?'on':''}"><small>${lab[i]}</small><b>${K[i]?f(K[i],2):'—'}</b>${mo?`<em>${P(mo[i])}%</em>`:''}${d!=null&&Math.abs(d)>=.03?`<i class="${d>0?'pos':'neg'}">${d>0?'+':''}${P(d)}</i>`:''}</span>`}).join('')}</div>
  ${ln&&ln.tot?`<div class="m7-tl">Тотал ${f(ln.tot)} · Б ${f(ln.over,2)} · М ${f(ln.under,2)}</div>`:''}</div>`}

function chartCard(m,C){const col=(s,n,c)=>{const G=games(s),l10=G.slice(0,10),w=l10.filter(g=>g.gf>g.ga).length;
  const ch=l10.slice().reverse().map(g=>{const d=g.gf-g.ga,h=Math.min(Math.abs(d),5)/5*100;
   return `<span class="${d>0?'w':'l'}${g.x?' x':''}" title="${esc((d>0?'Победа над ':'Поражение от ')+NM(g.o)+' '+g.gf+':'+g.ga+(g.x?' '+g.x:'')+' · '+dd(g.d))}"><i style="height:${Math.max(h,14)}%"></i><b>${g.gf}:${g.ga}</b>${EM(g.o)}</span>`}).join('');
  return `<div class="x7-fc m7-fc" style="--c:${c}"><h5>${EM(s)}<span>${esc(n)}</span><em>${w} из ${l10.length}</em></h5><div class="x7-chart m7-chart">${ch}</div></div>`};
 return `<div class="j6-card m7-card"><div class="j6-hd"><h4>Разница шайб · последние 10 матчей</h4></div><div class="x7-two">${col(m.h,m.hn,C[0])}${col(m.a,m.an,C[1])}</div><p class="j6-muted">Столбик вверх — победа, вниз — поражение; высота — разница шайб, бледный — овертайм или буллиты.</p></div>`}

async function run(){if(document.documentElement.dataset.m7)return;document.documentElement.dataset.m7='1';
 const [D]=await Promise.all([fetch('/assets/data/teams.json').then(r=>r.json()).catch(()=>null),load('/data/model.js'),load('/data/lines.js')]);
 if(D)window.JV_TEAMS=D;const m=matchOf();if(!m)return;const C=pair(m.h,m.a);
 document.documentElement.style.setProperty('--m7h',C[0]);document.documentElement.style.setProperty('--m7a',C[1]);
 const tm=document.querySelector('main>.mx-hero .mx-time');const hh=hero(m,C);
 if(tm&&hh){const box=tm.parentElement;box.insertAdjacentHTML('beforeend',hh);const hr=document.querySelector('main>.mx-hero');if(hr)hr.insertAdjacentHTML('afterend',`<div class="m7-hero-m" style="--ch:${C[0]};--ca:${C[1]}">${hh}</div>`)}
 const root=document.getElementById('m6root');const fx=facts(m);
 if(root&&fx)root.insertAdjacentHTML('afterbegin',`<section class="j6-sec m7-main" id="s-main"><div class="j6-kick">Главное</div><div class="xd x7 m7-x7" style="--ch:${C[0]};--ca:${C[1]}">${fx}</div></section>`);
 const cs=document.querySelector('#s-cal .j6-sub');if(cs)cs.innerHTML=cs.innerHTML.replace('Белым','Тёмным');
 /* факторы: карточка в цвет команды, к которой относится (по эмблеме в метке) */
 document.querySelectorAll('#s-facts .j6-fact').forEach(f=>{const im=f.querySelector('.j6-tag img'),sl=im?((im.getAttribute('src')||'').match(/\/em\/(?:s\/)?([^/.]+)\.webp/)||[])[1]:null;
  const i=sl===m.h?0:sl===m.a?1:-1;if(i<0){f.classList.add('m7-tn');return}f.classList.add('m7-t');f.style.setProperty('--tc',C[i]);f.style.setProperty('--to',onC(C[i]))});
 const fm=document.querySelector('#s-form .j6-card');if(fm)fm.insertAdjacentHTML('afterend',chartCard(m,C));}
const go=()=>document.getElementById('m6root')&&document.getElementById('m6root').children.length?run():0;
addEventListener('jv-match-rendered',()=>setTimeout(go,50));
const iv=setInterval(()=>{if(document.getElementById('m6root')&&document.getElementById('m6root').children.length){clearInterval(iv);go()}},300);setTimeout(()=>clearInterval(iv),20000);
})();
