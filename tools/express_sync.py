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
import glob, html, json, os, re, datetime, time, unicodedata, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
MSK = datetime.timezone(datetime.timedelta(hours=3))
MON = {'январ': 1, 'феврал': 2, 'март': 3, 'апрел': 4, 'ма': 5, 'июн': 6, 'июл': 7, 'август': 8,
       'сентябр': 9, 'октябр': 10, 'ноябр': 11, 'декабр': 12}
DASH = '—–-'


# ───────────── лента канала ─────────────
# Посты, которые VSM попросил убрать с сайта: автосинк их не возвращает
# (06.12: #1899 Монреаль — Флорида, #1891 Металлург — Трактор).
EXCLUDE_IDS = {'1899', '1891'}
# Ставки, которые VSM назвал вручную: автосинк всегда держит эту сумму, а не ставку по умолчанию
# (11.12: двойник #1917 Тоттенхэм—Арсенал + Милан—Парма 06.12 — 20 000 ₽, а не 10 000 ₽).
STAKE_PINS = {'1917': 20000, '1969': 20000}   # 1969 — двойник 13.12 (VSM 13.12)


def pin_stakes(items, log=print):
    """Проставляет закреплённые суммы ставок (STAKE_PINS). → число изменений."""
    n = 0
    for x in items:
        s = STAKE_PINS.get(str(x.get('id') or ''))
        if s and x.get('stake') != s:
            x['stake'] = s; n += 1; log('= #%s: ставка %s ₽ (закреплена)' % (x['id'], s))
    return n


# Посты, удалённые из канала (их находит tools/channel_cleanup.py раз в 6 часов): тоже не возвращаем.
DELETED_PATH = P('data', 'tg-deleted.json')
try:
    EXCLUDE_IDS |= {str(i) for i in json.load(open(DELETED_PATH, encoding='utf-8')).get('ids', [])}
except Exception:
    pass
# Что увидела лента при последнем fetch_posts: все номера постов (и с текстом, и только с картинкой)
# и прочитана ли она без ошибок — по этому channel_cleanup понимает, какие посты пропали.
FEED = {'ids': set(), 'ok': False}
# Пост-ответ → номер поста, на который он ответ (итог «зашла/не зашла» к прогнозу).
REPLY = {}


def _parse_feed(t):
    out = {}
    for m in re.finditer(r'data-post="jarvibet/(\d+)"(.*?)(?=data-post="jarvibet/|\Z)', t, re.S):
        pid, chunk = int(m.group(1)), m.group(2)
        # у поста-ответа первым идёт процитированный текст исходного поста (js-message_reply_text) —
        # его пропускаем, иначе итог «✅ … зашла» читается как повтор прогноза (до 10.12 так и было)
        b = re.search(r'<div class="tgme_widget_message_text(?! js-message_reply_text)[^>]*>(.*?)</div>', chunk, re.S)
        dt = re.search(r'datetime="([^"]+)"', chunk)
        rp = re.search(r'class="tgme_widget_message_reply[^"]*"\s+href="https://t\.me/jarvibet/(\d+)', chunk)
        if rp:
            REPLY[pid] = int(rp.group(1))
        if not b or not dt:
            continue
        txt = re.sub(r'<br\s*/?>', '\n', b.group(1))
        txt = html.unescape(re.sub(r'<[^>]+>', '', txt))
        out[pid] = (datetime.datetime.fromisoformat(dt.group(1)).astimezone(MSK), txt)
    return out


def _feed_ids(t):
    return {int(i) for i in re.findall(r'data-post="jarvibet/(\d+)"', t)}


def fetch_posts(pages=8, down_to=0):
    """Последние посты ленты: pages страниц по ~20 постов; с down_to — листает, пока не дойдёт до этого номера."""
    d = os.environ.get('TG_HTML_DIR')
    posts = {}
    FEED['ids'], FEED['ok'] = set(), False
    if d:
        for f in glob.glob(os.path.join(d, '*.html')):
            t = open(f, encoding='utf-8').read()
            posts.update(_parse_feed(t)); FEED['ids'] |= _feed_ids(t)
        FEED['ok'] = bool(FEED['ids'])
        return posts
    url, before = 'https://t.me/s/jarvibet', None
    for _ in range(pages):
        u = url + ('?before=%d' % before if before else '')
        req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
        t = None
        for i in range(3):
            try:
                t = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'replace')
                break
            except Exception as e:
                print('лента канала недоступна:', e)
                time.sleep(5 * (i + 1))
        if t is None:
            return posts   # FEED['ok'] = False: по неполной ленте ничего не удаляем
        ids = _feed_ids(t)
        if not ids:
            break
        posts.update(_parse_feed(t)); FEED['ids'] |= ids
        before = min(ids)
        if before <= down_to or before <= 1:
            break
    FEED['ok'] = bool(FEED['ids'])
    return posts


