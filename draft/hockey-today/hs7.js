/* JARVIS · «Хоккей сегодня» v7 (черновик 11.12, draft/hockey-today). Первый экран /hockey/ в новом виде:
   1) шапка: дата, заголовок, три цифры вечера, плашка статистики;
   2) «Матч в центре» — большой матч в цветах клубов: эмблемы, время и отсчёт, шансы модели, кэфы линии, разбор; листается сам;
   3) «Афиша вечера» — лента всех матчей дня по времени (нажатие ставит матч в центр);
   4) «Главное за вечер» — цветные карточки: фаворит вечера, самый равный, больше всего шайб, модель выше линии.
   Данные: JVL (data/today.js, lines.js, model.js), JV_TEAMS (teams-lite), JV_EMPL (plates). Префикс h7-. */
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
const img=(s,big,cls='')=>`<img class="h7-em ${cls}" src="${big?EMB(s):EMS(s)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${EMS(s)}'">`;
/* цвета клубов, как в блоке матча: подложка эмблемы или палитра; похожие — у гостей второй цвет */
const hex=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return null;const n=parseInt(m[1],16);return[n>>16&255,n>>8&255,n&255]};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
const usable=c=>{const r=hex(c);if(!r)return false;const l=lum(r);return l>.02&&l<.8};
function colorsOf(s){const T=TT()[s]||{},pl=(window.JV_EMPL||{})[s],out=[];if(pl&&usable(pl[1]))out.push(pl[1]);(T.colors||[]).forEach(c=>{if(usable(c)&&!out.includes(c))out.push(c)});if(!out.length)out.push('#2a3f6b');return out}
function pair(h,a){const H=colorsOf(h),A=colorsOf(a),ch=H[0];let ca=A.find(c=>dist(hex(c),hex(ch))>110);if(!ca)ca='#3b4552';return[ch,ca]}
const onC=c=>{const r=hex(c);return r&&lum(r)>.38?'#10161f':'#fff'};

/* матчи дня: как на странице — игровой день; если сегодня нет — ближайший */
const ALL=(JVL.TD.matches||[]).filter(m=>m.lg==='khl'||m.lg==='nhl').map(m=>({...m,ln:JVL.L[m.key]||null,md:JVL.M[m.key]||null})).sort((a,b)=>a.t<b.t?-1:1);
const FRESH=ALL.filter(m=>JV.left(m.t)>-3*3600);
const day=FRESH.length?JVL.gday(FRESH[0].t):ALL.length?JVL.gday(ALL[ALL.length-1].t):null;
const D=day?ALL.filter(m=>JVL.gday(m.t)===day):[];
const isToday=day===JVL.gdayNow();
const stat=root.querySelector('.s5-stat');
if(!D.length)return;
root.classList.add('h7');document.documentElement.classList.add('h7-on');

const win=m=>{const md=m.md;if(!md)return null;let w1=md.w1!=null?md.w1:md.p1+md.x/2,w2=md.w2!=null?md.w2:md.p2+md.x/2;const s=w1+w2;return[w1/s,w2/s]};
const xg=m=>m.md&&m.md.lam?m.md.lam[0]+m.md.lam[1]:null;
const link=(m,txt)=>JV.matchLink(m.lg,m.t,m.h,m.a,txt);
const [y,mo,dd]=day.split('-').map(Number),wd=WD[new Date(Date.UTC(y,mo-1,dd)).getUTCDay()];
const first=D[0],lgs=[...new Set(D.map(m=>m.lg))];
const xgs=D.map(xg).filter(v=>v!=null),xgSum=xgs.reduce((a,b)=>a+b,0);

/* «Главное за вечер» */
function picks(){const out=[],withM=D.filter(m=>m.md);
 const fav=withM.map(m=>{const w=win(m);return{m,p:Math.max(...w),i:w[0]>=w[1]?0:1}}).sort((a,b)=>b.p-a.p)[0];
 if(fav)out.push({k:'Фаворит вечера',m:fav.m,side:fav.i,big:`${P(fav.p)}%`,t:`${fav.i?fav.m.an:fav.m.hn} — шанс на победу по модели`});
 const eq=withM.map(m=>{const w=win(m);return{m,d:Math.abs(w[0]-w[1])}}).sort((a,b)=>a.d-b.d)[0];
 if(eq&&(!fav||eq.m!==fav.m))out.push({k:'Самый равный матч',m:eq.m,side:-1,big:`${P(win(eq.m)[0])} : ${P(win(eq.m)[1])}`,t:'шансы по модели почти поровну'});
 const hi=withM.filter(m=>xg(m)!=null).sort((a,b)=>xg(b)-xg(a))[0];
 if(hi)out.push({k:'Больше всего шайб',m:hi,side:-1,big:f(xg(hi),1),t:`ожидаемых ${plural(Math.round(xg(hi)),'шайба','шайбы','шайб')} по модели`});
 let best=null;withM.filter(m=>m.ln).forEach(m=>{const fl=JVL.fair(m.ln),mo=[m.md.p1,m.md.x,m.md.p2];mo.forEach((p,i)=>{const d=p-fl[i];if(i!==1&&(!best||d>best.d))best={m,i,d,p,l:fl[i]}})});
 if(best&&best.d>=.03)out.push({k:'Модель выше линии',m:best.m,side:best.i===0?0:1,big:`+${P(best.d)} п.п.`,t:`${best.i===0?best.m.hn:best.m.an}: ${P(best.p)}% против ${P(best.l)}% у линии`});
 return out.slice(0,4)}

