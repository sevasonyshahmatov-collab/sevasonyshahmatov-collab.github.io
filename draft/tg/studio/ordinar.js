/* Студия: генератор баннера ординара — тот же шаблон, что рисует бот (render/versus.py + versus_anim.py, 15.10):
   две панели клубов «топографическими» кольцами, эмблемы в белом контуре, буквы клубов, vs, дата/время/кэфы П1-Х-П2,
   марка «JARVIS | лига». Всё рисуется на canvas: PNG 2160×2160, видео MP4 1080×1080 4 с по кругу
   (панели колышутся как флаг, эмблемы «парят»), GIF 540×540 запасной. Ввод хранится в localStorage. */
(function(){
var $=function(s){return document.querySelector(s)};
var W=1080, BG=[22,20,24], P1=[100,0,620,672], P2=[460,408,980,1080], EMB=380, EMB_DY=6, PAD=30;
var GOLD=[255,194,61], ICE=[122,202,255];
var LG={KHL:['КХЛ','KXL',GOLD,'h'],NHL:['НХЛ','NHL',ICE,'h'],VHL:['ВХЛ','ВХЛ',GOLD,'h'],
  EPL:['АПЛ','АПЛ',GOLD,'f'],LALIGA:['Ла Лига','LALIGA',GOLD,'f'],SERIEA:['Серия А','SERIE A',GOLD,'f'],BUNDES:['Бундеслига','BUNDESLIGA',GOLD,'f'],
  LIGUE1:['Лига 1','LIGUE 1',GOLD,'f'],RPL:['РПЛ','РПЛ',GOLD,'f'],UCL:['Лига чемпионов','UCL',GOLD,'f'],UEL:['Лига Европы','UEL',GOLD,'f']};
var MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var KEY='jv-studio-ord-v1';
var FONT_AB='"JV Alumni"', FONT_OS='"Oswald"', FONT_MR='"JV Manrope"';

/* ---------- команды ---------- */
var ORD=window.JV_ORD||{}, BYS={h:{},f:{}};
(window.JV_TEAMS||[]).forEach(function(r){var t={path:'/assets/'+r[0]+'.webp',slug:r[0],n:r[1],sp:r[0].slice(0,2)==='em'?'h':'f',o:ORD[r[0]]};
  var BY=BYS[t.sp];BY[norm(r[1])]=t; if(t.o)BY[norm(t.o[2])]=BY[norm(t.o[2])]||t;});
var EXTRA={'нью-йорк айлендерс':'em/nhl_nyi','нью-йорк рейнджерс':'em/nhl_nyr','салават':'em/salavat','динамо м':'em/dinamo_msk','динамо мн':'em/dinamo_minsk','шанхай':'em/shanghai','njd':'em/nhl_njd'};
function norm(s){return String(s||'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ')}
function find(name){var n=norm(name),BY=BYS[sport()];if(!n)return null;if(BY[n])return BY[n];
  if(EXTRA[n]){for(var k in BY)if(BY[k].slug===EXTRA[n])return BY[k]}
  return null}
function sport(){return (LG[S.lg]||LG.KHL)[3]}
function fillDl(){var BY=BYS[sport()],seen={};$('#dl').innerHTML=Object.keys(BY).map(function(k){var t=BY[k];if(seen[t.n])return '';seen[t.n]=1;
  return '<option value="'+esc(t.n)+'">'+(t.o?t.o[2]:'')+'</option>'}).join('')}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* ---------- цвета ---------- */
function hex2(c){return '#'+c.map(function(v){return ('0'+Math.round(v).toString(16)).slice(-2)}).join('')}
function rgb(h){h=String(h||'').replace('#','');if(h.length!==6)return [120,124,132];return [0,2,4].map(function(i){return parseInt(h.substr(i,2),16)})}
function lum(c){return .299*c[0]+.587*c[1]+.114*c[2]}
function mix(c,k){var t=k>0?255:0;k=Math.abs(k);return c.map(function(a){return Math.round(a+(t-a)*k)})}
function css(c,a){return 'rgba('+c[0]+','+c[1]+','+c[2]+','+(a==null?1:a)+')'}
/* гостям — второй фирменный цвет, если цвета клубов почти одинаковые (как versus._distinct) */
function distinct(hc,ac,ac2){
  if(Math.hypot(hc[0]-ac[0],hc[1]-ac[1],hc[2]-ac[2])>=110||!ac2)return ac;
  if(Math.max.apply(0,ac2)-Math.min.apply(0,ac2)<40)return ac;
  if(lum(ac2)<70){var k=170/Math.max.apply(0,ac2);return ac2.map(function(v){return Math.min(255,Math.round(v*k))})}
  return ac2;
}
/* цвет клуба, которого нет в базе бота, — по эмблеме: самый частый насыщенный оттенок */
function colorFromImg(img){
  try{var c=document.createElement('canvas');c.width=c.height=48;var x=c.getContext('2d');x.drawImage(img,0,0,48,48);
    var d=x.getImageData(0,0,48,48).data,bins={};
    for(var i=0;i<d.length;i+=4){if(d[i+3]<200)continue;var r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);
      if(mx<60||(mx-mn)/mx<.35)continue;var h;if(mx===r)h=((g-b)/(mx-mn)+6)%6;else if(mx===g)h=(b-r)/(mx-mn)+2;else h=(r-g)/(mx-mn)+4;
      var k=Math.floor(h*2)%12;(bins[k]=bins[k]||[0,0,0,0]);bins[k][0]+=r;bins[k][1]+=g;bins[k][2]+=b;bins[k][3]++}
    var best=null;for(var k2 in bins)if(!best||bins[k2][3]>best[3])best=bins[k2];
    if(!best||best[3]<20)return [120,124,132];
    var col=[best[0]/best[3],best[1]/best[3],best[2]/best[3]],m=Math.max.apply(0,col),s=215/m;
    return col.map(function(v){return Math.min(255,Math.round(v*s))});
  }catch(e){return [120,124,132]}
}

/* ---------- состояние ---------- */
function today(){var d=new Date();return d.getDate()+' '+MON[d.getMonth()]}
function def(){return {lg:'NHL',tag:'NHL',h:'Нью-Джерси',a:'Детройт',ha:'NJD',aa:'DET',hc:'#ce1126',ac:'#ce1126',hs:'НЬЮ-ДЖЕРСИ · NEW JERSEY DEVILS',as:'ДЕТРОЙТ · DETROIT RED WINGS',
  date:today(),time:'03:00',tz:'время московское',o1:'1.80',o2:'4.40',o3:'3.70',ot:'основное время'}}
var S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.lg)S=def();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
var FIELDS=['lg','tag','h','a','ha','aa','hc','ac','hs','as','date','time','tz','o1','o2','o3','ot'];
function toForm(skip){FIELDS.forEach(function(f){if(f!==skip)$('#'+f).value=S[f]==null?'':S[f]});mark('h');mark('a')}
function mark(f){var box=$('#'+f).parentNode,cur=box.querySelector('img,i');if(cur)cur.remove();var t=find(S[f]);
  if(t){var im=document.createElement('img');im.src=t.path;im.alt='';box.appendChild(im)}else if(S[f]){box.appendChild(document.createElement('i'))}}