# ───────────── разбор поста ─────────────
TEAM = r'([A-ZА-ЯЁ][^—–\n,()·]*?)'
LEG_HEAD = re.compile(r'^\s*(?:\d️⃣|\d[.)])?\s*' + TEAM + r'\s+[—–-]\s+' + TEAM +
                      r'\s*(?:\([^)]*\))?\s*[,·]\s*(?:(\d{1,2}) ([а-я]+),\s*)?(\d{1,2}:\d{2})(?:\s*МСК)?\s*(.*)$')
BET_KEF = re.compile(r'^\s*[.]?\s*(.+?)\s*[·—–-]\s*(\d+[,.]\d+)\s*\.?\s*$')
# ставка и кэф внутри строки, после них может идти пояснение: «… — 1,34. «Металлург» лидирует…»,
# а у кэфа — отметка ✅/❌ («· 1,30✅»)
# после кэфа может стоять что угодно, кроме продолжения числа: ✅, эмодзи «1,41⭐️🐅» (06.12, #1912)
BET_KEF_IN = re.compile(r'^[\s.]*(.+?)\s+[·—–]\s*(\d+[,.]\d+)(?!\d|[,.]\d)')


def _month(w):
    w = w.lower()
    for k, v in MON.items():
        if w.startswith(k):
            return v
    return None


def parse_express(pid, when, txt):
    """Экспресс или «Двойник»: сначала старый формат поста, затем новый (подпись к картинке/GIF)."""
    return _parse_express_classic(pid, when, txt) or parse_express_caption(pid, when, txt)


def _parse_express_classic(pid, when, txt):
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


# ───────────── расписание: дата и лига матча, если в посте их нет ─────────────
def _norm(n):
    return re.sub(r'[^a-zа-я0-9]', '', (n or '').lower().replace('ё', 'е'))


def _same(x, y):
    x, y = _norm(x), _norm(y)
    return bool(x and y) and (x == y or (min(len(x), len(y)) >= 4 and (x.startswith(y) or y.startswith(x))))


class Sched:
    """Ближайшие и прошедшие матчи из данных бота: data/today.js, app/data.json, data/[kn]hl-*.json,
    football/data/football.json, assets/data/teams.json → (sport, lg, хозяева, гости, 'ГГГГ-ММ-ДД ЧЧ:ММ')."""
    _inst = None

    @classmethod
    def get(cls):
        if cls._inst is None: cls._inst = cls()
        return cls._inst

    def __init__(self):
        g = self.g = []
        sp = lambda lg: 'hockey' if lg in ('khl', 'nhl') else 'football'
        try:
            t = open(P('data', 'today.js'), encoding='utf-8').read()
            for m in json.loads(t[t.index('{'):t.rindex('}') + 1]).get('matches') or []:
                if m.get('hn') and m.get('t'): g.append((sp(m.get('lg')), m.get('lg'), m['hn'], m['an'], m['t']))
        except Exception:
            pass
        try:
            for m in json.load(open(P('app', 'data.json'), encoding='utf-8')).get('schedule') or []:
                g.append((sp(m.get('lg')), m.get('lg'), m['h'], m['a'], m['d']))
        except Exception:
            pass
        for f in sorted(glob.glob(P('data', '[kn]hl-*.json')))[-6:]:
            lg = os.path.basename(f)[:3]
            try:
                d = json.load(open(f, encoding='utf-8'))
            except Exception:
                continue
            for m in (d.get('matches') or []) + (d.get('yday') or []):
                if m.get('h') and m.get('d'): g.append(('hockey', lg, m['h'], m['a'], m['d']))
        try:
            ft = json.load(open(P('football', 'data', 'football.json'), encoding='utf-8'))['teams']
            for v in ft.values():
                for x in v.get('games') or []:
                    if x.get('h') and x.get('o') in ft and x.get('d'):
                        g.append(('football', x.get('c') or v.get('lg') or 'foot', v['n'], ft[x['o']]['n'], x['d']))
        except Exception:
            pass
        try:
            th = json.load(open(P('assets', 'data', 'teams.json'), encoding='utf-8'))['teams']
            for v in th.values():
                for x in v.get('games') or []:
                    o = th.get(x.get('o')) or {}
                    if x.get('h') and o.get('name') and x.get('d'):
                        g.append(('hockey', v.get('lg') or '', v['name'], o['name'], x['d']))
        except Exception:
            pass

    def find(self, h, a, when, sport=None):
        """Матч h — a, ближайший к моменту поста (от −12 ч до +4 сут.). → (sport, lg, d) или None."""
        lo = (when - datetime.timedelta(hours=12)).strftime('%Y-%m-%d %H:%M')
        hi = (when + datetime.timedelta(days=4)).strftime('%Y-%m-%d %H:%M')
        best = None
        for s, lg, x, y, d in self.g:
            if (sport and s != sport) or not (lo <= d[:16] <= hi) or not (_same(h, x) and _same(a, y)):
                continue
            k = abs((datetime.datetime.strptime(d[:16], '%Y-%m-%d %H:%M').replace(tzinfo=MSK) - when).total_seconds())
            if best is None or k < best[0]:
                best = (k, s, lg, d[:16])
        return best and best[1:]