/* матч в центре */
function stage(m){const C=pair(m.h,m.a),w=win(m),md=m.md,ln=m.ln,fl=ln?JVL.fair(ln):null,mo=md?[md.p1,md.x,md.p2]:null,K=ln?[ln.p1,ln.x,ln.p2]:[];
 const best=mo?mo.indexOf(Math.max(...mo)):-1,lab=['П1','Х','П2'];
 const T=s=>TT()[s]||{};
 const side=(s,n,i)=>{const t=T(s),rec=t.tr&&(i?t.tr.away:t.tr.home);return `<a class="h7-side ${i?'a':'h'}" href="/team/index.html?id=${encodeURIComponent(s)}"><span class="h7-logo">${img(s,1)}</span><b>${esc(n)}</b><small>${i?'в гостях':'дома'}${t.place?` · ${t.place}-е место`:''}${rec?` · ${rec[0]}–${rec[1]}`:''}</small></a>`};
 return `<div class="h7-stage" style="--ch:${C[0]};--ca:${C[1]}">
  <div class="h7-sbg" aria-hidden="true"><i></i><i></i></div>
  <div class="h7-st">${side(m.h,m.hn,0)}
   <div class="h7-mid"><span class="h7-lg">${LGN[m.lg]}</span><time>${esc(m.t.slice(11))}</time><span class="h7-cd" data-t="${esc(m.t)}"></span></div>
   ${side(m.a,m.an,1)}</div>
  ${w?`<div class="h7-win"><div class="h7-wcap">Шансы на победу по модели</div><div class="h7-bar"><b style="--c:${C[0]};--o:${onC(C[0])};flex-basis:${(w[0]*100).toFixed(1)}%">${P(w[0])}%</b><b style="--c:${C[1]};--o:${onC(C[1])};flex-basis:${(w[1]*100).toFixed(1)}%">${P(w[1])}%</b></div></div>`:'<p class="h7-none">Расчёт модели на этот матч появится позже</p>'}
  <div class="h7-foot"><div class="h7-odds">${[0,1,2].map(i=>{const d=mo&&fl?mo[i]-fl[i]:null;return `<span class="${i===best?'on':''}"><small>${lab[i]}</small><b>${K[i]?f(K[i],2):'—'}</b>${mo?`<em>${P(mo[i])}%</em>`:''}${d!=null&&Math.abs(d)>=.03?`<i class="${d>0?'pos':'neg'}">${d>0?'+':''}${P(d)}</i>`:''}</span>`}).join('')}</div>
   ${md&&md.lam?`<span class="h7-xg">ожидаемые шайбы <b>${f(md.lam[0],1)} : ${f(md.lam[1],1)}</b></span>`:''}
   ${link(m,'Разбор матча')}</div></div>`}

function poster(){return D.map((m,i)=>{const C=pair(m.h,m.a),w=win(m),fi=w?(w[0]>=w[1]?0:1):-1;
 return `<button type="button" class="h7-pc" data-i="${i}" style="--ch:${C[0]};--ca:${C[1]}" aria-label="${esc(m.hn)} — ${esc(m.an)}, ${esc(m.t.slice(11))}">
  <span class="h7-pt"><time>${esc(m.t.slice(11))}</time><small>${LGN[m.lg]}</small></span>
  <span class="h7-pl"><span>${img(m.h,0)}<b>${esc(m.hn)}</b>${fi===0?`<em>${P(w[0])}%</em>`:''}</span><span>${img(m.a,0)}<b>${esc(m.an)}</b>${fi===1?`<em>${P(w[1])}%</em>`:''}</span></span>
  <span class="h7-pg" aria-hidden="true"><i style="flex-basis:${w?(w[0]*100).toFixed(1):50}%"></i><i></i></span></button>`}).join('')}

