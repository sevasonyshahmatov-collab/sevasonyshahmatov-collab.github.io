#!/usr/bin/env python3
"""SEO-досборка сайта после каждого обновления от бота.

Бот (jarvis-site-bot) перегенерирует страницы, robots.txt и sitemap.xml
несколько раз в день, поэтому SEO-правки внутри страниц он затирает.
Скрипт запускается после его коммитов (GitHub Actions, seo-sync.yml) и
приводит сайт к правилам из tools/seo-config.json:

  * robots.txt — закрыты служебные копии (dev/, new/, old/, proto/, draft/ …),
    Clean-param для Яндекса (служебные параметры не плодят дубли), Sitemap;
  * sitemap.xml — все страницы, которые можно индексировать, с lastmod
    (дата меняется только когда меняется сама страница, tools/seo-lastmod.json);
  * meta robots — служебным страницам всегда noindex; остальным noindex
    снимается только если в конфиге "index_open": true (решение владельца);
  * description и canonical — дописываются страницам, где их нет
    (клубы АХЛ, ВХЛ, Португалии и т. п.);
  * страницы клубов — статичный заголовок h1 и короткий текст в #hero,
    чтобы поисковик видел содержание без JavaScript (team.js потом
    заменяет блок своей разметкой, посетитель разницы не видит);
  * скорость — снимается preload картинок, которые на странице грузятся
    лениво (loading="lazy"): такой preload только отнимает канал у важного;
    маленькие эмблемы (до 64 px) берутся из assets/em/s/ и assets/fc/s/.

Запуск: python3 tools/seo_sync.py [--check] [--out DIR] [--only путь ...]
  --check  ничего не пишет, печатает сводку;
  --out    пишет изменённые файлы в DIR (для черновика), а не на место;
  --only   обработать только указанные страницы (для черновика).
"""
import datetime
import hashlib
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
CFG = json.load(open(P('tools', 'seo-config.json'), encoding='utf-8'))
SITE = CFG['site'].rstrip('/')
SERVICE_DIRS = set(CFG['service_dirs'])
SERVICE_FILES = set(CFG['service_files'])
SKIP_DIRS = set(CFG['skip_dirs'])
NOINDEX_EXTRA = set(CFG.get('noindex_pages', []))

RE_ROBOTS = re.compile(r'[ \t]*<meta\s+name=["\']robots["\']\s+content=["\'][^"\']*noindex[^"\']*["\']\s*/?>\n?', re.I)
RE_HEAD = re.compile(r'<head[^>]*>', re.I)
RE_TITLE = re.compile(r'<title>(.*?)</title>', re.S | re.I)
RE_DESC = re.compile(r'<meta\s+name=["\']description["\']', re.I)
RE_CANON = re.compile(r'<link\s+rel=["\']canonical["\']\s+href=["\']([^"\']+)["\']', re.I)
RE_H1 = re.compile(r'<h1[\s>]', re.I)
RE_EMBLEM = re.compile(r'<img\b[^>]*?\ssrc="([^"]*?)assets/(em|fc)/([a-z0-9_]+)\.webp"[^>]*>')
RE_EMPTY_HERO = re.compile(r'(<div class="wrap" id="hero">)(</div>)')


def rel_url(rel):
    """путь файла -> адрес на сайте"""
    rel = rel.replace(os.sep, '/')
    if rel == 'index.html':
        return SITE + '/'
    if rel.endswith('/index.html'):
        return SITE + '/' + rel[:-len('index.html')]
    return SITE + '/' + rel


def is_service(rel):
    rel = rel.replace(os.sep, '/')
    top = rel.split('/')[0]
    name = rel.split('/')[-1]
    return (top in SERVICE_DIRS or rel in SERVICE_FILES or rel in NOINDEX_EXTRA
            or name == 'club.html' or name.startswith('_'))


