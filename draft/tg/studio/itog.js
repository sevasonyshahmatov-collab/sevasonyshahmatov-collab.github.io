/* Студия: баннер «Итог матча» (как у бота, 12.12): сверху фон в цвете победителя, эмблемы, счёт, подпись
   «Победа … · овертайм»; снизу на светлом фоне карточка: прогноз, кэф, «✓ Зашёл / ✕ Не зашёл / ↺ Возврат», пояснение.
   Все лиги: хоккей (осн. время / ОТ / буллиты) и футбол (осн. время / доп. время / пенальти).
   Canvas 1080×1350: PNG 2160×2700, видео MP4 4 с по кругу, GIF 1080×1350. Ввод хранится в localStorage. */
(function(){
var $=function(s){return document.querySelector(s)};
var W=1080,H=1350,TOP=640,DUR=4;
var LG={KHL:['КХЛ','КХЛ','#ffc23d','h'],NHL:['НХЛ','NHL','#7acaff','h'],VHL:['ВХЛ','ВХЛ','#ffc23d','h'],
  EPL:['АПЛ','АПЛ','#ffc23d','f'],LALIGA:['Ла Лига','LALIGA','#ffc23d','f'],SERIEA:['Серия А','SERIE A','#ffc23d','f'],BUNDES:['Бундеслига','BUNDESLIGA','#ffc23d','f'],
  LIGUE1:['Лига 1','LIGUE 1','#ffc23d','f'],RPL:['РПЛ','РПЛ','#ffc23d','f'],UCL:['Лига чемпионов','UCL','#ffc23d','f'],UEL:['Лига Европы','UEL','#ffc23d','f']};
var END={h:[['','Осн. время'],['ot','Овертайм'],['so','Буллиты']],f:[['','Осн. время'],['et','Доп. время'],['pen','Пенальти']]};
var ENDTXT={ot:'овертайм',so:'буллиты',et:'доп. время',pen:'пенальти'},ENDSHORT={ot:'ОТ',so:'Б',et:'ДВ',pen:'пен.'};
var MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var WD=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
var KEY='jv-studio-itog-v1',FM='"JV Manrope"';
var VC={w:'#22a45a',l:'#d0283f',p:'#7b8190'},VT={w:'ЗАШЁЛ',l:'НЕ ЗАШЁЛ',p:'ВОЗВРАТ'};

/* ---------- команды ---------- */
var ORD=window.JV_ORD||{},BYS={h:{},f:{}};
(window.JV_TEAMS||[]).forEach(function(r){var t={path:'/assets/'+r[0]+'.webp',n:r[1],sp:r[0].slice(0,2)==='em'?'h':'f',o:ORD[r[0]]};
  var B=BYS[t.sp];B[norm(r[1])]=t;if(t.o)B[norm(t.o[2])]=B[norm(t.o[2])]||t});
function norm(s){return String(s||'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ')}
function sport(){return (LG[S.lg]||LG.KHL)[3]}
function find(n){return BYS[sport()][norm(n)]||null}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fillDl(){var B=BYS[sport()],seen={};$('#dl').innerHTML=Object.keys(B).map(function(k){var t=B[k];if(seen[t.n])return '';seen[t.n]=1;return '<option value="'+esc(t.n)+'">'}).join('')}

/* ---------- состояние ---------- */
function today(){var d=new Date();return WD[d.getDay()]+', '+d.getDate()+' '+MON[d.getMonth()]}
function def(){return {lg:'NHL',date:today(),h:'Каролина',a:'Айлендерс',hs:'3',as:'2',end:'ot',pill:'',pick:'Тотал матча больше 5,5 в основное время',kef:'1,60',res:'l',note:'3:2 ОТ — 4 гола в осн. время',foot:'@jarvibet'}}
var S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.lg)S=def();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
var FIELDS=['lg','date','h','a','hs','as','hc','ac','pill','pick','kef','note','foot'];
function toForm(skip){FIELDS.forEach(function(f){if(f!==skip)$('#'+f).value=S[f]==null?'':S[f]});mark('h');mark('a');segs()}
function segs(){var sp=sport();if(!END[sp].some(function(e){return e[0]===S.end}))S.end='';
  $('#endSeg').innerHTML=END[sp].map(function(e){return '<button type="button" data-v="'+e[0]+'"'+(S.end===e[0]?' class="on"':'')+'>'+e[1]+'</button>'}).join('');
  document.querySelectorAll('[data-k=res] button').forEach(function(b){b.classList.toggle('on',b.dataset.v===S.res)});
  $('#pill').placeholder=autoPill()||'Подпись под счётом'}
function mark(f){var box=$('#'+f).parentNode,cur=box.querySelector('img,i');if(cur)cur.remove();var t=find(S[f]);
  if(t){var im=document.createElement('img');im.src=t.path;im.alt='';box.appendChild(im)}else if(S[f])box.appendChild(document.createElement('i'))}

/* родительный падеж для «Победа …»: Каролина → Каролины, Бостон → Бостона, СКА/ЦСКА — как есть */
function gen(n){n=String(n||'').trim();if(!n)return '';
  return n.split(' ').map(function(w,i,a){
    if(/^[A-ZА-ЯЁ0-9\-]+$/.test(w)&&w.length<=5)return w;
    if(a.length>1&&i<a.length-1&&!/[аяь]$/i.test(w)&&/^(Динамо|Торпедо|Спартак|Локомотив|Шахтёр|Шахтер|Виктория|Нью-Йорк|Ак|Салават|Крылья|Реал|Атлетико|Боруссия|Манчестер|Интер|Бавария)$/i.test(w))return w;
    if(/[кгхжшчщ]а$/i.test(w))return w.slice(0,-1)+'и';
    if(/а$/i.test(w))return w.slice(0,-1)+'ы';
    if(/я$/i.test(w))return w.slice(0,-1)+'и';
    if(/[йь]$/i.test(w))return w.slice(0,-1)+'я';
    if(/(о|е|и|у|ю|э|ы|с)$/i.test(w)&&/с$/i.test(w))return w+'а';
    if(/[оеиуюэы]$/i.test(w))return w;
    return w+'а'}).join(' ')}
function autoPill(){var h=parseInt(S.hs,10),a=parseInt(S.as,10);if(!isFinite(h)||!isFinite(a))return '';
  var e=S.end?' · '+ENDTXT[S.end]:'';if(h===a)return S.end==='pen'?'':'Ничья'+e;return 'Победа '+gen(h>a?S.h:S.a)+e}

/* ---------- ресурсы ---------- */
var IMG={};
function loadImg(src){if(!src)return Promise.resolve(null);if(IMG[src])return IMG[src];
  IMG[src]=new Promise(function(res){var i=new Image();i.onload=function(){res(i)};i.onerror=function(){res(null)};i.src=src});return IMG[src]}
var FONTS=Promise.all([['JV Manrope','fonts/manrope.woff2','200 800']].map(function(f){try{var ff=new FontFace(f[0],'url('+f[1]+')',{weight:f[2]});document.fonts.add(ff);return ff.load().catch(function(){})}catch(e){return 0}}));
function rgb(h){h=String(h||'').replace('#','');if(h.length!==6)return [150,30,40];return [0,2,4].map(function(i){return parseInt(h.substr(i,2),16)})}
function hex(c){return '#'+c.map(function(v){return ('0'+Math.round(v).toString(16)).slice(-2)}).join('')}
function css(c,a){return 'rgba('+c[0]+','+c[1]+','+c[2]+','+(a==null?1:a)+')'}
function colorFromImg(img){
  try{var c=document.createElement('canvas');c.width=c.height=48;var x=c.getContext('2d');x.drawImage(img,0,0,48,48);var d=x.getImageData(0,0,48,48).data,bins={};
    for(var i=0;i<d.length;i+=4){if(d[i+3]<200)continue;var r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx<60||(mx-mn)/mx<.35)continue;
      var hh;if(mx===r)hh=((g-b)/(mx-mn)+6)%6;else if(mx===g)hh=(b-r)/(mx-mn)+2;else hh=(r-g)/(mx-mn)+4;var k=Math.floor(hh*2)%12;(bins[k]=bins[k]||[0,0,0,0]);bins[k][0]+=r;bins[k][1]+=g;bins[k][2]+=b;bins[k][3]++}
    var best=null;for(var k2 in bins)if(!best||bins[k2][3]>best[3])best=bins[k2];if(!best||best[3]<20)return [110,114,124];
    var col=[best[0]/best[3],best[1]/best[3],best[2]/best[3]],m=Math.max.apply(0,col);return col.map(function(v){return Math.round(v*215/m)})}catch(e){return [110,114,124]}}
