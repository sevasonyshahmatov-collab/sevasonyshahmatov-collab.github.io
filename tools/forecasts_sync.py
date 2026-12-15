#!/usr/bin/env python3
"""Прогнозы из Telegram-канала @jarvibet → data/forecasts.json и data/forecasts.js.

Сайт до сих пор узнавал о прогнозе канала только после матча: ординары КХЛ/НХЛ
приходят из stats/published.json уже с итогом, а футбол, экспрессы и «Двойник»
до игры на сайте не видны вовсе. Этот скрипт читает открытую ленту t.me/s/jarvibet
(как tools/express_sync.py) и собирает единый список прогнозов сразу после поста:

  type = single  — ординар (хоккей и футбол): «КХЛ · 3 декабря · 17:00 МСК / Хозяева — Гости /
                   Прогноз: … / Кэф: 1,65»;
  type = express — экспресс: «НХЛ · 3 декабря · экспресс / 1. Хозяева — Гости, 03:30 МСК / ставка · 1,20 …»;
  type = double  — «Двойник»: «🏒 Двойник · КХЛ · 3 декабря / Хозяева — Гости, 17:00. Ставка — 1,34. …».

Итог берётся из data/results.json (его ведёт tools/results_sync.py), для ординаров —
ещё из stats/published.json и постов-итогов «✅ Хозяева — Гости 2:1», для экспрессов
и «Двойника» — расчётом по счетам (express_sync.settle_express) и постами «Итог экспресса».
Прошлые записи не теряются: лента открывает только последние ~150 постов, поэтому
файл дополняется, а не пересоздаётся.

Запуск: python3 tools/forecasts_sync.py [--check]
Без сети: TG_HTML_DIR=папка_с_html python3 tools/forecasts_sync.py --check
"""
import datetime, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import express_sync as ex

ROOT = ex.ROOT
P = ex.P
MSK = ex.MSK
RMAP = {'win': 'w', 'loss': 'l', 'push': 'p', 'w': 'w', 'l': 'l', 'p': 'p'}
HLG = [('кхл', 'khl'), ('нхл', 'nhl')]


# ───────────── разбор постов ─────────────
def _year(when, mon):
    return when.year + (1 if mon < when.month - 6 else 0) - (1 if mon > when.month + 6 else 0)


def _note(lines, start):
    """Первый абзац пояснения после «Кэф: …» — короткий анонс для сайта."""
    out = []
    for l in lines[start:]:
        if l.startswith('#'):
            break
        if not l:
            if out: break
            continue
        out.append(l)
    t = ' '.join(out)
    return (t[:277].rsplit(' ', 1)[0] + '…') if len(t) > 280 else t


def _decorated_edge(text):
    """Remove only surrounding emoji decoration from display labels."""
    import unicodedata as ud
    def decorated(c):
        return c.isspace() or ud.category(c) in ('So', 'Sk') or c in '\ufe0e\ufe0f\u200d'
    lo, hi = 0, len(text)
    while lo < hi and decorated(text[lo]):
        lo += 1
    while hi > lo and decorated(text[hi - 1]):
        hi -= 1
    return text[lo:hi]


def parse_single(pid, when, txt):
    """Ординар на хоккей или футбол. Однострочные повторы постов (превью) не разбираются."""
    raw = [l.strip() for l in txt.strip().split('\n')]
    lines = [l for l in raw if l]
    low = txt.lower()
    if '#итог' in low or len(lines) < 4 or 'экспресс' in lines[0].lower() or 'двойник' in lines[0].lower():
        return None
    hd = re.match(r'^(.+?)\s*·\s*(\d{1,2})\s+([а-яё]+)\s*·\s*(\d{1,2}:\d{2})', lines[0])
    m = ex.MATCH.match(lines[1])
    pr = next((l for l in lines[2:5] if l.lower().startswith('прогноз')), None)
    kf = next((l for l in lines[2:6] if _decorated_edge(l).lower().startswith('кэф')), None)
    if not hd or not m or not pr or not kf or not ex._month(hd.group(3)):
        return None
    lgw = hd.group(1).lower()
    lg = next((c for k, c in HLG if k in lgw), None)
    if lg:
        sport = 'hockey'
    else:
        sport = 'football'
        lg = next((c for k, c in ex.FLG if k in lgw), 'foot')
    k = re.search(r'(\d+[,.]\d+)', kf)
    if not k:
        return None
    mon = ex._month(hd.group(3))
    bet = re.sub(r'^прогноз:?\s*', '', pr, flags=re.I).rstrip('✅❌ ').strip()
    return {'id': pid, 'url': 'https://t.me/jarvibet/%d' % pid, 'type': 'single', 'kind': 'single',
            'sport': sport, 'lg': lg,
            'd': '%04d-%02d-%02d %s' % (_year(when, mon), mon, int(hd.group(2)), hd.group(4).zfill(5)),
            'posted': when.strftime('%Y-%m-%d %H:%M'), 'h': _decorated_edge(m.group(1)), 'a': _decorated_edge(m.group(2)),
            'bet': bet[0].upper() + bet[1:], 'kef': float(k.group(1).replace(',', '.')),
            'note': _note(raw, raw.index(kf) + 1)}