/* выбрали команду — подставляем буквы, цвет и подпись, как у бота */
function autoTeam(f){
  var t=find(S[f]),home=f==='h';
  if(t&&t.o){S[f+'a']=t.o[2];S[f+'s']=t.o[3];S[f+'c']=t.o[0]}
  else{S[f+'a']=String(S[f]||'').replace(/[^A-Za-zА-Яа-яЁё]/g,'').slice(0,3).toUpperCase();S[f+'s']=String(S[f]||'').toUpperCase();S[f+'c']='';}
  if(!home||S.a){var at=find(S.a);if(at&&at.o)S.ac=hex2(distinct(rgb(S.hc),rgb(at.o[0]),rgb(at.o[1])))}
  if(!t||!t.o)loadImg(t?t.path:'').then(function(img){if(img&&!S[f+'c']){S[f+'c']=hex2(colorFromImg(img));if(f==='h'&&S.a)autoTeam('a');toForm();redraw()}else if(!S[f+'c']){S[f+'c']='#787c84';toForm();redraw()}});
}

/* ---------- ресурсы ---------- */
var IMG={};
function loadImg(src){if(!src)return Promise.resolve(null);if(IMG[src])return IMG[src];
  IMG[src]=new Promise(function(res){var i=new Image();i.onload=function(){res(i)};i.onerror=function(){res(null)};i.src=src});return IMG[src]}
var FONTS=Promise.all([
  ['JV Alumni','fonts/alumnisans.woff2','100 900'],['JV Manrope','fonts/manrope.woff2','200 800']
].map(function(f){try{var ff=new FontFace(f[0],'url('+f[1]+')',{weight:f[2]});document.fonts.add(ff);return ff.load().catch(function(){})}catch(e){return 0}})
.concat([document.fonts.load('700 40px Oswald','JARVIS ДЕКАБРЯ'),document.fonts.load('600 40px Oswald','0123')]));

