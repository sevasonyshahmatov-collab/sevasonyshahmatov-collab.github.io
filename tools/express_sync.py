#!/usr/bin/env python3
"""Экспрессы из Telegram-канала @jarvibet → data/results.json.

Читает открытую ленту t.me/s/jarvibet, находит посты-экспрессы, разбирает
события (матч, ставка, кэф) и рассчитывает их по счетам, которые бот уже
кладёт в репозиторий:
  • хоккей — data/khl-*.json, data/nhl-*.json (yday, form), stats/published.json,
    assets/data/teams.json;
  • футбол — football/data/football.json (счёт, удары, угловые).
Экспресс, который ещё не удалось рассчитать целиком, записывается без итога
(r = null) и досчитывается при следующих запусках.

Вызывается из tools/results_sync.py. Для проверки без сети:
TG_HTML_DIR=папка_с_html python3 tools/results_sync.py --check
"""
import glob, html, json, os, re, datetime, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
MSK = datetime.timezone(datetime.timedelta(hours=3))
MON = {'январ': 1, 'феврал': 2, 'март': 3, 'апрел': 4, 'ма': 5, 'июн': 6, 'июл': 7, 'август': 8,
       'сентябр': 9, 'октябр': 10, 'ноябр': 11, 'декабр': 12}
DASH = '—–-'


# ───────────── лента канала ─────────────
def _parse_feed(t):
    out = {}
    for m in re.finditer(r'data-post="jarvibet/(\d+)"(.*?)(?=data-post="jarvibet/|\Z)', t, re.S):
        pid, chunk = int(m.group(1)), m.group(2)
        b = re.search(r'<div class="tgme_widget_message_text[^>]*>(.*?)</div>', chunk, re.S)
        dt = re.search(r'datetime="([^"]+)"', chunk)
        if not b or not dt:
            continue
        txt = re.sub(r'<br\s*/?>', '\n', b.group(1))
        txt = html.unescape(re.sub(r'<[^>]+>', '', txt))
        out[pid] = (datetime.datetime.fromisoformat(dt.group(1)).astimezone(MSK), txt)
    return out


def fetch_posts(pages=8):
    d = os.environ.get('TG_HTML_DIR')
    posts = {}
    if d:
        for f in glob.glob(os.path.join(d, '*.html')):
            posts.update(_parse_feed(open(f, encoding='utf-8').read()))
        return posts
    url, before = 'https://t.me/s/jarvibet', None
    for _ in range(pages):
        u = url + ('?before=%d' % before if before else '')
        req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
        try:
            t = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'replace')
        except Exception as e:
            print('лента канала недоступна:', e)
            break
        got = _parse_feed(t)
        if not got:
            break
        posts.update(got)
        before = min(got)
    return posts


# ───────────── разбор поста ─────────────
TEAM = r'([A-ZА-ЯЁ][^—–\n,()·]*?)'
LEG_HEAD = re.compile(r'^\s*(?:\d️⃣|\d[.)])?\s*' + TEAM + r'\s+[—–-]\s+' + TEAM +
                      r'\s*(?:\([^)]*\))?\s*[,·]\s*(?:(\d{1,2}) ([а-я]+),\s*)?(\d{1,2}:\d{2})(?:\s*МСК)?\s*(.*)$')
BET_KEF = re.compile(r'^\s*[.]?\s*(.+?)\s*[·—–-]\s*(\d+[,.]\d+)\s*\.?\s*$')
# ставка и кэф внутри строки, после них может идти пояснение: «… — 1,34. «Металлург» лидирует…»,
# а у кэфа — отметка ✅/❌ («· 1,30✅»)
BET_KEF_IN = re.compile(r'^[\s.]*(.+?)\s+[·—–]\s*(\d+[,.]\d+)(?=[\s.,;✅❌↩]|$)')


def _month(w):
    w = w.lower()
    for k, v in MON.items():
        if w.startswith(k):
            return v
    return None