def pages():
    for dp, dn, fn in os.walk(ROOT):
        rd = os.path.relpath(dp, ROOT)
        top = rd.split(os.sep)[0]
        if rd != '.' and (top in SKIP_DIRS or top.startswith('.')):
            dn[:] = []
            continue
        dn.sort()
        for f in sorted(fn):
            if f.endswith('.html'):
                yield os.path.normpath(os.path.join(rd, f))


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s or ''))).strip()


def league_name(rel):
    """название лиги для страницы клуба: hockey/ahl/<клуб>/index.html → «АХЛ»"""
    rel = rel.replace(os.sep, '/')
    d = os.path.dirname(os.path.dirname(rel))
    if not d:
        return ''
    lg = CFG.get('leagues', {}).get(d)
    if lg:
        return lg['h1'].split(':')[0]
    idx = P(d, 'index.html')
    if not os.path.exists(idx):
        return ''
    m = RE_TITLE.search(open(idx, encoding='utf-8', errors='ignore').read(6000))
    return clean(m.group(1)).split(' — ')[0].split(':')[0].strip() if m else ''


def own_league(rel):
    """страница самой лиги: hockey/ahl/index.html → «АХЛ»"""
    rel = rel.replace(os.sep, '/')
    if not rel.endswith('/index.html'):
        return ''
    m = RE_TITLE.search(open(P(rel), encoding='utf-8', errors='ignore').read(6000))
    t = clean(m.group(1)) if m else ''
    return t.split(' — ')[0].strip() if ' — таблица' in t else ''


def make_desc(rel, title):
    t = re.sub(r'\s*[·|]\s*JARVIS\s*$', '', title).strip()
    name = t.split(' — ')[0].split(':')[0].strip()
    own = own_league(rel)
    if own:
        return (f'{own}: турнирная таблица, расписание и результаты матчей, клубы и статистика. '
                f'Прогнозы на матчи по модели JARVIS.')
    lg = league_name(rel)
    if lg and rel.replace(os.sep, '/').endswith('/index.html'):
        return (f'{name} ({lg}): расписание и результаты матчей, состав и статистика игроков, '
                f'форма команды. Прогнозы на матчи по модели JARVIS.')
    return f'{t}. Прогнозы на хоккей и футбол по собственной модели JARVIS: вероятности, форма, статистика.'


