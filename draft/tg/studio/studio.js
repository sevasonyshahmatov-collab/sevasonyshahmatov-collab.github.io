/* Студия: собираем картинку канала (экспресс, двойник, итог, матчи дня) из того, что ввёл автор.
   Шаблоны — те же, что одобрены 04.12 (tg.js): хоккей — «Купон-чек», футбол — «Лесенка», матчи дня — «Табло».
   Экспорт: PNG 2160×2700 (pixelRatio 2), видео MP4 (WebCodecs + mp4-muxer), GIF 1080×1350 как запасной.
   Без интернета работает через sw.js (кэширует страницу, шрифты, логотипы). Ввод хранится в localStorage. */
(function(){
var T=JVTG, esc=T.esc, k2=T.k2, $=function(s){return document.querySelector(s)};
var LG=[['khl','КХЛ','h'],['nhl','НХЛ','h'],['vhl','ВХЛ','h'],['ahl','АХЛ','h'],
  ['epl','АПЛ','f'],['laliga','Ла Лига','f'],['seriea','Серия А','f'],['bundesliga','Бундеслига','f'],['ligue1','Лига 1','f'],['rpl','РПЛ','f'],['ucl','Лига чемпионов','f'],['uel','Лига Европы','f']];
var LGN={};LG.forEach(function(l){LGN[l[0]]=l[1]});
var LOGO_LG={khl:1,nhl:1,epl:1,laliga:1,seriea:1,bundesliga:1,ligue1:1,rpl:1,ucl:1,uel:1};
var MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var WD=['вс','пн','вт','ср','чт','пт','сб'];
var KEY='jv-studio-v1';

/* ---------- команды ---------- */
var TEAMS={h:{},f:{}};
(window.JV_TEAMS||[]).forEach(function(r){var s=r[0].slice(0,2)==='em'?'h':'f';TEAMS[s][r[1].toLowerCase()]={p:'/assets/'+r[0]+'.webp',n:r[1],lg:r[2]}});
function fillDl(){['h','f'].forEach(function(s){
  $('#dl-'+s).innerHTML=Object.keys(TEAMS[s]).sort().map(function(k){var t=TEAMS[s][k];return '<option value="'+esc(t.n)+'">'+(LGN[t.lg]||'')+'</option>'}).join('')})}
function team(s,name){return TEAMS[s][String(name||'').trim().toLowerCase().replace(/ё/g,'е')]||TEAMS[s][String(name||'').trim().toLowerCase()]||null}
function logo(s,name){var t=team(s,name);return t?t.p:''}

/* ---------- состояние ---------- */
function today(wd){var d=new Date();return d.getDate()+' '+MON[d.getMonth()]+(wd?' · '+WD[d.getDay()]:'')}
function blankLeg(){return {t:'19:00',h:'',a:'',bet:'',k:'',r:'',sc:'',lg:'',hot:0}}
function def(){return {kind:'express',sport:'h',tpl:'A',lg:'khl',date:today(),mode:'pre',tot:'',legs:[blankLeg(),blankLeg(),blankLeg()],rows:[blankLeg(),blankLeg(),blankLeg()]}}
var S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.legs)S=def();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function num(v){v=parseFloat(String(v||'').replace(',','.'));return isFinite(v)&&v>0?v:0}
function list(){return S.kind==='md'?S.rows:S.legs}

/* ---------- форма ---------- */
function segs(){document.querySelectorAll('.st-seg').forEach(function(g){var k=g.dataset.k;
  g.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',S[k]===b.dataset.v)})});
  document.querySelectorAll('.cp-only').forEach(function(e){e.style.display=S.kind==='md'?'none':''});
  $('#lg').innerHTML=LG.filter(function(l){return l[2]===S.sport}).map(function(l){return '<option value="'+l[0]+'">'+l[1]+'</option>'}).join('')+
    '<option value="">'+(S.sport==='h'?'Хоккей (разные лиги)':'Футбол (разные лиги)')+'</option>';
  $('#lg').value=S.lg;if($('#lg').value!==S.lg){S.lg=$('#lg').value}
  $('#date').value=S.date;$('#tot').value=S.tot;
  $('#add').textContent=S.kind==='md'?'+ добавить матч':'+ добавить событие';
}
function legHtml(l,i){
  var md=S.kind==='md', s=S.sport, res=S.mode==='res'&&!md;
  function tm(f,ph){var p=logo(s,l[f]);return '<div class="tm"><input data-f="'+f+'" list="dl-'+s+'" placeholder="'+ph+'" value="'+esc(l[f])+'">'+(p?'<img src="'+p+'" alt="">':l[f]?'<i title="Логотипа нет в базе"></i>':'')+'</div>'}
  var lgSel=!S.lg?'<select class="lgx" data-f="lg"><option value="">лига (необязательно)</option>'+LG.filter(function(x){return x[2]===s}).map(function(x){return '<option value="'+x[0]+'"'+(l.lg===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select>':'';
  if(md)return '<div class="st-leg md" data-i="'+i+'"><span class="n">'+(i+1)+'</span><input data-f="t" value="'+esc(l.t)+'" placeholder="19:00">'+tm('h','Хозяева')+tm('a','Гости')+
    '<button type="button" class="hot'+(l.hot?' on':'')+'" data-x="hot" title="Прогноз уже в канале">★</button>'+lgSel+
    '<div class="tools"><button type="button" data-x="up">↑</button><button type="button" data-x="del">Удалить</button></div></div>';
  return '<div class="st-leg" data-i="'+i+'"><span class="n">'+(i+1)+'</span><input data-f="t" value="'+esc(l.t)+'" placeholder="19:00">'+tm('h','Хозяева')+tm('a','Гости')+
    '<div class="bet"><input data-f="bet" value="'+esc(l.bet)+'" placeholder="Ставка: Тотал больше 5,5"><input data-f="k" inputmode="decimal" value="'+esc(l.k)+'" placeholder="кэф"></div>'+
    (res?'<div class="rs"><select data-f="r"><option value="">результат…</option><option value="w"'+(l.r==='w'?' selected':'')+'>✓ зашло</option><option value="l"'+(l.r==='l'?' selected':'')+'>✕ не зашло</option><option value="p"'+(l.r==='p'?' selected':'')+'>↺ возврат</option></select><input data-f="sc" value="'+esc(l.sc)+'" placeholder="счёт 3:2"></div>':'')+
    lgSel+'<div class="tools"><button type="button" data-x="up">↑</button><button type="button" data-x="del">Удалить</button></div></div>';
}
function legs(){$('#legs').innerHTML=list().map(legHtml).join('')}
function all(){segs();legs();draw()}

/* ---------- картинка ---------- */
function coupon(){
  var s=S.sport, mixed=!S.lg;
  var ls=S.legs.filter(function(l){return l.h||l.a||l.bet});
  var c={title:S.kind==='double'?'Двойник':'Экспресс',lg:LOGO_LG[S.lg]?S.lg:'',fc:s==='f'?1:0,
    date:(S.date||today())+' · '+(S.lg?LGN[S.lg]:s==='h'?'хоккей':'футбол'),
    legs:ls.map(function(l){return {t:l.t||'',lg:mixed&&LGN[l.lg]?LGN[l.lg]:'',h:[logo(s,l.h)||'/assets/x/none.webp',l.h||'—'],a:[logo(s,l.a)||'/assets/x/none.webp',l.a||'—'],bet:l.bet,k:num(l.k)||1,r:l.r,sc:l.sc}})};
  var prod=Math.round(c.legs.reduce(function(a,l){return a*l.k},1)*100)/100;
  c.tot=num(S.tot)||prod;c.prod=prod;
  if(S.mode==='res'){
    c.legs.forEach(function(l){if(!l.r)l.r='w'});
    var lost=c.legs.some(function(l){return l.r==='l'}), ret=c.legs.some(function(l){return l.r==='p'});
    var t=Math.round(c.legs.reduce(function(a,l){return a*(l.r==='w'?l.k:1)},1)*100)/100;
    c.res={r:lost?'l':'w',tot:ret?t:c.tot};
  }
  return c;
}
function mdObj(){
  var s=S.sport, mixed=!S.lg;
  var rows=S.rows.filter(function(r){return r.h||r.a}).map(function(r){return {t:r.t||'',hn:r.h,an:r.a,he:logo(s,r.h)||'/assets/x/none.webp',ae:logo(s,r.a)||'/assets/x/none.webp',hot:!!r.hot,lgl:mixed&&LOGO_LG[r.lg]?r.lg:''}}).slice(0,12);
  return {lg:LOGO_LG[S.lg]?S.lg:'',date:S.date||today(1),title:S.lg?LGN[S.lg]:s==='h'?'Хоккей':'Футбол',rows:rows};
}
function html(){
  if(S.kind==='md')return T.mdA(mdObj());
  var c=coupon(), f=S.tpl==='B'?T.cpB:T.cpA;
  return f(c,S.mode==='res'?1:0);
}
function hideBroken(root){[].forEach.call(root.querySelectorAll('img'),function(i){if(/\/assets\/x\/none\.webp$/.test(i.getAttribute('src')))i.style.visibility='hidden'})}
var drawT;
function draw(){clearTimeout(drawT);drawT=setTimeout(function(){
  var pv=$('#pv');pv.innerHTML=html();hideBroken(pv);fit();
  var n=list().filter(function(l){return l.h||l.a}).length;
  if(S.kind!=='md'){var c=coupon();$('#totHint').textContent=num(S.tot)?'перемножение кэфов: '+k2(c.prod):'= '+k2(c.prod)+' (перемножение)';}
  $('#pvNote').textContent=S.kind==='md'&&n>12?'На картинку помещается 12 матчей — остальные не попали.':(S.kind!=='md'&&n>5?'Больше 5 событий: текст станет мельче.':'');
  save();},60)}
function fit(){var f=$('#pv');if(f.firstChild)f.firstChild.style.transform='scale('+(f.clientWidth/1080)+')'}

/* ---------- текст поста ---------- */
function text(){
  var s=S.sport, ico=s==='h'?'🏒':'⚽️';
  if(S.kind==='md'){var o=mdObj();
    return ico+' <b>Матчи дня · '+o.title+' · '+o.date+'</b>\n\n'+o.rows.map(function(r){return r.t+' '+r.hn+' — '+r.an+(r.hot?' ★':'')}).join('\n')+
      '\n\n'+(o.rows.some(function(r){return r.hot})?'★ — прогноз уже в канале\n':'')+'Время московское. Разборы всех матчей — jarvisbet.ru\n#'+o.title.toLowerCase().replace(/\s/g,'')+' #матчидня';}
  var c=coupon(), mark={w:'✅',l:'❌',p:'↩️'}, tag=c.title==='Двойник'?'двойник':'экспресс';
  if(c.res){var lost=c.res.r==='l';
    return (lost?'❌':'✅')+' <b>'+c.title+' '+(lost?'не зашёл':'зашёл')+' · '+c.date+'</b> (выбор автора)\n\n'+
      c.legs.map(function(l){return mark[l.r]+' '+l.h[1]+' — '+l.a[1]+(l.sc?' '+l.sc:'')+' · '+l.bet+(l.r==='p'?' — возврат':'')}).join('\n')+
      '\n\n📈 '+(lost?'Кэф купона: <b>'+k2(c.tot)+'</b>':(c.res.tot<c.tot-0.001?'Кэф с учётом возврата: ':'Итоговый кэф: ')+'<b>'+k2(c.res.tot)+'</b>')+
      '\n📊 Все итоги — jarvisbet.ru/results.html\n#итог #'+tag;}
  return ico+' <b>'+c.title+' · '+c.date+'</b> (выбор автора)\n\n'+
    c.legs.map(function(l,i){return (i+1)+'. '+l.h[1]+' — '+l.a[1]+' · '+l.t+(l.lg?' ('+l.lg+')':'')+'\n   '+l.bet+' — <b>'+k2(l.k)+'</b>'}).join('\n')+
    '\n\n📈 <b>Общий кэф: '+k2(c.tot)+'</b>\n#'+(S.lg?LGN[S.lg].toLowerCase().replace(/\s/g,''):s==='h'?'хоккей':'футбол')+' #'+tag+' #jarvibet';
}

/* ---------- экспорт ---------- */
function fname(ext){var t=S.kind==='md'?'matchi-dnya':S.kind==='double'?'dvoynik':'ekspress';return 'jarvis-'+t+(S.mode==='res'&&S.kind!=='md'?'-itog':'')+'-'+(S.date||'').replace(/[^0-9а-яё]+/gi,'-').replace(/-+$/,'')+'.'+ext}
function stage(){
  var box=document.createElement('div');box.style.cssText='position:fixed;left:-20000px;top:0;width:1080px;height:1350px';box.innerHTML=html();document.body.appendChild(box);
  var node=box.firstChild;hideBroken(node);
  var imgs=[].map.call(node.querySelectorAll('img'),function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r})});
  return Promise.all(imgs).then(function(){return document.fonts.ready}).then(function(){
    [].forEach.call(node.querySelectorAll('img'),function(i){if(!i.naturalWidth){i.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';i.style.visibility='hidden'}});
    return {box:box,node:node}});
}
var OPT={width:1080,height:1350,cacheBust:false};
function canvas(node,ratio){return htmlToImage.toCanvas(node,Object.assign({pixelRatio:ratio},OPT))}
function give(blob,name){
  var file;try{file=new File([blob],name,{type:blob.type})}catch(e){}
  var touch=matchMedia('(pointer:coarse)').matches;
  if(touch&&file&&navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file]}).catch(function(){dl(blob,name)});
  dl(blob,name);
}
function dl(blob,name){var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}
function busy(btn,on,lab){if(on){btn.dataset.l=btn.textContent;btn.disabled=true;btn.textContent=lab||'Готовлю…'}else{btn.disabled=false;btn.textContent=btn.dataset.l}}
function say(m){$('#msg').textContent=m||''}
function png(btn,ratio){
  busy(btn,1);var st;
  stage().then(function(s){st=s;return canvas(s.node,ratio)}).then(function(cv){return new Promise(function(r){cv.toBlob(r,'image/png')})})
  .then(function(b){give(b,fname('png').replace('.png',ratio>1?'-2x.png':'.png'));say('Готово: PNG '+(1080*ratio)+'×'+(1350*ratio)+'.')})
  .catch(function(e){say('Не получилось: '+e.message)}).then(function(){if(st)st.box.remove();busy(btn,0)});
}
/* анимация: шапка сразу, строки по одному (плавно), в конце итог и штамп; пауза */
var SEQ=['.tgA-row','.tg-sub','.tgE1-leg','.tgE1-tot','.tgE1-stamp','.tgE2-leg','.tgE2-tot'];
function frames(node,ratio,steps,onp){
  var els=[];SEQ.forEach(function(s){[].forEach.call(node.querySelectorAll(s),function(e){els.push(e)})});
  var plan=[[-1,0,600]];
  els.forEach(function(e,i){for(var k=1;k<=steps;k++){var t=k/steps;plan.push([i,t,t<1?Math.round(300/steps):(i===els.length-1?3000:220)])}});
  els.forEach(function(e){e.style.opacity=0});
  function set(i,t){var e=els[i],ea=1-Math.pow(1-t,3);e.style.opacity=ea;
    e.style.transform=e.classList.contains('tgE1-stamp')?'rotate(-8deg) scale('+(1.6-.6*ea)+')':'translateY('+(24*(1-ea))+'px)'}
  var out=[],k=0;
  function next(){if(k>=plan.length)return Promise.resolve(out);var s=plan[k++];if(s[0]>=0)set(s[0],s[1]);onp(k,plan.length);
    return canvas(node,ratio).then(function(cv){out.push([cv,s[2]]);return next()})}
  return next();
}
function mp4(btn){
  if(!window.VideoEncoder||!window.Mp4Muxer){say('Этот браузер не умеет делать видео — сохраните GIF или откройте страницу в Chrome / Safari 17+.');return}
  var W=1080,H=1350,FPS=30;busy(btn,1);var st;
  var cfgs=['avc1.640028','avc1.4d0028','avc1.42003e'].map(function(c){return {codec:c,width:W,height:H,bitrate:8e6,framerate:FPS,avc:{format:'avc'}}});
  function pick(i){if(i>=cfgs.length)return Promise.reject(new Error('видеокодек H.264 недоступен'));
    return VideoEncoder.isConfigSupported(cfgs[i]).then(function(r){return r.supported?cfgs[i]:pick(i+1)},function(){return pick(i+1)})}
  var cfg;
  pick(0).then(function(c){cfg=c;return stage()}).then(function(s){st=s;
    return frames(s.node,1,6,function(k,n){btn.textContent='Кадр '+k+' из '+n})})
  .then(function(fr){
    btn.textContent='Собираю видео…';
    var muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:H,frameRate:FPS},fastStart:'in-memory'});
    var err=null, enc=new VideoEncoder({output:function(ch,meta){muxer.addVideoChunk(ch,meta)},error:function(e){err=e}});
    enc.configure(cfg);
    var n=0, us=1e6/FPS;
    fr.forEach(function(f){var reps=Math.max(1,Math.round(f[1]/1000*FPS));
      for(var r=0;r<reps;r++){var vf=new VideoFrame(f[0],{timestamp:Math.round(n*us),duration:Math.round(us)});enc.encode(vf,{keyFrame:n%60===0});vf.close();n++}});
    return enc.flush().then(function(){if(err)throw err;enc.close();muxer.finalize();
      give(new Blob([muxer.target.buffer],{type:'video/mp4'}),fname('mp4'));say('Готово: видео 1080×1350, '+(n/FPS).toFixed(1)+' с.')});
  }).catch(function(e){say('Не получилось: '+e.message)}).then(function(){if(st)st.box.remove();busy(btn,0)});
}
function gif(btn){
  var G=window.gifenc,W=1080,H=1350;busy(btn,1);var st;
  stage().then(function(s){st=s;return frames(s.node,1,4,function(k,n){btn.textContent='Кадр '+k+' из '+n})}).then(function(fr){
    btn.textContent='Собираю GIF…';
    var px=fr.map(function(f){return f[0].getContext('2d').getImageData(0,0,W,H).data});
    var pal=G.quantize(px[px.length-1],256,{format:'rgb444'}), enc=G.GIFEncoder();
    px.forEach(function(p,i){enc.writeFrame(G.applyPalette(p,pal,'rgb444'),W,H,{palette:pal,delay:fr[i][1]})});
    enc.finish();give(new Blob([enc.bytes()],{type:'image/gif'}),fname('gif'));say('Готово: GIF 1080×1350. Для лучшего качества берите видео MP4.');
  }).catch(function(e){say('Не получилось: '+e.message)}).then(function(){if(st)st.box.remove();busy(btn,0)});
}
function copy(btn){
  var d=document.createElement('div');d.innerHTML=text().replace(/\n/g,'<br>');var plain=d.innerText;
  var ok=function(){busy(btn,1,'Скопировано');setTimeout(function(){busy(btn,0)},1400)};
  try{if(window.ClipboardItem)navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([d.innerHTML],{type:'text/html'}),'text/plain':new Blob([plain],{type:'text/plain'})})]).then(ok,function(){navigator.clipboard.writeText(plain).then(ok)});
    else navigator.clipboard.writeText(plain).then(ok)}catch(e){say(plain)}
}