def parse_multi(pid, when, txt):
    """Экспресс или «Двойник»."""
    e = ex.parse_express(pid, when, txt)
    if not e:
        return None
    why = {}   # пояснение к событию в той же строке: «Хозяева — Гости, 17:00. Ставка — 1,34. Почему…»
    for l in txt.split('\n'):
        m = ex.LEG_HEAD.match(l.strip())
        r = m and m.group(6) and ex.BET_KEF_IN.match(m.group(6))
        if r:
            w = m.group(6)[r.end():].strip(' .✅❌')
            if len(w) > 20: why[(m.group(1).strip(), m.group(2).strip())] = w
    legs = []
    for l in e['legs']:
        x = {k: l[k] for k in ('h', 'a', 'd', 'bet', 'kef')}
        w = why.get((l['h'], l['a']))
        if w: x['why'] = (w[:217].rsplit(' ', 1)[0] + '…') if len(w) > 220 else w
        legs.append(x)
    return {'id': pid, 'url': e['url'], 'type': e.get('type', 'express'), 'kind': 'express', 'stake': e.get('stake'),
            'sport': e['sport'], 'lg': e['lg'], 'd': e['d'], 'posted': e['posted'],
            'h': '', 'a': '', 'bet': e['bet'], 'kef': e['kef'],
            'legs': legs, 'note': ''}


def parse_live(pid, when, txt):
    """LIVE-ставка по ходу матча («LIVE. / Челси - Ливерпуль / Тотал угловых больше 12 / КЭФ 1.67»)."""
    e = ex.parse_live(pid, when, txt)
    if not e:
        return None
    return {'id': pid, 'url': e['url'], 'type': 'single', 'kind': 'single', 'live': 1, 'sport': e['sport'],
            'lg': e['lg'], 'd': e['d'], 'posted': e['posted'], 'h': e['h'], 'a': e['a'], 'bet': e['bet'],
            'kef': e['kef'], 'note': 'Ставка по ходу матча (LIVE).'}


def parse_single_result(txt):
    """«✅ Хозяева — Гости 2:1 / 🎯 Ставка: … / 📈 Кэф: 1,61 — зашла» → (h, a, r, счёт)."""
    if '#итог' not in txt.lower():
        return None
    first = txt.strip().split('\n')[0]
    m = re.match(r'^\s*([✅❌↩️🔄]+)\s*(.+?)\s+[—–]\s+(.+?)\s+(\d+:\d+(?:\s*(?:ОТ|Б))?)', first)
    if not m:
        return None
    low = txt.lower()
    r = 'w' if '✅' in m.group(1) else 'l' if '❌' in m.group(1) else 'p'
    if 'возврат' in low: r = 'p'
    elif 'не зашла' in low: r = 'l'
    elif 'зашла' in low: r = 'w'
    return m.group(2).strip(), m.group(3).strip(), r, m.group(4).strip()


def parse_multi_result(txt):
    """«Итог экспресса ✅ Зашёл! / 1. Хозяева — Гости 2:1 · … ✅» → (набор матчей, r)."""
    lines = [l.strip() for l in txt.strip().split('\n')]
    if not lines or not lines[0].lower().startswith('итог'):
        return None
    r = 'w' if '✅' in lines[0] or 'зашёл' in lines[0].lower() and 'не' not in lines[0].lower() else \
        'l' if '❌' in lines[0] else None
    legs = set()
    for l in lines[1:]:
        m = re.match(r'^\s*(?:\d️⃣|\d[.)])\s*(.+?)\s+[—–]\s+(.+?)\s+\d+:\d+', l)
        if m: legs.add((m.group(1).strip(), m.group(2).strip()))
    return (frozenset(legs), r) if legs and r else None


# ───────────── эмблемы и ссылки на страницы матчей ─────────────
def _load_js(path, var):
    try:
        t = open(P(*path), encoding='utf-8').read()
        return json.loads(t[t.index('{'):t.rindex('}') + 1])
    except Exception:
        return {}


