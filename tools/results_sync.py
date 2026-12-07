#!/usr/bin/env python3
"""Догрузка итогов в data/results.json, results.js, results-lite.js.

Зачем: бот пишет эти файлы в шаге «Новый сайт», но после ручной правки 30.11
перестал их перезаписывать. При этом шаг «Прогнозы и итоги» исправно обновляет
stats/published.json (посты канала со счётом и итогом). Скрипт переносит из
published.json рассчитанные прогнозы, которых ещё нет в results.json, и
пересчитывает сводку (sum) по тем же правилам, что и бот.

Запуск: python3 tools/results_sync.py [--check]  (из корня репозитория)
--check — только показать, что будет добавлено, ничего не записывая.
"""
import json, sys, os, datetime, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import express_sync

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
RMAP = {'win': 'w', 'loss': 'l', 'push': 'p', 'w': 'w', 'l': 'l', 'p': 'p'}
MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август',
          'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']


def units(r, kef):
    if r == 'w':
        return round((kef or 0) - 1, 2)
    return -1.0 if r == 'l' else 0.0


def agg(ps):
    w = sum(p['r'] == 'w' for p in ps); l = sum(p['r'] == 'l' for p in ps); pu = sum(p['r'] == 'p' for p in ps)
    k = [p for p in ps if p['r'] in ('w', 'l') and p.get('kef')]
    u = round(sum(p['u'] for p in k), 2)
    return {'n': w + l + pu, 'w': w, 'l': l, 'p': pu, 'units': u, 'nk': len(k),
            'roi': round(u / len(k) * 100, 1) if k else None,
            'kef': round(sum(p['kef'] for p in k) / len(k), 2) if k else None,
            'rate': round(w / (w + l) * 100, 1) if w + l else None}


def block(ps):
    s = [p for p in ps if p['kind'] == 'single']
    return {'all': agg(ps), 'model': agg([p for p in ps if p.get('src') == 'model']),
            'author': agg([p for p in s if p.get('src') == 'author']),
            'express': agg([p for p in ps if p['kind'] == 'express']), 'single': agg(s),
            'hockey': agg([p for p in s if p['sport'] == 'hockey']),
            'football': agg([p for p in s if p['sport'] == 'football'])}


def summary(picks, old, settled=0):
    done = [p for p in picks if p.get('r') in ('w', 'l', 'p')]
    cur = max(p['d'][:7] for p in picks)
    months = []
    for m in sorted({p['d'][:7] for p in done}, reverse=True):
        y, mm = m.split('-')
        months.append(dict({'m': m, 'name': '%s %s' % (MONTHS[int(mm) - 1], y), 'live': int(m == cur)},
                           **block([p for p in done if p['d'][:7] == m])))
    return {'total': block(done), 'months': months, 'cal': old.get('cal'),
            'last_day': max(p['d'][:10] for p in done),
            'pending': sum(1 for p in picks if p.get('r') not in ('w', 'l', 'p'))}


def day(p):
    return p['d'][:10]


