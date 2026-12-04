/* Генератор картинок и текста постов канала из данных сайта.
   Матчи дня — data/today.json, экспрессы и двойники — data/forecasts.json (их обновляет results-sync каждые 30 минут).
   Шаблоны (одобрены VSM 04.12): матчи дня — «Табло»; экспресс и двойник: хоккей — «Купон-чек», футбол — «Лесенка». */
(function(){
var T=JVTG, esc=T.esc, k2=T.k2;
var LG={khl:'КХЛ',nhl:'НХЛ',epl:'АПЛ',laliga:'Ла Лига',seriea:'Серия А',bundesliga:'Бундеслига',ligue1:'Лига 1',rpl:'РПЛ',ucl:'Лига чемпионов',uel:'Лига Европы',ahl:'АХЛ',vhl:'ВХЛ'};
var HOCKEY={khl:1,nhl:1,ahl:1,vhl:1};
var MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var WD=['вс','пн','вт','ср','чт','пт','сб'];
function dt(s){var p=s.split(/[- :]/);return {y:+p[0],m:+p[1],d:+p[2],t:(p[3]||'')+':'+(p[4]||'')}}
function dLabel(s,wd){var x=dt(s);var w=new Date(Date.UTC(x.y,x.m-1,x.d)).getUTCDay();return x.d+' '+MON[x.m-1]+(wd?' · '+WD[w]:'')}
function tail(k){return (k||'').split('|').slice(1).join('|')}
function short(b){return String(b||'').replace(/Индивидуальный тотал/g,'Инд. тотал').replace(/в основное время/g,'в осн. время')}
function em(p){return p?'/'+String(p).replace(/^\//,''):''}
function lgOfLeg(l){var s=(l.link||'').split('/')[0];if(LG[s])return s;s=(l.key||'').split('|')[0];return LG[s]?s:''}

function get(u){return fetch(u+'?t='+Date.now()).then(function(r){if(!r.ok)throw new Error(u);return r.json()})}

/* ---------- матчи дня ---------- */
function mdCards(today,fc){
  var hot={};(fc.items||[]).forEach(function(x){if(x.key)hot[tail(x.key)]=1;(x.legs||[]).forEach(function(l){if(l.key)hot[tail(l.key)]=1})});
  var out=[];
  (today.days||[]).forEach(function(day){
    var ms=(today.matches||[]).filter(function(m){return m.t.slice(0,10)===day}).sort(function(a,b){return a.t<b.t?-1:1});
    var groups={};
    ms.forEach(function(m){var g=m.lg;(groups[g]=groups[g]||[]).push(m)});
    Object.keys(groups).forEach(function(g){
      var rows=groups[g].map(function(m){var hk=HOCKEY[m.lg];return {t:m.t.slice(11,16),hn:m.hn,an:m.an,
        he:hk?T.E(m.h):T.F(m.h),ae:hk?T.E(m.a):T.F(m.a),lgl:'',hot:!!hot[tail(m.key)],lg:m.lg}});
      for(var i=0;i<rows.length;i+=12){var part=rows.slice(i,i+12);
        out.push({id:'md-'+day+'-'+g+'-'+i,title:(LG[g]||g)+' · '+dLabel(day,1)+(rows.length>12?' · часть '+(i/12+1):''),
          html:T.mdA({lg:g,date:dLabel(day,1),title:LG[g]||g,rows:part}),
          text:mdText(g,day,part)});}
    });
  });
  return out;
}
function mdText(g,day,rows){
  var em=HOCKEY[g]?'🏒':'⚽️';
  return em+' <b>Матчи дня · '+(LG[g]||g)+' · '+dLabel(day)+'</b>\n\n'+
    rows.map(function(r){return r.t+' '+r.hn+' — '+r.an+(r.hot?' ★':'')}).join('\n')+
    '\n\n'+(rows.some(function(r){return r.hot})?'★ — прогноз уже в канале\n':'')+'Время московское. Разборы всех матчей — jarvisbet.ru\n#'+(LG[g]||g).toLowerCase().replace(/\s/g,'')+' #матчидня';
}

/* ---------- экспрессы и двойники ---------- */
function toCoupon(x){
  var lgs=x.legs.map(lgOfLeg), one=lgs.every(function(s){return s&&s===lgs[0]})?lgs[0]:'';
  var fc=x.sport==='football';
  var c={id:x.id,title:x.type==='double'?'Двойник':'Экспресс',lg:one,fc:0,
    date:dLabel(x.legs[0].d||x.d)+' · '+(one?LG[one]:fc?'футбол':'хоккей'),
    legs:x.legs.map(function(l,i){return {t:(l.d||x.d).slice(11,16),lg:fc&&!one&&LG[lgs[i]]?LG[lgs[i]]:'',h:[em(l.he),l.h],a:[em(l.ae),l.a],bet:short(l.bet),k:+l.kef||1,r:l.r,sc:l.sc,why:l.why}})};
  /* общий кэф из поста; если был возврат, бот пересчитывает kef — тогда до матча берём произведение кэфов */
  var prod=Math.round(c.legs.reduce(function(a,l){return a*l.k},1)*100)/100;
  var ret=c.legs.some(function(l){return l.r==='p'});
  c.tot=!ret&&+x.kef?+x.kef:prod;
  var done=c.legs.every(function(l){return l.r});
  if(done){var lost=c.legs.some(function(l){return l.r==='l'});
    var t=Math.round(c.legs.reduce(function(a,l){return a*(l.r==='w'?l.k:1)},1)*100)/100;
    c.res={r:lost?'l':'w',tot:ret?(+x.kef||t):c.tot};}
  return c;
}
function cpText(c,res){
  var hk=!c.fc&&c.legs.length&&c.legs[0].h[0].indexOf('/assets/fc/')<0;
  var ico=hk?'🏒':'⚽️';
  var mark={w:'✅',l:'❌',p:'↩️'};
  if(res){
    var lost=c.res.r==='l';
    return (lost?'❌':'✅')+' <b>'+c.title+' '+(lost?'не зашёл':'зашёл')+' · '+c.date+'</b> (выбор автора)\n\n'+
      c.legs.map(function(l){return mark[l.r]+' '+l.h[1]+' — '+l.a[1]+(l.sc?' '+l.sc:'')+' · '+l.bet+(l.r==='p'?' — возврат':'')}).join('\n')+
      '\n\n📈 '+(lost?'Кэф купона: <b>'+k2(c.tot)+'</b>':(c.res.tot<c.tot-0.001?'Кэф с учётом возврата: ':'Итоговый кэф: ')+'<b>'+k2(c.res.tot)+'</b>')+
      '\n📊 Все итоги — jarvisbet.ru/results.html\n#итог #'+(c.title==='Двойник'?'двойник':'экспресс');
  }
  var why=c.legs.filter(function(l){return l.why}).map(function(l,i){return (i+1)+') '+l.why.replace(/[.…\s]+$/,'')+'.'});
  return ico+' <b>'+c.title+' · '+c.date+'</b> (выбор автора)\n\n'+
    c.legs.map(function(l,i){return (i+1)+'. '+l.h[1]+' — '+l.a[1]+' · '+l.t+(l.lg?' ('+l.lg+')':'')+'\n   '+l.bet+' — <b>'+k2(l.k)+'</b>'}).join('\n')+
    '\n\n📈 <b>Общий кэф: '+k2(c.tot)+'</b>\n'+
    (why.length?'\n<blockquote>'+why.join('\n')+'</blockquote>\n':'')+
    '#'+(c.lg?LG[c.lg].toLowerCase().replace(/\s/g,''):hk?'хоккей':'футбол')+' #'+(c.title==='Двойник'?'двойник':'экспресс')+' #jarvibet';
}
function cpCards(fc){
  var xs=(fc.items||[]).filter(function(x){return (x.type==='express'||x.type==='double')&&x.legs&&x.legs.length}).slice(0,8);
  var out=[];
  xs.forEach(function(x){
    var c=toCoupon(x), hk=x.sport!=='football';
    var f=hk?T.cpA:T.cpB, tpl=hk?'Купон-чек':'Лесенка';
    out.push({id:'cp-'+x.id,title:c.title+' #'+x.id+' · '+c.date+' · '+tpl,html:f(c),text:cpText(c),post:x.url});
    if(c.res)out.push({id:'cp-'+x.id+'-itog',title:'Итог · '+c.title+' #'+x.id+' · '+(c.res.r==='l'?'не зашёл':'зашёл'),html:f(c,1),text:cpText(c,1),post:x.url});
  });
  return out;
}

/* ---------- вывод ---------- */
function item(c){
  return '<div class="tgp-it" data-id="'+c.id+'"><div class="tgp-fr">'+c.html+'</div><h3>'+esc(c.title)+'</h3>'+
    '<p><button class="tgm-b" data-act="png">Скачать PNG</button> <button class="tgm-b" data-act="gif">Скачать GIF</button> <button class="tgm-b" data-act="txt">Копировать текст</button>'+(c.post?' <a href="'+c.post+'" target="_blank" rel="noopener">пост</a>':'')+'</p>'+
    '<details><summary>Текст поста</summary><div class="tgp-post">'+c.text.replace(/\n/g,'<br>')+'</div></details></div>';
}
var ALL={};
function fit(){document.querySelectorAll('.tgp-fr').forEach(function(f){if(f.firstChild)f.firstChild.style.transform='scale('+(f.clientWidth/1080)+')'})}
function wait(node){return Promise.all([].map.call(node.querySelectorAll('img'),function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r})})).then(function(){return document.fonts.ready})}
function png(c,btn){
  var box=document.createElement('div');box.style.cssText='position:fixed;left:-20000px;top:0;width:1080px;height:1350px';box.innerHTML=c.html;document.body.appendChild(box);
  var node=box.firstChild;btn.textContent='Готовлю…';
  wait(node).then(function(){[].forEach.call(node.querySelectorAll('img'),function(i){if(!i.naturalWidth){i.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';i.style.visibility='hidden'}});return htmlToImage.toPng(node,{width:1080,height:1350,pixelRatio:1,cacheBust:true})}).then(function(u){
    var a=document.createElement('a');a.href=u;a.download='jarvis-'+c.id+'.png';a.click();btn.textContent='Скачать PNG';box.remove();
  }).catch(function(e){btn.textContent='Ошибка: '+e.message;box.remove()});
}
/* GIF: шапка сразу, затем строки/события по одному, в конце итог (и штамп); пауза и повтор */
var SEQ=['.tgA-row','.tg-sub','.tgE1-leg','.tgE1-tot','.tgE1-stamp','.tgE2-leg','.tgE2-tot'];
function gif(c,btn){
  var box=document.createElement('div');box.style.cssText='position:fixed;left:-20000px;top:0;width:1080px;height:1350px';box.innerHTML=c.html;document.body.appendChild(box);
  var node=box.firstChild, W=720, H=900, lab=btn.textContent;btn.textContent='Готовлю…';
  var els=[];SEQ.forEach(function(s){[].forEach.call(node.querySelectorAll(s),function(e){els.push(e)})});
  var plan=[[-1,0,700]];
  els.forEach(function(e,i){[.25,.5,.75,1].forEach(function(t){plan.push([i,t,t<1?50:(i===els.length-1?2800:260)])})});
  wait(node).then(function(){
    [].forEach.call(node.querySelectorAll('img'),function(i){if(!i.naturalWidth){i.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';i.style.visibility='hidden'}});
    var base={};els.forEach(function(e,i){base[i]=getComputedStyle(e).transform;e.style.opacity=0});
    var frames=[], k=0;
    function set(i,t){var e=els[i],ea=1-Math.pow(1-t,3);e.style.opacity=ea;
      e.style.transform=e.classList.contains('tgE1-stamp')?'rotate(-8deg) scale('+(1.6-.6*ea)+')':'translateY('+(24*(1-ea))+'px)';}
    function next(){
      if(k>=plan.length)return Promise.resolve();
      var s=plan[k++];if(s[0]>=0)set(s[0],s[1]);
      btn.textContent='Кадр '+k+' из '+plan.length;
      return htmlToImage.toCanvas(node,{width:1080,height:1350,pixelRatio:1,canvasWidth:W,canvasHeight:H}).then(function(cv){
        frames.push([cv.getContext('2d').getImageData(0,0,W,H).data,s[2]]);return next()});
    }
    return next().then(function(){
      var G=window.gifenc, enc=G.GIFEncoder(), pal=G.quantize(frames[frames.length-1][0],160);
      frames.forEach(function(f){enc.writeFrame(G.applyPalette(f[0],pal),W,H,{palette:pal,delay:f[1]})});
      enc.finish();
      var u=URL.createObjectURL(new Blob([enc.bytes()],{type:'image/gif'}));
      var a=document.createElement('a');a.href=u;a.download='jarvis-'+c.id+'.gif';a.click();btn.textContent=lab;box.remove();
    });
  }).catch(function(e){btn.textContent='Ошибка: '+e.message;box.remove()});
}
function copy(c,btn){
  var d=document.createElement('div');d.innerHTML=c.text.replace(/\n/g,'<br>');
  var plain=d.innerText;
  var ok=function(){btn.textContent='Скопировано';setTimeout(function(){btn.textContent='Копировать текст'},1500)};
  try{
    if(window.ClipboardItem){navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([d.innerHTML],{type:'text/html'}),'text/plain':new Blob([plain],{type:'text/plain'})})]).then(ok,function(){navigator.clipboard.writeText(plain).then(ok)})}
    else navigator.clipboard.writeText(plain).then(ok);
  }catch(e){}
}
Promise.all([get('/data/today.json'),get('/data/forecasts.json')]).then(function(r){
  var md=mdCards(r[0],r[1]), cp=cpCards(r[1]);
  md.concat(cp).forEach(function(c){ALL[c.id]=c});
  document.addEventListener('error',function(e){if(e.target.tagName==='IMG')e.target.style.visibility='hidden'},true);
  document.getElementById('md').innerHTML=md.length?md.map(item).join(''):'<p class="lead">На ближайшие дни матчей в данных нет.</p>';
  document.getElementById('cp').innerHTML=cp.length?cp.map(item).join(''):'<p class="lead">Экспрессов и двойников в данных пока нет.</p>';
  document.getElementById('upd').textContent='Данные: расписание '+(r[0].built||'')+' · посты канала '+(r[1].built||'')+' МСК';
  fit();
}).catch(function(e){document.getElementById('upd').textContent='Не удалось загрузить данные: '+e.message});
addEventListener('resize',fit);
document.addEventListener('click',function(e){var b=e.target.closest('.tgm-b');if(!b)return;var c=ALL[b.closest('.tgp-it').dataset.id];if(!c)return;b.dataset.act==='png'?png(c,b):b.dataset.act==='gif'?gif(c,b):copy(c,b)});
})();
