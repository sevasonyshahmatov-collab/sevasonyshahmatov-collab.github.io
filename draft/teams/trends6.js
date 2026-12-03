/* JARVIS — блок «Тренды» v6 для страниц команд футбола и новых лиг (АХЛ, ВХЛ, Португалия).
   Оформление то же, что у КХЛ/НХЛ (assets/team.js, раздел 2б; стили t6- в конце assets/team.css):
   3 карточки «горячих» трендов + строки с процентом, вердиктом и лентой матчей с эмблемами соперников.
   Вызов: JVT6.render(box, {name, sport:'hockey'|'football', ot:true|false, games:[...]})
   games — сыгранные матчи по возрастанию даты: {d:'YYYY-MM-DD HH:MM', h:1|0, gf, ga, x:''|'ОТ'|'Б', on:'Соперник', ol:'url эмблемы', ol2:'запасной url', cor:число|null} */
(()=>{'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const plural=(n,a,b,c)=>{n=Math.abs(n)%100;const m=n%10;return n>10&&n<20?c:m>1&&m<5?b:m===1?a:c};
const MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const verdict=p=>p>=90?['Почти всегда','t6-v5']:p>=70?['Часто','t6-v4']:p>=55?['Чаще да','t6-v3']:p>45?['50 на 50','t6-v0']:p>30?['Чаще нет','t6-v2']:p>10?['Редко','t6-v1']:['Почти никогда','t6-v1'];
const defs=(o,prevLoss)=>{
 const W=g=>g.gf>g.ga,L=g=>g.gf<g.ga;
 if(o.sport==='football'){const d=[
  {id:'win',t:'Победа',ok:W},
  {id:'nl',t:'Не проиграла',ok:g=>g.gf>=g.ga},
  {id:'dr',t:'Ничья',ok:g=>g.gf===g.ga},
  {id:'t15',t:'Тотал больше 1,5',ok:g=>g.gf+g.ga>1.5,tot:1},
  {id:'t25',t:'Тотал больше 2,5',ok:g=>g.gf+g.ga>2.5,keep:1},
  {id:'t35',t:'Тотал больше 3,5',ok:g=>g.gf+g.ga>3.5,tot:1},
  {id:'btts',t:'Обе команды забили',ok:g=>g.gf>0&&g.ga>0},
  {id:'sc2',t:'Забила 2 и больше',ok:g=>g.gf>=2},
  {id:'cs',t:'Сухой матч (не пропустила)',ok:g=>g.ga===0},
  {id:'ga2',t:'Пропустила 2 и больше',ok:g=>g.ga>=2},
  {id:'bounce',t:'Победа после поражения',ok:W,pre:g=>prevLoss.get(g)}];
  if(o.games.filter(g=>g.cor!=null).length>=5)d.push({id:'cor',t:'Угловых больше 9,5',ok:g=>g.cor>9.5,only:g=>g.cor!=null});
  return d}
 const d=[
  {id:'t45',t:'Тотал больше 4,5',ok:g=>g.gf+g.ga>4.5,tot:1},
  {id:'t55',t:'Тотал больше 5,5',ok:g=>g.gf+g.ga>5.5,keep:1},
  {id:'t65',t:'Тотал больше 6,5',ok:g=>g.gf+g.ga>6.5,tot:1},
  o.ot?{id:'win',t:'Победа в основное время',ok:g=>W(g)&&!g.x}:{id:'win',t:'Победа',ok:W},
  o.ot?{id:'ot',t:'Матч дошёл до ОТ или буллитов',ok:g=>!!g.x}:null,
  {id:'btts',t:'Обе команды забили',ok:g=>g.gf>0&&g.ga>0},
  {id:'sc3',t:'Забила 3 и больше',ok:g=>g.gf>=3},
  {id:'ga3',t:'Пропустила 3 и больше',ok:g=>g.ga>=3},
  {id:'bounce',t:'Победа после поражения',ok:W,pre:g=>prevLoss.get(g)}];
 return d.filter(Boolean)};
const render=(box,o)=>{
 const real=o.games,st={per:'l10',ven:'all'},sec=box.closest('section');
 if(!box||real.length<5){if(sec)sec.hidden=true;return false}
 const prevLoss=new Map();real.forEach((g,i)=>prevLoss.set(g,i>0&&real[i-1].gf<real[i-1].ga));
 const DEF=defs(o,prevLoss);
 const calc=()=>{let a=real.filter(g=>st.ven==='all'||(st.ven==='home'?g.h:!g.h));if(st.per==='l10')a=a.slice(-10);
  let r=DEF.map(d=>{let s=d.pre?a.filter(d.pre):a;if(d.only)s=s.filter(d.only);const seq=s.map(d.ok);
   let k=0;const last=seq[seq.length-1];for(let i=seq.length-1;i>=0&&seq[i]===last;i--)k++;
   return {...d,N:s.length,n:seq.filter(Boolean).length,seq,games:s,run:k,runYes:!!last}}).filter(x=>x.N>=5);
  /* из «запасных» тоталов оставляем один — самый показательный; основной (keep) всегда */
  const tot=r.filter(x=>x.tot).sort((x,y)=>Math.abs(y.n/y.N-.5)-Math.abs(x.n/x.N-.5));
  const drop=new Set(tot.slice(1).map(x=>x.id));r=r.filter(x=>!drop.has(x.id));
  return r.sort((x,y)=>Math.abs(y.n/y.N-.5)-Math.abs(x.n/x.N-.5)).slice(0,8)};
 const unit={all:'',home:' домашних',away:' гостевых'};
 const pct=x=>Math.round(x.n/x.N*100);
 const runTxt=x=>x.run>=3?(x.runYes?`🔥 ${x.run} ${plural(x.run,'матч','матча','матчей')} подряд`:`❄ не было ${x.run} ${plural(x.run,'матч','матча','матчей')}`):'';
 const img=g=>`<img src="${esc(g.ol||'')}" alt="${esc(g.on)}" loading="lazy" width="28" height="28"${g.ol2?` onerror="if(!this.dataset.f){this.dataset.f=1;this.src='${esc(g.ol2)}'}else this.style.visibility='hidden'"`:` onerror="this.style.visibility='hidden'"`}>`;
 const tile=(g,ok)=>{const dd=+g.d.slice(8,10),mm=g.d.slice(5,7),tt=`${dd} ${MON[+mm-1]} · ${g.h?'дома':'в гостях'} · ${g.on} · ${g.gf}:${g.ga}${g.x?' '+g.x:''}${g.cor!=null&&o.sport==='football'?' · угловых '+g.cor:''}`;
  return `<li class="${ok?'y':'n'}" title="${esc(tt)}">${img(g)}<b>${g.gf}:${g.ga}${g.x?`<sup>${esc(g.x)}</sup>`:''}</b><small>${dd}.${mm} · ${g.h?'д':'г'}</small></li>`};
 const draw=()=>{const r=calc(),scope=st.per==='l10'?`последних${unit[st.ven]}`:`${unit[st.ven]?unit[st.ven].trim()+' ':''}матчей сезона`;
  box.querySelector('.t6-hot').innerHTML=r.slice(0,3).map(x=>{const p=pct(x),[v,c]=verdict(p),R=34,L=2*Math.PI*R;
   return `<div class="t6-card ${c}"><svg class="t6-ring" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${R}" class="t6-rb"/><circle cx="42" cy="42" r="${R}" class="t6-rf" stroke-dasharray="${(L*p/100).toFixed(1)} ${L.toFixed(1)}"/></svg>
    <span class="t6-rp">${p}<small>%</small></span>
    <div class="t6-ct"><span class="t6-tag">${v}</span><b>${esc(x.t)}</b><span class="t6-cn">${x.n} из ${x.N} ${esc(scope)}</span>${runTxt(x)?`<span class="t6-run">${runTxt(x)}</span>`:''}</div></div>`}).join('');
  box.querySelector('.t6-list').innerHTML=r.length?r.map(x=>{const p=pct(x),[v,c]=verdict(p),txt=`${x.t} — ${x.n} из ${x.N} ${scope}`;
   const gs=x.games.map((g,i)=>[g,x.seq[i]]).reverse();
   return `<li class="t6-row ${c}" aria-label="${esc(txt)}">
    <div class="t6-h"><span class="t6-tt">${esc(x.t)}</span><span class="t6-tag">${v}</span>${runTxt(x)?`<span class="t6-run">${runTxt(x)}</span>`:''}</div>
    <div class="t6-m"><span class="t6-bar"><i style="width:${p}%"></i></span><span class="t6-pc">${p}%</span><span class="t6-nn">${x.n} из ${x.N}</span></div>
    <ol class="t6-gm" aria-hidden="true">${gs.map(([g,ok])=>tile(g,ok)).join('')}</ol></li>`}).join('')
   :`<li class="t6-none">Для такого среза мало сыгранных матчей — нужно хотя бы 5.</li>`};
 const goals=o.sport==='football'?'голы':'шайбы';
 box.innerHTML=`<div class="sec-head" data-rv><h2>Тренды</h2></div>
  <p class="t6-sub">Как часто это случалось в матчах команды «${esc(o.name)}». Вверху — самые яркие закономерности. Под каждой строкой — сами матчи, свежий слева.</p>
  <div class="trctl" data-rv><div class="gfilter"><div class="seg" data-k="per" role="group" aria-label="Период"><button type="button" aria-pressed="true" data-v="l10">Последние 10</button><button type="button" aria-pressed="false" data-v="all">Весь сезон</button></div></div>
   <div class="gfilter"><div class="seg" data-k="ven" role="group" aria-label="Где играли"><button type="button" aria-pressed="true" data-v="all">Все</button><button type="button" aria-pressed="false" data-v="home">Дома</button><button type="button" aria-pressed="false" data-v="away">В гостях</button></div></div></div>
  <div class="t6-hot"></div>
  <ol class="t6-list"></ol>
  <p class="t6-leg"><span><i class="y"></i>случилось</span><span><i class="n"></i>не случилось</span><span>д — дома, г — в гостях · первым в счёте — ${goals} «${esc(o.name)}»</span></p>`;
 if(sec)sec.hidden=false;
 box.querySelectorAll('.seg[data-k]').forEach(sg=>sg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  st[sg.dataset.k]=b.dataset.v;sg.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()}));
 draw();if(window.JV&&JV.reveal)JV.reveal(box);return true};
window.JVT6={render};
})();