function cv(w,h){var c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c}
function rnd(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function rr(x,X,Y,w,h,r){x.beginPath();if(x.roundRect)x.roundRect(X,Y,w,h,r);else x.rect(X,Y,w,h)}
function font(x,wt,px){x.font=wt+' '+px+'px '+FM}
function fitW(x,text,wt,px,maxW){font(x,wt,px);while(px>12&&x.measureText(text).width>maxW){px-=1;font(x,wt,px)}return px}
function spaced(x,text,cx,y,sp){var ch=Array.from(text),w=ch.reduce(function(a,c){return a+x.measureText(c).width},0)+sp*(ch.length-1),p=cx-w/2;
  x.textAlign='left';ch.forEach(function(c){x.fillText(c,p,y);p+=x.measureText(c).width+sp});x.textAlign='center'}
function wrap(x,text,maxW){var ws=String(text).split(/\s+/),ls=[],cur='';ws.forEach(function(w){var t=cur?cur+' '+w:w;if(x.measureText(t).width<=maxW||!cur)cur=t;else{ls.push(cur);cur=w}});if(cur)ls.push(cur);return ls}
/* знаки ✓ ✕ ↺ рисуем линиями — шрифт не нужен */
function sym(x,res,cx,cy,r,col,lw){x.save();x.strokeStyle=col;x.lineWidth=lw;x.lineCap='round';x.lineJoin='round';x.beginPath();
  if(res==='w'){x.moveTo(cx-r*.95,cy+r*.02);x.lineTo(cx-r*.28,cy+r*.66);x.lineTo(cx+r*.98,cy-r*.72)}
  else if(res==='l'){x.moveTo(cx-r*.72,cy-r*.72);x.lineTo(cx+r*.72,cy+r*.72);x.moveTo(cx+r*.72,cy-r*.72);x.lineTo(cx-r*.72,cy+r*.72)}
  else{x.arc(cx,cy,r*.8,-.2*Math.PI,1.35*Math.PI);x.stroke();x.beginPath();var ax=cx+r*.8*Math.cos(-.2*Math.PI),ay=cy+r*.8*Math.sin(-.2*Math.PI);x.moveTo(ax-r*.45,ay-r*.05);x.lineTo(ax,ay);x.lineTo(ax+r*.1,ay-r*.45)}
  x.stroke();x.restore()}

/* ---------- слои ---------- */
var LAY={};
function info(){var h=parseInt(S.hs,10),a=parseInt(S.as,10),ok=isFinite(h)&&isFinite(a);
  return {h:h,a:a,ok:ok,win:!ok||h===a?0:(h>a?1:2)}}
function layers(R){
  if(LAY[R])return LAY[R];
  var ht=find(S.h),at=find(S.a);
  LAY[R]=Promise.all([FONTS,loadImg(ht?ht.path:''),loadImg(at?at.path:'')]).then(function(r){
    var I=info(),hc=S.hc?rgb(S.hc):ht&&ht.o?rgb(ht.o[0]):r[1]?colorFromImg(r[1]):[150,30,40],ac=S.ac?rgb(S.ac):at&&at.o?rgb(at.o[0]):r[2]?colorFromImg(r[2]):[40,60,140];
    if(R===1){$('#hc').value=hex(hc);$('#ac').value=hex(ac)}
    var L={R:R,I:I,hc:hc,ac:ac,he:r[1],ae:r[2]};
    L.emb=[r[1],r[2]].map(function(im,i){if(!im)return null;var fade=I.win&&I.win!==i+1;return emblem(im,R,fade)});
    L.top=topText(R,I);L.bot=bottom(R);L.pill=verdict(R);
    return L});
  return LAY[R];
}
function emblem(img,R,fade){var S0=230*R,sc=Math.min(S0/img.width,S0/img.height),w=img.width*sc,h=img.height*sc,m=40*R,c=cv(w+2*m,h+2*m),x=c.getContext('2d');
  x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=36*R;x.shadowOffsetY=14*R;
  if(fade){x.filter='grayscale(1) brightness(.75)';x.globalAlpha=.5}
  x.drawImage(img,m,m,w,h);x.restore();
  if(fade&&x.filter===undefined){x.globalCompositeOperation='saturation';x.fillStyle='#808080';x.fillRect(0,0,c.width,c.height)}
  return c}
function topText(R,I){var c=cv(W*R,TOP*R),x=c.getContext('2d'),r=function(v){return v*R},lg=LG[S.lg]||LG.KHL;
  x.textAlign='center';x.textBaseline='middle';
  // JARVIS | лига
  font(x,800,r(28));var wj=x.measureText('JARVIS').width,tag=lg[1],wt=x.measureText(tag).width,gx=r(16),tot=wj+gx*2+r(3)+wt,x0=r(540)-tot/2;
  x.textAlign='left';x.fillStyle='#fff';x.fillText('JARVIS',x0,r(60));x.fillStyle='rgba(255,255,255,.55)';x.fillRect(x0+wj+gx,r(47),r(3),r(26));x.fillStyle=lg[2];x.fillText(tag,x0+wj+gx*2+r(3),r(60));
  x.textAlign='center';x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=r(18);
  fitW(x,'ИТОГ МАТЧА',800,r(72),r(900));x.fillText('ИТОГ МАТЧА',r(540),r(135));x.shadowBlur=0;
  var dl=(S.date?S.date+' · ':'')+lg[0];font(x,700,r(22));x.fillStyle='rgba(255,255,255,.78)';spaced(x,dl.toUpperCase(),r(540),r(193),r(1.5));
  // счёт
  if(I.ok||S.hs||S.as){font(x,800,r(150));var hs=String(S.hs),as=String(S.as),cw=r(60);
    x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=r(24);
    x.textAlign='right';x.fillStyle=I.win===2?'rgba(255,255,255,.55)':'#fff';x.fillText(hs,r(540)-cw/2,r(392));
    x.textAlign='left';x.fillStyle=I.win===1?'rgba(255,255,255,.55)':'#fff';x.fillText(as,r(540)+cw/2,r(392));
    x.textAlign='center';x.fillStyle='rgba(255,255,255,.45)';x.beginPath();x.arc(r(540),r(368),r(9),0,7);x.arc(r(540),r(414),r(9),0,7);x.fill();x.shadowBlur=0}
  // названия
  [[S.h,200,I.win===2],[S.a,880,I.win===1]].forEach(function(t){if(!t[0])return;var s=fitW(x,t[0].toUpperCase(),800,r(34),r(330));x.fillStyle=t[2]?'rgba(255,255,255,.6)':'#fff';x.fillText(t[0].toUpperCase(),r(t[1]),r(560))});
  // подпись под счётом
  var pill=(S.pill||autoPill()).toUpperCase();
  if(pill){var ps=fitW(x,pill,800,r(20),r(420)),pw=x.measureText(pill).width+r(48)+r(1.2)*pill.length;rr(x,r(540)-pw/2,r(474),pw,r(46),r(23));x.fillStyle='rgba(10,8,14,.62)';x.fill();
    x.fillStyle='#f6d27a';spaced(x,pill,r(540),r(498),r(1.2))}
  return c}
function bottom(R){var c=cv(W*R,(H-TOP)*R),x=c.getContext('2d'),r=function(v){return v*R},hk=sport()==='h',hh=c.height;
  var g=x.createLinearGradient(0,0,0,hh);if(hk){g.addColorStop(0,'#e9f0f8');g.addColorStop(1,'#d6e2ee')}else{g.addColorStop(0,'#eef2ea');g.addColorStop(1,'#dbe4d4')}
  x.fillStyle=g;x.fillRect(0,0,c.width,hh);
  // фактура: царапины льда / полосы газона
  var rn=rnd(7);if(hk){x.strokeStyle='rgba(120,150,185,.16)';x.lineWidth=r(1.2);for(var i=0;i<70;i++){var X=rn()*c.width,Y=rn()*hh,L=r(60+rn()*260),A=(rn()-.5)*.6;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+L*.5,Y+L*A*.5+r(rn()*14-7),X+L,Y+L*A);x.stroke()}}
  else{for(var k=0;k<9;k++){x.fillStyle=k%2?'rgba(110,140,90,.06)':'rgba(255,255,255,.08)';x.fillRect(0,k*hh/9,c.width,hh/9)}}
  var sh=x.createLinearGradient(0,0,0,r(40));sh.addColorStop(0,'rgba(0,0,0,.22)');sh.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=sh;x.fillRect(0,0,c.width,r(40));
  // карточка
  var cy0=r(56),ch=r(560);x.save();x.shadowColor='rgba(20,35,60,.18)';x.shadowBlur=r(40);x.shadowOffsetY=r(12);rr(x,r(48),cy0,r(984),ch,r(30));x.fillStyle='#fff';x.fill();x.restore();
  x.textAlign='center';x.textBaseline='middle';
  font(x,700,r(20));x.fillStyle='#8a94a6';spaced(x,'ПРОГНОЗ',r(540),cy0+r(46),r(3));
  var pick=(S.pick||'').toUpperCase(),ps=r(46),ls=[pick];font(x,800,ps);
  while(x.measureText(pick).width>r(920)&&ps>r(34)){ps-=r(1);font(x,800,ps)}
  if(x.measureText(pick).width>r(920)){ps=r(44);font(x,800,ps);ls=wrap(x,pick,r(900));
    while((ls.length>2||ls.some(function(l){return x.measureText(l).width>r(900)}))&&ps>r(26)){ps-=r(2);font(x,800,ps);ls=wrap(x,pick,r(900))}}
  var y=cy0+r(118)-(ls.length-1)*ps*.55;x.fillStyle='#13233f';ls.forEach(function(l,i){x.fillText(l,r(540),y+i*ps*1.12)});
  y=cy0+r(118)+(ls.length-1)*ps*.6+r(72);
  c.py=y/R+(S.kef?112:70);
  if(S.kef){var kt='КЭФ '+String(S.kef).replace('.',',');font(x,800,r(24));var kw=x.measureText(kt).width+r(44);rr(x,r(540)-kw/2,y-r(24),kw,r(48),r(24));x.fillStyle='#13233f';x.fill();x.fillStyle='#fff';spaced(x,kt,r(540),y+r(1),r(1))}
  if(S.note){var ny=cy0+r(462);font(x,700,r(24));var nt=S.note,nw=Math.min(x.measureText(nt).width,r(820));fitW(x,nt,700,r(24),r(820));nw=x.measureText(nt).width;
    var ix=r(540)-(nw+r(42))/2;x.beginPath();x.arc(ix+r(15),ny,r(15),0,7);x.fillStyle=VC[S.res]||VC.l;x.fill();sym(x,S.res,ix+r(15),ny,r(7),'#fff',r(3.2));
    x.fillStyle='#3a4660';x.textAlign='left';x.fillText(nt,ix+r(42),ny+r(1));x.textAlign='center'}
  if(S.foot){font(x,800,r(26));x.fillStyle='#d03a52';x.fillText(S.foot,r(540),hh-r(42))}
  return c}
