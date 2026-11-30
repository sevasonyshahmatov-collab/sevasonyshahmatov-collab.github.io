(function(){
  'use strict';
  function init(){
    var main=document.querySelector('main#main'),hero=main&&main.querySelector('.mx-hero');
    if(!main||!hero||main.querySelector('.mc-layout'))return;
    var sections=Array.from(main.querySelectorAll(':scope > .fc-sec'));
    var layout=document.createElement('div');layout.className='mc-layout';
    var primary=document.createElement('div');primary.className='mc-main';
    var side=document.createElement('aside');side.className='mc-side';side.setAttribute('aria-label','Матч и ближайшие игры');
    main.insertBefore(layout,sections[0]||null);layout.append(primary,side);
    var model=sections.find(s=>s.classList.contains('mx-model'));
    var info=sections.find(s=>s.classList.contains('mx-info'));
    var brief=sections.find(s=>s.querySelector('#mt-pv'));
    var lineup=sections.find(s=>s.classList.contains('xi'));
    [model,brief,lineup].filter(Boolean).forEach(s=>primary.appendChild(s));
    if(info)side.appendChild(info);
    var details=document.createElement('details');details.className='mc-more';
    var summary=document.createElement('summary');summary.textContent='Полная статистика и справка по матчу';
    var body=document.createElement('div');body.className='mc-more-body';details.append(summary,body);
    sections.filter(s=>![model,info,brief,lineup].includes(s)).forEach(s=>body.appendChild(s));
    primary.appendChild(details);
    var box=document.createElement('section');box.className='mc-upcoming';box.setAttribute('aria-labelledby','mc-up-title');
    box.innerHTML='<h2 id="mc-up-title">Ближайшие матчи Ла Лиги</h2><p class="mc-lead">Расписание следующих игр и прогнозы модели.</p><div class="mc-fixtures" aria-live="polite"><p class="mc-lead">Загружаем расписание…</p></div><a href="../../football/forecast-laliga.html">Все прогнозы Ла Лиги →</a>';
    side.appendChild(box);
    function render(){
      var d=window.JV_FOOT,root=box.querySelector('.mc-fixtures');if(!d||!d.up||!d.teams)return;
      var matches=d.up.filter(m=>m.lg==='laliga'&&m.t>'2026-11-30 23:00').slice(0,6);
      if(!matches.length){root.innerHTML='<p class="mc-lead">Скоро появится расписание следующих матчей.</p>';return}
      root.innerHTML=matches.map(m=>{var day=m.t.slice(8,10)+'.'+m.t.slice(5,7),time=m.t.slice(11,16),home=d.teams[m.h],away=d.teams[m.a];if(!home||!away)return'';
        return '<a class="mc-fixture" href="../../football/forecast-laliga.html#matches"><span class="mc-date">'+day+'<br>'+time+'</span><span class="mc-teams"><span class="mc-team"><img loading="lazy" src="/assets/fc/s/'+m.h+'.webp" alt=""><span>'+home.n+'</span></span><span class="mc-team"><img loading="lazy" src="/assets/fc/s/'+m.a+'.webp" alt=""><span>'+away.n+'</span></span></span></a>'
      }).join('');
    }
    if(window.JV_FOOT)render();else{var script=document.createElement('script');script.src='/football/data/football-lite.js';script.onload=render;document.head.appendChild(script)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