class Teams:
    """Русское название команды → ключ сайта (slug), эмблема, ссылка на страницу матча."""
    def __init__(self):
        self.key = {}      # (sport, название) → ключ
        self.em = {}       # ключ → путь к эмблеме
        try:
            th = json.load(open(P('assets', 'data', 'teams.json'), encoding='utf-8'))['teams']
            for k, v in th.items():
                self._add('hockey', v.get('name'), k)
                e = 'assets/em/%s.webp' % k
                if os.path.exists(P(e)): self.em[k] = e
        except Exception:
            pass
        try:
            ft = json.load(open(P('football', 'data', 'football.json'), encoding='utf-8'))['teams']
            for k, v in ft.items():
                self._add('football', v.get('n'), k)
                e = 'assets/fc/%s.webp' % k
                if os.path.exists(P(e)): self.em[k] = e
        except Exception:
            pass
        td = _load_js(('data', 'today.js'), 'JV_TODAY')
        for m in td.get('matches') or []:
            sp = 'hockey' if m.get('lg') in ('khl', 'nhl') else 'football'
            self._add(sp, m.get('hn'), m.get('h')); self._add(sp, m.get('an'), m.get('a'))
        self.links = _load_js(('data', 'matchlinks.js'), 'JV_MATCHLINKS')
        self.slug = self._learn_slugs()

    def _learn_slugs(self):
        """Адрес страницы матча НХЛ — по английским названиям («nhl/2026-12-04-carolina-columbus/»).
        В matchlinks есть только ближайшие матчи, поэтому выводим «ключ → слаг» из них: у каждой команды
        слаг — общее начало (для хозяев) или конец (для гостей) во всех её адресах."""
        cand = {}
        for k, v in self.links.items():
            f = k.split('|')
            if len(f) != 4 or not v.startswith(f[0] + '/'): continue
            w = v.split('/')[1][11:].split('-')
            for side, key in ((0, f[2]), (1, f[3])):
                opts = {'-'.join(w[:i]) if side == 0 else '-'.join(w[i:]) for i in range(1, len(w))}
                cand[(f[0], key)] = cand[(f[0], key)] & opts if (f[0], key) in cand else opts
        return {k: next(iter(v)) for k, v in cand.items() if len(v) == 1}

    @staticmethod
    def _norm(n):
        return re.sub(r'[^a-zа-я0-9]', '', (n or '').lower().replace('ё', 'е'))

    def _add(self, sport, name, key):
        if name and key:
            self.key.setdefault((sport, self._norm(name)), key)

    def find(self, sport, name):
        n = self._norm(name)
        if (sport, n) in self.key:
            return self.key[(sport, n)]
        # «Металлург» ↔ «Металлург Мг», «Тампа» ↔ «Тампа-Бэй»: единственное совпадение по началу
        hits = {k for (s, nn), k in self.key.items() if s == sport and len(n) >= 4 and (nn.startswith(n) or n.startswith(nn))}
        return hits.pop() if len(hits) == 1 else ''

    def fill(self, x, sport, lg):
        hk, ak = self.find(sport, x['h']), self.find(sport, x['a'])
        x['he'], x['ae'] = self.em.get(hk, ''), self.em.get(ak, '')
        link = self.links.get('%s|%s|%s|%s' % (lg, x['d'][:10], hk, ak), '') if lg != 'foot' else ''
        if not link and hk and ak:   # футбол «foot» и кубки: ищем по дате и командам в любой лиге
            link = next((v for k, v in self.links.items() if k.endswith('|%s|%s|%s' % (x['d'][:10], hk, ak))), '')
        if not link and lg in ('khl', 'nhl') and hk and ak:   # khl/2026-12-03-metallurg-ska/, nhl/…-carolina-columbus/
            sl = lambda k: self.slug.get((lg, k)) or (k.replace('_', '-') if lg == 'khl' else '')
            if sl(hk) and sl(ak):
                g = '%s/%s-%s-%s/index.html' % (lg, x['d'][:10], sl(hk), sl(ak))
                if os.path.exists(P(g)): link = g
        x['link'] = link
        x['key'] = '%s|%s|%s|%s' % (lg, x['d'][:10], hk, ak) if hk and ak else ''


# ───────────── итоги ─────────────
def _units(r, kef):
    return round(kef - 1, 2) if r == 'w' else -1.0 if r == 'l' else 0.0