# ───────────── новый формат: подпись к картинке/GIF ─────────────
# «Экспресс НХЛ | Три матча — коэффициент 2,18 / 1️⃣ «Рейнджерс» — «Колорадо» / «Колорадо» забросит минимум 2 шайбы · 1,22 …»
# «Двойник на Ла Лигу за 2,11 / 1️⃣ «Вильярреал» — «Реал Сосьедад» / Беру «Вильярреал» не проиграет (1Х) за 1,70. …»
# Даты и времени матча в таком посте нет — берём их из расписания бота (Sched).
Q = '«»"“”„'
NAME = r'[«"“]?[A-ZА-ЯЁ][^—–\n,()·.!?:«»"“”]{0,32}?[»"”]?'
LEG_LINE = re.compile(r'^\s*(?:\d️⃣|\d[.)])?\s*(' + NAME + r')\s+[—–-]\s+(' + NAME + r')'
                      r'\s*(?:[·,]\s*(?:(\d{1,2}) ([а-я]+),?\s*)?(\d{1,2}:\d{2})(?:\s*МСК)?)?\s*(?:\([^)]*\))?\s*$')
# матч и ставка в одной строке: «1️⃣ «Барыс» — «Спартак» Тотал больше 3.5 шайбы · 1,23» (06.12, #1912)
LEG_INLINE = re.compile(r'^\s*(?:\d️⃣|\d[.)])?\s*[«"“]([^»"”\n]{1,32})[»"”]\s+[—–-]\s+[«"“]([^»"”\n]{1,32})[»"”]\s+(\S.*)$')
BET_ZA = re.compile(r'^\s*(?:беру|ставлю|играю|мой выбор|выбор|ставка)?\s*[—–:-]?\s*(.+?)\s+за\s+(\d+[,.]\d+)(?!\d|[,.]\d)', re.I)
TOTAL_K = re.compile(r'(?:общий\s+)?(?:кэф|коэффициент)[^\d\n]{0,5}(\d+[,.]\d+)', re.I)
FLG2 = [('лиг[аеиу] чемпионов', 'ucl'), ('\\bлч\\b', 'ucl'), ('лиг[аеиу] европы', 'uel'), ('лиг[аеиу] конференций', 'uecl'), ('апл', 'epl'),
        ('премьер-лиг', 'epl'), ('ла лиг', 'laliga'), ('сери[яюи] а', 'seriea'), ('бундеслиг', 'bundesliga'),
        ('лиг[аеиу] 1', 'ligue1'), ('рпл', 'rpl')]
WORDN = {'один': 1, 'одну': 1, 'одного': 1, 'два': 2, 'две': 2, 'двух': 2, 'три': 3, 'трёх': 3, 'трех': 3,
         'четыре': 4, 'пять': 5, 'шесть': 6}


def _unq(t):
    return re.sub('[' + Q + ']', '', t).strip(' .')