def process(rel, t, index_open):
    """возвращает (новый текст, список правок, индексируемая ли страница, canonical)"""
    fixes = []
    service = is_service(rel)
    head_end = t.lower().find('</head>')
    if head_end < 0:
        return t, fixes, False, None
    head = t[:head_end]

    # 0. метатеги подтверждения (Яндекс Вебмастер, Google) — бот их затирает, возвращаем
    for tag in CFG.get('head_meta', {}).get(rel.replace(os.sep, '/'), []):
        mname = re.search(r'name="([^"]+)"', tag).group(1)
        if not re.search(r'<meta\s+name=["\']' + re.escape(mname) + r'["\']', head, re.I):
            t = RE_HEAD.sub(lambda m: m.group(0) + '\n' + tag, t, count=1)
            fixes.append('verify+')
    head_end = t.lower().find('</head>')
    head = t[:head_end]

    # 0б. бренд «JarvisBet» в заголовке, метатегах и JSON-LD (бот пишет «JARVIS») + значок 120 px для Яндекса
    brand = CFG.get('brand')
    if brand and not service:
        def rb(x):
            x = re.sub(r'JARVIS[ _]?BET', brand, x)
            return re.sub(r'\bJARVIS\b', brand, x)
        h0 = head
        head = re.sub(r'<title>.*?</title>', lambda m: rb(m.group(0)), head, flags=re.S | re.I)
        head = re.sub(r'(<meta\s[^>]*content=")([^"]*)(")', lambda m: m.group(1) + rb(m.group(2)) + m.group(3), head)
        head = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', lambda m: m.group(1) + rb(m.group(2)) + m.group(3), head, flags=re.S)
        alt = CFG.get('brand_alt')
        if alt and '"alternateName"' not in head:
            head = head.replace('"@type":"WebSite","@id":"https://jarvisbet.ru/#site","name":"' + brand + '"',
                                '"@type":"WebSite","@id":"https://jarvisbet.ru/#site","name":"' + brand + '","alternateName":' + json.dumps(alt, ensure_ascii=False), 1)
        icon = CFG.get('icon_link')
        if icon and icon not in head and 'rel="icon"' in head:
            head = head.replace('<link rel="icon"', icon + '<link rel="icon"', 1)
        elif icon and 'rel="icon"' not in head:
            # страницы без значка (АХЛ, ВХЛ, Португалия): полный набор, как на остальных
            head += (icon + '<link rel="icon" href="/favicon.ico?v=4" sizes="48x48">'
                     '<link rel="icon" href="/icon-32.png?v=4" sizes="32x32" type="image/png">'
                     '<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=4" sizes="180x180">\n')
        if head != h0:
            t = head + t[head_end:]
            fixes.append('brand')
    head_end = t.lower().find('</head>')
    head = t[:head_end]

    # 1. meta robots
    has_noindex = bool(RE_ROBOTS.search(head))
    if service:
        if not has_noindex:
            t = RE_HEAD.sub(lambda m: m.group(0) + '\n<meta name="robots" content="noindex">', t, count=1)
            fixes.append('noindex+')
            has_noindex = True
    elif index_open and has_noindex:
        head2 = RE_ROBOTS.sub('', head)
        t = head2 + t[head_end:]
        fixes.append('noindex-')
        has_noindex = False
    head_end = t.lower().find('</head>')
    head = t[:head_end]

    if service:
        return t, fixes, False, None

    url = rel_url(rel)
    m = RE_TITLE.search(head)
    title = clean(m.group(1)) if m else ''

    # 2. canonical
    mc = RE_CANON.search(head)
    canon = mc.group(1) if mc else None
    if not canon:
        canon = url
        t = t[:head_end] + f'<link rel="canonical" href="{canon}">\n' + t[head_end:]
        fixes.append('canonical+')
        head_end = t.lower().find('</head>')

    # 3. description
    if title and not RE_DESC.search(t[:head_end]):
        d = html.escape(make_desc(rel, title), quote=True)
        t = t[:head_end] + f'<meta name="description" content="{d}">\n' + t[head_end:]
        fixes.append('description+')
        head_end = t.lower().find('</head>')

    # 4. клуб без h1: статичный заголовок в #hero (team.js его заменит)
    if not RE_H1.search(t) and RE_EMPTY_HERO.search(t) and title:
        name = re.sub(r'\s*[·|]\s*JARVIS\s*$', '', title).split(':')[0].split(' — ')[0].strip()
        mdesc = re.search(r'<meta\s+name=["\']description["\']\s+content=["\']([^"\']*)', t[:head_end], re.I)
        lead = html.unescape(mdesc.group(1)) if mdesc else ''
        block = (f'<header class="tmid tmseo"><h1 class="tmh1">{html.escape(name)}</h1>'
                 + (f'<p class="hero-lead">{html.escape(lead)}</p>' if lead else '') + '</header>')
        t = RE_EMPTY_HERO.sub(lambda m: m.group(1) + block + m.group(2), t, count=1)
        fixes.append('h1+')

    # 5. скорость: preload картинки, которая на странице лениво грузится
    for mp in list(re.finditer(r'<link rel="preload" as="image" href="([^"]+)"[^>]*>\n?', t[:head_end])):
        href = mp.group(1)
        lazy = re.search(r'<img[^>]+src="' + re.escape(href) + r'"[^>]*loading="lazy"', t)
        if lazy:
            t = t.replace(mp.group(0), '', 1)
            fixes.append('preload-')
            head_end = t.lower().find('</head>')

    # 6. скорость: маленькие эмблемы (до 64 px) — из папки s/ (128 px, ~6 КБ вместо ~30 КБ)
    def small(m):
        tag, pre, kind, name = m.group(0), m.group(1), m.group(2), m.group(3)
        w = re.search(r'\swidth="(\d+)"', tag)
        if not w or int(w.group(1)) > 64 or not os.path.exists(P('assets', kind, 's', name + '.webp')):
            return tag
        return tag.replace(f'{pre}assets/{kind}/{name}.webp', f'{pre}assets/{kind}/s/{name}.webp', 1)
    n0 = t
    t = RE_EMBLEM.sub(small, t)
    if t != n0:
        fixes.append('emblem-s')

    redirect = bool(re.search(r'http-equiv=["\']refresh', t[:head_end], re.I)) or ('location.replace(' in t and len(t) < 6000)
    indexable = not redirect and canon.rstrip('/') == url.rstrip('/')
    return t, fixes, indexable, canon