def parse_express(pid, when, txt):
    lines = [l.strip() for l in txt.split('\n')]
    if not lines:
        return None
    head = lines[0]
    hl = head.lower()
    double = 'двойник' in hl   # «Двойник» — отдельный тип: ставка на два матча (не «экспресс дня»)
    if ('экспресс' not in hl and not double) or hl.startswith('итог'):
        return None
    low = txt.lower()
    if '🏒' in txt or 'нхл' in low or 'кхл' in low:
        sport = 'hockey'
        lg = 'khl' if ('кхл' in low and 'нхл' not in low) else 'nhl'
    elif '⚽' in txt or '#футбол' in low:
        sport, lg = 'football', 'foot'
    else:
        return None
    hd = re.search(r'(\d{1,2})\s+([а-я]+)', head)
    hn = re.search(r'(\d{1,2})\.(\d{2})(?!\d)', head)   # «· 26.11»
    if hd and _month(hd.group(2)):
        base = (int(hd.group(1)), _month(hd.group(2)))
    elif hn and 1 <= int(hn.group(2)) <= 12:
        base = (int(hn.group(1)), int(hn.group(2)))
    else:
        return None
    tk = re.search(r'Общий кэф:?\s*(\d+[,.]\d+)', txt) or re.search(r'·\s*(\d+[,.]\d+)\s*$', head)
    if not tk:
        return None
    legs = []
    for i, l in enumerate(lines[1:], 1):
        m = LEG_HEAD.match(l)
        if not m:
            continue
        h, a, dd, mm, hm, rest = m.groups()
        bet = kef = None
        nxt = next((x for x in lines[i + 1:] if x), '')
        for src in (rest, nxt):
            r2 = src and (BET_KEF.match(src) or BET_KEF_IN.match(src))
            if r2:
                bet, kef = r2.group(1), r2.group(2)
                break
        if not bet:
            continue
        day, mon = (int(dd), _month(mm)) if dd and _month(mm) else base
        year = when.year + (1 if mon < when.month - 6 else 0)
        bet = bet[0].upper() + bet[1:]
        legs.append({'h': h.strip(), 'a': a.strip(), 'bet': bet.strip(' .'),
                     'kef': float(kef.replace(',', '.')),
                     'd': '%04d-%02d-%02d %s' % (year, mon, day, hm.zfill(5))})
    if len(legs) < 2:
        return None
    e = {'id': pid, 'url': 'https://t.me/jarvibet/%d' % pid, 'sport': sport, 'lg': lg,
            'kind': 'express', 'src': 'author', 'd': min(l['d'] for l in legs),
            'posted': when.strftime('%Y-%m-%d %H:%M'), 'h': '', 'a': '',
            'bet': 'Двойник' if double else 'Ставка на два матча' if len(legs) == 2 else
                   'Экспресс из %d событий' % len(legs),
            'kef': float(tk.group(1).replace(',', '.')), 'pm': None, 'r': None, 'sc': '',
            'u': None, 'rid': None, 'legs': legs}
    if double:   # «Двойник» — ставка 10 000 ₽ (VSM 03.12), а не 20 000 ₽, как у прочих ставок на два матча
        e['type'], e['stake'] = 'double', 10000
    return e