/* ---------- рисование слоёв ---------- */
function cv(w,h){var c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c}
function rnd(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function sm(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
/* панель клуба: концентрические кольца тон-в-тон, перелив яркости (versus._panel); с запасом PAD для «флага».
   open — стороны, уходящие за кадр (там узор продолжается в запас, остальные края прозрачные) */
function panel(rect,color,ctr,seed,fade,R,open){
  var w=rect[2]-rect[0],h=rect[3]-rect[1],c=cv((w+2*PAD)*R,(h+2*PAD)*R),x=c.getContext('2d'),im=x.createImageData(c.width,c.height),d=im.data;
  var g=rnd(seed),amp=[0,0,0].map(function(){return .004+g()*.008}),ph=[0,0,0].map(function(){return g()*6}),ks=[2,3,5];
  var cx=ctr[0]*w,cy=ctr[1]*h,dim=.42,s2=2*Math.pow(.38*w,2);
  for(var py=0;py<c.height;py++){var y=(py+.5)/R-PAD,t=fade==='down'?y/h:1-y/h,lt=dim+(1.06-dim)*sm(t*1.15),dy=(y-cy)/w;
    var ay=Math.min(1,Math.max(0,open.t?1:(y+.5/R)*R+.5),open.b?1:(h-y)*R+.5);
    for(var px=0;px<c.width;px++){var xx=(px+.5)/R-PAD,dx=(xx-cx)/w,an=Math.atan2(dy,dx);
      var wob=amp[0]*Math.sin(ks[0]*an+ph[0])+amp[1]*Math.sin(ks[1]*an+ph[1])+amp[2]*Math.sin(ks[2]*an+ph[2]);
      var r=Math.cbrt(Math.abs(dx*dx*dx)+Math.abs(dy*dy*dy))+wob,ring=Math.max(-1,Math.min(1,Math.sin(r*2*Math.PI*15)*3));
      var l=lt*(1+.10*Math.exp(-((xx-cx)*(xx-cx)+(y-cy)*(y-cy))/s2))*(1+.075*ring);
      var ax=Math.min(open.l?1:xx*R+.5,open.r?1:(w-xx)*R+.5),a=Math.max(0,Math.min(1,ay,ax));
      var i=(py*c.width+px)*4;d[i]=Math.min(255,color[0]*l);d[i+1]=Math.min(255,color[1]*l);d[i+2]=Math.min(255,color[2]*l);d[i+3]=a*255}}
  x.putImageData(im,0,0);return c;
}
/* эмблема в белом контуре-«наклейке» (poster._emblem) */
function sticker(img,size,R){
  var S0=size*R,pad=Math.max(10,size/14)*R,iw,ih;
  if(!img){return null}
  var sc=Math.min(S0/img.width,S0/img.height);iw=img.width*sc;ih=img.height*sc;
  var c=cv(iw+2*pad,ih+2*pad),x=c.getContext('2d'),sil=cv(c.width,c.height),sx=sil.getContext('2d');
  sx.drawImage(img,pad,pad,iw,ih);sx.globalCompositeOperation='source-in';sx.fillStyle='#fff';sx.fillRect(0,0,sil.width,sil.height);
  var e=Math.max(4,size/40)*1.25*R;
  for(var k=0;k<32;k++){var a=k/32*2*Math.PI;x.drawImage(sil,Math.cos(a)*e,Math.sin(a)*e);if(k%2===0)x.drawImage(sil,Math.cos(a)*e*.5,Math.sin(a)*e*.5)}
  x.drawImage(sil,0,0);x.drawImage(img,pad,pad,iw,ih);
  return c;
}
/* размытая тень формы: рисуем саму форму далеко за холстом, а тень сдвигом возвращаем на место */
function blurShadow(src,color,sigma,R){
  var m=Math.ceil(sigma*3*R),c=cv(src.width+2*m,src.height+2*m),x=c.getContext('2d'),F=c.width+src.width+100;
  x.shadowColor=color;x.shadowBlur=sigma*2*R;x.shadowOffsetX=F;x.drawImage(src,m-F,m);return {c:c,m:m};
}
function fitFont(x,text,bw,bh,wt,fam){
  var s=Math.round(bh*1.6);
  while(s>10){x.font=wt+' '+s+'px '+fam;var m=x.measureText(text);
    if(m.actualBoundingBoxLeft+m.actualBoundingBoxRight<=bw&&m.actualBoundingBoxAscent+m.actualBoundingBoxDescent<=bh)return s;
    s-=Math.max(1,Math.floor(s/40))}
  return 10;
}
/* текст так, чтобы верх чернил был на y; anchor l/r — край чернил на x */
function ink(x,text,px,py,anchor){x.textBaseline='alphabetic';x.textAlign='left';var m=x.measureText(text);
  x.fillText(text,anchor==='r'?px-m.actualBoundingBoxRight:px+m.actualBoundingBoxLeft,py+m.actualBoundingBoxAscent);
  return m.actualBoundingBoxAscent+m.actualBoundingBoxDescent}
function vertical(x,text,cx,cy,size,color,ccw,R){
  x.save();x.font='600 '+size*R+'px '+FONT_MR;x.fillStyle=color;x.textBaseline='middle';x.textAlign='left';
  var sp=size*.14*R,ch=Array.from(text),wid=ch.reduce(function(a,c){return a+x.measureText(c).width},0)+sp*(ch.length-1);
  x.translate(cx*R,cy*R);x.rotate(ccw?-Math.PI/2:Math.PI/2);var p=-wid/2;
  ch.forEach(function(c){x.fillText(c,p,0);p+=x.measureText(c).width+sp});x.restore();
}
function odds(){var o=[S.o1,S.o2,S.o3].map(function(v){v=parseFloat(String(v||'').replace(',','.'));return isFinite(v)&&v>0?v:0});return o.some(Boolean)?o:null}
function foreground(R,hc,ac,acc){
  var c=cv(W*R,W*R),x=c.getContext('2d'),r=function(v){return v*R};
  var ha=(S.ha||'').toUpperCase(),aa=(S.aa||'').toUpperCase();
  // буквы клубов: хозяева слева, «vs», гости справа — лесенкой; размер общий, по самой длинной
  var fs=Math.min(ha?fitFont(x,ha,r(340),r(155),900,FONT_AB):999,aa?fitFont(x,aa,r(340),r(155),900,FONT_AB):999);
  x.font='900 '+fs+'px '+FONT_AB;
  if(ha){x.fillStyle=css(mix(hc,.06));ink(x,ha,r(684),r(36),'l')}
  x.font='600 '+r(40)+'px '+FONT_OS;x.fillStyle='rgb(245,245,245)';x.textBaseline='middle';x.textAlign='left';x.fillText('vs',r(690),r(218));
  x.font='900 '+fs+'px '+FONT_AB;
  if(aa){x.fillStyle=css(mix(ac,.06));ink(x,aa,r(1030),r(241),'r')}
  // подписи сбоку
  if(S.hs)vertical(x,'#'+S.hs.toUpperCase(),50,336,17,css(hc),true,R);
  if(S.as)vertical(x,'#'+S.as.toUpperCase(),1030,744,17,css(ac),false,R);
  // дата, время, линия
  var X0=130,X1=430,cxm=r((X0+X1)/2),od=odds(),dy=od?0:90;x.textAlign='center';x.textBaseline='middle';
  if(S.date){var dt=S.date.toUpperCase(),s1=fitFont(x,dt,r(X1-X0),r(30),600,FONT_OS);x.font='600 '+s1+'px '+FONT_OS;x.fillStyle=css(acc);x.textAlign='center';x.textBaseline='middle';x.fillText(dt,cxm,r(726+dy))}
  if(S.time){var s2=fitFont(x,S.time,r(X1-X0),r(74),700,FONT_OS);x.font='700 '+s2+'px '+FONT_OS;x.fillStyle='rgb(250,250,250)';x.textAlign='center';x.textBaseline='middle';x.fillText(S.time,cxm,r(800+dy))}
  if(S.tz){x.font='600 '+r(19)+'px '+FONT_MR;x.fillStyle='rgb(205,203,210)';x.fillText(S.tz,cxm,r(860+dy))}
  if(od){
    var pw=88,gap=12,y0=930,px=(X0+X1)/2-(3*pw+2*gap)/2;
    ['П1','Х','П2'].forEach(function(lab,i){
      x.fillStyle=css(acc);x.beginPath();if(x.roundRect)x.roundRect(r(px),r(y0),r(pw),r(46),r(46*.28));else x.rect(r(px),r(y0),r(pw),r(46));x.fill();
      x.font='600 '+r(30)+'px '+FONT_OS;x.fillStyle='rgb(24,20,14)';x.textBaseline='middle';x.fillText(od[i]?od[i].toFixed(2):'—',r(px+pw/2),r(y0+23+1));
      x.font='700 '+r(15)+'px '+FONT_MR;x.fillStyle='rgb(170,168,176)';x.textBaseline='bottom';x.fillText(lab,r(px+pw/2),r(y0-8));
      px+=pw+gap});
    if(S.ot){x.font='700 '+r(14)+'px '+FONT_MR;x.fillStyle='rgb(150,148,156)';x.textBaseline='middle';x.fillText(S.ot.toUpperCase(),cxm,r(1000))}
  }
  // марка канала: JARVIS | ЛИГА
  var tag=(S.tag||'').toUpperCase();x.font='700 '+r(24)+'px '+FONT_OS;x.textBaseline='alphabetic';
  var wj=x.measureText('JARVIS').width,wt=tag?x.measureText(tag).width:0,gx=r(14),bar=r(3),xr=cxm+(wj+(tag?gx*2+bar+wt:0))/2,yb=r(1056);
  x.textAlign='right';
  if(tag){x.fillStyle=css(acc);x.fillText(tag,xr,yb);x.fillStyle='rgb(220,220,225)';x.fillRect(xr-wt-gx-bar,yb-r(22),bar,r(22));x.fillStyle='rgb(245,245,245)';x.fillText('JARVIS',xr-wt-2*gx-bar,yb)}
  else{x.fillStyle='rgb(245,245,245)';x.fillText('JARVIS',xr,yb)}
  return c;
}
function background(R){var c=cv(W*R,W*R),x=c.getContext('2d');x.fillStyle=css(BG);x.fillRect(0,0,c.width,c.height);
  var g=x.createRadialGradient(760*R,300*R,0,760*R,300*R,900*R);g.addColorStop(0,'rgba(255,255,255,.035)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);return c}
function grain(R){var c=cv(W*R,W*R),x=c.getContext('2d'),im=x.createImageData(c.width,c.height),d=im.data,g=rnd(3);
  for(var i=0;i<d.length;i+=4){var v=(g()+g()+g()-1.5)*36;d[i]=d[i+1]=d[i+2]=v>0?255:0;d[i+3]=Math.abs(v)}x.putImageData(im,0,0);return c}
function rectShadow(rect,R){var w=rect[2]-rect[0],h=rect[3]-rect[1],c=cv(W*R,W*R),x=c.getContext('2d'),F=W*R*3;
  x.shadowColor='rgba(0,0,0,'+(120/255)+')';x.shadowBlur=48*R;x.shadowOffsetX=F;x.fillStyle='#000';x.fillRect((rect[0]+14)*R-F,(rect[1]+20)*R,w*R,h*R);return c}

var LAY={};   // слои по масштабу R; пересобираются при изменении ввода
function layers(R){
  if(LAY[R])return LAY[R];
  var ht=find(S.h),at=find(S.a),hc=rgb(S.hc),ac=rgb(S.ac),acc=(LG[S.lg]||LG.KHL)[2];
  LAY[R]=Promise.all([FONTS,loadImg(ht?ht.path:''),loadImg(at?at.path:'')]).then(function(r){
    var L={R:R,bg:background(R),gr:grain(R),fg:foreground(R,hc,ac,acc),sides:[]};
    [[P1,hc,r[1],11,[.62,.42],'down','l',0,0],[P2,ac,r[2],23,[.40,.55],'up','r',2.3,.6*Math.PI]].forEach(function(s){
      var rect=s[0],open={l:rect[0]<=0,t:rect[1]<=0,r:rect[2]>=W,b:rect[3]>=W};
      var em=sticker(s[2],EMB,R),side={rect:rect,pole:s[6],fph:s[7],eph:s[8],src:panel(rect,s[1],s[4],s[3],s[5],R,open),sh:rectShadow(rect,R),em:em,
        ec:[(rect[0]+rect[2])/2,(rect[1]+rect[3])/2+EMB_DY]};
      if(em)side.esh=blurShadow(em,'rgba(0,0,0,'+(150/255)+')',26,R);
      side.buf=cv(side.src.width,side.src.height);
      L.sides.push(side)});
    return L});
  return LAY[R];
}
function redraw(){LAY={};save();kick()}

/* ---------- кадр ---------- */
var WAVES=[[6.5,360,10,1,0,1],[2.2,200,-14,2,1.7,.5],[.8,125,24,3,4.1,.25]],DX_K=.16,FOLD=.15,LIGHT=[.85,.5];
var BOB=5,DRIFT=1.6,ROT=1.4,BREATH=.014;
function flag(side,tau,R,T){
  var rect=side.rect,w=rect[2]-rect[0],h=rect[3]-rect[1],b=side.buf,x=b.getContext('2d'),sgn=side.pole==='l'?1:-1;
  x.globalCompositeOperation='source-over';x.clearRect(0,0,b.width,b.height);
  var smax=0,K=WAVES.map(function(wv){var kx=sgn*Math.cos(wv[2]*Math.PI/180)/wv[1],ky=Math.sin(wv[2]*Math.PI/180)/wv[1],g=wv[5]*wv[0]*2*Math.PI*(LIGHT[0]*kx+LIGHT[1]*ky);smax+=Math.abs(g);
    return [wv[0],2*Math.PI*kx,2*Math.PI*ky,(wv[4]+side.fph-2*Math.PI*wv[3]*tau),g]});
  var lv=[],TR=T*R;for(var q=0;q<17;q++)lv.push([]);
  for(var v=-PAD;v<h+PAD;v+=T)for(var u=-PAD;u<w+PAD;u+=T){
    var cu=u+T/2,cvv=v+T/2,qq=sgn>0?cu/w:1-cu/w,env=.4+.6*sm(qq),z=0,zq=0,sl=0;
    for(var k=0;k<3;k++){var p=K[k][1]*cu+K[k][2]*cvv+K[k][3],s=Math.sin(p),co=Math.cos(p);z+=K[k][0]*s;zq+=K[k][0]*co;sl+=K[k][4]*co}
    var dy=env*z,dx=DX_K*env*zq*sgn,X=Math.round((u+PAD)*R),Y=Math.round((v+PAD)*R);
    x.drawImage(side.src,(u+PAD-dx)*R,(v+PAD-dy)*R,TR,TR,X,Y,TR+1,TR+1);
    sl=env*sl/smax;var sh=FOLD*(sl+.3*Math.max(sl,0)*Math.max(sl,0)),li=Math.max(0,Math.min(16,Math.round(sh/.02)+8));lv[li].push(X,Y);
  }
  x.globalCompositeOperation='source-atop';
  for(var i=0;i<17;i++){if(i===8||!lv[i].length)continue;var a=Math.abs(i-8)*.02;x.fillStyle=i<8?'rgba(0,0,0,'+a+')':'rgba(255,255,255,'+(a*.55)+')';
    x.beginPath();for(var j=0;j<lv[i].length;j+=2)x.rect(lv[i][j],lv[i][j+1],TR+1,TR+1);x.fill()}
  return b;
}
/* «флаг» на WebGL: смещение и светотень складок считаются для каждой точки (как versus_anim._Flag), без ступенек */
var GL=null;
function glInit(){
  if(GL!==null)return GL;GL=false;
  try{var c=document.createElement('canvas'),g=c.getContext('webgl',{premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});if(!g)return GL;
    var vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var fs='precision highp float;uniform sampler2D t;uniform vec2 wh;uniform float R,PAD,sgn,smax,devH;uniform vec4 K[3];uniform float G[3];uniform float A[3];'+
      'float sm(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}'+
      'void main(){float u=gl_FragCoord.x/R-PAD,v=(devH-gl_FragCoord.y)/R-PAD;float q=sgn>0.?u/wh.x:1.-u/wh.x;float env=.4+.6*sm(q);'+
      'float z=0.,zq=0.,sl=0.;for(int k=0;k<3;k++){float ph=K[k].x*u+K[k].y*v+K[k].z;z+=A[k]*sin(ph);zq+=A[k]*cos(ph);sl+=G[k]*cos(ph);}'+
      'float us=u-'+DX_K+'*env*zq*sgn,vv=v-env*z;vec4 c=texture2D(t,vec2((us+PAD)/(wh.x+2.*PAD),(vv+PAD)/(wh.y+2.*PAD)));'+
      'sl=env*sl/smax;float sh='+'1.+'+FOLD+'*(sl+.3*max(sl,0.)*max(sl,0.));gl_FragColor=vec4(c.rgb*sh,c.a);}';
    function sh(type,src){var o=g.createShader(type);g.shaderSource(o,src);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o}
    var pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,vs));g.attachShader(pr,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(pr);g.useProgram(pr);
    var b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
    var lp=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(lp);g.vertexAttribPointer(lp,2,g.FLOAT,false,0,0);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    var U={};['t','wh','R','PAD','sgn','smax','devH','K','G','A'].forEach(function(n){U[n]=g.getUniformLocation(pr,n)});
    GL={c:c,g:g,U:U,tex:new Map()};
  }catch(e){console.warn(e);GL=false}
  return GL;
}
function glTex(src){var g=GL.g,t=GL.tex.get(src);if(t){g.bindTexture(g.TEXTURE_2D,t);return}
  t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);
  [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T].forEach(function(p){g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE)});
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);GL.tex.set(src,t)}
function flagGL(side,tau,R){
  var rect=side.rect,w=rect[2]-rect[0],h=rect[3]-rect[1],sgn=side.pole==='l'?1:-1,g=GL.g,c=GL.c,U=GL.U;
  if(c.width!==side.src.width||c.height!==side.src.height){c.width=side.src.width;c.height=side.src.height}
  g.viewport(0,0,c.width,c.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);glTex(side.src);
  var smax=0,K=[],G=[],A=[];WAVES.forEach(function(wv){var kx=sgn*Math.cos(wv[2]*Math.PI/180)/wv[1],ky=Math.sin(wv[2]*Math.PI/180)/wv[1],gg=wv[5]*wv[0]*2*Math.PI*(LIGHT[0]*kx+LIGHT[1]*ky);smax+=Math.abs(gg);
    K.push(2*Math.PI*kx,2*Math.PI*ky,((wv[4]+side.fph-2*Math.PI*wv[3]*tau)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),0);G.push(gg);A.push(wv[0])});
  g.uniform1i(U.t,0);g.uniform2f(U.wh,w,h);g.uniform1f(U.R,R);g.uniform1f(U.PAD,PAD);g.uniform1f(U.sgn,sgn);g.uniform1f(U.smax,smax);g.uniform1f(U.devH,c.height);
  g.uniform4fv(U.K,K);g.uniform1fv(U.G,G);g.uniform1fv(U.A,A);g.drawArrays(g.TRIANGLE_STRIP,0,4);
  return c;
}
function scene(ctx,L,tau){
  var R=L.R;ctx.drawImage(L.bg,0,0);
  L.sides.forEach(function(s){
    ctx.drawImage(s.sh,0,0);
    var ox=(s.rect[0]-PAD)*R,oy=(s.rect[1]-PAD)*R;
    if(tau==null)ctx.drawImage(s.src,ox,oy);else ctx.drawImage(glInit()?flagGL(s,tau,R):flag(s,tau,R,4),ox,oy);
    if(!s.em)return;
    var b=0,ex=0,ey=0,rot=0,sc=1;
    if(tau!=null){b=Math.sin(2*Math.PI*tau+s.eph);ex=DRIFT*Math.sin(2*Math.PI*tau+s.eph+Math.PI/2);ey=BOB*b;rot=ROT*Math.sin(2*Math.PI*tau+s.eph+.9);sc=1-BREATH*b}
    var cx=(s.ec[0]+ex)*R,cy=(s.ec[1]+ey)*R;
    // тень эмблемы на ткани: поднимается — тень отстаёт вниз-вправо и слабеет к краям
    ctx.save();ctx.globalAlpha=Math.min(1,1+.10*b);
    ctx.drawImage(s.esh.c,(s.ec[0]+10+.5*ex-1.5*b)*R-s.em.width/2-s.esh.m,(s.ec[1]+22+.35*ey-3*b)*R-s.em.height/2-s.esh.m);ctx.restore();
    ctx.save();ctx.translate(cx,cy);ctx.rotate(rot*Math.PI/180);ctx.scale(sc,sc);ctx.drawImage(s.em,-s.em.width/2,-s.em.height/2);ctx.restore();
  });
  ctx.drawImage(L.fg,0,0);
  ctx.save();ctx.globalCompositeOperation='soft-light';ctx.drawImage(L.gr,0,0);ctx.restore();
}

