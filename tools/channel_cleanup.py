#!/usr/bin/env python3
"""Сверка сайта с каналом @jarvibet раз в 6 часов: посты, удалённые из канала, убираем с сайта.

Читает всю открытую ленту t.me/s/jarvibet — до самого старого поста, который есть на сайте
(data/forecasts.json, data/results.json, data/posts.js). Пост, номер которого лежит внутри
прочитанной ленты, но самой ленты в ней нет, удалён из канала: его номер записывается
в data/tg-deleted.json, и дальше
  • tools/forecasts_sync.py и tools/results_sync.py убирают его из прогнозов и итогов
    (статистика пересчитывается) и больше не возвращают;
  • здесь же он убирается из data/posts.js (прогноз на странице матча).
Новые посты переносит на сайт обычный запуск (tools/forecasts_sync.py, раз в полчаса).

Защита от сбоев: если лента прочиталась не целиком — ничего не удаляем; если пропало
сразу больше MASS постов — удаляем только тогда, когда их нет и при следующей сверке.

Запуск: python3 tools/channel_cleanup.py [--check] [--force]
  --force — не ждать 6 часов с прошлой сверки; --check — только показать.
Без сети: TG_HTML_DIR=папка_с_html python3 tools/channel_cleanup.py --check --force
"""
import datetime, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import express_sync as ex

P, MSK = ex.P, ex.MSK
EVERY = datetime.timedelta(hours=6)
MASS = 10


def _load(path, default):
    try:
        return json.load(open(path, encoding='utf-8'))
    except Exception:
        return default


def _posts_js():
    t = open(P('data', 'posts.js'), encoding='utf-8').read()
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


def site_ids():
    """Номер поста → как он подписан на сайте (для журнала)."""
    out = {}
    for x in _load(P('data', 'forecasts.json'), {}).get('items', []):
        # у списка ординаров одного поста номера вида «1933-2» (с 10.12) — сверяем по номеру поста
        out[int(str(x['id']).split('-')[0])] = '%s %s' % (x['d'], (x['h'] + ' — ' + x['a']) if x.get('h') else 'экспресс')
    for x in _load(P('data', 'results.json'), {}).get('picks', []):
        if str(x.get('id') or '').split('-')[0].isdigit():
            out.setdefault(int(str(x['id']).split('-')[0]), '%s %s' % (x['d'], (x['h'] + ' — ' + x['a']) if x.get('h') else 'экспресс'))
    try:
        for k, v in _posts_js().items():
            if str(v.get('id') or '').isdigit():
                out.setdefault(int(v['id']), k)
    except Exception:
        pass
    return out


def clean_posts_js(ids):
    """data/posts.js пишет бот и может вернуть удалённый пост — чистим при каждом запуске."""
    gone = {int(i) for i in ids}
    try:
        posts = _posts_js()
    except Exception as e:
        print('posts.js:', e); return
    keep = {k: v for k, v in posts.items() if not (str(v.get('id') or '').isdigit() and int(v['id']) in gone)}
    if len(keep) != len(posts):
        print('posts.js: убрано %d' % (len(posts) - len(keep)))
        open(P('data', 'posts.js'), 'w', encoding='utf-8').write(
            'window.JV_POSTS=' + json.dumps(keep, ensure_ascii=False, separators=(',', ':')) + ';\n')


def main():
    check, force = '--check' in sys.argv, '--force' in sys.argv
    st = _load(ex.DELETED_PATH, {})
    st.setdefault('ids', []); st.setdefault('pending', [])
    if not check:
        clean_posts_js(st['ids'])
    now = datetime.datetime.now(MSK)
    last = st.get('checked')
    if last and not force and now - datetime.datetime.fromisoformat(last) < EVERY:
        print('сверка была в %s — следующая через 6 часов' % last[:16]); return
    known = site_ids()
    gone_before = {int(i) for i in st['ids']}
    watch = {i: v for i, v in known.items() if i not in gone_before}
    if not watch:
        print('на сайте нет постов канала'); return
    ex.fetch_posts(pages=int(os.environ.get('TG_PAGES', '150')), down_to=min(watch))
    seen = ex.FEED['ids']
    if not ex.FEED['ok']:
        print('лента прочитана не целиком — ничего не удаляю'); return
    lo, hi = min(seen), max(seen)
    missing = sorted(i for i in watch if lo <= i <= hi and i not in seen)
    print('лента: посты #%d…#%d (%d шт.), на сайте проверено %d, пропало %d'
          % (lo, hi, len(seen), sum(lo <= i <= hi for i in watch), len(missing)))
    pend = {int(i) for i in st['pending']}
    if len(missing) > MASS:   # массовая пропажа — подтверждаем следующей сверкой
        delete = [i for i in missing if i in pend]
        st['pending'] = [i for i in missing if i not in pend]
        if st['pending']:
            print('пропало сразу %d постов — удалю при следующей сверке, если их не будет и тогда' % len(missing))
    else:
        delete, st['pending'] = missing, []
    for i in delete:
        print('- #%d %s — удалён из канала, убираю с сайта' % (i, watch[i]))
    st['ids'] = sorted(gone_before | set(delete))
    st['checked'] = now.strftime('%Y-%m-%dT%H:%M:%S+03:00')
    if check:
        return
    json.dump(st, open(ex.DELETED_PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    clean_posts_js(st['ids'])

if __name__ == '__main__':
    main()
