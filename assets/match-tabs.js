/* Компактная навигация разделов страниц матча. Содержимое исходных блоков остаётся доступным в своих вкладках. */
(()=>{
 'use strict';
 const hero=document.querySelector('main>.mx-hero');
 if(!hero)return;
 const sections=[...document.querySelectorAll('main>.fc-sec')].filter(s=>!s.classList.contains('mx-end'));
 if(sections.length<3)return;
 const tabs=[
  {id:'overview',label:'Обзор',test:/расч[её]т модели|прогноз модели|ключев(ой|ые) фактор|кратк(ий|ое) разбор|прогноз на матч/i},
  {id:'analytics',label:'Аналитика',test:/форма|отдых|переезд|тренд|серия|игроки/i},
  {id:'stats',label:'Статистика матча',test:/статистик|личные встречи|очные встречи|h2h/i},
  {id:'lineups',label:'Составы',test:/состав|линии|звенья|вратар/i},
  {id:'odds',label:'Коэффициенты',test:/коэффициент|кэфы|линия букмекеров/i},
  {id:'table',label:'Таблица',test:/положение в таблице|турнирная таблица/i},
  {id:'day',label:'Матчи дня',test:/другие матчи|матчи .* в этот день/i}
 ];
 const key=s=>{const h=s.querySelector('h2,h3');return `${s.id||''} ${h?.id||''} ${h?.textContent||''}`.toLowerCase()};
 const assigned=new Map(tabs.map(t=>[t.id,[]]));
 for(const s of sections){const k=key(s);const t=tabs.find(x=>x.test.test(k));(assigned.get(t?.id||'analytics')).push(s)}
 const activeTabs=tabs.filter(t=>assigned.get(t.id).length);
 if(activeTabs.length<2)return;
 const nav=document.createElement('nav');nav.className='mx-tabs';nav.setAttribute('aria-label','Разделы страницы матча');nav.setAttribute('role','tablist');
 const panels=document.createElement('div');panels.className='mx-tab-panels';
 activeTabs.forEach((t,i)=>{
  const b=document.createElement('button');b.type='button';b.className='mx-tab';b.id=`mx-tab-${t.id}`;b.setAttribute('role','tab');b.setAttribute('aria-controls',`mx-panel-${t.id}`);b.setAttribute('aria-selected',i===0?'true':'false');b.tabIndex=i===0?0:-1;b.textContent=t.label;nav.append(b);
  const p=document.createElement('div');p.className='mx-tab-panel';p.id=`mx-panel-${t.id}`;p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id);p.hidden=i!==0;
  assigned.get(t.id).forEach(s=>p.append(s));panels.append(p);
  b.addEventListener('click',()=>select(i));
  b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?activeTabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+activeTabs.length)%activeTabs.length;select(n);nav.children[n].focus()});
 });
 function select(i){[...nav.children].forEach((b,j)=>{b.setAttribute('aria-selected',j===i?'true':'false');b.tabIndex=j===i?0:-1});[...panels.children].forEach((p,j)=>p.hidden=j!==i)}
 const style=document.createElement('style');style.textContent=`.mx-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:thin;padding:8px;margin:0 auto 14px;max-width:var(--wrap,1280px);background:#101112;border:1px solid #303235;border-radius:12px;position:sticky;top:64px;z-index:20}.mx-tab{flex:none;border:0;border-radius:9px;padding:12px 16px;background:transparent;color:#aeb4c2;font-family:inherit;font-size:15px;font-weight:700;line-height:1.2;cursor:pointer;white-space:nowrap}.mx-tab[aria-selected=true]{background:#29251b;color:#e3c36c}.mx-tab:focus-visible{outline:2px solid #e3c36c;outline-offset:2px}.mx-tab-panel[hidden]{display:none}.mx-tab-panel>.fc-sec{display:block}.mx-tab-panels>.mx-tab-panel>.fc-sec{margin-top:12px}.mx-tab-panels>.mx-tab-panel>.fc-sec:first-child{margin-top:0}@media(max-width:700px){.mx-tabs{top:52px;padding:5px;border-radius:9px}.mx-tab{padding:10px 12px;font-size:13px}}`;
 document.head.append(style);hero.after(nav,panels);
})();
