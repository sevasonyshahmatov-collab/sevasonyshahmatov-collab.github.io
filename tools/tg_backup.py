#!/usr/bin/env python3
"""Резервные посты канала: собрать из данных репозитория и прислать в Телеграм, если бот с сервера не отправил.

Что собирается (всё — только из данных модели и линии, без выдумок):
  itog  — итоги вчерашних прогнозов канала (data/results.json), с 09:00 МСК
  md    — «Матчи дня» по лигам (шаблон «Подиум» draft/tg/md2), КХЛ с 08:00, футбол с 09:00, НХЛ с 14:00
  pred  — сводный прогноз модели по лиге (data/model.json + data/lines.json): КХЛ и футбол 07:00, НХЛ 14:00
  exp   — экспресс модели из 3 событий (или «двойник», если подходящих 2): КХЛ и футбол 07:00, НХЛ 14:00

pred и exp приходят всегда (заранее, до матчей). Для md и itog смотрим ленту t.me/s/jarvibet:
если похожий пост сегодня уже вышел — не шлём.
Отправленное записываем в data/tg-backup/state.json, чтобы не прислать дважды.
Картинки рисует tools/tg_render.js (страница draft/tg/auto/card.html, 2160×2700).

Запуск:
  python3 tools/tg_backup.py build [--date 2026-12-10] [--all]   # собрать draft/tg/auto/last.json (без отправки)
  python3 tools/tg_backup.py send                                  # отправить то, что собрано и ещё не отправлено
Токен и чат — только из переменных окружения TG_BOT_TOKEN, TG_CHAT_ID (GitHub Secrets).
"""
import datetime as dt, html, json, os, re, sys, urllib.request, urllib.parse, uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MSK = dt.timezone(dt.timedelta(hours=3))
OUT = os.path.join(ROOT, 'draft', 'tg', 'auto', 'last.json')
STATE = os.path.join(ROOT, 'data', 'tg-backup', 'state.json')
IMG = os.path.join(ROOT, 'draft', 'tg', 'auto', 'out')
FEED = 'https://t.me/s/jarvibet'

LG = {'nhl': 'НХЛ', 'khl': 'КХЛ', 'epl': 'АПЛ', 'laliga': 'Ла Лига', 'seriea': 'Серия А', 'bundesliga': 'Бундеслига',
      'ligue1': 'Лига 1', 'rpl': 'РПЛ', 'ucl': 'Лига чемпионов', 'uel': 'Лига Европы', 'portugal': 'Португалия'}
TAG = {'nhl': 'нхл', 'khl': 'кхл', 'epl': 'апл', 'laliga': 'лалига', 'seriea': 'сериеа', 'bundesliga': 'бундеслига',
       'ligue1': 'лига1', 'rpl': 'рпл', 'ucl': 'лигачемпионов', 'uel': 'лигаевропы', 'portugal': 'португалия'}
HOCKEY = {'nhl', 'khl'}
# во сколько (МСК) пост должен был выйти: «вид» → {лига|футбол: час}
# прогнозы приходят заранее, до игрового дня: КХЛ и футбол — утром, НХЛ (ночные матчи) — днём
DUE = {'itog': {'*': 9.0},
       'md': {'khl': 8.0, 'nhl': 14.0, 'foot': 9.0},
       'pred': {'khl': 7.0, 'nhl': 14.0, 'foot': 7.0},
       'exp': {'khl': 7.0, 'nhl': 14.0, 'foot': 7.0}}
# прогнозы и экспресс модели VSM получает всегда (10.12: «чтобы приходили перед каждым игровым днём»),
# матчи дня и итоги — только если бот их в канал не выложил
ALWAYS = {'pred', 'exp'}
PER = {'pred': 6, 'itog': 7}  # строк на одну картинку