/* ---------- из канала (если есть сеть или сохранённая копия) ---------- */
function recent(){
  fetch('/data/forecasts.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
    var xs=(d.items||[]).filter(function(x){return (x.type==='express'||x.type==='double')&&x.legs&&x.legs.length}).slice(0,10);
    $('#recent').innerHTML=xs.length?xs.map(function(x,i){return '<div class="st-rc"><span>'+(x.type==='double'?'Двойник':'Экспресс')+' #'+x.id+' · '+(x.d||'').slice(0,10).split('-').reverse().join('.')+' · кэф '+k2(+x.kef||1)+'</span><button type="button" data-rc="'+i+'">В редактор</button></div>'}).join(''):'<p class="st-note">Пока нет.</p>';
    $('#recent').onclick=function(e){var b=e.target.closest('[data-rc]');if(!b)return;load(xs[+b.dataset.rc])};
  }).catch(function(){$('#recent').innerHTML='<p class="st-note">Без интернета список недоступен — введите события вручную.</p>'});
}
function load(x){
  var hk=x.sport!=='football', lgs=x.legs.map(function(l){return (l.link||l.key||'').split(/[\/|]/)[0]}), one=lgs.every(function(s){return s===lgs[0]})&&LGN[lgs[0]]?lgs[0]:'';
  var done=x.legs.every(function(l){return l.r});
  var p=x.legs[0].d||x.d||'', m=p.match(/\d{4}-(\d\d)-(\d\d)/);
  S.kind=x.type==='double'?'double':'express';S.sport=hk?'h':'f';S.tpl=hk?'A':'B';S.lg=one;S.mode=done?'res':'pre';S.tot='';
  S.date=m?(+m[2])+' '+MON[+m[1]-1]:S.date;
  S.legs=x.legs.map(function(l,i){return {t:(l.d||x.d||'').slice(11,16),h:l.h,a:l.a,bet:String(l.bet||'').replace(/Индивидуальный тотал/g,'ИТ').replace(/в основное время/g,'в осн. время'),k:String(l.kef||''),r:l.r||'',sc:l.sc||'',lg:LGN[lgs[i]]?lgs[i]:'',hot:0}});
  if(!done&&+x.kef)S.tot=String(x.kef);
  all();window.scrollTo({top:0,behavior:'smooth'});
}

