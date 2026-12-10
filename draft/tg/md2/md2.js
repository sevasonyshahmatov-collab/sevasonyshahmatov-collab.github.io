/* «Матчи дня» v2 (стиль «Подиум»). Данные: /data/today.json (матчи), /data/lines.json (П1/Х/П2, время start),
   цвета клубов: хоккей — assets/data/clubs.js + assets/em/plates.js, футбол — data/deckbg/index.json.
   Режимы: без параметров — галерея всех лиг на сегодня/завтра; ?lg=nhl&d=2026-12-11&p=1 — одна карточка 1080×1350
   (для автоснимка на сервере: дождаться window.MD2_READY === true). */
(function(){
var Q=new URLSearchParams(location.search);
var LG={nhl:'НХЛ',khl:'КХЛ',epl:'АПЛ',laliga:'Ла Лига',seriea:'Серия А',bundesliga:'Бундеслига',ligue1:'Лига 1',rpl:'РПЛ',ucl:'Лига чемпионов',uel:'Лига Европы',portugal:'Португалия'};
var HOCKEY={nhl:1,khl:1};
var MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var DOW=['ВС','ПН','ВТ','СР','ЧТ','ПТ','СБ'];
var PER=8; // больше 8 матчей — делим на несколько картинок поровну

function j(u){return fetch(u+(u.indexOf('?')<0?'?':'&')+'v='+Date.now()).then(function(r){if(!r.ok)throw u;return r.json()})}
function js(u){return new Promise(function(ok){var s=document.createElement('script');s.src=u+'?v='+Date.now();s.onload=s.onerror=function(){ok()};document.head.appendChild(s)})}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function kf(v){if(v==null||v===''||isNaN(+v))return '—';return (+v).toFixed(2)}
function dlabel(d){var x=new Date(d+'T12:00:00');return x.getDate()+' '+MON[x.getMonth()]+' · '+DOW[x.getDay()]}
function plural(n){var a=n%10,b=n%100;return a==1&&b!=11?'матч':(a>=2&&a<=4&&(b<10||b>=20)?'матча':'матчей')}

function colors(m,side,bg){
  var slug=m[side];
  if(HOCKEY[m.lg]){
    var c=(window.JV_CLUBS||{})[slug],p=(window.JV_EMPL||{})[slug];
    var main=c?c[0]:'#333',edge=p?p[1]:(c?c[2]:main);
    return {edge:edge,main:main,dk:p?p[0]==='d':false};
  }
  var b=(bg||{})[m.key],col=b&&b.c?b.c[side==='h'?0:1]:'#3a3a3a';
  return {edge:col,main:'color-mix(in srgb,'+col+' 55%,#000)',dk:false};
}
function logo(m,side){return (HOCKEY[m.lg]?'/assets/em/':'/assets/fc/')+m[side]+'.webp'}

function team(m,side,bg){
  var c=colors(m,side,bg),nm=m[side+'n']||m[side];
  // плашка: яркий цвет клуба у края (под эмблемой) → тёмный основной под названием → фон строки у центра
  var dir=side==='h'?'90deg':'270deg';
  var grad='linear-gradient('+dir+','+c.edge+' 0%,'+c.edge+' 9%,'+c.main+' 32%,color-mix(in srgb,'+c.main+' 45%,#0a0a0a) 62%,#0a0a0a 92%)';
  return '<div class="md2-t '+(side==='h'?'h':'a')+'" style="background:'+grad+'">'+
    '<div class="md2-em'+(c.dk?' dk':'')+'"><img src="'+logo(m,side)+'" alt="" crossorigin="anonymous" onerror="this.style.visibility=\'hidden\'"></div>'+
    '<div class="md2-n">'+esc(nm)+'</div></div>';
}

function row(m,L,bg){
  var l=L[m.key]||{},t=(l.start||m.t||'').slice(11,16)||'—';
  var k=[['П1',l.p1],['Х',l.x],['П2',l.p2]],vals=k.map(function(x){return +x[1]||0}).filter(Boolean),mn=vals.length===3?Math.min.apply(0,vals):0;
  return '<div class="md2-r">'+team(m,'h',bg)+
    '<div class="md2-c"><div class="md2-tm">'+esc(t)+'</div><div class="md2-k">'+
    k.map(function(x){return '<span'+(mn&&+x[1]===mn?' class="f"':'')+'><em>'+x[0]+'</em><b>'+kf(x[1])+'</b></span>'}).join('')+
    '</div></div>'+team(m,'a',bg)+'</div>';
}

function card(lg,d,ms,all,pi,pn,L,bg){
  var el=document.createElement('div');el.className='md2';
  el.innerHTML='<div class="md2-top"><div class="md2-logo">JAR<i>V</i>IS</div>'+
    '<div class="md2-meta"><img src="/assets/lg/'+lg+'.webp" alt="" crossorigin="anonymous" onerror="this.remove()">'+esc(dlabel(d))+'</div></div>'+
    '<div class="md2-h"><div><small>'+esc(LG[lg]||lg.toUpperCase())+' · '+all+' '+plural(all)+'</small><h1>Матчи дня</h1></div>'+
    (pn>1?'<div class="md2-pg">'+(pi+1)+' / '+pn+'</div>':'')+'</div>'+
    '<div class="md2-line"></div><div class="md2-list">'+ms.map(function(m){return row(m,L,bg)}).join('')+'</div>'+
    '<div class="md2-note"><span>Коэффициенты на основное время на момент публикации</span><span>Время московское</span></div>'+
    '<div class="md2-foot"><span>Разборы и статистика — <b>jarvisbet.ru</b> · @jarvibet</span><span class="md2-18">18+</span></div>';
  return el;
}

// подгонка размеров строк под число матчей и длинные названия (ничего не обрезается)
function fit(el,n){
  var list=el.querySelector('.md2-list'),H=list.clientHeight,gap=n>6?12:16;
  var rh=Math.min(128,Math.floor((H-gap*(n-1))/n));
  var s=el.style;s.setProperty('--gap',gap+'px');s.setProperty('--rh',rh+'px');
  s.setProperty('--es',Math.round(rh*.74)+'px');s.setProperty('--fs',Math.round(Math.min(34,rh*.3))+'px');
  s.setProperty('--ts',Math.round(Math.min(48,rh*.38))+'px');s.setProperty('--ks',Math.round(Math.min(25,rh*.2))+'px');
  s.setProperty('--cg',Math.round(Math.min(10,rh*.07))+'px');
  [].forEach.call(el.querySelectorAll('.md2-n'),function(nm){
    var f=parseFloat(getComputedStyle(nm).fontSize),box=nm.parentNode;
    while(f>16&&(nm.scrollHeight>Math.min(rh-12,f*1.08*2+4)||nm.scrollWidth>nm.clientWidth+1)){f-=1;nm.style.fontSize=f+'px'}
    void box;
  });
}

function groups(T){
  var g={};
  (T.matches||[]).forEach(function(m){var d=(m.t||'').slice(0,10);if(!d)return;var k=m.lg+'|'+d;(g[k]=g[k]||[]).push(m)});
  Object.keys(g).forEach(function(k){g[k].sort(function(a,b){return a.t<b.t?-1:a.t>b.t?1:0})});
  return g;
}
function pages(ms){var n=Math.ceil(ms.length/PER),per=Math.ceil(ms.length/n),out=[];for(var i=0;i<ms.length;i+=per)out.push(ms.slice(i,i+per));return out}

function waitImgs(el){return Promise.all([].map.call(el.querySelectorAll('img'),function(i){return i.complete?0:new Promise(function(ok){i.onload=i.onerror=ok})})).then(function(){return document.fonts?document.fonts.ready:0})}

function png(node,name){
  return htmlToImage.toPng(node,{width:1080,height:1350,pixelRatio:2,cacheBust:true,style:{transform:'none',left:'0',top:'0'}}).then(function(u){
    var a=document.createElement('a');a.href=u;a.download=name;a.click();
  });
}

Promise.all([j('/data/today.json'),j('/data/lines.json').catch(function(){return{}}),j('/data/deckbg/index.json').catch(function(){return{}}),
  js('/assets/data/clubs.js'),js('/assets/em/plates.js')]).then(function(r){
  var T=r[0],L=r[1]||{},bg=(r[2]||{}).bg||{},G=groups(T),root=document.getElementById('root');
  var lg=Q.get('lg'),d=Q.get('d');
  if(lg&&d){ // одиночная карточка
    document.body.className='solo';root.innerHTML='';
    var ms=G[lg+'|'+d]||[],ps=pages(ms),pi=Math.max(0,Math.min(ps.length-1,(+Q.get('p')||1)-1));
    if(!ms.length){root.textContent='Нет матчей';window.MD2_READY=true;return}
    var el=card(lg,d,ps[pi],ms.length,pi,ps.length,L,bg);root.appendChild(el);
    waitImgs(el).then(function(){fit(el,ps[pi].length);window.MD2_PAGES=ps.length;window.MD2_READY=true});
    return;
  }
  var keys=Object.keys(G).sort(function(a,b){var x=a.split('|'),y=b.split('|');return x[1]<y[1]?-1:x[1]>y[1]?1:(HOCKEY[y[0]]?1:0)-(HOCKEY[x[0]]?1:0)});
  var sel=document.getElementById('sel'),grid=document.getElementById('grid'),cur=Q.get('show')||keys.filter(function(k){return k.indexOf('nhl|')===0}).pop()||keys[0];
  sel.innerHTML=keys.map(function(k){var x=k.split('|');return '<a href="?show='+encodeURIComponent(k)+'"'+(k===cur?' class="on"':'')+'>'+esc(LG[x[0]]||x[0])+' · '+esc(dlabel(x[1]))+' ('+G[k].length+')</a>'}).join('');
  var x=cur.split('|'),ms=G[cur]||[],ps=pages(ms);
  ps.forEach(function(p,i){
    var it=document.createElement('div');it.className='pg-it';
    var box=document.createElement('div');box.className='pg-box';it.appendChild(box);
    var el=card(x[0],x[1],p,ms.length,i,ps.length,L,bg);box.appendChild(el);
    var bt=document.createElement('div');bt.className='pg-bt';
    bt.innerHTML='<button type="button">Скачать PNG 2160×2700</button><a target="_blank" href="?lg='+x[0]+'&d='+x[1]+'&p='+(i+1)+'">Открыть 1:1</a>';
    it.appendChild(bt);grid.appendChild(it);
    var sc=function(){el.style.transform='scale('+(box.clientWidth/1080)+')'};sc();addEventListener('resize',sc);
    waitImgs(el).then(function(){fit(el,p.length)});
    bt.querySelector('button').onclick=function(){png(el,'matchi-dnya-'+x[0]+'-'+x[1]+'-'+(i+1)+'.png')};
  });
}).catch(function(e){document.getElementById('root').textContent='Ошибка загрузки данных: '+e});
})();