/* ---------- превью ---------- */
var pv=$('#pv'),pctx=pv.getContext('2d'),playing=true,t0=performance.now(),cur=null,raf=0,DUR=4;
function kick(){layers(1).then(function(L){cur=L;if(!playing)scene(pctx,L,null);if(!raf)loop()})}
function loop(){raf=requestAnimationFrame(function(){raf=0;if(!cur)return;if(playing){scene(pctx,cur,((performance.now()-t0)/1000/DUR)%1);loop()}})}
$('#play').onclick=function(){playing=!playing;this.textContent=playing?'⏸ Пауза':'▶ Анимация';if(playing){t0=performance.now();loop()}else if(cur)scene(pctx,cur,null)};

/* ---------- экспорт ---------- */
function fname(ext){var n=function(s){return String(s||'').replace(/[^0-9a-zа-яё]+/gi,'-').replace(/^-|-$/g,'')};
  return 'jarvis-ordinar-'+n(S.ha||S.h)+'-'+n(S.aa||S.a)+'-'+n(S.date)+'.'+ext}
function give(blob,name){
  var file;try{file=new File([blob],name,{type:blob.type})}catch(e){}
  if(matchMedia('(pointer:coarse)').matches&&file&&navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file]}).catch(function(){dl(blob,name)});
  dl(blob,name);
}
function dl(blob,name){var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}
function busy(btn,on,lab){if(on){btn.dataset.l=btn.textContent;btn.disabled=true;btn.textContent=lab||'Готовлю…'}else{btn.disabled=false;btn.textContent=btn.dataset.l}}
function say(m){$('#msg').textContent=m||''}
function png(btn,R){busy(btn,1);
  layers(R).then(function(L){var c=cv(W*R,W*R);scene(c.getContext('2d'),L,null);return new Promise(function(r){c.toBlob(r,'image/png')})})
  .then(function(b){give(b,fname('png').replace('.png',R>1?'-2x.png':'.png'));say('Готово: PNG '+W*R+'×'+W*R+'.')})
  .catch(function(e){say('Не получилось: '+e.message)}).then(function(){busy(btn,0)})}