/* ---------- события ---------- */
document.querySelectorAll('.st-seg').forEach(function(g){g.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
  var k=g.dataset.k;S[k]=b.dataset.v;
  if(k==='sport'){S.tpl=S.sport==='h'?'A':'B';S.lg=S.sport==='h'?'khl':'';}
  if(k==='kind'){if(S.kind==='double'&&S.legs.length>2)S.legs=S.legs.slice(0,2);if(S.kind==='md'&&S.date===today())S.date=today(1);if(S.kind!=='md'&&S.date===today(1))S.date=today();}
  all()})});
$('#lg').onchange=function(){S.lg=this.value;all()};
$('#date').oninput=function(){S.date=this.value;draw()};
$('#tot').oninput=function(){S.tot=this.value;draw()};
$('#add').onclick=function(){var L=list(),last=L[L.length-1];var n=blankLeg();if(last)n.t=last.t;L.push(n);legs();draw();var ins=$('#legs').lastChild.querySelectorAll('input');if(ins[1])ins[1].focus()};
$('#legs').addEventListener('input',function(e){var el=e.target,row=el.closest('.st-leg');if(!row||!el.dataset.f)return;var l=list()[+row.dataset.i];l[el.dataset.f]=el.value;
  if(el.dataset.f==='h'||el.dataset.f==='a'){var box=el.parentNode,p=logo(S.sport,el.value),cur=box.querySelector('img,i');if(cur)cur.remove();
    if(p){var im=document.createElement('img');im.src=p;im.alt='';box.appendChild(im)}else if(el.value){box.appendChild(document.createElement('i'))}}
  draw()});