def settle(items, posts):
    try:
        picks = json.load(open(P('data', 'results.json'), encoding='utf-8'))['picks']
    except Exception:
        picks = []
    try:
        pub = json.load(open(P('stats', 'published.json'), encoding='utf-8'))
    except Exception:
        pub = []
    by_id = {str(p.get('id')): p for p in picks if p.get('id')}
    by_match = {(p.get('h'), p.get('a'), p['d'][:10]): p for p in picks if p.get('kind') == 'single'}
    by_sig = {ex._sig(p['legs']): p for p in picks if p.get('kind') == 'express' and p.get('legs')}
    pub_m = {(q['h'], q['a'], q['d'][:10]): q for q in pub}
    single_res, multi_res = {}, {}
    for pid in sorted(posts):
        _, txt = posts[pid]
        r = parse_single_result(txt)
        if r: single_res[(r[0], r[1])] = (r[2], r[3], pid)
        r = parse_multi_result(txt)
        if r: multi_res[r[0]] = r[1]
    scores = ex.Scores(picks)
    for x in items:
        if x.get('r') in ('w', 'l', 'p'):
            continue
        if x['kind'] == 'single':
            p = by_id.get(str(x['id'])) or by_match.get((x['h'], x['a'], x['d'][:10]))
            q = pub_m.get((x['h'], x['a'], x['d'][:10]))
            if p and p.get('r'):
                x['r'], x['sc'] = p['r'], p.get('sc', '')
                if p.get('src'): x['src'] = p['src']
            elif q and RMAP.get(q.get('r')):
                x['r'], x['sc'] = RMAP[q['r']], q.get('sc', '')
            elif (x['h'], x['a']) in single_res and single_res[(x['h'], x['a'])][2] > int(str(x['id']).split('-')[0]):
                x['r'], x['sc'] = single_res[(x['h'], x['a'])][:2]
            else:
                sc = scores.find(x['sport'], x)
                if sc is not None:
                    rr, s2 = ex.settle_leg(x['sport'], x, sc)
                    if rr: x['r'], x['sc'] = rr, s2
        else:
            sig = ex._sig(x['legs'])
            p = by_id.get(str(x['id'])) or by_sig.get(sig)
            if p and p.get('r'):
                x['r'], x['kef'] = p['r'], p.get('kef', x['kef'])
                for l, pl in zip(x['legs'], p.get('legs') or []):
                    if pl.get('r'): l['r'], l['sc'] = pl['r'], pl.get('sc', '')
            else:
                e = {'sport': x['sport'], 'kef': x['kef'], 'legs': x['legs'], 'r': None}
                ex.settle_express(e, scores)
                if e['r']: x['r'], x['kef'] = e['r'], e['kef']
                elif multi_res.get(sig): x['r'] = multi_res[sig]
        if x.get('r'):
            x['u'] = _units(x['r'], x['kef'])


# ───────────── сборка ─────────────
def build(posts, old):
    teams = Teams()
    items = {str(x['id']): x for x in old if str(x['id']) not in ex.EXCLUDE_IDS}
    seen_single = {(x['h'], x['a'], x['d'][:10]) for x in old if x['kind'] == 'single'}
    seen_multi = {ex._sig(x['legs']) for x in old if x.get('legs')}
    added = []
    for pid in sorted(posts):   # по возрастанию: утренний повтор поста не перебивает исходный
        when, txt = posts[pid]
        x = parse_single(pid, when, txt) or parse_multi(pid, when, txt)   # LIVE-посты не выкладываем (VSM 05.12)
        if not x or str(pid) in items or str(pid) in ex.EXCLUDE_IDS:   # убранные VSM посты не возвращаем
            continue
        if x['kind'] == 'single':
            k = (x['h'], x['a'], x['d'][:10])
            if k in seen_single: continue
            seen_single.add(k)
        else:
            s = ex._sig(x['legs'])
            if s in seen_multi: continue
            seen_multi.add(s)
        x.update({'src': 'author' if x['kind'] == 'express' else None, 'r': None, 'sc': '', 'u': None})
        items[str(pid)] = x
        added.append(x)
    # ординары нового формата и списки «в статистику» (10.12): «Бетис» — «Комо» | Лига чемпионов / ставка · 1,94
    for pid in sorted(posts):
        when, txt = posts[pid]
        for e in ex.parse_post_singles(pid, when, txt):
            k = (e['h'], e['a'], e['d'][:10])
            if str(e['id']) in items or str(e['id']) in ex.EXCLUDE_IDS or str(pid) in ex.EXCLUDE_IDS or k in seen_single:
                continue
            seen_single.add(k)
            x = {'id': e['id'], 'url': e['url'], 'type': 'single', 'kind': 'single', 'sport': e['sport'], 'lg': e['lg'],
                 'd': e['d'], 'posted': e['posted'], 'h': e['h'], 'a': e['a'], 'bet': e['bet'], 'kef': e['kef'],
                 'note': '', 'src': None, 'r': e.get('mark'), 'sc': '', 'u': _units(e['mark'], e['kef']) if e.get('mark') else None}
            items[str(e['id'])] = x
            added.append(x)
    for x in items.values():
        if x['kind'] == 'single':
            teams.fill(x, x['sport'], x['lg'])
        else:
            for l in x['legs']:
                teams.fill(l, x['sport'], x['lg'])
    out = sorted(items.values(), key=lambda x: (x['d'], str(x['id'])), reverse=True)
    ex.pin_stakes(out)
    settle(out, posts)
    return out, added