var tick=function(){return new Promise(function(r){setTimeout(r,0)})};
function mp4(btn){
  if(!window.VideoEncoder||!window.Mp4Muxer){say('Этот браузер не умеет делать видео — сохраните GIF или откройте страницу в Chrome / Safari 17+.');return}
  var FPS=30,N=DUR*FPS;busy(btn,1);
  var cfgs=['avc1.640028','avc1.4d0028','avc1.42003e'].map(function(c){return {codec:c,width:W,height:W,bitrate:8e6,framerate:FPS,avc:{format:'avc'}}});
  function pick(i){if(i>=cfgs.length)return Promise.reject(new Error('видеокодек H.264 недоступен'));
    return VideoEncoder.isConfigSupported(cfgs[i]).then(function(r){return r.supported?cfgs[i]:pick(i+1)},function(){return pick(i+1)})}
  var cfg,L;
  pick(0).then(function(c){cfg=c;return layers(1)}).then(function(l){L=l;
    var muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:W,frameRate:FPS},fastStart:'in-memory'});
    var err=null,enc=new VideoEncoder({output:function(ch,meta){muxer.addVideoChunk(ch,meta)},error:function(e){err=e}});
    enc.configure(cfg);var c=cv(W,W),x=c.getContext('2d'),us=1e6/FPS,n=0;
    function step(){if(err)return Promise.reject(err);if(n>=N)return enc.flush();
      scene(x,L,n/N);var vf=new VideoFrame(c,{timestamp:Math.round(n*us),duration:Math.round(us)});enc.encode(vf,{keyFrame:n%60===0});vf.close();n++;
      if(n%10===0)btn.textContent='Кадр '+n+' из '+N;
      return (enc.encodeQueueSize>8||n%5===0?tick():Promise.resolve()).then(step)}
    return step().then(function(){if(err)throw err;enc.close();muxer.finalize();
      give(new Blob([muxer.target.buffer],{type:'video/mp4'}),fname('mp4'));say('Готово: видео 1080×1080, '+DUR+' с, по кругу.')});
  }).catch(function(e){say('Не получилось: '+e.message)}).then(function(){busy(btn,0)});
}
/* GIF: полный размер 1080×1080, 20 кадров/с, своя палитра 256 цветов на каждый кадр (точность rgb565)
   и упорядоченный дизеринг Байера 4×4 — без полос на кольцах панелей; узор привязан к пикселю, поэтому не мерцает */
var BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(function(v){return (v+.5)/16-.5});
function dither(px,w,amp){for(var y=0,i=0;y<w;y++)for(var x=0;x<w;x++,i+=4){var d=BAYER[(y&3)*4+(x&3)]*amp;
  px[i]=Math.max(0,Math.min(255,px[i]+d));px[i+1]=Math.max(0,Math.min(255,px[i+1]+d));px[i+2]=Math.max(0,Math.min(255,px[i+2]+d))}}
function gif(btn){
  var G=window.gifenc,GW=W,FPS=15,N=DUR*FPS;busy(btn,1);
  layers(1).then(function(L){var big=cv(W,W),bx=big.getContext('2d',{willReadFrequently:true}),enc=G.GIFEncoder(),n=0,prev=null;
    function step(){if(n>=N)return Promise.resolve();scene(bx,L,n/N);var px=bx.getImageData(0,0,GW,GW).data,src=px.slice();
      var pal=G.quantize(px,255,{format:'rgb565'});dither(px,GW,8);var idx=G.applyPalette(px,pal,'rgb565');
      // что не изменилось с прошлого кадра (фон, текст) — прозрачным: остаётся прошлый кадр, файл в разы меньше
      if(prev){var T=pal.length;pal.push([0,0,0]);for(var k=0,q=0;k<idx.length;k++,q+=4)
        if(Math.abs(src[q]-prev[q])+Math.abs(src[q+1]-prev[q+1])+Math.abs(src[q+2]-prev[q+2])<4)idx[k]=T;else{prev[q]=src[q];prev[q+1]=src[q+1];prev[q+2]=src[q+2]}
        enc.writeFrame(idx,GW,GW,{palette:pal,delay:Math.round(1000/FPS),transparent:true,transparentIndex:T,dispose:1})}
      else{prev=src;enc.writeFrame(idx,GW,GW,{palette:pal,delay:Math.round(1000/FPS),dispose:1})}
      n++;btn.textContent='Кадр '+n+' из '+N;return tick().then(step)}
    return step().then(function(){enc.finish();var b=new Blob([enc.bytes()],{type:'image/gif'});give(b,fname('gif'));
      say('Готово: GIF 1080×1080, '+DUR+' с, '+(b.size/1048576).toFixed(1)+' МБ.')})})
  .catch(function(e){say('Не получилось: '+e.message)}).then(function(){busy(btn,0)});
}

