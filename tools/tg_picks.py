#!/usr/bin/env python3
"""Резервные посты-прогнозы в формате бота @jarviskaper_bot — без Claude, только из данных репозитория.

Нужны на случай, когда сервер (/opt/jarvis) не прислал владельцу прогнозы (10.12: у Claude на сервере кончился лимит).
Формат поста — как у сервера (team/picks/README.md, шаг 5):

    НХЛ · 12 декабря · 03:00 МСК
    <b>Филадельфия — Калгари</b>

    Прогноз: <b>тотал матча больше 5,5 в основное время</b>
    Кэф: <b>1,75</b>

    <blockquote>обоснование от первого лица, 7–8 строк</blockquote>

    <i>строка-завершение</i>

    #нхл #прогноз #jarvibet

Ставка — правило владельца: самая вероятная ставка с кэфом от 1,6 (вероятности — модель сайта data/model.json,
кэфы — data/lines.json). В один день стараемся брать разные виды ставок.
Обоснование собирается из фактов data/<лига>-<день>.json (последние 3 матча, место, очки, разница шайб)
и вероятности модели — ничего, чего нет в данных, в текст не попадает.

Запуск:  python3 tools/tg_picks.py nhl 2026-12-11      → draft/tg/auto/picks-nhl.json
         (игровой день НХЛ = дата по Нью-Йорку; матчи начинаются ночью следующего числа по Москве)
"""
import datetime as dt, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
LGN = {'nhl': 'НХЛ', 'khl': 'КХЛ'}
MIN_KEF = 1.6

# родительный падеж: «победа Бостона», «итоговая победа Тампы»
GEN = {
    'Анахайм': 'Анахайма', 'Бостон': 'Бостона', 'Каролина': 'Каролины', 'Коламбус': 'Коламбуса', 'Даллас': 'Далласа',
    'Детройт': 'Детройта', 'Эдмонтон': 'Эдмонтона', 'Флорида': 'Флориды', 'Лос-Анджелес': 'Лос-Анджелеса',
    'Миннесота': 'Миннесоты', 'Монреаль': 'Монреаля', 'Нэшвилл': 'Нэшвилла', 'Айлендерс': '«Айлендерс»',
    'Рейнджерс': '«Рейнджерс»', 'Оттава': 'Оттавы', 'Филадельфия': 'Филадельфии', 'Питтсбург': 'Питтсбурга',
    'Сиэтл': 'Сиэтла', 'Сент-Луис': 'Сент-Луиса', 'Тампа-Бэй': 'Тампы', 'Юта': 'Юты', 'Ванкувер': 'Ванкувера',
    'Вегас': 'Вегаса', 'Вашингтон': 'Вашингтона', 'Виннипег': 'Виннипега',
    'Авангард': 'Авангарда', 'Автомобилист': 'Автомобилиста', 'Адмирал': 'Адмирала', 'Ак Барс': 'Ак Барса',
    'Амур': 'Амура', 'Барыс': 'Барыса', 'Лада': 'Лады', 'Локомотив': 'Локомотива', 'Металлург': 'Металлурга',
    'Нефтехимик': 'Нефтехимика', 'Салават Юлаев': 'Салавата Юлаева', 'Северсталь': 'Северстали', 'Сибирь': 'Сибири',
    'Спартак': 'Спартака', 'Трактор': 'Трактора', 'Шанхайские Драконы': 'Шанхайских Драконов',
}


def gen(n):
    return GEN.get(n, n)