BETLIKE = re.compile(r'(кэф|коэф|экспресс|двойник|ординар|тотал|\bТБ|\bТМ|\bП[12]\b|фора|победа|обе забьют)', re.I)
KEF = re.compile(r'(?<![\d:])[1-9][,.]\d{2}(?!\d)')


def unparsed(posts, items):
    """Посты ленты, похожие на ставку, которых нет на сайте (ни в прогнозах, ни в итогах) — журнал для ручной сверки."""
    have = {str(x['id']).split('-')[0] for x in items}
    try:
        have |= {str(x['id']).split('-')[0] for x in json.load(open(P('data', 'results.json'), encoding='utf-8'))['picks']}
    except Exception:
        pass
    out = []
    for pid in sorted(posts):
        when, txt = posts[pid]
        if str(pid) in have or str(pid) in ex.EXCLUDE_IDS or pid in ex.REPLY:
            continue
        if not (KEF.search(txt) and BETLIKE.search(txt)) or ex.verdict(txt):
            continue
        out.append({'id': pid, 'url': 'https://t.me/jarvibet/%d' % pid, 'posted': when.strftime('%Y-%m-%d %H:%M'),
                    'text': txt.strip()[:600]})
    return out


def main():
    check = '--check' in sys.argv
    path = P('data', 'forecasts.json')
    try:
        old = json.load(open(path, encoding='utf-8'))
    except Exception:
        old = {'items': []}
    posts = ex.fetch_posts(pages=int(os.environ.get('TG_PAGES', '8')))
    if not posts:
        print('лента недоступна, файл не меняю'); return
    before = json.dumps(old.get('items'), ensure_ascii=False, sort_keys=True)
    items, added = build(posts, [dict(x) for x in old.get('items', [])])
    for x in added:
        print('+ %s #%s %s %s %s' % (x['type'], x['id'], x['d'], x['lg'],
              (x['h'] + ' — ' + x['a'] + ': ' + x['bet']) if x['kind'] == 'single' else
              '; '.join('%s — %s: %s' % (l['h'], l['a'], l['bet']) for l in x['legs'])))
    miss = unparsed(posts, items)
    for m in miss:
        print('? не разобран #%d %s: %s' % (m['id'], m['posted'], m['text'][:160].replace('\n', ' / ')))
    if not check:
        mp = P('data', 'tg-unparsed.json')
        try:
            old_miss = json.load(open(mp, encoding='utf-8')).get('items')
        except Exception:
            old_miss = None
        if old_miss != miss:
            open(mp, 'w', encoding='utf-8').write(json.dumps({'built': datetime.datetime.now(MSK).strftime('%Y-%m-%d %H:%M'),
                                                              'items': miss}, ensure_ascii=False, indent=1))
    if json.dumps(items, ensure_ascii=False, sort_keys=True) == before:
        print('без изменений'); return
    now = datetime.datetime.now(MSK)
    soon = [x for x in items if x.get('r') is None and x['d'] >= (now - datetime.timedelta(hours=4)).strftime('%Y-%m-%d %H:%M')]
    data = {'built': now.strftime('%Y-%m-%d %H:%M'), 'source': 'https://t.me/jarvibet',
            'count': {t: sum(x['type'] == t for x in items) for t in ('single', 'double', 'express')},
            'upcoming': [x['id'] for x in sorted(soon, key=lambda x: x['d'])], 'items': items}
    print('всего %d, ждут матча %d' % (len(items), len(soon)))
    if check:
        return
    dump = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    open(path, 'w', encoding='utf-8').write(dump)
    open(P('data', 'forecasts.js'), 'w', encoding='utf-8').write('window.JV_FORECASTS=' + dump + ';\n')


if __name__ == '__main__':
    main()
