/* Черновик: подключает страницу матча v6 на копиях страниц в /draft/m6/<лига>/<матч>/ (на проде это делает assets/nav.js) */
(function(){var P=location.pathname,m=P.match(/\/(khl|nhl|epl|laliga|seriea|bundesliga|ligue1|rpl|ucl|uel)\/\d{4}-\d\d-\d\d-/);if(!m||!document.querySelector('main>.mx-hero'))return;
if(new URLSearchParams(location.search).get('v6')==='0')return;
var hk=m[1]==='khl'||m[1]==='nhl',V='?v='+Date.now().toString(36).slice(0,6);
document.documentElement.classList.add('mv6');window.JV_V6=1;
var l=document.createElement('link');l.rel='stylesheet';l.href='/draft/m6/match-v6.css'+V;document.head.appendChild(l);
var s=document.createElement('script');s.src='/draft/m6/'+(hk?'match-v6.js':'match-v6f.js')+V;s.onerror=function(){document.documentElement.classList.remove('mv6');dispatchEvent(new Event('jv-match-rendered'))};document.head.appendChild(s);
var t=document.createElement('script');t.src='/assets/match-tabs.js?v=20261202a';document.head.appendChild(t)})();