def load(p, d=None):
    try:
        with open(os.path.join(ROOT, p), encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return d


def kf(v):
    return ('%.2f' % v).replace('.', ',')


def ln(v):
    return ('%g' % v).replace('.', ',')


def pct(p):
    return int(p * 100 + 0.5)


def options(m, lg, M, L):
    mo, li = M.get(m['key']) or {}, L.get(m['key']) or {}
    h, a, out = m['hn'], m['an'], []
    reg = ' в основное время' if lg == 'nhl' else ''

    def add(kind, bet, p, k, side=None):
        if p and k:
            out.append({'kind': kind, 'bet': bet, 'p': p, 'kef': round(k, 2), 'side': side})
    add('win', 'победа %s в основное время' % gen(h), mo.get('p1'), li.get('p1'), 'h')
    add('win', 'победа %s в основное время' % gen(a), mo.get('p2'), li.get('p2'), 'a')
    add('fin', 'итоговая победа %s' % gen(h), mo.get('w1'), li.get('fin1'), 'h')
    add('fin', 'итоговая победа %s' % gen(a), mo.get('w2'), li.get('fin2'), 'a')
    tot = li.get('tot')
    if tot is not None and float(tot) != int(tot):          # азиатские тоталы (6,0) модель не считает — пропускаем
        po = (mo.get('totals') or {}).get('%.1f' % tot)
        if po is not None:
            add('tot', 'тотал матча больше %s%s' % (ln(tot), reg), po, li.get('over'))
            add('tot', 'тотал матча меньше %s%s' % (ln(tot), reg), 1 - po, li.get('under'))
    return out


def choose(opts, used):
    """Самая вероятная ставка с кэфом от 1,6; если такой вид уже взят сегодня — следующая другого вида не дальше 5 п. п."""
    c = sorted([o for o in opts if o['kef'] >= MIN_KEF and o['p'] >= 0.45], key=lambda o: -o['p'])
    if not c:
        return None
    best = c[0]
    if used.get(best['kind'], 0) >= 2:
        alt = [o for o in c[1:] if o['kind'] != best['kind'] and best['p'] - o['p'] <= 0.05]
        if alt:
            return alt[0]
    return best


# ---------- факты → обоснование ----------
def plural(n, one, few, many):
    n = abs(int(n))
    return one if n % 10 == 1 and n % 100 != 11 else few if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14 else many


def acc(bet):  # «беру итоговую победу …», «беру победу …», «беру тотал …»
    return bet.replace('итоговая победа', 'итоговую победу', 1) if bet.startswith('итоговая') else \
        ('победу' + bet[6:] if bet.startswith('победа') else bet)


def last_line(name, f):
    games = f.get('last3') or []
    if len(games) < 3:
        return ''
    w = sum(1 for x in games if x['res'] == 'В')
    lead = {3: 'три победы подряд', 2: 'две победы в трёх последних матчах',
            1: 'одна победа в трёх последних матчах', 0: 'три поражения подряд'}[w]
    sc = ', '.join('%s %s %s' % (x['score'], 'дома с' if x['home'] else 'в гостях у', gen(x['opp']) if not x['home'] else ins(x['opp']))
                   for x in games)
    return 'У %s %s: %s.' % (gen(name), lead, sc)


# творительный падеж: «дома с Бостоном»
INS = {'Анахайм': 'Анахаймом', 'Бостон': 'Бостоном', 'Каролина': 'Каролиной', 'Коламбус': 'Коламбусом', 'Даллас': 'Далласом',
       'Детройт': 'Детройтом', 'Эдмонтон': 'Эдмонтоном', 'Флорида': 'Флоридой', 'Лос-Анджелес': 'Лос-Анджелесом',
       'Миннесота': 'Миннесотой', 'Монреаль': 'Монреалем', 'Нэшвилл': 'Нэшвиллом', 'Айлендерс': '«Айлендерс»',
       'Рейнджерс': '«Рейнджерс»', 'Оттава': 'Оттавой', 'Филадельфия': 'Филадельфией', 'Питтсбург': 'Питтсбургом',
       'Сиэтл': 'Сиэтлом', 'Сент-Луис': 'Сент-Луисом', 'Тампа-Бэй': 'Тампой', 'Юта': 'Ютой', 'Ванкувер': 'Ванкувером',
       'Вегас': 'Вегасом', 'Вашингтон': 'Вашингтоном', 'Виннипег': 'Виннипегом',
       'Авангард': 'Авангардом', 'Автомобилист': 'Автомобилистом', 'Адмирал': 'Адмиралом', 'Ак Барс': 'Ак Барсом',
       'Амур': 'Амуром', 'Барыс': 'Барысом', 'Лада': 'Ладой', 'Локомотив': 'Локомотивом', 'Металлург': 'Металлургом',
       'Нефтехимик': 'Нефтехимиком', 'Салават Юлаев': 'Салаватом Юлаевым', 'Северсталь': 'Северсталью',
       'Сибирь': 'Сибирью', 'Спартак': 'Спартаком', 'Трактор': 'Трактором', 'Шанхайские Драконы': 'Шанхайскими Драконами'}


def ins(n):
    return INS.get(n, n)


def table_line(name, f):
    pl = str(f.get('place') or '')
    if not pl or not pl.split()[0].isdigit():
        return ''
    n, rest = pl.split(' ', 1)
    gd = f.get('gd')
    gds = ('+%d' % gd if gd > 0 else ('−%d' % -gd if gd < 0 else '0')) if gd is not None else ''
    pts, g = f.get('points'), f.get('games')
    return '%s — на %s-м месте %s: %s %s за %s %s, разница шайб %s.' % (
        name, n, rest, pts, plural(pts, 'очко', 'очка', 'очков'), g, plural(g, 'матч', 'матча', 'матчей'), gds)


def goals(f):
    s = 0
    for x in f.get('last3') or []:
        try:
            a, b = x['score'].split()[0].split(':')
            s += int(a) + int(b)
        except Exception:
            pass
    return s, len(f.get('last3') or [])


OPEN = ['Я начал с формы.', 'Сначала посмотрел, в каком состоянии команды подходят к игре.',
        'Первым делом открыл последние матчи обеих команд.', 'Я сравнил, как команды провели последнюю неделю.']
END = ['Смотрю матч с первой смены.', 'Главное — начало: первые десять минут многое покажут.',
       'Посмотрим, кто первым заберёт инициативу.', 'Матч обещает быть интересным — увидимся в комментариях.']


def reason(i, m, pick, F):
    h, a = m['hn'], m['an']
    fh, fa = F.get(h) or {}, F.get(a) or {}
    lines = [OPEN[i % len(OPEN)]]
    for nm, f in ((h, fh), (a, fa)):
        s = last_line(nm, f)
        if s:
            lines.append(s)
    for nm, f in ((h, fh), (a, fa)):
        s = table_line(nm, f)
        if s:
            lines.append(s)
    if pick['kind'] == 'tot':
        gh, nh = goals(fh)
        ga, na = goals(fa)
        if nh and na:
            lines.append('В последних трёх играх %s в среднем забрасывали %s шайбы за матч на двоих, у %s — %s.'
                         % (gen(h), ('%.1f' % (gh / nh)).replace('.', ','), gen(a), ('%.1f' % (ga / na)).replace('.', ',')))
    fair = 1 / pick['p']
    if pick['kef'] > fair:
        lines.append('Моя модель даёт этому исходу %d%%, честный кэф — %s, а в линии %s — это выше честного.'
                     % (pct(pick['p']), kf(fair), kf(pick['kef'])))
    else:
        lines.append('Моя модель даёт этому исходу %d%% — это самый вероятный вариант с кэфом от 1,6.' % pct(pick['p']))
    lines.append('Беру %s.' % acc(pick['bet']))
    return ' '.join(lines)


def build(lg, day):
    T, M, L = load('data/today.json', {}), load('data/model.json', {}), load('data/lines.json', {})
    D = load('data/%s-%s.json' % (lg, day), {}) or {}
    F = {}
    for x in D.get('matches') or []:
        F.update(x.get('form') or {})
    d0 = dt.date.fromisoformat(day)
    # КХЛ — матчи этого дня по Москве; НХЛ — ночь на следующее число (до 12:00 МСК)
    if lg == 'nhl':
        lo, hi = '%s 12:00' % day, '%s 12:00' % (d0 + dt.timedelta(days=1))
    else:
        lo, hi = '%s 00:00' % day, '%s 23:59' % day
    ms = sorted([m for m in T.get('matches', []) if m['lg'] == lg and lo <= m['t'][:16] < hi], key=lambda m: m['t'])
    posts, used, skipped = [], {}, []
    for m in ms:
        pick = choose(options(m, lg, M, L), used)
        if not pick:
            skipped.append('%s — %s: нет ставки с кэфом от 1,6' % (m['hn'], m['an']))
            continue
        used[pick['kind']] = used.get(pick['kind'], 0) + 1
        li = L.get(m['key']) or {}
        t = (li.get('start') or m['t'])[:16]
        td = dt.datetime.strptime(t, '%Y-%m-%d %H:%M')
        date_s = '%d %s' % (td.day, MON[td.month - 1])
        i = len(posts)
        text = ('%s · %s · %s МСК\n<b>%s — %s</b>\n\nПрогноз: <b>%s</b>\nКэф: <b>%s</b>\n\n<blockquote>%s</blockquote>\n\n<i>%s</i>\n\n#%s #прогноз #jarvibet'
                % (LGN[lg], date_s, t[11:16], m['hn'], m['an'], pick['bet'], kf(pick['kef']),
                   reason(i, m, pick, F), END[i % len(END)], LGN[lg].lower()))
        posts.append({'pid': '%s-r%d' % (d0.strftime('%d%m'), i + 1),   # как у сервера ДДММ-№, «r» — резерв
                      'lg': lg, 'key': m['key'], 'home': m['hn'], 'away': m['an'], 'hs': m['h'], 'as': m['a'],
                      'date': date_s, 'time': t[11:16], 'start': t,
                      'odds': [li.get('p1'), li.get('x'), li.get('p2')], 'bet': pick['bet'], 'kef': pick['kef'],
                      'p': round(pick['p'], 3), 'text': text})
    return {'lg': lg, 'day': day, 'posts': posts, 'skipped': skipped}


# ---------- резервная отправка (GitHub Actions, workflow tg-picks) ----------
MSK = dt.timezone(dt.timedelta(hours=3))
# к этому времени сервер должен был прислать прогнозы (README сервера: КХЛ — до 08:00, НХЛ — до 14:00 МСК)
DEADLINE = {'khl': 8.25, 'nhl': 14.25}
STATE = 'data/tg-backup/state.json'


def tg(method, fields, files=None):
    import urllib.request, urllib.error, uuid
    url = 'https://api.telegram.org/bot%s/%s' % (os.environ['TG_BOT_TOKEN'], method)
    b = uuid.uuid4().hex
    body = b''
    for k, v in fields.items():
        body += ('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (b, k, v)).encode()
    for k, path in (files or {}).items():
        with open(path, 'rb') as f:
            data = f.read()
        ct = 'video/mp4' if path.endswith('.mp4') else 'image/png'
        body += ('--%s\r\nContent-Disposition: form-data; name="%s"; filename="%s"\r\nContent-Type: %s\r\n\r\n'
                 % (b, k, os.path.basename(path), ct)).encode() + data + b'\r\n'
    body += ('--%s--\r\n' % b).encode()
    req = urllib.request.Request(url, body, {'Content-Type': 'multipart/form-data; boundary=' + b})
    try:
        r = json.loads(urllib.request.urlopen(req, timeout=90).read())
    except urllib.error.HTTPError as e:
        r = json.loads(e.read() or b'{}')
    if not r.get('ok'):
        raise RuntimeError('%s: %s' % (method, r.get('description')))
    return r


def buttons(pid):  # как у сервера (render/team_job.py): нажатия обрабатывает сам @jarviskaper_bot
    return json.dumps({'inline_keyboard': [[{'text': 'Опубликовать', 'callback_data': 'tm|pub|' + pid}],
                                           [{'text': 'Редактировать', 'callback_data': 'tm|edit|' + pid},
                                            {'text': 'Не надо', 'callback_data': 'tm|no|' + pid}]]}, ensure_ascii=False)


def due(now, force=False):
    """Лиги, по которым пора слать резерв: срок сервера прошёл, сервер не отметился, мы ещё не слали."""
    srv = load('data/tg-backup/server.json', {}) or {}
    sent = (load(STATE, {}) or {}).get('sent', {})
    day = now.strftime('%Y-%m-%d')
    out = []
    for lg, h in DEADLINE.items():
        k = '%s|picks|%s' % (day, lg)
        if k in sent:
            continue
        if str(srv.get('picks_' + lg, '')).startswith(day):
            print(lg, ': сервер прислал сам —', srv['picks_' + lg])
            continue
        if not force and now < dt.datetime.combine(now.date(), dt.time(0), MSK) + dt.timedelta(hours=h):
            continue
        out.append(lg)
    return day, out


def run(force=False, only=None):
    now = dt.datetime.now(MSK)
    day, lgs = due(now, force)
    if only:
        lgs = [x for x in lgs if x == only]
    jobs = []
    for lg in lgs:
        job = build(lg, day)
        soon = (now + dt.timedelta(minutes=45)).strftime('%Y-%m-%d %H:%M')
        job['posts'] = [p for p in job['posts'] if p['start'] > soon]   # на начавшиеся и вот-вот начнущиеся — не шлём
        print(lg, ': постов', len(job['posts']), 'пропущено', job['skipped'])
        jobs.append(job)
    os.makedirs(os.path.join(ROOT, 'draft/tg/auto/out'), exist_ok=True)
    with open(os.path.join(ROOT, 'draft/tg/auto/out/jobs.json'), 'w', encoding='utf-8') as f:
        json.dump({'day': day, 'jobs': jobs}, f, ensure_ascii=False, indent=1)
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
            f.write('todo=%d\n' % sum(len(j['posts']) for j in jobs))
    for j in jobs:
        with open(os.path.join(ROOT, 'draft/tg/auto/out/picks-%s.json' % j['lg']), 'w', encoding='utf-8') as f:
            json.dump(j, f, ensure_ascii=False, indent=1)


def send():
    chat = os.environ.get('TG_CHAT_ID')
    if not (os.environ.get('TG_BOT_TOKEN') and chat):
        print('секреты не заданы — не шлём')
        return
    J = load('draft/tg/auto/out/jobs.json', {}) or {}
    st = load(STATE, {}) or {}
    sent = st.setdefault('sent', {})
    now = dt.datetime.now(MSK)
    failed = False
    for job in J.get('jobs', []):
        k = '%s|picks|%s' % (J['day'], job['lg'])
        if k in sent or not job['posts']:
            continue
        L = LGN[job['lg']]
        head = ['<b>Прогнозы %s на %s</b> — резерв из репозитория, %d %s' % (
            L, job['posts'][0]['date'], len(job['posts']), plural(len(job['posts']), 'матч', 'матча', 'матчей')), '']
        for i, p in enumerate(job['posts'], 1):
            head.append('%d. %s %s — %s: %s · %s' % (i, p['time'], p['home'], p['away'], p['bet'], kf(p['kef'])))
        head += ['', 'Сервер свои прогнозы к сроку не прислал, поэтому эти собраны из данных сайта без ИИ: '
                 'ставка — самая вероятная с кэфом от 1,6, обоснование — по форме и таблице. Перед публикацией лучше поправить текст.',
                 'Под каждым постом: «Опубликовать», «Редактировать», «Не надо».']
        if job['skipped']:
            head.append('Пропущено: ' + '; '.join(job['skipped']))
        try:
            tg('sendMessage', {'chat_id': chat, 'text': '\n'.join(head), 'parse_mode': 'HTML'})
            for p in job['posts']:
                base = os.path.join(ROOT, 'draft/tg/auto/out', p['pid'])
                f = {'chat_id': chat, 'caption': p['text'], 'parse_mode': 'HTML', 'reply_markup': buttons(p['pid'])}
                if os.path.exists(base + '.mp4'):
                    tg('sendAnimation', f, {'animation': base + '.mp4'})
                elif os.path.exists(base + '.png'):
                    tg('sendPhoto', f, {'photo': base + '.png'})
                else:
                    tg('sendMessage', {'chat_id': chat, 'text': p['text'], 'parse_mode': 'HTML', 'reply_markup': buttons(p['pid'])})
                print('отправлено:', p['pid'])
            sent[k] = now.strftime('%Y-%m-%d %H:%M')
        except Exception as e:
            print('НЕ отправлено:', job['lg'], e)
            failed = True
    lim = str((now - dt.timedelta(days=10)).date())
    st['sent'] = {a: b for a, b in sent.items() if a[:10] >= lim}
    os.makedirs(os.path.join(ROOT, 'data/tg-backup'), exist_ok=True)
    with open(os.path.join(ROOT, STATE), 'w', encoding='utf-8') as f:
        json.dump(st, f, ensure_ascii=False, indent=1)
    if failed:
        sys.exit(1)


if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] in ('run', 'send'):
    if sys.argv[1] == 'run':
        run(force='--force' in sys.argv, only=next((x for x in sys.argv[2:] if x in ('khl', 'nhl')), None))
    else:
        send()
    sys.exit(0)

if __name__ == '__main__':
    lg = sys.argv[1] if len(sys.argv) > 1 else 'nhl'
    day = sys.argv[2] if len(sys.argv) > 2 else dt.datetime.now(dt.timezone(dt.timedelta(hours=3))).strftime('%Y-%m-%d')
    out = build(lg, day)
    p = os.path.join(ROOT, 'draft', 'tg', 'auto', 'picks-%s.json' % lg)
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    for x in out['posts']:
        print('----', x['pid']); print(x['text']); print(len(x['text']))
    print('пропущено:', out['skipped'])