function verdict(R){var r=function(v){return v*R},t=VT[S.res]||VT.l,c=cv(r(560),r(150)),x=c.getContext('2d');font(x,800,r(58));
  var tw=x.measureText(t).width,w=tw+r(170),cx=c.width/2,cy=c.height/2;rr(x,cx-w/2,cy-r(56),w,r(112),r(56));
  x.save();x.shadowColor=css(rgb(VC[S.res]||VC.l),.45);x.shadowBlur=r(30);x.shadowOffsetY=r(10);x.fillStyle=VC[S.res]||VC.l;x.fill();x.restore();
  var x0=cx-(tw+r(70))/2;sym(x,S.res,x0+r(22),cy,r(20),'#fff',r(8));x.fillStyle='#fff';x.textAlign='left';x.textBaseline='middle';x.fillText(t,x0+r(70),cy+r(2));
  return c}

/* ---------- кадр ---------- */
function scene(ctx,L,tau){
  var R=L.R,r=function(v){return v*R},I=L.I,t=tau==null?0:tau*2*Math.PI;
  var main=I.win===2?L.ac:L.hc,sec=I.win===2?L.hc:L.ac;
  // верх: цветной фон победителя с мягко плывущими пятнами
  ctx.fillStyle=css(main.map(function(v){return v*.22+6}));ctx.fillRect(0,0,r(W),r(TOP));
  function blob(cx,cy,rad,col,a){var g=ctx.createRadialGradient(r(cx),r(cy),0,r(cx),r(cy),r(rad));g.addColorStop(0,css(col,a));g.addColorStop(1,css(col,0));ctx.fillStyle=g;ctx.fillRect(0,0,r(W),r(TOP))}
  blob(260+40*Math.sin(t),220+25*Math.cos(t),620,main,.95);
  blob(860-35*Math.sin(t+1),330+20*Math.sin(t),520,I.win?main:sec,I.win?.7:.85);
  blob(560+30*Math.cos(t),-40,420,main.map(function(v){return Math.min(255,v+60)}),.35);
  var v=ctx.createLinearGradient(0,0,0,r(TOP));v.addColorStop(0,'rgba(0,0,0,.35)');v.addColorStop(.45,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.45)');ctx.fillStyle=v;ctx.fillRect(0,0,r(W),r(TOP));
  // косой блик
  ctx.save();ctx.globalAlpha=.07;ctx.fillStyle='#fff';ctx.beginPath();var sx=r(-300+((tau||0)*1680));ctx.moveTo(sx,0);ctx.lineTo(sx+r(160),0);ctx.lineTo(sx-r(240),r(TOP));ctx.lineTo(sx-r(400),r(TOP));ctx.fill();ctx.restore();
  // эмблемы
  [[0,200,0],[1,880,.6*Math.PI]].forEach(function(e){var c=L.emb[e[0]];if(!c)return;var dy=tau==null?0:5*Math.sin(t+e[2]),rot=tau==null?0:1.2*Math.sin(t+e[2]+.9);
    ctx.save();ctx.translate(r(e[1]),r(392+dy));ctx.rotate(rot*Math.PI/180);ctx.drawImage(c,-c.width/2,-c.height/2);ctx.restore()});
  ctx.drawImage(L.top,0,0);
  ctx.drawImage(L.bot,0,r(TOP));
  var p=L.pill,s=tau==null?1:1+.025*Math.sin(t*2),py=r(TOP)+r(Math.max(300,L.bot.py));
  ctx.save();ctx.translate(r(540),py);ctx.scale(s,s);ctx.drawImage(p,-p.width/2,-p.height/2);ctx.restore();
}

