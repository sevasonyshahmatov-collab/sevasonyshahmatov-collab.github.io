/* Резервные посты канала (стиль «Подиум»). Данные собирает tools/tg_backup.py в draft/tg/auto/last.json.
   card.html?id=<id поста>&p=<страница> — одна карточка 1080×1350 (для автоснимка: дождаться window.AU_READY).
   Цвета клубов: хоккей — assets/data/clubs.js + assets/em/plates.js, футбол — data/deckbg/index.json (как в md2). */
(function(){
var Q=new URLSearchParams(location.search);
var LG={nhl:'НХЛ',khl:'КХЛ',epl:'АПЛ',laliga:'Ла Лига',seriea:'Серия А',bundesliga:'Бундеслига',ligue1:'Лига 1',rpl:'РПЛ',ucl:'Лига чемпионов',uel:'Лига Европы',portugal:'Португалия',foot:'Футбол',all:'Итоги'};
var HOCKEY={nhl:1,khl:1};
var MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var DOW=['ВС','ПН','ВТ','СР','ЧТ','ПТ','СБ'];
var PER={pred:6,itog:7};
function j(u){return fetch(u+(u.indexOf('?')<0?'?':'&')+'v='+Date.now()).then(function(r){if(!r.ok)throw u;return r.json()})}
function js(u){return new Promise(function(ok){var s=document.createElement('script');s.src=u+'?v='+Date.now();s.onload=s.onerror=function(){ok()};document.head.appendChild(s)})}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function kf(v){if(v==null||v===''||isNaN(+v))return '—';return (+v).toFixed(2).replace('.',',')}
function pc(p){return Math.round(p*100)+'%'}
function dlabel(d){var x=new Date(d+'T12:00:00');return x.getDate()+' '+MON[x.getMonth()]+' · '+DOW[x.getDay()]}
function plural(n,a,b,c){var x=n%10,y=n%100;return x==1&&y!=11?a:(x>=2&&x<=4&&(y<10||y>=20)?b:c)}
function chunks(a,n){var k=Math.ceil(a.length/n),per=Math.ceil(a.length/k),o=[];for(var i=0;i<a.length;i+=per)o.push(a.slice(i,i+per));return o}
var BG={};

function colors(r,side){
  var slug=r[side+'s'];
  if(HOCKEY[r.lg]){var c=(window.JV_CLUBS||{})[slug],p=(window.JV_EMPL||{})[slug],main=c?c[0]:'#333';return {edge:p?p[1]:(c?c[2]:main),main:main,dk:p?p[0]==='d':false}}
  var b=BG[r.key],col=b&&b.c?b.c[side==='h'?0:1]:'#3a3a3a';
  return {edge:col,main:'color-mix(in srgb,'+col+' 55%,#000)',dk:false};
}
function em(src,dk){return '<div class="md2-em'+(dk?' dk':'')+'"><img src="/'+esc(src)+'" alt="" crossorigin="anonymous" onerror="this.style.visibility=\'hidden\'"></div>'}
function team(r,side){
  var c=colors(r,side),dir=side==='h'?'90deg':'270deg';
  var grad='linear-gradient('+dir+','+c.edge+' 0%,'+c.edge+' 9%,'+c.main+' 32%,color-mix(in srgb,'+c.main+' 45%,#0a0a0a) 62%,#0a0a0a 92%)';
  return '<div class="md2-t '+side+'" style="background:'+grad+'">'+em(r[side+'e'],c.dk)+'<div class="md2-n">'+esc(r[side])+'</div></div>';
}
function shell(P,title,sub,pi,pn,body,note){
  var el=document.createElement('div');el.className='md2';
  var lg=P.lg,d=(P.kind==='itog'?P.date:(P.rows||P.legs||[{t:P.id}])[0].t||'').slice(0,10);
  el.innerHTML='<div class="md2-top"><div class="md2-logo">JAR<i>V</i>IS</div>'+
    '<div class="md2-meta">'+(LG[lg]&&lg!=='foot'&&lg!=='all'?'<img src="/assets/lg/'+lg+'.webp" alt="" crossorigin="anonymous" onerror="this.remove()">':'')+esc(d?dlabel(d):'')+'</div></div>'+
    '<div class="md2-h"><div><small>'+esc(sub)+'</small><h1'+(title.length>12?' style="font-size:92px;white-space:nowrap"':'')+'>'+esc(title)+'</h1></div>'+(pn>1?'<div class="md2-pg">'+(pi+1)+' / '+pn+'</div>':'')+'</div>'+
    '<div class="md2-line"></div><div class="md2-list">'+body+'</div>'+
    '<div class="md2-note"><span>'+esc(note)+'</span><span>Время московское</span></div>'+
    '<div class="md2-foot"><span>Разборы и статистика — <b>jarvisbet.ru</b> · @jarvibet</span><span class="md2-18">18+</span></div>';
  return el;
}

function predCard(P,pi){
  var ps=chunks(P.rows,PER.pred),rows=ps[pi]||[];
  var body=rows.map(function(r){
    var o=r.pick||r.fav,star=!!r.pick;
    return '<div class="md2-r">'+team(r,'h')+'<div class="au-c"><div class="tm">'+esc(r.t.slice(11,16))+'</div>'+
      (o?'<div class="bt">'+(star?'★ ':'')+esc(o.short)+'</div><div class="pk"><i>'+pc(o.p)+'</i><b>'+kf(o.kef)+'</b></div>':'<div class="nb">без ставки</div>')+
      '</div>'+team(r,'a')+'</div>';
  }).join('');
  var el=shell(P,'Прогнозы модели',(LG[P.lg]||P.lg)+' · '+P.rows.length+' '+plural(P.rows.length,'матч','матча','матчей'),pi,ps.length,body,'★ — ставка модели: шанс × кэф выше 1, иначе фаворит');
  return {el:el,n:rows.length};
}
function expCard(P){
  var body=P.legs.map(function(r){
    return '<div class="au-leg"><div class="md2-r">'+team(r,'h')+'<div class="au-c"><div class="tm">'+esc(r.t.slice(11,16))+'</div>'+
      (P.lg==='foot'?'<div class="nb">'+esc(LG[r.lg]||r.lg)+'</div>':'')+'</div>'+team(r,'a')+'</div>'+
      '<div class="au-bet"><span>'+esc(r.bet)+'</span><em>'+pc(r.p)+' по модели</em><b>'+kf(r.kef)+'</b></div></div>';
  }).join('')+'<div class="au-tot"><span>Общий кэф<small>шанс по модели '+pc(P.chance)+'</small></span><b>'+kf(P.total)+'</b></div>';
  var el=shell(P,P.title,(P.lg==='foot'?'Футбол':LG[P.lg])+' · '+P.legs.length+' '+plural(P.legs.length,'событие','события','событий'),0,1,body,'Самые надёжные по модели события с кэфом 1,25–1,90');
  return {el:el,n:P.legs.length,exp:1};
}
function itogCard(P,pi){
  var ps=chunks(P.rows,PER.itog),rows=ps[pi]||[],RS={w:'зашла',l:'не зашла',p:'возврат'};
  var body=rows.map(function(r){
    var ex=r.legs&&r.legs.length,cls=r.r||'n';
    var logos=ex?r.legs.slice(0,3).map(function(g){return em(g.ae||g.he)}).join(''):em(r.he)+em(r.ae);
    var tx=ex?'<b>'+esc(r.bet)+'</b><ul>'+r.legs.map(function(g){return '<li>'+esc(g.h+' — '+g.a+' · '+g.bet)+'</li>'}).join('')+'</ul>'
             :'<b>'+esc(r.h+' — '+r.a)+'</b><span>'+esc(r.bet)+'</span>';
    return '<div class="au-it '+cls+'"><div class="au-lg2">'+logos+'</div><div class="au-tx">'+tx+'</div>'+
      '<div class="au-rs"><b>'+(r.sc?esc(r.sc)+' · ':'')+kf(r.kef)+'</b><i class="'+cls+'">'+(RS[r.r]||'ждём итог')+'</i></div></div>';
  }).join('');
  var s=P.score,el=shell(P,'Итоги дня','Зашло '+s[0]+' из '+(s[0]+s[1])+(s[2]?' · ждём '+s[2]:''),pi,ps.length,body,'Вся статистика — jarvisbet.ru/results.html');
  return {el:el,n:rows.length,itog:1};
}

function fit(el,n,o){
  var list=el.querySelector('.md2-list'),s=el.style;
  if(o.itog||o.exp){list.style.justifyContent='flex-start';s.setProperty('--gap','14px');list.style.gap='14px'}
  if(o.itog){return}
  var tot=o.exp?el.querySelector('.au-tot').offsetHeight+22:0,bet=o.exp?78:0;
  var H=list.clientHeight-tot,gap=n>5?12:16,rh=Math.min(o.exp?150:150,Math.floor((H-gap*(n-1))/n)-bet);
  s.setProperty('--gap',gap+'px');s.setProperty('--rh',rh+'px');s.setProperty('--es',Math.round(rh*.72)+'px');
  s.setProperty('--fs',Math.round(Math.min(34,rh*.28))+'px');s.setProperty('--ks',Math.round(Math.min(30,rh*.22))+'px');s.setProperty('--bs',Math.round(Math.min(30,rh*.22))+'px');
  [].forEach.call(el.querySelectorAll('.md2-n'),function(nm){var f=parseFloat(getComputedStyle(nm).fontSize);
    while(f>16&&(nm.scrollHeight>Math.min(rh-12,f*1.08*2+4)||nm.scrollWidth>nm.clientWidth+1)){f-=1;nm.style.fontSize=f+'px'}});
}
function waitImgs(el){return Promise.all([].map.call(el.querySelectorAll('img'),function(i){return i.complete?0:new Promise(function(ok){i.onload=i.onerror=ok})})).then(function(){return document.fonts?document.fonts.ready:0})}

function render(P,pi){return P.kind==='pred'?predCard(P,pi):P.kind==='exp'?expCard(P):itogCard(P,pi)}

window.AU_RENDER=render;
Promise.all([j(Q.get('src')||'/draft/tg/auto/last.json'),j('/data/deckbg/index.json').catch(function(){return{}}),js('/assets/data/clubs.js'),js('/assets/em/plates.js')]).then(function(r){
  var D=r[0];BG=(r[1]||{}).bg||{};
  var root=document.getElementById('root'),id=Q.get('id');
  if(id){
    var P=(D.posts||[]).filter(function(p){return p.id===id})[0];
    if(!P){root.textContent='Нет поста';window.AU_READY=true;return}
    var c=render(P,Math.max(0,(+Q.get('p')||1)-1));root.appendChild(c.el);
    waitImgs(c.el).then(function(){fit(c.el,c.n,c);window.AU_READY=true});
    return;
  }
  // галерея: всё, что собрано на сегодня, со статусом и готовым текстом
  document.body.className='';
  var ST={todo:'бот не выложил — уйдёт резервом',bot:'бот уже выложил — не шлём',sent:'отправлено резервом'};
  var h='<div class="pg"><h2>Резервные посты канала · '+esc(D.day||'')+'</h2>'+
    '<p>Если бот на сервере не выложил пост, GitHub Actions соберёт его из данных сайта (модель, линия, итоги) и пришлёт в Телеграм. '+
    'Сборка: '+esc(D.built||'')+' МСК · лента канала '+(D.feed?'прочитана':'не прочитана (проверка дублей пропущена)')+'.</p><div id="posts"></div></div>';
  root.innerHTML=h;var box=document.getElementById('posts');
  (D.posts||[]).forEach(function(P){
    var it=document.createElement('div');it.className='au-post';
    it.innerHTML='<h3>'+esc(P.title)+' · '+esc(LG[P.lg]||P.lg)+'<span class="au-st '+P.status+'">'+esc(ST[P.status]||P.status)+'</span></h3>'+
      '<div class="au-frames">'+P.cards.map(function(c){return '<div><iframe loading="lazy" src="/'+c.url.replace(/&/g,'&amp;')+'"></iframe></div>'}).join('')+'</div>'+
      '<div class="au-txt">'+esc(P.text).replace(/&lt;(\/?(b|i))&gt;/g,'<$1>')+'</div>';
    box.appendChild(it);
  });
  var sc=function(){[].forEach.call(document.querySelectorAll('.au-frames div'),function(d){d.firstChild.style.transform='scale('+(d.clientWidth/1080)+')'})};
  sc();addEventListener('resize',sc);
}).catch(function(e){document.getElementById('root').textContent='Ошибка загрузки данных: '+e});
})();