def parse_express_caption(pid, when, txt):
    rawl = txt.split('\n')
    lines = [_clean(l) for l in rawl]   # флаги, эмодзи и «1️⃣» мешали разбору («🏴«Ливерпуль» — «Порту»🇵🇹», 09.12, #1940)
    head = lines[0] if lines else ''
    hl = head.lower()
    double = 'двойник' in hl
    if ('экспресс' not in hl and not double) or hl.startswith('итог') or '#итог' in txt.lower() or is_result_head(rawl[0]):
        return None
    tk = TOTAL_K.search(txt) or re.search(r'\bза\s+(\d+[,.]\d+)', head) or re.search(r'·\s*(\d+[,.]\d+)\s*$', head)
    if not tk:
        return None
    hd = re.search(r'(\d{1,2})\s+([а-я]+)', head)
    base = (int(hd.group(1)), _month(hd.group(2))) if hd and _month(hd.group(2)) else None
    sched = Sched.get()
    raw, first = [], None
    for i, l in enumerate(lines[1:], 1):
        m = LEG_LINE.match(l)
        mi = None if m else LEG_INLINE.match(l)
        if not m and not mi:
            continue
        if first is None: first = i
        if m:
            h, a, dd, mm, hm = _unq(m.group(1)), _unq(m.group(2)), m.group(3), m.group(4), m.group(5)
            j = next((k for k in range(i + 1, len(lines)) if lines[k]), None)
            nxt = lines[j] if j is not None else ''
            if LEG_LINE.match(nxt) or LEG_INLINE.match(nxt):
                continue
            mark = _mark(rawl[i]) or (_mark(rawl[j]) if j is not None else None)
        else:
            h, a, dd, mm, hm = mi.group(1).strip(), mi.group(2).strip(), None, None, None
            nxt = mi.group(3)
            mark = _mark(rawl[i])
        r2 = BET_KEF.match(nxt) or BET_KEF_IN.match(nxt) or BET_ZA.match(nxt)
        if not r2:
            continue
        bet = _unq(r2.group(1))
        raw.append((h, a, dd, mm, hm, bet[0].upper() + bet[1:], float(r2.group(2).replace(',', '.')), mark))
    if len(raw) < 2:
        return None
    pre = ' '.join(lines[:first]).lower()
    low = txt.lower()
    sport = lg = None
    if '🏒' in txt or 'нхл' in pre or 'кхл' in pre:
        sport = 'hockey'
        lg = 'khl' if 'кхл' in pre and 'нхл' not in pre else 'nhl' if 'нхл' in pre else None
    elif '⚽' in txt or '#футбол' in low or any(re.search(k, pre) for k, _ in FLG2):
        sport = 'football'
        lg = next((c for k, c in FLG2 if re.search(k, pre)), None)
    reg = bool(re.search(r'60 минут|основное время|осн\. время', pre))
    legs, lgs = [], set()
    for h, a, dd, mm, hm, bet, kef, mark in raw:
        f = sched.find(h, a, when, sport)
        if f:
            sport = sport or f[0]; lgs.add(f[1])
        if dd and _month(mm):
            day, mon = int(dd), _month(mm)
        elif base:
            day, mon = base
        else:
            day = mon = None
        if day:
            year = when.year + (1 if mon < when.month - 6 else 0)
            d = '%04d-%02d-%02d %s' % (year, mon, day, (hm or (f[2][11:] if f else '00:00')).zfill(5))
        elif f:
            d = f[2] if not hm else f[2][:11] + hm.zfill(5)
        else:   # матча нет в расписании — день поста (досчитаем по счёту ±1 день)
            d = when.strftime('%Y-%m-%d ') + (hm.zfill(5) if hm else when.strftime('%H:%M'))
        if reg and sport == 'hockey' and 'основн' not in bet.lower() and 'осн.' not in bet.lower():
            bet += ' в основное время'
        legs.append({'h': h, 'a': a, 'bet': bet, 'kef': kef, 'd': d})
        if mark: legs[-1]['mark'] = mark   # ✔️/🚫/💱, которые автор проставил в посте после матча
    if not sport and re.search(r'углов|гол[аов]?\b|обе забьют|ничь|\b1х\b|\bх2\b|мяч', low):
        sport = 'football'   # футбольные рынки, а лиги в шапке нет
    if not sport:
        return None
    if not lg:
        lg = (lgs.pop() if len(lgs) == 1 else None) if sport == 'football' else ('khl' if lgs == {'khl'} else 'nhl')
        lg = lg or 'foot'
    e = {'id': pid, 'url': 'https://t.me/jarvibet/%d' % pid, 'sport': sport, 'lg': lg,
         'kind': 'express', 'src': 'author', 'd': min(l['d'] for l in legs),
         'posted': when.strftime('%Y-%m-%d %H:%M'), 'h': '', 'a': '',
         'bet': 'Двойник' if double else 'Ставка на два матча' if len(legs) == 2 else
                'Экспресс из %d событий' % len(legs),
         'kef': float(tk.group(1).replace(',', '.')), 'pm': None, 'r': None, 'sc': '',
         'u': None, 'rid': None, 'legs': legs}
    if double:
        e['type'], e['stake'] = 'double', 10000
    return e