/* ---------- превью ---------- */
var pv=$('#pv'),pctx=pv.getContext('2d'),playing=true,t0=performance.now(),cur=null,raf=0;
function redraw(){LAY={};save();layers(1).then(function(L){cur=L;if(!playing)scene(pctx,L,null);if(!raf)loop()})}
function loop(){raf=requestAnimationFrame(function(){raf=0;if(!cur)return;if(playing){scene(pctx,cur,((performance.now()-t0)/1000/DUR)%1);loop()}})}
$('#play').onclick=function(){playing=!playing;this.textContent=playing?'⏸ Пауза':'▶ Анимация';if(playing){t0=performance.now();loop()}else if(cur)scene(pctx,cur,null)};

/* ---------- экспорт ---------- */
function fname(ext){var n=function(s){return String(s||'').replace(/[^0-9a-zа-яё]+/gi,'-').replace(/^-|-$/g,'')};return 'jarvis-itog-'+n(S.h)+'-'+n(S.a)+'-'+n(S.hs+'-'+S.as)+'.'+ext}
function give(blob,name){var file;try{file=new File([blob],name,{type:blob.type})}catch(e){}
  if(matchMedia('(pointer:coarse)').matches&&file&&navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file]}).catch(function(){dl(blob,name)});dl(blob,name)}