function pickCards(){const L=picks();if(!L.length)return'';return L.map(x=>{const m=x.m,C=pair(m.h,m.a),c=x.side===1?C[1]:x.side===0?C[0]:null;
 const em=x.side===-1?`<span class="h7-two">${img(m.h,0)}${img(m.a,0)}</span>`:img(x.side?m.a:m.h,1,'one');
 return `<a class="h7-pk${c?' solo':''}" style="--ch:${C[0]};--ca:${C[1]}${c?`;--c:${c};--o:${onC(c)}`:''}" href="${link(m).match(/href="([^"]+)"/)[1]}">
  <span class="h7-pkk">${esc(x.k)}</span>${em}<b class="h7-pkb">${esc(x.big)}</b><span class="h7-pkt">${esc(x.t)}</span><span class="h7-pkm">${esc(m.hn)} — ${esc(m.an)} · ${esc(m.t.slice(11))}</span></a>`}).join('')}

const firstLabel=JVL.gday(first.t)===day&&first.t.slice(11)<'12:00'&&first.lg==='nhl'?'ночью':'';
root.innerHTML=`<div class="h7-w">
 <header class="h7-head"><div><p class="h7-kick"><i></i>${dd} ${MON[mo-1]} · ${wd}${isToday?' · сегодня':''}</p><h1 class="h7-h1" id="hs-h1">Хоккей <em>${isToday?'сегодня':'ближайший день'}</em></h1></div>
  <ul class="h7-nums"><li><b>${D.length}</b><span>${plural(D.length,'матч','матча','матчей')} · ${lgs.map(l=>LGN[l]).join(' и ')}</span></li><li><b>${esc(first.t.slice(11))}</b><span>первая шайба, МСК${firstLabel?' · '+firstLabel:''}</span></li>${xgs.length?`<li><b>≈${Math.round(xgSum)}</b><span>${plural(Math.round(xgSum),'шайбу','шайбы','шайб')} ждёт модель</span></li>`:''}</ul>
  <div class="h7-stat"></div></header>
 <div class="h7-grid"><div class="h7-left"><div class="h7-sh"><span>Матч в центре</span><span class="h7-nav"><button type="button" data-d="-1" aria-label="Предыдущий матч">‹</button><b class="h7-pos"></b><button type="button" data-d="1" aria-label="Следующий матч">›</button></span></div><div class="h7-stw"></div></div>
  <aside class="h7-right"><div class="h7-sh"><span>Афиша вечера</span><small>нажмите на матч</small></div><div class="h7-post">${poster()}</div></aside></div>
 <div class="h7-sh h7-sh2"><span>Главное за вечер</span></div><div class="h7-pks">${pickCards()}</div>
</div>`;
if(stat)root.querySelector('.h7-stat').appendChild(stat);

const stw=root.querySelector('.h7-stw'),pos=root.querySelector('.h7-pos'),pcs=[...root.querySelectorAll('.h7-pc')];
let cur=Math.max(0,D.findIndex(m=>JV.left(m.t)>0)),timer=0;
function tick(){root.querySelectorAll('.h7-cd[data-t]').forEach(e=>e.textContent=JV.inMin(JV.left(e.dataset.t)))}
function show(i,dir=1){cur=(i+D.length)%D.length;pos.textContent=`${cur+1} из ${D.length}`;pcs.forEach((b,j)=>b.setAttribute('aria-pressed',j===cur));
 const html=stage(D[cur]);if(RM||!stw.firstElementChild||!stw.animate){stw.innerHTML=html;tick();return}
 const o=stw.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-16*dir}px)`}],{duration:160,easing:'ease-in',fill:'forwards'});
 o.finished.then(()=>{stw.innerHTML=html;tick();o.cancel();stw.animate([{opacity:0,transform:`translateX(${18*dir}px)`},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.23,1,.32,1)'})})}
function restart(){clearInterval(timer);if(!RM&&D.length>1)timer=setInterval(()=>show(cur+1),9000)}
root.querySelector('.h7-nav').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=+b.dataset.d;show(cur+d,d);restart()});
root.querySelector('.h7-post').addEventListener('click',e=>{const b=e.target.closest('.h7-pc');if(!b)return;const i=+b.dataset.i;show(i,i>=cur?1:-1);restart();if(innerWidth<900)stw.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'})});
const L=root.querySelector('.h7-left');L.addEventListener('mouseenter',()=>clearInterval(timer));L.addEventListener('mouseleave',restart);
{let sx=null;stw.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});stw.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>40){show(cur+(dx<0?1:-1),dx<0?1:-1);restart()}},{passive:true})}
show(cur);restart();setInterval(tick,1000);
})();
