(function(){
var tg=window.Telegram&&Telegram.WebApp&&Telegram.WebApp.platform&&Telegram.WebApp.platform!=='unknown'?Telegram.WebApp:null;
if(tg){tg.ready();tg.expand();try{tg.setHeaderColor('#0a0a0a');tg.setBackgroundColor('#0a0a0a');tg.setBottomBarColor&&tg.setBottomBarColor('#0a0a0a')}catch(e){}
  tg.BackButton&&tg.BackButton.onClick(function(){history.back()});}
var BOT='https://t.me/JarvisTablePayBot', CH='https://t.me/jarvibet';
var LG={khl:'КХЛ',nhl:'НХЛ',epl:'АПЛ',laliga:'Ла Лига',seriea:'Серия А',bundesliga:'Бундеслига',ligue1:'Лига 1',rpl:'РПЛ',ucl:'Лига чемпионов',uel:'Лига Европы'};
var ORD=['khl','nhl','rpl','epl','laliga','seriea','bundesliga','ligue1','ucl','uel'];
var HK={khl:1,nhl:1};
var MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var WD=['вс','пн','вт','ср','чт','пт','сб'];
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function img(p){return p?'/'+String(p).replace(/^\//,''):''}
function logo(m,s){return (HK[m.lg]?'/assets/em/':'/assets/fc/')+s+'.webp'}
function k2(x){return (+x).toFixed(2)}
function sgn(x){return (x>0?'+':'')+String(x).replace('.',',')}
function dd(s){var p=s.split(/[- :]/);return (+p[2])+' '+MON[p[1]-1]+', '+p[3]+':'+p[4]}
function dname(d,i){var p=d.split('-'),w=new Date(Date.UTC(+p[0],p[1]-1,+p[2])).getUTCDay();return (i===0?'Сегодня':i===1?'Завтра':WD[w])+' · '+(+p[2])+' '+MON[p[1]-1]}
function oi(x){var i=ORD.indexOf(x);return i<0?99:i}
function badge(r){return r==='w'?'<span class="ap-r w">ЗАШЁЛ</span>':r==='l'?'<span class="ap-r l">НЕ ЗАШЁЛ</span>':r==='p'?'<span class="ap-r p">ВОЗВРАТ</span>':'<span class="ap-r o">В ИГРЕ</span>'}
function lgOf(x){if(x.lg)return x.lg;var l=(x.legs||[])[0];return l&&l.link?l.link.split('/')[0]:''}
var D={},L=window.JV_MATCHLINKS||{},REV={};Object.keys(L).forEach(function(k){REV[L[k]]=k});
var A=document.getElementById('ap');

var NAV=[['home','Главная','bolt'],['matches','Матчи','calendar'],['picks','Прогнозы','target'],['express','Экспрессы','star'],['results','Итоги','chart']];
function nav(cur){document.getElementById('nav').innerHTML=NAV.map(function(n){return '<a href="#'+n[0]+'" class="'+(n[0]===cur?'on':'')+'"><img src="emoji/'+n[2]+'.png" alt="">'+n[1]+'</a>'}).join('')}
function head(title,back){return '<div class="ap-top">'+(back&&!tg?'<a class="ap-back" href="javascript:history.back()">‹ Назад</a>':'<a class="ap-logo" href="#home">JAR<i>V</i>IS</a>')+'<small>18+</small></div><h1 class="ap-h">'+title+'</h1><div class="ap-ln"></div>'}

/* ---- карточки ---- */
function single(x){
  var u=x.link?'#m/'+x.link:x.url;
  return '<a class="ap-c" href="'+esc(u)+'"><div class="ap-ch"><span><img src="/assets/lg/'+x.lg+'.webp" alt="">'+esc(LG[x.lg]||'')+' · '+dd(x.d)+'</span>'+badge(x.r)+'</div>'+
   '<div class="ap-vs"><div><img src="'+img(x.he)+'" alt=""><b>'+esc(x.h)+'</b></div><div class="x'+(x.sc?' sc':'')+'">'+(x.sc?esc(x.sc):'—')+'</div><div><img src="'+img(x.ae)+'" alt=""><b>'+esc(x.a)+'</b></div></div>'+
   '<div class="ap-bet"><span>'+esc(x.bet)+(x.src===null?'':'')+'</span><span class="ap-k">'+k2(x.kef)+'</span></div>'+(x.note?'<p class="ap-why">'+esc(x.note)+'</p>':'')+'</a>';
}
function coupon(x,full){
  var done=(x.legs||[]).every(function(l){return l.r}), lost=(x.legs||[]).some(function(l){return l.r==='l'});
  var legs=(x.legs||[]).map(function(l){return '<div class="ap-leg"><div class="tm"><img src="'+img(l.he)+'" alt="">'+esc(l.h)+' — <img src="'+img(l.ae)+'" alt="">'+esc(l.a)+'</div><div class="bt">'+esc(l.bet)+(l.sc?' · счёт '+esc(l.sc):'')+'</div><div class="kk">'+k2(l.kef)+(l.r?'<small class="'+l.r+'">'+(l.r==='w'?'ЗАШЛО':l.r==='l'?'НЕ ЗАШЛО':'ВОЗВРАТ')+'</small>':'')+'</div></div>'}).join('');
  return '<a href="#cp/'+x.id+'" style="text-decoration:none;display:block;margin-bottom:18px"><div class="ap-cp"><h3>'+(x.type==='double'?'Двойник':'Экспресс')+'<small>'+dd(x.legs[0].d||x.d)+'</small></h3>'+
   (done?'<div class="ap-stamp '+(lost?'l':'w')+'">'+(lost?'НЕ ЗАШЁЛ':'ЗАШЁЛ')+'</div>':'')+legs+
   '<div class="ap-tot"><span>Общий кэф<br><small style="font:400 12px var(--tx);text-transform:none;color:#666">выбор автора</small></span><b>'+k2(x.kef)+'</b></div></div></a>'+
   (full&&x.legs.some(function(l){return l.why})?x.legs.filter(function(l){return l.why}).map(function(l){return '<div class="ap-c"><div class="ap-ch"><span>'+esc(l.h)+' — '+esc(l.a)+'</span></div><p class="ap-why" style="-webkit-line-clamp:20">'+esc(l.why)+'</p></div>'}).join(''):'');
}
function stats(s,t){return '<div class="ap-row"><b>'+t+'</b><span class="num">'+s.n+'</span><span class="num">'+(s.rate==null?'—':Math.round(s.rate)+'%')+'</span><span class="num '+(s.roi>0?'pos':s.roi<0?'neg':'')+'">'+(s.roi==null?'—':sgn(s.roi)+'%')+'</span></div>'}

/* ---- экраны ---- */
var cur=0;
var S={
home:function(){
  var t=D.res.sum.total.all, last=D.fc.items.filter(function(x){return x.type==='single'})[0], ex=D.fc.items.filter(function(x){return x.legs})[0];
  var nToday=D.today.matches.filter(function(m){return m.t.slice(0,10)===D.today.days[0]}).length;
  return '<div class="ap-top"><a class="ap-logo" href="#home">JAR<i>V</i>IS</a><small>18+</small></div>'+
  '<div class="ap-hero" style="margin-top:16px"><b>Аналитика <i>матча</i></b><p>Прогнозы канала @jarvibet, расчёт модели и честные итоги — в одном месте.</p>'+
  '<div class="ap-kpi"><div><strong>'+t.n+'</strong><span>прогнозов в итогах</span></div><div><strong>'+Math.round(t.rate)+'%</strong><span>зашло</span></div><div><strong>'+sgn(t.roi)+'%</strong><span>ROI</span></div></div></div>'+
  '<div class="ap-sec">Разделы</div><div class="ap-tiles">'+
   '<a class="ap-tile gold" href="#matches"><img src="emoji/calendar.png" alt=""><b>Матчи</b><span>сегодня '+nToday+'</span></a>'+
   '<a class="ap-tile" href="#picks"><img src="emoji/target.png" alt=""><b>Прогнозы</b><span>ординары из канала</span></a>'+
   '<a class="ap-tile" href="#express"><img src="emoji/star.png" alt=""><b>Экспрессы</b><span>и двойники</span></a>'+
   '<a class="ap-tile" href="#results"><img src="emoji/chart.png" alt=""><b>Итоги</b><span>по месяцам</span></a>'+
   '<a class="ap-tile" href="'+BOT+'"><img src="emoji/puck.png" alt=""><b>Расчёт матча</b><span>почти 60 событий</span></a>'+
   '<a class="ap-tile" href="'+BOT+'"><img src="emoji/table.png" alt=""><b>Таблица</b><span>НХЛ и КХЛ</span></a></div>'+
  '<div class="ap-sec">Последний прогноз<a href="#picks">все →</a></div>'+(last?single(last):'')+
  (ex?'<div class="ap-sec">Последний купон<a href="#express">все →</a></div>'+coupon(ex):'')+
  '<p class="ap-n">Прогнозы не гарантируют результат. 18+</p>';
},
matches:function(){
  var day=D.today.days[cur], ms=D.today.matches.filter(function(m){return m.t.slice(0,10)===day}).sort(function(a,b){return a.t<b.t?-1:1});
  var g={};ms.forEach(function(m){(g[m.lg]=g[m.lg]||[]).push(m)});
  var keys=Object.keys(g).sort(function(a,b){return oi(a)-oi(b)});
  return head('Матчи <i>'+(cur===0?'сегодня':cur===1?'завтра':dname(day,cur).split(' · ')[1])+'</i>')+
   '<div class="ap-tabs">'+D.today.days.map(function(d,i){return '<button class="'+(i===cur?'on':'')+'" data-i="'+i+'">'+dname(d,i)+'</button>'}).join('')+'</div>'+
   (keys.length?keys.map(function(k){
    return '<div class="ap-lg"><img src="/assets/lg/'+k+'.webp" alt="">'+esc(LG[k]||k)+'<span>'+g[k].length+'</span></div>'+g[k].map(function(m){
      return '<a class="ap-m" href="#m/'+esc(L[m.key]||('k:'+m.key))+'"><div class="ap-t">'+m.t.slice(11,16)+'</div><div><div class="ap-tm"><img src="'+logo(m,m.h)+'" alt=""><span>'+esc(m.hn)+'</span></div><div class="ap-tm"><img src="'+logo(m,m.a)+'" alt=""><span>'+esc(m.an)+'</span></div></div><div class="ap-ar">›</div></a>'}).join('')}).join('')
   :'<p class="ap-n">На этот день матчей нет.</p>')+'<p class="ap-n">Время московское.</p>';
},
picks:function(){var it=D.fc.items.filter(function(x){return x.type==='single'}).slice(0,15);
  return head('Прогнозы <i>канала</i>')+'<p class="ap-n" style="margin-top:0">Ординары из @jarvibet с итогом по счёту матча.</p>'+it.map(single).join('');},
express:function(){var it=D.fc.items.filter(function(x){return x.legs}).slice(0,8);
  return head('Экспрессы <i>и двойники</i>')+it.map(function(x){return coupon(x)}).join('');},
results:function(){
  var s=D.res.sum, t=s.total, ms=s.months.slice(0,6);
  return head('Итоги <i>канала</i>')+
  '<div class="ap-big"><div><strong>'+Math.round(t.all.rate)+'%</strong><span>прогнозов зашло ('+t.all.w+' из '+(t.all.w+t.all.l)+')</span><div class="ap-bar"><i style="width:'+t.all.rate+'%"></i></div></div><div><strong>'+sgn(t.all.roi)+'%</strong><span>ROI, средний кэф '+String(t.all.kef).replace('.',',')+'</span></div></div>'+
  '<div class="ap-sec">По типам</div><div class="ap-row h"><span>Тип</span><span class="num">Всего</span><span class="num">Зашло</span><span class="num">ROI</span></div>'+
   stats(t.single,'Ординары')+stats(t.express,'Экспрессы')+stats(t.author,'Выбор автора')+stats(t.model,'Модель')+stats(t.hockey,'Хоккей')+stats(t.football,'Футбол')+
  '<div class="ap-sec">По месяцам</div><div class="ap-row h"><span>Месяц</span><span class="num">Всего</span><span class="num">Зашло</span><span class="num">ROI</span></div>'+
   ms.map(function(m){return stats(m.all,m.name+(m.live?' ●':''))}).join('')+
  '<div class="ap-sec">Последние</div>'+D.res.picks.slice(0,12).map(function(p){
    return '<a class="ap-li" href="'+esc(p.url)+'"><div class="lg2"><img src="'+img(p.he)+'" alt=""><img src="'+img(p.ae)+'" alt=""></div><div><b>'+esc(p.h?p.h+' — '+p.a:p.bet)+'</b><span>'+esc(p.h?p.bet:'')+' · '+k2(p.kef)+'</span></div><div class="rr">'+badge(p.r)+'</div></a>'}).join('')+
  '<p class="ap-n">Считаются все прогнозы канала, включая проигрыши.</p>';
},
cp:function(id){var x=D.fc.items.filter(function(i){return String(i.id)===id})[0];
  return head((x&&x.type==='double'?'Двой<i>ник</i>':'Экс<i>пресс</i>'),1)+(x?coupon(x,1)+'<div class="ap-btns"><a class="ap-btn" href="'+esc(x.url)+'">Пост в канале</a></div>':'<p class="ap-n">Купон не найден.</p>');},
m:function(path){
  var key=path.indexOf('k:')===0?path.slice(2):REV[path], m=key&&D.today.matches.filter(function(x){return x.key===key})[0];
  var fs=D.fc.items.filter(function(x){return x.link===path||(x.legs||[]).some(function(l){return l.link===path})});
  var f0=fs[0]||{}, leg=(f0.legs||[]).filter(function(l){return l.link===path})[0]||f0;
  var lg=m?m.lg:path.split('/')[0];
  var h=m?{n:m.hn,i:logo(m,m.h)}:{n:leg.h,i:img(leg.he)}, a=m?{n:m.an,i:logo(m,m.a)}:{n:leg.a,i:img(leg.ae)};
  var t=m?m.t:(leg.d||f0.d||'');
  var site=path.indexOf('k:')===0?'/'+lg+'/':'/'+path.replace(/index\.html$/,'');
  return head('<span style="font-size:30px">'+esc(LG[lg]||'Матч')+'</span>',1)+
  '<div class="ap-mh"><div class="ap-vs"><div><img src="'+h.i+'" alt=""><b>'+esc(h.n)+'</b></div><div class="x">'+(leg.sc?esc(leg.sc):t?t.slice(11,16):'—')+'</div><div><img src="'+a.i+'" alt=""><b>'+esc(a.n)+'</b></div></div><small>'+(t?dd(t)+' МСК':'')+'</small></div>'+
  (m&&m.arena?'<div class="ap-info"><div>Арена<b>'+esc(m.arena.name)+'</b></div><div>Город<b>'+esc(m.arena.city)+'</b></div></div>':'')+
  '<div class="ap-sec">Прогнозы на матч</div>'+(fs.length?fs.map(function(x){return x.legs?coupon(x):single(x).replace(/href="#m\/[^"]*"/,'href="'+esc(x.url)+'"')}).join(''):'<p class="ap-n" style="margin-top:0">Прогноза в канале пока нет.</p>')+
  '<div class="ap-btns"><a class="ap-btn g" href="'+BOT+'?start=calc">Расчёт модели в боте</a><a class="ap-btn" href="'+esc(site)+'">Разбор матча на сайте</a></div>';
}
};
function route(){
  var h=(location.hash||'#home').slice(1), i=h.indexOf('/'), name=i<0?h:h.slice(0,i), arg=i<0?'':decodeURIComponent(h.slice(i+1));
  if(!S[name])name='home';
  A.innerHTML=S[name](arg);
  nav(name==='cp'?'express':name==='m'?'matches':name);
  if(tg&&tg.BackButton){(name==='cp'||name==='m')?tg.BackButton.show():tg.BackButton.hide()}
  window.scrollTo(0,0);
}
A.addEventListener('click',function(e){
  var b=e.target.closest('.ap-tabs button');if(b){cur=+b.dataset.i;route();tg&&tg.HapticFeedback&&tg.HapticFeedback.selectionChanged();return}
  var a=e.target.closest('a');if(!a||!tg)return;var u=a.getAttribute('href');
  if(/^https:\/\/t\.me\//.test(u)){e.preventDefault();tg.openTelegramLink(u)}
  else if(u&&u.charAt(0)==='/'){e.preventDefault();tg.openLink('https://jarvisbet.ru'+u)}
});
window.addEventListener('hashchange',route);
function get(u){return fetch(u+'?t='+Date.now()).then(function(r){if(!r.ok)throw 0;return r.json()})}
Promise.all([get('/data/today.json'),get('/data/forecasts.json'),get('/data/results.json')]).then(function(r){D.today=r[0];D.fc=r[1];D.res=r[2];route()})
 .catch(function(){A.innerHTML='<p class="ap-n">Не удалось загрузить данные.</p>'});
})();