def lastmod_for(state, url, text, today):
    h = hashlib.sha1(re.sub(r'\?v=\d+', '', text).encode('utf-8', 'ignore')).hexdigest()[:16]
    old = state.get(url)
    if old and old[0] == h:
        return old[1]
    state[url] = [h, today]
    return today


def build_robots():
    lines = ['User-agent: *']
    for d in CFG['robots_disallow']:
        lines.append(f'Disallow: {d}')
    lines.append('Allow: /')
    if CFG.get('clean_param'):
        lines += ['', 'User-agent: Yandex']
        for d in CFG['robots_disallow']:
            lines.append(f'Disallow: {d}')
        lines.append('Allow: /')
        lines.append('Clean-param: ' + '&'.join(CFG['clean_param']))
    lines += ['', f'Sitemap: {SITE}/sitemap.xml', '']
    return '\n'.join(lines)


def build_sitemap(entries):
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url, lm in entries:
        out.append(f'<url><loc>{html.escape(url)}</loc><lastmod>{lm}</lastmod></url>')
    out.append('</urlset>')
    return '\n'.join(out) + '\n'


RE_CANON_JS = re.compile(r'<script>\(function\(\)\{try\{var q=new URLSearchParams\(location\.search\),s=\[\];\["lg"\].*?</script>', re.S)
CANON_JS_U = re.compile(r'var u="(https://jarvisbet\.ru/(?:hockey|football)/league\.html)"\+\(s\.length\?"\?"\+s\.join\("&"\):""\)')


def is_stub(t):
    return 'location.replace(' in t and 'league.html?lg=' in t and len(t) < 6000


def set_meta(t, attr, key, val):
    v = html.escape(val, quote=True)
    pat = re.compile(r'(<meta\s+' + attr + r'=["\']' + re.escape(key) + r'["\']\s+content=["\'])[^"\']*(["\'])', re.I)
    if pat.search(t):
        return pat.sub(lambda m: m.group(1) + v + m.group(2), t, count=1)
    i = t.lower().find('</head>')
    return t[:i] + f'<meta {attr}="{key}" content="{v}">\n' + t[i:]


def build_league(lg, info, tpl):
    """настоящая страница лиги по адресу /khl/ вместо редиректа на league.html?lg=khl"""
    t = RE_CANON_JS.sub('', tpl, count=1)
    url = f'{SITE}/{lg}/'
    title, desc = info['title'], info['desc']
    t = RE_TITLE.sub(lambda m: f'<title>{html.escape(title)}</title>', t, count=1)
    t = set_meta(t, 'name', 'description', desc)
    t = set_meta(t, 'property', 'og:title', title)
    t = set_meta(t, 'property', 'og:description', desc)
    t = set_meta(t, 'property', 'og:url', url)
    t = set_meta(t, 'name', 'twitter:title', title)
    t = set_meta(t, 'name', 'twitter:description', desc)
    t = re.sub(r'("@type":"WebPage","name":)"[^"]*"(,"description":)"[^"]*"',
               lambda m: m.group(1) + json.dumps(title, ensure_ascii=False) + m.group(2) + json.dumps(desc, ensure_ascii=False), t, count=1)
    i = t.lower().find('</head>')
    t = t[:i] + f'<link rel="canonical" href="{url}">\n' + t[i:]
    # скрипты лиги берут лигу из ?lg= — без параметра подставляем свою
    act = lg if info['tpl'].startswith('hockey/') else 'lg-' + lg
    shim = ('<script>(function(){var g=URLSearchParams.prototype.get;URLSearchParams.prototype.get=function(k){'
            'var v=g.call(this,k);return k==="lg"&&!v?"' + lg + '":v};window.JV_ACT="' + act + '"})()</script>')
    t = RE_HEAD.sub(lambda m: m.group(0) + shim, t, count=1)
    h1 = (f'<h1 class="lgseo">{html.escape(info["h1"])}</h1>'
          f'<p class="hero-lead">{html.escape(desc)}</p>')
    t = re.sub(r'(<div class="wrap" id="hero">)\s*(</div>)', lambda m: m.group(1) + h1 + m.group(2), t, count=1)
    return t