# ───────────── счета ─────────────
class Scores:
    def __init__(self, picks):
        self.h = {}   # (дата, хозяева, гости) → "3:2 ОТ"
        self.f = {}   # футбол (дата, хозяева, гости) → (gf, ga, stats_h, stats_a)
        self.em = {}
        for p in picks:
            for x in [p] + p.get('legs', []):
                if x.get('h') and x.get('he'): self.em[x['h']] = x['he']
                if x.get('a') and x.get('ae'): self.em[x['a']] = x['ae']
                if x.get('h') and x.get('sc'): self._add(x['d'][:10], x['h'], x['a'], x['sc'])
        try:
            for q in json.load(open(P('stats', 'published.json'), encoding='utf-8')):
                if q.get('sc'): self._add(q['d'][:10], q['h'], q['a'], q['sc'])
        except Exception:
            pass
        for f in sorted(glob.glob(P('data', '[kn]hl-*.json'))):
            try:
                d = json.load(open(f, encoding='utf-8'))
            except Exception:
                continue
            for g in d.get('yday') or []:
                if g.get('sc'): self._add(g['d'][:10], g['h'], g['a'], g['sc'])
            for mt in d.get('matches') or []:
                for team, fm in (mt.get('form') or {}).items():
                    for g in fm.get('last3') or []:
                        self._form(d.get('day', '')[:4], team, g)
        self.abbr, self._api = {}, {}
        try:
            th = json.load(open(P('assets', 'data', 'teams.json'), encoding='utf-8'))['teams']
            nm = {k: v.get('name') for k, v in th.items()}
            for k, v in th.items():
                if v.get('lg') == 'nhl':
                    self.abbr[v['name']] = k[4:].upper() if k.startswith('nhl_') else k[:3].upper()
            for k, v in th.items():
                for g in v.get('games') or []:
                    if g.get('gf') is None or not nm.get(g.get('o')): continue
                    sx = {'ОТ': ' ОТ', 'Б': ' Б'}.get(g.get('x') or '', '')
                    if g.get('h'):
                        self._add(g['d'][:10], v['name'], nm[g['o']], '%d:%d%s' % (g['gf'], g['ga'], sx))
        except Exception:
            pass
        try:
            ft = json.load(open(P('football', 'data', 'football.json'), encoding='utf-8'))['teams']
            for k, v in ft.items():
                fc = 'assets/fc/%s.webp' % k
                if os.path.exists(P(fc)): self.em.setdefault(v['n'], fc)
                for g in v.get('games') or []:
                    if g.get('gf') is None or not g.get('h') or g.get('o') not in ft: continue
                    self.f[(g['d'][:10], v['n'], ft[g['o']]['n'])] = (g['gf'], g['ga'], g.get('x') or {}, g.get('y') or {})
        except Exception:
            pass

    def _add(self, day, h, a, sc):
        self.h.setdefault((day, h, a), sc)

    def _form(self, year, team, g):
        try:
            dd, mm = g['date'].split('.')
            m = re.match(r'(\d+):(\d+)\s*(.*)$', g['score'])
            x, y, sx = m.group(1), m.group(2), m.group(3).strip()
            day = '%s-%s-%s' % (year, mm, dd)
            sc = ('%s:%s' % (x, y) if g.get('home') else '%s:%s' % (y, x)) + (' ' + sx if sx else '')
            h, a = (team, g['opp']) if g.get('home') else (g['opp'], team)
            for dlt in (0, -1):   # в form дата по местному времени матча
                dd2 = (datetime.date.fromisoformat(day) + datetime.timedelta(days=dlt)).isoformat()
                self.h.setdefault((dd2, h, a), sc)
        except Exception:
            pass

    def find(self, sport, leg):
        day = leg['d'][:10]
        days = [day, (datetime.date.fromisoformat(day) - datetime.timedelta(days=1)).isoformat()]
        if sport == 'football':
            for d in days:
                v = self.f.get((d, leg['h'], leg['a']))
                if v: return v
            for d in days:
                sc = self.h.get((d, leg['h'], leg['a']))
                if sc:
                    m = re.match(r'(\d+):(\d+)', sc)
                    return (int(m.group(1)), int(m.group(2)), {}, {})
            return None
        for d in days:
            sc = self.h.get((d, leg['h'], leg['a']))
            if sc: return sc
        return self._nhl_api(leg, days)

    def _nhl_api(self, leg, days):
        """Запасной источник для НХЛ: открытый api-web.nhle.com (дата — по США)."""
        ha, aa = self.abbr.get(leg['h']), self.abbr.get(leg['a'])
        if not ha or not aa or os.environ.get('TG_HTML_DIR'):
            return None
        for d in days:
            if d not in self._api:
                try:
                    u = 'https://api-web.nhle.com/v1/score/' + d
                    self._api[d] = json.load(urllib.request.urlopen(
                        urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30)).get('games', [])
                except Exception as e:
                    print('api НХЛ недоступен:', e); self._api[d] = []
            for g in self._api[d]:
                if g.get('homeTeam', {}).get('abbrev') == ha and g.get('awayTeam', {}).get('abbrev') == aa \
                        and g.get('gameState') in ('OFF', 'FINAL'):
                    pt = (g.get('gameOutcome') or {}).get('lastPeriodType', 'REG')
                    return '%d:%d%s' % (g['homeTeam']['score'], g['awayTeam']['score'],
                                        {'OT': ' ОТ', 'SO': ' Б'}.get(pt, ''))
        return None


# ───────────── расчёт события ─────────────
def _stem(w):
    w = w.lower().replace('ё', 'е')
    return re.sub(r'[^a-zа-я]', '', w)[:4]


def _side(text, h, a):
    """Какая команда названа в ставке: 'h' / 'a' / None."""
    t = text.lower().replace('ё', 'е')
    hit = []
    for side, name in (('h', h), ('a', a)):
        words = [w for w in re.split(r'[\s-]+', name) if len(w) > 1]
        if words and all(_stem(w) and _stem(w) in t for w in words[:2]):
            hit.append(side)
    if len(hit) == 1: return hit[0]
    if not hit:
        for side, name in (('h', h), ('a', a)):
            if _stem(name) and _stem(name) in t: hit.append(side)
        if len(hit) == 1: return hit[0]
    return None