function dl(blob,name){var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}
function busy(btn,on,lab){if(on){btn.dataset.l=btn.textContent;btn.disabled=true;btn.textContent=lab||'Готовлю…'}else{btn.disabled=false;btn.textContent=btn.dataset.l}}
function say(m){$('#msg').textContent=m||''}
var tick=function(){return new Promise(function(r){setTimeout(r,0)})};
function png(btn,R){busy(btn,1);
  layers(R).then(function(L){var c=cv(W*R,H*R);scene(c.getContext('2d'),L,null);return new Promise(function(r){c.toBlob(r,'image/png')})})
  .then(function(b){give(b,fname('png').replace('.png',R>1?'-2x.png':'.png'));say('Готово: PNG '+W*R+'×'+H*R+'.')})
  .catch(function(e){say('Не получилось: '+e.message)}).then(function(){busy(btn,0)})}
function mp4(btn){
  if(!window.VideoEncoder||!window.Mp4Muxer){say('Этот браузер не умеет делать видео — сохраните GIF или откройте страницу в Chrome / Safari 17+.');return}
  var FPS=30,N=DUR*FPS;busy(btn,1);
  var cfgs=['avc1.640028','avc1.4d0028','avc1.42003e'].map(function(c){return {codec:c,width:W,height:H,bitrate:8e6,framerate:FPS,avc:{format:'avc'}}});
  function pick(i){if(i>=cfgs.length)return Promise.reject(new Error('видеокодек H.264 недоступен'));
    return VideoEncoder.isConfigSupported(cfgs[i]).then(function(r){return r.supported?cfgs[i]:pick(i+1)},function(){return pick(i+1)})}
  var cfg;
  pick(0).then(function(c){cfg=c;return layers(1)}).then(function(L){
    var muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:H,frameRate:FPS},fastStart:'in-memory'});
    var err=null,enc=new VideoEncoder({output:function(ch,meta){muxer.addVideoChunk(ch,meta)},error:function(e){err=e}});
    enc.configure(cfg);var c=cv(W,H),x=c.getContext('2d'),us=1e6/FPS,n=0;
    function step(){if(err)return Promise.reject(err);if(n>=N)return enc.flush();
      scene(x,L,n/N);var vf=new VideoFrame(c,{timestamp:Math.round(n*us),duration:Math.round(us)});enc.encode(vf,{keyFrame:n%60===0});vf.close();n++;
      if(n%10===0)btn.textContent='Кадр '+n+' из '+N;return (enc.encodeQueueSize>8||n%5===0?tick():Promise.resolve()).then(step)}
    return step().then(function(){if(err)throw err;enc.close();muxer.finalize();give(new Blob([muxer.target.buffer],{type:'video/mp4'}),fname('mp4'));say('Готово: видео 1080×1350, '+DUR+' с, по кругу.')});
  }).catch(function(e){say('Не получилось: '+e.message)}).then(function(){busy(btn,0)})}
