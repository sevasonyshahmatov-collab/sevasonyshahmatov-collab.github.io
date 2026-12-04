/* Черновик оформления постов канала @jarvibet. Данные — реальные посты и расписание на 3–4 декабря 2026 (снимок). */
(function(){
var E=function(s){return '/assets/em/'+s+'.webp'}, F=function(s){return '/assets/fc/'+s+'.webp'}, L=function(s){return '/assets/lg/'+s+'.webp'};
var BG=function(f){return '/data/deckbg/'+f+'.webp'};
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function k2(x){return x.toFixed(2).replace('.',',')}
var LOGO='<div class="tg-logo">JAR<i>V</i>IS</div>';
function foot(){return '<div class="tg-foot"><span>Разборы и статистика — <b>jarvisbet.ru</b> · @jarvibet</span><span class="tg-18">18+</span></div>'}
function top(lg,date){return '<div class="tg-top">'+LOGO+'<div class="tg-meta">'+(lg?'<img src="'+L(lg)+'" alt="">':'')+esc(date)+'</div></div>'}

/* ---------- данные ---------- */
var KHL4=[['15:30','sibir','Сибирь','spartak','Спартак'],['17:00','salavat','Салават Юлаев','amur','Амур'],['18:00','lada','Лада','sochi','Сочи'],['19:00','lokomotiv','Локомотив','severstal','Северсталь'],['19:00','neftekhimik','Нефтехимик','cska','ЦСКА'],['19:30','dinamo_minsk','Динамо Минск','dinamo_msk','Динамо Москва'],['19:30','torpedo','Торпедо','admiral','Адмирал']];
/* НХЛ, ночь на 4 декабря; c1/c2 — цвета клубов (data/deckbg/index.json); hot — есть прогноз в канале (#1868, #1869) */
var NHL4=[['03:00','nhl_car','Каролина','nhl_cbj','Коламбус','#cc0000','#143c82',1],['03:00','nhl_det','Детройт','nhl_col','Колорадо','#ce1126','#236192',1],['03:00','nhl_nyr','Рейнджерс','nhl_sjs','Сан-Хосе','#0038a8','#ea7200'],['03:00','nhl_ott','Оттава','nhl_njd','Нью-Джерси','#c2912c','#ce1126'],['03:00','nhl_tor','Торонто','nhl_fla','Флорида','#103c8c','#c8102e'],['03:30','nhl_phi','Филадельфия','nhl_nyi','Айлендерс','#f74902','#00539b'],['04:00','nhl_cgy','Калгари','nhl_buf','Баффало','#d2001c','#003087'],['04:00','nhl_edm','Эдмонтон','nhl_wsh','Вашингтон','#ff4c00','#041e42'],['04:00','nhl_nsh','Нэшвилл','nhl_chi','Чикаго','#ffb81c','#cf0a2c'],['06:00','nhl_lak','Лос-Анджелес','minnesota','Миннесота','#828c91','#1e6444'],['06:00','nhl_sea','Сиэтл','dallas','Даллас','#99d9d9','#00845a'],['06:00','nhl_vgk','Вегас','nhl_uta','Юта','#b4975a','#71afe5']];
var FOOT4={hero:['22:45','ligue1','Лига 1','toulouse','Тулуза','paris_saint_germain','ПСЖ','ligue1_2026-12-04_toulouse_paris_saint_germain'],
  rows:[['19:30','rpl','dynamo_makhachkala','Динамо Мх','krylia_sovetov','Крылья Советов'],['22:30','bundesliga','bayern_munich','Бавария','paderborn_07','Падерборн'],['22:45','seriea','bologna','Болонья','roma','Рома'],['23:00','laliga','alaves','Алавес','espanyol','Эспаньол']]};
/* экспресс #1856 (НХЛ, 3 декабря) */
var X1856={id:1856,title:'Экспресс',lg:'nhl',date:'3 декабря · НХЛ',tot:1.82,res:{r:'w',tot:1.48},legs:[
  {t:'03:30',h:['nhl_mtl','Монреаль'],a:['nhl_tbl','Тампа-Бэй'],bet:'Фора Тампы +2,5',k:1.20,r:'w',sc:'1:2'},
  {t:'04:00',h:['nhl_stl','Сент-Луис'],a:['nhl_pit','Питтсбург'],bet:'ИТ Сент-Луиса больше 2 в осн. время',k:1.23,r:'p',sc:'2:3'},
  {t:'05:30',h:['nhl_uta','Юта'],a:['nhl_wpg','Виннипег'],bet:'ИТ Виннипега больше 1,5 в осн. время',k:1.23,r:'w',sc:'6:5 Б'}]};
/* экспресс #1853 (футбол, 2 декабря) */
var X1853={id:1853,title:'Экспресс',date:'2 декабря · футбол',tot:2.08,fc:1,legs:[
  {t:'21:00',lg:'Ла Лига',h:['real_sociedad','Реал Сосьедад'],a:['real_madrid','Реал Мадрид'],bet:'Удары в створ Реала больше 5',k:1.32},
  {t:'23:15',lg:'АПЛ',h:['brentford','Брентфорд'],a:['arsenal','Арсенал'],bet:'Тотал матча меньше 4,5',k:1.14},
  {t:'23:30',lg:'Ла Лига',h:['barcelona','Барселона'],a:['atletico_madrid','Атлетико'],bet:'Атлетико забьёт (ИТ больше 0,5)',k:1.38}]};
/* двойник #1865 (КХЛ, 3 декабря) */
var D1865={id:1865,title:'Двойник',lg:'khl',date:'3 декабря · КХЛ',tot:1.84,legs:[
  {t:'17:00',h:['metallurg','Металлург'],a:['ska','СКА'],bet:'Тотал больше 4,5 в основное время',k:1.34,bg:'khl_2026-12-03_metallurg_ska'},
  {t:'17:00',h:['avtomobilist','Автомобилист'],a:['traktor','Трактор'],bet:'Инд. тотал Трактора больше 1,5 в основное время',k:1.38,bg:'khl_2026-12-03_avtomobilist_traktor'}]};

function emOf(x,fc){return String(x).indexOf('/')>=0?x:fc?F(x):E(x)}

/* ---------- матчи дня ---------- */
/* o: {lg, date, title, rows:[{t,hn,he,an,ae,lgl,hot}], note} — до 12 матчей */
function mdAgen(o){
  var n=o.rows.length, cls=n>10?' d2':n>8?' d1':'';
  var r=o.rows.map(function(m){return '<div class="tgA-row"><div class="tgA-t">'+m.t+(m.hot?'<i class="tgA-hot">★</i>':'')+'</div>'+
    '<div class="tgA-tm">'+(m.lgl?'<img class="tgA-lg" src="'+L(m.lgl)+'" alt="">':'')+'<img class="tg-em" src="'+m.he+'" alt="">'+esc(m.hn)+'</div><div class="tgA-v">—</div>'+
    '<div class="tgA-tm r">'+esc(m.an)+'<img class="tg-em" src="'+m.ae+'" alt=""></div></div>'}).join('');
  var hot=o.rows.some(function(m){return m.hot});
  return '<div class="tg'+cls+'">'+top(o.lg||'',o.date)+'<h1 class="tg-h" style="font-size:'+(n>8?110:132)+'px"><small>'+esc(o.title)+' · '+n+' '+plural(n,'матч','матча','матчей')+'</small>Матчи дня</h1><div class="tg-line"></div>'+
    '<div class="tgA-list">'+r+'</div>'+'<div class="tg-sub" style="margin-top:6px">Время московское'+(hot?' · <span style="color:var(--gold)">★</span> — прогноз уже в канале':'')+'</div>'+foot()+'</div>';
}
function plural(n,a,b,c){var m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<10||h>=20)?b:c}
function mdA(){
  return mdAgen({lg:'khl',date:'4 декабря · пт',title:'КХЛ',rows:KHL4.map(function(m){return {t:m[0],he:E(m[1]),hn:m[2],ae:E(m[3]),an:m[4]}})});
}
function mdB(){
  var r=NHL4.map(function(m){return '<div class="tgB-c'+(m[7]?' hot':'')+'" style="--c1:'+m[5]+';--c2:'+m[6]+'">'+
    '<div class="tgB-s"><img class="tg-em" src="'+E(m[1])+'" alt="">'+esc(m[2])+'</div>'+
    '<div class="tgB-t">'+m[0]+'<small>'+(m[7]?'ПРОГНОЗ ★':'МСК')+'</small></div>'+
    '<div class="tgB-s"><img class="tg-em" src="'+E(m[3])+'" alt="">'+esc(m[4])+'</div></div>'}).join('');
  return '<div class="tg" style="padding-top:56px">'+top('nhl','ночь на 4 декабря')+'<h1 class="tg-h" style="font-size:104px;margin-top:34px"><small>НХЛ · 12 матчей · время МСК</small>Матчи дня</h1>'+
    '<div class="tgB-grid">'+r+'</div>'+foot().replace('Разборы и статистика','★ — прогноз уже в канале · разборы')+'</div>';
}
function mdC(){
  var h=FOOT4.hero;
  var rows=FOOT4.rows.map(function(m){return '<div class="tgC-row"><img class="lg" src="'+L(m[1])+'" alt=""><div class="t">'+m[0]+'</div>'+
    '<div class="m"><img class="tg-em" src="'+F(m[2])+'" alt="">'+esc(m[3])+'<i>—</i>'+esc(m[5])+'<img class="tg-em" src="'+F(m[4])+'" alt=""></div></div>'}).join('');
  return '<div class="tg">'+top('','4 декабря · футбол')+'<h1 class="tg-h" style="font-size:120px;margin-top:44px">Матчи дня</h1>'+
    '<div class="tgC-hero" style="background-image:url('+BG(h[7])+')"><div class="tgC-lab"><img src="'+L(h[1])+'" alt="" style="background:#fff;border-radius:10px;padding:5px">'+h[2]+' · выбор дня</div>'+
    '<div class="tgC-vs"><div class="s"><img class="tg-em" src="'+F(h[3])+'" alt="">'+h[4]+'</div><div class="t">'+h[0]+'<small>МСК</small></div><div class="s"><img class="tg-em" src="'+F(h[5])+'" alt="">'+h[6]+'</div></div></div>'+
    '<div class="tgC-list">'+rows+'</div>'+foot()+'</div>';
}

/* ---------- купоны ---------- */
function head(x,n){
  var big=x.title==='Двойник'?'Двойник':'Экспресс';
  return top(x.lg||'',x.date)+'<h1 class="tg-h" style="font-size:'+(n||130)+'px;margin-top:40px"><small>'+x.legs.length+' '+(x.legs.length<5?'события':'событий')+' · кэф '+k2(x.tot)+'</small>'+big+'</h1><div class="tg-pick">выбор автора</div>';
}
function cpA(x,withRes){
  var legs=x.legs.map(function(l,i){
    var right=withRes?'<div class="rs"><span class="tg-r '+l.r+'">'+({w:'✓ зашло',l:'✕ не зашло',p:'↺ возврат'})[l.r]+'</span><span class="sc">'+l.sc+' · '+k2(l.k)+'</span></div>':'<div class="tgE1-k">'+k2(l.k)+'</div>';
    return '<div class="tgE1-leg"><div class="tgE1-n">'+(i+1)+'</div><div><div class="tgE1-m"><img class="tg-em" src="'+emOf(l.h[0],x.fc)+'" alt="">'+esc(l.h[1])+'<i>—</i>'+esc(l.a[1])+'<img class="tg-em" src="'+emOf(l.a[0],x.fc)+'" alt=""></div>'+
      '<div class="tgE1-b"><span>'+l.t+'</span>'+esc(l.bet)+'</div></div>'+right+'</div>'}).join('');
  var tot=withRes?'<div class="tgE1-tot"><span>'+(x.res.r==='l'?'Кэф купона':x.res.tot<x.tot-0.001?'Итоговый кэф<br>с учётом возврата':'Итоговый кэф')+'</span><b>'+k2(x.res.r==='l'?x.tot:x.res.tot)+'</b></div>':'<div class="tgE1-tot"><span>Общий кэф</span><b>'+k2(x.tot)+'</b></div>';
  var stamp=withRes?'<div class="tgE1-stamp'+(x.res.r==='l'?' l':'')+'">'+(x.res.r==='l'?'НЕ ЗАШЁЛ':'ЗАШЁЛ')+'</div>':'';
    return '<div class="tg'+(x.legs.length>4?' d2':x.legs.length>3?' d1':'')+'">'+head(x,130).replace(' · кэф '+k2(x.tot)+'</small>',withRes?' · итог</small>':' · кэф '+k2(x.tot)+'</small>')+
    '<div class="tgE1-tk" style="--cut:calc(100% - 200px)"><div class="tgE1-legs">'+legs+'</div>'+tot+'</div>'+stamp+foot()+'</div>';
}
function cpB(x,withRes){
  var acc=1;
  var legs=x.legs.map(function(l,i){acc*=l.k;
    var right=withRes?'<div class="tgE2-x"><span class="tg-r '+l.r+'">'+({w:'✓ зашло',l:'✕ мимо',p:'↺ возврат'})[l.r]+'</span><b style="font-size:34px">'+esc(l.sc||'')+'</b></div>':
      '<div class="tgE2-x">'+(i?'итого':'старт')+'<b>×'+k2(Math.round(acc*100)/100)+'</b></div>';
    return '<div class="tgE2-leg"><div class="tgE2-dot">'+(i+1)+'</div><div class="tgE2-c"><div class="tgE2-m"><img class="tg-em" src="'+emOf(l.h[0],x.fc)+'" alt="">'+esc(l.h[1])+'<i>—</i>'+esc(l.a[1])+'<img class="tg-em" src="'+emOf(l.a[0],x.fc)+'" alt=""></div>'+
      '<div class="tgE2-b"><div><small>'+(l.lg?l.lg+' · ':'')+l.t+' МСК</small>'+esc(l.bet)+'</div><b>'+k2(l.k)+'</b></div></div>'+right+'</div>'}).join('');
  var lost=withRes&&x.res.r==='l';
  var tot=withRes?'<div class="tgE2-tot'+(lost?' l':'')+'"><span>'+(lost?'Не зашёл':x.res.tot<x.tot-0.001?'Зашёл · кэф<br>с учётом возврата':'Зашёл · итоговый кэф')+'</span><b>'+k2(lost?x.tot:x.res.tot)+'</b></div>':
    '<div class="tgE2-tot"><span>Общий кэф<br>'+(x.title==='Двойник'?'двойника':'экспресса')+'</span><b>'+k2(x.tot)+'</b></div>';
  var h=head(x); if(withRes)h=h.replace(' · кэф '+k2(x.tot)+'</small>',' · итог</small>');
  return '<div class="tg'+(x.legs.length>4?' d2':x.legs.length>3?' d1':'')+'">'+h+'<div class="tgE2-st">'+legs+tot+'</div>'+foot()+'</div>';
}
function cpC(x){
  var legs=x.legs.map(function(l){
    return '<div class="tgE3-leg" style="background-image:url('+BG(l.bg)+')"><div class="tgE3-row"><div class="tgE3-tm"><img class="tg-em" src="'+E(l.h[0])+'" alt="">'+esc(l.h[1])+'<i>—</i>'+esc(l.a[1])+'<img class="tg-em" src="'+E(l.a[0])+'" alt=""></div><div class="tgE3-t">'+l.t+' МСК</div></div>'+
      '<div class="tgE3-b"><p>'+esc(l.bet)+'</p><b>'+k2(l.k)+'</b></div></div>'}).join('');
  return '<div class="tg">'+top(x.lg,x.date)+'<h1 class="tg-h" style="font-size:150px;margin-top:40px">'+x.title+'</h1><div class="tg-pick">выбор автора</div>'+
    '<div class="tgE3-legs">'+legs+'</div><div class="tgE3-tot"><span>'+x.legs.length+' события · <em>общий кэф</em></span><b>'+k2(x.tot)+'</b></div>'+foot()+'</div>';
}

var CARDS={
  'md-a':{f:mdA,t:'Матчи дня · A «Табло»',d:'Строгий список: время золотом, эмблемы с обеих сторон. Подходит для любой лиги, до 8 матчей на картинку. Пример — КХЛ, 4 декабря.'},
  'md-b':{f:mdB,t:'Матчи дня · B «Сетка»',d:'Плитки с цветами клубов (те же цвета, что на сайте). Влезает вся ночь НХЛ — 12 матчей. Матчи, на которые уже вышел прогноз, в золотой рамке со звездой (здесь — Каролина и Детройт, посты #1868 и #1869).'},
  'md-c':{f:mdC,t:'Матчи дня · C «Афиша»',d:'Один матч крупно на фоне клубных цветов (выбирает автор), остальные списком с логотипом лиги. Удобно для футбола, где все матчи из разных лиг. Пример — 4 декабря.'},
  'cp-a':{f:function(){return cpA(X1856)},t:'Экспресс · A «Купон-чек»',d:'Белый билет с перфорацией, как настоящий купон: события по номерам, кэф каждого справа, общий кэф крупно. Пример — экспресс #1856 (НХЛ).'},
  'cp-a2':{f:function(){return cpA(X1856,1)},t:'Экспресс · A — итог',d:'Тот же купон после матчей: по каждому событию «зашло / возврат / не зашло» со счётом и штамп. Итог #1856: 1:2, 2:3 (возврат), 6:5 Б — кэф 1,48.'},
  'cp-b':{f:function(){return cpB(X1853)},t:'Экспресс · B «Лесенка»',d:'Тёмная тема сайта. Справа видно, как растёт кэф с каждым событием, внизу — золотая плашка с итогом. Пример — футбольный экспресс #1853.'},
  'cp-c':{f:function(){return cpC(D1865)},t:'Двойник · C «Полосы клубов»',d:'Каждое событие — полоса на фоне цветов двух клубов (те же фоны, что у баннеров матчей на сайте). Лучше всего для 2–3 событий. Пример — двойник #1865 (КХЛ).'},
  'cp-c3':{f:function(){var x=JSON.parse(JSON.stringify(D1865));x.title='Двойник';return cpA(x)},t:'Двойник · A «Купон-чек»',d:'Двойник в оформлении купона-чека — для сравнения с вариантом C.'}
};
window.JVTG={cards:CARDS,mdA:mdAgen,cpA:cpA,cpB:cpB,E:E,F:F,L:L,k2:k2,esc:esc,plural:plural};
})();