def _cmp(v, line, over):
    if v == line: return 'p'
    return 'w' if (v > line) == over else 'l'


def settle_leg(sport, leg, sc):
    """→ ('w'|'l'|'p', счёт строкой) или (None, '')."""
    bet = leg['bet'].lower().replace('ё', 'е')
    if sport == 'football':
        gh, ga, xh, xa = sc
        score = '%d:%d' % (gh, ga)
        reg_h, reg_a = gh, ga
        fin_h, fin_a = gh, ga
    else:
        m = re.match(r'(\d+):(\d+)\s*(\S*)', sc)
        if not m: return None, ''
        fin_h, fin_a, ext = int(m.group(1)), int(m.group(2)), m.group(3)
        score = sc
        if ext:   # ОТ/Б: в основное время ничья по меньшему счёту
            reg_h = reg_a = min(fin_h, fin_a)
        else:
            reg_h, reg_a = fin_h, fin_a
        xh = xa = {}
    reg = 'основн' in bet or 'осн.' in bet or sport == 'football'
    H, A = (reg_h, reg_a) if reg else (fin_h, fin_a)
    num = re.search(r'([+−-]?\d+(?:[,.]\d+)?)\s*\)?\s*,?\s*(?:в основное время|осн\. время)?\s*$', bet)
    line = float(num.group(1).replace(',', '.').replace('−', '-')) if num else None
    over = 'больше' in bet or ' тб' in bet
    under = 'меньше' in bet
    side = _side(bet, leg['h'], leg['a'])
    if re.search(r'(^|\s)(обе|[12]х|х2)(\s|$)| или ', bet):
        if 'обе забьют' in bet and 'больше' not in bet and 'меньше' not in bet:
            return ('w' if fin_h > 0 and fin_a > 0 else 'l'), score
        return None, ''
    if 'удар' in bet or 'углов' in bet:
        key = 'sh' if 'удар' in bet else 'cor'
        st = xh if side == 'h' else xa if side == 'a' else None
        if st is None or key not in st or line is None or not (over or under): return None, ''
        return _cmp(float(st[key]), line, over), score
    if 'тотал' in bet and line is not None and (over or under):
        if 'индивид' in bet or side:
            if not side: return None, ''
            v = H if side == 'h' else A
        else:
            v = H + A
        return _cmp(v, line, over), score
    if 'фора' in bet and side and line is not None:
        d = (H - A) if side == 'h' else (A - H)
        return _cmp(d + line, 0, True), score
    p12 = re.match(r'^(п1|п2|х)\b', bet)   # «П1, осн. время»
    if p12:
        d = H - A
        return ('w' if (d > 0 if p12.group(1) == 'п1' else d < 0 if p12.group(1) == 'п2' else d == 0) else 'l'), score
    if 'не проиграет' in bet and side:
        d = (H - A) if side == 'h' else (A - H)
        return ('w' if d >= 0 else 'l'), score
    if 'победа' in bet and side:
        Hh, Aa = (fin_h, fin_a) if 'итогов' in bet else (H, A)
        d = (Hh - Aa) if side == 'h' else (Aa - Hh)
        return ('w' if d > 0 else 'l'), score
    return None, ''


def settle_express(e, scores):
    for l in e['legs']:
        if l.get('r') in ('w', 'l', 'p'):
            continue
        sc = scores.find(e['sport'], l)
        if sc is None:
            continue
        r, s = settle_leg(e['sport'], l, sc)
        if r:
            l['r'], l['sc'] = r, s
    rs = [l.get('r') for l in e['legs']]
    if 'l' in rs:
        e['r'], e['u'] = 'l', -1.0
    elif all(r in ('w', 'p') for r in rs):
        if all(r == 'p' for r in rs):
            e['r'], e['u'] = 'p', 0.0
        else:
            if 'p' in rs:   # возврат события: кэф = произведение оставшихся
                k = 1.0
                for l in e['legs']:
                    if l['r'] == 'w': k *= l['kef']
                e['kef'] = round(k, 2)
            e['r'], e['u'] = 'w', round(e['kef'] - 1, 2)
    return e