# ───────────── LIVE-ставка: «LIVE. / Челси - Ливерпуль / Тотал угловых больше 12 / КЭФ 1.67» ─────────────
def parse_live(pid, when, txt):
    lines = [l.strip() for l in txt.strip().split('\n') if l.strip()]
    if len(lines) < 4 or not re.match(r'^live\b', lines[0], re.I):
        return None
    m = re.match(r'^(.+?)\s+[—–-]\s+(.+?)$', lines[1])
    k = next((re.search(r'(\d+[,.]\d+)', l) for l in lines[2:] if re.match(r'^(кэф|коэф)', l, re.I)), None)
    if not m or not k:
        return None
    h, a = _unq(m.group(1)), _unq(m.group(2))
    bet = next((l for l in lines[2:] if not re.match(r'^(кэф|коэф)', l, re.I)), '')
    f = Sched.get().find(h, a, when)
    if not f or not bet:
        return None
    sport, lg, d = f
    return {'id': pid, 'url': 'https://t.me/jarvibet/%d' % pid, 'sport': sport, 'lg': lg,
            'kind': 'single', 'src': 'author', 'live': 1, 'd': d,
            'posted': when.strftime('%Y-%m-%d %H:%M'), 'h': h, 'a': a,
            'bet': bet[0].upper() + bet[1:], 'kef': float(k.group(1).replace(',', '.')),
            'pm': None, 'r': None, 'sc': '', 'u': None, 'rid': None}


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

    def emblem(self, name):
        """Эмблема по имени; «Салават» в посте — «Салават Юлаев» в данных."""
        if self.em.get(name): return self.em[name]
        return next((v for k, v in self.em.items() if v and _same(k, name)), '')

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
        days = [day, (datetime.date.fromisoformat(day) - datetime.timedelta(days=1)).isoformat(),
                (datetime.date.fromisoformat(day) + datetime.timedelta(days=1)).isoformat()]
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
        for d in days:   # «Салават» в посте — «Салават Юлаев» в данных (06.12, #1912)
            for (dd, h, a), sc in self.h.items():
                if dd == d and _same(h, leg['h']) and _same(a, leg['a']): return sc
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
    if re.search(r'фол|карточ|офсайд|сейв|аут', bet):   # статистики нет — только по итогу автора
        return None, ''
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
    # «Тотал больше 3.5 шайбы» — единицы после линии не мешают (06.12, #1912)
    bn = re.sub(r'\s+(?:шайб[аы]?|гол(?:а|ов)?|мяч(?:а|ей)?)(?=\s*(?:в основное время|осн\. время)?\s*$)', '', bet)
    num = re.search(r'([+−-]?\d+(?:[,.]\d+)?)\s*\)?\s*,?\s*(?:в основное время|осн\. время)?\s*$', bn)
    line = float(num.group(1).replace(',', '.').replace('−', '-')) if num else None
    over = 'больше' in bet or ' тб' in bet
    under = 'меньше' in bet
    side = _side(bet, leg['h'], leg['a'])
    if 'обе забьют' in bet and line is not None and (over or under):   # «Обе забьют больше 1.5» — каждая команда
        return ('w' if all((v > line) == over and v != line for v in (H, A)) else 'l'), score
    if re.search(r'(^|\s)(обе|[12]х|х2)(\s|$)| или ', bet):
        if 'обе забьют' in bet and 'больше' not in bet and 'меньше' not in bet:
            return ('w' if fin_h > 0 and fin_a > 0 else 'l'), score
        return None, ''
    mn = re.search(r'(?:забь[её]т|забросит)\s+(?:как\s+)?минимум\s+(\d+|[а-яё]+)', bet)
    if mn and side:   # «Колорадо забросит минимум 2 шайбы», «Барселона забьёт минимум два гола»
        n = int(mn.group(1)) if mn.group(1).isdigit() else WORDN.get(mn.group(1))
        if n:
            return ('w' if (H if side == 'h' else A) >= n else 'l'), score
    if 'удар' in bet or 'углов' in bet:
        key = ('sot' if 'створ' in bet or 'в ворота' in bet else 'sh') if 'удар' in bet else 'cor'
        if line is None or not (over or under): return None, ''
        if side is None and 'тотал' in bet and 'индивид' not in bet:   # общий тотал угловых/ударов
            if key not in xh or key not in xa: return None, ''
            return _cmp(float(xh[key]) + float(xa[key]), line, over), score
        st = xh if side == 'h' else xa if side == 'a' else None
        if st is None or key not in st: return None, ''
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
        if l.get('mark'):
            l['r'] = l['mark']; continue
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
        s = parse_football_single(pid, when, txt)   # LIVE-посты в статистику не идут (VSM 05.12)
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
                sc = scores.find(s['sport'], s)
                if sc is not None:
                    rr, sc2 = settle_leg(s['sport'], s, sc)
                    if rr: p['r'], p['sc'] = rr, sc2
            if p.get('r'):
                p['u'] = round(p['kef'] - 1, 2) if p['r'] == 'w' else -1.0 if p['r'] == 'l' else 0.0
        if old is None:
            s['he'], s['ae'] = scores.em.get(s['h'], ''), scores.em.get(s['a'], '')
            picks.append(s); changed += 1
            log('+ %s #%s %s %s — %s: %s %s → %s %s' % ('LIVE' if s.get('live') else 'футбол', s['id'], s['d'], s['h'], s['a'], s['bet'], s['kef'], s['r'] or 'без итога', s['sc']))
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