/* GIF как у ординара: палитра на каждый кадр, дизеринг Байера, неизменные пиксели прозрачные */
var BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(function(v){return (v+.5)/16-.5});
function dither(px,w,amp){for(var i=0,n=px.length/4;i<n;i++){var x=i%w,y=(i/w)|0,d=BAYER[(y&3)*4+(x&3)]*amp,q=i*4;
  px[q]=Math.max(0,Math.min(255,px[q]+d));px[q+1]=Math.max(0,Math.min(255,px[q+1]+d));px[q+2]=Math.max(0,Math.min(255,px[q+2]+d))}}
function gif(btn){
  var G=window.gifenc,FPS=15,N=DUR*FPS;busy(btn,1);
  layers(1).then(function(L){var big=cv(W,H),bx=big.getContext('2d',{willReadFrequently:true}),enc=G.GIFEncoder(),n=0,prev=null;
    function step(){if(n>=N)return Promise.resolve();scene(bx,L,n/N);var px=bx.getImageData(0,0,W,H).data,src=px.slice();
      var pal=G.quantize(px,255,{format:'rgb565'});dither(px,W,8);var idx=G.applyPalette(px,pal,'rgb565');
      if(prev){var T=pal.length;pal.push([0,0,0]);for(var k=0,q=0;k<idx.length;k++,q+=4)
        if(Math.abs(src[q]-prev[q])+Math.abs(src[q+1]-prev[q+1])+Math.abs(src[q+2]-prev[q+2])<4)idx[k]=T;else{prev[q]=src[q];prev[q+1]=src[q+1];prev[q+2]=src[q+2]}
        enc.writeFrame(idx,W,H,{palette:pal,delay:Math.round(1000/FPS),transparent:true,transparentIndex:T,dispose:1})}
      else{prev=src;enc.writeFrame(idx,W,H,{palette:pal,delay:Math.round(1000/FPS),dispose:1})}
      n++;btn.textContent='Кадр '+n+' из '+N;return tick().then(step)}
    return step().then(function(){enc.finish();var b=new Blob([enc.bytes()],{type:'image/gif'});give(b,fname('gif'));say('Готово: GIF 1080×1350, '+(b.size/1048576).toFixed(1)+' МБ.')})})
  .catch(function(e){say('Не получилось: '+e.message)}).then(function(){busy(btn,0)})}