def load(p, d=None):
    try:
        with open(os.path.join(ROOT, p), encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return d


def kf(v):
    return ('%.2f' % v).replace('.', ',')


def pct(p):
    return int(p * 100 + 0.5)


def ln(v):  # 5.5 → «5,5»
    return ('%g' % v).replace('.', ',')


def pdt(s):
    return dt.datetime.strptime(s[:16], '%Y-%m-%d %H:%M').replace(tzinfo=MSK)


def group(lg):
    return lg if lg in HOCKEY else 'foot'


# ---------- лента канала: что бот уже выложил сегодня ----------
def feed_today(day):
    """Список текстов постов канала за дату day (МСК). None — ленту прочитать не удалось."""
    try:
        req = urllib.request.Request(FEED, headers={'User-Agent': 'Mozilla/5.0 (jarvis-tg-backup)'})
        page = urllib.request.urlopen(req, timeout=25).read().decode('utf-8', 'replace')
    except Exception as e:
        print('лента канала недоступна:', e)
        return None
    posts = []
    for blk in page.split('tgme_widget_message_wrap')[1:]:
        m = re.search(r'<time datetime="([^"]+)"', blk)
        if not m:
            continue
        t = dt.datetime.fromisoformat(m.group(1)).astimezone(MSK)
        if t.date() != day:
            continue
        tx = re.search(r'js-message_text[^>]*>(.*?)</div>', blk, re.S)
        txt = html.unescape(re.sub(r'<[^>]+>', ' ', tx.group(1))) if tx else ''
        posts.append(re.sub(r'\s+', ' ', txt).lower())
    print('постов в ленте за', day, ':', len(posts))
    return posts


def lg_words(lgs):
    w = []
    for lg in lgs:
        w += [LG[lg].lower(), '#' + TAG[lg]] if lg in LG else [lg]
    if 'foot' in lgs or any(l not in HOCKEY for l in lgs):
        w += ['футбол', '#футбол']
    return w


def bot_posted(kind, lgs, posts):
    if posts is None:
        return False  # ленты нет — лучше прислать (идёт в личку, дубль не страшен)
    lw = lg_words(lgs)
    for p in posts:
        has_lg = any(w in p for w in lw)
        if kind == 'itog' and re.search(r'#итог|зашл|не прош|не зашл|сыграл|итоги', p):
            return True
        if kind == 'md' and has_lg and ('время московское' in p or 'матчи дня' in p or 'расписание' in p):
            return True
        if kind == 'pred' and has_lg and ('прогноз' in p or 'кэф' in p) and 'экспресс' not in p:
            return True
        if kind == 'exp' and has_lg and ('экспресс' in p or 'двойник' in p):
            return True
    return False


# ---------- модель: варианты ставок по матчу ----------
def options(m, M, L):
    """[(текст ставки, короткая метка, вероятность, кэф)] — только где есть и шанс модели, и кэф линии."""
    mo, li = M.get(m['key']) or {}, L.get(m['key']) or {}
    h, a, out = m['hn'], m['an'], []

    def add(txt, short, p, k):
        if p and k and k > 1.01:
            out.append({'bet': txt, 'short': short, 'p': round(p, 3), 'kef': round(k, 2)})
    if m['lg'] in HOCKEY:
        add('%s победит в основное время' % h, 'П1', mo.get('p1'), li.get('p1'))
        add('%s победит в основное время' % a, 'П2', mo.get('p2'), li.get('p2'))
        add('%s победит (с ОТ и буллитами)' % h, 'П1 с ОТ', mo.get('w1'), li.get('fin1'))
        add('%s победит (с ОТ и буллитами)' % a, 'П2 с ОТ', mo.get('w2'), li.get('fin2'))
    else:
        add('%s победит' % h, 'П1', mo.get('p1'), li.get('p1'))
        add('Ничья', 'Х', mo.get('x'), li.get('x'))
        add('%s победит' % a, 'П2', mo.get('p2'), li.get('p2'))
    tot = li.get('tot')
    if tot is not None:
        po = (mo.get('totals') or {}).get('%.1f' % tot)
        if po is None and mo.get('tot') == tot:
            po = mo.get('over')
        if po is not None:
            sfx = ' в основное время' if m['lg'] in HOCKEY else ''
            add('Тотал больше %s%s' % (ln(tot), sfx), 'ТБ %s' % ln(tot), po, li.get('over'))
            add('Тотал меньше %s%s' % (ln(tot), sfx), 'ТМ %s' % ln(tot), 1 - po, li.get('under'))
    return out


def best_pick(opts):
    """Ставка модели: самый большой перевес (шанс × кэф), но шанс не ниже 45 %."""
    c = [o for o in opts if o['p'] >= 0.45]
    if not c:
        return None
    b = max(c, key=lambda o: o['p'] * o['kef'])
    return b if b['p'] * b['kef'] >= 1.0 else None


def match_row(m, L):
    li = L.get(m['key']) or {}
    t = (li.get('start') or m['t'])[:16]
    em = 'assets/em/' if m['lg'] in HOCKEY else 'assets/fc/'
    return {'key': m['key'], 'lg': m['lg'], 't': t, 'h': m['hn'], 'a': m['an'],
            'he': em + m['h'] + '.webp', 'ae': em + m['a'] + '.webp', 'hs': m['h'], 'as': m['a']}


def chunks(a, n):
    k = -(-len(a) // n)
    per = -(-len(a) // k) if k else n
    return [a[i:i + per] for i in range(0, len(a), per)]


# ---------- сборка постов на дату ----------
def build(day, now, force=False):
    T, M, L = load('data/today.json', {}), load('data/model.json', {}), load('data/lines.json', {})
    R = load('data/results.json', {})
    w0 = dt.datetime.combine(day, dt.time(10, 0), MSK)
    w1 = w0 + dt.timedelta(days=1)
    tonight = [m for m in T.get('matches', []) if w0 <= pdt((L.get(m['key']) or {}).get('start') or m['t']) < w1]
    by = {}
    for m in tonight:
        by.setdefault(m['lg'], []).append(m)
    for v in by.values():
        v.sort(key=lambda m: m['t'])
    posts = []

    def due(kind, g):
        h = DUE[kind].get(g, DUE[kind].get('*'))
        return force or now >= dt.datetime.combine(day, dt.time(0, 0), MSK) + dt.timedelta(hours=h)

    def future(ms):  # не присылаем прогноз на уже начавшиеся матчи
        return [m for m in ms if force or pdt(m['t']) > now]

    # итоги вчерашнего дня
    if due('itog', '*'):
        y0 = w0 - dt.timedelta(days=1)
        picks = [p for p in R.get('picks', []) if p.get('d') and y0 <= pdt(p['d']) < w0]
        picks.sort(key=lambda p: (p.get('d'), str(p.get('id'))))
        if picks:
            rows = []
            for p in picks:
                legs = [{'h': g['h'], 'a': g['a'], 'bet': g['bet'], 'kef': g.get('kef'), 'r': g.get('r'), 'sc': g.get('sc', ''),
                         'he': g.get('he', ''), 'ae': g.get('ae', '')} for g in p.get('legs') or []]
                rows.append({'lg': p.get('lg'), 'kind': p.get('kind'), 'h': p.get('h') or '', 'a': p.get('a') or '',
                             'he': p.get('he', ''), 'ae': p.get('ae', ''), 'bet': p.get('bet'), 'kef': p.get('kef'),
                             'r': p.get('r'), 'sc': p.get('sc', ''), 'legs': legs})
            w = sum(1 for r in rows if r['r'] == 'w')
            l = sum(1 for r in rows if r['r'] == 'l')
            wait = sum(1 for r in rows if not r['r'])
            ico = {'w': '✅', 'l': '❌', 'p': '↩️'}
            lines = ['<b>Итоги за %s</b>' % y0.strftime('%d.%m'), '']
            for r in rows:
                parts = [('%s — %s' % (r['h'], r['a'])) if r['h'] else '', r['bet'] or '',
                         kf(r['kef']) if r['kef'] else '', r['sc'] or '']
                lines.append('%s %s' % (ico.get(r['r'], '⏳'), ' · '.join(x for x in parts if x)))
                for g in r['legs']:
                    gi = ico.get(g['r']) or ('✅' if r['r'] == 'w' else '▫️')
                    lines.append('   %s %s — %s · %s%s' % (gi, g['h'], g['a'], g['bet'],
                                                          (' · %s' % kf(g['kef'])) if g.get('kef') else ''))
            lines += ['', 'Зашло %d из %d' % (w, w + l) + (', ждём итог: %d' % wait if wait else ''),
                      'Вся статистика — jarvisbet.ru/results.html']
            posts.append({'id': '%s|itog' % day, 'kind': 'itog', 'title': 'Итоги дня', 'lg': 'all',
                          'date': y0.strftime('%Y-%m-%d'), 'rows': rows, 'score': [w, l, wait],
                          'pages': len(chunks(rows, PER['itog'])), 'text': '\n'.join(lines)})

    for lg, ms in sorted(by.items(), key=lambda x: (x[0] not in HOCKEY, x[0])):
        g = group(lg)
        name = LG.get(lg, lg.upper())
        # матчи дня — шаблон md2 группирует по дате начала
        if due('md', g) and future(ms):
            ds = sorted({m['t'][:10] for m in ms})
            cards = []
            for d in ds:
                n = sum(1 for m in ms if m['t'][:10] == d)
                k = -(-n // 8)
                cards += [{'tpl': 'md2', 'url': 'draft/tg/md2/?lg=%s&d=%s&p=%d' % (lg, d, i + 1)} for i in range(k)]
            lines = ['<b>%s · Матчи дня</b>' % name, '']
            for m in ms:
                li = L.get(m['key']) or {}
                t = (li.get('start') or m['t'])[11:16]
                k3 = ' · '.join(kf(li[x]) for x in ('p1', 'x', 'p2') if li.get(x))
                lines.append('%s | %s — %s%s' % (t, m['hn'], m['an'], ('  (%s)' % k3) if k3 else ''))
            lines += ['', 'Время московское · #%s #матчидня' % TAG.get(lg, lg)]
            posts.append({'id': '%s|md|%s' % (day, lg), 'kind': 'md', 'lg': lg, 'title': 'Матчи дня', 'cards': cards,
                          'text': '\n'.join(lines)})
        # сводный прогноз модели
        fm = future(ms)
        if due('pred', g) and fm:
            rows = []
            for m in fm:
                o = options(m, M, L)
                if not o:
                    continue
                r = match_row(m, L)
                r['pick'] = best_pick(o)
                fav = [x for x in o if x['short'] in (('П1 с ОТ', 'П2 с ОТ') if lg in HOCKEY else ('П1', 'Х', 'П2'))]
                r['fav'] = max(fav, key=lambda x: x['p']) if fav else None
                rows.append(r)
            if rows:
                lines = ['<b>%s · Прогнозы модели JARVIS</b>' % name, '']
                for r in rows:
                    lines.append('<b>%s — %s</b> · %s' % (r['h'], r['a'], r['t'][11:16]))
                    if r['fav'] and r['fav'] != r['pick']:
                        lines.append('Фаворит: %s — %d%% · кэф %s' % (r['fav']['bet'], pct(r['fav']['p']), kf(r['fav']['kef'])))
                    if r['pick']:
                        lines.append('★ Ставка модели: %s — %d%% · кэф %s' % (r['pick']['bet'], pct(r['pick']['p']), kf(r['pick']['kef'])))
                    lines.append('')
                lines += ['Шансы по модели, кэфы линии на момент публикации. Время московское.',
                          'Расчёты, а не гарантия результата. 18+', '#%s #прогноз #jarvibet' % TAG.get(lg, lg)]
                posts.append({'id': '%s|pred|%s' % (day, lg), 'kind': 'pred', 'lg': lg, 'title': 'Прогнозы модели',
                              'rows': rows, 'pages': len(chunks(rows, PER['pred'])), 'text': '\n'.join(lines)})

    # экспресс модели: по группе (КХЛ / НХЛ / весь футбол вместе)
    groups = {}
    for lg, ms in by.items():
        groups.setdefault(group(lg), []).extend(ms)
    for g, ms in groups.items():
        fm = future(ms)
        if not (due('exp', g) and fm):
            continue
        legs = []
        for m in fm:
            c = [o for o in options(m, M, L) if 1.25 <= o['kef'] <= 1.9 and o['p'] >= 0.6]
            if c:
                o = max(c, key=lambda o: (o['p'] * o['kef'], o['p']))
                r = match_row(m, L)
                r.update(o)
                legs.append(r)
        legs.sort(key=lambda x: -x['p'] * x['kef'])
        legs = sorted(legs[:3], key=lambda x: x['t'])
        if len(legs) < 2:
            continue
        tk, tp = 1.0, 1.0
        for x in legs:
            tk *= x['kef']
            tp *= x['p']
        lgs = sorted({x['lg'] for x in legs})
        name = 'Футбол' if g == 'foot' else LG[g]
        title = 'Экспресс модели' if len(legs) >= 3 else 'Двойник модели'
        lines = ['<b>%s · %s</b>' % (name, title), '']
        for i, x in enumerate(legs, 1):
            lines.append('%d. %s — %s · %s%s' % (i, x['h'], x['a'], x['t'][11:16],
                                               (' · ' + LG.get(x['lg'], '')) if g == 'foot' else ''))
            lines.append('   %s — %d%% · кэф %s' % (x['bet'], pct(x['p']), kf(x['kef'])))
        lines += ['', '<b>Общий кэф: %s</b> · шанс по модели %d%%' % (kf(tk), pct(tp)),
                  'Отбор: самые надёжные по модели события с кэфом 1,25–1,90.',
                  'Расчёты, а не гарантия результата. 18+',
                  ' '.join('#' + TAG.get(l, l) for l in lgs) + ' #экспресс #jarvibet']
        posts.append({'id': '%s|exp|%s' % (day, g), 'kind': 'exp', 'lg': g, 'title': title, 'legs': legs,
                      'total': round(tk, 2), 'chance': round(tp, 3), 'text': '\n'.join(lines)})

    for p in posts:  # картинки для каждого поста
        if p['kind'] != 'md':
            p['cards'] = [{'tpl': 'auto', 'url': 'draft/tg/auto/card.html?id=%s&p=%d' % (urllib.parse.quote(p['id']), i + 1)}
                          for i in range(p.get('pages', 1))]
    return posts


# ---------- отправка ----------
def tg(method, fields, files=None):
    tok = os.environ['TG_BOT_TOKEN']
    url = 'https://api.telegram.org/bot%s/%s' % (tok, method)
    b = uuid.uuid4().hex
    body = b''
    for k, v in fields.items():
        body += ('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (b, k, v)).encode()
    for k, path in (files or {}).items():
        with open(path, 'rb') as f:
            data = f.read()
        body += ('--%s\r\nContent-Disposition: form-data; name="%s"; filename="%s"\r\nContent-Type: image/png\r\n\r\n'
                 % (b, k, os.path.basename(path))).encode() + data + b'\r\n'
    body += ('--%s--\r\n' % b).encode()
    req = urllib.request.Request(url, body, {'Content-Type': 'multipart/form-data; boundary=' + b})
    try:
        r = json.loads(urllib.request.urlopen(req, timeout=60).read())
    except urllib.error.HTTPError as e:
        r = json.loads(e.read() or b'{}')
    if not r.get('ok'):
        raise RuntimeError('%s: %s' % (method, r.get('description')))
    return r


def send_post(p, chat, feed=True):
    imgs = [os.path.join(IMG, '%s-%d.png' % (re.sub(r'\W', '_', p['id']), i + 1)) for i in range(len(p['cards']))]
    imgs = [x for x in imgs if os.path.exists(x)]
    head = ('🛟 <i>Резервная отправка из репозитория: %s</i>\n\n'
            % ('прогноз модели на игровой день' if p['kind'] in ALWAYS else
               'в канале этого поста сегодня нет' if feed else 'ленту канала проверить не удалось'))
    # в канал/группу (id начинается с -100) — без служебной пометки, только сам пост
    text = (p['text'] if str(chat).startswith('-') else head + p['text'])
    cap = text if len(text) <= 1024 else None
    if len(imgs) == 1:
        tg('sendPhoto', dict({'chat_id': chat, 'parse_mode': 'HTML'}, **({'caption': cap} if cap else {})), {'photo': imgs[0]})
    elif imgs:
        media = [dict({'type': 'photo', 'media': 'attach://f%d' % i},
                      **({'caption': cap, 'parse_mode': 'HTML'} if cap and i == 0 else {})) for i in range(len(imgs[:10]))]
        tg('sendMediaGroup', {'chat_id': chat, 'media': json.dumps(media, ensure_ascii=False)},
           {'f%d' % i: x for i, x in enumerate(imgs[:10])})
    if not imgs or not cap:
        tg('sendMessage', {'chat_id': chat, 'text': text[:4096], 'parse_mode': 'HTML', 'disable_web_page_preview': 'true'})


def main():
    a = sys.argv[1:]
    cmd = a[0] if a else 'build'
    now = dt.datetime.now(MSK)
    if '--now' in a:
        now = dt.datetime.fromisoformat(a[a.index('--now') + 1]).replace(tzinfo=MSK)
    day = now.date()
    if '--date' in a:
        day = dt.date.fromisoformat(a[a.index('--date') + 1])
    state = load('data/tg-backup/state.json', {}) or {}
    sent = state.setdefault('sent', {})
    if cmd == 'build':
        posts = build(day, now, force='--all' in a)
        feed = None if '--all' in a else feed_today(day)
        for p in posts:
            kind, lg = p['kind'], p['lg']
            lgs = [lg] if lg not in ('foot', 'all') else ([x['lg'] for x in p.get('legs', [])] or ['foot'])
            p['status'] = ('sent' if p['id'] in sent else
                           'bot' if kind not in ALWAYS and bot_posted(kind, lgs, feed) else 'todo')
        out = {'built': now.strftime('%Y-%m-%d %H:%M'), 'day': str(day), 'feed': feed is not None, 'posts': posts}
        prev = load('draft/tg/auto/last.json', {}) or {}
        sig = lambda d: sorted((p['id'], p.get('status')) for p in d.get('posts', []))
        changed = sig(prev) != sig(out)
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        with open(OUT, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
        for p in posts:
            print('%-28s %s' % (p['id'], p['status']))
        todo = [p['id'] for p in posts if p['status'] == 'todo']
        print('к отправке:', len(todo))
        if os.environ.get('GITHUB_OUTPUT'):
            with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
                f.write('todo=%d\nchanged=%d\n' % (len(todo), changed))
    elif cmd == 'send':
        tok, chat = os.environ.get('TG_BOT_TOKEN'), os.environ.get('TG_CHAT_ID')
        if not tok or not chat:
            print('секреты TG_BOT_TOKEN / TG_CHAT_ID не заданы — отправку пропускаем')
            return
        out = load('draft/tg/auto/last.json', {})
        n, failed = 0, False
        for p in out.get('posts', []):
            if p.get('status') != 'todo' or p['id'] in sent:
                continue
            try:
                for c in [x.strip() for x in chat.split(',') if x.strip()]:
                    send_post(p, c, out.get('feed', True))
            except Exception as e:  # один пост не ушёл — остальные всё равно шлём, этот повторим в следующий запуск
                print('НЕ отправлено:', p['id'], e)
                failed = True
                continue
            sent[p['id']] = now.strftime('%Y-%m-%d %H:%M')
            p['status'] = 'sent'
            n += 1
            print('отправлено:', p['id'])
        # чистим старые отметки (дольше 10 дней)
        lim = str(day - dt.timedelta(days=10))
        state['sent'] = {k: v for k, v in sent.items() if k[:10] >= lim}
        os.makedirs(os.path.dirname(STATE), exist_ok=True)
        with open(STATE, 'w', encoding='utf-8') as f:
            json.dump(state, f, ensure_ascii=False, indent=1)
        with open(OUT, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
        print('отправлено постов:', n)
        if failed:
            sys.exit(1)


if __name__ == '__main__':
    main()