# ───────────── любые посты канала: новый формат ординаров, списки «в статистику», итоги-ответы ─────────────
# VSM 10.12: «всё, что выложено в канал, — в статистику автоматически; если следующий пост ссылается
# на прогноз (ответ на него), смотреть по нему, зашёл прогноз или нет».
def _clean(s):
    """Строка без эмодзи, флагов и отметок: «1️⃣ 🏴«Ливерпуль» — «Порту»🇵🇹» → «1) «Ливерпуль» — «Порту»»."""
    s = unicodedata.normalize('NFC', s)
    s = re.sub(r'(\d)️?⃣', r'\1)', s)
    out = []
    for ch in s:
        o = ord(ch)
        if (unicodedata.category(ch) in ('So', 'Sk', 'Cf', 'Mn', 'Co', 'Cn', 'Cs') or 0x1F1E6 <= o <= 0x1F1FF
                or 0xE0000 <= o <= 0xE007F or o in (0xFE0F, 0x200D)):
            continue
        out.append(ch)
    return re.sub(r'[ \t ]+', ' ', ''.join(out)).strip()


def _mark(s):
    """Отметка автора в строке: 🚫/❌ → l, 💱 (возврат) → p, ✔️/✅ → w."""
    if not s: return None
    if '🚫' in s or '❌' in s: return 'l'
    if '💱' in s: return 'p'
    if '✔' in s or '✅' in s: return 'w'
    return None


RES_L = re.compile(r'не\s+(?:зашл|зашёл|зашел|прош|сыграл|доехал)|проигр|❌|🚫')
RES_W = re.compile(r'✅|✔|зашл|зашёл|зашел|сыграл|выигр|прош[её]л|прошла|забира|есть контакт|заносим|плюс')


def is_result_head(line):
    l = (line or '').lower()
    return bool(re.match(r'^\s*(✅|❌|↩|🔄|итог)', l) or re.search(r'сыграл|не\s+зашл|не\s+прош|зашёл!|зашла!|— зашла', l))


def verdict(txt):
    """Итог из поста-ответа по первым строкам: 'w' / 'l' / 'p' / None (просто комментарий)."""
    head = [l for l in txt.split('\n') if l.strip()][:3]
    low = '\n'.join(head).lower()
    if RES_L.search(low): return 'l'
    if head and 'возврат' in head[0].lower(): return 'p'
    if RES_W.search(low): return 'w'
    return None


def _sport_lg(txt, h, a, when):
    low = txt.lower()
    f = Sched.get().find(h, a, when)
    if 'кхл' in low or 'нхл' in low or '🏒' in txt:
        sport = 'hockey'; lg = 'khl' if 'кхл' in low and 'нхл' not in low else 'nhl' if 'нхл' in low else (f and f[1])
    elif f:
        sport, lg = f[0], f[1]
    else:
        sport, lg = 'football', None
    if sport == 'football':
        lg = next((c for k, c in FLG2 if re.search(k, low)), None) or lg or 'foot'
    return sport, lg or 'nhl', (f[2] if f else None)


TEAMS_LINE = re.compile(r'^(?:\d\)\s*)?(' + NAME + r')\s+[—–-]\s+(' + NAME + r')\s*(?:[|·]\s*(.+))?$')
STAT_LINE = re.compile(r'^(' + NAME + r')\s+[—–-]\s+(' + NAME + r')\s*[,:]\s*(.+?)\s*[·—–]\s*(\d+[,.]\d+)\s*$')


