/* Вкладки матча: сохраняем исходный порядок блоков и ссылки на конкретные разделы. */
(() => {
  'use strict';
  const main = document.querySelector('main');
  const hero = main?.querySelector(':scope > .mx-hero');
  if (!hero) return;

  const rules = [
    ['overview', 'Обзор', /mx-model|mx-info|mt-pv|кратк(ий|ое) разбор|коротко о матче/i],
    ['analytics', 'Аналитика', /mq-rest|mq-hot|mt-form|форма|отдых|тренд|не сыграют/i],
    ['stats', 'Статистика матча', /mx-cmp|mq-ha|статистик|личные встречи|очные встречи|сравнение команд/i],
    ['lineups', 'Составы', /состав|звенья|вратар/i],
    ['odds', 'Коэффициенты', /коэффициент|кэфы|линия букмекеров/i],
    ['table', 'Таблица', /положение в таблице|турнирная таблица/i],
    ['day', 'Матчи дня', /другие матчи|матчи .* в этот день/i],
  ];
  const sectionKey = s => `${s.id} ${s.className} ${s.getAttribute('aria-labelledby') || ''} ${s.querySelector('h2,h3')?.textContent || ''}`;
  const anchorId = () => {
    try { return decodeURIComponent(location.hash.slice(1)); } catch (_) { return ''; }
  };

  function bind(nav, items, root) {
    nav.setAttribute('role', 'tablist');
    let active;
    const select = item => {
      active = item;
      for (const tab of items) {
        const on = tab === item;
        tab.control.setAttribute('aria-selected', String(on));
        tab.control.classList.toggle('j6-on', on);
        tab.control.tabIndex = on ? 0 : -1;
        tab.sections.forEach(section => { section.hidden = !on; });
      }
      const el = item.control;
      const b = el.getBoundingClientRect(), n = nav.getBoundingClientRect();
      if (b.left < n.left) nav.scrollLeft += b.left - n.left - 4;
      if (b.right > n.right) nav.scrollLeft += b.right - n.right + 4;
    };
    const syncHash = () => {
      const id = anchorId();
      const target = document.getElementById(id);
      const item = items.find(tab => tab.id === id || (target && tab.sections.some(s => s.contains(target))));
      select(item || items[0]);
    };
    items.forEach((item, index) => {
      const el = item.control;
      el.id = `jv-match-tab-${item.id}`;
      el.setAttribute('role', 'tab');
      const ids = item.sections.map((s, i) => {
        if (!s.id) s.id = `jv-match-panel-${item.id}-${i + 1}`;
        s.setAttribute('role', 'tabpanel');
        s.setAttribute('aria-labelledby', el.id);
        return s.id;
      });
      el.setAttribute('aria-controls', ids.join(' '));
      el.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (active === item) return;
        select(item);
        history.pushState(null, '', location.pathname + location.search + '#' + item.id);
        const box = nav.getBoundingClientRect();
        if (box.top < 0 || box.bottom >= innerHeight) nav.scrollIntoView({block: 'nearest'});
      });
      el.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const i = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
        items[i].control.focus({preventScroll: true});
        select(items[i]);
      });
    });
    root.classList.add('jv-match-sections');
    addEventListener('hashchange', syncHash);
    addEventListener('popstate', syncHash);
    syncHash();
    if (anchorId()) {
      const target = document.getElementById(anchorId());
      if (target && items.some(tab => tab.sections.some(s => s.contains(target)))) {
        requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
      }
    }
    return {
      add(item, section) {
        if (item.sections.includes(section)) return;
        section.id ||= 'jv-match-panel-' + item.id + '-' + (item.sections.length + 1);
        section.setAttribute('role', 'tabpanel');
        section.setAttribute('aria-labelledby', item.control.id);
        item.sections.push(section);
        item.control.setAttribute('aria-controls', item.sections.map(s => s.id).join(' '));
        section.hidden = active !== item;
        if (section.contains(document.getElementById(anchorId()))) select(item);
      },
    };
  }

  const style = document.createElement('style');
  style.textContent = `
    .jv-match-sections > [role=tabpanel][hidden]{display:none!important}
    .jv-match-sections > [role=tabpanel]{scroll-margin-top:135px}
    .mx-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:thin;padding:8px;margin:0 auto 14px;max-width:var(--wrap,1280px);background:#101112;border:1px solid #303235;border-radius:12px;position:sticky;top:64px;z-index:20}
    .mx-tab{flex:none;border:0;border-radius:9px;padding:12px 16px;background:transparent;color:#aeb4c2;font-family:inherit;font-size:15px;font-weight:700;line-height:1.2;cursor:pointer;white-space:nowrap}
    .mx-tab[aria-selected=true]{background:#29251b;color:#e3c36c}
    .mx-tab:focus-visible,.m6-tabs [role=tab]:focus-visible{outline:2px solid #e3c36c;outline-offset:-2px}
    @media(max-width:700px){.mx-tabs{top:52px;padding:5px;border-radius:9px}.mx-tab{padding:10px 12px;font-size:13px}}
  `;
  document.head.append(style);

  function init() {
    const v6 = main.querySelector('#m6');
    if (v6) {
      const nav = v6.querySelector('.m6-tabs'), root = v6.querySelector('#m6root');
      if (!nav || !root || nav.getAttribute('role') === 'tablist') return;
      const day = root.querySelector(':scope > section:last-child');
      if (day && !day.id) {
        day.id = 's-day';
        const link = document.createElement('a');
        link.href = '#s-day';
        link.textContent = 'Матчи дня';
        nav.append(link);
      }
      const items = [...nav.querySelectorAll('a[href^="#"]')].map(control => {
        const id = control.hash.slice(1);
        return {id, control, sections: [document.getElementById(id)].filter(Boolean)};
      }).filter(item => item.sections.length);
      bind(nav, items, root);
      return;
    }
    if (document.documentElement.classList.contains('mv6') || main.querySelector('.mx-tabs')) return;

    const nav = document.createElement('nav');
    nav.className = 'mx-tabs';
    nav.setAttribute('aria-label', 'Разделы страницы матча');
    const sections = [...main.querySelectorAll(':scope > .fc-sec:not(.mx-end)')];
    const groups = rules.map(([id, label, test]) => ({id, label, test, sections: []}));
    const groupOf = section => groups.find(group => group.test.test(sectionKey(section))) || groups[1];
    sections.forEach(section => groupOf(section).sections.push(section));
    const items = groups.filter(group => group.sections.length || group.id === 'stats');
    if (items.filter(group => group.sections.length).length < 2) return;
    items.forEach(item => {
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'mx-tab';
      control.textContent = item.label;
      control.hidden = !item.sections.length;
      item.control = control;
      nav.append(control);
    });
    hero.after(nav);
    const tabs = bind(nav, items, main);
    new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(section => {
      if (section.nodeType !== 1 || !section.matches('.mx-cmp')) return;
      const item = groups.find(group => group.id === 'stats');
      tabs.add(item, section);
      item.control.hidden = false;
    }))).observe(main, {childList: true});
  }
  addEventListener('jv-match-rendered', init);
  init();
})();