/* ---------- события ---------- */
var rdT;
$('#f').addEventListener('input',function(e){var f=e.target.id;if(FIELDS.indexOf(f)<0)return;S[f]=e.target.value;
  if(f==='lg'){fillDl();toForm()}
  if(f==='h'||f==='a'){mark(f);S[f+'c']=''}
  if(f!=='pill')$('#pill').placeholder=autoPill()||'Подпись под счётом';
  clearTimeout(rdT);rdT=setTimeout(redraw,120)});
$('#endSeg').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;S.end=b.dataset.v;segs();redraw()});
document.querySelector('[data-k=res]').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;S.res=b.dataset.v;segs();redraw()});
document.querySelector('.st-act').addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b||b.disabled)return;say('');
  ({png2:function(){png(b,2)},png1:function(){png(b,1)},mp4:function(){mp4(b)},gif:function(){gif(b)}})[b.dataset.act]()});
$('#reset').onclick=function(){if(confirm('Очистить все поля?')){var d=def();S={lg:S.lg,date:today(),h:'',a:'',hs:'',as:'',end:'',pill:'',pick:'',kef:'',res:'w',note:'',foot:d.foot};toForm();redraw()}};

/* ---------- без интернета (общий sw.js студии) ---------- */
function net(t,ok){var n=$('#net');n.textContent=t;n.classList.toggle('ok',!!ok)}
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js').then(function(){return navigator.serviceWorker.ready}).then(function(){
    navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.t==='progress')net('Сохраняю для офлайна: '+e.data.n+' из '+e.data.of);if(e.data&&e.data.t==='ready')net('✓ Работает без интернета',1)});
    navigator.serviceWorker.controller?navigator.serviceWorker.controller.postMessage('status'):net('Сохраняю для офлайна…');
    if(!navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',function(){navigator.serviceWorker.controller.postMessage('status')});
  }).catch(function(){net('Офлайн-режим недоступен в этом браузере')});
}else net('Офлайн-режим недоступен в этом браузере');
if(!navigator.onLine)net('Нет интернета · работаю из сохранённого',1);

fillDl();toForm();redraw();
})();
