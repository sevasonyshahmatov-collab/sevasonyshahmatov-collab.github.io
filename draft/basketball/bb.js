/* Черновик раздела «Баскетбол»: одна библиотека на все страницы (index, league, team, match, stats).
   Данные: window.JVBB (сейчас data/demo.js — ДЕМО). Формат описан в README.md. */
(() => {
const D = window.JVBB || {leagues: [], teams: [], games: []};
const TODAY = D.today || D.generated || new Date().toISOString().slice(0, 10);
const T = {}; D.teams.forEach(t => T[t.id] = t);
const L = {}; D.leagues.forEach(l => L[l.id] = l);
const G = {}; D.games.forEach(g => G[g.id] = g);
const LABBR = {nba: 'NBA', vtb: 'ВТБ', el: 'EL'};
const LSHORT = {nba: 'НБА', vtb: 'Лига ВТБ', el: 'Евролига'};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const q = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const f1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');

/* ---- даты ---- */
const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const dObj = s => new Date(s + 'T12:00:00');
const dayDiff = s => Math.round((dObj(s) - dObj(TODAY)) / 864e5);
const dLong = s => { const d = dObj(s); return d.getDate() + ' ' + MON[d.getMonth()]; };
const dShort = s => { const d = dObj(s); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'); };
const dRel = s => { const k = dayDiff(s); return k === 0 ? 'сегодня' : k === 1 ? 'завтра' : k === -1 ? 'вчера' : WD[dObj(s).getDay()] + ', ' + dLong(s); };
const isNight = t => +t.slice(0, 2) < 7;

/* ---- эмблемы ----
   Пока у баскетбольных клубов нет файлов эмблем, рисуем знак в цветах клуба (аббревиатура).
   Когда появятся файлы — бот кладёт team.logo (путь к webp/svg), и везде встанет настоящий логотип. */
const lum = h => { h = h.replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
function em(id, s = 28) {
  const t = T[id]; if (!t) return '';
  if (t.logo) return `<span class="bb-em" style="--s:${s}px"><img src="${esc(t.logo)}" alt="" loading="lazy"></span>`;
  const ink = lum(t.c1) > .62 ? '#111' : '#fff';
  const ring = t.c2 && Math.abs(lum(t.c2) - lum(t.c1)) > .12 ? t.c2 : (lum(t.c1) > .5 ? '#111' : '#fff');
  const a = esc(t.abbr), fs = a.length > 3 ? 13 : 15;
  return `<span class="bb-em" style="--s:${s}px" title="${esc(t.name)}"><svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
<circle cx="24" cy="24" r="23" fill="${t.c1}"/><circle cx="24" cy="24" r="20.2" fill="none" stroke="${ring}" stroke-width="2.4"/>
<path d="M6 24h36M24 6v36M11 11c6 6 6 20 0 26M37 11c-6 6-6 20 0 26" fill="none" stroke="${ring}" stroke-width="1" opacity=".28"/>
<text x="24" y="29.4" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-weight="700" font-size="${fs}" fill="${ink}" letter-spacing=".3">${a}</text></svg></span>`;
}
const lgi = (id, cls = '') => `<span class="bb-lgi ${cls}" style="background:${L[id] ? L[id].color : '#333'}">${LABBR[id] || id}</span>`;
const lgTag = id => `<span class="bb-lg">${lgi(id)}${LSHORT[id] || id}</span>`;
const teamLink = (id, s = 28, name = 'short') => `<a class="bb-team" href="team.html?t=${id}">${em(id, s)}<span>${esc(T[id][name])}</span></a>`;
const teamSpan = (id, s = 28, name = 'short', cls = '') => `<span class="bb-team ${cls}">${em(id, s)}<span>${esc(T[id][name])}</span></span>`;

/* ---- расчёты ---- */
const finals = D.games.filter(g => g.status === 'final').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
const upcoming = D.games.filter(g => g.status !== 'final').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
function teamGames(id) { return finals.filter(g => g.home === id || g.away === id); }
function side(g, id) { const h = g.home === id; return {pf: g.score[h ? 0 : 1], pa: g.score[h ? 1 : 0], home: h, opp: h ? g.away : g.home, win: g.score[h ? 0 : 1] > g.score[h ? 1 : 0]}; }
const stCache = {};
function teamStats(id) {
  if (stCache[id]) return stCache[id];
  const gs = teamGames(id), s = {id, gp: gs.length, w: 0, l: 0, pf: 0, pa: 0, hw: 0, hl: 0, aw: 0, al: 0, ot: 0, form: [], q: [[0, 0], [0, 0], [0, 0], [0, 0]], tot: []};
  gs.forEach(g => {
    const x = side(g, id);
    x.win ? s.w++ : s.l++; s.pf += x.pf; s.pa += x.pa;
    if (x.home) x.win ? s.hw++ : s.hl++; else x.win ? s.aw++ : s.al++;
    if (g.ot) s.ot++;
    s.form.push(x.win ? 'w' : 'l'); s.tot.push(g.score[0] + g.score[1]);
    if (g.quarters) for (let i = 0; i < 4; i++) { s.q[i][0] += g.quarters[x.home ? 0 : 1][i]; s.q[i][1] += g.quarters[x.home ? 1 : 0][i]; }
  });
  s.pct = s.gp ? s.w / s.gp : 0; s.ppg = s.gp ? s.pf / s.gp : 0; s.oppg = s.gp ? s.pa / s.gp : 0; s.diff = s.pf - s.pa;
  s.avgTot = s.gp ? (s.pf + s.pa) / s.gp : 0;
  let k = 0; const last = s.form[s.form.length - 1]; for (let i = s.form.length - 1; i >= 0 && s.form[i] === last; i--) k++;
  s.streak = last ? (last === 'w' ? 'В' : 'П') + k : '—'; s.streakN = last === 'w' ? k : -k;
  s.q = s.q.map(v => [s.gp ? v[0] / s.gp : 0, s.gp ? v[1] / s.gp : 0]);
  return stCache[id] = s;
}
function standings(lg, conf) {
  return D.teams.filter(t => t.league === lg && (!conf || t.conf === conf)).map(t => teamStats(t.id))
    .sort((a, b) => b.pct - a.pct || b.diff - a.diff);
}
function leagueAvg(lg) { const gs = finals.filter(g => g.league === lg); return {n: gs.length, tot: gs.reduce((s, g) => s + g.score[0] + g.score[1], 0) / (gs.length || 1), ot: gs.filter(g => g.ot).length}; }
const place = id => { const t = T[id]; const st = standings(t.league, L[t.league].conf ? t.conf : null); return st.findIndex(s => s.id === id) + 1; };
const confName = c => c === 'E' ? 'Восток' : c === 'W' ? 'Запад' : '';
const rec = s => `${s.w}–${s.l}`;
const formDots = (f, n = 5) => `<span class="bb-form">${f.slice(-n).map(x => `<i class="${x}"></i>`).join('')}</span>`;

/* ---- модель: главный исход матча ---- */
function pick(g) {
  const m = g.model, fav = m.p1 >= m.p2 ? 'home' : 'away', p = Math.max(m.p1, m.p2);
  const fid = g[fav];
  return {fid, p, k: m.odds ? (fav === 'home' ? m.odds.p1 : m.odds.p2) : null, txt: T[fid].short + ' — победа', note: p >= 70 ? 'явный фаворит' : p >= 58 ? 'заметный перевес' : 'почти равные шансы'};
}
const fmtK = k => k ? k.toFixed(2).replace('.', ',') : '—';
const fmtL = x => (x > 0 ? '+' : x < 0 ? '−' : '') + String(Math.abs(x)).replace('.', ',');

/* ---- шапка, демо-плашка, подвал ---- */
function shell(active) {
  const nav = [['index.html', 'Сегодня', 'home'], ['league.html?l=nba', 'НБА', 'nba'], ['league.html?l=vtb', 'Лига ВТБ', 'vtb'], ['league.html?l=el', 'Евролига', 'el'], ['stats.html', 'Статистика', 'stats']];
  const hd = document.createElement('header'); hd.className = 'bb-hd';
  hd.innerHTML = `<div class="bb-wrap"><a class="bb-logo" href="index.html">JARVIS<i></i><em>БАСКЕТБОЛ</em></a><span class="bb-beta">ЧЕРНОВИК</span>
<nav class="bb-nav">${nav.map(n => `<a href="${n[0]}" class="${n[2] === active ? 'on' : ''}">${/^(nba|vtb|el)$/.test(n[2]) ? lgi(n[2]) : ''}${n[1]}</a>`).join('')}</nav>
<a class="bb-tg" href="https://t.me/jarvibet" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.5 3.6 2.9 10.8c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.8-.8l3.2-15.2c.3-1.3-.5-1.9-1.4-1.5ZM8.9 13.5l9.4-5.9c.5-.3.9-.1.5.2l-8 7.3-.3 3.3-1.6-4.9Z"/></svg><span class="t">Прогнозы в Telegram</span></a></div>`;
  document.body.prepend(hd);
  if (D.demo) {
    const dm = document.createElement('div'); dm.className = 'bb-demo';
    dm.innerHTML = `<div class="bb-wrap"><b>ДЕМО</b><span>Черновик раздела. Клубы и лиги настоящие, а счета, таблицы и проценты модели — пример заполнения. Настоящие цифры появятся, когда бот начнёт выгружать баскетбол.</span></div>`;
    hd.after(dm);
  } else if (D.generated) {
    const dm = document.createElement('div'); dm.className = 'bb-demo bb-live';
    const off = D.leagues.filter(l => l.nodata).map(l => l.name);
    dm.innerHTML = `<div class="bb-wrap"><b>ДАННЫЕ</b><span>Обновлено ${esc(D.generated)} · источники: ${D.leagues.filter(l => !l.nodata).map(l => esc(l.name) + ' — ' + esc(l.source)).join(', ')}${off.length ? ' · <b style="background:#c62828">нет данных</b> ' + off.map(esc).join(', ') + ' — источник не ответил' : ''}. Проценты — расчёт по рейтингам клубов${D.odds ? ', кэфы — медиана букмекеров' : ', кэфов пока нет'}.</span></div>`;
    hd.after(dm);
  }
  const ft = document.createElement('footer'); ft.className = 'bb-foot';
  ft.innerHTML = `<div class="bb-wrap"><span class="s18">18+</span><span>Прогнозы не гарантируют результат. JarvisBet · баскетбол — черновик.</span><a href="/draft/basketball/README.md">Формат данных</a><a href="/">Главная сайта</a></div>`;
  document.body.append(ft);
}

/* ---- карточка матча (светлая секция) ---- */
function matchCard(g) {
  const pk = pick(g), m = g.model;
  return `<a class="bb-mc" href="match.html?id=${g.id}" data-lg="${g.league}">
<div class="bb-mc-h"><div class="bb-mc-t"><b>${g.time}</b><small>${isNight(g.time) ? 'ночь, МСК' : 'МСК'}</small></div>
<div>${lgTag(g.league)}${teamSpan(g.home, 30)}${teamSpan(g.away, 30)}</div></div>
<div class="bb-mc-m">${em(pk.fid, 30)}<div><small>Расчёт модели · ${pk.p}%</small><b>${esc(pk.txt)}</b></div>${pk.k ? `<span class="k">${fmtK(pk.k)}</span>` : ''}</div>
<div class="bb-mc-s"><span>Тотал <b>${String(m.total.line).replace('.', ',')}</b> · больше ${m.total.over}%</span><span>Ожид. счёт <b>${m.exp[0]}:${m.exp[1]}</b></span></div></a>`;
}

/* ---- большая карточка «матч дня» ---- */
function featCard(g, dark = true) {
  const m = g.model, h = T[g.home], a = T[g.away], st = [teamStats(g.home), teamStats(g.away)];
  const fp = m.spread.team === 'home' ? g.home : g.away;
  return `<div class="bb-feat" style="--c1:${h.c1};--c2:${a.c1}">
<div class="bb-feat-top">${lgTag(g.league)}<span class="sp">${dRel(g.date)} · ${g.time} МСК</span></div>
<div class="bb-feat-m"><span class="ems">${em(g.home, 84)}${em(g.away, 84)}</span><h3>${esc(h.short)} —<br>${esc(a.short)}</h3><div class="t">${g.time}<small>${dRel(g.date)}, МСК</small></div></div>
<div class="bb-lab">Расчёт модели · победа с учётом овертайма</div>
<div class="bb-bar"><div style="width:${m.p1}%;background:${h.c1 === '#ffffff' ? '#333' : h.c1}">${m.p1}%</div><div style="width:${m.p2}%;background:${a.c1 === '#ffffff' ? '#333' : a.c1}">${m.p2}%</div></div>
<div class="bb-bar-l"><span>${esc(h.short)}</span><span>${esc(a.short)}</span></div>
<div class="bb-lines">
<div class="bb-line"><small>Ожидаемый счёт</small><b>${m.exp[0]}:${m.exp[1]}</b><span>сумма ≈ ${m.exp[0] + m.exp[1]}</span></div>
<div class="bb-line"><small>Тотал</small><b>${String(m.total.line).replace('.', ',')}</b><span>больше — ${m.total.over}%</span></div>
<div class="bb-line"><small>Фора</small><b>${fmtL(m.spread.line)}</b><span>${esc(T[fp].short)} · ${m.spread.cover}%</span></div></div>
<div class="bb-note">${esc(h.short)} дома ${st[0].hw}–${st[0].hl}, ${esc(a.short)} в гостях ${st[1].aw}–${st[1].al}. В среднем их матчи набирают ${Math.round((st[0].avgTot + st[1].avgTot) / 2)} очков.</div>
<p style="margin:20px 0 0"><a class="bb-btn" href="match.html?id=${g.id}">Читать разбор →</a></p></div>`;
}

/* ======================= страницы ======================= */
const P = {};

P.home = () => {
  const today = upcoming.filter(g => g.date === TODAY);
  const list = today.length ? today : upcoming.filter(g => g.date === upcoming[0].date);
  const eq = list.slice().sort((a, b) => Math.abs(a.model.p1 - 50) - Math.abs(b.model.p1 - 50))[0];
  const hi = list.slice().sort((a, b) => (b.model.exp[0] + b.model.exp[1]) / (L[b.league].id === 'nba' ? 1 : 1) - (a.model.exp[0] + a.model.exp[1]))[0];
  const feat = list.find(g => g.league !== 'nba' && !isNight(g.time)) || list[0];
  const byL = {}; list.forEach(g => byL[g.league] = (byL[g.league] || 0) + 1);
  const first = list.slice().sort((a, b) => a.time.localeCompare(b.time))[0];
  const evening = list.filter(g => !isNight(g.time)).sort((a, b) => a.time.localeCompare(b.time))[0];
  const main = $('#main');
  main.innerHTML = `
<section class="bb-hero"><div class="bb-wrap">
 <div class="bb-kick">${dLong(TODAY)}</div>
 <h1 class="bb-h1">Баскетбол сегодня</h1>
 <div class="bb-hgrid"><div>
  <p class="bb-lead">Сегодня <b style="color:#fff">${list.length} матчей</b>: ${Object.keys(byL).map(k => LSHORT[k] + ' — ' + byL[k]).join(', ')}. ${evening ? `Вечером первый матч в <b style="color:#fff">${evening.time} МСК</b>, ночью — НБА.` : ''}</p>
  <div class="bb-counts"><div class="bb-count"><b>${list.length}</b><small>матчей сегодня</small></div><div class="bb-count"><b>${(evening || first).time}</b><small>первый матч, МСК</small></div><div class="bb-count"><b>${Object.keys(byL).length}</b><small>лиги в работе</small></div></div>
  <div class="bb-lab">Главное за день</div>
  <a class="bb-pick" href="match.html?id=${eq.id}"><span class="ems">${em(eq.home, 44)}${em(eq.away, 44)}</span><div><small>Самый равный матч</small><b>${esc(T[eq.home].short)} — ${esc(T[eq.away].short)}</b><p>${eq.model.p1}% на ${eq.model.p2}% по расчёту модели · ${LSHORT[eq.league]}, ${eq.time}</p></div><span class="go">→</span></a>
  <a class="bb-pick" href="match.html?id=${hi.id}"><span class="ems">${em(hi.home, 44)}${em(hi.away, 44)}</span><div><small>Больше всего очков</small><b>${esc(T[hi.home].short)} — ${esc(T[hi.away].short)}</b><p>≈ ${hi.model.exp[0] + hi.model.exp[1]} очков по расчёту модели · тотал ${String(hi.model.total.line).replace('.', ',')}</p></div><span class="go">→</span></a>
 </div><div>${featCard(feat)}</div></div>
</div></section>

<section class="bb-sec li" id="today"><div class="bb-wrap">
 <div class="bb-kick">Матчи и расчёт модели</div><h2 class="bb-h2">Сегодня на паркете</h2>
 <div class="bb-chips" id="chips"></div><div id="days"></div>
</div></section>

<section class="bb-sec bb-dark"><div class="bb-wrap">
 <div class="bb-kick">Лиги</div><h2 class="bb-h2">Три лиги — одна модель</h2>
 <div class="bb-lgs">${D.leagues.map(l => { const st = standings(l.id)[0], la = leagueAvg(l.id); return `<a class="bb-lgc" href="league.html?l=${l.id}" style="--c:${l.color}">${lgi(l.id)}<h3>${esc(l.name)}</h3><p>Сезон ${l.season} · ${D.teams.filter(t => t.league === l.id).length} клубов · ${la.n} матчей сыграно · средний тотал ${Math.round(la.tot)}</p>
 <div class="ldr">${em(st.id, 44)}<div><small>Лидер</small><b>${esc(T[st.id].short)}</b> <span style="color:var(--ink2)">${rec(st)}</span></div><span class="go">→</span></div></a>`; }).join('')}</div>
</div></section>

<section class="bb-sec li"><div class="bb-wrap">
 <div class="bb-kick">Честная статистика</div><h2 class="bb-h2">Итоги прогнозов</h2>
 <div class="bb-empty"><b>По баскетболу прогнозов ещё не было</b><p>Как только в канале выйдет первый баскетбольный прогноз, он попадёт в общую статистику сайта (results.html) с фильтром «Баскетбол»: процент зашедших, итог в единицах, по лигам. Выдумывать цифры заранее не будем.</p>
 <p style="margin-top:16px"><a class="bb-btn" href="stats.html" style="background:#111;color:#fff">Как будет выглядеть статистика →</a></p></div>
</div></section>`;
  // фильтр по лигам + дни
  const all = upcoming.filter(g => dayDiff(g.date) <= 1);
  const counts = {}; all.forEach(g => counts[g.league] = (counts[g.league] || 0) + 1);
  const chips = $('#chips'); let cur = 'all';
  const draw = () => {
    chips.innerHTML = `<button class="bb-chip ${cur === 'all' ? 'on' : ''}" data-l="all">Все <i>${all.length}</i></button>` + D.leagues.map(l => `<button class="bb-chip ${cur === l.id ? 'on' : ''}" data-l="${l.id}">${lgi(l.id)}${LSHORT[l.id]} <i>${counts[l.id] || 0}</i></button>`).join('');
    const gs = all.filter(g => cur === 'all' || g.league === cur), days = [...new Set(gs.map(g => g.date))];
    $('#days').innerHTML = days.map(d => `<div class="bb-day">${WD[dObj(d).getDay()]}, ${dLong(d)} · ${dRel(d)}</div><div class="bb-grid">${gs.filter(g => g.date === d).map(matchCard).join('')}</div>`).join('') || '<div class="bb-empty"><b>Матчей нет</b></div>';
  };
  chips.onclick = e => { const b = e.target.closest('[data-l]'); if (b) { cur = b.dataset.l; draw(); } };
  draw();
};

function tableHTML(rows, title, lg) {
  const po = lg === 'nba' ? 6 : lg === 'vtb' ? 8 : 6, pi = lg === 'nba' ? 10 : lg === 'el' ? 10 : 0;
  return `<div class="bb-tw">${title ? `<h4>${title}</h4>` : ''}<table class="bb-t"><thead><tr><th>#</th><th>Клуб</th><th>И</th><th>В</th><th>П</th><th>%</th><th>Набир.</th><th>Пропуск.</th><th>+/−</th><th>Серия</th><th>Форма</th></tr></thead><tbody>
${rows.map((s, i) => `<tr class="${i < po ? 'po' : i < pi ? 'pi' : ''}${i === (pi || po) - 1 ? ' cut' : ''}"><td>${i + 1}</td><td>${teamLink(s.id, 26)}</td><td>${s.gp}</td><td><b>${s.w}</b></td><td>${s.l}</td><td><b>${f1(s.pct * 100)}</b></td><td>${f1(s.ppg)}</td><td>${f1(s.oppg)}</td><td style="color:${s.diff >= 0 ? '#15803d' : '#b91c1c'}">${s.diff > 0 ? '+' : ''}${s.diff}</td><td>${s.streak}</td><td>${formDots(s.form)}</td></tr>`).join('')}
</tbody></table></div>`;
}
function legend(lg) {
  return `<div class="bb-leg">${lg === 'nba' ? '<span>1–6 — плей-офф</span><span class="pi">7–10 — плей-ин</span>' : lg === 'vtb' ? '<span>1–8 — плей-офф</span>' : '<span>1–6 — плей-офф</span><span class="pi">7–10 — плей-ин</span>'}</div>`;
}
function resRow(g, forTeam) {
  const x = forTeam ? side(g, forTeam) : null;
  return `<a class="bb-r" href="match.html?id=${g.id}"><span class="d">${dShort(g.date)}</span>${teamSpan(g.home, 26, 'short', 'h')}<span class="sc">${g.score[0]} : ${g.score[1]}${g.ot ? '<small style="font:600 11px var(--text);color:#888"> ОТ</small>' : ''}</span>${teamSpan(g.away, 26)}${x ? `<span class="tag ${x.win ? 'w' : ''}">${x.win ? 'В' : 'П'}</span>` : `<span class="tot">тотал ${g.score[0] + g.score[1]}</span>`}</a>`;
}

P.league = () => {
  const lg = L[q.get('l')] ? q.get('l') : 'nba', l = L[lg], la = leagueAvg(lg);
  document.title = `${l.name}: таблица, матчи, статистика — баскетбол · JarvisBet`;
  shellActive = lg;
  const all = standings(lg), ld = all[0];
  const best = (f, r) => all.slice().sort(f)[0];
  const off = best((a, b) => b.ppg - a.ppg), def = best((a, b) => a.oppg - b.oppg), hot = best((a, b) => b.streakN - a.streakN), tot = best((a, b) => b.avgTot - a.avgTot);
  const up = upcoming.filter(g => g.league === lg).slice(0, 6);
  const last = finals.filter(g => g.league === lg).slice(-8).reverse();
  $('#main').innerHTML = `
<section class="bb-phero" style="--c:${l.color}"><div class="bb-wrap">
 <a class="bb-crumb" href="index.html">← Баскетбол</a>
 <div class="bb-sw">${D.leagues.map(x => `<a href="league.html?l=${x.id}" class="${x.id === lg ? 'on' : ''}">${lgi(x.id)}${LSHORT[x.id]}</a>`).join('')}</div>
 <div class="bb-ph-m">${lgi(lg)}<div><small>${esc(l.full)} · сезон ${l.season}</small><h1>${esc(l.name)}</h1></div></div>
 <div class="bb-stats"><div class="bb-stat"><b>${all.length}</b><small>клубов в лиге</small></div><div class="bb-stat"><b>${la.n}</b><small>матчей сыграно</small></div><div class="bb-stat"><b>${Math.round(la.tot)}</b><small>очков за матч в среднем</small></div><div class="bb-stat"><b>${pct(la.ot, la.n)}%</b><small>матчей с овертаймом</small></div></div>
</div></section>
<section class="bb-sec li"><div class="bb-wrap">
 <div class="bb-kick">Турнирная таблица</div><h2 class="bb-h2">Лидер — ${esc(T[ld.id].short)}</h2>
 ${l.conf ? `<div class="bb-tabs" id="tabs"><button class="on" data-v="conf">По конференциям</button><button data-v="all">Вся лига</button></div>` : ''}
 <div id="tbl"></div>${legend(lg)}
 <div class="bb-mt"><div class="bb-kick">Лидеры сезона</div><h2 class="bb-h2" style="font-size:clamp(32px,3.6vw,56px)">Кто выделяется</h2>
 <div class="bb-cards">
  <div class="bb-card"><small>Лучшая атака</small><b class="big">${f1(off.ppg)}</b>${teamLink(off.id, 30)}<p>очков за матч</p></div>
  <div class="bb-card"><small>Лучшая защита</small><b class="big">${f1(def.oppg)}</b>${teamLink(def.id, 30)}<p>пропускает за матч</p></div>
  <div class="bb-card"><small>Самые результативные матчи</small><b class="big">${f1(tot.avgTot)}</b>${teamLink(tot.id, 30)}<p>средний тотал в матчах клуба</p></div>
  <div class="bb-card"><small>Лучшая серия</small><b class="big">${hot.streak}</b>${teamLink(hot.id, 30)}<p>${hot.streakN > 0 ? 'побед подряд' : 'серия'}</p></div>
 </div></div>
 <div class="bb-mt bb-2"><div><div class="bb-kick">Ближайшие матчи</div><h3 class="bb-h3" style="margin-top:14px">С расчётом модели</h3><div class="bb-grid" style="grid-template-columns:1fr">${up.map(matchCard).join('') || '<div class="bb-empty"><b>Матчей нет</b></div>'}</div></div>
 <div><div class="bb-kick">Последние результаты</div><h3 class="bb-h3" style="margin-top:14px">Счёт и тотал</h3><div class="bb-res">${last.map(g => resRow(g)).join('')}</div></div></div>
</div></section>`;
  const tbl = $('#tbl');
  const draw = v => { tbl.innerHTML = v === 'conf' ? `<div class="bb-tables">${tableHTML(standings(lg, 'E'), 'Восток', lg)}${tableHTML(standings(lg, 'W'), 'Запад', lg)}</div>` : tableHTML(all, '', lg); };
  draw(l.conf ? 'conf' : 'all');
  const tabs = $('#tabs'); if (tabs) tabs.onclick = e => { const b = e.target.closest('button'); if (!b) return; tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.v); };
};

P.team = () => {
  const id = T[q.get('t')] ? q.get('t') : (upcoming.find(g => g.league !== 'nba') || upcoming[0]).home, t = T[id], s = teamStats(id), l = L[t.league], la = leagueAvg(t.league);
  shellActive = t.league;
  document.title = `${t.name}: форма, статистика, матчи — баскетбол · JarvisBet`;
  const gs = teamGames(id), last10 = gs.slice(-10), l10 = last10.map(g => side(g, id));
  const w5 = l10.slice(-5).filter(x => x.win).length;
  const overAvg = last10.filter(g => g.score[0] + g.score[1] > la.tot).length;
  const c = t.c1 === '#ffffff' || t.c1 === '#111111' ? (t.c2 === '#ffffff' ? '#777' : t.c2) : t.c1;
  const up = upcoming.filter(g => g.home === id || g.away === id).slice(0, 3);
  const q4 = ['1-я', '2-я', '3-я', '4-я'];
  $('#main').innerHTML = `
<section class="bb-phero" style="--c:${c}"><div class="bb-wrap">
 <a class="bb-crumb" href="league.html?l=${t.league}">← ${esc(l.name)} · таблица</a>
 <div class="bb-ph-m">${em(id, 120)}<div><small>${esc(l.name)}${t.conf ? ' · ' + confName(t.conf) : ''} · ${place(id)}-е место</small><h1>${esc(t.name)}</h1></div></div>
 <div class="bb-stats"><div class="bb-stat"><b>${rec(s)}</b><small>победы – поражения</small></div><div class="bb-stat"><b>${f1(s.ppg)}</b><small>набирает за матч</small></div><div class="bb-stat"><b>${f1(s.oppg)}</b><small>пропускает за матч</small></div><div class="bb-stat"><b>${s.hw}–${s.hl} / ${s.aw}–${s.al}</b><small>дома / в гостях</small></div></div>
</div></section>
<section class="bb-sec li"><div class="bb-wrap">
 <div class="bb-kick">Форма</div><h2 class="bb-h2">Последние 10 матчей</h2>
 <div class="bb-strip">${last10.map((g, i) => { const x = l10[i]; return `<a class="bb-sq" href="match.html?id=${g.id}"><span class="r ${x.win ? 'w' : ''}">${x.win ? 'В' : 'П'}</span>${em(x.opp, 34)}<b>${x.pf}:${x.pa}</b><small>${x.home ? 'дома' : 'в гостях'} · ${dShort(g.date)}</small></a>`; }).join('')}</div>
 <div class="bb-mt"><div class="bb-kick">Тренды</div><h2 class="bb-h2" style="font-size:clamp(32px,3.6vw,56px)">Что повторяется</h2>
 <div class="bb-cards">
  <div class="bb-card"><small>Победы</small><b class="big">${w5} из 5</b><p>последних матчей — ${w5 >= 4 ? 'горячая серия' : w5 <= 1 ? 'спад' : 'ровно'}</p></div>
  <div class="bb-card"><small>Тотал выше среднего по лиге (${Math.round(la.tot)})</small><b class="big">${overAvg} из ${last10.length}</b><p>последних матчей</p></div>
  <div class="bb-card"><small>Средний тотал матчей клуба</small><b class="big">${f1(s.avgTot)}</b><p>в лиге — ${f1(la.tot)}</p></div>
  <div class="bb-card"><small>Овертаймы</small><b class="big">${s.ot}</b><p>из ${s.gp} матчей сезона</p></div>
 </div></div>
 <div class="bb-mt"><div class="bb-kick">По четвертям</div><h2 class="bb-h2" style="font-size:clamp(32px,3.6vw,56px)">Когда набирает и пропускает</h2>
 <div class="bb-q">${s.q.map((v, i) => `<div><small>${q4[i]} четверть</small><p>${em(id, 22)}набирает<span>${f1(v[0])}</span></p><p style="color:#888">пропускает<span>${f1(v[1])}</span></p></div>`).join('')}</div></div>
 <div class="bb-mt bb-2"><div><div class="bb-kick">Следующие матчи</div><h3 class="bb-h3" style="margin-top:14px">С расчётом модели</h3><div class="bb-grid" style="grid-template-columns:1fr">${up.map(matchCard).join('') || '<div class="bb-empty"><b>В ближайшие дни матчей нет</b></div>'}</div></div>
 <div><div class="bb-kick">Результаты</div><h3 class="bb-h3" style="margin-top:14px">Сезон ${l.season}</h3><div class="bb-res">${gs.slice(-8).reverse().map(g => resRow(g, id)).join('')}</div></div></div>
 <div class="bb-mt bb-empty"><b>Состав и игроки</b><p>Блок с игроками (очки, подборы, передачи, травмы) появится, когда в данных бота будет статистика игроков. Сейчас её нет — оставили место.</p></div>
</div></section>`;
};

P.match = () => {
  const g = G[q.get('id')] || upcoming[0], h = T[g.home], a = T[g.away], l = L[g.league];
  shellActive = g.league;
  document.title = `${h.short} — ${a.short}: прогноз и разбор — ${l.name} · JarvisBet`;
  const sh = teamStats(g.home), sa = teamStats(g.away), m = g.model, fin = g.status === 'final';
  const h2h = finals.filter(x => (x.home === g.home && x.away === g.away) || (x.home === g.away && x.away === g.home)).filter(x => x.id !== g.id);
  const col = t => t.c1 === '#ffffff' ? (t.c2 === '#ffffff' ? '#444' : t.c2) : t.c1;
  const cmpRow = (n, x, y, fx = f1, lowBetter) => { const mx = Math.max(x, y) || 1; const bx = lowBetter ? x <= y : x >= y; return `<div class="bb-cmp-r"><span class="v" style="${bx ? 'font-weight:800' : 'color:#999'}">${fx(x)}</span><span class="b l"><i style="width:${x / mx * 100}%;--x:${col(h)}"></i></span><span class="n">${n}</span><span class="b"><i style="width:${y / mx * 100}%;--x:${col(a)}"></i></span><span class="v" style="${!bx ? 'font-weight:800' : 'color:#999'}">${fx(y)}</span></div>`; };
  const pk = fin ? null : pick(g);
  const verdict = fin ? '' : `${esc(T[pk.fid].short)} — ${pk.note} (${pk.p}%). Модель ждёт около ${m.exp[0] + m.exp[1]} очков на двоих при линии ${String(m.total.line).replace('.', ',')}${Math.abs(m.total.over - 50) >= 6 ? ` — ${m.total.over > 50 ? 'больше' : 'меньше'} выглядит интереснее` : ' — тотал без явного перекоса'}.`;
  $('#main').innerHTML = `
<section class="bb-phero" style="--c:${col(h)}"><div class="bb-wrap">
 <a class="bb-crumb" href="league.html?l=${g.league}">← ${esc(l.name)}</a>
 <div class="bb-ph-m" style="flex-wrap:wrap">${em(g.home, 110)}${em(g.away, 110)}<div><small>${esc(l.name)} · ${dRel(g.date)}, ${g.time} МСК</small><h1 style="font-size:clamp(44px,6vw,96px)">${esc(h.short)} — ${esc(a.short)}</h1></div></div>
 ${fin ? `<div class="bb-stats"><div class="bb-stat"><b>${g.score[0]} : ${g.score[1]}</b><small>итог${g.ot ? ' (ОТ)' : ''}</small></div>${(g.quarters || [[]])[0].map((v, i) => i < 3 ? `<div class="bb-stat"><b>${v}:${g.quarters[1][i]}</b><small>${i + 1}-я четверть</small></div>` : '').join('')}</div>` : ''}
</div></section>
<section class="bb-sec li"><div class="bb-wrap">
 ${fin ? '' : `<div class="bb-2"><div>
  <div class="bb-kick">Расчёт модели</div><h2 class="bb-h2" style="font-size:clamp(34px,4vw,64px)">${esc(pk.txt)}</h2>
  <div class="bb-lab">Победа с учётом овертайма</div>
  <div class="bb-bar"><div style="width:${m.p1}%;background:${col(h)}">${m.p1}%</div><div style="width:${m.p2}%;background:${col(a)}">${m.p2}%</div></div>
  <div class="bb-bar-l">${teamSpan(g.home, 20)}${teamSpan(g.away, 20)}</div>
  <div class="bb-lines"><div class="bb-line"><small>Ожидаемый счёт</small><b>${m.exp[0]}:${m.exp[1]}</b><span>сумма ≈ ${m.exp[0] + m.exp[1]}</span></div><div class="bb-line"><small>Тотал ${String(m.total.line).replace('.', ',')}</small><b>${m.total.over}% / ${100 - m.total.over}%</b><span>больше / меньше</span></div><div class="bb-line"><small>Фора ${fmtL(m.spread.line)}</small><b>${m.spread.cover}%</b><span>${esc(T[m.spread.team === 'home' ? g.home : g.away].short)} закроет</span></div></div>
  <div class="bb-note">${verdict}</div>
 </div><div>
  <div class="bb-kick">Линия</div><h3 class="bb-h3" style="margin-top:14px">Кэфы и оценка модели</h3>
  <div class="bb-cmp">${[['Победа ' + h.short, m.odds && m.odds.p1, m.p1, g.home], ['Победа ' + a.short, m.odds && m.odds.p2, m.p2, g.away]].map(r => `<div class="bb-cmp-r" style="grid-template-columns:1fr 80px 80px"><span class="bb-team">${em(r[3], 26)}<span>${esc(r[0])}</span></span><span class="v" style="text-align:right">${fmtK(r[1])}</span><span class="v" style="text-align:right;color:#888">${r[2]}%</span></div>`).join('')}</div>
  <p style="font-size:14px;color:#777">Кэфы в демо — пример. В рабочей версии — линия букмекера на момент публикации, как в хоккее и футболе.</p>
 </div></div>`}
 <div class="bb-mt"><div class="bb-kick">Сравнение</div><h2 class="bb-h2" style="font-size:clamp(32px,3.6vw,56px)">Сезон в цифрах</h2>
 <div class="bb-cmp"><div class="bb-cmp-h">${teamLink(g.home, 34, 'name')}${teamLink(g.away, 34, 'name')}</div>
  ${cmpRow('Победы, %', sh.pct * 100, sa.pct * 100, x => Math.round(x) + '%')}
  ${cmpRow('Набирает', sh.ppg, sa.ppg)}
  ${cmpRow('Пропускает', sh.oppg, sa.oppg, f1, true)}
  ${cmpRow('Тотал матчей', sh.avgTot, sa.avgTot)}
  ${cmpRow(fin ? 'Дома / в гостях, побед' : 'Дома / в гостях, побед', sh.hw, sa.aw, x => x)}
  <div class="bb-cmp-r"><span>${formDots(sh.form)}</span><span></span><span class="n">Форма, 5 матчей</span><span></span><span style="text-align:right">${formDots(sa.form)}</span></div>
 </div></div>
 <div class="bb-mt"><div class="bb-kick">По четвертям</div><h2 class="bb-h2" style="font-size:clamp(32px,3.6vw,56px)">Средние очки по четвертям</h2>
 <div class="bb-q">${[0, 1, 2, 3].map(i => `<div><small>${i + 1}-я четверть</small><p>${em(g.home, 22)}${esc(h.short)}<span>${f1(sh.q[i][0])}</span></p><p>${em(g.away, 22)}${esc(a.short)}<span>${f1(sa.q[i][0])}</span></p></div>`).join('')}</div></div>
 <div class="bb-mt bb-2"><div><div class="bb-kick">Личные встречи</div><h3 class="bb-h3" style="margin-top:14px">В этом сезоне</h3><div class="bb-res">${h2h.slice(-5).reverse().map(x => resRow(x)).join('') || '<div class="bb-empty"><b>Ещё не встречались</b><p>В этом сезоне команды не играли друг с другом.</p></div>'}</div></div>
 <div><div class="bb-kick">Последние матчи</div><h3 class="bb-h3" style="margin-top:14px">${teamSpan(g.home, 26)}</h3><div class="bb-res">${teamGames(g.home).slice(-3).reverse().map(x => resRow(x, g.home)).join('')}</div>
 <h3 class="bb-h3" style="margin-top:24px">${teamSpan(g.away, 26)}</h3><div class="bb-res">${teamGames(g.away).slice(-3).reverse().map(x => resRow(x, g.away)).join('')}</div></div></div>
</div></section>`;
};

P.stats = () => {
  $('#main').innerHTML = `
<section class="bb-phero"><div class="bb-wrap"><a class="bb-crumb" href="index.html">← Баскетбол</a>
 <div class="bb-ph-m"><div><small>Честная статистика · баскетбол</small><h1>Итоги прогнозов</h1></div></div>
 <div class="bb-stats"><div class="bb-stat"><b>0</b><small>прогнозов по баскетболу</small></div><div class="bb-stat"><b>—</b><small>% зашедших</small></div><div class="bb-stat"><b>—</b><small>итог, единиц</small></div><div class="bb-stat"><b>—</b><small>средний кэф</small></div></div>
</div></section>
<section class="bb-sec li"><div class="bb-wrap">
 <div class="bb-empty"><b>Здесь пока пусто — и это честно</b><p>Это настоящие данные: в data/results.json нет ни одного баскетбольного прогноза. Страница использует тот же шаблон, что и общая статистика сайта (results.html, skin/stats5.js): как только бот начнёт писать прогнозы с видом спорта «basketball», здесь появятся график банка, разбивка по лигам (НБА, Лига ВТБ, Евролига), ординары и экспрессы.</p></div>
 <div class="bb-mt bb-cards">${D.leagues.map(l => `<div class="bb-card"><small>${lgi(l.id)} ${esc(l.name)}</small><b class="big" style="color:#bbb">0</b><p>прогнозов · статистика начнётся с первого</p></div>`).join('')}<div class="bb-card"><small>Экспрессы</small><b class="big" style="color:#bbb">0</b><p>с баскетбольными событиями</p></div></div>
</div></section>`;
};

let shellActive = null;
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  (P[page] || P.home)();
  shell(page === 'home' ? 'home' : page === 'stats' ? 'stats' : shellActive);
});
})();