def _single(pid, sub, when, txt, h, a, bet, kef, mark):
    h, a = _unq(h), _unq(a)
    sport, lg, d = _sport_lg(txt, h, a, when)
    bet = _unq(bet).strip(' .')
    e = {'id': '%d-%d' % (pid, sub) if sub else pid, 'url': 'https://t.me/jarvibet/%d' % pid,
         'sport': sport, 'lg': lg, 'kind': 'single', 'src': 'author',
         'd': d or when.strftime('%Y-%m-%d %H:%M'), 'posted': when.strftime('%Y-%m-%d %H:%M'),
         'h': h, 'a': a, 'bet': bet[0].upper() + bet[1:], 'kef': kef,
         'pm': None, 'r': None, 'sc': '', 'u': None, 'rid': None}
    if mark: e['mark'] = mark
    return e


def parse_post_singles(pid, when, txt):
    """Ординары, которых не видят старые разборы:
    • «🇪🇺 «Бетис» — «Комо» | Лига чемпионов / 📣 Индивидуальный тотал угловых «Бетиса» больше 4,5 · 1,94» (09.12, #1939);
    • строки после «Матчи, которые пойдут в статистику»: ««Бавария» — «Славия», Фора Славии по фолам (-2) · 1,83» (#1933).
    Посты-ответы, итоги и «вне статистики» не разбираются."""
    if pid in REPLY:
        return []
    rawl = txt.split('\n')
    lines = [_clean(l) for l in rawl]
    low = txt.lower()
    if not any(lines) or '#итог' in low or is_result_head(next((l for l in rawl if l.strip()), '')):
        return []
    out = []
    # список «в статистику» внутри поста «Моё мнение…»
    st = next((i for i, l in enumerate(lines) if 'в статистик' in l.lower() and 'вне статистик' not in l.lower()), None)
    if st is not None:
        for i in range(st + 1, len(lines)):
            m = STAT_LINE.match(lines[i])
            if m:
                out.append(_single(pid, len(out) + 1, when, txt, m.group(1), m.group(2), m.group(3),
                                   float(m.group(4).replace(',', '.')), _mark(rawl[i])))
            elif lines[i] and out:
                break
        return out
    if 'вне статистик' in low or 'экспресс' in low[:200] or 'двойник' in low[:200]:
        return []
    nz = [i for i, l in enumerate(lines) if l]
    for n, i in enumerate(nz[:2]):
        m = TEAMS_LINE.match(lines[i])
        if not m:
            continue
        for j in nz[n + 1:n + 3]:
            r = BET_KEF.match(lines[j]) or BET_KEF_IN.match(lines[j])
            if r and not TEAMS_LINE.match(lines[j]):
                return [_single(pid, 0, when, txt, m.group(1), m.group(2), r.group(1),
                                float(r.group(2).replace(',', '.')), _mark(rawl[j]))]
        break
    return out


def _units(r, kef):
    return round((kef or 0) - 1, 2) if r == 'w' else -1.0 if r == 'l' else 0.0


def sync_post_singles(picks, posts, scores=None, log=print):
    """Новые ординары из постов нового формата → picks (r из отметки автора, иначе «Ждём итог»)."""
    ids = {str(p.get('id')) for p in picks if p.get('id')}
    keys = {(p.get('h'), p.get('a'), (p.get('d') or '')[:10]) for p in picks if p.get('kind') == 'single'}
    changed = 0
    for pid in sorted(posts):
        when, txt = posts[pid]
        for e in parse_post_singles(pid, when, txt):
            mark = e.pop('mark', None)
            old = next((p for p in picks if str(p.get('id')) == str(e['id'])), None)
            if old is not None:
                if mark and old.get('r') not in ('w', 'l', 'p'):
                    old['r'], old['u'] = mark, _units(mark, old.get('kef'))
                    changed += 1; log('= ординар #%s рассчитан по отметке автора: %s' % (old['id'], mark))
                continue
            if str(e['id']) in EXCLUDE_IDS or str(pid) in EXCLUDE_IDS or (e['h'], e['a'], e['d'][:10]) in keys:
                continue
            if mark:
                e['r'], e['u'] = mark, _units(mark, e['kef'])
            if scores: e['he'], e['ae'] = scores.emblem(e['h']), scores.emblem(e['a'])
            picks.append(e); ids.add(str(e['id'])); keys.add((e['h'], e['a'], e['d'][:10])); changed += 1
            log('+ ординар #%s %s %s — %s: %s %s → %s' % (e['id'], e['d'], e['h'], e['a'], e['bet'], e['kef'], e['r'] or 'ждём итог'))
    return changed