# ───────────── футбольные ординары ─────────────
# Ординары КХЛ/НХЛ приходят из stats/published.json, а футбольные бот туда не пишет —
# поэтому берём их из ленты: пост-прогноз «Лига · 2 декабря · 23:30 МСК / Хозяева — Гости /
# Прогноз: … / Кэф: 1,61» и пост-итог «✅ Хозяева — Гости 2:1 / 🎯 Ставка: … / 📈 Кэф: 1,61 — зашла».
FLG = [('лига чемпионов', 'ucl'), ('лига европы', 'uel'), ('лига конференций', 'uecl'),
       ('апл', 'epl'), ('премьер-лига', 'epl'), ('ла лига', 'laliga'), ('серия а', 'seriea'),
       ('бундеслига', 'bundesliga'), ('лига 1', 'ligue1'), ('рпл', 'rpl')]
FTAG = ('#футбол', '#лалига', '#апл', '#лигачемпионов', '#лигаевропы', '#лигаконференций',
        '#бундеслига', '#сериеа', '#сериа', '#лига1', '#рпл')
MATCH = re.compile(r'^\s*([^\n—–]+?)\s+[—–]\s+([^\n]+?)\s*$')


def _football(txt):
    low = txt.lower()
    return any(t in low for t in FTAG) or '⚽' in txt


def parse_football_single(pid, when, txt):
    low = txt.lower()
    lines = [l.strip() for l in txt.split('\n') if l.strip()]
    if not _football(txt) or '#итог' in low or len(lines) < 4 or 'экспресс' in lines[0].lower():
        return None
    hd = re.match(r'^(.+?)\s*·\s*(\d{1,2})\s+([а-яё]+)\s*·\s*(\d{1,2}:\d{2})', lines[0])
    m = MATCH.match(lines[1])
    pr = next((l for l in lines[2:5] if l.lower().startswith('прогноз')), None)
    kf = next((l for l in lines[2:6] if l.lower().startswith('кэф')), None)
    if not hd or not m or not pr or not kf or not _month(hd.group(3)):
        return None
    lg = next((c for k, c in FLG if k in hd.group(1).lower()), 'foot')
    mon = _month(hd.group(3))
    year = when.year + (1 if mon < when.month - 6 else 0)
    k = re.search(r'(\d+[,.]\d+)', kf)
    if not k:
        return None
    bet = re.sub(r'^прогноз:?\s*', '', pr, flags=re.I).rstrip('✅❌ ').strip()
    return {'id': pid, 'url': 'https://t.me/jarvibet/%d' % pid, 'sport': 'football', 'lg': lg,
            'kind': 'single', 'src': 'author',
            'd': '%04d-%02d-%02d %s' % (year, mon, int(hd.group(2)), hd.group(4).zfill(5)),
            'posted': when.strftime('%Y-%m-%d %H:%M'), 'h': m.group(1).strip(), 'a': m.group(2).strip(),
            'bet': bet[0].upper() + bet[1:], 'kef': float(k.group(1).replace(',', '.')),
            'pm': None, 'r': None, 'sc': '', 'u': None, 'rid': None}


def parse_football_result(pid, when, txt):
    """Пост-итог: → (хозяева, гости, r, счёт)."""
    low = txt.lower()
    if '#итог' not in low or not _football(txt):
        return None
    first = txt.strip().split('\n')[0]
    m = re.match(r'^\s*([✅❌↩️🔄]+)\s*(.+?)\s+[—–]\s+(.+?)\s+(\d+:\d+)', first)
    if not m:
        return None
    r = 'w' if '✅' in m.group(1) else 'l' if '❌' in m.group(1) else 'p'
    if 'возврат' in low:
        r = 'p'
    elif 'не зашла' in low:
        r = 'l'
    elif 'зашла' in low:
        r = 'w'
    return m.group(2).strip(), m.group(3).strip(), r, m.group(4), pid