def fix_template_canonical(t, leagues):
    """league.html?lg=khl → canonical на /khl/"""
    known = '|'.join(sorted(leagues))
    return CANON_JS_U.sub(lambda m: ('var u=(s.length&&/^lg=(' + known + ')$/.test(s[0]))?"' + SITE +
                                      '/"+s[0].slice(3)+"/":"' + m.group(1) + '"+(s.length?"?"+s.join("&"):"")'), t, count=1)


def main(argv):
    check = '--check' in argv
    out_dir = argv[argv.index('--out') + 1] if '--out' in argv else None
    only = set()
    if '--only' in argv:
        only = {os.path.normpath(a) for a in argv[argv.index('--only') + 1:] if not a.startswith('--')}
    index_open = bool(CFG.get('index_open'))
    today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3))).date().isoformat()
    st_path = P('tools', 'seo-lastmod.json')
    state = json.load(open(st_path)) if os.path.exists(st_path) else {}

    stats = {}
    changed = []
    entries = {}
    leagues = CFG.get('leagues', {})
    built = {}
    for lg, info in leagues.items():
        stub = P(lg, 'index.html')
        tpl = P(info['tpl'])
        if os.path.exists(stub) and os.path.exists(tpl) and (is_stub(open(stub, encoding='utf-8').read()) or 'class="lgseo"' in open(stub, encoding='utf-8').read()):
            built[os.path.join(lg, 'index.html')] = build_league(lg, info, open(tpl, encoding='utf-8').read())
            stats['league+'] = stats.get('league+', 0) + 1
    for rel in pages():
        if only and rel not in only:
            continue
        src = P(rel)
        t = open(src, encoding='utf-8', errors='ignore', newline='').read()
        base_t = built.get(rel, t)
        if rel.replace(os.sep, '/') in {i['tpl'] for i in leagues.values()}:
            base_t = fix_template_canonical(base_t, leagues)
        nt, fixes, indexable, canon = process(rel, base_t, index_open)
        for f in fixes:
            stats[f] = stats.get(f, 0) + 1
        if indexable:
            entries[canon] = lastmod_for(state, canon, nt, today)
        if nt != t:
            changed.append(rel)
            if not check:
                dst = os.path.join(out_dir, rel) if out_dir else src
                os.makedirs(os.path.dirname(dst) or '.', exist_ok=True)
                with open(dst, 'w', encoding='utf-8', newline='') as fh:
                    fh.write(nt)

    def order(u):
        p = u[len(SITE):]
        return (p.count('/') if p != '/' else 0, p)
    sm = build_sitemap([(u, entries[u]) for u in sorted(entries, key=order)])
    rb = build_robots()
    print(f'страниц изменено: {len(changed)}; правки: {stats}; в sitemap: {len(entries)}; index_open={index_open}')
    if check:
        return
    base = out_dir or ROOT
    if not only:
        open(os.path.join(base, 'sitemap.xml'), 'w', encoding='utf-8').write(sm)
        open(os.path.join(base, 'robots.txt'), 'w', encoding='utf-8').write(rb)
        if not out_dir:
            # чистим старые адреса, которых больше нет
            state = {k: v for k, v in state.items() if k in entries}
            json.dump(state, open(st_path, 'w'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)


if __name__ == '__main__':
    main(sys.argv[1:])