UNLINKED = []   # итоги, для которых прогноз в ленте не разобрался (для отчёта)


def apply_post_results(picks, posts, log=print):
    """Итог к прогнозу по посту-ответу (или посту «✅ Экспресс … за 2,00 — сыграл!» без ответа)."""
    by_id = {}
    for p in picks:
        if p.get('id'): by_id.setdefault(str(p['id']), p)
    changed = 0
    for pid in sorted(posts):
        when, txt = posts[pid]
        r = None
        tgt = None
        if pid in REPLY:
            r = verdict(txt)
            if not r: continue
            tgt = by_id.get(str(REPLY[pid]))
            if tgt is None:
                src = posts.get(REPLY[pid], (None, ''))[1].lower()
                if 'прогноз:' in src:   # ординар старого формата — его итог ведёт бот (stats/published.json)
                    continue
                if REPLY[pid] not in [x[1] for x in UNLINKED] and str(REPLY[pid]) not in EXCLUDE_IDS:
                    UNLINKED.append((pid, REPLY[pid], r))
                continue
        else:
            first = next((l for l in txt.split('\n') if l.strip()), '')
            fl = first.lower()
            if not (('экспресс' in fl or 'двойник' in fl) and is_result_head(first)):
                continue
            r = verdict(txt)
            k = re.search(r'(?:за|кэф|коэффициент)\s*[—–:-]?\s*(\d+[,.]\d+)', fl)
            if not r or not k: continue
            kef = float(k.group(1).replace(',', '.'))
            lo = (when - datetime.timedelta(days=4)).strftime('%Y-%m-%d %H:%M')
            cand = [p for p in picks if p.get('kind') == 'express' and p.get('kef') and abs(p['kef'] - kef) < 0.006
                    and lo <= (p.get('posted') or p['d'])[:16] <= when.strftime('%Y-%m-%d %H:%M')]
            if not cand: continue
            tgt = max(cand, key=lambda p: p.get('posted') or p['d'])
        if tgt.get('r') in ('w', 'l', 'p'):
            continue
        sc = re.search(r'(\d{1,2}:\d{1,2})', next((l for l in txt.split('\n') if l.strip()), ''))
        tgt['r'], tgt['u'], tgt['rid'] = r, _units(r, tgt.get('kef')), pid
        if sc and tgt.get('kind') == 'single': tgt['sc'] = sc.group(1)
        changed += 1
        log('= #%s рассчитан по посту #%s: %s' % (tgt.get('id'), pid, r))
    for pid, y, r in UNLINKED:
        log('! пост #%s — итог (%s) к посту #%s, но прогноз #%s автосинк не разобрал' % (pid, r, y, y))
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
                for ol in old.get('legs') or []:   # отметки ✔️/🚫, проставленные автором в посте позже
                    nl = next((l for l in e['legs'] if (l['h'], l['a']) == (ol['h'], ol['a']) and l.get('mark')), None)
                    if nl and not ol.get('r'): ol['mark'] = nl['mark']
                settle_express(old, scores)
                if old.get('r'):
                    changed += 1; log('= экспресс #%s рассчитан: %s' % (old['id'], old['r']))
            continue
        for l in e['legs']:
            l['he'], l['ae'] = scores.emblem(l['h']), scores.emblem(l['a'])
        settle_express(e, scores)
        picks.append(e); changed += 1
        log('+ экспресс #%s %s %s кэф %s → %s  [%s]' % (
            e['id'], e['d'], e['lg'], e['kef'], e['r'] or 'без итога',
            '; '.join('%s—%s: %s %s %s' % (l['h'], l['a'], l['bet'], l.get('sc') or '', l.get('r') or '?') for l in e['legs'])))
    try:
        changed += sync_football_singles(picks, posts, scores, log)
    except Exception as err:   # ординары футбола не должны ломать экспрессы
        log('футбольные ординары: ошибка %s' % err)
    try:
        changed += sync_post_singles(picks, posts, scores, log)
    except Exception as err:
        log('ординары нового формата: ошибка %s' % err)
    try:
        changed += apply_post_results(picks, posts, log)
    except Exception as err:
        log('итоги по постам-ответам: ошибка %s' % err)
    changed += pin_stakes(picks, log)
    # уже записанные, но ещё не рассчитанные экспрессы (на случай, если лента не открылась)
    for old in ex:
        if old.get('r') not in ('w', 'l', 'p') and old.get('legs'):
            settle_express(old, scores)
            if old.get('r'):
                changed += 1; log('= экспресс #%s рассчитан: %s' % (old.get('id'), old['r']))
    return changed