/* ---------- события ---------- */
$('#f').addEventListener('input',function(e){var f=e.target.id;if(FIELDS.indexOf(f)<0)return;S[f]=e.target.value;
  if(f==='lg'){S.tag=(LG[S.lg]||LG.KHL)[1];fillDl();if(S.h)autoTeam('h');if(S.a)autoTeam('a');toForm()}
  if(f==='h'||f==='a'){mark(f);autoTeam(f);toForm(f)}
  if(f==='hc'&&S.a){var at=find(S.a);if(at&&at.o){S.ac=hex2(distinct(rgb(S.hc),rgb(at.o[0]),rgb(at.o[1])));$('#ac').value=S.ac}}
  clearTimeout(window.__rd);window.__rd=setTimeout(redraw,f==='hc'||f==='ac'?60:150)});
document.querySelector('.st-act').addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b||b.disabled)return;say('');
  ({png2:function(){png(b,2)},png1:function(){png(b,1)},mp4:function(){mp4(b)},gif:function(){gif(b)}})[b.dataset.act]()});
$('#reset').onclick=function(){if(confirm('Очистить все поля?')){S=def();S.h=S.a=S.ha=S.aa=S.hs=S.as='';S.o1=S.o2=S.o3='';S.hc=S.ac='#787c84';toForm();redraw()}};

/* ---------- без интернета (тот же sw.js, что у студии) ---------- */
function net(t,ok){var n=$('#net');n.textContent=t;n.classList.toggle('ok',!!ok)}
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js').then(function(){return navigator.serviceWorker.ready}).then(function(){
    navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.t==='progress')net('Сохраняю для офлайна: '+e.data.n+' из '+e.data.of);if(e.data&&e.data.t==='ready')net('✓ Работает без интернета',1)});
    navigator.serviceWorker.controller?navigator.serviceWorker.controller.postMessage('status'):net('Сохраняю для офлайна…');
    if(!navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',function(){navigator.serviceWorker.controller.postMessage('status')});
  }).catch(function(){net('Офлайн-режим недоступен в этом браузере')});
}else net('Офлайн-режим недоступен в этом браузере');
if(!navigator.onLine)net('Нет интернета · работаю из сохранённого',1);

fillDl();toForm();kick();
})();