def sync_football_singles(picks, posts, scores, log=print):
    singles, results = {}, {}
    for pid in sorted(posts):
        when, txt = posts[pid]
        s = parse_football_single(pid, when, txt)
        if s:
            singles.setdefault((s['h'], s['a'], s['d'][:10]), s)   # утренний повтор — берём исходный
            continue
        r = parse_football_result(pid, when, txt)
        if r:
            results[(r[0], r[1])] = r
    ids = {str(p.get('id')) for p in picks if p.get('id')}
    have = {(p.get('h'), p.get('a'), p['d'][:10]): p for p in picks if p.get('kind') == 'single'}
    changed = 0
    for key, s in singles.items():
        old = have.get(key)
        if old is None and str(s['id']) in ids:
            continue
        p = old or s
        was = p.get('r')
        if p.get('r') not in ('w', 'l', 'p'):
            res = results.get((s['h'], s['a']))
            if res:
                p['r'], p['sc'], p['rid'] = res[2], res[3], res[4]
            else:   # итога в ленте нет — считаем по счёту/статистике матча, если умеем
                sc = scores.find('football', s)
                if sc is not None:
                    rr, sc2 = settle_leg('football', s, sc)
                    if rr: p['r'], p['sc'] = rr, sc2
            if p.get('r'):
                p['u'] = round(p['kef'] - 1, 2) if p['r'] == 'w' else -1.0 if p['r'] == 'l' else 0.0
        if old is None:
            s['he'], s['ae'] = scores.em.get(s['h'], ''), scores.em.get(s['a'], '')
            picks.append(s); changed += 1
            log('+ футбол #%s %s %s — %s: %s %s → %s %s' % (s['id'], s['d'], s['h'], s['a'], s['bet'], s['kef'], s['r'] or 'без итога', s['sc']))
        elif p.get('r') and not was:
            changed += 1; log('= футбол #%s рассчитан: %s %s' % (p.get('id'), p['r'], p['sc']))
    # уже записанные футбольные ординары без итога
    for p in picks:
        if p.get('kind') == 'single' and p.get('sport') == 'football' and p.get('r') not in ('w', 'l', 'p'):
            res = results.get((p['h'], p['a']))
            if res:
                p['r'], p['sc'], p['rid'] = res[2], res[3], res[4]
                p['u'] = round(p['kef'] - 1, 2) if p['r'] == 'w' else -1.0 if p['r'] == 'l' else 0.0
                changed += 1; log('= футбол #%s рассчитан: %s %s' % (p.get('id'), p['r'], p['sc']))
    return changed


def _sig(legs):
    return frozenset((l['h'], l['a']) for l in legs)


def sync(picks, log=print):
    """Добавляет/досчитывает экспрессы в picks (на месте). → число изменений."""
    posts = fetch_posts()   # лента может быть недоступна — тогда только досчитываем
    found = {}
    for pid in sorted(posts):
        when, txt = posts[pid]
        e = parse_express(pid, when, txt)
        if not e:
            continue
        s = _sig(e['legs'])
        if s in found:   # утренний повтор поста — берём исходный
            continue
        found[s] = e
    scores = Scores(picks)
    ex = [p for p in picks if p['kind'] == 'express']
    changed = 0
    for s, e in found.items():
        old = next((p for p in ex if str(p.get('id')) == str(e['id']) or _sig(p['legs']) == s), None)
        if old is not None:
            if not old.get('id'):
                old['id'], old['url'] = e['id'], e['url']; changed += 1
                log('= экспресс #%s: проставлен номер поста' % e['id'])
            if old.get('r') not in ('w', 'l', 'p'):
                settle_express(old, scores)
                if old.get('r'):
                    changed += 1; log('= экспресс #%s рассчитан: %s' % (old['id'], old['r']))
            continue
        for l in e['legs']:
            l['he'], l['ae'] = scores.em.get(l['h'], ''), scores.em.get(l['a'], '')
        settle_express(e, scores)
        picks.append(e); changed += 1
        log('+ экспресс #%s %s %s кэф %s → %s  [%s]' % (
            e['id'], e['d'], e['lg'], e['kef'], e['r'] or 'без итога',
            '; '.join('%s—%s: %s %s %s' % (l['h'], l['a'], l['bet'], l.get('sc') or '', l.get('r') or '?') for l in e['legs'])))
    try:
        changed += sync_football_singles(picks, posts, scores, log)
    except Exception as err:   # ординары футбола не должны ломать экспрессы
        log('футбольные ординары: ошибка %s' % err)
    # уже записанные, но ещё не рассчитанные экспрессы (на случай, если лента не открылась)
    for old in ex:
        if old.get('r') not in ('w', 'l', 'p') and old.get('legs'):
            settle_express(old, scores)
            if old.get('r'):
                changed += 1; log('= экспресс #%s рассчитан: %s' % (old.get('id'), old['r']))
    return changed