def main():
    check = '--check' in sys.argv
    res = json.load(open(P('data', 'results.json'), encoding='utf-8'))
    pub = json.load(open(P('stats', 'published.json'), encoding='utf-8'))
    # посты, удалённые из канала или убранные VSM, — убираем и из итогов
    gone = [p for p in res['picks'] if str(p.get('id') or '') in express_sync.EXCLUDE_IDS]
    for p in gone:
        print('- #%s %s %s — %s: %s (пост удалён из канала)' % (p['id'], p['d'], p.get('h'), p.get('a'), p.get('bet')))
    res['picks'] = [p for p in res['picks'] if p not in gone]
    picks = res['picks']
    ids = {str(p.get('id')) for p in picks if p.get('id')}
    keys = {(p.get('h'), p.get('a'), day(p)) for p in picks}
    em = {}
    for p in picks:
        for x in [p] + p.get('legs', []):
            if x.get('h') and x.get('he'): em[x['h']] = x['he']
            if x.get('a') and x.get('ae'): em[x['a']] = x['ae']
    since = max(day(p) for p in picks if p.get('r'))  # не трогаем старую историю
    since = (datetime.date.fromisoformat(since) - datetime.timedelta(days=3)).isoformat()
    add, settle = [], []
    # прогнозы канала, по которым ещё нет итога, тоже выкладываем сразу — со статусом «Ждём итог» (r = null)
    try:
        fc = json.load(open(P('data', 'forecasts.json'), encoding='utf-8')).get('items') or []
    except Exception:
        fc = []
    known = {(q['h'], q['a'], q['d'][:10]) for q in pub}
    for x in fc:
        if x.get('kind') == 'single' and x.get('lg') in ('khl', 'nhl') and (x['h'], x['a'], x['d'][:10]) not in known:
            pub.append({'lg': x['lg'], 'h': x['h'], 'a': x['a'], 'd': x['d'], 'bet': x['bet'], 'kef': x.get('kef'),
                        'id': x['id'], 'he': x.get('he', ''), 'ae': x.get('ae', ''), 'live': x.get('live')})
    for q in pub:
        r = RMAP.get(q.get('r'))
        if q['d'][:10] < since:
            continue
        pid = str(q.get('id') or '')
        if pid in express_sync.EXCLUDE_IDS:   # убрано по просьбе VSM
            continue
        old = next((p for p in picks if (pid and str(p.get('id')) == pid) or
                    (p.get('h'), p.get('a'), day(p)) == (q['h'], q['a'], q['d'][:10])), None)
        if old is not None:
            if not old.get('r') and r:  # был без итога — рассчитываем
                old.update(r=r, sc=q.get('sc', ''), u=units(r, old.get('kef'))); settle.append(old)
            continue
        if (pid and pid in ids) or (q['h'], q['a'], q['d'][:10]) in keys:
            continue
        add.append({'id': int(pid) if pid.isdigit() else '',
                    'url': 'https://t.me/jarvibet/%s' % pid if pid else 'https://t.me/jarvibet',
                    'sport': 'hockey' if q['lg'] in ('khl', 'nhl') else 'football', 'lg': q['lg'],
                    'kind': 'single', 'src': None, 'd': q['d'], 'posted': q['d'][:10] + ' 00:00',
                    'h': q['h'], 'a': q['a'], 'bet': q['bet'], 'kef': q.get('kef'), 'pm': None,
                    'r': r, 'sc': q.get('sc', '') if r else '', 'u': units(r, q.get('kef')) if r else None,
                    'rid': None, 'he': em.get(q['h'], '') or q.get('he', ''), 'ae': em.get(q['a'], '') or q.get('ae', ''),
                    'site': 1})
        if q.get('live'): add[-1]['live'] = 1
    for p in add + settle:
        print(('+ ' if p in add else '= ') + '%s %s — %s: %s %s → %s %s' % (
            p['d'], p['h'], p['a'], p['bet'], p['kef'], p['r'] or 'ждём итог', p['sc']))
    picks.extend(add)
    try:
        exn = express_sync.sync(picks)
    except Exception as e:   # экспрессы не должны ломать догрузку ординаров
        print('экспрессы: ошибка', e); exn = 0
    old_pending = res['sum'].get('pending')
    if not gone and not add and not settle and not exn and old_pending == sum(1 for p in picks if not p.get('r')):
        print('нечего добавлять'); return
    if check:
        return
    picks.sort(key=lambda p: p['d'], reverse=True)
    res['sum'] = summary(picks, res['sum'], len(settle))
    res['built'] = datetime.datetime.now(datetime.timezone.utc).astimezone(
        datetime.timezone(datetime.timedelta(hours=3))).strftime('%Y-%m-%d %H:%M')
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    open(P('data', 'results.json'), 'w', encoding='utf-8').write(dump(res))
    open(P('data', 'results.js'), 'w', encoding='utf-8').write('window.__RESULTS=' + dump(res) + ';\n')
    done = [p for p in picks if p.get('r')]
    ld = res['sum']['last_day']
    lite = {'built': res['built'], 'since': res['since'], 'sum': res['sum'], 'last_day': ld,
            'last': [p for p in done if day(p) == ld], 'recent': done[:20]}
    open(P('data', 'results-lite.js'), 'w', encoding='utf-8').write('window.__RESLITE=' + dump(lite) + ';\n')
    print('записано: ординаров +%d, рассчитано %d, экспрессы: изменений %d' % (len(add), len(settle), exn))


if __name__ == '__main__':
    main()