$('#legs').addEventListener('change',function(e){if(e.target.tagName==='SELECT')draw()});
$('#legs').addEventListener('click',function(e){var b=e.target.closest('[data-x]');if(!b)return;var L=list(),i=+b.closest('.st-leg').dataset.i;
  if(b.dataset.x==='del'){L.splice(i,1);if(!L.length)L.push(blankLeg())}
  else if(b.dataset.x==='up'&&i>0){var t=L[i];L[i]=L[i-1];L[i-1]=t}
  else if(b.dataset.x==='hot'){L[i].hot=L[i].hot?0:1}
  legs();draw()});
document.querySelector('.st-act').addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b||b.disabled)return;say('');
  ({png2:function(){png(b,2)},png1:function(){png(b,1)},mp4:function(){mp4(b)},gif:function(){gif(b)},txt:function(){copy(b)}})[b.dataset.act]()});
$('#reset').onclick=function(){if(confirm('Очистить все поля?')){S=def();all()}};
$('#fromSite').addEventListener('toggle',function(){if(this.open&&!this.dataset.l){this.dataset.l=1;recent()}});
addEventListener('resize',fit);

/* ---------- без интернета ---------- */
function net(t,ok){var n=$('#net');n.textContent=t;n.classList.toggle('ok',!!ok)}
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js').then(function(){return navigator.serviceWorker.ready}).then(function(){
    navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.t==='progress')net('Сохраняю для офлайна: '+e.data.n+' из '+e.data.of);if(e.data&&e.data.t==='ready')net('✓ Работает без интернета',1)});
    navigator.serviceWorker.controller?navigator.serviceWorker.controller.postMessage('status'):net('Сохраняю для офлайна…');
    if(!navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',function(){navigator.serviceWorker.controller.postMessage('status')});
  }).catch(function(){net('Офлайн-режим недоступен в этом браузере')});
}else net('Офлайн-режим недоступен в этом браузере');
if(!navigator.onLine)net('Нет интернета · работаю из сохранённого',1);

fillDl();all();
})();
